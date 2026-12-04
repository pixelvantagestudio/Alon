export const CONSENT_KEY = 'alon_cookie_preferences'
const MAX_AGE = 180 * 24 * 60 * 60 * 1000
export const OPTIONAL = ['functional', 'analytics', 'marketing'] as const
export type Category = typeof OPTIONAL[number]
export type Choices = Record<Category, boolean>
export type Consent = Choices & { version: string; savedAt: number }
export const optionalChoices = (enabled = false): Choices => ({ functional: enabled, analytics: enabled, marketing: enabled })
let version: string | null = null
let current: Consent | null = null

export function parseConsent(raw: string | null, policyVersion: string, time = Date.now()): Consent | null {
  try {
    const value = JSON.parse(raw ?? 'null')
    return value?.version === policyVersion && Number.isFinite(value.savedAt) &&
      value.savedAt <= time && time - value.savedAt < MAX_AGE &&
      OPTIONAL.every(key => typeof value[key] === 'boolean') ? value : null
  } catch { return null }
}

export function resetConsent() {
  version = null
  current = null
}

export function setupConsent(policyVersion: string) {
  version = policyVersion
  try { current = parseConsent(localStorage.getItem(CONSENT_KEY), policyVersion) }
  catch { current = null }
  return current
}

export function storeConsent(choices: Choices, policyVersion: string) {
  version = policyVersion
  current = { ...choices, version: policyVersion, savedAt: Date.now() }
  try { localStorage.setItem(CONSENT_KEY, JSON.stringify(current)) }
  catch { /* The active choice still applies in this tab. */ }
  return current
}

export function allowed(category: Category) {
  return !!(current && current.version === version && Date.now() - current.savedAt < MAX_AGE && current[category])
}
