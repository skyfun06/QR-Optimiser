import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { supabaseAdmin } from '@/lib/supabase-admin'
import { FORMULE_OFFRE } from '@/lib/vendeur-commerce'
import { checkOfferPrice } from '@/lib/stripe-offer'
import { findLiveStripeCustomerForUser } from '@/lib/referral'
import { getRequestOrigin } from '@/lib/app-origin'

export const dynamic = 'force-dynamic'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)

export async function POST(request: NextRequest) {
  try {
    const cookieStore = await cookies()

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll()
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          },
        },
      }
    )

    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Non connecté' }, { status: 401 })
    }

    // Commerces du user (un user peut en avoir plusieurs). On priorise un
    // commerce "en attente de paiement" (inscrit par un vendeur) ; sinon on
    // suit le parcours commerçant standard.
    const { data: bizList } = await supabaseAdmin
      .from('businesses')
      .select('id,subscription_status')
      .eq('user_id', user.id)
    const businesses = (bizList ?? []) as { id: string; subscription_status: string | null }[]

    const pending = businesses.find((b) => b.subscription_status === 'pending_payment')

    // Pas de commerce à finaliser + un abonnement déjà actif → on évite un 2e abonnement.
    if (!pending && businesses.some((b) => b.subscription_status === 'active')) {
      return NextResponse.json(
        { error: 'Vous avez déjà un abonnement actif.' },
        { status: 409 }
      )
    }

    const appUrl = getRequestOrigin(request)

    // Formule unique : prix vérifié chez Stripe (40 €/mois, en euros) avant
    // toute création de paiement. Jamais de repli sur un autre prix.
    const offer = await checkOfferPrice(stripe)
    if (!offer.ok) {
      console.error('[checkout] prix Stripe refusé :', offer.reason)
      return NextResponse.json(
        { error: 'Le paiement est momentanément indisponible. Réessayez plus tard ou contactez-nous.' },
        { status: 503 }
      )
    }
    const price = offer.priceId

    // `formule` est encore enregistrée en base par le webhook : on y met la
    // valeur de l'offre complète.
    const metadata: Record<string, string> = { user_id: user.id, formule: FORMULE_OFFRE }
    let successUrl = `${appUrl}/onboarding?session_id={CHECKOUT_SESSION_ID}`

    if (pending) {
      metadata.business_id = pending.id
      // Le webhook activera CE commerce précis + déclenchera la commission.
      successUrl = `${appUrl}/subscription?success=true`
    }

    // Client Stripe déjà connu (ex. parrain crédité pendant son essai) : on le
    // réutilise pour que son crédit de parrainage s'applique à cet abonnement.
    // Un client supprimé côté Stripe est ignoré (on repart sur l'email).
    const existingCustomer = await findLiveStripeCustomerForUser(stripe, user.id)

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [{ price, quantity: 1 }],
      ...(existingCustomer ? { customer: existingCustomer } : { customer_email: user.email }),
      success_url: successUrl,
      cancel_url: `${appUrl}/subscription?cancelled=true`,
      metadata,
      // Recopiées sur l'abonnement : le webhook invoice.paid retrouve ainsi le
      // commerce du payeur même avant checkout.session.completed.
      subscription_data: { metadata },
    })

    return NextResponse.json({ url: session.url })
  } catch (error) {
    console.error('Stripe error:', error)
    return NextResponse.json({ error: 'Erreur Stripe' }, { status: 500 })
  }
}
