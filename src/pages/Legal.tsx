import { c } from '../lib/content'
import { useEffect, useState } from 'react'
import { Rich } from '../components/Rich'
import { getSettings } from '../lib/supabase'
import { LEGAL, Policy, STORAGE_INVENTORY } from '../lib/legal'
import EffectiveDate from '../components/EffectiveDate'
import ContactForm from '../components/ContactForm'
import { Link } from 'react-router-dom'

export default function Legal({ policy }: { policy: Policy }) {
  const [settings, setSettings] = useState<Record<string, any> | null>(null)
  useEffect(() => { getSettings().then(setSettings) }, [])
  const body = settings?.[policy + '_body']
  return <div className="mx-auto max-w-3xl px-4 py-16">
    <h1 className="text-4xl font-bold mb-6">{settings ? c(settings, policy + '_page_title') : LEGAL[policy].title}</h1>
    <EffectiveDate value={settings?.[policy + '_effective_on']}/>
    {settings && <Rich className="text-mist mb-6" text={c(settings, policy + '_page_subtitle')}/>}
    {!settings ? <p className="text-mist">Loading…</p> : typeof body === 'string' && body.trim()
      ? <Rich className="text-mist" text={body}/>
      : policy !== 'cookie' && <p className="text-mist">This policy is awaiting publication.</p>}
    {policy === 'privacy' && <Link className="inline-block mt-6 text-foam underline" to="/contact?topic=privacy#inquiry">Send a privacy inquiry</Link>}
    {policy === 'copyright' && <ContactForm initialCategory="copyright" fixedCategory/>}
    {policy === 'cookie' && <section className="mt-8">
      <h2 className="text-2xl font-bold mb-4">Storage and optional uses</h2>
      <p className="mb-4 text-mist">Alon currently sets no first-party cookies. You can change your preferences through Cookie Settings in the footer.</p>
      <dl className="space-y-4">{STORAGE_INVENTORY.map(([category, name, detail]) => <div key={name} className="border-t border-mist/25 pt-3">
        <dt className="font-semibold">{name} <span className="text-sm font-normal text-mist">· {category}</span></dt><dd className="text-mist">{detail}</dd>
      </div>)}</dl>
    </section>}
  </div>
}
