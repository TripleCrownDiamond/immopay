export const dynamic = "force-dynamic";
import {CreditCard, Plus} from "lucide-react";
import {AppShell} from "@/components/app-shell";
import {ReviewCard} from "@/components/admin/payment-forms";
import {ActionLink, EmptyState, PageHeader, StatusBadge, money} from "@/components/admin/ui";
import {refreshDueStatuses} from "@/lib/admin/leases";
import {METHOD_LABELS} from "@/lib/admin/methods";
import {listPendingPayments} from "@/lib/admin/payments";
import {requireOwnerPage} from "@/lib/auth/page-access";
import {requireOrganization} from "@/lib/db/access";
import {listPayments} from "@/lib/db/owner";

export default async function Payments() {
  const userId = await requireOwnerPage();
  await refreshDueStatuses((await requireOrganization(userId)).organizationId);
  const [{membership, rows}, pending] = await Promise.all([listPayments(userId), listPendingPayments(userId)]);
  const done = rows.filter(p => p.status !== "pending");
  const month = new Date().toISOString().slice(0, 7);
  const thisMonth = done.filter(p => p.status === "paid" && p.paidOn?.split("/").reverse().slice(0, 2).join("-") === month).reduce((s, p) => s + p.amount, 0);
  return <AppShell>
    <PageHeader kicker={membership.organizationName} title="Paiements" description={`${money(thisMonth)} encaissés ce mois-ci.`}
      actions={<ActionLink href="/payments/new" icon={Plus} primary>Enregistrer un paiement</ActionLink>}/>
    {pending.length > 0 && <section className="mt-7" aria-labelledby="pending-title">
      <h2 id="pending-title" className="flex items-center gap-2 font-semibold">À confirmer <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-700">{pending.length}</span></h2>
      <p className="mt-1 text-sm text-slate-500">Paiements déclarés par vos locataires (virement, dépôt en banque, Mobile Money direct).</p>
      <div className="mt-4 grid gap-3 lg:grid-cols-2">{pending.map(p => <ReviewCard key={p.id} p={p}/>)}</div>
    </section>}
    <h2 className="mt-9 font-semibold">Historique</h2>
    {done.length ? <ul className="mt-4 space-y-3">{done.map(p => <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-line bg-white p-4 shadow-sm sm:p-5">
      <div className="min-w-0"><b className="block truncate">{p.tenant}</b><p className="text-sm text-slate-500">{p.unit ? `${p.unit} · ` : ""}{METHOD_LABELS[p.method] ?? p.method}{p.reference ? ` · réf. ${p.reference}` : ""}</p>
        {p.status === "rejected" && p.rejectionReason && <p className="mt-1 text-xs text-rose-600">Motif : {p.rejectionReason}</p>}</div>
      <div className="flex items-center gap-3"><div className="text-right"><b className="block">{money(p.amount)}</b><span className="text-xs text-slate-500">{p.paidOn ?? "—"}</span></div><StatusBadge status={p.status} kind="payment"/></div>
    </li>)}</ul>
    : <EmptyState icon={CreditCard} title="Aucun paiement enregistré" text="Enregistrez un loyer reçu par virement, dépôt ou en espèces : la quittance est générée automatiquement." action={<ActionLink href="/payments/new" icon={Plus} primary>Enregistrer un paiement</ActionLink>}/>}
  </AppShell>;
}
