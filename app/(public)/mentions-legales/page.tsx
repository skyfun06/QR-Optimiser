import type { Metadata } from "next";
import Link from "next/link";
import { LegalList, LegalPage, LegalSection, MailLink } from "@/components/legal-page";

export const metadata: Metadata = { title: "Mentions légales" };

export default function MentionsLegalesPage() {
  return (
    <LegalPage title="Mentions légales" updated="novembre 2026">
      <LegalSection title="1. Éditeur du site">
        <p>Le site <strong>qrscanavis.fr</strong> (service ScanAvis) est édité par :</p>
        <LegalList>
          <li><strong>Nom :</strong> Louis Borrelli</li>
          <li><strong>Statut :</strong> micro-entrepreneur, en cours d&apos;immatriculation</li>
          <li><strong>SIRET :</strong> démarche en cours</li>
          <li><strong>Adresse :</strong> 7 avenue Saint-Roch</li>
          <li><strong>TVA :</strong> non applicable, article 293 B du CGI</li>
          <li><strong>Email :</strong> <MailLink /></li>
          <li><strong>Directeur de la publication :</strong> Louis Borrelli</li>
        </LegalList>
      </LegalSection>

      <LegalSection title="2. Hébergement">
        <p>Le site est hébergé par :</p>
        <LegalList>
          <li><strong>Société :</strong> Vercel Inc.</li>
          <li><strong>Adresse :</strong> 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis</li>
          <li>
            <strong>Site web :</strong>{" "}
            <a href="https://vercel.com" target="_blank" rel="noopener noreferrer" className="text-gold hover:underline">vercel.com</a>
          </li>
        </LegalList>
        <p>Les données de l&apos;application sont stockées par Supabase Inc. (supabase.com).</p>
      </LegalSection>

      <LegalSection title="3. Propriété intellectuelle">
        <p>
          L&apos;ensemble du contenu de ce site (textes, images, logos, code source, design) est protégé par le droit
          d&apos;auteur. Toute reproduction, distribution, modification ou utilisation à des fins commerciales sans
          autorisation écrite préalable de l&apos;éditeur est interdite.
        </p>
        <p>
          La marque <strong>ScanAvis</strong> et le nom de domaine associé sont la propriété exclusive de
          l&apos;éditeur. Google est une marque de Google LLC ; ScanAvis n&apos;est ni affilié à Google, ni approuvé
          par Google.
        </p>
      </LegalSection>

      <LegalSection title="4. Données personnelles et cookies">
        <p>
          Le site n&apos;utilise que des cookies strictement nécessaires (session de connexion, carte de fidélité,
          parrainage) et aucun cookie publicitaire ou de mesure d&apos;audience. Le détail des données traitées, des
          cookies et de vos droits figure dans la{" "}
          <Link href="/confidentialite" className="text-gold hover:underline">politique de confidentialité</Link>.
        </p>
      </LegalSection>

      <LegalSection title="5. Limitation de responsabilité">
        <p>
          L&apos;éditeur s&apos;efforce de maintenir les informations de ce site exactes et à jour, sans pouvoir en
          garantir l&apos;exhaustivité. Il ne peut être tenu responsable des contenus des sites tiers vers lesquels ce
          site renvoie.
        </p>
        <p>
          L&apos;utilisation du service est régie par les{" "}
          <Link href="/cgu" className="text-gold hover:underline">conditions générales d&apos;utilisation</Link>. Le
          site est soumis au droit français.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
