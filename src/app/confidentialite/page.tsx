import type {Metadata} from "next";
import type {ReactNode} from "react";
import {A, ADDRESS, Facts, H, LegalPage, List, Mail, P, Phone} from "@/components/legal-page";

export const metadata: Metadata = {title: "Politique de confidentialité | ImmoPay", description: "Les données gardées par ImmoPay, leur usage, qui les voit, où elles se trouvent et comment exercer vos droits."};

const Data = ({title, what, why, basis, time}: {title: string; what: ReactNode; why: string; basis: string; time: string}) => <section>
  <h3 className="mt-8 text-lg font-bold">{title}</h3>
  <Facts rows={[["Ce que nous gardons", what], ["Pourquoi", why], ["Ce qui l’autorise", basis], ["Combien de temps", time]]}/>
</section>;

const ACCOUNT_TIME = "Tant que le compte existe. Rien ne s’efface tout seul : la suppression se fait à votre demande.";
const RENTAL_TIME = "Tant que le propriétaire ou l’agence garde son espace, ou jusqu’à une suppression demandée et permise par la loi.";

export default function Confidentialite() {
  return <LegalPage title="Politique de confidentialité" intro="Ce que nous savons de vous, pourquoi, et comment garder la main sur vos données.">
    <H>L’essentiel</H>
    <List items={[
      "Nous gardons ce qui sert à gérer une location : comptes, logements, baux, loyers, paiements et quittances.",
      "Nous ne gardons ni code Mobile Money, ni numéro de carte bancaire.",
      "Nous ne vendons et ne louons aucune donnée. Il n’y a aucune publicité.",
      "Vous pouvez demander une copie, une correction ou une suppression.",
    ]}/>
    <H>Qui est responsable</H>
    <P>Solutions Luciole est responsable des comptes, de la sécurité et du site. {ADDRESS}. <Mail/>, <Phone/>.</P>
    <P>Pour les informations sur une location, le responsable est votre propriétaire ou votre agence. Il choisit ce qu’il enregistre, et nous suivons ses instructions. Locataire, vous pouvez vous adresser à lui ou à nous : nous lui transmettons votre demande.</P>
    <H>Les données gardées</H>
    <Data title="Votre compte" what="Votre nom, votre e-mail, votre rôle et votre numéro de téléphone si vous le donnez. Pour un locataire, un identifiant ImmoPay. Le mot de passe est confié à Neon Auth : ImmoPay ne l’enregistre pas dans ses propres tables." why="Ouvrir votre espace et vous reconnaître." basis="Le contrat entre vous et nous." time={ACCOUNT_TIME}/>
    <Data title="Vos connexions" what="La session ouverte et sa date de fin. Neon Auth peut aussi noter l’adresse IP et le navigateur utilisés." why="Vous garder connecté et protéger votre compte." basis="Le contrat, et notre obligation de sécurité." time="La connexion a une date de fin. Les traces techniques suivent les règles de Neon."/>
    <Data title="Le second code, si vous l’activez" what="La méthode choisie, la clé de votre application sous forme chiffrée, et une empreinte des codes envoyés et des codes de secours. Nous notons aussi les essais ratés." why="Vérifier que c’est bien vous. Cinq erreurs bloquent la saisie du code pendant 15 minutes." basis="Votre choix, et notre obligation de sécurité." time="Un code envoyé par e-mail est valable 10 minutes. Le reste s’efface quand vous désactivez le second code."/>
    <Data title="La location" what="Le nom, l’e-mail et le téléphone du locataire, le bien, son adresse, le logement, le loyer, le dépôt de garantie, les dates du bail et les échéances." why="Suivre la location et les loyers." basis="Le contrat de location et les instructions du propriétaire ou de l’agence." time={RENTAL_TIME}/>
    <Data title="Les paiements et les quittances" what="Le montant, la date, le moyen, la référence bancaire ou Mobile Money, le message ajouté, la personne qui a noté ou confirmé le paiement, le motif d’un refus, et les quittances." why="Savoir ce qui est payé et établir les quittances." basis="Le contrat de location et les instructions du propriétaire ou de l’agence." time={RENTAL_TIME}/>
    <Data title="Les coordonnées pour recevoir les loyers" what="La banque ou l’opérateur, le nom du titulaire et le numéro de compte ou de téléphone, saisis par le propriétaire ou l’agence." why="Montrer au locataire où payer." basis="Le contrat entre le propriétaire ou l’agence et nous." time="Jusqu’à leur suppression dans les paramètres."/>
    <Data title="Les invitations" what="L’e-mail invité, une empreinte du lien, la date et l’état de l’envoi." why="Ouvrir l’accès à la bonne personne." basis="La demande du propriétaire ou de l’agence." time="Le lien marche 7 jours. La trace de l’invitation reste dans l’espace qui l’a créée."/>
    <Data title="Les visites des pages publiques" what={<>La page vue, l’heure, le temps passé, la provenance, le type d’appareil, le pays estimé et les liens de contact touchés. Votre adresse IP sert un instant à calculer une empreinte et n’est pas gardée. Vous pouvez <A href="/cookies">refuser d’être compté</A>.</>} why="Savoir quelles pages sont utiles. Rien n’est compté dans les espaces privés." basis="Notre intérêt à améliorer le site, avec votre droit de refuser." time="13 mois."/>
    <Data title="Vos messages" what="Vos coordonnées et ce que vous nous écrivez." why="Vous répondre." basis="Votre demande." time="12 mois après notre dernier échange, sauf si un contrat ou un litige demande plus."/>
    <P>Les champs obligatoires des formulaires sont nécessaires au service : sans eux, nous ne pouvons pas ouvrir l’espace ou enregistrer la location. N’écrivez aucune information sensible, sur la santé par exemple, dans les zones libres.</P>
    <P>ImmoPay calcule la part des loyers payés à temps, que le locataire voit dans son espace. Cela ne déclenche aucune décision automatique sur une personne.</P>
    <H>Qui voit quoi</H>
    <List items={[
      "Le propriétaire et les gestionnaires de l’agence voient toutes les données de leur espace, et seulement celles-là.",
      "Le locataire voit ses logements, le nom du propriétaire ou de l’agence, ses échéances, ses quittances et les coordonnées pour payer.",
      "Une personne qui a la référence ou le code QR d’une quittance voit cette référence, le montant et la date d’émission. Elle ne voit aucun nom.",
      "Une personne qui a un lien d’invitation voit le nom de l’espace et une adresse e-mail en partie masquée.",
      "Chez Solutions Luciole, seules les personnes chargées du service peuvent accéder aux données, pour le faire fonctionner, vous aider ou le protéger.",
      "Une autorité peut demander des données quand la loi le prévoit.",
    ]}/>
    <H>Nos prestataires</H>
    <Facts rows={[
      ["Neon", "La base de données et la connexion : comptes, mots de passe, e-mails de confirmation d’adresse et de mot de passe oublié."],
      ["Olazone", "L’hébergement du site. Le serveur envoie aussi les invitations et les codes de connexion par e-mail. Comme tout serveur, il peut noter l’adresse IP et la page demandée."],
      ["WhatsApp", "Seulement si un propriétaire ou une agence choisit d’envoyer un rappel par ce moyen. Le numéro du locataire et le message passent alors par WhatsApp, selon ses propres règles."],
    ]}/>
    <P>Le compteur de visites est tenu par Solutions Luciole.</P>
    <H>Où se trouvent les données</H>
    <P>Nous travaillons au Bénin. Les serveurs de Neon et de l’hébergeur peuvent se trouver dans d’autres pays. Les articles 391 et 392 du <A href="https://sgg.gouv.bj/doc/loi-2017-20/">Code du numérique</A> encadrent ces transferts. Vous pouvez nous demander où se trouvent vos données.</P>
    <H>Cookies et mémoire du navigateur</H>
    <P>ImmoPay utilise seulement les cookies nécessaires à la connexion. Pendant une inscription, votre navigateur garde aussi un moment l’e-mail, le téléphone ou le nom de l’agence, pour reprendre si elle s’interrompt. Ces informations disparaissent à la fermeture de l’onglet. Voir aussi la page <A href="/cookies">Cookies</A>.</P>
    <H>Sécurité</H>
    <P>Les échanges avec le site sont chiffrés. Chaque demande est vérifiée pour que personne n’ouvre l’espace d’un autre. Le second code est proposé dans la partie sécurité de votre espace. Aucun système n’est sans risque : si une fuite touche vos données, nous prévenons sans délai l’autorité et les personnes concernées, comme le demande l’article 427 du Code du numérique.</P>
    <H>Vos droits</H>
    <P>Vous pouvez nous demander, gratuitement :</P>
    <List items={[
      "si nous avons des données sur vous, et une copie de ces données ;",
      "de corriger, de compléter ou de supprimer vos données ;",
      "de limiter leur utilisation ou de vous y opposer pour une raison légitime ;",
      "de vous les remettre dans un format courant.",
    ]}/>
    <P>Écrivez à <Mail/> ou à notre adresse, avec une demande datée et signée. Nous pouvons vérifier votre identité. Nous répondons sous 30 jours. Certaines informations doivent parfois être gardées, par exemple pour respecter la loi ou prouver un paiement : nous vous disons alors pourquoi.</P>
    <P>Si la réponse ne vous convient pas, vous pouvez saisir l’<A href="https://apdp.bj/">Autorité de protection des données à caractère personnel</A> (APDP) du Bénin. Si vous vivez dans un autre pays, vous pouvez aussi saisir l’autorité de votre pays.</P>
    <H>Mineurs</H>
    <P>ImmoPay s’adresse à des personnes majeures. Si un mineur a ouvert un compte, écrivez-nous pour le fermer.</P>
    <H>Changements</H>
    <P>Si notre façon de faire change, nous mettons cette page à jour et nous changeons la date en haut.</P>
  </LegalPage>;
}
