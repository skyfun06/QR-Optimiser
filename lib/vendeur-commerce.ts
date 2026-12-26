// Config partagée de l'abonnement ScanAvis.
// Source unique : pages publiques, abonnement, checkout Stripe (montant vérifié,
// cf. lib/stripe-offer.ts), admin, parrainage et commissions vendeur.

/** Formule unique : 40 €/mois, tout compris (avis Google, fidélité, plaque NFC). */
export const OFFRE = { label: 'ScanAvis', prixMensuel: 40 } as const

/**
 * Anciennes valeurs encore présentes en base (`businesses.formule`,
 * `ventes.formule`) : `qr` et `qr_nfc`. On les lit toujours, elles ne
 * changent plus rien. Les nouvelles lignes reçoivent `qr_nfc`, qui correspond
 * à l'offre complète.
 */
export type Formule = 'qr' | 'qr_nfc'
export const FORMULE_OFFRE: Formule = 'qr_nfc'

/**
 * Barème vendeur : gain CUMULÉ, en multiple de l'abonnement mensuel, quand le
 * commerce atteint `mois` mois payés. Une part de commission par palier.
 */
export const PALIERS_COMMISSION = [
  { part: 1, mois: 1, multiple: 0.5 },
  { part: 2, mois: 3, multiple: 1 },
  { part: 3, mois: 6, multiple: 2.5 },
] as const

export type PartCommission = (typeof PALIERS_COMMISSION)[number]['part']

/** Gain cumulé (€) d'une vente une fois le palier atteint (20, 40 puis 100 € à 40 €/mois). */
export function commissionCumulee(part: PartCommission): number {
  const palier = PALIERS_COMMISSION.find((p) => p.part === part)!
  return OFFRE.prixMensuel * palier.multiple
}

/** Montant (€) du seul versement d'un palier : l'écart avec le palier précédent. */
export function montantCommission(part: PartCommission): number {
  return commissionCumulee(part) - (part > 1 ? commissionCumulee((part - 1) as PartCommission) : 0)
}

export function isFormule(value: unknown): value is Formule {
  return value === 'qr' || value === 'qr_nfc'
}
