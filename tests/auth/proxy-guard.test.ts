import {describe, expect, it} from "vitest";
import {openWithoutSecondFactor} from "../../src/lib/auth/proxy-guard";

describe("account actions before the second code", () => {
  it("leaves sign-in, sign-out and password recovery open", () => {
    for (const path of ["sign-in/email", "sign-out", "get-session", "request-password-reset", "reset-password"])
      expect(openWithoutSecondFactor(path.split("/"))).toBe(true);
  });
  it("holds back every action that changes the account", () => {
    for (const path of ["change-password", "change-email", "update-user", "delete-user", "list-sessions", "revoke-sessions", "sign-in/email/x", ""])
      expect(openWithoutSecondFactor(path.split("/"))).toBe(false);
  });
});
