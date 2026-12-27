import Link from "next/link";
import type {ReactNode} from "react";
import {SiteFooter} from "@/components/site-footer";

type Props = {children: ReactNode};

export const H = ({children}: Props) => <h2 className="mt-10 text-2xl font-bold">{children}</h2>;
export const P = ({children}: Props) => <p className="mt-4 leading-7 text-slate-600">{children}</p>;
export const List = ({items}: {items: ReactNode[]}) => <ul className="mt-4 list-disc space-y-2 pl-5 leading-7 text-slate-600">{items.map((item, i) => <li key={i}>{item}</li>)}</ul>;

/** Label and value pairs: stacked on a phone, side by side on a larger screen. */
export const Facts = ({rows}: {rows: [string, ReactNode][]}) => <dl className="mt-5 divide-y divide-brand-line rounded-2xl border border-brand-line px-5">
  {rows.map(([label, value]) => <div key={label} className="grid gap-1 py-3.5 sm:grid-cols-[13rem_minmax(0,1fr)] sm:gap-4"><dt className="font-semibold">{label}</dt><dd className="min-w-0 break-words leading-7 text-slate-600">{value}</dd></div>)}
</dl>;

const linkClass = "font-semibold text-brand-blue underline underline-offset-2 hover:text-brand-deep";
export const A = ({href, children}: {href: string; children: ReactNode}) => href.startsWith("/")
  ? <Link href={href} className={linkClass}>{children}</Link>
  : <a href={href} className={linkClass} {...(href.startsWith("http") && {rel: "noopener noreferrer"})}>{children}</a>;

export const Mail = () => <A href="mailto:contact@solutionsluciole.bj">contact@solutionsluciole.bj</A>;
export const Phone = () => <A href="tel:+2290167659717">+229 01 67 65 97 17</A>;
export const ADDRESS = "Îlot 2232, parcelle G, Kouhounou, 10e arrondissement, Cotonou, Bénin";

/** Shared frame of the legal pages. */
export function LegalPage({title, intro, children}: {title: string; intro: string; children: ReactNode}) {
  return <main className="min-h-screen bg-white text-brand-ink">
    <header className="mx-auto flex max-w-3xl items-center justify-between px-5 py-5"><Link href="/" className="inline-flex"><img src="/brand/immopay-logo.png" alt="ImmoPay" className="h-7 w-auto"/></Link><Link href="/login" className="rounded-xl border border-brand-line px-4 py-2.5 text-sm font-semibold">Se connecter</Link></header>
    <article className="mx-auto max-w-3xl px-5 pb-20 pt-8">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
      <p className="mt-4 text-lg leading-8 text-slate-600">{intro}</p>
      <p className="mt-2 text-sm text-slate-500">Version du <time dateTime="2026-12-27">27 décembre 2026</time></p>
      {children}
    </article>
    <SiteFooter/>
  </main>;
}
