export const dynamic = "force-dynamic";
import {BellRing, Mail, MessageCircle} from "lucide-react";
import {AppShell} from "@/components/app-shell";
import {CopyButton} from "@/components/admin/copy-button";
import {EmptyState, PageHeader, money} from "@/components/admin/ui";
import {refreshDueStatuses} from "@/lib/admin/leases";
import {listReminders} from "@/lib/admin/reminders";
import {requireOwnerPage} from "@/lib/auth/page-access";
import {requireOrganization} from "@/lib/db/access";

const GROUPS = [["late", "En retard"], ["today", "À régler aujourd’hui"], ["before", "Dans les 5 prochains jours"]] as const;

export default async function Messages() {
  const userId = await requireOwnerPage();
  await refreshDueStatuses((await requireOrganization(userId)).organizationId);
  const {membership, reminders} = await listReminders(userId);
  return <AppShell>
    <PageHeader kicker={membership.organizationName} title="Messages & relances"
      description="Les locataires à relancer aujourd’hui, avec un message prêt à envoyer par WhatsApp ou email. L’envoi automatique arrivera avec la configuration des canaux."/>
    {reminders.length ? GROUPS.map(([kind, title]) => {
      const list = reminders.filter(r => r.kind === kind);
      if (!list.length) return null;
      return <section key={kind} className="mt-8" aria-labelledby={`g-${kind}`}>
        <h2 id={`g-${kind}`} className="font-semibold">{title} <span className="text-slate-400">({list.length})</span></h2>
        <ul className="mt-3 space-y-3">{list.map(r => <li key={r.dueId} className="rounded-2xl border border-brand-line bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0"><b className="block">{r.tenant}</b><p className="text-sm text-slate-500">{r.unit} · échéance du {r.dueOn}</p></div>
            <div className="text-right"><b className={kind === "late" ? "text-rose-600" : ""}>{money(r.remaining)}</b>{r.daysLate > 0 && <p className="text-xs text-rose-600">{r.daysLate} jour{r.daysLate > 1 ? "s" : ""} de retard</p>}</div>
          </div>
          <p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">{r.message}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {r.whatsapp ? <a href={r.whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#1FAF55] px-3 text-sm font-semibold text-white hover:bg-[#178a43]"><MessageCircle aria-hidden="true" size={15}/>WhatsApp</a>
              : <span className="inline-flex min-h-10 items-center rounded-xl bg-slate-50 px-3 text-xs text-slate-500">Pas de téléphone enregistré</span>}
            {r.mailto && <a href={r.mailto} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-brand-line px-3 text-sm font-semibold hover:bg-slate-50"><Mail aria-hidden="true" size={15}/>Email</a>}
            <CopyButton text={r.message}/>
          </div>
        </li>)}</ul>
      </section>;
    }) : <EmptyState icon={BellRing} title="Personne à relancer" text="Aucun loyer en retard et aucune échéance dans les 5 prochains jours."/>}
  </AppShell>;
}
