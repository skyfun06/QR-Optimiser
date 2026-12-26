import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'
import { supabaseAdmin } from '@/lib/supabase-admin'

export const dynamic = 'force-dynamic'

// Ce que la page /subscription doit afficher pour le patron connecté. L'offre
// est unique (40 €/mois, cf. OFFRE) ; seul le contexte change :
//  - pending : un commerce inscrit par un vendeur attend le paiement → on
//    renvoie son nom (la table `ventes` n'est pas lisible par le patron).
//  - active  : le patron a déjà un abonnement actif (sans commerce en attente).
//  - generic : parcours commerçant standard (ex. fin d'essai).

type PlanResponse =
  | { kind: 'pending'; businessName: string | null }
  | { kind: 'generic' }
  | { kind: 'active' }

export async function GET() {
  const cookieStore = await cookies()
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll() {
          // Lecture seule.
        },
      },
    }
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Non connecté' }, { status: 401 })
  }

  const { data: bizList } = await supabaseAdmin
    .from('businesses')
    .select('id,name,subscription_status')
    .eq('user_id', user.id)
  const businesses = (bizList ?? []) as { id: string; name: string | null; subscription_status: string | null }[]

  const pending = businesses.find((b) => b.subscription_status === 'pending_payment')
  if (pending) {
    return NextResponse.json({ kind: 'pending', businessName: pending.name } satisfies PlanResponse)
  }

  if (businesses.some((b) => b.subscription_status === 'active')) {
    return NextResponse.json({ kind: 'active' } satisfies PlanResponse)
  }

  return NextResponse.json({ kind: 'generic' } satisfies PlanResponse)
}
