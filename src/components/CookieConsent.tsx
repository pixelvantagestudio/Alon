import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { CONSENT_KEY, Choices, Consent, OPTIONAL, optionalChoices, resetConsent, setupConsent, storeConsent } from '../lib/consent'
import { btn2, Check } from './ui'

const CATEGORIES = {
  functional: ['Functional', 'Optional convenience features. None are currently active.'],
  analytics: ['Analytics', 'Allow Alon to include referral and campaign parameters when you submit an artist or waitlist form.'],
  marketing: ['Marketing', 'Optional advertising and marketing tracking. None is currently active.'],
}

export default function CookieConsent({ version, open, close }: { version: string | null | undefined; open: boolean; close: () => void }) {
  const [consent, setConsent] = useState<Consent | null>(null)
  const [choices, setChoices] = useState<Choices>(optionalChoices)
  const [customize, setCustomize] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (!version) { resetConsent(); return }
    const sync = () => {
      const next = setupConsent(version)
      setConsent(next)
      setChoices(next ?? optionalChoices())
    }
    sync()
    const storage = (event: StorageEvent) => { if (event.key === CONSENT_KEY || event.key === null) sync() }
    window.addEventListener('storage', storage)
    return () => { window.removeEventListener('storage', storage); resetConsent() }
  }, [version])
  useEffect(() => { if (customize || open) heading.current?.focus() }, [customize, open])

  if (!open && version && consent?.version === version) return null
  if (version === undefined && !open) return null
  const showingChoices = open || customize
  const save = (next: Choices) => {
    if (!version) return
    setConsent(storeConsent(next, version))
    setChoices(next)
    setCustomize(false)
    close()
  }
  return <aside onKeyDown={event => { if (event.key === 'Escape' && open) { setChoices(consent ?? optionalChoices()); close() } }} aria-labelledby="cookie-heading" className="fixed bottom-0 inset-x-0 z-40 border-t border-mist/40 bg-tide shadow-2xl max-h-[85dvh] overflow-auto">
    <div className="mx-auto max-w-5xl px-4 py-4">
      <h2 id="cookie-heading" ref={heading} tabIndex={-1} className="text-lg font-semibold">Cookie settings</h2>
      <p className="mt-1 text-sm text-mist">Alon uses browser storage for core functions. You decide whether to allow optional uses. <Link className="text-sand underline" to="/cookies">Cookie Policy</Link></p>
      {showingChoices && <fieldset className="mt-3 grid sm:grid-cols-2 gap-2 text-sm">
        <legend className="sr-only">Cookie categories</legend>
        <div><span className="font-semibold">Necessary · always on</span><p className="text-mist">Keeps your choices, supports admin sign-in and limits repeated form submissions.</p></div>
        {OPTIONAL.map(key => <div key={key}><Check label={CATEGORIES[key][0]} checked={choices[key]} onChange={checked => setChoices({ ...choices, [key]: checked })}/>
          <p className="text-mist">{CATEGORIES[key][1]}</p></div>)}
      </fieldset>}
      {!version && <p className="mt-2 text-sm text-mist">{version === undefined ? 'Loading preferences…' : 'Preferences are unavailable right now. Optional uses remain off.'}</p>}
      <div className="mt-3 grid gap-2 sm:flex sm:flex-wrap">
        <button className={btn2} disabled={!version} onClick={() => save(optionalChoices(true))}>Accept all</button>
        <button className={btn2} disabled={!version} onClick={() => save(optionalChoices())}>Reject all optional cookies</button>
        {showingChoices ? <button className={btn2} disabled={!version} onClick={() => save(choices)}>Save preferences</button>
          : <button className={btn2} onClick={() => setCustomize(true)}>Customize preferences</button>}
        {open && <button className={btn2} onClick={() => { setChoices(consent ?? optionalChoices()); setCustomize(false); close() }}>Close settings</button>}
      </div>
    </div>
  </aside>
}
