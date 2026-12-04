import { createContext, ReactNode, useContext, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
type Ctx = { session: Session | null; isAdmin: boolean; loading: boolean }
const C = createContext<Ctx>({ session: null, isAdmin: false, loading: true })
export const useAuth = () => useContext(C)
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null), [isAdmin, setAdmin] = useState(false), [loading, setLoading] = useState(true)
  useEffect(() => {
    const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex,nofollow'; document.head.appendChild(m)
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); if (!data.session) setLoading(false) })
    const { data } = supabase.auth.onAuthStateChange((_e, s) => { setSession(s); if (!s) { setAdmin(false); setLoading(false) } })
    return () => { data.subscription.unsubscribe(); m.remove() }
  }, [])
  const uid = session?.user.id
  useEffect(() => {
    if (!uid) return
    let live = true; setLoading(true)
    // Authorization is decided by the database (is_admin()); the UI only mirrors it.
    supabase.rpc('is_admin').then(({ data }) => { if (live) { setAdmin(data === true); setLoading(false) } })
    return () => { live = false }
  }, [uid])
  return <C.Provider value={{ session, isAdmin, loading }}>{children}</C.Provider>
}

/** Maps Supabase auth errors to accurate messages (not everything is "wrong password"). */
export function authMessage(e: { message?: string; status?: number; code?: string; name?: string }): string {
  const c = e.code ?? ''
  if (c === 'invalid_credentials' || (e.status === 400 && /invalid login/i.test(e.message ?? ''))) return 'Incorrect email or password.'
  if (c === 'email_not_confirmed') return 'This email has not been confirmed. Confirm the user in Supabase → Authentication → Users.'
  if (e.status === 429 || c.includes('rate_limit')) return 'Too many attempts. Wait a few minutes and try again.'
  if (e.status === 0 || e.name === 'AuthRetryableFetchError' || /fetch|network/i.test(e.message ?? '')) return 'Cannot reach the server. Check your connection and that the site\'s Supabase settings are correct.'
  if (e.status && e.status >= 500) return 'The authentication service had a problem. Try again shortly.'
  return e.message || 'Sign-in failed. Please try again.'
}
