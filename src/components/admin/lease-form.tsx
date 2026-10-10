"use client";
import Link from "next/link";
import {useState, type FormEvent} from "react";
import {FormError, fieldClass, primaryButton, useAction} from "./use-action";

type Option = {id: string; label: string};

export function LeaseForm({units, tenants, unitId, tenantId}: {units: Option[]; tenants: Option[]; unitId?: string; tenantId?: string}) {
  const {run, pending, error} = useAction();
  const today = new Date().toISOString().slice(0, 10);
  const [rent, setRent] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    await run<{dues: number}>("/api/leases", "POST", {
      unitId: f.get("unitId"), tenantId: f.get("tenantId"), rentAmount: Number(rent), dueDay: Number(f.get("dueDay")),
      startsOn: f.get("startsOn"), endsOn: f.get("endsOn") || undefined, depositAmount: Number(f.get("depositAmount") || 0),
    }, {success: r => `Bail créé. ${r.dues} échéances générées.`, redirect: "/dues"});
  }
  if (!units.length || !tenants.length) return <div className="mt-7 max-w-2xl rounded-2xl border border-brand-line bg-white p-6 text-sm text-slate-600">
    {!units.length && <p>Aucun logement libre. <Link href="/properties/new" className="font-semibold text-brand-blue">Ajoutez un bien</Link> ou libérez un logement.</p>}
    {!tenants.length && <p className="mt-2">Aucun locataire. <Link href="/tenants/new" className="font-semibold text-brand-blue">Ajoutez un locataire</Link> d’abord.</p>}
  </div>;
  return <form onSubmit={submit} className="mt-7 grid max-w-2xl gap-5 rounded-2xl border border-brand-line bg-white p-6 shadow-sm">
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="text-sm font-medium">Logement<select name="unitId" defaultValue={unitId} required className={fieldClass}>{units.map(u => <option key={u.id} value={u.id}>{u.label}</option>)}</select></label>
      <label className="text-sm font-medium">Locataire<select name="tenantId" defaultValue={tenantId} required className={fieldClass}>{tenants.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}</select>
        <Link href="/tenants/new" className="mt-1 inline-block text-xs font-semibold text-brand-blue">+ Nouveau locataire</Link></label>
    </div>
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="text-sm font-medium">Loyer mensuel (F CFA)<input inputMode="numeric" value={rent} onChange={e => setRent(e.target.value.replace(/\D/g, ""))} required placeholder="Ex. : 110000" className={fieldClass}/>
        {rent && <span className="mt-1 block text-xs text-slate-500">{new Intl.NumberFormat("fr-FR").format(Number(rent))} F par mois</span>}</label>
      <label className="text-sm font-medium">Jour d’échéance<select name="dueDay" defaultValue="5" className={fieldClass}>{Array.from({length: 28}, (_, i) => i + 1).map(d => <option key={d} value={d}>Le {d} du mois</option>)}</select></label>
    </div>
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="text-sm font-medium">Début du bail<input type="date" name="startsOn" defaultValue={today} required className={fieldClass}/></label>
      <label className="text-sm font-medium">Fin du bail (facultatif)<input type="date" name="endsOn" className={fieldClass}/></label>
    </div>
    <label className="text-sm font-medium sm:max-w-xs">Caution versée (F CFA, facultatif)<input name="depositAmount" inputMode="numeric" placeholder="0" className={fieldClass}/></label>
    <p className="rounded-xl bg-brand-mist p-3 text-sm text-slate-600">ImmoPay crée une échéance par mois depuis le début du bail, sur 12 mois à venir. Si le bail a commencé avant aujourd’hui, vous pourrez enregistrer les loyers déjà reçus.</p>
    <FormError message={error}/>
    <button disabled={pending} className={primaryButton}>{pending ? "Création…" : "Créer le bail"}</button>
  </form>;
}
