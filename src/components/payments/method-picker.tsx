"use client";
import {Banknote, Building, FileSignature, Landmark, Smartphone, type LucideIcon} from "lucide-react";
import {METHOD_LABELS, type OfflineMethod} from "@/lib/admin/methods";

const OPTIONS: {id: OfflineMethod; hint: string; icon: LucideIcon}[] = [
  {id: "bank_transfer", hint: "Avis de virement ou relevé", icon: Landmark},
  {id: "bank_deposit", hint: "Bordereau de versement", icon: Building},
  {id: "mobile_money", hint: "Transfert direct, ID de transaction", icon: Smartphone},
  {id: "cash", hint: "Remis en main propre", icon: Banknote},
  {id: "cheque", hint: "Numéro du chèque", icon: FileSignature},
];

export function MethodPicker({value, onChange, exclude = []}: {value: OfflineMethod; onChange: (m: OfflineMethod) => void; exclude?: OfflineMethod[]}) {
  return <fieldset><legend className="text-sm font-medium">Moyen de paiement</legend>
    <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">{OPTIONS.filter(m => !exclude.includes(m.id)).map(({id, hint, icon: I}) =>
      <label key={id} className={`cursor-pointer rounded-xl border p-3 text-sm ${value === id ? "border-brand-blue bg-brand-mist ring-1 ring-brand-blue" : "border-brand-line bg-white hover:bg-slate-50"}`}>
        <input type="radio" name="method" value={id} checked={value === id} onChange={() => onChange(id)} className="sr-only"/>
        <I aria-hidden="true" className="h-5 w-5 text-brand-blue" strokeWidth={1.75}/><b className="mt-1.5 block">{METHOD_LABELS[id]}</b><span className="text-xs text-slate-500">{hint}</span>
      </label>)}</div>
  </fieldset>;
}

export const referenceLabel = (m: OfflineMethod) => m === "cheque" ? "Numéro du chèque" : m === "mobile_money" ? "ID de transaction" : m === "bank_deposit" ? "Numéro du bordereau" : "Référence du virement";
