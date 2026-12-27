import {BadgeCheck,Bell,BellRing,Building2,CalendarDays,ChartColumn,FileCheck2,FolderArchive,History,Landmark,PhoneOff,Receipt,ShieldCheck,Smartphone,Users,Wallet,type LucideIcon} from "lucide-react";

type Benefit=[LucideIcon,string,string];
type Audience="owners"|"agencies"|"tenants";

const benefits:Record<Audience,Benefit[]>={
  owners:[
    [Building2,"Une mise en place rapide","Ajoutez vos biens, vos locataires et vos baux. Les échéances se créent à partir du bail, un an à l’avance."],
    [Bell,"Des rappels déjà écrits","ImmoPay repère les loyers à relancer et prépare le message. Vous l’envoyez par WhatsApp ou par e-mail."],
    [Wallet,"Chaque loyer reçu est noté","Espèces, virement, dépôt en banque, chèque ou Mobile Money : notez le paiement, ou confirmez celui du locataire."],
    [FileCheck2,"Quittances automatiques","Dès qu’une échéance est entièrement payée, la quittance est créée avec son code QR."],
    [ChartColumn,"Une vision claire, tout de suite","Suivez les paiements, les impayés et vos revenus depuis un seul tableau de bord."],
    [FolderArchive,"Un historique à exporter","Retrouvez vos quittances et exportez les paiements des 12 derniers mois pour votre comptable."],
  ],
  agencies:[
    [Building2,"Tous vos biens au même endroit","Biens, logements, locataires et baux sont réunis dans l’espace de l’agence."],
    [Users,"Votre équipe avec vous","Invitez vos gestionnaires avec un lien personnel. Ils travaillent dans le même espace."],
    [ChartColumn,"Des rapports par bien","Occupation et retards de chaque bien, loyers reçus mois par mois."],
    [BellRing,"Les retards en un coup d’œil","La liste des locataires à relancer, avec un message prêt à envoyer."],
    [BadgeCheck,"Quittances au nom de l’agence","Le nom de votre agence figure sur chaque quittance."],
    [PhoneOff,"Moins d’appels à gérer","Les locataires voient leurs échéances et leurs quittances en ligne."],
  ],
  tenants:[
    [Receipt,"Votre quittance sans attendre","Elle est disponible dès que votre propriétaire confirme un loyer entièrement payé."],
    [Landmark,"Payé à la banque ? Déclarez-le","Montant, date et référence : votre propriétaire vérifie et confirme."],
    [Smartphone,"Où payer, clairement","Les coordonnées données par votre propriétaire s’affichent dans votre espace."],
    [CalendarDays,"Votre échéance en vue","Le reste à payer et la date limite s’affichent dès l’accueil."],
    [History,"Toutes vos quittances réunies","Même celles de vos anciens logements gérés avec ImmoPay."],
    [ShieldCheck,"Un compte protégé","Ajoutez un second code à votre mot de passe, par e-mail ou avec une application."],
  ],
};

export function BenefitList({audience,dark=false}:{audience:Audience;dark?:boolean}){
  return <ul className="mt-8 grid gap-x-5 gap-y-6 sm:grid-cols-2">
    {benefits[audience].map(([Icon,title,description])=><li key={title} className="flex min-w-0 gap-3">
      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${dark?"bg-white/10 text-brand-green":"bg-brand-mist text-brand-blue"}`}><Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden/></span>
      <span className="min-w-0"><strong className="block text-sm leading-5">{title}</strong><span className={`mt-1 block text-[13px] leading-5 ${dark?"text-slate-300":"text-slate-500"}`}>{description}</span></span>
    </li>)}
  </ul>;
}
