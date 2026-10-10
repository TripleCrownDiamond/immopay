import {endLease} from "@/lib/admin/leases";
import {withUser} from "@/lib/admin/route";

// Ends the lease on body.endsOn.
export const PATCH = (request: Request, {params}: {params: Promise<{id: string}>}) =>
  withUser(request, async (userId, body) => Response.json(await endLease(userId, (await params).id, body)));
