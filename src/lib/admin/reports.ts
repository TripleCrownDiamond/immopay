import type {Pool} from "pg";
import {requireOrganization} from "../db/access";
import {getPool} from "../db/pool";

export async function getReports(userId: string, db: Pick<Pool, "query"> = getPool()) {
  const membership = await requireOrganization(userId, undefined, db);
  const org = membership.organizationId;
  const [monthly, properties, arrears, methods] = await Promise.all([
    // Last 6 months: expected (by due date) and collected (by payment date).
    db.query(`WITH months AS (SELECT generate_series(date_trunc('month',CURRENT_DATE)-interval '5 months',date_trunc('month',CURRENT_DATE),interval '1 month')::date AS m)
      SELECT to_char(m,'YYYY-MM') AS month,
        COALESCE((SELECT SUM(amount_expected) FROM rent_dues WHERE organization_id=$1 AND status<>'cancelled' AND date_trunc('month',due_on)=m),0)::text AS expected,
        COALESCE((SELECT SUM(amount) FROM payments WHERE organization_id=$1 AND status='paid' AND date_trunc('month',COALESCE(payment_date,paid_at::date))=m),0)::text AS collected
      FROM months ORDER BY m`, [org]),
    db.query(`SELECT p.name, COUNT(u.id)::int AS units, COUNT(u.id) FILTER (WHERE u.status='occupied')::int AS occupied,
        COALESCE((SELECT SUM(d.amount_expected-d.amount_paid) FROM rent_dues d JOIN leases l ON l.id=d.lease_id
          JOIN units u2 ON u2.id=l.unit_id WHERE u2.property_id=p.id AND d.due_on<CURRENT_DATE AND d.status<>'cancelled'),0)::text AS overdue
      FROM properties p LEFT JOIN units u ON u.property_id=p.id AND u.organization_id=p.organization_id
      WHERE p.organization_id=$1 GROUP BY p.id ORDER BY p.name`, [org]),
    db.query(`SELECT t.full_name AS tenant, SUM(d.amount_expected-d.amount_paid)::text AS amount, MIN(d.due_on)::text AS since, COUNT(*)::int AS dues
      FROM rent_dues d JOIN leases l ON l.id=d.lease_id AND l.organization_id=d.organization_id
      JOIN tenants t ON t.id=l.tenant_id AND t.organization_id=l.organization_id
      WHERE d.organization_id=$1 AND d.due_on<CURRENT_DATE AND d.amount_paid<d.amount_expected AND d.status<>'cancelled'
      GROUP BY t.id ORDER BY SUM(d.amount_expected-d.amount_paid) DESC LIMIT 20`, [org]),
    db.query(`SELECT method, SUM(amount)::text AS amount, COUNT(*)::int AS count FROM payments
      WHERE organization_id=$1 AND status='paid' AND COALESCE(payment_date,paid_at::date)>=CURRENT_DATE-365 GROUP BY method ORDER BY SUM(amount) DESC`, [org]),
  ]);
  return {
    membership,
    monthly: monthly.rows.map(r => ({month: r.month as string, expected: Number(r.expected), collected: Number(r.collected)})),
    properties: properties.rows.map(r => ({name: r.name as string, units: r.units as number, occupied: r.occupied as number, overdue: Number(r.overdue)})),
    arrears: arrears.rows.map(r => ({tenant: r.tenant as string, amount: Number(r.amount), since: r.since as string, dues: r.dues as number})),
    methods: methods.rows.map(r => ({method: r.method as string, amount: Number(r.amount), count: r.count as number})),
  };
}

/** Payments of the last 12 months as CSV (semicolon separated, opens in French Excel). */
export async function paymentsCsv(userId: string, db: Pick<Pool, "query"> = getPool()) {
  const membership = await requireOrganization(userId, undefined, db);
  const result = await db.query(`SELECT to_char(COALESCE(p.payment_date,p.paid_at::date),'DD/MM/YYYY') AS date, t.full_name AS tenant,
      p.amount::text AS amount, p.method, p.status, COALESCE(p.bank_reference,'') AS reference, p.internal_reference AS internal
    FROM payments p JOIN tenants t ON t.id=p.tenant_id AND t.organization_id=p.organization_id
    WHERE p.organization_id=$1 AND COALESCE(p.payment_date,p.paid_at::date,p.created_at::date)>=CURRENT_DATE-365
    ORDER BY COALESCE(p.payment_date,p.paid_at::date) DESC NULLS LAST`, [membership.organizationId]);
  const cell = (v: string) => /[;"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
  const lines = [["Date", "Locataire", "Montant (F CFA)", "Moyen", "Statut", "Référence", "Référence ImmoPay"],
    ...result.rows.map(r => [r.date ?? "", r.tenant, r.amount, r.method, r.status, r.reference, r.internal])];
  return "﻿" + lines.map(l => l.map(v => cell(String(v))).join(";")).join("\r\n");
}
