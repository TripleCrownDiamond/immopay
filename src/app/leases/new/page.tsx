export const dynamic = "force-dynamic";
import {AppShell} from "@/components/app-shell";
import {LeaseForm} from "@/components/admin/lease-form";
import {PageHeader} from "@/components/admin/ui";
import {getLeaseOptions} from "@/lib/admin/properties";
import {requireOwnerPage} from "@/lib/auth/page-access";

export default async function Page({searchParams}: {searchParams: Promise<{unit?: string; tenant?: string}>}) {
  const userId = await requireOwnerPage();
  const [{units, tenants}, query] = await Promise.all([getLeaseOptions(userId), searchParams]);
  return <AppShell><PageHeader title="Créer un bail" description="Associez un locataire à un logement. Les échéances de loyer sont générées automatiquement."/>
    <LeaseForm units={units} tenants={tenants} unitId={query.unit} tenantId={query.tenant}/></AppShell>;
}
