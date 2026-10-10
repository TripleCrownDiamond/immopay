import type {Pool} from "pg";
import {AccessError, listMemberships} from "../db/access";
import {getPool} from "../db/pool";
import {AdminError} from "./errors";

export type ReceiptDocument = {
  code: string; amount: number; issuedOn: string; periodStart: string; periodEnd: string; dueOn: string; onTime: boolean;
  tenant: string; unit: string; property: string; address: string | null; landlord: string; method: string | null; paidOn: string | null;
};

/** A receipt readable by members of its organization or by the tenant it belongs to. */
export async function getReceipt(userId: string, code: string, db: Pick<Pool, "query"> = getPool()): Promise<ReceiptDocument> {
  if (!userId) throw new AccessError("UNAUTHENTICATED");
  const clean = code.trim();
  if (!clean || clean.length > 80) throw new AdminError("NOT_FOUND");
  const result = await db.query(`SELECT r.public_code AS code, r.amount::text AS amount, r.on_time AS "onTime", r.organization_id AS org, t.auth_user_id AS "tenantUser",
      to_char(r.issued_at AT TIME ZONE 'UTC','DD/MM/YYYY') AS "issuedOn",
      to_char(d.period_start,'DD/MM/YYYY') AS "periodStart", to_char(d.period_end,'DD/MM/YYYY') AS "periodEnd", to_char(d.due_on,'DD/MM/YYYY') AS "dueOn",
      t.full_name AS tenant, u.name AS unit, p.name AS property, p.address, o.name AS landlord,
      pay.method, to_char(COALESCE(pay.payment_date,pay.paid_at::date),'DD/MM/YYYY') AS "paidOn"
    FROM receipts r
    JOIN rent_dues d ON d.id=r.rent_due_id AND d.organization_id=r.organization_id
    JOIN leases l ON l.id=d.lease_id AND l.organization_id=d.organization_id
    JOIN tenants t ON t.id=l.tenant_id AND t.organization_id=l.organization_id
    JOIN units u ON u.id=l.unit_id AND u.organization_id=l.organization_id
    JOIN properties p ON p.id=u.property_id AND p.organization_id=u.organization_id
    JOIN organizations o ON o.id=r.organization_id
    LEFT JOIN payments pay ON pay.id=r.payment_id
    WHERE r.public_code=$1`, [clean]);
  const row = result.rows[0];
  if (!row) throw new AdminError("NOT_FOUND");
  const member = (await listMemberships(userId, db)).some(m => m.organizationId === row.org);
  if (!member && row.tenantUser !== userId) throw new AdminError("NOT_FOUND");
  const {org: _org, tenantUser: _tenant, ...doc} = row;
  return {...doc, amount: Number(doc.amount)};
}
