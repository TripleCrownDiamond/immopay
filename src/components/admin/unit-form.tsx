"use client";
import {type FormEvent} from "react";
import {FormError, fieldClass, primaryButton, useAction} from "./use-action";

export function UnitForm({properties, propertyId}: {properties: {id: string; name: string}[]; propertyId?: string}) {
  const {run, pending, error} = useAction();
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const target = String(f.get("propertyId"));
    await run("/api/units", "POST", {propertyId: target, name: f.get("name")}, {success: "Logement ajouté.", redirect: `/properties/${target}`});
  }
  return <form onSubmit={submit} className="mt-7 grid max-w-xl gap-4 rounded-2xl border border-brand-line bg-white p-6 shadow-sm">
    <label className="text-sm font-medium">Bien<select name="propertyId" defaultValue={propertyId} required className={fieldClass}>{properties.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
    <label className="text-sm font-medium">Nom du logement<input name="name" required maxLength={60} placeholder="Ex. : Appartement B2" className={fieldClass}/></label>
    <FormError message={error}/>
    <button disabled={pending} className={primaryButton}>{pending ? "Ajout…" : "Ajouter le logement"}</button>
  </form>;
}
