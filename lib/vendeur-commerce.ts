// Config partagée de l'abonnement ScanAvis.
// Source unique : pages publiques, abonnement, checkout Stripe (montant vérifié,
// cf. lib/stripe-offer.ts), admin, parrainage et commissions vendeur.

/** Formule unique : 40 €/mois, tout compris (avis Google, fidélité, plaque NFC). */
export const OFFRE = { label: 'ScanAvis', prixMensuel: 40 } as const

/**
 * Anciennes formules encore présentes en base (`businesses.formule`,
 * `ventes.formule`) : `qr` (35 €) et `qr_nfc` (40 €). On les lit toujours,
 * elles ne changent plus rien. Les nouvelles lignes reçoivent `qr_nfc`, qui
 * correspond à l'offre complète.
 */
export type Formule = 'qr' | 'qr_nfc'
export const FORMULE_OFFRE: Formule = 'qr_nfc'

export const FORMULES: Record<Formule, { label: string; prixMensuel: number }> = {
  qr: { label: 'Essentiel', prixMensuel: 35 },
  qr_nfc: { label: 'Premium', prixMensuel: 40 },
}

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

/** Gain cumulé (€) d'une formule une fois le palier atteint. */
export function commissionCumulee(formule: Formule, part: PartCommission): number {
  const palier = PALIERS_COMMISSION.find((p) => p.part === part)!
  return FORMULES[formule].prixMensuel * palier.multiple
}

/** Montant (€) du seul versement d'un palier : l'écart avec le palier précédent. */
export function montantCommission(formule: Formule, part: PartCommission): number {
  return commissionCumulee(formule, part) - (part > 1 ? commissionCumulee(formule, (part - 1) as PartCommission) : 0)
}

export function isFormule(value: unknown): value is Formule {
  return value === 'qr' || value === 'qr_nfc'
}
