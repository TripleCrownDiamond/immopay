import {addPayoutAccount} from "@/lib/admin/settings";
import {withUser} from "@/lib/admin/route";

export const POST = (request: Request) => withUser(request, async (userId, body) => Response.json(await addPayoutAccount(userId, body), {status: 201}));
