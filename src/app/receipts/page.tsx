export const dynamic = "force-dynamic";
import Link from "next/link";
import {FileCheck2, Plus} from "lucide-react";
import {AppShell} from "@/components/app-shell";
import {ActionLink, EmptyState, PageHeader, money} from "@/components/admin/ui";
import {requireOwnerPage} from "@/lib/auth/page-access";
import {listReceipts} from "@/lib/db/owner";

const period = (p: string) => new Date(`${p}-01T00:00:00Z`).toLocaleDateString("fr-FR", {month: "long", year: "numeric", timeZone: "UTC"});

export default async function Receipts() {
  const userId = await requireOwnerPage();
  const {membership, rows} = await listReceipts(userId);
  return <AppShell>
    <PageHeader kicker={membership.organizationName} title="Quittances" description="Générées automatiquement quand une échéance est soldée. Chacune porte un QR code vérifiable."/>
    {rows.length ? <ul className="mt-7 grid gap-3 lg:grid-cols-2">{rows.map(r => <li key={r.publicCode} className="flex items-center justify-between gap-4 rounded-2xl border border-brand-line bg-white p-5 shadow-sm">
      <div className="flex min-w-0 gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-mist text-brand-blue"><FileCheck2 aria-hidden="true" size={20} strokeWidth={1.75}/></span>
        <div className="min-w-0"><b className="block truncate">{r.tenant}</b><p className="text-sm capitalize text-slate-500">{period(r.period)} · {money(r.amount)}</p><p className="font-mono text-xs text-slate-400">{r.publicCode}</p></div></div>
      <Link href={`/receipts/${encodeURIComponent(r.publicCode)}`} className="shrink-0 rounded-xl border border-brand-line px-3 py-2 text-sm font-semibold text-brand-blue hover:bg-brand-mist">Ouvrir</Link>
    </li>)}</ul>
    : <EmptyState icon={FileCheck2} title="Aucune quittance" text="Dès qu’un loyer est entièrement payé, sa quittance apparaît ici et dans l’espace du locataire." action={<ActionLink href="/payments/new" icon={Plus} primary>Enregistrer un paiement</ActionLink>}/>}
  </AppShell>;
}
