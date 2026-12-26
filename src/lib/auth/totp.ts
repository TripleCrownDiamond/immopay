import {createHmac, randomBytes, timingSafeEqual} from "node:crypto";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const STEP_MS = 30_000;

function decode(secret: string): Buffer {
  let bits = "";
  for (const letter of secret) bits += ALPHABET.indexOf(letter).toString(2).padStart(5, "0");
  return Buffer.from((bits.match(/.{8}/g) ?? []).map(byte => parseInt(byte, 2)));
}

export function newSecret(): string {
  return Array.from(randomBytes(32), byte => ALPHABET[byte & 31]).join("");
}

/** RFC 6238 code (SHA-1, six digits) for one 30-second step. */
export function totp(secret: string, step: number): string {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const mac = createHmac("sha1", decode(secret)).update(counter).digest();
  const offset = mac[19] & 15;
  return String((mac.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

/** Returns the matching step, or null. A step already used (`lastStep`) is never accepted again. */
export function checkTotp(secret: string, code: string, lastStep: number, now = Date.now()): number | null {
  if (!/^\d{6}$/.test(code)) return null;
  const current = Math.floor(now / STEP_MS);
  for (const step of [current, current - 1, current + 1])
    if (step > lastStep && timingSafeEqual(Buffer.from(totp(secret, step)), Buffer.from(code))) return step;
  return null;
}

export function totpUri(email: string, secret: string): string {
  return `otpauth://totp/ImmoPay:${encodeURIComponent(email)}?secret=${secret}&issuer=ImmoPay`;
}
