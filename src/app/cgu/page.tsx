import type {Metadata} from "next";
import {A, H, LegalPage, List, Mail, P, Phone} from "@/components/legal-page";

export const metadata: Metadata = {title: "Conditions générales d’utilisation | ImmoPay", description: "Les règles d’utilisation d’ImmoPay pour les propriétaires, les agences et les locataires."};

export default function Cgu() {
  return <LegalPage title="Conditions générales d’utilisation" intro="Ce que fait ImmoPay, ce qu’il ne fait pas, et les règles à suivre pour l’utiliser.">
    <H>L’essentiel</H>
    <List items={[
      "ImmoPay aide à suivre des loyers. Il ne reçoit pas et ne transfère pas d’argent.",
      "Le bail et le loyer restent une affaire entre le propriétaire ou l’agence et le locataire.",
      "Une quittance vaut ce que valent les informations confirmées par le propriétaire ou l’agence.",
      "Vous êtes responsable de ce que vous enregistrez et de votre mot de passe.",
    ]}/>
    <H>Qui sommes-nous</H>
    <P>ImmoPay est édité par Solutions Luciole, entreprise individuelle à Cotonou. Nos coordonnées sont dans les <A href="/mentions-legales">mentions légales</A>.</P>
    <P>Ces conditions s’appliquent à toute personne qui crée un compte ou utilise le site. Si vous n’êtes pas d’accord, n’ouvrez pas de compte.</P>
    <H>Ce que vous pouvez faire aujourd’hui</H>
    <P>Si vous êtes propriétaire ou agence :</P>
    <List items={[
      "enregistrer des biens, des logements, des locataires et des baux ;",
      "suivre les échéances de loyer et les retards ;",
      "noter un paiement reçu, ou confirmer celui qu’un locataire déclare ;",
      "obtenir une quittance quand une échéance est entièrement payée ;",
      "préparer un rappel, que vous envoyez vous-même par WhatsApp ou par e-mail ;",
      "consulter des rapports et exporter les paiements des douze derniers mois dans un fichier CSV ;",
      "inviter un locataire, ou un gestionnaire si vous êtes une agence.",
    ]}/>
    <P>Si vous êtes locataire :</P>
    <List items={[
      "voir votre échéance, vos logements et vos quittances ;",
      "voir où payer, si votre propriétaire ou votre agence l’a indiqué ;",
      "déclarer un paiement fait par virement, dépôt en banque, chèque ou Mobile Money.",
    ]}/>
    <H>Ce qui n’existe pas encore</H>
    <P>Le site présente aussi des fonctions en préparation. À la date de cette page, ImmoPay ne propose pas :</P>
    <List items={[
      "le paiement du loyer en ligne, par Mobile Money ou par carte ;",
      "l’envoi automatique des rappels par e-mail, WhatsApp ou SMS ;",
      "l’envoi d’une photo ou d’un document comme preuve de paiement ;",
      "le partage de l’historique d’un locataire avec un autre propriétaire ;",
      "les quittances au logo de l’agence, les rapports par propriétaire client et le calcul des reversements.",
    ]}/>
    <P>Ne comptez pas sur ces fonctions avant de les voir dans votre espace.</P>
    <H>Votre compte</H>
    <P>Vous devez être majeur et pouvoir signer un contrat. Donnez des informations exactes. Si vous agissez pour une agence ou une autre personne, vous devez en avoir le droit.</P>
    <P>Le compte d’un locataire s’ouvre avec un lien d’invitation personnel, valable 7 jours et utilisable une seule fois. Ne le transmettez à personne.</P>
    <P>Gardez votre mot de passe pour vous. Vous pouvez activer un second code, reçu par e-mail ou donné par une application. Conservez alors vos codes de secours en lieu sûr. Si vous pensez que quelqu’un utilise votre compte, changez votre mot de passe et prévenez-nous.</P>
    <P>Dans une agence, chaque gestionnaire invité voit et modifie toutes les données de l’agence. N’invitez que des personnes de confiance.</P>
    <H>Les paiements</H>
    <P>Le locataire paie directement son propriétaire ou son agence. L’argent ne passe jamais par ImmoPay. Nous ne pouvons donc ni bloquer, ni annuler, ni rembourser un loyer.</P>
    <P>Les coordonnées de paiement sont saisies par le propriétaire ou l’agence. Nous ne les vérifions pas. Locataire, en cas de doute ou de changement soudain de numéro, appelez votre propriétaire avant de payer.</P>
    <P>Une déclaration de paiement attend la réponse du propriétaire ou de l’agence, qui la confirme ou la refuse avec un motif. Gardez toujours le reçu de votre banque ou de votre opérateur.</P>
    <H>Les quittances</H>
    <P>ImmoPay prépare la quittance au nom du propriétaire ou de l’agence, quand le paiement confirmé couvre toute l’échéance. Un paiement partiel ne donne pas de quittance.</P>
    <P>Chaque quittance a une référence et un code QR. La page de vérification est publique : une personne qui a la référence voit cette référence, le montant et la date d’émission. Elle ne voit ni les noms, ni l’adresse. Cette page prouve que la quittance est enregistrée dans ImmoPay. Elle ne prouve pas que l’argent a été reçu.</P>
    <P>Ne confirmez que des paiements réellement reçus. Une fausse quittance peut engager votre responsabilité devant la justice.</P>
    <H>Les données de vos locataires</H>
    <P>Propriétaire ou agence, vous décidez quelles informations enregistrer sur vos locataires. Vous en êtes responsable au sens du Code du numérique. Vous devez :</P>
    <List items={[
      "enregistrer seulement ce qui sert à gérer la location ;",
      "informer vos locataires que vous utilisez ImmoPay, et répondre à leurs demandes ;",
      "ne rien écrire de sensible ou de blessant dans les notes et les motifs de refus.",
    ]}/>
    <P>Pour ces informations, Solutions Luciole est votre sous-traitant, comme le prévoit l’article 386 du Code du numérique. Nous nous engageons à :</P>
    <List items={[
      "les utiliser seulement pour faire fonctionner ImmoPay, sur vos instructions ;",
      "les garder confidentielles et les protéger ;",
      "vous prévenir sans délai si une fuite les touche ;",
      "vous aider à répondre à une personne qui exerce ses droits ;",
      "vous les remettre ou les supprimer à la fermeture du compte, si vous le demandez, sauf ce que la loi nous oblige à garder.",
    ]}/>
    <P>Nos prestataires et leur rôle sont indiqués dans la <A href="/confidentialite">politique de confidentialité</A>.</P>
    <H>Ce qui est interdit</H>
    <List items={[
      "enregistrer un faux bail, un faux paiement ou une personne qui n’est pas votre locataire ;",
      "utiliser le compte ou l’invitation d’une autre personne ;",
      "chercher à voir les données d’un autre espace, ou à contourner la sécurité ;",
      "gêner le fonctionnement du site, par exemple avec des envois automatiques en masse ;",
      "utiliser les coordonnées des locataires pour de la publicité ou pour les harceler.",
    ]}/>
    <P>En cas d’abus, nous pouvons suspendre un compte. Nous vous disons pourquoi et vous pouvez nous répondre, sauf si la loi ou l’urgence nous en empêche.</P>
    <H>Disponibilité et responsabilité</H>
    <P>Nous faisons de notre mieux pour garder ImmoPay accessible et exact. Des pannes, des erreurs ou des coupures restent possibles, chez nous ou chez nos prestataires. Gardez une copie de vos baux, de vos quittances et de vos preuves de paiement.</P>
    <P>Nous ne sommes ni agent immobilier, ni banque, ni avocat. Nous ne répondons pas d’un loyer impayé, d’un litige sur le bail ou d’une information fausse saisie par un utilisateur. Nous restons responsables de nos propres fautes. Rien dans ces conditions n’enlève à un consommateur les droits que la loi lui donne.</P>
    <H>Fermer votre compte</H>
    <P>Vous pouvez arrêter d’utiliser ImmoPay à tout moment. Il n’y a pas encore de bouton pour fermer un compte : écrivez à <Mail/> depuis l’adresse du compte. Avant la fermeture, exportez vos paiements et imprimez les quittances utiles.</P>
    <P>La fermeture du compte d’un locataire n’efface pas les informations que son propriétaire ou son agence doit conserver sur la location.</P>
    <H>Prix</H>
    <P>La formule Starter est gratuite, et l’espace locataire l’est aussi. Les règles des offres payantes sont dans les <A href="/cgv">conditions générales de vente</A>.</P>
    <H>Changements</H>
    <P>ImmoPay évolue, et ces conditions aussi. Nous changeons alors cette page et la date en haut. Si une nouvelle règle ne vous convient pas, vous pouvez fermer votre compte.</P>
    <H>En cas de désaccord</H>
    <P>Écrivez-nous d’abord à <Mail/> ou appelez le <Phone/> : nous cherchons une solution avec vous. Le droit béninois s’applique. Si aucun accord n’est trouvé, le tribunal compétent au Bénin tranche. Un consommateur installé dans un autre pays garde les protections que la loi de son pays impose.</P>
  </LegalPage>;
}
