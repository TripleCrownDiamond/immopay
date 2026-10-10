"use client";
import {useState, type FormEvent} from "react";
import {FormError, fieldClass, primaryButton, useAction} from "@/components/admin/use-action";
import {MethodPicker, referenceLabel} from "@/components/payments/method-picker";
import type {OfflineMethod} from "@/lib/admin/methods";

export function DeclareForm({remaining}: {remaining: number}) {
  const {run, pending, error} = useAction();
  const [method, setMethod] = useState<OfflineMethod>("bank_transfer");
  const today = new Date().toISOString().slice(0, 10);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form);
    if (await run("/api/tenant/payments", "POST", {amount: Number(String(f.get("amount")).replace(/\D/g, "")), method, paymentDate: f.get("paymentDate"), reference: f.get("reference"), note: f.get("note")},
      {success: "Paiement envoyé. Votre propriétaire va le vérifier."})) form.reset();
  }
  return <form onSubmit={submit} className="space-y-5 rounded-3xl border border-brand-line bg-white p-6">
    <MethodPicker value={method} onChange={setMethod} exclude={["cash"]}/>
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="block text-sm font-medium">Montant payé (F CFA)<input name="amount" inputMode="numeric" defaultValue={remaining || ""} required className={fieldClass}/></label>
      <label className="block text-sm font-medium">Date du paiement<input type="date" name="paymentDate" defaultValue={today} max={today} required className={fieldClass}/></label>
    </div>
    <label className="block text-sm font-medium">{referenceLabel(method)}<input name="reference" required minLength={2} maxLength={80} className={fieldClass}/>
      <span className="mt-1 block text-xs font-normal text-slate-500">Elle permet à votre propriétaire de retrouver le paiement sur son relevé.</span></label>
    <label className="block text-sm font-medium">Message (facultatif)<input name="note" maxLength={300} placeholder="Ex. : versement agence Ganhi" className={fieldClass}/></label>
    <FormError message={error}/>
    <button disabled={pending} className={`w-full ${primaryButton}`}>{pending ? "Envoi…" : "Envoyer pour vérification"}</button>
  </form>;
}
