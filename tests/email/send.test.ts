import {chmodSync, mkdtempSync, readFileSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {afterEach, describe, expect, it} from "vitest";
import {sendMail} from "../../src/lib/email/send";
import {sendSecondFactorCode} from "../../src/lib/email/second-factor-email";

const keep = {...process.env};
afterEach(() => { process.env = {...keep}; });

describe("mail through the server", () => {
  it("hands a complete message to the mail program", async () => {
    const folder = mkdtempSync(join(tmpdir(), "immopay-")), program = join(folder, "sendmail"), received = join(folder, "recu");
    writeFileSync(program, `#!/bin/sh\necho "$@" > ${received}.args\ncat > ${received}\n`); chmodSync(program, 0o755);
    delete process.env.RESEND_API_KEY; process.env.SENDMAIL_PATH = program; process.env.INVITATION_FROM_EMAIL = "ImmoPay <no-reply@immopay.me>";
    expect(await sendSecondFactorCode("awa@example.test", "042137")).toBe("sent");
    const message = readFileSync(received, "utf8"), parts = message.split(/--immopay-[\w-]+/).map(p => Buffer.from(p.split("\r\n\r\n")[1] ?? "", "base64").toString());
    expect(message).toContain("To: awa@example.test\r\n");
    expect(readFileSync(received + ".args", "utf8").trim()).toBe("-i -f no-reply@immopay.me -- awa@example.test");
    expect(parts.filter(p => p.includes("042137"))).toHaveLength(2);
  });
  it("refuses an address that would add recipients or headers", async () => {
    process.env.SENDMAIL_PATH = "/usr/bin/false"; process.env.INVITATION_FROM_EMAIL = "no-reply@immopay.me"; delete process.env.RESEND_API_KEY;
    for (const to of ["a@b.test, c@d.test", "a@b.test\r\nBcc: c@d.test", "a"]) expect(await sendMail({to, subject: "s", text: "t", html: "h"})).toBe("failed");
  });
});
