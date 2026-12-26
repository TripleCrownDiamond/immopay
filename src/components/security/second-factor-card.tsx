"use client";
import {useState, type FormEvent} from "react";
import {useRouter} from "next/navigation";
import {Mail, ShieldCheck, Smartphone} from "lucide-react";
import {fieldClass, FormError, primaryButton, secondaryButton} from "@/components/admin/use-action";
import {secondFactor, type Result} from "./call";

type Props = {state: "off" | "needed" | "passed"; method?: "app" | "email"; recoveryLeft?: number};
type Step = "rest" | "app" | "email" | "codes" | "disable" | "renew";

export function SecondFactorCard({state, method, recoveryLeft = 0}: Props) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("rest");
  const [data, setData] = useState<Result>({});
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const on = state === "passed";

  async function run(body: {action: string; code?: string; method?: string}, then: (result: Result) => void) {
    setPending(true); setError("");
    const result = await secondFactor(body);
    if (result.error) setError(result.error); else then(result);
    setPending(false);
  }
  const start = (chosen: "app" | "email") => run({action: "start", method: chosen}, result => { setData(result); setStep(chosen); });
  const ask = (next: "disable" | "renew") => { setError(""); if (method === "email") void run({action: "send"}, () => setStep(next)); else setStep(next); };
  const close = () => { setStep("rest"); setData({}); setError(""); router.refresh(); };

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = String(new FormData(event.currentTarget).get("code") ?? "");
    if (step === "disable") void run({action: "disable", code}, close);
    else void run({action: step === "renew" ? "renew" : "confirm", code}, result => { setData(result); setStep("codes"); });
  }

  const codeForm = (label: string, button: string) => <form onSubmit={submit} className="mt-4 max-w-sm space-y-3">
    <label className="block text-sm font-medium">{label}<input name="code" required autoFocus autoComplete="one-time-code" inputMode={step === "disable" || step === "renew" ? "text" : "numeric"} maxLength={12} className={`${fieldClass} text-lg font-bold tracking-[.25em]`}/></label>
    <div className="flex flex-wrap gap-2"><button disabled={pending} className={primaryButton}>{pending ? "Vérification…" : button}</button><button type="button" onClick={() => { setStep("rest"); setError(""); }} className={secondaryButton}>Annuler</button></div>
  </form>;

  return <section id="securite" className="mt-5 scroll-mt-6 rounded-2xl bg-white p-6 shadow-sm">
    <div className="flex items-start gap-3">
      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${on ? "bg-emerald-50 text-emerald-700" : "bg-brand-mist text-brand-blue"}`}><ShieldCheck aria-hidden="true" size={19}/></span>
      <div><h2 className="font-bold">Connexion en deux étapes</h2>
        <p className="mt-1 text-sm text-slate-500">{on ? `Active, avec ${method === "app" ? "votre application d’authentification" : "un code reçu par e-mail"}. Il vous reste ${recoveryLeft} code${recoveryLeft > 1 ? "s" : ""} de secours.` : "Après le mot de passe, ImmoPay demande un code. Une personne qui connaît votre mot de passe ne peut donc pas entrer."}</p></div>
    </div>

    {step === "rest" && !on && <div className="mt-5 grid gap-3 sm:grid-cols-2">
      {([["app", Smartphone, "Avec une application", "Google Authenticator ou une autre. Marche aussi sans réseau."], ["email", Mail, "Par e-mail", "Un code vous est envoyé à chaque nouvelle connexion."]] as const).map(([value, Icon, title, text]) =>
        <button key={value} type="button" disabled={pending} onClick={() => start(value)} className="flex items-start gap-3 rounded-xl border border-brand-line p-4 text-left hover:border-brand-blue hover:bg-brand-mist disabled:opacity-60"><Icon aria-hidden="true" size={19} className="mt-0.5 shrink-0 text-brand-blue"/><span><b className="block text-sm">{title}</b><span className="mt-1 block text-sm text-slate-500">{text}</span></span></button>)}
    </div>}
    {step === "rest" && on && <div className="mt-5 flex flex-wrap gap-2"><button type="button" disabled={pending} onClick={() => ask("renew")} className={secondaryButton}>Refaire mes codes de secours</button><button type="button" disabled={pending} onClick={() => ask("disable")} className={secondaryButton}>Désactiver</button></div>}

    {step === "app" && <div className="mt-5 grid gap-6 sm:grid-cols-[180px_1fr]">
      <img src={data.qr} alt="Code QR à scanner avec votre application d’authentification" width={180} height={180} className="rounded-xl border border-brand-line"/>
      <div><p className="text-sm">Scannez ce code avec votre application, puis saisissez les six chiffres affichés.</p>
        <p className="mt-3 text-sm text-slate-500">Sur ce téléphone ? Copiez cette clé dans l’application :<span className="mt-1 block break-all font-mono text-[13px] font-semibold text-brand-ink">{data.secret?.replace(/(.{4})(?=.)/g, "$1 ")}</span></p>
        {codeForm("Code à six chiffres", "Activer")}</div>
    </div>}
    {step === "email" && <div className="mt-5"><p className="text-sm">Un code vient de partir à <b>{data.email}</b>.</p>{codeForm("Code à six chiffres", "Activer")}</div>}
    {(step === "disable" || step === "renew") && <div className="mt-5"><p className="text-sm">{method === "email" ? "Saisissez le code reçu par e-mail, ou un code de secours." : "Saisissez le code de votre application, ou un code de secours."}</p>{codeForm("Code", step === "disable" ? "Désactiver" : "Créer de nouveaux codes")}</div>}
    {step === "codes" && <div className="mt-5"><p className="text-sm">Gardez ces codes dans un endroit sûr. Chacun remplace une fois le code à six chiffres, si vous perdez votre téléphone. Ils ne seront plus affichés.</p>
      <ul className="mt-4 grid max-w-sm grid-cols-2 gap-x-6 gap-y-2 rounded-xl bg-slate-50 p-4 font-mono text-[15px] font-semibold">{data.recoveryCodes?.map(code => <li key={code}>{code}</li>)}</ul>
      <div className="mt-4 flex flex-wrap gap-2"><button type="button" onClick={() => void navigator.clipboard.writeText(data.recoveryCodes!.join("\n"))} className={secondaryButton}>Copier les codes</button><button type="button" onClick={close} className={primaryButton}>Je les ai gardés</button></div></div>}
    <div className="mt-3"><FormError message={error}/></div>
  </section>;
}
