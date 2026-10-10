import type {Pool} from "pg";
import {requireOrganization} from "../db/access";
import {getPool} from "../db/pool";
import {AdminError, text, uuid} from "./errors";

export async function renameOrganization(userId: string, input: Record<string, unknown>, db: Pick<Pool, "query"> = getPool()) {
  const name = text(input.name, 2, 120);
  const membership = await requireOrganization(userId, undefined, db);
  await db.query("UPDATE organizations SET name=$2 WHERE id=$1", [membership.organizationId, name]);
  return {name};
}

export async function listPayoutAccounts(userId: string, db: Pick<Pool, "query"> = getPool()) {
  const membership = await requireOrganization(userId, undefined, db);
  const result = await db.query(`SELECT id, kind, label, holder_name AS holder, account_number AS number
    FROM payout_accounts WHERE organization_id=$1 ORDER BY created_at`, [membership.organizationId]);
  return result.rows as {id: string; kind: "bank" | "mobile_money"; label: string; holder: string; number: string}[];
}

export async function addPayoutAccount(userId: string, input: Record<string, unknown>, db: Pick<Pool, "query"> = getPool()) {
  const kind = input.kind === "mobile_money" ? "mobile_money" : input.kind === "bank" ? "bank" : null;
  if (!kind) throw new AdminError("INVALID_INPUT");
  const label = text(input.label, 2, 80);
  const holder = text(input.holder, 2, 120);
  const number = text(input.number, 4, 60);
  const membership = await requireOrganization(userId, undefined, db);
  const count = await db.query("SELECT count(*)::int AS n FROM payout_accounts WHERE organization_id=$1", [membership.organizationId]);
  if (count.rows[0].n >= 10) throw new AdminError("INVALID_INPUT");
  const result = await db.query(`INSERT INTO payout_accounts(organization_id,kind,label,holder_name,account_number) VALUES($1,$2,$3,$4,$5) RETURNING id`,
    [membership.organizationId, kind, label, holder, number]);
  return {id: result.rows[0].id as string};
}

export async function deletePayoutAccount(userId: string, accountId: string, db: Pick<Pool, "query"> = getPool()) {
  const id = uuid(accountId);
  const membership = await requireOrganization(userId, undefined, db);
  const result = await db.query("DELETE FROM payout_accounts WHERE id=$1 AND organization_id=$2 RETURNING id", [id, membership.organizationId]);
  if (!result.rows[0]) throw new AdminError("NOT_FOUND");
  return {id};
}
