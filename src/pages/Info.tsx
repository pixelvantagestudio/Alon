import EffectiveDate from '../components/EffectiveDate'
import { c } from '../lib/content'
import { Img } from '../components/Visual'
import { ReactNode, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getSettings, PARENT_NAME, PARENT_URL } from '../lib/supabase'
import { lines } from '../lib/util'
import { Rich } from '../components/Rich'
import ContactForm from '../components/ContactForm'
import { SocialList } from '../components/Layout'
function useS() { const [s, setS] = useState<Record<string, any>>({}); useEffect(() => { getSettings().then(setS) }, []); return s }
const Page = ({ title, children }: { title: string; children: ReactNode }) => <div className="mx-auto max-w-3xl px-4 py-16"><h1 className="text-5xl font-extrabold mb-6">{title}</h1><div className="space-y-4 text-mist">{children}</div></div>
const Paras = ({ v }: { v?: string }) => v ? <Rich text={v}/> : <p>Details coming soon.</p>
const Parent = ({ s }: { s: Record<string, any> }) => <><p className="pt-6 border-t border-mist/20">Alon is created, owned, and developed by <a className="text-sand underline" href={PARENT_URL} target="_blank" rel="noopener noreferrer">{PARENT_NAME}</a>.</p>{s.parent_org_description && <Rich text={s.parent_org_description}/>}</>
export function About() { const s = useS(); return <Page title={c(s, 'about_title')}><Rich text={c(s, 'about_subtitle')}/>{s.img_about && <Img s={s} slot="about" icon="disc" className="aspect-video"/>}<Paras v={s.about_body}/><Parent s={s}/></Page> }
export function Artists() {
  const s = useS(), b = lines(s.artist_benefits)
  return <Page title={c(s, 'artists_page_title')}><Rich text={c(s, 'artists_page_subtitle')}/>{b.length ? <ul className="list-disc pl-5 space-y-1">{b.map(x => <li key={x}>{x}</li>)}</ul> : <p>Benefits will be published soon.</p>}
    <Link to="/founding-artists#apply" className="inline-block bg-teal text-sand px-5 py-3 font-semibold hover:bg-foam hover:text-tide">Apply as an Artist</Link></Page>
}
export function Contact() {
  const s = useS(), [params] = useSearchParams()
  const topic = params.get('topic') === 'privacy' ? 'privacy' : 'general'
  return <Page title={c(s, 'contact_page_title')}><EffectiveDate value={s.contact_effective_on}/><Rich text={c(s, 'contact_page_subtitle')}/>{s.contact_email && <p>Email: <a className="text-sand underline" href={`mailto:${s.contact_email}`}>{s.contact_email}</a></p>}
    {s.contact_info && <Rich text={s.contact_info}/>}<ContactForm key={topic} initialCategory={topic}/><div className="pt-6"><SocialList placement="contact"/></div></Page>
}
