import {reviewPayment} from "@/lib/admin/payments";
import {withUser} from "@/lib/admin/route";

// Confirms ({confirm:true}) or rejects ({confirm:false, reason}) a payment declared by a tenant.
export const PATCH = (request: Request, {params}: {params: Promise<{id: string}>}) =>
  withUser(request, async (userId, body) => Response.json(await reviewPayment(userId, (await params).id, body)));
