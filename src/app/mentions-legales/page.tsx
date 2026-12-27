import type {Metadata} from "next";
import {A, ADDRESS, Facts, H, LegalPage, Mail, P, Phone} from "@/components/legal-page";

export const metadata: Metadata = {title: "Mentions légales | ImmoPay", description: "Qui édite et héberge ImmoPay : entreprise, RCCM, IFU, adresse, téléphone et directeur de la publication."};

export default function MentionsLegales() {
  return <LegalPage title="Mentions légales" intro="Qui se trouve derrière ImmoPay, et comment nous joindre.">
    <H>Éditeur du site</H>
    <Facts rows={[
      ["Entreprise", "Solutions Luciole"],
      ["Forme", "Entreprise individuelle, sans capital social"],
      ["Dirigeant et directeur de la publication", "Georgeo Semevo Ricardo Agbahungba"],
      ["RCCM", "RB/COT/20 A 61483"],
      ["IFU", "0202011737100"],
      ["Adresse", ADDRESS],
      ["Téléphone", <Phone key="t"/>],
      ["E-mail", <Mail key="m"/>],
    ]}/>
    <P>Ces informations sont données en application des articles 328 et 501 du <A href="https://sgg.gouv.bj/doc/loi-2017-20/">Code du numérique en République du Bénin</A> (loi n° 2017-20).</P>
    <H>Hébergeur</H>
    <P>Le site est hébergé par Olazone SARL : <A href="https://olazone.com">olazone.com</A>, <A href="mailto:client@olazone.com">client@olazone.com</A>.</P>
    <P>La base de données et la gestion des mots de passe sont confiées à Neon : <A href="https://neon.com">neon.com</A>. La <A href="/confidentialite">politique de confidentialité</A> explique ce que chacun reçoit.</P>
    <H>Textes, images et logos</H>
    <P>Le nom ImmoPay, le logo, les textes, les images et les décors du site appartiennent à Solutions Luciole ou sont utilisés avec le droit de le faire. Vous pouvez citer un court passage en indiquant la source. Pour tout autre usage, demandez-nous un accord écrit.</P>
    <P>Les informations que vous enregistrez dans votre espace restent à vous.</P>
    <H>Signaler un problème</H>
    <P>Une erreur, une fausse quittance, un contenu qui vous porte tort ? Écrivez à <Mail/> ou appelez le <Phone/>, en précisant l’adresse de la page ou la référence de la quittance.</P>
    <H>Droit applicable</H>
    <P>Le site est édité au Bénin et soumis au droit béninois. Si vous êtes un consommateur installé dans un autre pays, vous gardez la protection des lois de votre pays qui s’imposent.</P>
  </LegalPage>;
}
