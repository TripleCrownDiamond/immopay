export const dynamic = "force-dynamic";
import {Download} from "lucide-react";
import {AppShell} from "@/components/app-shell";
import {CollectionChart} from "@/components/admin/collection-chart";
import {Card, PageHeader, money} from "@/components/admin/ui";
import {refreshDueStatuses} from "@/lib/admin/leases";
import {METHOD_LABELS} from "@/lib/admin/methods";
import {getReports} from "@/lib/admin/reports";
import {requireOwnerPage} from "@/lib/auth/page-access";
import {requireOrganization} from "@/lib/db/access";

export default async function Reports() {
  const userId = await requireOwnerPage();
  await refreshDueStatuses((await requireOrganization(userId)).organizationId);
  const {membership, monthly, properties, arrears, methods} = await getReports(userId);
  const expected = monthly.reduce((s, m) => s + m.expected, 0), collected = monthly.reduce((s, m) => s + m.collected, 0);
  const units = properties.reduce((n, p) => n + p.units, 0), occupied = properties.reduce((n, p) => n + p.occupied, 0);
  const late = arrears.reduce((s, a) => s + a.amount, 0);
  return <AppShell>
    <PageHeader kicker={membership.organizationName} title="Rapports" description="Vos 6 derniers mois en un coup d’œil."
      actions={<a href="/api/reports/payments" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-brand-line bg-white px-4 py-2.5 text-sm font-semibold hover:bg-slate-50"><Download aria-hidden="true" size={17}/>Exporter les paiements (CSV)</a>}/>
    <div className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4">{[
      ["Encaissé sur 6 mois", money(collected)], ["Recouvrement", `${expected ? Math.round(collected / expected * 100) : 0}%`],
      ["Occupation", `${occupied}/${units} logements`], ["Impayés à ce jour", money(late)],
    ].map(([l, v]) => <div key={l} className="rounded-2xl border border-brand-line bg-white p-5 shadow-sm"><p className="text-sm text-slate-500">{l}</p><b className="mt-1 block text-xl sm:text-2xl">{v}</b></div>)}</div>
    <Card className="mt-5"><h2 className="font-semibold">Attendu et encaissé par mois</h2><div className="mt-4"><CollectionChart data={monthly}/></div></Card>
    <div className="mt-5 grid gap-5 lg:grid-cols-2">
      <Card><h2 className="font-semibold">Impayés par locataire</h2>
        {arrears.length ? <table className="mt-3 w-full text-sm"><thead><tr className="text-left text-slate-500"><th className="py-2 font-medium">Locataire</th><th className="py-2 font-medium">Depuis</th><th className="py-2 text-right font-medium">Montant</th></tr></thead>
          <tbody className="divide-y divide-slate-100">{arrears.map(a => <tr key={a.tenant}><td className="py-2.5">{a.tenant}</td><td className="py-2.5 text-slate-500">{a.since.split("-").reverse().join("/")}</td><td className="py-2.5 text-right font-semibold text-rose-600">{money(a.amount)}</td></tr>)}</tbody></table>
          : <p className="mt-3 text-sm text-slate-500">Aucun impayé. Bravo.</p>}</Card>
      <Card><h2 className="font-semibold">Occupation par bien</h2>
        {properties.length ? <ul className="mt-3 space-y-3">{properties.map(p => <li key={p.name}><div className="flex justify-between text-sm"><span>{p.name}</span><span className="text-slate-500">{p.occupied}/{p.units}{p.overdue ? ` · ${money(p.overdue)} en retard` : ""}</span></div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-brand-blue" style={{width: `${p.units ? p.occupied / p.units * 100 : 0}%`}}/></div></li>)}</ul>
          : <p className="mt-3 text-sm text-slate-500">Aucun bien enregistré.</p>}
        {methods.length > 0 && <><h2 className="mt-6 font-semibold">Moyens de paiement (12 mois)</h2>
          <ul className="mt-2 divide-y divide-slate-100 text-sm">{methods.map(m => <li key={m.method} className="flex justify-between py-2"><span>{METHOD_LABELS[m.method] ?? m.method} <span className="text-slate-400">· {m.count}</span></span><b>{money(m.amount)}</b></li>)}</ul></>}
      </Card>
    </div>
  </AppShell>;
}
