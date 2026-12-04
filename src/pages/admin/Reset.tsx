import { FormEvent, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { authMessage, useAuth } from '../../lib/auth'
import { btn, Field, inp, Msg, Note } from '../../components/ui'
export default function Reset() {
  const { session, loading } = useAuth()
  const [pw, setPw] = useState(''), [pw2, setPw2] = useState(''), [m, setM] = useState<Note>(null), [done, setDone] = useState(false)
  const [waited, setWaited] = useState(false)
  useEffect(() => { const t = setTimeout(() => setWaited(true), 3000); return () => clearTimeout(t) }, [])
  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (pw.length < 10) return setM({ t: 'err', s: 'Use at least 10 characters.' })
    if (pw !== pw2) return setM({ t: 'err', s: 'Passwords do not match.' })
    const { error } = await supabase.auth.updateUser({ password: pw })
    if (error) return setM({ t: 'err', s: authMessage(error) })
    setDone(true); await supabase.auth.signOut()
  }
  return <div className="mx-auto max-w-sm px-4 py-16"><h1 className="text-3xl font-bold mb-6">Set a new password</h1>
    {done ? <p className="text-foam">Password updated. <Link className="underline" to="/admin/login">Sign in</Link></p>
      : session ? <form onSubmit={save}>
        <Field label="New password" hint="At least 10 characters."><input className={inp} type="password" autoComplete="new-password" value={pw} onChange={e => setPw(e.target.value)}/></Field>
        <Field label="Confirm password"><input className={inp} type="password" autoComplete="new-password" value={pw2} onChange={e => setPw2(e.target.value)}/></Field>
        <button className={btn}>Update password</button><Msg m={m}/></form>
        : (loading || !waited) ? <p className="text-mist">Verifying link…</p>
          : <p className="text-mist">This reset link is invalid or expired. <Link className="underline" to="/admin/login">Request a new one</Link></p>}</div>
}
