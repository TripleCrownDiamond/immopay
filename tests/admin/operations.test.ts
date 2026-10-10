import {randomUUID} from "node:crypto";
import {describe, expect, it} from "vitest";
import {Pool} from "pg";
import {createProperty, createUnit, deleteProperty, getLeaseOptions, getProperty} from "../../src/lib/admin/properties";
import {createLease, endLease} from "../../src/lib/admin/leases";
import {declarePayment, getTenantPaymentStatus, getTenantPayoutAccounts, listPendingPayments, listTenantBalances, recordPayment, reviewPayment} from "../../src/lib/admin/payments";
import {addPayoutAccount, deletePayoutAccount, listPayoutAccounts, renameOrganization} from "../../src/lib/admin/settings";
import {listReminders, whatsappNumber} from "../../src/lib/admin/reminders";
import {getReports, paymentsCsv} from "../../src/lib/admin/reports";
import {createTenant} from "../../src/lib/onboarding/tenants";

const iso = (d: Date) => d.toISOString().slice(0, 10);
const monthsAgo = (n: number) => { const d = new Date(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - n); return iso(d); };

describe("owner operations", () => {
  it("whatsapp numbers get a country code", () => {
    expect(whatsappNumber("97 12 34 56")).toBe("22997123456");
    expect(whatsappNumber("+229 01 97 12 34 56")).toBe("2290197123456");
    expect(whatsappNumber("0033612345678")).toBe("33612345678");
    expect(whatsappNumber("12")).toBeNull();
  });

  it.skipIf(process.env.NEON_BRANCH !== "auth-demo-rehearsal-20261008")("runs properties, leases, payments and receipts end to end", async () => {
    const db = new Pool({connectionString: process.env.DATABASE_URL_UNPOOLED, max: 3, options: "-c lock_timeout=20000 -c statement_timeout=40000"});
    const owner = `test-owner-${randomUUID()}`, other = `test-other-${randomUUID()}`, tenantUser = `test-tenant-${randomUUID()}`;
    const orgs: string[] = [];
    try {
      await db.query(`INSERT INTO profiles(auth_user_id,full_name,kind,email) VALUES
        ($1,'Owner Test','owner',$2),($3,'Other Owner','owner',$4),($5,'Awa Locataire','tenant',$6)`,
        [owner, `${owner}@example.test`, other, `${other}@example.test`, tenantUser, `${tenantUser}@example.test`]);
      for (const [user, name] of [[owner, "Org Test"], [other, "Org Other"]]) {
        const id = (await db.query("INSERT INTO organizations(name,kind,created_by_auth_user_id) VALUES($1,'owner',$2) RETURNING id", [name, user])).rows[0].id;
        orgs.push(id);
        await db.query("INSERT INTO organization_members(organization_id,auth_user_id,role) VALUES($1,$2,'owner')", [id, user]);
      }

      // Properties and units
      const building = await createProperty(owner, {name: "Résidence Test", type: "Immeuble", address: "Cotonou", units: ["A1", "A2"]}, db);
      expect(building.units).toBe(2);
      const house = await createProperty(owner, {name: "Maison Test", type: "Maison"}, db);
      expect(house.units).toBe(1);
      await createUnit(owner, {propertyId: building.id, name: "A3"}, db);
      await expect(createUnit(other, {propertyId: building.id, name: "X"}, db)).rejects.toMatchObject({code: "NOT_FOUND"});
      await expect(createProperty(owner, {name: "Bad", type: "Château"}, db)).rejects.toMatchObject({code: "INVALID_INPUT"});
      await expect(getProperty(other, building.id, db)).rejects.toMatchObject({code: "NOT_FOUND"});

      // Lease generates dues from 2 months ago
      const tenant = await createTenant(owner, {fullName: "Awa Locataire", email: `${tenantUser}@example.test`, phone: "97 00 00 01"}, db);
      await db.query("UPDATE tenants SET auth_user_id=$1 WHERE id=$2", [tenantUser, tenant.id]);
      const options = await getLeaseOptions(owner, db);
      const a1 = (await getProperty(owner, building.id, db)).units.find(u => u.name === "A1")!;
      expect(options.units.some(u => u.id === a1.id)).toBe(true);
      const lease = await createLease(owner, {unitId: a1.id, tenantId: tenant.id, rentAmount: 50000, dueDay: 5, startsOn: monthsAgo(2)}, db);
      expect(lease.dues).toBeGreaterThanOrEqual(13);
      await expect(createLease(owner, {unitId: a1.id, tenantId: tenant.id, rentAmount: 50000, startsOn: monthsAgo(1)}, db)).rejects.toMatchObject({code: "UNIT_OCCUPIED"});
      await expect(createLease(other, {unitId: a1.id, tenantId: tenant.id, rentAmount: 50000, startsOn: monthsAgo(1)}, db)).rejects.toMatchObject({code: "NOT_FOUND"});
      expect((await getProperty(owner, building.id, db)).units.find(u => u.id === a1.id)!.status).toBe("occupied");
      expect((await getLeaseOptions(owner, db)).units.some(u => u.id === a1.id)).toBe(false);

      // Reminders list late dues with a WhatsApp link
      const {reminders} = await listReminders(owner, db);
      expect(reminders.filter(r => r.kind === "late").length).toBeGreaterThanOrEqual(2);
      expect(reminders[0].whatsapp).toContain("https://wa.me/22997000001?text=");

      // Owner records a bank deposit covering two months and a half
      const recorded = await recordPayment(owner, {tenantId: tenant.id, amount: 125000, method: "bank_deposit", paymentDate: iso(new Date()), reference: "BORD-1"}, db);
      expect(recorded.receipts).toHaveLength(2);
      await expect(recordPayment(owner, {tenantId: tenant.id, amount: 999_999_999, method: "cash", paymentDate: iso(new Date())}, db)).rejects.toMatchObject({code: "AMOUNT_TOO_HIGH"});
      await expect(recordPayment(other, {tenantId: tenant.id, amount: 1000, method: "cash", paymentDate: iso(new Date())}, db)).rejects.toMatchObject({code: "NOT_FOUND"});
      await expect(recordPayment(owner, {tenantId: tenant.id, amount: 1000, method: "bitcoin", paymentDate: iso(new Date())}, db)).rejects.toMatchObject({code: "INVALID_INPUT"});
      const dues = await db.query("SELECT amount_paid::int AS paid, status FROM rent_dues WHERE lease_id=$1 ORDER BY due_on LIMIT 3", [lease.id]);
      expect(dues.rows).toEqual([{paid: 50000, status: "paid"}, {paid: 50000, status: "paid"}, {paid: 25000, status: "partial"}]);

      // Tenant declares the rest, landlord rejects without reason, then confirms
      await addPayoutAccount(owner, {kind: "bank", label: "Ecobank", holder: "Owner Test", number: "BJ066 0001"}, db);
      expect((await getTenantPayoutAccounts(tenantUser, db)).map(a => a.label)).toEqual(["Ecobank"]);
      const declared = await declarePayment(tenantUser, {amount: 25000, method: "bank_transfer", paymentDate: iso(new Date()), reference: "VIR-77"}, db);
      await expect(declarePayment(tenantUser, {amount: 25000, method: "cash", paymentDate: iso(new Date()), reference: "X1"}, db)).rejects.toMatchObject({code: "INVALID_INPUT"});
      await expect(declarePayment(owner, {amount: 25000, method: "bank_transfer", paymentDate: iso(new Date()), reference: "X1"}, db)).rejects.toMatchObject({code: "FORBIDDEN"});
      expect((await listPendingPayments(owner, db)).map(p => p.id)).toEqual([declared.id]);
      expect(await listPendingPayments(other, db)).toEqual([]);
      await expect(reviewPayment(owner, declared.id, {confirm: false}, db)).rejects.toMatchObject({code: "REASON_REQUIRED"});
      await expect(reviewPayment(other, declared.id, {confirm: true}, db)).rejects.toMatchObject({code: "NOT_FOUND"});
      const reviewed = await reviewPayment(owner, declared.id, {confirm: true}, db);
      expect(reviewed.receipts).toHaveLength(1);
      await expect(reviewPayment(owner, declared.id, {confirm: true}, db)).rejects.toMatchObject({code: "NOT_PENDING"});
      expect((await getTenantPaymentStatus(tenantUser, db))[0].status).toBe("paid");

      // A rejected declaration keeps its reason for the tenant
      const second = await declarePayment(tenantUser, {amount: 10000, method: "mobile_money", paymentDate: iso(new Date()), reference: "MP123"}, db);
      await reviewPayment(owner, second.id, {confirm: false, reason: "Introuvable sur le relevé"}, db);
      expect((await getTenantPaymentStatus(tenantUser, db)).find(p => p.id === second.id)).toMatchObject({status: "rejected", reason: "Introuvable sur le relevé"});

      // Balances, reports and CSV
      const balance = (await listTenantBalances(owner, db)).find(t => t.id === tenant.id)!;
      expect(balance.due).toBeLessThanOrEqual(50000);
      const reports = await getReports(owner, db);
      expect(reports.monthly).toHaveLength(6);
      expect(reports.monthly.at(-1)!.collected).toBe(150000);
      expect(reports.methods.map(m => m.method).sort()).toEqual(["bank_deposit", "bank_transfer"]);
      const csv = await paymentsCsv(owner, db);
      expect(csv).toContain("Awa Locataire;125000;bank_deposit;paid;BORD-1");

      // Settings
      await renameOrganization(owner, {name: "Org Test Renommée"}, db);
      const accounts = await listPayoutAccounts(owner, db);
      await expect(deletePayoutAccount(other, accounts[0].id, db)).rejects.toMatchObject({code: "NOT_FOUND"});
      await deletePayoutAccount(owner, accounts[0].id, db);

      // Ending the lease cancels unpaid future dues and frees the unit; a used property cannot be deleted
      await endLease(owner, lease.id, {endsOn: iso(new Date())}, db);
      const future = await db.query("SELECT count(*)::int AS n FROM rent_dues WHERE lease_id=$1 AND status<>'cancelled' AND period_start>CURRENT_DATE", [lease.id]);
      expect(future.rows[0].n).toBe(0);
      expect((await getProperty(owner, building.id, db)).units.find(u => u.id === a1.id)!.status).toBe("vacant");
      await expect(deleteProperty(owner, building.id, db)).rejects.toMatchObject({code: "UNIT_OCCUPIED"});
      await deleteProperty(owner, house.id, db);
    } finally {
      if (orgs.length) {
        await db.query("DELETE FROM receipts WHERE organization_id=ANY($1::uuid[])", [orgs]);
        await db.query("DELETE FROM payment_allocations WHERE payment_id IN (SELECT id FROM payments WHERE organization_id=ANY($1::uuid[]))", [orgs]);
        await db.query("DELETE FROM payments WHERE organization_id=ANY($1::uuid[])", [orgs]);
        await db.query("DELETE FROM leases WHERE organization_id=ANY($1::uuid[])", [orgs]);
        await db.query("DELETE FROM organizations WHERE id=ANY($1::uuid[])", [orgs]);
      }
      await db.query("DELETE FROM profiles WHERE auth_user_id=ANY($1::text[])", [[owner, other, tenantUser]]);
      await db.end();
    }
  }, 120_000);
});
