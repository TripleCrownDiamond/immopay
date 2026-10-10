"use client";
import {Printer} from "lucide-react";

export function PrintButton() {
  return <button onClick={() => window.print()} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-blue px-5 py-3 text-sm font-semibold text-white hover:bg-brand-deep"><Printer aria-hidden="true" size={17}/>Imprimer ou enregistrer en PDF</button>;
}
