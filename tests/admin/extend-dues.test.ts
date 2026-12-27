import {randomUUID} from "node:crypto";
import {describe, expect, it} from "vitest";
import {Pool} from "pg";
import {createLease, endLease, extendTenantDues, refreshDueStatuses} from "../../src/lib/admin/leases";
import {createProperty, getProperty} from "../../src/lib/admin/properties";
import {createTenant} from "../../src/lib/onboarding/tenants";

const iso = (d: Date) => d.toISOString().slice(0, 10);
const firstOfMonth = (offset: number) => { const d = new Date(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + offset); return iso(d); };
const lastOfMonth = (offset: number) => { const d = new Date(`${firstOfMonth(offset + 1)}T00:00:00Z`); d.setUTCDate(0); return iso(d); };

describe("dues of running leases", () => {
  it.skipIf(process.env.NEON_BRANCH !== "auth-demo-rehearsal-20261008")("keep going after the first year", async () => {
    const db = new Pool({connectionString: process.env.DATABASE_URL_UNPOOLED, max: 3});
    const owner = `test-owner-${randomUUID()}`, tenantUser = `test-tenant-${randomUUID()}`;
    let org = "";
    try {
      await db.query("INSERT INTO profiles(auth_user_id,full_name,kind,email) VALUES($1,'Owner Test','owner',$2),($3,'Awa Locataire','tenant',$4)",
        [owner, `${owner}@example.test`, tenantUser, `${tenantUser}@example.test`]);
      org = (await db.query("INSERT INTO organizations(name,kind,created_by_auth_user_id) VALUES('Org Test','owner',$1) RETURNING id", [owner])).rows[0].id;
      await db.query("INSERT INTO organization_members(organization_id,auth_user_id,role) VALUES($1,$2,'owner')", [org, owner]);
      const building = await createProperty(owner, {name: "Résidence Test", type: "Immeuble", units: ["A1", "A2", "A3", "A4"]}, db);
      const tenant = await createTenant(owner, {fullName: "Awa Locataire", email: `awa-${owner}@example.test`}, db);
      await db.query("UPDATE tenants SET auth_user_id=$1 WHERE id=$2", [tenantUser, tenant.id]);
      const units = (await getProperty(owner, building.id, db)).units;
      const lease = (index: number, endsOn?: string) => createLease(owner, {unitId: units[index].id, tenantId: tenant.id, rentAmount: 50000, dueDay: 5, startsOn: firstOfMonth(-14), endsOn}, db);
      const dues = async (id: string) => (await db.query(`SELECT to_char(period_start,'YYYY-MM-DD') AS "from", to_char(period_end,'YYYY-MM-DD') AS "to",
        amount_expected::int AS amount, status FROM rent_dues WHERE lease_id=$1 ORDER BY period_start`, [id])).rows;

      const open = await lease(0), fixed = await lease(1, lastOfMonth(3)), ended = await lease(2);
      // As if the leases had been recorded 14 months ago: nothing exists after the first year.
      await db.query("DELETE FROM rent_dues WHERE organization_id=$1 AND period_start>=$2", [org, firstOfMonth(-2)]);
      await endLease(owner, ended.id, {endsOn: lastOfMonth(-3)}, db);

      await refreshDueStatuses(org, db);
      const rows = await dues(open.id);
      expect(rows.map(r => r.from)).toEqual(Array.from({length: 27}, (_, i) => firstOfMonth(i - 14)));
      expect(rows.map(r => r.to)).toEqual(Array.from({length: 27}, (_, i) => lastOfMonth(i - 14)));
      expect(rows.every(r => r.amount === 50000)).toBe(true);
      expect(rows.find(r => r.from === firstOfMonth(-2)).status).toBe("overdue");
      expect(rows.at(-1).status).toBe("upcoming");
      // A fixed-term lease stops at its end date, an ended lease gets nothing new.
      expect((await dues(fixed.id)).at(-1).to).toBe(lastOfMonth(3));
      expect((await dues(ended.id)).at(-1).to).toBe(lastOfMonth(-3));

      // A lease started on 31 January gets every month, also when it continues from 28 February.
      const year = new Date().getUTCFullYear() - 1;
      const late = await createLease(owner, {unitId: units[3].id, tenantId: tenant.id, rentAmount: 50000, dueDay: 5, startsOn: `${year}-01-31`}, db);
      const created = await dues(late.id);
      expect(created[1].from.slice(0, 7)).toBe(`${year}-02`);
      await db.query("DELETE FROM rent_dues WHERE lease_id=$1 AND period_start>=$2", [late.id, `${year}-03-01`]);
      await refreshDueStatuses(org, db);
      const extended = await dues(late.id);
      expect(extended[2].from).toBe(`${year}-03-31`);
      expect(extended.slice(0, created.length)).toEqual(created.slice(0, extended.length));

      // Opening pages again, even at the same time, adds nothing.
      await Promise.all([refreshDueStatuses(org, db), refreshDueStatuses(org, db)]);
      expect(await dues(open.id)).toHaveLength(27);

      // The tenant's own pages do it too, without waiting for the landlord.
      await db.query("DELETE FROM rent_dues WHERE lease_id=$1 AND period_start>=$2", [open.id, firstOfMonth(0)]);
      await extendTenantDues(tenantUser, db);
      expect(await dues(open.id)).toHaveLength(27);
    } finally {
      if (org) {
        await db.query("DELETE FROM leases WHERE organization_id=$1", [org]);
        await db.query("DELETE FROM organizations WHERE id=$1", [org]);
      }
      await db.query("DELETE FROM profiles WHERE auth_user_id=ANY($1::text[])", [[owner, tenantUser]]);
      await db.end();
    }
  }, 120_000);
});
