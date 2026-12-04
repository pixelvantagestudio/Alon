import CookieConsent from './CookieConsent'
import { LEGAL } from '../lib/legal'
import { c, linksFor } from '../lib/content'
import { Rich } from './Rich'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import { getSettings, getSocials, PARENT_NAME, PARENT_URL, Social, supabase } from '../lib/supabase'
import { A } from './Visual'
export const Wordmark = () => <span className="font-sora font-extrabold text-2xl tracking-tight">alon<span className="text-foam">.</span></span>
export function SocialList({ placement }: { placement: string }) {
  const [items, setItems] = useState<Social[]>([])
  useEffect(() => { getSocials(placement).then(setItems) }, [placement])
  if (!items.length) return null
  return <ul className="flex flex-wrap gap-x-6 gap-y-2">{items.map(s => <li key={s.id}>
    <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-mist hover:text-foam">{s.label}</a></li>)}</ul>
}
function ScrollToHash() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0)
      return
    }

    const t = window.setTimeout(() => {
      document.getElementById(hash.slice(1))?.scrollIntoView()
    }, 150)

    return () => window.clearTimeout(t)
  }, [pathname, hash])

  return null
}
export default function Layout() {
  const [s, setS] = useState<Record<string, any>>({}), [an, setAn] = useState<{ title: string; body: string | null; link_url: string | null } | null>(null), [open, setOpen] = useState(false)
  const [cookieOpen, setCookieOpen] = useState(false)
  const [cookieVersion, setCookieVersion] = useState<string | null | undefined>(undefined)
  const cookieButton = useRef<HTMLButtonElement>(null)
  const links = linksFor(s, 'nav_links')
  const footer = linksFor(s, 'footer_links')
  if (!footer.some(([, path]) => path === '/faq')) footer.push(['FAQ', '/faq'])
  const legalLinks = linksFor(s, 'footer_legal_links')
  for (const { title, url } of Object.values(LEGAL)) {
    if (!legalLinks.some(([, path]) => path === url)) legalLinks.push([title, url])
  }
  const loc = useLocation()
  useEffect(() => { getSettings().then(setS)
    supabase.from('announcements').select('title,body,link_url').eq('is_active', true).order('created_at', { ascending: false }).limit(1).then(({ data }) => setAn(data?.[0] ?? null)) }, [])
  useEffect(() => {
    let active = true
    let request = 0
    const readVersion = async () => {
      const current = ++request
      const { data } = await supabase.from('site_settings').select('value').eq('key', 'cookie_consent_version').eq('is_public', true).maybeSingle()
      if (active && current === request) setCookieVersion(typeof data?.value === 'string' ? data.value : null)
    }
    void readVersion()
    window.addEventListener('focus', readVersion)
    return () => { active = false; window.removeEventListener('focus', readVersion) }
  }, [])
  useEffect(() => setOpen(false), [loc.pathname, loc.hash])
  return <div className="min-h-screen flex flex-col">
    <ScrollToHash/>
    {an && <div className="bg-teal text-sand text-sm text-center px-4 py-2" role="status"><strong>{an.title}</strong>{an.body ? ` ${an.body}` : ''}{an.link_url && <> <A to={an.link_url} className="underline">Learn more</A></>}</div>}
    <header className="sticky top-0 z-30 border-b border-mist/20 bg-tide/85 backdrop-blur"><nav className="mx-auto max-w-6xl flex items-center justify-between gap-4 p-4" aria-label="Main">
      <Link to="/"><Wordmark/></Link>
      <div className="hidden lg:flex gap-6 text-sm">{links.map(([l, to]) => <A key={to + l} to={to} className="text-mist hover:text-sand">{l}</A>)}</div>
      <div className="flex items-center gap-3"><A to={c(s, 'nav_support_url')} className="bg-teal hover:bg-foam hover:text-tide px-4 py-2 text-sm font-semibold transition-colors">{c(s, 'nav_support_label')}</A>
        <button className="lg:hidden border border-mist/40 px-3 py-2 text-sm" aria-expanded={open} aria-controls="mnav" onClick={() => setOpen(!open)}>Menu</button></div>
    </nav>{open && <div id="mnav" className="lg:hidden border-t border-mist/20 px-4 py-3 flex flex-col gap-3 text-sm">{links.map(([l, to]) => <A key={to + l} to={to} className="text-mist hover:text-sand">{l}</A>)}</div>}</header>
    <main className="flex-1"><Outlet/></main>
    <footer className="border-t border-mist/20 mt-8"><div className="mx-auto max-w-6xl px-4 py-14 grid gap-10 md:grid-cols-4 text-sm text-mist">
      <div><Wordmark/><p className="mt-3 max-w-xs">Every Filipino artist deserves to be heard. Alon is in development.</p>
        <p className="mt-4">Alon by <a href={PARENT_URL} target="_blank" rel="noopener noreferrer" className="text-sand underline">{PARENT_NAME}</a></p>{s.footer_text && <Rich className="mt-2" text={s.footer_text}/>}</div>
      <div><p className="text-sand font-semibold mb-3">Explore</p><ul className="space-y-2">{footer.map(([label, path]) => <li key={path + label}><A to={path} className="hover:text-foam">{label}</A></li>)}</ul></div>
      <div><p className="text-sand font-semibold mb-3">Contact</p>
        <Link className="block hover:text-foam" to="/contact">Contact and Support</Link>
        {s.contact_email && <a className="block mt-2 hover:text-foam" href={`mailto:${s.contact_email}`}>{s.contact_email}</a>}
        <ul className="mt-4 space-y-2">{legalLinks.map(([label, path]) => <li key={path + label}><A to={path} className="hover:text-foam">{label}</A></li>)}
          <li><button ref={cookieButton} className="underline hover:text-foam" onClick={() => setCookieOpen(true)}>Cookie Settings</button></li>
        </ul></div>
      <div><p className="text-sand font-semibold mb-3">Follow</p><SocialList placement="footer"/></div>
    </div></footer>
    <CookieConsent version={cookieVersion} open={cookieOpen} close={() => {
      if (cookieOpen) cookieButton.current?.focus()
      setCookieOpen(false)
    }}/>
    </div>
}
