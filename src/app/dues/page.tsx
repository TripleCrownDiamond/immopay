export const dynamic = "force-dynamic";
import Link from "next/link";
import {CalendarDays, FileSignature, Wallet} from "lucide-react";
import {AppShell} from "@/components/app-shell";
import {ActionLink, EmptyState, PageHeader, StatusBadge, money} from "@/components/admin/ui";
import {refreshDueStatuses} from "@/lib/admin/leases";
import {requireOwnerPage} from "@/lib/auth/page-access";
import {requireOrganization} from "@/lib/db/access";
import {listDues} from "@/lib/db/owner";

const FILTERS = [["open", "À encaisser"], ["overdue", "En retard"], ["upcoming", "À venir"], ["paid", "Payées"], ["all", "Toutes"]] as const;

export default async function Dues({searchParams}: {searchParams: Promise<{filtre?: string}>}) {
  const userId = await requireOwnerPage();
  await refreshDueStatuses((await requireOrganization(userId)).organizationId);
  const [{membership, rows}, {filtre = "open"}] = await Promise.all([listDues(userId), searchParams]);
  const today = new Date().toISOString().slice(0, 10);
  const match = (status: string) => filtre === "all" ? true : filtre === "open" ? ["due", "overdue", "partial"].includes(status)
    : filtre === "upcoming" ? status === "upcoming" : filtre === "overdue" ? status === "overdue" || status === "partial" : status === filtre;
  const list = rows.filter(d => match(d.status) && d.status !== "cancelled");
  const visible = filtre === "upcoming" || filtre === "all" ? list.slice().reverse().slice(0, 60) : list;
  const overdue = rows.filter(d => d.status === "overdue" || d.status === "partial").reduce((s, d) => s + d.expected - d.paid, 0);
  return <AppShell>
    <PageHeader kicker={membership.organizationName} title="Échéances" description={overdue ? `${money(overdue)} en retard à ce jour.` : "Aucun retard à ce jour."}
      actions={<ActionLink href="/leases/new" icon={FileSignature}>Créer un bail</ActionLink>}/>
    <nav aria-label="Filtrer les échéances" className="mt-6 flex gap-2 overflow-x-auto pb-1">{FILTERS.map(([key, label]) =>
      <Link key={key} href={`/dues?filtre=${key}`} aria-current={filtre === key ? "page" : undefined} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${filtre === key ? "bg-brand-blue text-white" : "border border-brand-line bg-white text-slate-600 hover:bg-slate-50"}`}>{label}</Link>)}</nav>
    {visible.length ? <ul className="mt-5 space-y-3">{visible.map(d => <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-line bg-white p-4 shadow-sm sm:p-5">
      <div className="min-w-0"><b className="block truncate">{d.tenant} · {d.unit}</b><p className="text-sm capitalize text-slate-500">{d.period} · échéance le {d.dueOn}</p></div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="text-right"><b className="block">{money(d.expected - d.paid)}</b><span className="text-xs text-slate-500">{d.paid ? `${money(d.paid)} déjà payés` : `sur ${money(d.expected)}`}</span></div>
        <StatusBadge status={d.status}/>
        {d.status !== "paid" && <Link href={`/payments/new?tenant=${d.tenantId}`} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-brand-line px-3 text-sm font-semibold text-brand-blue hover:bg-brand-mist"><Wallet aria-hidden="true" size={15}/>Encaisser</Link>}
      </div>
    </li>)}</ul>
    : <EmptyState icon={CalendarDays} title={rows.length ? "Rien dans cette catégorie" : "Aucune échéance"} text={rows.length ? `Aucune échéance « ${FILTERS.find(f => f[0] === filtre)?.[1] ?? ""} » au ${today.split("-").reverse().join("/")}.` : "Les échéances apparaissent dès que vous créez un bail pour un locataire."}
        action={rows.length ? undefined : <ActionLink href="/leases/new" icon={FileSignature} primary>Créer un bail</ActionLink>}/>}
  </AppShell>;
}
