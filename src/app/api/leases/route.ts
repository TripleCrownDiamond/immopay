import {createLease} from "@/lib/admin/leases";
import {withUser} from "@/lib/admin/route";

export const POST = (request: Request) => withUser(request, async (userId, body) => Response.json(await createLease(userId, body), {status: 201}));
