import {describe, expect, it} from "vitest";
import {checkTotp, newSecret, totp, totpUri} from "../../src/lib/auth/totp";

// Vecteurs de la RFC 6238 (SHA-1), ramenés à six chiffres.
const RFC = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";

describe("application codes", () => {
  it("matches the RFC 6238 vectors", () => {
    for (const [seconds, code] of [[59, "287082"], [1111111109, "081804"], [1234567890, "005924"], [20000000000, "353130"]] as const)
      expect(totp(RFC, Math.floor(seconds / 30))).toBe(code);
  });
  it("accepts one step of clock drift and refuses a replay", () => {
    const now = 1234567890_000, step = Math.floor(now / 30_000);
    expect(checkTotp(RFC, totp(RFC, step), 0, now)).toBe(step);
    expect(checkTotp(RFC, totp(RFC, step - 1), 0, now)).toBe(step - 1);
    expect(checkTotp(RFC, totp(RFC, step - 3), 0, now)).toBeNull();
    expect(checkTotp(RFC, totp(RFC, step), step, now)).toBeNull();
    expect(checkTotp(RFC, "12", 0, now)).toBeNull();
  });
  it("creates distinct secrets and a standard address", () => {
    expect(newSecret()).toMatch(/^[A-Z2-7]{32}$/);
    expect(newSecret()).not.toBe(newSecret());
    expect(totpUri("a@b.test", RFC)).toBe(`otpauth://totp/ImmoPay:a%40b.test?secret=${RFC}&issuer=ImmoPay`);
  });
});
