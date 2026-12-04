import { FormEvent, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { authMessage, useAuth } from '../../lib/auth'
import { btn, Field, inp, Msg, Note } from '../../components/ui'
export default function Login() {
  const { session, isAdmin, loading } = useAuth()
  const [email, setEmail] = useState(''), [pw, setPw] = useState(''), [busy, setBusy] = useState(false), [m, setM] = useState<Note>(null)
  if (!loading && session && isAdmin) return <Navigate to="/admin" replace/>
  const login = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setM(null)
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: pw })
    if (error) setM({ t: 'err', s: authMessage(error) }); setBusy(false)
  }
  const forgot = async () => {
    if (!email.trim()) return setM({ t: 'err', s: 'Enter your email first.' })
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${location.origin}/admin/reset` })
    // Unknown emails still succeed (no account enumeration); real failures (rate limit, network, bad redirect URL) are reported.
    setM(error ? { t: 'err', s: authMessage(error) } : { t: 'ok', s: 'If that email belongs to an account, a reset link has been sent.' })
  }
  return <div className="mx-auto max-w-sm px-4 py-16"><h1 className="text-3xl font-bold mb-6">Admin sign in</h1>
    <form onSubmit={login}>
      <Field label="Email"><input className={inp} type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)}/></Field>
      <Field label="Password"><input className={inp} type="password" autoComplete="current-password" required value={pw} onChange={e => setPw(e.target.value)}/></Field>
      <button className={btn} disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      <button type="button" onClick={forgot} className="ml-4 text-sm text-mist underline">Forgot password?</button>
    </form><Msg m={m}/><Link to="/" className="text-sm text-mist underline">← Back to site</Link></div>
}
