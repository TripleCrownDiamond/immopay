import {deleteProperty, updateProperty} from "@/lib/admin/properties";
import {withUser} from "@/lib/admin/route";

type Ctx = {params: Promise<{id: string}>};
export const PATCH = (request: Request, {params}: Ctx) => withUser(request, async (userId, body) => Response.json(await updateProperty(userId, (await params).id, body)));
export const DELETE = (request: Request, {params}: Ctx) => withUser(request, async userId => Response.json(await deleteProperty(userId, (await params).id)));
