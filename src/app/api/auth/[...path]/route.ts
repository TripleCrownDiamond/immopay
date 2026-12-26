import {auth, passwordSession} from "@/lib/auth/server";
import {openWithoutSecondFactor} from "@/lib/auth/proxy-guard";

type Context = {params: Promise<{path: string[]}>};
type Handler = (request: Request, context: Context) => Promise<Response>;

const guard = (handler: Handler): Handler => async (request, context) => {
  const {path} = await context.params;
  if (!openWithoutSecondFactor(path) && (await passwordSession())?.factor.state === "needed")
    return Response.json({message: "SECOND_FACTOR_REQUIRED"}, {status: 403});
  return handler(request, context);
};

const handler = auth.handler();
export const GET = guard(handler.GET), POST = guard(handler.POST), PUT = guard(handler.PUT), DELETE = guard(handler.DELETE), PATCH = guard(handler.PATCH);
