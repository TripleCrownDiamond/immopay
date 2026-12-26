import "server-only";
import {redirect, notFound} from "next/navigation";
import {passwordSession} from "./server";
import {AccessError, requireOrganization, requireTenant} from "@/lib/db/access";

async function requirePage(loginUrl: string, check: (id: string) => Promise<unknown>): Promise<string> {
  const session = await passwordSession();
  if (!session) redirect(loginUrl);
  if (session.factor.state === "needed") redirect("/verification");
  const id = session.data.user.id;
  try { await check(id); }
  catch (error) { if (error instanceof AccessError) notFound(); throw error; }
  return id;
}

export const requireOwnerPage = () => requirePage("/login", id => requireOrganization(id));
export const requireTenantPage = () => requirePage("/espace-locataire/connexion", id => requireTenant(id));
