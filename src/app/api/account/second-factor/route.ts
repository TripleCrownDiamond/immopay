import QRCode from "qrcode";
import {passwordSession} from "@/lib/auth/server";
import {confirmSetup, disable, renewRecoveryCodes, SecondFactorError, sendCode, startSetup, verify} from "@/lib/auth/second-factor";
import {sendSecondFactorCode} from "@/lib/email/second-factor-email";
import {sameOrigin} from "@/lib/onboarding/http";

const STATUS = {WRONG_CODE: 400, NOT_READY: 409, ALREADY_ON: 409, LOCKED: 429, MAIL_FAILED: 502} as const;

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({error: "BAD_ORIGIN"}, {status: 403});
  const session = await passwordSession();
  if (!session) return Response.json({error: "UNAUTHENTICATED"}, {status: 401});
  const input = await request.json().catch(() => ({})) as {action?: unknown; code?: unknown; method?: unknown};
  const user = {id: session.data.user.id, email: session.data.user.email};
  const current = {id: session.data.session.id, expiresAt: session.data.session.expiresAt};
  const code = typeof input.code === "string" ? input.code.slice(0, 40) : "";
  const headers = {"cache-control": "no-store"};
  try {
    if (input.action === "send") return Response.json(await sendCode(user, sendSecondFactorCode), {headers});
    if (input.action === "verify") { await verify(user.id, current, code); return Response.json({ok: true}, {headers}); }
    if (session.factor.state === "needed") return Response.json({error: "SECOND_FACTOR"}, {status: 403});
    if (input.action === "start" && (input.method === "app" || input.method === "email")) {
      const {secret, uri} = await startSetup(user, input.method, sendSecondFactorCode);
      return Response.json(uri ? {secret, qr: await QRCode.toDataURL(uri, {margin: 1, width: 360, errorCorrectionLevel: "M"})} : {email: user.email}, {headers});
    }
    if (input.action === "confirm") return Response.json(await confirmSetup(user.id, current, code), {headers});
    if (input.action === "renew") return Response.json(await renewRecoveryCodes(user.id, code), {headers});
    if (input.action === "disable") { await disable(user.id, code); return Response.json({ok: true}, {headers}); }
    return Response.json({error: "INVALID_INPUT"}, {status: 400});
  } catch (error) {
    if (error instanceof SecondFactorError) return Response.json({error: error.code}, {status: STATUS[error.code], headers});
    throw error;
  }
}
