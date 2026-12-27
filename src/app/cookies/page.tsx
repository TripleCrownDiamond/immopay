import type {Metadata} from "next";
import Link from "next/link";
import {SiteFooter} from "@/components/site-footer";
import {VisitChoice} from "@/components/visit-choice";

export const metadata:Metadata={title:"Cookies et mesure des visites | ImmoPay",description:"Les cookies utilisés par ImmoPay, et la façon dont les visites sont comptées sans savoir qui vous êtes."};

const H=({children}:{children:React.ReactNode})=><h2 className="mt-10 text-2xl font-bold">{children}</h2>;
const P=({children}:{children:React.ReactNode})=><p className="mt-4 leading-7 text-slate-600">{children}</p>;

export default function Cookies(){return <main className="min-h-screen bg-white text-brand-ink">
  <header className="mx-auto flex max-w-3xl items-center justify-between px-5 py-5"><Link href="/" className="inline-flex"><img src="/brand/immopay-logo.png" alt="ImmoPay" className="h-7 w-auto"/></Link><Link href="/login" className="rounded-xl border border-brand-line px-4 py-2.5 text-sm font-semibold">Se connecter</Link></header>
  <article className="mx-auto max-w-3xl px-5 pb-20 pt-8">
    <h1 className="text-4xl font-extrabold tracking-tight">Cookies et mesure des visites</h1>
    <H>Les cookies</H>
    <P>ImmoPay utilise seulement les cookies nécessaires à la connexion : ils vous gardent connecté et protègent votre compte. Il n’y a aucun cookie publicitaire.</P>
    <H>Comment nous comptons les visites</H>
    <P>Sur les pages publiques, un compteur sans cookie note la page vue, l’heure, le temps passé, la provenance, le type d’appareil, le pays estimé d’après le fuseau horaire et les liens de contact touchés. Il sert à améliorer le site. Rien n’est compté dans l’espace des propriétaires, des agences ou des locataires.</P>
    <P>Le compteur est tenu par Solutions Luciole. Votre adresse IP sert un instant à calculer une empreinte, avec une clé qui change et s’efface chaque jour. Elle n’est pas gardée. Le détail des visites s’efface après 13 mois.</P>
    <VisitChoice/>
    <P>Si vous refusez, votre navigateur garde ce choix sur cet appareil. Le réglage « Global Privacy Control » est aussi respecté.</P>
  </article>
  <SiteFooter/>
</main>}
