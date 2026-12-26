import type { Metadata } from "next";
import { LegalList, LegalPage, LegalSection, MailLink } from "@/components/legal-page";

export const metadata: Metadata = { title: "Politique de confidentialité" };

type Treatment = { title: string; data: React.ReactNode; purpose: React.ReactNode; basis: React.ReactNode };

const TREATMENTS: Treatment[] = [
  {
    title: "Compte commerçant",
    data: "adresse email, mot de passe (stocké sous forme hachée, jamais en clair)",
    purpose: "authentification et gestion du compte",
    basis: "exécution du contrat (art. 6.1.b RGPD)",
  },
  {
    title: "Informations du commerce",
    data: "nom du commerce, lien vers la fiche Google, logo, réglages (couleurs, programme de fidélité, formule)",
    purpose: "fonctionnement du service (QR codes, page de notation, widget, tableau de bord)",
    basis: "exécution du contrat (art. 6.1.b RGPD)",
  },
  {
    title: "Paiement",
    data: "carte bancaire et historique de facturation, gérés exclusivement par Stripe ; ScanAvis ne conserve que les identifiants techniques Stripe",
    purpose: "vérification de la carte, abonnements, facturation et crédits de parrainage",
    basis: "exécution du contrat et obligations comptables (art. 6.1.b et 6.1.c RGPD)",
  },
  {
    title: "Notes et scans des clients du commerce",
    data: "note de 1 à 5, date et type de scan, clic vers Google ; ces données sont anonymes",
    purpose: "statistiques de satisfaction pour le commerçant",
    basis: "intérêt légitime du commerçant (art. 6.1.f RGPD)",
  },
  {
    title: "Retours privés",
    data: (
      <>
        note et message libre, sans nom ni contact demandés (évitez d&apos;y indiquer des informations
        personnelles). Le commerçant est averti par email de chaque nouveau retour
      </>
    ),
    purpose: "permettre au commerçant d'améliorer son service",
    basis: "intérêt légitime du commerçant (art. 6.1.f RGPD)",
  },
  {
    title: "Programme de fidélité",
    data: (
      <>
        un identifiant d&apos;appareil aléatoire (cookie technique, voir §5), le nombre de passages et les
        récompenses obtenues, et — uniquement si le client choisit de sauvegarder sa carte — une adresse email{" "}
        <strong>ou</strong> un numéro de téléphone
      </>
    ),
    purpose: (
      <>
        rattacher les passages à la bonne carte et permettre au client de la retrouver sur un autre appareil.
        L&apos;email ou le téléphone ne servent <strong>qu&apos;à cela</strong> : jamais revendus, ni utilisés pour
        de la publicité ou de la prospection
      </>
    ),
    basis:
      "intérêt légitime du commerçant (art. 6.1.f RGPD) ; consentement du client pour la sauvegarde facultative de son contact (art. 6.1.a RGPD). Le commerçant est responsable de ce traitement, ScanAvis agit comme sous-traitant",
  },
  {
    title: "Parrainage",
    data: "code de parrainage (conservé 30 jours dans un cookie après un clic sur un lien de parrainage), rattachement parrain / filleul, montants crédités",
    purpose: "attribuer et calculer les remises de parrainage",
    basis: "exécution du contrat (art. 6.1.b RGPD)",
  },
  {
    title: "Vendeurs (candidats et vendeurs actifs)",
    data: "nom, prénom, email, téléphone, adresse (et sa position sur la carte), date de naissance, réponses au questionnaire de candidature, résultats de formation, ventes et commissions",
    purpose: "étude des candidatures (dont la vérification de la majorité), formation, attribution des ventes, calcul et versement des commissions, carte de prospection",
    basis: "mesures précontractuelles et exécution du contrat (art. 6.1.b RGPD)",
  },
  {
    title: "Prospection des vendeurs",
    data: "informations professionnelles publiques sur des commerces (nom, adresse, téléphone, note Google) issues de Google ou ajoutées par ScanAvis",
    purpose: "orienter les vendeurs vers les commerces susceptibles d'être intéressés",
    basis: "intérêt légitime de ScanAvis (art. 6.1.f RGPD)",
  },
  {
    title: "Formulaire de contact",
    data: "nom, email et message",
    purpose: "répondre à votre demande ; le message est transmis par email et n'est pas conservé dans la base de données",
    basis: "intérêt légitime (art. 6.1.f RGPD)",
  },
];

const PROVIDERS = [
  { name: "Supabase", role: "Base de données, authentification et stockage des fichiers", location: "États-Unis", link: "https://supabase.com/privacy" },
  { name: "Vercel", role: "Hébergement de l'application", location: "États-Unis", link: "https://vercel.com/legal/privacy-policy" },
  { name: "Stripe", role: "Paiements, vérification de carte et facturation", location: "États-Unis / Irlande", link: "https://stripe.com/fr/privacy" },
  { name: "Resend", role: "Envoi des emails (confirmations, alertes, bilans)", location: "États-Unis", link: "https://resend.com/legal/privacy-policy" },
  { name: "Anthropic", role: "Rédaction du bilan mensuel à partir de statistiques agrégées (aucun message client ni donnée nominative transmis)", location: "États-Unis", link: "https://www.anthropic.com/legal/privacy" },
  { name: "Google", role: "Géocodage et données publiques de commerces pour la carte de prospection des vendeurs", location: "États-Unis", link: "https://policies.google.com/privacy?hl=fr" },
  { name: "OpenStreetMap", role: "Fonds de carte de l'espace vendeur (adresse IP transmise au chargement des tuiles)", location: "Royaume-Uni", link: "https://osmfoundation.org/wiki/Privacy_Policy" },
  { name: "Base Adresse Nationale", role: "Saisie assistée de l'adresse à l'inscription des vendeurs", location: "France", link: "https://adresse.data.gouv.fr/cgu" },
];

export default function ConfidentialitePage() {
  return (
    <LegalPage title="Politique de confidentialité" updated="novembre 2026 · conforme au RGPD">
      <LegalSection title="1. Responsable du traitement">
        <p>Les données collectées via ScanAvis sont traitées par :</p>
        <LegalList>
          <li><strong>Nom :</strong> Louis Borrelli (ScanAvis)</li>
          <li><strong>Email :</strong> <MailLink /></li>
          <li><strong>DPO :</strong> non désigné (structure individuelle, non soumise à cette obligation)</li>
        </LegalList>
        <p>
          Pour les données des clients d&apos;un commerce (programme de fidélité, retours privés), le commerçant est
          responsable du traitement et ScanAvis agit en qualité de sous-traitant, pour son compte.
        </p>
      </LegalSection>

      <LegalSection title="2. Données collectées et finalités">
        <div className="flex flex-col gap-5">
          {TREATMENTS.map((t, i) => (
            <div key={t.title} className="flex flex-col gap-2">
              <p className="text-white font-medium">2.{i + 1} {t.title}</p>
              <LegalList>
                <li><strong>Données :</strong> {t.data}</li>
                <li><strong>Finalité :</strong> {t.purpose}</li>
                <li><strong>Base légale :</strong> {t.basis}</li>
              </LegalList>
            </div>
          ))}
        </div>
      </LegalSection>

      <LegalSection title="3. Destinataires, sous-traitants et transferts hors UE">
        <p>
          Les données ne sont jamais vendues. Elles ne sont accessibles qu&apos;à l&apos;éditeur, au commerçant
          concerné pour les données de son commerce, et aux prestataires techniques ci-dessous. Les transferts hors
          Union européenne sont encadrés par des garanties appropriées (clauses contractuelles types de la Commission
          européenne ou décision d&apos;adéquation, dont le Data Privacy Framework UE–États-Unis).
        </p>
        <div className="flex flex-col gap-3">
          {PROVIDERS.map((provider) => (
            <div key={provider.name} className="flex flex-col gap-1 p-4 bg-[#1e1e1e] rounded-xl border border-[#333]">
              <div className="flex flex-row items-center justify-between gap-3">
                <p className="text-white font-medium text-sm">{provider.name}</p>
                <p className="text-xs text-[#8c8c8c] text-right">{provider.location}</p>
              </div>
              <p className="text-[#8c8c8c] text-xs">{provider.role}</p>
              <a href={provider.link} target="_blank" rel="noopener noreferrer" className="text-gold text-xs hover:underline w-fit">
                Politique de confidentialité →
              </a>
            </div>
          ))}
        </div>
      </LegalSection>

      <LegalSection title="4. Durée de conservation">
        <LegalList>
          <li>
            <strong>Compte, commerces, avis, retours et fidélité :</strong> tant que le compte existe. La suppression
            du compte depuis l&apos;espace commerçant efface immédiatement les commerces et leurs données.
          </li>
          <li><strong>Contact de fidélité (email / téléphone) :</strong> jusqu&apos;à sa suppression par le client ou le commerçant, ou la suppression du commerce</li>
          <li><strong>Candidatures vendeurs non retenues :</strong> 2 ans au maximum</li>
          <li><strong>Ventes et commissions des vendeurs :</strong> 10 ans (obligation comptable)</li>
          <li><strong>Données de facturation :</strong> 10 ans (obligation légale comptable), conservées par Stripe</li>
          <li><strong>Cookie de parrainage :</strong> 30 jours ; <strong>cookie d&apos;appareil (fidélité) :</strong> 400 jours</li>
        </LegalList>
      </LegalSection>

      <LegalSection title="5. Cookies et stockage local">
        <p>
          ScanAvis n&apos;utilise <strong>aucun cookie publicitaire, de mesure d&apos;audience ou de suivi</strong>.
          Seuls des cookies strictement nécessaires sont déposés :
        </p>
        <LegalList>
          <li><strong>cookie de session</strong> (Supabase Auth), pour rester connecté à votre espace ;</li>
          <li>
            <strong>cookie d&apos;identifiant d&apos;appareil</strong>, déposé lorsqu&apos;un client ouvre une carte de
            fidélité, pour la reconnaître d&apos;une visite à l&apos;autre (voir §2.6) ;
          </li>
          <li><strong>cookie de parrainage</strong>, pour attribuer une inscription au bon parrain (voir §2.7).</li>
        </LegalList>
        <p>
          Le navigateur conserve aussi localement (localStorage) la langue choisie et l&apos;affichage de certains
          messages. Ces éléments, strictement nécessaires au service demandé, ne requièrent pas de consentement
          (article 82 de la loi Informatique et Libertés).
        </p>
      </LegalSection>

      <LegalSection title="6. Vos droits">
        <p>Conformément au RGPD, vous disposez des droits suivants sur vos données :</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            { right: "Droit d'accès", desc: "Obtenir une copie de vos données personnelles" },
            { right: "Droit de rectification", desc: "Corriger des données inexactes ou incomplètes" },
            { right: "Droit à l'effacement", desc: "Demander la suppression de vos données" },
            { right: "Droit à la portabilité", desc: "Recevoir vos données dans un format lisible" },
            { right: "Droit d'opposition", desc: "S'opposer à un traitement fondé sur l'intérêt légitime" },
            { right: "Droit de limitation", desc: "Restreindre temporairement un traitement" },
            { right: "Retrait du consentement", desc: "Retirer à tout moment un consentement donné (ex. contact de fidélité)" },
            { right: "Directives post-mortem", desc: "Définir le sort de vos données après votre décès" },
          ].map((item) => (
            <div key={item.right} className="flex flex-col gap-1 p-3 bg-[#1e1e1e] rounded-xl border border-[#333]">
              <p className="text-white font-medium text-xs">{item.right}</p>
              <p className="text-[#8c8c8c] text-xs">{item.desc}</p>
            </div>
          ))}
        </div>
        <p>
          Pour les exercer, écrivez à <MailLink />. Nous répondons sous un mois. Si vous êtes client d&apos;un
          commerce, vous pouvez aussi vous adresser directement à celui-ci.
        </p>
        <p>
          En cas de réponse insatisfaisante, vous pouvez introduire une réclamation auprès de la{" "}
          <a href="https://www.cnil.fr" target="_blank" rel="noopener noreferrer" className="text-gold hover:underline">CNIL</a>.
        </p>
      </LegalSection>

      <LegalSection title="7. Sécurité">
        <p>
          ScanAvis met en œuvre des mesures techniques et organisationnelles adaptées : chiffrement des échanges
          (HTTPS/TLS), mots de passe hachés, cloisonnement des données par compte (règles d&apos;accès au niveau de la
          base), accès d&apos;administration restreint et prestataires reconnus pour leur niveau de sécurité.
        </p>
      </LegalSection>

      <LegalSection title="8. Modifications">
        <p>
          Cette politique peut être mise à jour. En cas de modification substantielle, les commerçants en sont
          informés par email. La date de dernière mise à jour figure en haut de cette page.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
