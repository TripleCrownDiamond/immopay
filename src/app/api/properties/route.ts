import {createProperty} from "@/lib/admin/properties";
import {withUser} from "@/lib/admin/route";

export const POST = (request: Request) => withUser(request, async (userId, body) => Response.json(await createProperty(userId, body), {status: 201}));
