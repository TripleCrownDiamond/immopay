"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
import toast from "react-hot-toast";

const MESSAGES: Record<string, string> = {
  INVALID_INPUT: "Vérifiez les champs du formulaire.",
  NOT_FOUND: "Élément introuvable dans votre espace.",
  UNIT_OCCUPIED: "Ce logement a déjà un bail en cours.",
  NOTHING_DUE: "Ce locataire n’a aucune échéance à régler.",
  AMOUNT_TOO_HIGH: "Le montant dépasse ce que doit le locataire.",
  NOT_PENDING: "Ce paiement a déjà été traité.",
  REASON_REQUIRED: "Indiquez le motif du refus.",
  NO_ACTIVE_LEASE: "Aucun bail en cours n’est associé à votre compte.",
  FORBIDDEN: "Accès refusé.",
  UNAUTHENTICATED: "Votre session a expiré. Reconnectez-vous.",
};

/**
 * Sends a JSON request to an admin API route. Errors stay next to the form (`error`);
 * success shows a toast and refreshes server data, then optionally navigates.
 */
export function useAction() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function run<T = Record<string, unknown>>(url: string, method: "POST" | "PATCH" | "DELETE", body: unknown, done?: {success?: string | ((r: T) => string); redirect?: string | ((r: T) => string)}): Promise<T | null> {
    setPending(true); setError("");
    try {
      const response = await fetch(url, {method, headers: {"content-type": "application/json"}, body: method === "DELETE" ? undefined : JSON.stringify(body)});
      const data = await response.json().catch(() => ({}));
      if (!response.ok) { setError(MESSAGES[data.error] ?? "L’opération n’a pas abouti. Réessayez."); return null; }
      if (done?.success) toast.success(typeof done.success === "function" ? done.success(data) : done.success);
      if (done?.redirect) router.push(typeof done.redirect === "function" ? done.redirect(data) : done.redirect);
      router.refresh();
      return data as T;
    } catch {
      setError("Connexion impossible. Vérifiez votre réseau et réessayez.");
      return null;
    } finally {
      setPending(false);
    }
  }
  return {run, pending, error, setError};
}

export const fieldClass = "mt-2 w-full rounded-xl border border-brand-line bg-white p-3 text-[15px] focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-blue/20";
export const primaryButton = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-blue px-5 py-3 text-sm font-semibold text-white hover:bg-brand-deep disabled:opacity-60";
export const secondaryButton = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-brand-line bg-white px-4 py-2.5 text-sm font-semibold text-brand-ink hover:bg-slate-50 disabled:opacity-60";

export function FormError({message}: {message: string}) {
  return message ? <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{message}</p> : null;
}
