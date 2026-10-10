"use client";
import {useState, type FormEvent} from "react";
import {Landmark, Plus, Smartphone, Trash2} from "lucide-react";
import {FormError, fieldClass, primaryButton, secondaryButton, useAction} from "./use-action";

export function RenameForm({name}: {name: string}) {
  const {run, pending, error} = useAction();
  const [value, setValue] = useState(name);
  return <form onSubmit={(e: FormEvent) => { e.preventDefault(); run("/api/organization", "PATCH", {name: value}, {success: "Nom de l’espace mis à jour."}); }} className="mt-4">
    <label className="text-sm font-medium">Nom affiché sur les quittances et les relances<input value={value} onChange={e => setValue(e.target.value)} required minLength={2} maxLength={120} className={fieldClass}/></label>
    <div className="mt-3 flex items-center gap-3"><button disabled={pending || value.trim() === name} className={secondaryButton}>{pending ? "Enregistrement…" : "Enregistrer"}</button></div>
    <FormError message={error}/>
  </form>;
}

type Account = {id: string; kind: "bank" | "mobile_money"; label: string; holder: string; number: string};

export function PayoutAccounts({accounts}: {accounts: Account[]}) {
  const {run, pending, error} = useAction();
  const [kind, setKind] = useState<"bank" | "mobile_money">("bank");
  const [open, setOpen] = useState(accounts.length === 0);
  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form);
    if (await run("/api/payout-accounts", "POST", {kind, label: f.get("label"), holder: f.get("holder"), number: f.get("number")}, {success: "Coordonnées ajoutées."})) { form.reset(); setOpen(false); }
  }
  return <div>
    {accounts.length > 0 && <ul className="mt-4 space-y-2">{accounts.map(a => <li key={a.id} className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 text-sm">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-brand-blue">{a.kind === "bank" ? <Landmark aria-hidden="true" size={18}/> : <Smartphone aria-hidden="true" size={18}/>}</span>
      <span className="min-w-0 flex-1"><b className="block">{a.label}</b><span className="block text-slate-500">{a.holder}</span><span className="block break-all font-mono text-[13px]">{a.number}</span></span>
      <button aria-label={`Supprimer ${a.label}`} disabled={pending} onClick={() => run(`/api/payout-accounts/${a.id}`, "DELETE", null, {success: "Coordonnées supprimées."})} className="rounded-lg p-2 text-slate-400 hover:bg-white hover:text-rose-600"><Trash2 size={17}/></button>
    </li>)}</ul>}
    {open ? <form onSubmit={add} className="mt-4 grid gap-3 rounded-xl border border-brand-line p-4">
      <div className="flex gap-2">{([["bank", "Compte bancaire", Landmark], ["mobile_money", "Mobile Money", Smartphone]] as const).map(([k, l, I]) =>
        <button type="button" key={k} onClick={() => setKind(k)} aria-pressed={kind === k} className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold ${kind === k ? "border-brand-blue bg-brand-mist text-brand-blue" : "border-brand-line"}`}><I aria-hidden="true" size={16}/>{l}</button>)}</div>
      <label className="text-sm font-medium">{kind === "bank" ? "Banque" : "Opérateur"}<input name="label" required minLength={2} maxLength={80} placeholder={kind === "bank" ? "Ex. : Ecobank Bénin" : "Ex. : MTN Mobile Money"} className={fieldClass}/></label>
      <label className="text-sm font-medium">Titulaire<input name="holder" required minLength={2} maxLength={120} className={fieldClass}/></label>
      <label className="text-sm font-medium">{kind === "bank" ? "RIB ou IBAN" : "Numéro"}<input name="number" required minLength={4} maxLength={60} inputMode={kind === "bank" ? "text" : "tel"} className={fieldClass}/></label>
      <div className="flex gap-2"><button disabled={pending} className={primaryButton}>{pending ? "Ajout…" : "Ajouter"}</button>{accounts.length > 0 && <button type="button" onClick={() => setOpen(false)} className={secondaryButton}>Annuler</button>}</div>
    </form> : <button onClick={() => setOpen(true)} className={`mt-4 ${secondaryButton}`}><Plus aria-hidden="true" size={16}/>Ajouter des coordonnées</button>}
    <FormError message={error}/>
  </div>;
}
