import { Img } from '../components/Visual'
import { Rich } from '../components/Rich'
import { c } from '../lib/content'
import { FormEvent, useEffect, useState } from 'react'
import { getSettings, supabase } from '../lib/supabase'
import { dbError, getUtm, isEmail, isHttps, lines } from '../lib/util'
import { btn, Check, Field, inp, Msg, Note, useGuard } from '../components/ui'
import FoundingDirectory from './FoundingDirectory'
const blank = { artist_name: '', artist_type: 'solo', email: '', genre: '', bio: '', m1: '', m2: '', instagram_url: '', tiktok_url: '', facebook_url: '', other: '', privacy: false, marketing: false }
export default function Founding() {
  const [s, setS] = useState<Record<string, any>>({}), [f, setF] = useState(blank), [m, setM] = useState<Note>(null), [busy, setBusy] = useState(false), [done, setDone] = useState(false)
  const [foundingOpen, setFoundingOpen] = useState<boolean | null>(null)
  const g = useGuard('artist')
  useEffect(() => {
    getSettings().then(setS)
    supabase.rpc('founding_period_public').then(({ data }) => { if (typeof data === 'boolean') setFoundingOpen(data) })
  }, [])
  const up = (k: string, v: any) => setF({ ...f, [k]: v })
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setM(null)
    const r = g.check(); if (r === 'bot') return setDone(true); if (r === 'slow') return setM({ t: 'err', s: 'Please wait a few seconds and try again.' })
    const music = [f.m1, f.m2].map(x => x.trim()).filter(Boolean), other = f.other.trim() ? [f.other.trim()] : []
    const opt = [f.instagram_url, f.tiktok_url, f.facebook_url].map(x => x.trim())
    if (!f.artist_name.trim() || !f.genre.trim() || !f.bio.trim()) return setM({ t: 'err', s: 'Please fill in all required fields.' })
    if (!isEmail(f.email.trim())) return setM({ t: 'err', s: 'Enter a valid email address.' })
    if (!music.length) return setM({ t: 'err', s: 'Add at least one link to your music.' })
    if ([...music, ...other, ...opt.filter(Boolean)].some(u => !isHttps(u))) return setM({ t: 'err', s: 'All links must start with https://' })
    if (!f.privacy) return setM({ t: 'err', s: 'You must accept the privacy notice to apply.' })
    setBusy(true); const { referral, utm } = getUtm()
    const { error } = await supabase.from('artist_applications').insert({ artist_name: f.artist_name.trim(), artist_type: f.artist_type, email: f.email.trim().toLowerCase(), genre: f.genre.trim(), bio: f.bio.trim(),
      music_links: music, other_links: other, instagram_url: opt[0] || null, tiktok_url: opt[1] || null, facebook_url: opt[2] || null, privacy_consent: true, marketing_consent: f.marketing, referral_source: referral, utm })
    setBusy(false); if (error) return setM({ t: 'err', s: dbError(error) }); g.mark(); setDone(true)
  }
  const benefits = lines(s.founding_benefits)
  const closed = s.artist_applications_open === false
  return <div className="mx-auto max-w-5xl px-4 py-16"><h1 className="text-5xl font-extrabold">{c(s, 'founding_page_title')}</h1>
    <Rich className="mt-4 text-mist" text={c(s, 'founding_page_subtitle')}/>
    {s.img_founding && <Img s={s} slot="founding" icon="mic" className="mt-6 w-full max-w-3xl aspect-[16/6]"/>}
    <FoundingDirectory/>
    <div className="max-w-2xl" id="apply">
    {benefits.length > 0 && <><h2 className="mt-10 text-2xl font-bold">Founding Artist benefits</h2><ul className="mt-3 list-disc pl-5 text-mist space-y-1">{benefits.map(b => <li key={b}>{b}</li>)}</ul></>}
    <h2 className="mt-10 text-2xl font-bold">Artist applications</h2>
    {foundingOpen === true && <p className="mt-3 text-mist">Apply before the founding period closes to qualify for founding status upon approval.</p>}
    {foundingOpen === false && <p className="mt-3 text-mist">The founding period has closed. New applications are for regular artist approval.</p>}
    {done ? <p className="mt-4 text-foam" role="status">Thank you. Your application was received. We will email you after review.</p>
      : closed ? <p className="mt-4 text-mist">Applications are closed right now.</p>
        : <form onSubmit={submit} className="mt-4 relative" noValidate>{g.field}
          <Field label="Artist / band name *"><input className={inp} maxLength={120} value={f.artist_name} onChange={e => up('artist_name', e.target.value)}/></Field>
          <Field label="Type *"><select className={inp} value={f.artist_type} onChange={e => up('artist_type', e.target.value)}><option value="solo">Solo artist</option><option value="band">Band</option><option value="group">Group</option></select></Field>
          <Field label="Email *"><input className={inp} type="email" maxLength={254} value={f.email} onChange={e => up('email', e.target.value)}/></Field>
          <Field label="Genre *"><input className={inp} maxLength={80} value={f.genre} onChange={e => up('genre', e.target.value)}/></Field>
          <Field label="Short bio * (max 1000 characters)"><textarea className={inp} rows={5} maxLength={1000} value={f.bio} onChange={e => up('bio', e.target.value)}/></Field>
          <Field label="Link to your music * (https://)"><input className={inp} value={f.m1} onChange={e => up('m1', e.target.value)}/></Field>
          <Field label="Another music link"><input className={inp} value={f.m2} onChange={e => up('m2', e.target.value)}/></Field>
          <Field label="Instagram"><input className={inp} value={f.instagram_url} onChange={e => up('instagram_url', e.target.value)}/></Field>
          <Field label="TikTok"><input className={inp} value={f.tiktok_url} onChange={e => up('tiktok_url', e.target.value)}/></Field>
          <Field label="Facebook"><input className={inp} value={f.facebook_url} onChange={e => up('facebook_url', e.target.value)}/></Field>
          <Field label="Other link"><input className={inp} value={f.other} onChange={e => up('other', e.target.value)}/></Field>
          <Check label="I agree that Alon may store and review the information I submit for this application. *" checked={f.privacy} onChange={v => up('privacy', v)}/>
          <Check label="Optional: email me about Alon news." checked={f.marketing} onChange={v => up('marketing', v)}/>
          <button className={btn} disabled={busy}>{busy ? 'Submitting…' : 'Submit application'}</button><Msg m={m}/></form>}</div></div>
}
