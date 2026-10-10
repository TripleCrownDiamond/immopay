import {auth} from "@/lib/auth/server";
import {paymentsCsv} from "@/lib/admin/reports";
import {adminErrorResponse} from "@/lib/admin/route";

// CSV download, opened from a plain link (no same-origin header on GET navigations).
export async function GET() {
  const {data} = await auth.getSession();
  if (!data?.user?.id) return Response.json({error: "UNAUTHENTICATED"}, {status: 401});
  try {
    const csv = await paymentsCsv(data.user.id);
    return new Response(csv, {headers: {"content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="immopay-paiements-${new Date().toISOString().slice(0, 10)}.csv"`, "cache-control": "no-store"}});
  } catch (error) { return adminErrorResponse(error); }
}
