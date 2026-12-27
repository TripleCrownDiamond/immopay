import type {Pool, PoolClient} from "pg";
import {requireOrganization} from "../db/access";
import {getPool} from "../db/pool";
import {generateRentDues} from "../rent/generate-dues";
import {AdminError, integer, isoDate, uuid} from "./errors";

const DAY = 86_400_000;

/** Status of a due from its amounts and date. "due" covers the 10 days before the due date. */
export function dueStatus(expected: number, paid: number, dueOn: string, today = new Date().toISOString().slice(0, 10)) {
  if (paid >= expected) return "paid";
  if (paid > 0) return "partial";
  if (dueOn < today) return "overdue";
  return Date.parse(dueOn) - Date.parse(today) <= 10 * DAY ? "due" : "upcoming";
}

async function insertDues(client: PoolClient, organizationId: string, lease: {id: string; rent: number; dueDay: number; startsOn: string; endsOn: string | null; anchorDay?: number}, horizonMonths: number) {
  const dues = generateRentDues({id: lease.id, rentAmount: lease.rent, recurringCharges: 0, frequency: "monthly", dueDay: lease.dueDay, startsOn: lease.startsOn, endsOn: lease.endsOn ?? undefined, anchorDay: lease.anchorDay}, horizonMonths);
  const r = await client.query(`INSERT INTO rent_dues(organization_id,lease_id,period_start,period_end,due_on,amount_expected,amount_paid,status)
    SELECT $1,$2,s,e,d,a,0,st FROM unnest($3::date[],$4::date[],$5::date[],$6::bigint[],$7::text[]) AS x(s,e,d,a,st)
    ON CONFLICT (lease_id,period_start,period_end) DO NOTHING`,
    [organizationId, lease.id, dues.map(d => d.periodStart), dues.map(d => d.periodEnd), dues.map(d => d.dueOn),
      dues.map(d => d.amountExpected), dues.map(d => dueStatus(d.amountExpected, 0, d.dueOn))]);
  return r.rowCount ?? 0;
}

export async function createLease(userId: string, input: Record<string, unknown>, db: Pool = getPool()) {
  const unitId = uuid(input.unitId);
  const tenantId = uuid(input.tenantId);
  const rent = integer(input.rentAmount, 1000, 100_000_000);
  const dueDay = integer(input.dueDay ?? 5, 1, 28);
  const deposit = integer(input.depositAmount ?? 0, 0, 1_000_000_000);
  const startsOn = isoDate(input.startsOn);
  const endsOn = input.endsOn ? isoDate(input.endsOn) : null;
  if (endsOn && endsOn <= startsOn) throw new AdminError("INVALID_INPUT");
  const membership = await requireOrganization(userId, undefined, db);
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const unit = await client.query("SELECT id FROM units WHERE id=$1 AND organization_id=$2 FOR UPDATE", [unitId, membership.organizationId]);
    const tenant = await client.query("SELECT id FROM tenants WHERE id=$1 AND organization_id=$2", [tenantId, membership.organizationId]);
    if (!unit.rows[0] || !tenant.rows[0]) throw new AdminError("NOT_FOUND");
    const active = await client.query("SELECT 1 FROM leases WHERE unit_id=$1 AND active", [unitId]);
    if (active.rows[0]) throw new AdminError("UNIT_OCCUPIED");
    const lease = await client.query(`INSERT INTO leases(organization_id,unit_id,tenant_id,rent_amount,starts_on,ends_on,due_day,deposit_amount)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`, [membership.organizationId, unitId, tenantId, rent, startsOn, endsOn, dueDay, deposit]);
    const id = lease.rows[0].id as string;
    // Dues from the start date up to 12 months ahead of today, so past months can be recorded too.
    const months = Math.max(12, Math.ceil((Date.now() - Date.parse(startsOn)) / (30 * DAY)) + 12);
    const dues = await insertDues(client, membership.organizationId, {id, rent, dueDay, startsOn, endsOn}, months);
    await client.query("UPDATE units SET status='occupied' WHERE id=$1 AND organization_id=$2", [unitId, membership.organizationId]);
    await client.query("COMMIT");
    return {id, dues};
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

/** Ends a lease: future unpaid dues are cancelled and the unit becomes vacant. */
export async function endLease(userId: string, leaseId: string, input: Record<string, unknown>, db: Pool = getPool()) {
  const id = uuid(leaseId);
  const endsOn = isoDate(input.endsOn);
  const membership = await requireOrganization(userId, undefined, db);
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const lease = await client.query(`UPDATE leases SET active=false, ends_on=$3 WHERE id=$1 AND organization_id=$2 AND active RETURNING unit_id`,
      [id, membership.organizationId, endsOn]);
    if (!lease.rows[0]) throw new AdminError("NOT_FOUND");
    await client.query(`UPDATE rent_dues SET status='cancelled' WHERE lease_id=$1 AND organization_id=$2 AND period_start>$3 AND amount_paid=0`,
      [id, membership.organizationId, endsOn]);
    await client.query("UPDATE units SET status='vacant' WHERE id=$1 AND organization_id=$2", [lease.rows[0].unit_id, membership.organizationId]);
    await client.query("COMMIT");
    return {id};
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Keeps the dues of running leases 12 months ahead of today, each lease continuing from its last period.
 * A fixed-term lease stops at its end date. There is no scheduled job, so this runs on page load.
 */
export async function extendDues(organizationId: string, db: Pool = getPool()) {
  const toExtend = `FROM leases l JOIN LATERAL (SELECT max(period_end) AS period_end FROM rent_dues WHERE lease_id=l.id) last ON last.period_end IS NOT NULL
    WHERE l.organization_id=$1 AND l.active AND last.period_end<CURRENT_DATE+interval '12 months' AND (l.ends_on IS NULL OR last.period_end<l.ends_on)`;
  if (!(await db.query(`SELECT 1 ${toExtend} LIMIT 1`, [organizationId])).rows[0]) return;
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    // The lock keeps a lease from being ended meanwhile; a lease already locked is left to the other request.
    const leases = await client.query(`SELECT l.id, l.rent_amount::text AS rent, l.due_day AS "dueDay", extract(day FROM l.starts_on)::int AS "anchorDay",
        to_char(last.period_end+1,'YYYY-MM-DD') AS "startsOn",
        to_char(LEAST(l.ends_on,CURRENT_DATE+interval '12 months'),'YYYY-MM-DD') AS "endsOn" ${toExtend} FOR UPDATE OF l SKIP LOCKED`, [organizationId]);
    // "endsOn" is the limit here, so the horizon only has to be far enough.
    for (const lease of leases.rows) await insertDues(client, organizationId, {...lease, rent: Number(lease.rent)}, 1200);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

/** Same for the leases of a tenant, whose landlords may not have opened ImmoPay for a while. */
export async function extendTenantDues(userId: string, db: Pool = getPool()) {
  const result = await db.query(`SELECT DISTINCT l.organization_id AS id FROM leases l
    JOIN tenants t ON t.id=l.tenant_id AND t.organization_id=l.organization_id WHERE t.auth_user_id=$1 AND l.active`, [userId]);
  for (const {id} of result.rows) await extendDues(id, db);
}

/** Adds the missing dues, then recomputes statuses of open dues (overdue as dates pass). Cheap enough to run on page load. */
export async function refreshDueStatuses(organizationId: string, db: Pool = getPool()) {
  await extendDues(organizationId, db);
  await db.query(`UPDATE rent_dues SET status = CASE
      WHEN amount_paid>=amount_expected THEN 'paid'
      WHEN amount_paid>0 THEN 'partial'
      WHEN due_on<CURRENT_DATE THEN 'overdue'
      WHEN due_on<=CURRENT_DATE+10 THEN 'due'
      ELSE 'upcoming' END
    WHERE organization_id=$1 AND status NOT IN ('paid','cancelled')`, [organizationId]);
}
