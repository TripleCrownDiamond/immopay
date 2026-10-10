import type {Pool} from "pg";
import {requireOrganization} from "../db/access";
import {getPool} from "../db/pool";

/** Counts that drive the dashboard's "to do" block and the first-steps checklist. */
export async function getDashboardTodo(userId: string, db: Pick<Pool, "query"> = getPool()) {
  const {organizationId} = await requireOrganization(userId, undefined, db);
  const r = await db.query(`SELECT
      (SELECT count(*) FROM properties WHERE organization_id=$1)::int AS properties,
      (SELECT count(*) FROM tenants WHERE organization_id=$1)::int AS tenants,
      (SELECT count(*) FROM leases WHERE organization_id=$1 AND active)::int AS leases,
      (SELECT count(*) FROM payments WHERE organization_id=$1 AND status='pending')::int AS pending,
      (SELECT count(*) FROM rent_dues WHERE organization_id=$1 AND status<>'cancelled' AND amount_paid<amount_expected AND due_on<CURRENT_DATE)::int AS late,
      (SELECT count(*) FROM payout_accounts WHERE organization_id=$1)::int AS accounts`, [organizationId]);
  return r.rows[0] as {properties: number; tenants: number; leases: number; pending: number; late: number; accounts: number};
}
