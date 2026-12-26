import {AccessError} from "../db/access";
import {OnboardingError} from "./errors";

/** Public address of the site. Behind a proxy, `request.url` carries the internal address instead. */
export function publicOrigin(request: Request): string {
  return process.env.NEXT_PUBLIC_APP_URL ? new URL(process.env.NEXT_PUBLIC_APP_URL).origin : new URL(request.url).origin;
}

/** A browser cannot forge `Origin` nor `Host`: they must name the same site. */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin || !URL.canParse(origin)) return false;
  return origin === new URL(request.url).origin || new URL(origin).host === request.headers.get("host");
}

export function onboardingErrorResponse(error: unknown): Response {
  if (error instanceof AccessError) return Response.json({error: error.code}, {status: error.code === "UNAUTHENTICATED" ? 401 : 403});
  if (error instanceof OnboardingError) {
    const status = error.code === "USED" || error.code === "ALREADY_LINKED" ? 409
      : error.code === "EXPIRED" || error.code === "REVOKED" ? 410
      : error.code === "EMAIL_MISMATCH" || error.code === "ROLE_CONFLICT" ? 403 : 400;
    return Response.json({error: error.code}, {status});
  }
  throw error;
}
