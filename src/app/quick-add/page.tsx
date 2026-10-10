export const dynamic = "force-dynamic";
import Link from "next/link";
import {Building2, ChevronRight, DoorOpen, FileSignature, UserPlus, Wallet} from "lucide-react";
import {AppShell} from "@/components/app-shell";
import {PageHeader} from "@/components/admin/ui";
import {requireOwnerPage} from "@/lib/auth/page-access";

const ITEMS = [
  ["/payments/new", Wallet, "Enregistrer un paiement", "Virement, dépôt, espèces : la quittance suit."],
  ["/tenants/new", UserPlus, "Ajouter un locataire", "Sa fiche, puis une invitation à son espace."],
  ["/leases/new", FileSignature, "Créer un bail", "Loyer, échéance et date de début."],
  ["/properties/new", Building2, "Ajouter un bien", "Immeuble, maison, boutique ou bureau."],
  ["/units/new", DoorOpen, "Ajouter un logement", "Dans un bien déjà enregistré."],
] as const;

export default async function Page() {
  await requireOwnerPage();
  return <AppShell><PageHeader title="Ajouter"/>
    <ul className="mt-6 grid gap-3 sm:grid-cols-2">{ITEMS.map(([href, I, title, text]) => <li key={href}>
      <Link href={href} className="group flex items-center gap-4 rounded-2xl border border-brand-line bg-white p-5 shadow-sm hover:border-brand-blue/40">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-brand-mist text-brand-blue"><I aria-hidden="true" size={22} strokeWidth={1.75}/></span>
        <span className="min-w-0 flex-1"><b className="block">{title}</b><span className="text-sm text-slate-500">{text}</span></span>
        <ChevronRight aria-hidden="true" size={18} className="text-slate-300 group-hover:text-brand-blue"/>
      </Link></li>)}</ul>
  </AppShell>;
}
