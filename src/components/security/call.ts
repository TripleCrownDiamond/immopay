"use client";

const MESSAGES: Record<string, string> = {
  WRONG_CODE: "Ce code n’est pas le bon ou il a expiré.",
  LOCKED: "Trop d’essais. Réessayez dans 15 minutes.",
  MAIL_FAILED: "L’e-mail n’est pas parti. Réessayez, ou choisissez l’application.",
  UNAUTHENTICATED: "Votre session a expiré. Reconnectez-vous.",
  ALREADY_ON: "La connexion en deux étapes est déjà active.",
};

export type Result = {error?: string; sent?: boolean; secret?: string; qr?: string; email?: string; recoveryCodes?: string[]};

export async function secondFactor(body: {action: string; code?: string; method?: string}): Promise<Result> {
  try {
    const response = await fetch("/api/account/second-factor", {method: "POST", headers: {"content-type": "application/json"}, body: JSON.stringify(body)});
    const data = await response.json().catch(() => ({})) as Result;
    return response.ok ? data : {error: MESSAGES[data.error ?? ""] ?? "L’opération n’a pas abouti. Réessayez."};
  } catch { return {error: "Connexion impossible. Vérifiez votre réseau et réessayez."}; }
}
