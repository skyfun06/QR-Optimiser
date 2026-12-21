export const dynamic = 'force-dynamic'

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'

// Retour Supabase en flux PKCE, deux cas :
//  • lien email (confirmation d'inscription) : l'email est déjà vérifié ;
//  • connexion Google (signInWithOAuth) : un compte existant avec la même
//    adresse est relié automatiquement par Supabase (même user id).
// On ouvre la session avec le `code` reçu, puis on envoie vers `next` (chemin
// interne uniquement) ou /businesses (qui aiguille vers l'onboarding ou le
// commerce — un nouveau compte Google y crée son commerce comme à l'email).
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  const code = params.get('code')
  const provider = params.get('provider')
  const next = params.get('next')
  const safeNext = next && /^\/(?![/\\])/.test(next) ? next : '/businesses'

  if (code) {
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
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
          },
        },
      }
    )
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) return NextResponse.redirect(new URL(safeNext, request.url))
  }

  // Connexion Google annulée ou échouée : retour à la connexion avec un message
  // (et non /confirmed, qui parle d'un email vérifié).
  if (provider === 'google' || params.get('error')) {
    return NextResponse.redirect(new URL('/login?error=google', request.url))
  }

  // Lien email ouvert sur un autre appareil, code expiré… → /confirmed, qui
  // invite à se connecter.
  return NextResponse.redirect(new URL('/confirmed', request.url))
}
