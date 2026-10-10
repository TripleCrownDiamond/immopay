"use client";
import {useMemo, useState, type FormEvent} from "react";
import {Check, X} from "lucide-react";
import {MethodPicker, referenceLabel} from "@/components/payments/method-picker";
import {METHOD_LABELS, type OfflineMethod} from "@/lib/admin/methods";
import {FormError, fieldClass, primaryButton, secondaryButton, useAction} from "./use-action";

const fmt = (v: number) => `${new Intl.NumberFormat("fr-FR").format(v)} F`;
type Balance = {id: string; name: string; due: number; total: number};

export function PaymentForm({tenants, tenantId}: {tenants: Balance[]; tenantId?: string}) {
  const {run, pending, error} = useAction();
  const initial = tenants.find(t => t.id === tenantId) ?? tenants.find(t => t.due > 0) ?? tenants[0];
  const [selected, setSelected] = useState(initial?.id ?? "");
  const tenant = tenants.find(t => t.id === selected);
  const [amount, setAmount] = useState(String(initial?.due || ""));
  const [method, setMethod] = useState<OfflineMethod>("bank_transfer");
  const today = new Date().toISOString().slice(0, 10);
  const over = useMemo(() => tenant ? Number(amount) > tenant.total : false, [amount, tenant]);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    await run<{receipts: string[]}>("/api/payments", "POST", {tenantId: selected, amount: Number(amount), method, paymentDate: f.get("paymentDate"), reference: f.get("reference"), note: f.get("note")},
      {success: r => r.receipts.length ? `Paiement enregistré. ${r.receipts.length} quittance${r.receipts.length > 1 ? "s" : ""} générée${r.receipts.length > 1 ? "s" : ""}.` : "Paiement enregistré (paiement partiel, pas encore de quittance).", redirect: "/payments"});
  }
  return <form onSubmit={submit} className="mt-7 grid max-w-2xl gap-5 rounded-2xl border border-brand-line bg-white p-6 shadow-sm">
    <label className="text-sm font-medium">Locataire
      <select value={selected} onChange={e => { setSelected(e.target.value); const t = tenants.find(x => x.id === e.target.value); setAmount(String(t?.due || "")); }} required className={fieldClass}>
        {tenants.map(t => <option key={t.id} value={t.id}>{t.name}{t.due ? ` · doit ${fmt(t.due)}` : ""}</option>)}</select>
      {tenant && <span className="mt-1 block text-xs text-slate-500">À régler maintenant : {fmt(tenant.due)} · total des échéances ouvertes : {fmt(tenant.total)}</span>}
    </label>
    <MethodPicker value={method} onChange={setMethod}/>
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="text-sm font-medium">Montant reçu (F CFA)<input inputMode="numeric" value={amount} onChange={e => setAmount(e.target.value.replace(/\D/g, ""))} required className={fieldClass}/>
        {over && <span className="mt-1 block text-xs font-semibold text-rose-600">Supérieur au total dû par ce locataire.</span>}</label>
      <label className="text-sm font-medium">Date du paiement<input type="date" name="paymentDate" defaultValue={today} max={today} required className={fieldClass}/></label>
    </div>
    {method !== "cash" && <label className="text-sm font-medium">{referenceLabel(method)} (facultatif)<input name="reference" maxLength={80} className={fieldClass}/></label>}
    <label className="text-sm font-medium">Note (facultatif)<input name="note" maxLength={300} placeholder="Ex. : versement agence Ganhi" className={fieldClass}/></label>
    <p className="rounded-xl bg-brand-mist p-3 text-sm text-slate-600">Le paiement règle d’abord les échéances les plus anciennes. Chaque échéance soldée reçoit une quittance vérifiable par QR code.</p>
    <FormError message={error}/>
    <button disabled={pending || over || !amount} className={primaryButton}>{pending ? "Enregistrement…" : "Enregistrer le paiement"}</button>
  </form>;
}

type Pending = {id: string; tenant: string; amount: number; method: string; reference: string | null; note: string | null; paidOn: string | null; declaredOn: string};

export function ReviewCard({p}: {p: Pending}) {
  const {run, pending, error} = useAction();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  return <article className="rounded-2xl border border-amber-200 bg-white p-5 shadow-sm">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><b>{p.tenant}</b><p className="text-sm text-slate-500">{METHOD_LABELS[p.method] ?? p.method} · payé le {p.paidOn ?? "?"}</p></div>
      <b className="text-lg">{fmt(p.amount)}</b>
    </div>
    <dl className="mt-3 rounded-xl bg-slate-50 p-3 text-sm">
      <div className="flex justify-between gap-3"><dt className="text-slate-500">Référence</dt><dd className="font-mono">{p.reference ?? "—"}</dd></div>
      {p.note && <div className="mt-1 flex justify-between gap-3"><dt className="text-slate-500">Note</dt><dd className="text-right">{p.note}</dd></div>}
      <div className="mt-1 flex justify-between gap-3"><dt className="text-slate-500">Déclaré le</dt><dd>{p.declaredOn}</dd></div>
    </dl>
    <p className="mt-2 text-xs text-slate-500">Vérifiez que ce montant figure bien sur votre relevé avant de confirmer.</p>
    {rejecting ? <div className="mt-3">
      <label className="text-sm font-medium">Motif (visible par le locataire)<textarea value={reason} onChange={e => setReason(e.target.value)} rows={2} maxLength={300} placeholder="Ex. : montant introuvable sur le relevé" className={fieldClass}/></label>
      <div className="mt-2 flex gap-2"><button disabled={pending || !reason.trim()} onClick={() => run(`/api/payments/${p.id}`, "PATCH", {confirm: false, reason}, {success: "Paiement refusé. Le locataire verra le motif."})} className="rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">Refuser</button>
        <button onClick={() => setRejecting(false)} className={secondaryButton}>Annuler</button></div>
    </div> : <div className="mt-4 flex flex-wrap gap-2">
      <button disabled={pending} onClick={() => run<{receipts: string[]}>(`/api/payments/${p.id}`, "PATCH", {confirm: true}, {success: r => `Paiement confirmé. ${r.receipts.length} quittance${r.receipts.length > 1 ? "s" : ""} générée${r.receipts.length > 1 ? "s" : ""}.`})} className={primaryButton}><Check aria-hidden="true" size={16}/>Confirmer</button>
      <button onClick={() => setRejecting(true)} className={secondaryButton}><X aria-hidden="true" size={16}/>Refuser</button>
    </div>}
    <div className="mt-2"><FormError message={error}/></div>
  </article>;
}
