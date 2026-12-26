import {createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes, randomInt} from "node:crypto";
import type {Pool, PoolClient} from "pg";
import {getPool, type Queryable} from "../db/pool";
import {checkTotp, newSecret, totpUri} from "./totp";

export type Method = "app" | "email";
export type Session = {id: string; expiresAt: Date | string};
export type SessionState = {state: "off" | "needed" | "passed"; method?: Method; recoveryLeft?: number; locked?: boolean};
export type SendCode = (to: string, code: string) => Promise<"sent" | "not_configured" | "failed">;
type User = {id: string; email: string};

export class SecondFactorError extends Error {
  constructor(public readonly code: "WRONG_CODE" | "LOCKED" | "MAIL_FAILED" | "NOT_READY" | "ALREADY_ON") { super(code); }
}

const MAX_FAILURES = 5, LOCK = "15 minutes", MAIL_TTL = "10 minutes", MAIL_PAUSE = "1 minute", RECOVERY_CODES = 8;

function key(use: string): Buffer {
  const master = process.env.SECOND_FACTOR_KEY;
  if (!master || master.length < 32) throw new Error("SECOND_FACTOR_KEY is required (32 characters or more)");
  return Buffer.from(hkdfSync("sha256", master, "immopay", use, 32));
}
const hash = (use: string, value: string) => createHmac("sha256", key(use)).update(value).digest("hex");
const sessionHash = (id: string) => hash("session", id);

function seal(value: string): string {
  const iv = randomBytes(12), cipher = createCipheriv("aes-256-gcm", key("secret"), iv);
  return Buffer.concat([iv, cipher.update(value, "utf8"), cipher.final(), cipher.getAuthTag()]).toString("base64");
}
function open(value: string): string {
  const raw = Buffer.from(value, "base64"), decipher = createDecipheriv("aes-256-gcm", key("secret"), raw.subarray(0, 12));
  decipher.setAuthTag(raw.subarray(-16));
  return Buffer.concat([decipher.update(raw.subarray(12, -16)), decipher.final()]).toString("utf8");
}

async function locked<T>(db: Pool, userId: string, run: (row: Record<string, any>, client: PoolClient) => Promise<T>): Promise<T> {
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const {rows} = await client.query("SELECT *, locked_until>now() AS is_locked, mail_code_expires_at>now() AS mail_valid FROM second_factors WHERE auth_user_id=$1 FOR UPDATE", [userId]);
    if (!rows[0]) throw new SecondFactorError("NOT_READY");
    const result = await run(rows[0], client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally { client.release(); }
}

/** Counts a wrong code outside the rolled-back transaction, and locks after five in a row. */
async function refuse(db: Pool, userId: string): Promise<never> {
  const {rows} = await db.query(`UPDATE second_factors SET
      failures=CASE WHEN failures+1>=${MAX_FAILURES} THEN 0 ELSE failures+1 END,
      locked_until=CASE WHEN failures+1>=${MAX_FAILURES} THEN now()+interval '${LOCK}' ELSE locked_until END
    WHERE auth_user_id=$1 RETURNING locked_until>now() AS is_locked`, [userId]);
  throw new SecondFactorError(rows[0]?.is_locked ? "LOCKED" : "WRONG_CODE");
}

/** Checks a code and burns it. `setup` checks the method being installed, without recovery codes. */
async function consume(row: Record<string, any>, client: PoolClient, input: string, setup: boolean): Promise<boolean> {
  const digits = input.replace(/\s/g, "");
  const method = setup ? row.pending_method : row.method, secret = setup ? row.pending_secret : row.secret;
  if (method === "app" && secret) {
    const step = checkTotp(open(secret), digits, setup ? 0 : Number(row.last_step));
    if (step !== null) { await client.query("UPDATE second_factors SET last_step=$2, failures=0 WHERE auth_user_id=$1", [row.auth_user_id, step]); return true; }
  }
  if (method === "email" && row.mail_valid && /^\d{6}$/.test(digits) && row.mail_code_hash === hash("mail", `${row.auth_user_id}:${digits}`)) {
    await client.query("UPDATE second_factors SET mail_code_hash=NULL, mail_code_expires_at=NULL, failures=0 WHERE auth_user_id=$1", [row.auth_user_id]);
    return true;
  }
  if (setup) return false;
  const used = await client.query("UPDATE second_factor_recovery_codes SET used_at=now() WHERE auth_user_id=$1 AND code_hash=$2 AND used_at IS NULL", [row.auth_user_id, recoveryHash(row.auth_user_id, input)]);
  if (used.rowCount) await client.query("UPDATE second_factors SET failures=0 WHERE auth_user_id=$1", [row.auth_user_id]);
  return used.rowCount === 1;
}

const recoveryHash = (userId: string, code: string) => hash("recovery", `${userId}:${code.toUpperCase().replace(/[^A-Z0-9]/g, "")}`);

async function newRecoveryCodes(userId: string, client: PoolClient): Promise<string[]> {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const part = () => Array.from({length: 5}, () => letters[randomInt(letters.length)]).join("");
  const codes = Array.from({length: RECOVERY_CODES}, () => `${part()}-${part()}`);
  await client.query("DELETE FROM second_factor_recovery_codes WHERE auth_user_id=$1", [userId]);
  await client.query("INSERT INTO second_factor_recovery_codes(auth_user_id,code_hash) SELECT $1, unnest($2::text[])", [userId, codes.map(code => recoveryHash(userId, code))]);
  return codes;
}

const pass = (userId: string, session: Session, client: PoolClient) => client.query(
  "INSERT INTO second_factor_sessions(session_hash,auth_user_id,expires_at) VALUES($1,$2,$3) ON CONFLICT(session_hash) DO UPDATE SET passed_at=now(), expires_at=EXCLUDED.expires_at",
  [sessionHash(session.id), userId, new Date(session.expiresAt)]);

export async function sessionState(userId: string, sessionId: string, db: Queryable = getPool()): Promise<SessionState> {
  const {rows} = await db.query(`SELECT f.method, f.locked_until>now() AS locked,
      (SELECT count(*)::int FROM second_factor_recovery_codes r WHERE r.auth_user_id=f.auth_user_id AND r.used_at IS NULL) AS left,
      EXISTS(SELECT 1 FROM second_factor_sessions s WHERE s.auth_user_id=f.auth_user_id AND s.session_hash=$2 AND s.expires_at>now()) AS passed
    FROM second_factors f WHERE f.auth_user_id=$1 AND f.enabled_at IS NOT NULL`, [userId, sessionHash(sessionId)]);
  const row = rows[0];
  return row ? {state: row.passed ? "passed" : "needed", method: row.method, recoveryLeft: row.left, locked: Boolean(row.locked)} : {state: "off"};
}

async function mailCode(user: User, send: SendCode, db: Pool): Promise<{sent: boolean}> {
  const code = String(randomInt(1_000_000)).padStart(6, "0");
  const updated = await db.query(`UPDATE second_factors SET mail_code_hash=$2, mail_code_expires_at=now()+interval '${MAIL_TTL}', mail_code_sent_at=now()
    WHERE auth_user_id=$1 AND (mail_code_sent_at IS NULL OR mail_code_sent_at<now()-interval '${MAIL_PAUSE}')`, [user.id, hash("mail", `${user.id}:${code}`)]);
  if (!updated.rowCount) return {sent: false};
  if (await send(user.email, code) !== "sent") {
    await db.query("UPDATE second_factors SET mail_code_hash=NULL, mail_code_expires_at=NULL, mail_code_sent_at=NULL WHERE auth_user_id=$1", [user.id]);
    throw new SecondFactorError("MAIL_FAILED");
  }
  return {sent: true};
}

/** Prepares a method. Nothing is required at sign-in until `confirmSetup` receives a good code. */
export async function startSetup(user: User, method: Method, send: SendCode, db: Pool = getPool()): Promise<{secret?: string; uri?: string}> {
  const secret = method === "app" ? newSecret() : null;
  const ready = await db.query(`INSERT INTO second_factors(auth_user_id,pending_method,pending_secret) VALUES($1,$2,$3)
    ON CONFLICT(auth_user_id) DO UPDATE SET pending_method=EXCLUDED.pending_method, pending_secret=EXCLUDED.pending_secret WHERE second_factors.enabled_at IS NULL`,
    [user.id, method, secret && seal(secret)]);
  if (!ready.rowCount) throw new SecondFactorError("ALREADY_ON");
  if (secret) return {secret, uri: totpUri(user.email, secret)};
  await mailCode(user, send, db);
  return {};
}

export async function confirmSetup(userId: string, session: Session, code: string, db: Pool = getPool()): Promise<{recoveryCodes: string[]}> {
  const recoveryCodes = await locked(db, userId, async (row, client) => {
    if (row.enabled_at) throw new SecondFactorError("ALREADY_ON");
    if (row.is_locked) throw new SecondFactorError("LOCKED");
    if (!await consume(row, client, code, true)) return null;
    await client.query("UPDATE second_factors SET method=pending_method, secret=pending_secret, pending_method=NULL, pending_secret=NULL, enabled_at=now() WHERE auth_user_id=$1", [userId]);
    await pass(userId, session, client);
    return newRecoveryCodes(userId, client);
  });
  return recoveryCodes ? {recoveryCodes} : refuse(db, userId);
}

export async function sendCode(user: User, send: SendCode, db: Pool = getPool()): Promise<{sent: boolean}> {
  const {rows} = await db.query("SELECT coalesce(method,pending_method) AS method, locked_until>now() AS locked FROM second_factors WHERE auth_user_id=$1", [user.id]);
  if (rows[0]?.method !== "email") throw new SecondFactorError("NOT_READY");
  if (rows[0].locked) throw new SecondFactorError("LOCKED");
  return mailCode(user, send, db);
}

async function withCode<T>(db: Pool, userId: string, code: string, run: (client: PoolClient) => Promise<T>): Promise<T> {
  const result = await locked(db, userId, async (row, client) => {
    if (!row.enabled_at) throw new SecondFactorError("NOT_READY");
    if (row.is_locked) throw new SecondFactorError("LOCKED");
    return await consume(row, client, code, false) ? {value: await run(client)} : null;
  });
  return result ? result.value : refuse(db, userId);
}

export const verify = (userId: string, session: Session, code: string, db: Pool = getPool()) =>
  withCode(db, userId, code, async client => { await pass(userId, session, client); });

export const renewRecoveryCodes = (userId: string, code: string, db: Pool = getPool()) =>
  withCode(db, userId, code, async client => ({recoveryCodes: await newRecoveryCodes(userId, client)}));

export const disable = (userId: string, code: string, db: Pool = getPool()) =>
  withCode(db, userId, code, async client => { await client.query("DELETE FROM second_factors WHERE auth_user_id=$1", [userId]); });
