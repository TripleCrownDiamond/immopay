import {deletePayoutAccount} from "@/lib/admin/settings";
import {withUser} from "@/lib/admin/route";

export const DELETE = (request: Request, {params}: {params: Promise<{id: string}>}) =>
  withUser(request, async userId => Response.json(await deletePayoutAccount(userId, (await params).id)));
