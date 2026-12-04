import { FormEvent, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { btn, Field, inp, Msg, Note } from '../../components/ui'
export default function Account() {
  const { session } = useAuth(), [pw, setPw] = useState(''), [pw2, setPw2] = useState(''), [m, setM] = useState<Note>(null)
  const save = async (e: FormEvent) => { e.preventDefault()
    if (pw.length < 10) return setM({ t: 'err', s: 'Use at least 10 characters.' }); if (pw !== pw2) return setM({ t: 'err', s: 'Passwords do not match.' })
    const { error } = await supabase.auth.updateUser({ password: pw }); if (error) return setM({ t: 'err', s: error.message })
    setPw(''); setPw2(''); setM({ t: 'ok', s: 'Password updated.' }) }
  return <div className="max-w-sm"><h1 className="text-3xl font-bold mb-2">Account Settings</h1><p className="text-sm text-mist mb-6">Signed in as {session?.user.email}</p>
    <form onSubmit={save}><Field label="New password"><input className={inp} type="password" autoComplete="new-password" value={pw} onChange={e => setPw(e.target.value)}/></Field>
      <Field label="Confirm new password"><input className={inp} type="password" autoComplete="new-password" value={pw2} onChange={e => setPw2(e.target.value)}/></Field>
      <button className={btn}>Change password</button></form><Msg m={m}/>
    <button className={btn + ' mt-8'} onClick={() => supabase.auth.signOut({ scope: 'global' })}>Sign out of all devices</button>
    <p className="text-xs text-mist mt-6">New administrators are added only in the database (see README). There is no public admin sign-up.</p></div>
}
