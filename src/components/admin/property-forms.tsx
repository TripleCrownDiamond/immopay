"use client";
import {useState, type FormEvent} from "react";
import {Plus, Trash2} from "lucide-react";
import {FormError, fieldClass, primaryButton, secondaryButton, useAction} from "./use-action";

const TYPES = ["Immeuble", "Maison", "Villa", "Appartement", "Boutique", "Bureau", "Entrepôt", "Terrain"];
const MULTI = new Set(["Immeuble", "Bureau"]);

export function PropertyForm() {
  const {run, pending, error} = useAction();
  const [type, setType] = useState("Immeuble");
  const [units, setUnits] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const list = units.split(/\n|,/).map(s => s.trim()).filter(Boolean);
    await run<{id: string; units: number}>("/api/properties", "POST", {name: f.get("name"), type, address: f.get("address"), units: MULTI.has(type) ? list : []},
      {success: r => `Bien ajouté avec ${r.units} logement${r.units > 1 ? "s" : ""}.`, redirect: r => `/properties/${r.id}`});
  }
  return <form onSubmit={submit} className="mt-7 grid max-w-2xl gap-5 rounded-2xl border border-brand-line bg-white p-6 shadow-sm">
    <label className="text-sm font-medium">Nom du bien<input name="name" required minLength={2} maxLength={120} placeholder="Ex. : Résidence Les Cocotiers" className={fieldClass}/></label>
    <fieldset><legend className="text-sm font-medium">Type</legend>
      <div className="mt-2 flex flex-wrap gap-2">{TYPES.map(t => <label key={t} className={`cursor-pointer rounded-xl border px-3.5 py-2 text-sm font-medium ${type === t ? "border-brand-blue bg-brand-mist text-brand-blue" : "border-brand-line hover:bg-slate-50"}`}>
        <input type="radio" name="type" value={t} checked={type === t} onChange={() => setType(t)} className="sr-only"/>{t}</label>)}</div>
    </fieldset>
    <label className="text-sm font-medium">Adresse ou quartier (facultatif)<input name="address" maxLength={200} placeholder="Ex. : Fidjrossè, Cotonou" className={fieldClass}/></label>
    {MULTI.has(type) ? <label className="text-sm font-medium">Logements ou locaux
      <textarea value={units} onChange={e => setUnits(e.target.value)} rows={4} placeholder={"Un par ligne, ex. :\nAppartement A1\nAppartement A2\nBoutique RDC"} className={fieldClass}/>
      <span className="mt-1 block text-xs font-normal text-slate-500">Vous pourrez en ajouter d’autres plus tard. Sans liste, un seul logement est créé.</span></label>
      : <p className="rounded-xl bg-brand-mist p-3 text-sm text-slate-600">Ce bien sera loué comme un seul logement. Vous pourrez le diviser plus tard si besoin.</p>}
    <FormError message={error}/>
    <button disabled={pending} className={primaryButton}>{pending ? "Enregistrement…" : "Ajouter le bien"}</button>
  </form>;
}

export function AddUnitForm({propertyId}: {propertyId: string}) {
  const {run, pending, error} = useAction();
  const [name, setName] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (await run("/api/units", "POST", {propertyId, name}, {success: "Logement ajouté."})) setName("");
  }
  return <form onSubmit={submit} className="flex flex-wrap items-start gap-2">
    <label className="sr-only" htmlFor="unit-name">Nom du logement</label>
    <input id="unit-name" value={name} onChange={e => setName(e.target.value)} required maxLength={60} placeholder="Ex. : Appartement B2" className="min-h-11 min-w-0 flex-1 rounded-xl border border-brand-line px-3 text-sm"/>
    <button disabled={pending} className={secondaryButton}><Plus aria-hidden="true" size={16}/>Ajouter</button>
    <div className="basis-full"><FormError message={error}/></div>
  </form>;
}

export function EndLeaseButton({leaseId, tenant}: {leaseId: string; tenant: string}) {
  const {run, pending, error} = useAction();
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  if (!open) return <button onClick={() => setOpen(true)} className="text-sm font-semibold text-rose-600 hover:underline">Terminer le bail</button>;
  return <div className="mt-3 rounded-xl bg-rose-50 p-3 text-sm">
    <p>Fin du bail de <b>{tenant}</b>. Les échéances suivantes non payées seront annulées.</p>
    <label className="mt-2 block font-medium">Date de sortie<input type="date" value={date} onChange={e => setDate(e.target.value)} className={fieldClass}/></label>
    <div className="mt-2 flex gap-2">
      <button disabled={pending} onClick={() => run(`/api/leases/${leaseId}`, "PATCH", {endsOn: date}, {success: "Bail terminé. Le logement est libre."})} className="rounded-xl bg-rose-600 px-4 py-2.5 font-semibold text-white disabled:opacity-60">Confirmer</button>
      <button onClick={() => setOpen(false)} className={secondaryButton}>Annuler</button>
    </div>
    <FormError message={error}/>
  </div>;
}

export function DeletePropertyButton({propertyId}: {propertyId: string}) {
  const {run, pending, error} = useAction();
  const [confirm, setConfirm] = useState(false);
  return <div>
    {confirm
      ? <span className="flex flex-wrap items-center gap-2 text-sm"><span>Supprimer définitivement ce bien ?</span>
          <button disabled={pending} onClick={() => run(`/api/properties/${propertyId}`, "DELETE", null, {success: "Bien supprimé.", redirect: "/properties"})} className="rounded-lg bg-rose-600 px-3 py-1.5 font-semibold text-white">Supprimer</button>
          <button onClick={() => setConfirm(false)} className="rounded-lg border px-3 py-1.5 font-semibold">Annuler</button></span>
      : <button onClick={() => setConfirm(true)} className="inline-flex items-center gap-1.5 text-sm font-semibold text-rose-600 hover:underline"><Trash2 aria-hidden="true" size={15}/>Supprimer le bien</button>}
    <FormError message={error === "Ce logement a déjà un bail en cours." ? "Ce bien a déjà eu des baux : il ne peut pas être supprimé." : error}/>
  </div>;
}
