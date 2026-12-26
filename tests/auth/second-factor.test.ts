import {randomUUID} from "node:crypto";
import {afterAll, beforeAll, describe, expect, it, vi} from "vitest";
import {Pool} from "pg";
import {totp} from "../../src/lib/auth/totp";
import * as sf from "../../src/lib/auth/second-factor";

process.env.SECOND_FACTOR_KEY ??= "cle-de-test-uniquement-0123456789abcdef";
const rehearsal = /rehearsal/.test(process.env.NEON_BRANCH ?? "");
const step = () => Math.floor(Date.now() / 30_000);
const later = () => new Date(Date.now() + 3_600_000);

describe.skipIf(!rehearsal)("second factor", () => {
  let db: Pool;
  const users: string[] = [];
  const user = () => { const id = `test-2fa-${randomUUID()}`; users.push(id); return {id, email: `${id}@example.test`}; };
  beforeAll(() => { db = new Pool({connectionString: process.env.DATABASE_URL_UNPOOLED, max: 3}); });
  afterAll(async () => { await db.query("DELETE FROM second_factors WHERE auth_user_id=ANY($1::text[])", [users]); await db.end(); });

  it("is off by default, then asks each new session for a code", async () => {
    const u = user(), a = {id: "s-a-" + u.id, expiresAt: later()}, b = {id: "s-b-" + u.id, expiresAt: later()};
    expect(await sf.sessionState(u.id, a.id, db)).toMatchObject({state: "off"});
    const {secret} = await sf.startSetup(u, "app", vi.fn(), db);
    expect(await sf.sessionState(u.id, a.id, db)).toMatchObject({state: "off"});
    await expect(sf.confirmSetup(u.id, a, "000000", db)).rejects.toMatchObject({code: "WRONG_CODE"});
    const {recoveryCodes} = await sf.confirmSetup(u.id, a, totp(secret!, step()), db);
    expect(new Set(recoveryCodes).size).toBe(8);
    expect(await sf.sessionState(u.id, a.id, db)).toMatchObject({state: "passed", method: "app"});
    expect(await sf.sessionState(u.id, b.id, db)).toMatchObject({state: "needed"});
    // Le code déjà servi ne sert pas deux fois ; un code de secours non plus.
    await expect(sf.verify(u.id, b, totp(secret!, step()), db)).rejects.toMatchObject({code: "WRONG_CODE"});
    await sf.verify(u.id, b, recoveryCodes[0].toLowerCase(), db);
    expect(await sf.sessionState(u.id, b.id, db)).toMatchObject({state: "passed", recoveryLeft: 7});
    await expect(sf.verify(u.id, {...b, id: "s-c-" + u.id}, recoveryCodes[0], db)).rejects.toMatchObject({code: "WRONG_CODE"});
    // La clé n'est jamais lisible dans la base.
    const row = (await db.query("SELECT secret FROM second_factors WHERE auth_user_id=$1", [u.id])).rows[0];
    expect(row.secret).not.toContain(secret);
    await expect(sf.disable(u.id, "111111", db)).rejects.toMatchObject({code: "WRONG_CODE"});
    await sf.disable(u.id, recoveryCodes[1], db);
    expect(await sf.sessionState(u.id, b.id, db)).toMatchObject({state: "off"});
  }, 60_000);

  it("sends a mail code that expires, is single use and is not sent twice in a minute", async () => {
    const u = user(), s = {id: "s-m-" + u.id, expiresAt: later()}, send = vi.fn(async (_to: string, _code: string) => "sent" as const);
    await sf.startSetup(u, "email", send, db);
    const code = send.mock.calls[0][1];
    expect(code).toMatch(/^\d{6}$/);
    await sf.confirmSetup(u.id, s, code, db);
    const s2 = {...s, id: "s-n-" + u.id};
    await expect(sf.verify(u.id, s2, code, db)).rejects.toMatchObject({code: "WRONG_CODE"});
    expect(await sf.sendCode(u, send, db)).toEqual({sent: false});
    await db.query("UPDATE second_factors SET mail_code_sent_at=now()-interval '2 minutes' WHERE auth_user_id=$1", [u.id]);
    expect(await sf.sendCode(u, send, db)).toEqual({sent: true});
    await db.query("UPDATE second_factors SET mail_code_expires_at=now()-interval '1 second' WHERE auth_user_id=$1", [u.id]);
    await expect(sf.verify(u.id, s2, send.mock.calls[1][1], db)).rejects.toMatchObject({code: "WRONG_CODE"});
  }, 60_000);

  it("does not turn on when the mail cannot leave", async () => {
    const u = user();
    await expect(sf.startSetup(u, "email", async () => "failed", db)).rejects.toMatchObject({code: "MAIL_FAILED"});
    expect(await sf.sessionState(u.id, "x", db)).toMatchObject({state: "off"});
  }, 60_000);

  it("locks after five wrong codes, even for a good one", async () => {
    const u = user(), s = {id: "s-l-" + u.id, expiresAt: later()};
    const {secret} = await sf.startSetup(u, "app", vi.fn(), db);
    const {recoveryCodes} = await sf.confirmSetup(u.id, s, totp(secret!, step()), db);
    const s2 = {...s, id: "s-k-" + u.id};
    for (let i = 0; i < 4; i++) await expect(sf.verify(u.id, s2, "000000", db)).rejects.toMatchObject({code: "WRONG_CODE"});
    await expect(sf.verify(u.id, s2, "000000", db)).rejects.toMatchObject({code: "LOCKED"});
    await expect(sf.verify(u.id, s2, recoveryCodes[0], db)).rejects.toMatchObject({code: "LOCKED"});
    expect(await sf.sessionState(u.id, s2.id, db)).toMatchObject({state: "needed"});
  }, 60_000);
});
