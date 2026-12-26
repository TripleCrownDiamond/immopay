import "server-only";
import {createNeonAuth} from "@neondatabase/auth/next/server";
import {sessionState, type SessionState} from "./second-factor";

const neonAuth = createNeonAuth({
  baseUrl: process.env.NEON_AUTH_BASE_URL!,
  cookies: {secret: process.env.NEON_AUTH_COOKIE_SECRET!},
});

type NeonSession = Awaited<ReturnType<typeof neonAuth.getSession>>;

/** Password accepted, second code possibly still missing. Only for the second-factor screens and routes. */
export async function passwordSession(): Promise<{data: NonNullable<NeonSession["data"]>; factor: SessionState} | null> {
  const {data} = await neonAuth.getSession();
  if (!data?.user?.id || !data.session?.id) return null;
  return {data, factor: await sessionState(data.user.id, data.session.id)};
}

/** A session that still owes its second code reads as signed out, so every caller is protected by default. */
export const auth = {
  middleware: neonAuth.middleware.bind(neonAuth),
  handler: neonAuth.handler.bind(neonAuth),
  async getSession(): Promise<{data: NonNullable<NeonSession["data"]> | null}> {
    const session = await passwordSession();
    return {data: session && session.factor.state !== "needed" ? session.data : null};
  },
};

export async function requireSession(): Promise<string> {
  const {data} = await auth.getSession();
  const userId = data?.user?.id;
  if (!userId) throw new Error("UNAUTHENTICATED");
  return userId;
}
