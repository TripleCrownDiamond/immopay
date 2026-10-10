import {auth} from "@/lib/auth/server";
import {AccessError} from "@/lib/db/access";
import {OnboardingError} from "@/lib/onboarding/errors";
import {onboardingErrorResponse, sameOrigin} from "@/lib/onboarding/http";
import {AdminError} from "./errors";

export function adminErrorResponse(error: unknown): Response {
  if (error instanceof AdminError) {
    const status = error.code === "NOT_FOUND" ? 404 : error.code === "INVALID_INPUT" || error.code === "REASON_REQUIRED" ? 400 : 409;
    return Response.json({error: error.code}, {status});
  }
  if (error instanceof AccessError || error instanceof OnboardingError) return onboardingErrorResponse(error);
  throw error;
}

/** Shared guard for admin route handlers: same-origin request and a signed-in user. */
export async function withUser(request: Request, run: (userId: string, body: Record<string, unknown>) => Promise<Response>): Promise<Response> {
  if (!sameOrigin(request)) return Response.json({error: "BAD_ORIGIN"}, {status: 403});
  const {data} = await auth.getSession();
  if (!data?.user?.id) return Response.json({error: "UNAUTHENTICATED"}, {status: 401});
  const body = request.method === "GET" || request.method === "DELETE" ? {} : await request.json().catch(() => ({}));
  try { return await run(data.user.id, body && typeof body === "object" ? body as Record<string, unknown> : {}); }
  catch (error) { return adminErrorResponse(error); }
}

