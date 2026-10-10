import {randomBytes} from "node:crypto";
import type {Pool, PoolClient} from "pg";
import {requireOrganization, requireTenant} from "../db/access";
import {getPool} from "../db/pool";
import {allocatePayment} from "../payments/allocation";
import {AdminError, integer, isoDate, optionalText, text, uuid} from "./errors";
import {dueStatus} from "./leases";

export {OFFLINE_METHODS, METHOD_LABELS, type OfflineMethod} from "./methods";
import {OFFLINE_METHODS, type OfflineMethod} from "./methods";

const method = (v: unknown): OfflineMethod => {
  if (typeof v !== "string" || !(OFFLINE_METHODS as readonly string[]).includes(v)) throw new AdminError("INVALID_INPUT");
  return v as OfflineMethod;
};
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const code = (date: string) => `IMP-${date.slice(2, 4)}${date.slice(5, 7)}-${[...randomBytes(6)].map(b => ALPHABET[b % ALPHABET.length]).join("")}`;
const reference = (prefix: string) => `${prefix}-${[...randomBytes(8)].map(b => ALPHABET[b % ALPHABET.length]).join("")}`;

/**
 * Allocates a paid payment to the tenant's oldest open dues and issues a receipt for each due
 * that becomes fully paid. Runs inside the caller's transaction.
 */
async function applyPayment(client: PoolClient, organizationId: string, paymentId: string, tenantId: string, amount: number, paidOn: string) {
  const dues = await client.query(`SELECT d.id, d.amount_expected::bigint AS expected, d.amount_paid::bigint AS paid, to_char(d.due_on,'YYYY-MM-DD') AS "dueOn"
    FROM rent_dues d JOIN leases l ON l.id=d.lease_id AND l.organization_id=d.organization_id
    WHERE d.organization_id=$1 AND l.tenant_id=$2 AND d.status<>'cancelled' AND d.amount_paid<d.amount_expected
    ORDER BY d.due_on, d.period_start, d.id FOR UPDATE OF d`, [organizationId, tenantId]);
  const open = dues.rows.map(r => ({id: r.id as string, amountExpected: Number(r.expected), amountPaid: Number(r.paid), dueOn: r.dueOn as string}));
  if (!open.length) throw new AdminError("NOTHING_DUE");
  const outstanding = open.reduce((s, d) => s + d.amountExpected - d.amountPaid, 0);
  if (amount > outstanding) throw new AdminError("AMOUNT_TOO_HIGH");
  const receipts: string[] = [];
  for (const a of allocatePayment(amount, open)) {
    const due = open.find(d => d.id === a.rentDueId)!;
    const paid = due.amountPaid + a.amount;
    await client.query("INSERT INTO payment_allocations(payment_id,rent_due_id,amount) VALUES($1,$2,$3)", [paymentId, due.id, a.amount]);
    await client.query("UPDATE rent_dues SET amount_paid=$2, status=$3 WHERE id=$1", [due.id, paid, dueStatus(due.amountExpected, paid, due.dueOn)]);
    if (paid >= due.amountExpected) {
      const publicCode = code(paidOn);
      await client.query(`INSERT INTO receipts(organization_id,rent_due_id,public_code,amount,issued_at,on_time,payment_id)
        VALUES($1,$2,$3,$4,now(),$5,$6) ON CONFLICT (rent_due_id) DO NOTHING`,
        [organizationId, due.id, publicCode, due.amountExpected, paidOn <= due.dueOn, paymentId]);
      receipts.push(publicCode);
    }
  }
  return receipts;
}

async function inTransaction<T>(db: Pool, run: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const result = await run(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

/** Owner or agency records a payment received outside ImmoPay. It is applied immediately. */
export async function recordPayment(userId: string, input: Record<string, unknown>, db: Pool = getPool()) {
  const tenantId = uuid(input.tenantId);
  const amount = integer(input.amount, 1, 1_000_000_000);
  const m = method(input.method);
  const paidOn = isoDate(input.paymentDate);
  if (paidOn > new Date().toISOString().slice(0, 10)) throw new AdminError("INVALID_INPUT");
  const bankReference = optionalText(input.reference, 80);
  const note = optionalText(input.note, 300);
  const membership = await requireOrganization(userId, undefined, db);
  return inTransaction(db, async client => {
    const tenant = await client.query("SELECT id FROM tenants WHERE id=$1 AND organization_id=$2", [tenantId, membership.organizationId]);
    if (!tenant.rows[0]) throw new AdminError("NOT_FOUND");
    const payment = await client.query(`INSERT INTO payments(organization_id,tenant_id,internal_reference,amount,method,status,paid_at,payment_date,bank_reference,note,recorded_by_auth_user_id)
      VALUES($1,$2,$3,$4,$5,'paid',$6::date,$6::date,$7,$8,$9) RETURNING id`,
      [membership.organizationId, tenantId, reference("REC"), amount, m, paidOn, bankReference, note, userId]);
    const id = payment.rows[0].id as string;
    const receipts = await applyPayment(client, membership.organizationId, id, tenantId, amount, paidOn);
    return {id, receipts};
  });
}

/** Tenant declares a payment made outside ImmoPay; it waits for the landlord's review. */
export async function declarePayment(userId: string, input: Record<string, unknown>, db: Pool = getPool()) {
  const amount = integer(input.amount, 1, 1_000_000_000);
  const m = method(input.method);
  if (m === "cash") throw new AdminError("INVALID_INPUT");
  const paidOn = isoDate(input.paymentDate);
  if (paidOn > new Date().toISOString().slice(0, 10)) throw new AdminError("INVALID_INPUT");
  const bankReference = text(input.reference, 2, 80);
  const note = optionalText(input.note, 300);
  await requireTenant(userId, db);
  const lease = await db.query(`SELECT t.id AS "tenantId", t.organization_id AS "organizationId" FROM tenants t
    JOIN leases l ON l.tenant_id=t.id AND l.organization_id=t.organization_id AND l.active
    WHERE t.auth_user_id=$1 ORDER BY l.starts_on DESC LIMIT 1`, [userId]);
  if (!lease.rows[0]) throw new AdminError("NO_ACTIVE_LEASE");
  const {tenantId, organizationId} = lease.rows[0];
  const payment = await db.query(`INSERT INTO payments(organization_id,tenant_id,internal_reference,amount,method,status,payment_date,bank_reference,note,declared_by_auth_user_id)
    VALUES($1,$2,$3,$4,$5,'pending',$6,$7,$8,$9) RETURNING id`,
    [organizationId, tenantId, reference("DEC"), amount, m, paidOn, bankReference, note, userId]);
  return {id: payment.rows[0].id as string};
}

/** Landlord confirms (allocates and issues receipts) or rejects a declared payment. */
export async function reviewPayment(userId: string, paymentId: string, input: Record<string, unknown>, db: Pool = getPool()) {
  const id = uuid(paymentId);
  const confirm = input.confirm === true;
  const reason = confirm ? null : optionalText(input.reason, 300);
  if (!confirm && !reason) throw new AdminError("REASON_REQUIRED");
  const membership = await requireOrganization(userId, undefined, db);
  return inTransaction(db, async client => {
    const p = await client.query(`SELECT tenant_id AS "tenantId", amount::bigint AS amount, to_char(payment_date,'YYYY-MM-DD') AS "paidOn", status
      FROM payments WHERE id=$1 AND organization_id=$2 FOR UPDATE`, [id, membership.organizationId]);
    if (!p.rows[0]) throw new AdminError("NOT_FOUND");
    if (p.rows[0].status !== "pending") throw new AdminError("NOT_PENDING");
    if (!confirm) {
      await client.query(`UPDATE payments SET status='rejected', rejection_reason=$2, reviewed_by_auth_user_id=$3, reviewed_at=now() WHERE id=$1`, [id, reason, userId]);
      return {id, receipts: [] as string[]};
    }
    const paidOn = p.rows[0].paidOn ?? new Date().toISOString().slice(0, 10);
    await client.query(`UPDATE payments SET status='paid', paid_at=$2::date, reviewed_by_auth_user_id=$3, reviewed_at=now() WHERE id=$1`, [id, paidOn, userId]);
    const receipts = await applyPayment(client, membership.organizationId, id, p.rows[0].tenantId, Number(p.rows[0].amount), paidOn);
    return {id, receipts};
  });
}

export async function listPendingPayments(userId: string, db: Pick<Pool, "query"> = getPool()) {
  const membership = await requireOrganization(userId, undefined, db);
  const result = await db.query(`SELECT p.id, t.full_name AS tenant, p.amount::text AS amount, p.method, p.bank_reference AS reference, p.note,
      to_char(p.payment_date,'DD/MM/YYYY') AS "paidOn", to_char(p.created_at,'DD/MM/YYYY') AS "declaredOn"
    FROM payments p JOIN tenants t ON t.id=p.tenant_id AND t.organization_id=p.organization_id
    WHERE p.organization_id=$1 AND p.status='pending' ORDER BY p.created_at DESC`, [membership.organizationId]);
  return result.rows.map(r => ({...r, amount: Number(r.amount)})) as {id: string; tenant: string; amount: number; method: string; reference: string | null; note: string | null; paidOn: string | null; declaredOn: string}[];
}

/** Tenants with what they still owe, for the payment form. */
export async function listTenantBalances(userId: string, db: Pick<Pool, "query"> = getPool()) {
  const membership = await requireOrganization(userId, undefined, db);
  const result = await db.query(`SELECT t.id, t.full_name AS name,
      COALESCE(SUM(d.amount_expected-d.amount_paid) FILTER (WHERE d.due_on<=CURRENT_DATE+10),0)::text AS due,
      COALESCE(SUM(d.amount_expected-d.amount_paid),0)::text AS total
    FROM tenants t
    LEFT JOIN leases l ON l.tenant_id=t.id AND l.organization_id=t.organization_id
    LEFT JOIN rent_dues d ON d.lease_id=l.id AND d.organization_id=l.organization_id AND d.status<>'cancelled'
    WHERE t.organization_id=$1 GROUP BY t.id ORDER BY t.full_name`, [membership.organizationId]);
  return result.rows.map(r => ({id: r.id as string, name: r.name as string, due: Number(r.due), total: Number(r.total)}));
}

export async function getTenantPaymentStatus(userId: string, db: Pick<Pool, "query"> = getPool()) {
  await requireTenant(userId, db);
  const result = await db.query(`SELECT p.id, p.amount::text AS amount, p.method, p.status, p.rejection_reason AS reason,
      to_char(p.payment_date,'DD/MM/YYYY') AS "paidOn"
    FROM payments p JOIN tenants t ON t.id=p.tenant_id AND t.organization_id=p.organization_id
    WHERE t.auth_user_id=$1 AND p.declared_by_auth_user_id=$1 ORDER BY p.created_at DESC LIMIT 10`, [userId]);
  return result.rows.map(r => ({...r, amount: Number(r.amount)})) as {id: string; amount: number; method: string; status: string; reason: string | null; paidOn: string | null}[];
}

export async function getTenantPayoutAccounts(userId: string, db: Pick<Pool, "query"> = getPool()) {
  await requireTenant(userId, db);
  const result = await db.query(`SELECT a.id, a.kind, a.label, a.holder_name AS holder, a.account_number AS number, o.name AS landlord
    FROM payout_accounts a JOIN organizations o ON o.id=a.organization_id
    WHERE a.organization_id IN (SELECT t.organization_id FROM tenants t JOIN leases l ON l.tenant_id=t.id AND l.active WHERE t.auth_user_id=$1)
    ORDER BY a.kind, a.label`, [userId]);
  return result.rows as {id: string; kind: "bank" | "mobile_money"; label: string; holder: string; number: string; landlord: string}[];
}
