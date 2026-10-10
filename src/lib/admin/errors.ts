export type AdminErrorCode =
  | "INVALID_INPUT" | "NOT_FOUND" | "UNIT_OCCUPIED" | "NOTHING_DUE"
  | "AMOUNT_TOO_HIGH" | "NOT_PENDING" | "REASON_REQUIRED" | "NO_ACTIVE_LEASE";

export class AdminError extends Error {
  constructor(public readonly code: AdminErrorCode) {
    super(code);
  }
}

// Input readers: return a clean value or throw INVALID_INPUT.
export const text = (v: unknown, min: number, max: number) => {
  const s = typeof v === "string" ? v.trim() : "";
  if (s.length < min || s.length > max) throw new AdminError("INVALID_INPUT");
  return s;
};
export const optionalText = (v: unknown, max: number) => {
  const s = typeof v === "string" ? v.trim() : "";
  if (s.length > max) throw new AdminError("INVALID_INPUT");
  return s || null;
};
export const integer = (v: unknown, min: number, max: number) => {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : NaN;
  if (!Number.isInteger(n) || n < min || n > max) throw new AdminError("INVALID_INPUT");
  return n;
};
export const isoDate = (v: unknown) => {
  const s = typeof v === "string" ? v : "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || Number.isNaN(Date.parse(`${s}T00:00:00Z`))) throw new AdminError("INVALID_INPUT");
  return s;
};
export const uuid = (v: unknown) => {
  const s = typeof v === "string" ? v : "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s)) throw new AdminError("INVALID_INPUT");
  return s;
};
