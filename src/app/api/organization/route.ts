import {renameOrganization} from "@/lib/admin/settings";
import {withUser} from "@/lib/admin/route";

export const PATCH = (request: Request) => withUser(request, async (userId, body) => Response.json(await renameOrganization(userId, body)));
