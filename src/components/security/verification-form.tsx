"use client";
import {useEffect, useRef, useState, type FormEvent} from "react";
import {fieldClass, FormError, primaryButton} from "@/components/admin/use-action";
import {secondFactor} from "./call";

export function VerificationForm({method, email, next}: {method: "app" | "email"; email: string; next: string}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [recovery, setRecovery] = useState(false);
  const asked = useRef(false);

  async function send() {
    setError(""); setNotice("");
    const result = await secondFactor({action: "send"});
    if (result.error) setError(result.error);
    else setNotice(result.sent ? `Un code vient de partir à ${email}.` : `Un code est déjà parti à ${email}. Vous pourrez en redemander un dans une minute.`);
  }
  useEffect(() => { if (method === "email" && !asked.current) { asked.current = true; void send(); } });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setPending(true); setError("");
    const result = await secondFactor({action: "verify", code: String(new FormData(event.currentTarget).get("code") ?? "")});
    if (result.error) { setError(result.error); setPending(false); return; }
    window.location.assign(next);
  }

  return <form onSubmit={submit} className="mt-8 space-y-4">
    {recovery
      ? <label key="recovery" className="block text-sm font-medium">Code de secours<input name="code" required autoFocus autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="ABCDE-FGHJK" className={`${fieldClass} font-mono text-lg tracking-widest`}/></label>
      : <label key="code" className="block text-sm font-medium">Code à six chiffres<input name="code" required autoFocus inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" maxLength={7} className={`${fieldClass} text-center text-2xl font-bold tracking-[.4em]`}/></label>}
    {notice && !error && <p role="status" className="text-sm text-slate-600">{notice}</p>}
    <FormError message={error}/>
    <button disabled={pending} className={`w-full ${primaryButton}`}>{pending ? "Vérification…" : "Continuer"}</button>
    <div className="flex flex-wrap justify-between gap-3 text-sm font-semibold text-brand-blue">
      {method === "email" && !recovery && <button type="button" onClick={send}>Renvoyer le code</button>}
      <button type="button" onClick={() => { setRecovery(!recovery); setError(""); }}>{recovery ? "Revenir au code à six chiffres" : "Utiliser un code de secours"}</button>
    </div>
  </form>;
}
