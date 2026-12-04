import { validHref } from '../lib/content'
import { Link } from 'react-router-dom'
import { FormEvent, useState } from 'react'
import { supabase } from '../lib/supabase'
import { isEmail } from '../lib/util'
import { btn, Check, Field, inp, Msg, Note, useGuard } from './ui'
const CATS: [string, string][] = [['general', 'General'], ['listeners', 'Listeners'], ['artists', 'Artists'], ['fundraising', 'Fundraising'], ['privacy', 'Privacy inquiry'], ['copyright', 'Copyright complaint'], ['other', 'Other']]
export default function ContactForm({ initialCategory = 'general', fixedCategory = false }: { initialCategory?: string; fixedCategory?: boolean }) {
  const [f, setF] = useState({ name: '', email: '', subject: '', category: initialCategory, message: '' }), [m, setM] = useState<Note>(null), [busy, setBusy] = useState(false), [done, setDone] = useState(false), g = useGuard('inquiry')
  const [work, setWork] = useState(''), [location, setLocation] = useState(''), [authority, setAuthority] = useState(''), [goodFaith, setGoodFaith] = useState(false)
  const copyright = f.category === 'copyright'
  const up = (k: string, v: string) => setF({ ...f, [k]: v })
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setM(null)
    const r = g.check(); if (r === 'bot') return setDone(true); if (r === 'slow') return setM({ t: 'err', s: 'Please wait a few seconds and try again.' })
    if (!f.name.trim() || !f.subject.trim()) return setM({ t: 'err', s: 'Please fill in your name and a subject.' })
    if (!isEmail(f.email.trim())) return setM({ t: 'err', s: 'Enter a valid email address.' })
    if (f.message.trim().length < 10) return setM({ t: 'err', s: 'Please write a message of at least 10 characters.' })
    const target = location.trim()
    if (copyright && (!work.trim() || !authority.trim() || !validHref(target) || target === '/' || !goodFaith)) {
      return setM({ t: 'err', s: 'Identify the work, provide the specific Alon page or HTTPS address, describe your authority, and confirm good faith.' })
    }
    setBusy(true)
    const { error } = await supabase.from('inquiries').insert({ name: f.name.trim(), email: f.email.trim().toLowerCase(), subject: f.subject.trim(), category: f.category, message: f.message.trim(),
      copyright_notice: copyright ? { work: work.trim(), location: target, authority: authority.trim(), good_faith: goodFaith } : null })
    setBusy(false)
    if (error) return setM({ t: 'err', s: error.code === 'P0001' ? 'Too many messages from this address. Please try again later.' : error.code === '42501' ? 'Messages are not being accepted right now.' : 'Could not send your message. Please try again.' })
    g.mark(); setDone(true)
  }
  if (done) return <p className="mt-8 text-foam" role="status">Thank you. Your message was sent and will be read privately by the Alon team.</p>
  return <form id={fixedCategory ? "report" : "inquiry"} onSubmit={submit} className="mt-8 relative" noValidate><h2 className="text-2xl font-bold mb-4 text-sand">{fixedCategory ? 'Submit a copyright complaint' : 'Send us a message'}</h2>{g.field}
    <Field label="Name *"><input className={inp} maxLength={120} value={f.name} onChange={e => up('name', e.target.value)}/></Field>
    <Field label="Email *"><input className={inp} type="email" maxLength={254} value={f.email} onChange={e => up('email', e.target.value)}/></Field>
    {!fixedCategory && <Field label="Category"><select className={inp} value={f.category} onChange={e => up('category', e.target.value)}>{CATS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>}
    <Field label="Subject *"><input className={inp} maxLength={150} value={f.subject} onChange={e => up('subject', e.target.value)}/></Field>
    {copyright && <>
      <Field label="Original work *" hint="Include the title and, if available, a link to the original."><textarea className={inp} maxLength={1000} value={work} onChange={e => setWork(e.target.value)}/></Field>
      <Field label="Where it appears on Alon *" hint="An Alon path or the full HTTPS address."><input className={inp} maxLength={500} value={location} onChange={e => setLocation(e.target.value)}/></Field>
      <Field label="Your authority to report *"><textarea className={inp} maxLength={500} value={authority} onChange={e => setAuthority(e.target.value)}/></Field>
      <Check label="I believe in good faith that the reported use is unauthorized and that the information I provided is accurate. *" checked={goodFaith} onChange={setGoodFaith}/>
    </>}
    <Field label="Message *" hint="Plain text. Your message is private."><textarea className={inp} rows={6} maxLength={4000} value={f.message} onChange={e => up('message', e.target.value)}/></Field>
    <p className="mb-3 text-sm text-mist">Alon uses the information you submit to review and reply to your message. Please avoid sending passwords, government IDs or payment card details. <Link to="/privacy" className="underline">Privacy Policy</Link></p>
    <button className={btn} disabled={busy}>{busy ? 'Sending…' : 'Send message'}</button><Msg m={m}/></form>
}
