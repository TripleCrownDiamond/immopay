import {layout} from "./layout";
import {sendMail, type Delivery} from "./send";

export type InvitationDelivery = Delivery;
type InvitationEmail = {id:string;to:string;url:string;organizationName:string;kind:"tenant"|"agency_manager"};

export async function sendInvitationEmail(input:InvitationEmail,fetcher:typeof fetch=fetch):Promise<InvitationDelivery> {
  const role=input.kind==="tenant"?"locataire":"gestionnaire d’agence";
  return sendMail({
    id:`invitation/${input.id}`,to:input.to,subject:"Votre invitation ImmoPay",
    ...layout({
      title:"Vous êtes invité sur ImmoPay",
      intro:`${input.organizationName} vous invite à rejoindre ImmoPay en tant que ${role}. Ouvrez le lien pour créer votre compte ou vous connecter.`,
      button:{label:"Accepter l’invitation",url:input.url},
      note:"Ce lien personnel expire dans 7 jours. Si vous n’attendiez pas cette invitation, ignorez ce message.",
    }),
  },fetcher);
}
