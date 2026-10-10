"use client";
import {useState} from "react";
import {Check, Copy} from "lucide-react";
import toast from "react-hot-toast";

export function CopyButton({text, label = "Copier le message"}: {text: string; label?: string}) {
  const [done, setDone] = useState(false);
  async function copy() {
    try { await navigator.clipboard.writeText(text); setDone(true); toast.success("Message copié."); setTimeout(() => setDone(false), 2000); }
    catch { toast.error("Copie impossible sur cet appareil."); }
  }
  return <button type="button" onClick={copy} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-brand-line px-3 text-sm font-semibold hover:bg-slate-50">
    {done ? <Check aria-hidden="true" size={15} className="text-emerald-600"/> : <Copy aria-hidden="true" size={15}/>}{label}</button>;
}
