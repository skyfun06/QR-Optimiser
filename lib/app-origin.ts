import type { NextRequest } from 'next/server'

/**
 * Adresse du site sur laquelle se trouve RÉELLEMENT l'utilisateur.
 *
 * Le site répond sur plusieurs domaines (www.qrscanavis.fr, qr-optimiser.vercel.app)
 * et la session (cookies) est propre à chacun. Au retour de Stripe il faut donc
 * revenir sur le domaine de départ, sinon l'utilisateur arrive « Non connecté ».
 * NEXT_PUBLIC_APP_URL ne sert que de repli.
 */
export function getRequestOrigin(request: NextRequest): string {
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host')
  if (host) {
    const proto =
      request.headers.get('x-forwarded-proto') ?? request.nextUrl.protocol.replace(':', '')
    return `${proto}://${host}`
  }
  return (process.env.NEXT_PUBLIC_APP_URL ?? '').replace(/\/$/, '')
}
