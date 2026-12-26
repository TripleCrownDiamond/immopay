import {describe, expect, it} from "vitest";
import {sameOrigin} from "../../src/lib/onboarding/http";

const ask = (origin: string | null, host: string, url = "http://127.0.0.1:3000/api/units") =>
  sameOrigin({url, headers: new Headers({host, ...(origin && {origin})})} as Request);

describe("same-origin check behind a proxy", () => {
  it("accepts the public address although the server sees an internal one", () => expect(ask("https://immopay.me", "immopay.me")).toBe(true));
  it("refuses another site, a missing origin and a lookalike", () => {
    for (const origin of ["https://pirate.test", null, "null", "https://immopay.me.pirate.test", "https://immopay.me:8443"]) expect(ask(origin, "immopay.me")).toBe(false);
  });
});
