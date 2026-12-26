/**
 * DIAGNOSTIC RLS (lecture seule, non invasif).
 * Reproduit EXACTEMENT la requête du navigateur (/businesses) en tant
 * qu'utilisateur AUTHENTIFIÉ, pour voir ce que la RLS live renvoie vraiment.
 *
 * node --import ./scripts/loy-test/preload.mjs scripts/loy-test/diag-rls-businesses.ts
 */
import { createClient } from '@supabase/supabase-js'
import { supabaseAdmin as admin } from '@/lib/supabase-admin'

const EMAIL = 'lborrelli248@gmail.com'
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

async function main() {
  console.log(`Projet Supabase (env local) : ${URL}`)

  // 1. Retrouver l'utilisateur + son id (service role, bypass RLS).
  const users: { id: string; email: string | null }[] = []
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 })
    if (error) { console.error('listUsers:', error.message); break }
    users.push(...data.users.map((u) => ({ id: u.id, email: u.email ?? null })))
    if (data.users.length < 1000) break
  }
  const me = users.find((u) => (u.email ?? '').toLowerCase() === EMAIL.toLowerCase())
  if (!me) { console.error(`Utilisateur ${EMAIL} introuvable.`); process.exit(1) }
  console.log(`user_id = ${me.id}`)

  // Vue service-role (vérité terrain, bypass RLS)
  const { data: adminBiz } = await admin.from('businesses').select('id,name,user_id').eq('user_id', me.id)
  console.log(`\n[service_role] commerces de ce user : ${adminBiz?.length ?? 0}`)
  adminBiz?.forEach((b) => console.log(`   • ${b.name} [${b.id}]`))

  // 2. Générer une session RÉELLE pour ce user SANS changer son mot de passe.
  const { data: link, error: linkErr } = await admin.auth.admin.generateLink({
    type: 'magiclink',
    email: EMAIL,
  })
  if (linkErr || !link?.properties) { console.error('generateLink:', linkErr?.message); process.exit(1) }
  const tokenHash = link.properties.hashed_token

  const anon = createClient(URL, ANON, { auth: { persistSession: false, autoRefreshToken: false } })
  const { data: verify, error: verifyErr } = await anon.auth.verifyOtp({ type: 'magiclink', token_hash: tokenHash })
  if (verifyErr || !verify?.session) { console.error('verifyOtp:', verifyErr?.message); process.exit(1) }
  console.log(`\n[anon+session] connecté en tant que ${verify.user?.email}  (uid JWT = ${verify.user?.id})`)

  // 3. Rejouer la requête EXACTE de app/(dashboard)/businesses/page.tsx
  const { data: rlsBiz, error: rlsErr } = await anon
    .from('businesses')
    .select('id,name,created_at')
    .eq('user_id', verify.user!.id)
    .order('created_at', { ascending: true })

  console.log('\n=== CE QUE VOIT LE NAVIGATEUR (RLS, authenticated) ===')
  if (rlsErr) {
    console.log(`❌ ERREUR : ${rlsErr.message}  (code=${rlsErr.code})`)
  } else {
    console.log(`→ ${rlsBiz?.length ?? 0} commerce(s) renvoyé(s) par la RLS`)
    rlsBiz?.forEach((b) => console.log(`   • ${b.name} [${b.id}]`))
    if ((rlsBiz?.length ?? 0) === 0) {
      console.log('\n⚠️  0 ligne SANS erreur → RLS en deny par défaut : la policy')
      console.log('    "businesses_select_own" (SELECT to authenticated) est ABSENTE')
      console.log('    ou cassée dans la base live. C\'est LA cause de la boucle /payment-setup.')
    }
  }
  process.exit(0)
}
main().catch((e) => { console.error(e); process.exit(1) })
