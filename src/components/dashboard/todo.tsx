import Link from "next/link";
import {BellRing, Check, ChevronRight, Hourglass} from "lucide-react";

type Todo = {properties: number; tenants: number; leases: number; pending: number; late: number; accounts: number};

export function DashboardTodo({todo}: {todo: Todo}) {
  const steps = [
    {done: todo.properties > 0, href: "/properties/new", label: "Ajouter votre premier bien"},
    {done: todo.tenants > 0, href: "/tenants/new", label: "Ajouter un locataire"},
    {done: todo.leases > 0, href: "/leases/new", label: "Créer son bail : les échéances sont générées"},
    {done: todo.accounts > 0, href: "/settings", label: "Indiquer où vos locataires peuvent payer"},
  ];
  const setup = steps.some(s => !s.done);
  const tasks = [
    todo.pending > 0 && {href: "/payments", icon: Hourglass, tone: "bg-amber-50 text-amber-700", label: `${todo.pending} paiement${todo.pending > 1 ? "s" : ""} déclaré${todo.pending > 1 ? "s" : ""} à confirmer`},
    todo.late > 0 && {href: "/messages", icon: BellRing, tone: "bg-rose-50 text-rose-700", label: `${todo.late} échéance${todo.late > 1 ? "s" : ""} en retard à relancer`},
  ].filter(Boolean) as {href: string; icon: typeof BellRing; tone: string; label: string}[];
  if (!setup && !tasks.length) return null;
  return <section aria-label="À faire" className="mt-6 grid gap-3 lg:grid-cols-2">
    {setup && <div className="rounded-2xl border border-brand-line bg-white p-5 shadow-sm">
      <h2 className="font-semibold">Pour bien démarrer</h2>
      <ol className="mt-3 space-y-1">{steps.map((s, i) => <li key={s.href}>
        <Link href={s.href} className={`flex items-center gap-3 rounded-xl px-2 py-2 text-sm hover:bg-slate-50 ${s.done ? "text-slate-400 line-through" : "font-medium"}`}>
          <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold ${s.done ? "bg-emerald-50 text-emerald-600" : "bg-brand-mist text-brand-blue"}`}>{s.done ? <Check aria-label="Fait" size={14}/> : i + 1}</span>{s.label}</Link></li>)}</ol>
    </div>}
    {tasks.length > 0 && <div className="space-y-3">{tasks.map(t => <Link key={t.href} href={t.href} className="flex items-center gap-3 rounded-2xl border border-brand-line bg-white p-4 shadow-sm hover:border-brand-blue/40">
      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${t.tone}`}><t.icon aria-hidden="true" size={18}/></span><b className="flex-1 text-sm">{t.label}</b><ChevronRight aria-hidden="true" size={18} className="text-slate-300"/></Link>)}</div>}
  </section>;
}
