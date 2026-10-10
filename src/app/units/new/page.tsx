export const dynamic = "force-dynamic";
import {Building2, Plus} from "lucide-react";
import {AppShell} from "@/components/app-shell";
import {UnitForm} from "@/components/admin/unit-form";
import {ActionLink, EmptyState, PageHeader} from "@/components/admin/ui";
import {requireOwnerPage} from "@/lib/auth/page-access";
import {listProperties} from "@/lib/db/owner";

export default async function Page({searchParams}: {searchParams: Promise<{property?: string}>}) {
  const userId = await requireOwnerPage();
  const [{rows}, query] = await Promise.all([listProperties(userId), searchParams]);
  return <AppShell><PageHeader title="Ajouter un logement" description="Un appartement, un studio ou une boutique dans un bien existant."/>
    {rows.length ? <UnitForm properties={rows} propertyId={query.property}/>
      : <EmptyState icon={Building2} title="Aucun bien" text="Créez d’abord le bien qui contient ce logement." action={<ActionLink href="/properties/new" icon={Plus} primary>Ajouter un bien</ActionLink>}/>}
  </AppShell>;
}
