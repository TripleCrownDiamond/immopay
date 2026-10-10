import {headers} from "next/headers";
import QRCode from "qrcode";
import {CircleCheck} from "lucide-react";
import {METHOD_LABELS} from "@/lib/admin/methods";
import type {ReceiptDocument as Receipt} from "@/lib/admin/receipts";
import {PrintButton} from "./print-button";

const money = (v: number) => `${new Intl.NumberFormat("fr-FR").format(v)} F CFA`;

/** Printable rent receipt with a QR code that opens the public verification page. */
export async function ReceiptDocument({receipt}: {receipt: Receipt}) {
  const h = await headers();
  const origin = process.env.NEXT_PUBLIC_APP_URL || `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const verifyUrl = `${origin}/verify/${encodeURIComponent(receipt.code)}`;
  const qr = await QRCode.toString(verifyUrl, {type: "svg", margin: 0, color: {dark: "#071440", light: "#ffffff"}});
  const rows: [string, string][] = [
    ["Locataire", receipt.tenant], ["Logement", `${receipt.unit} · ${receipt.property}`], ...(receipt.address ? [["Adresse", receipt.address] as [string, string]] : []),
    ["Période", `du ${receipt.periodStart} au ${receipt.periodEnd}`], ["Échéance", receipt.dueOn],
    ...(receipt.paidOn ? [["Payé le", receipt.paidOn] as [string, string]] : []), ...(receipt.method ? [["Moyen", METHOD_LABELS[receipt.method] ?? receipt.method] as [string, string]] : []),
  ];
  return <article className="mx-auto max-w-2xl rounded-2xl border border-brand-line bg-white p-6 shadow-sm print:border-0 print:shadow-none sm:p-10">
    <header className="flex items-start justify-between gap-4 border-b border-brand-line pb-6">
      <div><img src="/brand/immopay-logo.png" alt="ImmoPay" className="h-7 w-auto"/><p className="mt-3 text-sm text-slate-500">Bailleur</p><p className="font-semibold">{receipt.landlord}</p></div>
      <div className="text-right"><p className="text-xs uppercase tracking-wide text-slate-400">Quittance de loyer</p><p className="mt-1 font-mono text-sm font-semibold">{receipt.code}</p><p className="mt-1 text-xs text-slate-500">Émise le {receipt.issuedOn}</p></div>
    </header>
    <p className="mt-6 leading-7 text-slate-700">Le bailleur reconnaît avoir reçu de <b>{receipt.tenant}</b> la somme de <b>{money(receipt.amount)}</b> au titre du loyer du logement désigné ci-dessous, pour la période indiquée, et lui en donne quittance.</p>
    <dl className="mt-6 divide-y divide-slate-100 rounded-xl bg-slate-50 px-4 text-sm">{rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-2.5"><dt className="text-slate-500">{k}</dt><dd className="text-right font-medium">{v}</dd></div>)}</dl>
    <div className="mt-6 flex items-center justify-between gap-6">
      <div><p className="text-sm text-slate-500">Montant reçu</p><p className="text-3xl font-extrabold">{money(receipt.amount)}</p>
        {receipt.onTime && <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700"><CircleCheck aria-hidden="true" size={16}/>Payé à temps</p>}</div>
      <div className="text-center"><div className="h-28 w-28" role="img" aria-label="QR code de vérification" dangerouslySetInnerHTML={{__html: qr}}/><p className="mt-1 text-[11px] text-slate-500">Scanner pour vérifier</p></div>
    </div>
    <footer className="mt-8 border-t border-brand-line pt-4 text-xs text-slate-500">Document généré par ImmoPay. Authenticité vérifiable sur {verifyUrl.replace(/^https?:\/\//, "")}</footer>
    <div className="mt-6 print:hidden"><PrintButton/></div>
  </article>;
}
