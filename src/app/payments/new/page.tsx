export const dynamic = "force-dynamic";
import {Plus, Users} from "lucide-react";
import {AppShell} from "@/components/app-shell";
import {PaymentForm} from "@/components/admin/payment-forms";
import {ActionLink, EmptyState, PageHeader} from "@/components/admin/ui";
import {refreshDueStatuses} from "@/lib/admin/leases";
import {listTenantBalances} from "@/lib/admin/payments";
import {requireOwnerPage} from "@/lib/auth/page-access";
import {requireOrganization} from "@/lib/db/access";

export default async function Page({searchParams}: {searchParams: Promise<{tenant?: string}>}) {
  const userId = await requireOwnerPage();
  await refreshDueStatuses((await requireOrganization(userId)).organizationId);
  const [tenants, {tenant}] = await Promise.all([listTenantBalances(userId), searchParams]);
  const withDues = tenants.filter(t => t.total > 0);
  return <AppShell><PageHeader title="Enregistrer un paiement" description="Pour un loyer reçu hors ImmoPay : virement, dépôt en banque, espèces, chèque ou Mobile Money direct."/>
    {withDues.length ? <PaymentForm tenants={withDues} tenantId={tenant}/>
      : <EmptyState icon={Users} title="Aucune échéance à encaisser" text="Les paiements se rattachent aux échéances d’un bail. Créez un bail pour votre locataire, puis revenez ici." action={<ActionLink href="/leases/new" icon={Plus} primary>Créer un bail</ActionLink>}/>}
  </AppShell>;
}
