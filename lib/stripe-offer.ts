// Prix Stripe de la formule unique (serveur uniquement).
// Une seule variable, STRIPE_PRICE_ID. Pas de repli sur un autre prix : si elle
// manque ou si le prix Stripe ne correspond pas exactement à l'offre affichée
// (40 € par mois, en euros), on refuse de créer le paiement.
import type Stripe from 'stripe'
import { OFFRE } from '@/lib/vendeur-commerce'

export const STRIPE_PRICE_ENV = 'STRIPE_PRICE_ID'

export type OfferPriceCheck = { ok: true; priceId: string } | { ok: false; reason: string }

export async function checkOfferPrice(stripe: Stripe): Promise<OfferPriceCheck> {
  const priceId = process.env[STRIPE_PRICE_ENV]
  if (!priceId) return { ok: false, reason: `${STRIPE_PRICE_ENV} absente` }

  let price: Stripe.Price
  try {
    price = await stripe.prices.retrieve(priceId)
  } catch (e) {
    return { ok: false, reason: `prix ${priceId} introuvable : ${e instanceof Error ? e.message : String(e)}` }
  }

  const expectedCents = Math.round(OFFRE.prixMensuel * 100)
  const problems = [
    !price.active && 'prix archivé',
    price.currency !== 'eur' && `devise ${price.currency}`,
    price.unit_amount !== expectedCents && `montant ${price.unit_amount ?? '?'} centimes au lieu de ${expectedCents}`,
    price.recurring?.interval !== 'month' && `périodicité ${price.recurring?.interval ?? 'aucune'}`,
    (price.recurring?.interval_count ?? 1) !== 1 && `tous les ${price.recurring?.interval_count} mois`,
  ].filter(Boolean)

  if (problems.length > 0) return { ok: false, reason: `prix ${priceId} : ${problems.join(', ')}` }
  return { ok: true, priceId }
}
