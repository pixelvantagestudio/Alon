import { c } from '../lib/content'
import { Rich } from '../components/Rich'
import { FormEvent, useEffect, useState } from 'react'
import { getSettings, supabase } from '../lib/supabase'
import { dbError, getUtm, isEmail } from '../lib/util'
import { btn, Check, Field, inp, Msg, Note, useGuard } from '../components/ui'
export default function Listeners() {
  const [s, setS] = useState<Record<string, any>>({}), [name, setName] = useState(''), [email, setEmail] = useState(''), [consent, setConsent] = useState(false)
  const [m, setM] = useState<Note>(null), [busy, setBusy] = useState(false), [done, setDone] = useState(false), g = useGuard('listener')
  useEffect(() => { getSettings().then(setS) }, [])
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setM(null)
    const r = g.check(); if (r === 'bot') return setDone(true); if (r === 'slow') return setM({ t: 'err', s: 'Please wait a few seconds and try again.' })
    if (!isEmail(email.trim())) return setM({ t: 'err', s: 'Enter a valid email address.' }); if (!consent) return setM({ t: 'err', s: 'Please agree to be contacted.' })
    setBusy(true); const { error } = await supabase.from('listener_waitlist').insert({ name: name.trim() || null, email: email.trim().toLowerCase(), consent: true, referral_source: getUtm().referral })
    setBusy(false); if (error) return setM({ t: 'err', s: dbError(error) }); g.mark(); setDone(true)
  }
  return <div className="mx-auto max-w-xl px-4 py-16"><h1 className="text-5xl font-extrabold">{c(s, 'listeners_page_title')}</h1>
    <Rich className="mt-4 text-mist" text={c(s, 'listeners_page_subtitle')}/>
    {s.supporter_info && <Rich className="mt-4 text-mist" text={s.supporter_info}/>}
    {done ? <p className="mt-8 text-foam" role="status">You're on the list. Thank you.</p> : s.waitlist_open === false ? <p className="mt-8 text-mist">The waitlist is closed right now.</p>
      : <form onSubmit={submit} className="mt-8 relative" noValidate>{g.field}
        <Field label="Name (optional)"><input className={inp} maxLength={120} value={name} onChange={e => setName(e.target.value)}/></Field>
        <Field label="Email *"><input className={inp} type="email" maxLength={254} value={email} onChange={e => setEmail(e.target.value)}/></Field>
        <Check label="I agree to receive emails about Alon's launch. You can unsubscribe at any time. *" checked={consent} onChange={setConsent}/>
        <button className={btn} disabled={busy}>{busy ? 'Joining…' : 'Join the waitlist'}</button><Msg m={m}/></form>}</div>
}
