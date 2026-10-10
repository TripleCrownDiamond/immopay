import type {Pool} from "pg";
import {requireOrganization} from "../db/access";
import {getPool} from "../db/pool";
import {AdminError, optionalText, text, uuid} from "./errors";

export const PROPERTY_TYPES = ["Immeuble", "Maison", "Villa", "Appartement", "Boutique", "Bureau", "Entrepôt", "Terrain"] as const;

export async function createProperty(userId: string, input: Record<string, unknown>, db: Pool = getPool()) {
  const name = text(input.name, 2, 120);
  const type = text(input.type, 2, 40);
  if (!(PROPERTY_TYPES as readonly string[]).includes(type)) throw new AdminError("INVALID_INPUT");
  const address = optionalText(input.address, 200);
  const unitNames = Array.isArray(input.units) ? input.units.map(u => text(u, 1, 60)).slice(0, 100) : [];
  const membership = await requireOrganization(userId, undefined, db);
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const property = await client.query(`INSERT INTO properties(organization_id,name,type,address) VALUES($1,$2,$3,$4) RETURNING id`,
      [membership.organizationId, name, type, address]);
    const id = property.rows[0].id as string;
    // A single house or shop is one rentable unit; buildings list theirs.
    const names = unitNames.length ? unitNames : [name];
    for (const unit of names) {
      await client.query(`INSERT INTO units(organization_id,property_id,name,status) VALUES($1,$2,$3,'vacant')`, [membership.organizationId, id, unit]);
    }
    await client.query("COMMIT");
    return {id, units: names.length};
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function createUnit(userId: string, input: Record<string, unknown>, db: Pool = getPool()) {
  const propertyId = uuid(input.propertyId);
  const name = text(input.name, 1, 60);
  const membership = await requireOrganization(userId, undefined, db);
  const result = await db.query(`INSERT INTO units(organization_id,property_id,name,status)
    SELECT organization_id,id,$3,'vacant' FROM properties WHERE id=$1 AND organization_id=$2 RETURNING id`,
    [propertyId, membership.organizationId, name]);
  if (!result.rows[0]) throw new AdminError("NOT_FOUND");
  return {id: result.rows[0].id as string};
}

export async function updateProperty(userId: string, propertyId: string, input: Record<string, unknown>, db: Pool = getPool()) {
  const id = uuid(propertyId);
  const name = text(input.name, 2, 120);
  const address = optionalText(input.address, 200);
  const membership = await requireOrganization(userId, undefined, db);
  const result = await db.query(`UPDATE properties SET name=$3,address=$4 WHERE id=$1 AND organization_id=$2 RETURNING id`,
    [id, membership.organizationId, name, address]);
  if (!result.rows[0]) throw new AdminError("NOT_FOUND");
  return {id};
}

/** Deletes a property only when none of its units has ever had a lease. */
export async function deleteProperty(userId: string, propertyId: string, db: Pool = getPool()) {
  const id = uuid(propertyId);
  const membership = await requireOrganization(userId, undefined, db);
  const used = await db.query(`SELECT 1 FROM leases l JOIN units u ON u.id=l.unit_id AND u.organization_id=l.organization_id
    WHERE u.property_id=$1 AND l.organization_id=$2 LIMIT 1`, [id, membership.organizationId]);
  if (used.rows[0]) throw new AdminError("UNIT_OCCUPIED");
  const result = await db.query("DELETE FROM properties WHERE id=$1 AND organization_id=$2 RETURNING id", [id, membership.organizationId]);
  if (!result.rows[0]) throw new AdminError("NOT_FOUND");
  return {id};
}

export async function getProperty(userId: string, propertyId: string, db: Pool = getPool()) {
  const id = uuid(propertyId);
  const membership = await requireOrganization(userId, undefined, db);
  const property = await db.query(`SELECT id,name,type,address FROM properties WHERE id=$1 AND organization_id=$2`, [id, membership.organizationId]);
  if (!property.rows[0]) throw new AdminError("NOT_FOUND");
  const units = await db.query(`SELECT u.id,u.name,u.status,
      l.id AS "leaseId", l.rent_amount::text AS rent, t.full_name AS tenant, t.id AS "tenantId",
      COALESCE((SELECT SUM(d.amount_expected-d.amount_paid) FROM rent_dues d
        WHERE d.lease_id=l.id AND d.due_on<CURRENT_DATE AND d.status<>'cancelled'),0)::text AS overdue
    FROM units u
    LEFT JOIN leases l ON l.unit_id=u.id AND l.organization_id=u.organization_id AND l.active
    LEFT JOIN tenants t ON t.id=l.tenant_id AND t.organization_id=l.organization_id
    WHERE u.property_id=$1 AND u.organization_id=$2 ORDER BY u.name`, [id, membership.organizationId]);
  return {
    membership,
    property: property.rows[0] as {id: string; name: string; type: string; address: string | null},
    units: units.rows.map(r => ({...r, rent: r.rent === null ? null : Number(r.rent), overdue: Number(r.overdue)})) as
      {id: string; name: string; status: string; leaseId: string | null; rent: number | null; tenant: string | null; tenantId: string | null; overdue: number}[],
  };
}

/** Units and tenants available to start a lease. */
export async function getLeaseOptions(userId: string, db: Pool = getPool()) {
  const membership = await requireOrganization(userId, undefined, db);
  const [units, tenants] = await Promise.all([
    db.query(`SELECT u.id, p.name || ' · ' || u.name AS label FROM units u
      JOIN properties p ON p.id=u.property_id AND p.organization_id=u.organization_id
      WHERE u.organization_id=$1 AND NOT EXISTS (SELECT 1 FROM leases l WHERE l.unit_id=u.id AND l.active)
      ORDER BY p.name,u.name`, [membership.organizationId]),
    db.query(`SELECT id, full_name AS label FROM tenants WHERE organization_id=$1 ORDER BY full_name`, [membership.organizationId]),
  ]);
  return {membership, units: units.rows as {id: string; label: string}[], tenants: tenants.rows as {id: string; label: string}[]};
}
