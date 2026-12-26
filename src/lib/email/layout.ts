const esc = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const FONT = "font-family:'Plus Jakarta Sans','Segoe UI',Helvetica,Arial,sans-serif;";

type Parts = {title: string; intro: string; button?: {label: string; url: string}; code?: string; note: string};

/** ImmoPay e-mail: inline styles and tables, because mail readers ignore style sheets. */
export function layout({title, intro, button, code, note}: Parts): {text: string; html: string} {
  const site = (process.env.NEXT_PUBLIC_APP_URL || "https://immopay.me").replace(/\/$/, "");
  const p = (inner: string, style = "") => `<p style="margin:0 0 16px;${FONT}font-size:16px;line-height:1.55;color:#071440;${style}">${inner}</p>`;
  const action = button
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 22px;"><tr><td bgcolor="#1557FF" style="border-radius:12px;"><a href="${esc(button.url)}" style="display:inline-block;padding:15px 26px;${FONT}font-size:16px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:12px;">${esc(button.label)}</a></td></tr></table>
${p(`Le bouton ne s’ouvre pas ? Copiez ce lien :<br><a href="${esc(button.url)}" style="color:#1557FF;word-break:break-all;">${esc(button.url)}</a>`, "font-size:14px;color:#56607d;")}`
    : code ? `<p style="margin:6px 0 22px;padding:18px;border-radius:14px;background:#F2F6FF;text-align:center;${FONT}font-size:34px;font-weight:700;letter-spacing:8px;color:#071440;">${esc(code)}</p>` : "";
  return {
    text: `${title}\n\n${intro}\n\n${button ? `${button.label} :\n${button.url}\n\n` : code ? `${code}\n\n` : ""}${note}\n\nImmoPay\n${site}`,
    html: `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:#F2F6FF;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F2F6FF;"><tr><td align="center" style="padding:28px 14px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:18px;">
<tr><td style="padding:26px 28px 6px;"><img src="${esc(site)}/brand/immopay-logo.png" width="134" alt="ImmoPay" style="display:block;border:0;height:auto;"></td></tr>
<tr><td style="padding:18px 28px 12px;"><h1 style="margin:0 0 16px;${FONT}font-size:24px;line-height:1.25;font-weight:700;color:#071440;">${esc(title)}</h1>
${p(esc(intro))}
${action}
${p(esc(note), "font-size:14px;color:#56607d;")}</td></tr>
<tr><td style="padding:16px 28px 22px;border-top:1px solid #E3E9F6;${FONT}font-size:13px;line-height:1.5;color:#56607d;">ImmoPay, vos loyers suivis et encaissés.<br><a href="${esc(site)}" style="color:#1557FF;">${esc(site.replace(/^https?:\/\//, ""))}</a></td></tr>
</table></td></tr></table></body></html>`,
  };
}
