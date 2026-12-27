export const dynamic = "force-dynamic";
import {Landmark, Smartphone} from "lucide-react";
import {TenantShell} from "@/components/tenant-shell";
import {DeclareForm} from "@/components/tenant/declare-form";
import {StatusBadge, money} from "@/components/admin/ui";
import {extendTenantDues} from "@/lib/admin/leases";
import {METHOD_LABELS} from "@/lib/admin/methods";
import {getTenantPaymentStatus, getTenantPayoutAccounts} from "@/lib/admin/payments";
import {requireTenantPage} from "@/lib/auth/page-access";
import {getTenantCurrentDue} from "@/lib/db/tenant";

export default async function Page() {
  const userId = await requireTenantPage();
  await extendTenantDues(userId);
  const [due, accounts, declared] = await Promise.all([getTenantCurrentDue(userId), getTenantPayoutAccounts(userId), getTenantPaymentStatus(userId)]);
  const remaining = due ? due.amount - due.paid : 0;
  return <TenantShell>
    <h1 className="text-2xl font-bold sm:text-3xl">Déclarer un paiement</h1>
    <p className="mt-1 max-w-2xl text-slate-500">Vous avez payé par virement, dépôt en banque, chèque ou Mobile Money direct ? Indiquez-le ici : votre quittance est générée dès que votre propriétaire confirme.</p>
    <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_1.2fr]">
      <div className="space-y-5">
        <section className="rounded-3xl border border-brand-line bg-white p-6">
          <h2 className="font-bold">{due ? `Reste à payer · ${due.period}` : "Aucune échéance ouverte"}</h2>
          {due && <p className="mt-2 text-3xl font-extrabold">{money(remaining)}</p>}
          {due && <p className="mt-1 text-sm text-slate-500">{due.unit} · échéance le {due.dueOn}</p>}
        </section>
        <section className="rounded-3xl border border-brand-line bg-white p-6">
          <h2 className="font-bold">Où payer</h2>
          {accounts.length ? <ul className="mt-4 space-y-3">{accounts.map(a => <li key={a.id} className="flex gap-3 rounded-2xl bg-slate-50 p-3.5">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-mist text-brand-blue">{a.kind === "bank" ? <Landmark aria-hidden="true" size={20}/> : <Smartphone aria-hidden="true" size={20}/>}</span>
            <span className="min-w-0 text-sm"><b className="block">{a.label}</b><span className="block text-slate-500">{a.holder}</span><span className="block break-all font-mono text-[13px]">{a.number}</span></span></li>)}</ul>
            : <p className="mt-3 text-sm text-slate-500">Votre propriétaire n’a pas encore indiqué de coordonnées de paiement. Demandez-les-lui directement.</p>}
        </section>
      </div>
      <DeclareForm remaining={remaining}/>
    </div>
    {declared.length > 0 && <section className="mt-6 rounded-3xl border border-brand-line bg-white p-6">
      <h2 className="font-bold">Mes déclarations</h2>
      <ul className="mt-3 divide-y divide-slate-100">{declared.map(p => <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
        <span><b className="block">{money(p.amount)}</b><span className="text-sm text-slate-500">{METHOD_LABELS[p.method] ?? p.method} · {p.paidOn}</span>{p.reason && <span className="block text-sm text-rose-600">Motif : {p.reason}</span>}</span>
        <StatusBadge status={p.status} kind="payment"/></li>)}</ul>
    </section>}
  </TenantShell>;
}
