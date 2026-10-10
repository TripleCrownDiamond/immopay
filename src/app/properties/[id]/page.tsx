export const dynamic = "force-dynamic";
import Link from "next/link";
import {notFound} from "next/navigation";
import {ArrowLeft, DoorOpen, FileSignature, Wallet} from "lucide-react";
import {AppShell} from "@/components/app-shell";
import {AddUnitForm, DeletePropertyButton, EndLeaseButton} from "@/components/admin/property-forms";
import {Card, PageHeader, StatusBadge, money} from "@/components/admin/ui";
import {AdminError} from "@/lib/admin/errors";
import {getProperty} from "@/lib/admin/properties";
import {requireOwnerPage} from "@/lib/auth/page-access";

export default async function PropertyPage({params}: {params: Promise<{id: string}>}) {
  const userId = await requireOwnerPage();
  const {id} = await params;
  const data = await getProperty(userId, id).catch(error => { if (error instanceof AdminError) notFound(); throw error; });
  const {property, units} = data;
  const occupied = units.filter(u => u.leaseId).length;
  const rent = units.reduce((s, u) => s + (u.rent ?? 0), 0);
  return <AppShell>
    <Link href="/properties" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-brand-blue"><ArrowLeft aria-hidden="true" size={16}/>Mes biens</Link>
    <div className="mt-3"><PageHeader kicker={property.type} title={property.name} description={property.address ?? undefined}/></div>
    <div className="mt-6 grid grid-cols-3 gap-3">
      {[["Logements", String(units.length)], ["Occupés", `${occupied}/${units.length}`], ["Loyers mensuels", money(rent)]].map(([l, v]) =>
        <div key={l} className="rounded-2xl border border-brand-line bg-white p-4"><p className="text-xs text-slate-500 sm:text-sm">{l}</p><b className="mt-1 block text-lg sm:text-xl">{v}</b></div>)}
    </div>
    <Card className="mt-5">
      <h2 className="font-semibold">Logements</h2>
      <ul className="mt-3 divide-y divide-slate-100">{units.map(u => <li key={u.id} className="py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-mist text-brand-blue"><DoorOpen aria-hidden="true" size={18} strokeWidth={1.75}/></span>
            <div className="min-w-0"><b className="block truncate">{u.name}</b><span className="text-sm text-slate-500">{u.tenant ? `${u.tenant} · ${money(u.rent ?? 0)}/mois` : "Aucun locataire"}</span></div></div>
          <div className="flex items-center gap-2">
            {u.overdue > 0 && <span className="text-sm font-semibold text-rose-600">{money(u.overdue)} en retard</span>}
            <StatusBadge status={u.leaseId ? (u.overdue > 0 ? "arrears" : "occupied") : "vacant"} kind="unit"/>
          </div>
        </div>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 pl-[52px]">
          {u.leaseId && u.tenantId ? <><Link href={`/payments/new?tenant=${u.tenantId}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-blue hover:underline"><Wallet aria-hidden="true" size={15}/>Enregistrer un paiement</Link><EndLeaseButton leaseId={u.leaseId} tenant={u.tenant ?? ""}/></>
            : <Link href={`/leases/new?unit=${u.id}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-blue hover:underline"><FileSignature aria-hidden="true" size={15}/>Créer un bail</Link>}
        </div>
      </li>)}</ul>
      <div className="mt-4 border-t border-slate-100 pt-4"><AddUnitForm propertyId={property.id}/></div>
    </Card>
    <div className="mt-6"><DeletePropertyButton propertyId={property.id}/></div>
  </AppShell>;
}
