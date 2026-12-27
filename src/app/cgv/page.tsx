import type {Metadata} from "next";
import {A, ADDRESS, Facts, H, LegalPage, List, Mail, P, Phone} from "@/components/legal-page";

export const metadata: Metadata = {title: "Conditions générales de vente | ImmoPay", description: "Les offres d’ImmoPay, leur prix, la commande, le paiement, la rétractation et la fin du contrat."};

export default function Cgv() {
  return <LegalPage title="Conditions générales de vente" intro="Ce qui est gratuit, ce qui se paie, et comment se passe une commande.">
    <H>L’essentiel</H>
    <List items={[
      "Aujourd’hui, aucune offre payante ne s’achète sur le site.",
      "Créer un compte ne vous engage à rien payer. Nous ne demandons aucune carte.",
      "Une offre payante commence seulement après un devis que vous avez accepté par écrit.",
    ]}/>
    <H>Les offres</H>
    <Facts rows={[
      ["Starter", "Gratuite, prévue pour 3 locataires au plus."],
      ["Pro", "Pas encore en vente. Son prix sera affiché avant son ouverture."],
      ["Business", "Sur devis, pour les agences et les grands portefeuilles."],
      ["Espace locataire", "Gratuit."],
    ]}/>
    <P>La page d’accueil décrit aussi des fonctions en préparation. La liste de ce qui existe, et de ce qui n’existe pas encore, est dans les <A href="/cgu">conditions générales d’utilisation</A>. Une fonction en préparation ne fait partie de votre commande que si le devis la cite, avec une date.</P>
    <P>ImmoPay ne prend aucune commission sur les loyers. Les frais de votre banque ou de votre opérateur Mobile Money ne dépendent pas de nous.</P>
    <H>Qui vend</H>
    <P>Solutions Luciole, entreprise individuelle, RCCM RB/COT/20 A 61483, IFU 0202011737100. {ADDRESS}. <Mail/>, <Phone/>.</P>
    <H>Commander une offre payante</H>
    <P>Écrivez-nous ou appelez-nous. Nous vous envoyons un devis en français qui indique :</P>
    <List items={[
      "les fonctions comprises et leurs limites ;",
      "le prix en francs CFA, toutes taxes comprises, et la durée de validité de l’offre ;",
      "la date de début, la durée et la façon d’arrêter ;",
      "les moyens de paiement.",
    ]}/>
    <P>Relisez le devis et demandez les corrections utiles. Le contrat commence quand vous l’acceptez par écrit. Nous vous confirmons la commande et nous vous remettons une facture ou un justificatif de paiement. Le devis passe avant cette page s’il prévoit une règle différente, sauf si elle réduit les droits d’un consommateur.</P>
    <P>Nous conservons 10 ans un contrat conclu par voie électronique, comme le demande l’article 346 du Code du numérique. Vous pouvez en demander une copie.</P>
    <H>Payer</H>
    <P>Vous payez selon le devis. Le site ne garde aucun numéro de carte et ne fait aucun prélèvement. En cas de retard, nous vous écrivons avant de suspendre les fonctions payantes.</P>
    <P>Un changement de prix ne touche jamais une période déjà payée.</P>
    <H>Changer d’avis : le droit de rétractation</H>
    <P>Si vous achetez en ligne comme consommateur, c’est-à-dire hors de votre activité professionnelle, vous avez 15 jours ouvrables pour changer d’avis. Le délai part du lendemain de la commande. Vous n’avez pas à donner de raison et vous ne payez pas de frais.</P>
    <P>Écrivez à <Mail/> ou à notre adresse postale, avec un accusé de réception. Votre nom, la commande et une phrase claire suffisent, par exemple : « Je renonce à ma commande ». Nous vous remboursons au plus tard 30 jours ouvrables après, avec le même moyen de paiement et sans frais.</P>
    <P>Si vous voulez que le service démarre avant la fin des 15 jours, nous vous demandons votre accord écrit. Si vous changez ensuite d’avis, vous payez seulement la part du service déjà fournie. Si le service a été fourni en entier, la rétractation n’est plus possible.</P>
    <P>Ces règles viennent des articles 347 à 354 du <A href="https://sgg.gouv.bj/doc/loi-2017-20/">Code du numérique</A>. Elles ne s’appliquent pas aux achats faits pour une activité professionnelle.</P>
    <H>Si le service n’est pas conforme</H>
    <P>Prévenez-nous en décrivant le problème. Nous corrigeons ce qui ne correspond pas au devis. Si nous ne respectons pas nos engagements, un consommateur peut mettre fin au contrat par un courrier avec accusé de réception. Nous remboursons alors les sommes dues dans les 30 jours ouvrables, comme le prévoit l’article 356 du même code.</P>
    <H>Arrêter une offre payante</H>
    <P>Le devis fixe la durée et la façon d’arrêter. Sans précision, vous pouvez arrêter à la fin de la période payée, en nous écrivant. Avant de partir, exportez vos paiements ou demandez-nous une copie de vos données.</P>
    <H>Réclamation et désaccord</H>
    <P>Contactez-nous à <Mail/> ou au <Phone/>. Nous cherchons d’abord une solution avec vous. Le droit béninois s’applique. Si aucun accord n’est trouvé, le tribunal compétent au Bénin tranche. Un consommateur garde les protections que la loi lui donne.</P>
    <P>Voir aussi les <A href="/cgu">conditions générales d’utilisation</A> et la <A href="/confidentialite">politique de confidentialité</A>.</P>
  </LegalPage>;
}
