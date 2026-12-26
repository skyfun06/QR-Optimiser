// Raisons cochées par le client sur la page /feedback.
// Elles sont enregistrées dans `feedback.message` en français, quelle que soit
// la langue affichée au client : « Attente, Prix — texte libre », « Attente »
// seul, ou le texte libre seul (cf. app/(public)/feedback/page.tsx).
import { CHIP_KEYS, translations } from '@/lib/i18n/translations'

export const REASON_LABELS: string[] = CHIP_KEYS.map((k) => translations.fr.feedback.categories[k])

const SEPARATOR_RE = / —(?: |$)/

/** Sépare les raisons du texte libre. Un début de message n'est compté comme
 *  raisons que si TOUS ses morceaux sont des raisons connues : « Prix trop
 *  élevé » écrit à la main reste du texte. */
export function parseFeedbackMessage(message: string | null | undefined): { reasons: string[]; text: string } {
  const raw = (message ?? '').trim()
  if (!raw) return { reasons: [], text: '' }
  // Le séparateur peut se retrouver seul en fin de message une fois rogné.
  const m = raw.match(SEPARATOR_RE)
  const head = m ? raw.slice(0, m.index) : raw
  const parts = head.split(', ').map((p) => p.trim())
  if (parts.length > 0 && parts.every((p) => REASON_LABELS.includes(p))) {
    return { reasons: parts, text: m ? raw.slice(m.index! + m[0].length).trim() : '' }
  }
  return { reasons: [], text: raw }
}

/** Nombre de citations de chaque raison, de la plus citée à la moins citée. */
export function countReasons(messages: (string | null | undefined)[]): { label: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const m of messages) {
    for (const r of parseFeedbackMessage(m).reasons) counts.set(r, (counts.get(r) ?? 0) + 1)
  }
  return [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || REASON_LABELS.indexOf(a.label) - REASON_LABELS.indexOf(b.label))
}
