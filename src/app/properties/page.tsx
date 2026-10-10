export const dynamic = "force-dynamic";
import Link from "next/link";
import {Building2, ChevronRight, Plus} from "lucide-react";
import {AppShell} from "@/components/app-shell";
import {ActionLink, EmptyState, PageHeader} from "@/components/admin/ui";
import {requireOwnerPage} from "@/lib/auth/page-access";
import {listProperties} from "@/lib/db/owner";

export default async function Properties() {
  const userId = await requireOwnerPage();
  const {membership, rows} = await listProperties(userId);
  const units = rows.reduce((n, p) => n + p.units, 0), occupied = rows.reduce((n, p) => n + p.occupied, 0);
  return <AppShell>
    <PageHeader kicker={membership.organizationName} title="Mes biens"
      description={rows.length ? `${rows.length} bien${rows.length > 1 ? "s" : ""} · ${occupied}/${units} logements occupés` : undefined}
      actions={<ActionLink href="/properties/new" icon={Plus} primary>Ajouter un bien</ActionLink>}/>
    {rows.length ? <div className="mt-7 grid gap-4 lg:grid-cols-2">{rows.map(p => {
      const rate = p.units ? Math.round(p.occupied / p.units * 100) : 0;
      return <Link key={p.id} href={`/properties/${p.id}`} className="group rounded-2xl border border-brand-line bg-white p-6 shadow-sm transition-colors hover:border-brand-blue/40">
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-mist text-brand-blue"><Building2 aria-hidden="true" size={20} strokeWidth={1.75}/></span>
            <div className="min-w-0"><h2 className="truncate font-semibold">{p.name}</h2><p className="mt-0.5 truncate text-sm text-slate-500">{p.type}{p.address ? ` · ${p.address}` : ""}</p></div></div>
          <ChevronRight aria-hidden="true" size={18} className="mt-1 shrink-0 text-slate-300 group-hover:text-brand-blue"/>
        </div>
        <div className="mt-5 flex items-center justify-between text-sm"><span className="text-slate-500">{p.occupied}/{p.units} occupé{p.occupied > 1 ? "s" : ""}</span><b>{rate}%</b></div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div style={{width: `${rate}%`}} className="h-full rounded-full bg-brand-green"/></div>
      </Link>;
    })}</div>
    : <EmptyState icon={Building2} title="Aucun bien pour l’instant" text="Ajoutez votre premier immeuble, maison ou boutique. Vous pourrez ensuite y rattacher vos locataires et leurs baux."
        action={<ActionLink href="/properties/new" icon={Plus} primary>Ajouter un bien</ActionLink>}/>}
  </AppShell>;
}
