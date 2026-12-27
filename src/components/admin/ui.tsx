import Link from "next/link";
import type {LucideIcon} from "lucide-react";
import {DUE_STATUS_LABELS, PAYMENT_STATUS_LABELS} from "@/lib/admin/methods";

export const money = (v: number) => `${new Intl.NumberFormat("fr-FR").format(v)} F`;

export function PageHeader({kicker, title, description, actions}: {kicker?: string; title: string; description?: string; actions?: React.ReactNode}) {
  return <header className="flex flex-wrap items-end justify-between gap-4">
    <div className="min-w-0">
      {kicker && <p className="text-sm text-slate-500">{kicker}</p>}
      <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{title}</h1>
      {description && <p className="mt-2 max-w-2xl text-slate-500">{description}</p>}
    </div>
    {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
  </header>;
}

export function ActionLink({href, icon: Icon, children, primary = false}: {href: string; icon?: LucideIcon; children: React.ReactNode; primary?: boolean}) {
  return <Link href={href} className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold ${primary ? "bg-brand-blue text-white hover:bg-brand-deep" : "border border-brand-line bg-white text-brand-ink hover:bg-slate-50"}`}>
    {Icon && <Icon aria-hidden="true" size={17}/>}{children}
  </Link>;
}

export function EmptyState({icon: Icon, title, text, action}: {icon: LucideIcon; title: string; text: string; action?: React.ReactNode}) {
  return <div className="mt-7 flex flex-col items-center rounded-2xl border border-dashed border-brand-line bg-white px-6 py-12 text-center">
    <span className="grid h-12 w-12 place-items-center rounded-xl bg-brand-mist text-brand-blue"><Icon aria-hidden="true" size={22} strokeWidth={1.75}/></span>
    <h2 className="mt-4 font-semibold">{title}</h2>
    <p className="mt-1 max-w-md text-sm text-slate-500">{text}</p>
    {action && <div className="mt-5">{action}</div>}
  </div>;
}

const TONES: Record<string, string> = {
  paid: "bg-emerald-50 text-emerald-700", partial: "bg-amber-50 text-amber-700", overdue: "bg-rose-50 text-rose-700",
  up_to_date: "bg-emerald-50 text-emerald-700", due: "bg-blue-50 text-brand-blue", upcoming: "bg-slate-100 text-slate-600", cancelled: "bg-slate-100 text-slate-500",
  pending: "bg-amber-50 text-amber-700", rejected: "bg-rose-50 text-rose-700", failed: "bg-rose-50 text-rose-700", refunded: "bg-slate-100 text-slate-600",
  occupied: "bg-emerald-50 text-emerald-700", vacant: "bg-slate-100 text-slate-600", notice: "bg-amber-50 text-amber-700", arrears: "bg-rose-50 text-rose-700",
};
const UNIT_LABELS: Record<string, string> = {occupied: "Occupé", vacant: "Libre", notice: "Préavis", arrears: "Impayés"};
const TENANT_LABELS: Record<string, string> = {overdue: "En retard", partial: "Payé en partie", due: "À payer", up_to_date: "À jour"};

export function StatusBadge({status, kind = "due"}: {status: string; kind?: "due" | "payment" | "unit" | "tenant"}) {
  const label = (kind === "payment" ? PAYMENT_STATUS_LABELS : kind === "unit" ? UNIT_LABELS : kind === "tenant" ? TENANT_LABELS : DUE_STATUS_LABELS)[status] ?? status;
  return <span className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-semibold ${TONES[status] ?? "bg-slate-100 text-slate-600"}`}>{label}</span>;
}

export function Card({children, className = ""}: {children: React.ReactNode; className?: string}) {
  return <section className={`rounded-2xl border border-brand-line bg-white p-5 shadow-sm sm:p-6 ${className}`}>{children}</section>;
}
