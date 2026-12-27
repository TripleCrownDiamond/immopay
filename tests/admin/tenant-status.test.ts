import {randomUUID} from "node:crypto";
import {describe, expect, it} from "vitest";
import {Pool} from "pg";
import {createProperty, getProperty} from "../../src/lib/admin/properties";
import {listTenants} from "../../src/lib/db/owner";
import {createTenant} from "../../src/lib/onboarding/tenants";

const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);

describe("tenant list", () => {
  it.skipIf(process.env.NEON_BRANCH !== "auth-demo-rehearsal-20261008")("shows what each tenant owes today, not the last due created", async () => {
    const db = new Pool({connectionString: process.env.DATABASE_URL_UNPOOLED, max: 3});
    const owner = `test-owner-${randomUUID()}`;
    let org = "";
    try {
      await db.query("INSERT INTO profiles(auth_user_id,full_name,kind,email) VALUES($1,'Owner Test','owner',$2)", [owner, `${owner}@example.test`]);
      org = (await db.query("INSERT INTO organizations(name,kind,created_by_auth_user_id) VALUES('Org Test','owner',$1) RETURNING id", [owner])).rows[0].id;
      await db.query("INSERT INTO organization_members(organization_id,auth_user_id,role) VALUES($1,$2,'owner')", [org, owner]);
      const building = await createProperty(owner, {name: "Résidence Test", type: "Immeuble", units: ["A1", "A2", "A3", "A4", "A5", "A6", "A7"]}, db);
      const units = (await getProperty(owner, building.id, db)).units;

      // Every due list ends with a far one, still unpaid. [days from today, paid out of 1000, cancelled]
      const cases: Record<string, [number, number, boolean?][]> = {
        overdue: [[-40, 1000], [-5, 0], [300, 0]],
        "overdue, part paid": [[-5, 400], [300, 0]],
        due: [[-20, 1000], [6, 0], [300, 0]],
        partial: [[6, 400], [300, 0]],
        up_to_date: [[-5, 1000], [25, 0], [300, 0]],
        "up_to_date, old due cancelled": [[-5, 0, true], [300, 0]],
        "up_to_date, all paid": [[-5, 1000]],
      };
      let index = 0;
      for (const [name, dues] of Object.entries(cases)) {
        const tenant = await createTenant(owner, {fullName: name, email: `t${index}-${owner}@example.test`}, db);
        const lease = (await db.query("INSERT INTO leases(organization_id,unit_id,tenant_id,rent_amount,starts_on) VALUES($1,$2,$3,1000,$4) RETURNING id",
          [org, units[index++].id, tenant.id, day(-60)])).rows[0].id;
        for (const [offset, paid, cancelled] of dues) await db.query(`INSERT INTO rent_dues(organization_id,lease_id,period_start,period_end,due_on,amount_expected,amount_paid,status)
          VALUES($1,$2,$3::date,$3::date+29,$3::date,1000,$4,$5)`, [org, lease, day(offset), paid, cancelled ? "cancelled" : paid === 1000 ? "paid" : "upcoming"]);
      }
      await createTenant(owner, {fullName: "none", email: `none-${owner}@example.test`}, db);

      const {rows} = await listTenants(owner, undefined, db);
      expect(rows).toHaveLength(8);
      expect(Object.fromEntries(rows.map(r => [r.name, r.status]))).toEqual(Object.fromEntries([...Object.keys(cases), "none"].map(name => [name, name.split(",")[0]])));
    } finally {
      if (org) {
        await db.query("DELETE FROM leases WHERE organization_id=$1", [org]);
        await db.query("DELETE FROM organizations WHERE id=$1", [org]);
      }
      await db.query("DELETE FROM profiles WHERE auth_user_id=$1", [owner]);
      await db.end();
    }
  }, 120_000);
});
