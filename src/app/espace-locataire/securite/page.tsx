export const dynamic = "force-dynamic";
import {TenantShell} from "@/components/tenant-shell";
import {SecondFactorCard} from "@/components/security/second-factor-card";
import {requireTenantPage} from "@/lib/auth/page-access";
import {passwordSession} from "@/lib/auth/server";

export default async function Page() {
  await requireTenantPage();
  const session = await passwordSession();
  return <TenantShell><h1 className="text-3xl font-bold">Sécurité</h1><SecondFactorCard {...session!.factor}/></TenantShell>;
}
