import { redirect } from 'next/navigation'

// Ancienne étape de la démo : tout le parcours vit maintenant sur /demo.
export default function Page() {
  redirect('/demo')
}
