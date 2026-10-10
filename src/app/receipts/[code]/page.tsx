export const dynamic = "force-dynamic";
import Link from "next/link";
import {notFound} from "next/navigation";
import {ArrowLeft} from "lucide-react";
import {AppShell} from "@/components/app-shell";
import {ReceiptDocument} from "@/components/receipt-document";
import {AdminError} from "@/lib/admin/errors";
import {getReceipt} from "@/lib/admin/receipts";
import {requireOwnerPage} from "@/lib/auth/page-access";

export default async function Page({params}: {params: Promise<{code: string}>}) {
  const userId = await requireOwnerPage();
  const receipt = await getReceipt(userId, decodeURIComponent((await params).code)).catch(e => { if (e instanceof AdminError) notFound(); throw e; });
  return <AppShell><Link href="/receipts" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-brand-blue print:hidden"><ArrowLeft aria-hidden="true" size={16}/>Quittances</Link>
    <div className="mt-4"><ReceiptDocument receipt={receipt}/></div></AppShell>;
}
