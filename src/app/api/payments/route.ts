import {recordPayment} from "@/lib/admin/payments";
import {withUser} from "@/lib/admin/route";

export const POST = (request: Request) => withUser(request, async (userId, body) => Response.json(await recordPayment(userId, body), {status: 201}));
