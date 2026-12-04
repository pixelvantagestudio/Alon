export const LEGAL = {
  privacy: { title: 'Privacy Policy', url: '/privacy' },
  terms: { title: 'Terms of Use', url: '/terms' },
  cookie: { title: 'Cookie Policy', url: '/cookies' },
  copyright: { title: 'Copyright and Takedown Policy', url: '/copyright' },
} as const
export type Policy = keyof typeof LEGAL

export function manilaToday() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Manila' }).format(new Date())
}

export function effectiveDate(value: unknown) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return ''
  const date = new Date(value + 'T00:00:00Z')
  return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat('en-PH', {
    dateStyle: 'long', timeZone: 'UTC',
  }).format(date) : ''
}

export const STORAGE_INVENTORY = [
  ['Necessary', 'alon_cookie_preferences', 'Local storage records your categories, choice date and policy version. Alon honors a choice for 180 days or until the policy version changes.'],
  ['Necessary', 'sb-<project-ref>-auth-token', 'Supabase browser storage keeps signed-in admin sessions and may hold temporary authentication state. Sign out to end the local session.'],
  ['Necessary', 'g_<form>', 'Local storage records the last successful submission time for a form. Alon checks it for a 30-second cooldown. The timestamp remains until replaced or cleared.'],
  ['Analytics', 'Referral and campaign parameters', 'With analytics permission, artist and waitlist forms can send referral details from the current URL with your submission. No analytics cookie or analytics script is used.'],
  ['Functional', 'None active', 'Alon currently uses no optional functional storage.'],
  ['Marketing', 'None active', 'Alon currently loads no ad or marketing tracking scripts.'],
] as const
