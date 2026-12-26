export const dynamic = "force-dynamic";
import type {Metadata} from "next";
import {redirect} from "next/navigation";
import {LogoutButton} from "@/components/auth/logout-button";
import {VerificationForm} from "@/components/security/verification-form";
import {passwordSession} from "@/lib/auth/server";
import {getPool} from "@/lib/db/pool";

export const metadata: Metadata = {title: "Vérification · ImmoPay", robots: {index: false}};

export default async function Verification({searchParams}: {searchParams: Promise<{next?: string}>}) {
  const session = await passwordSession();
  if (!session) redirect("/login");
  const {rows} = await getPool().query("SELECT kind FROM profiles WHERE auth_user_id=$1", [session.data.user.id]);
  const home = rows[0]?.kind === "tenant" ? "/espace-locataire" : "/dashboard";
  const {next = ""} = await searchParams;
  const target = /^\/(?![/\\])[\w\-/.?=&%]*$/.test(next) && !next.startsWith("/api/") ? next : home;
  if (session.factor.state !== "needed") redirect(target);
  const method = session.factor.method!;
  return <main className="grid min-h-screen place-items-center bg-white p-6"><div className="w-full max-w-md">
    <img src="/brand/immopay-logo.png" alt="ImmoPay" className="h-7 w-auto"/>
    <h1 className="mt-10 text-3xl font-bold">Confirmez que c’est vous</h1>
    <p className="mt-2 text-slate-500">{method === "app" ? "Ouvrez votre application d’authentification et saisissez le code affiché pour ImmoPay." : "Saisissez le code reçu par e-mail. Il est valable 10 minutes."}</p>
    <VerificationForm method={method} email={session.data.user.email} next={target}/>
    <div className="mt-8 border-t pt-4"><LogoutButton/></div>
  </div></main>;
}
