/** Neon Auth actions a visitor may call before giving the second code. Everything else waits for it. */
const OPEN = new Set([
  "sign-in/email", "sign-up/email", "sign-out", "get-session",
  "request-password-reset", "reset-password", "verify-email", "send-verification-email",
]);

export function openWithoutSecondFactor(path: string[]): boolean {
  return OPEN.has(path.join("/"));
}
