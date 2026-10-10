import type {Pool} from "pg";
import {requireOrganization} from "../db/access";
import {getPool} from "../db/pool";

export type Reminder = {
  dueId: string; tenant: string; phone: string | null; email: string | null; unit: string;
  dueOn: string; remaining: number; daysLate: number; kind: "before" | "today" | "late";
  message: string; whatsapp: string | null; mailto: string | null;
};

const money = (v: number) => `${new Intl.NumberFormat("fr-FR").format(v).replace(/ | /g, " ")} F`;

/** International digits for wa.me: keeps a country code, assumes Bénin (+229) for local numbers. */
export function whatsappNumber(phone: string | null): string | null {
  if (!phone) return null;
  let digits = phone.replace(/\D/g, "").replace(/^00/, "");
  if (digits.length < 8) return null;
  if (digits.length <= 10 && !digits.startsWith("229")) digits = `229${digits}`;
  return digits;
}

export function reminderMessage(r: {tenant: string; unit: string; dueOn: string; remaining: number; daysLate: number; organization: string}) {
  const first = r.tenant.split(" ")[0];
  const when = r.daysLate > 0 ? `était à régler le ${r.dueOn} (${r.daysLate} jour${r.daysLate > 1 ? "s" : ""} de retard)` : r.daysLate === 0 ? "est à régler aujourd’hui" : `est à régler avant le ${r.dueOn}`;
  return `Bonjour ${first}, votre loyer de ${money(r.remaining)} pour ${r.unit} ${when}. Vous pouvez payer et retrouver vos quittances dans votre espace ImmoPay. Merci. ${r.organization}`;
}

/** Dues to remind: unpaid and due within 5 days, or late. */
export async function listReminders(userId: string, db: Pick<Pool, "query"> = getPool()) {
  const membership = await requireOrganization(userId, undefined, db);
  const result = await db.query(`SELECT d.id AS "dueId", t.full_name AS tenant, t.phone, t.email, p.name || ' · ' || u.name AS unit,
      to_char(d.due_on,'DD/MM/YYYY') AS "dueOn", (d.amount_expected-d.amount_paid)::text AS remaining,
      (CURRENT_DATE-d.due_on)::int AS "daysLate"
    FROM rent_dues d
    JOIN leases l ON l.id=d.lease_id AND l.organization_id=d.organization_id
    JOIN tenants t ON t.id=l.tenant_id AND t.organization_id=l.organization_id
    JOIN units u ON u.id=l.unit_id AND u.organization_id=l.organization_id
    JOIN properties p ON p.id=u.property_id AND p.organization_id=u.organization_id
    WHERE d.organization_id=$1 AND d.status<>'cancelled' AND d.amount_paid<d.amount_expected AND d.due_on<=CURRENT_DATE+5
    ORDER BY d.due_on, t.full_name`, [membership.organizationId]);
  const reminders: Reminder[] = result.rows.map(row => {
    const remaining = Number(row.remaining), daysLate = Number(row.daysLate);
    const message = reminderMessage({...row, remaining, daysLate, organization: membership.organizationName});
    const wa = whatsappNumber(row.phone);
    return {...row, remaining, daysLate, kind: daysLate > 0 ? "late" : daysLate === 0 ? "today" : "before", message,
      whatsapp: wa ? `https://wa.me/${wa}?text=${encodeURIComponent(message)}` : null,
      mailto: row.email ? `mailto:${row.email}?subject=${encodeURIComponent("Rappel de loyer")}&body=${encodeURIComponent(message)}` : null};
  });
  return {membership, reminders};
}
