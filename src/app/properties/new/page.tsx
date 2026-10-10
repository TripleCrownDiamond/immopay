export const dynamic = "force-dynamic";
import {AppShell} from "@/components/app-shell";
import {PropertyForm} from "@/components/admin/property-forms";
import {PageHeader} from "@/components/admin/ui";
import {requireOwnerPage} from "@/lib/auth/page-access";

export default async function Page() {
  await requireOwnerPage();
  return <AppShell><PageHeader title="Ajouter un bien" description="Un immeuble, une maison, une boutique… Indiquez les logements qu’il contient pour pouvoir y créer des baux."/><PropertyForm/></AppShell>;
}
