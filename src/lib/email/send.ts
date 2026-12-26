import {spawn} from "node:child_process";
import {randomUUID} from "node:crypto";

export type Delivery = "sent" | "not_configured" | "failed";
export type Mail = {to: string; subject: string; text: string; html: string; id?: string};

const encoded = (value: string) => `=?UTF-8?B?${Buffer.from(value).toString("base64")}?=`;
const lines = (value: string) => Buffer.from(value).toString("base64").replace(/.{76}/g, "$&\r\n");
const oneAddress = (value: string) => /^[^\s<>,;"@]+@[^\s<>,;"@]+$/.test(value);

export function mimeMessage({to, subject, text, html}: Mail, from: string): string {
  const mark = `immopay-${randomUUID()}`, [, name, address] = /^(.*?)\s*<([^<>]+)>$/.exec(from) ?? [, "ImmoPay", from];
  return [
    `From: ${encoded(name || "ImmoPay")} <${address}>`, `To: ${to}`, `Subject: ${encoded(subject)}`,
    `Date: ${new Date().toUTCString()}`, `Message-ID: <${randomUUID()}@${address!.split("@")[1]}>`,
    "Auto-Submitted: auto-generated", "MIME-Version: 1.0", `Content-Type: multipart/alternative; boundary="${mark}"`, "",
    `--${mark}`, "Content-Type: text/plain; charset=utf-8", "Content-Transfer-Encoding: base64", "", lines(text),
    `--${mark}`, "Content-Type: text/html; charset=utf-8", "Content-Transfer-Encoding: base64", "", lines(html),
    `--${mark}--`, "",
  ].join("\r\n");
}

function viaSendmail(program: string, mail: Mail, from: string): Promise<Delivery> {
  const address = /<([^<>]+)>/.exec(from)?.[1] ?? from;
  return new Promise(resolve => {
    const child = spawn(program, ["-i", "-f", address, "--", mail.to], {stdio: ["pipe", "ignore", "ignore"], timeout: 15_000});
    child.on("error", () => resolve("failed"));
    child.on("close", status => resolve(status === 0 ? "sent" : "failed"));
    child.stdin.on("error", () => {});
    child.stdin.end(mimeMessage(mail, from));
  });
}

/** Sends through Resend when its key is set, otherwise through the server's own mail program. */
export async function sendMail(mail: Mail, fetcher: typeof fetch = fetch): Promise<Delivery> {
  const from = process.env.INVITATION_FROM_EMAIL, resend = process.env.RESEND_API_KEY, program = process.env.SENDMAIL_PATH;
  if (!from || (!resend && !program)) return "not_configured";
  if (!oneAddress(mail.to)) return "failed";
  if (!resend) return viaSendmail(program!, mail, from);
  try {
    const response = await fetcher("https://api.resend.com/emails", {
      method: "POST", signal: AbortSignal.timeout(8000),
      headers: {Authorization: `Bearer ${resend}`, "Content-Type": "application/json", ...(mail.id && {"Idempotency-Key": mail.id})},
      body: JSON.stringify({from, to: mail.to, subject: mail.subject, text: mail.text, html: mail.html}),
    });
    return response.ok ? "sent" : "failed";
  } catch { return "failed"; }
}
