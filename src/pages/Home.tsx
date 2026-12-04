import { percentOf } from '../lib/fundraising'
import { Fragment, ReactNode, useEffect, useState } from 'react'
import { getSettings, PARENT_NAME, PARENT_URL, supabase } from '../lib/supabase'
import { c, homeOrder, pairs, visible } from '../lib/content'
import { A, Eq, Img, Reveal, Waves } from '../components/Visual'
import { SocialList } from '../components/Layout'
import { Rich } from '../components/Rich'
import { APP_VERSION } from '../lib/version'
import FoundingCounter from '../components/FoundingCounter'
import { AllUpdatesLink, ChangelogEntries, RoadmapLanes, Tag, useChangelog, useRoadmap } from '../components/DevUpdates'
type PT = { id: string; name: string; url: string | null; description: string | null; logo_url: string | null }
const Title = ({ children, kicker, sm }: { children: ReactNode; kicker?: string; sm?: boolean }) => <><p className="text-foam text-xs uppercase tracking-[0.25em] mb-4">{kicker}</p><h2 className={`font-sora font-extrabold leading-[1.05] ${sm ? 'text-3xl md:text-5xl' : 'text-4xl md:text-6xl'}`}>{children}</h2></>
const sec = 'relative mx-auto max-w-6xl px-4 py-24 md:py-32'
function Points({ v }: { v: string }) {
  return <ul className="mt-8 space-y-5">{pairs(v).map(([t, x]) => { const planned = /^planned:/i.test(x ?? ''); return <li key={t} className="flex gap-4">
    <span className="mt-2 h-px w-6 shrink-0 bg-foam"/><div><p className="font-sora font-semibold">{t} {planned && <Tag>Planned</Tag>}</p><p className="text-mist mt-1">{planned ? x.replace(/^planned:\s*/i, '') : x}</p></div></li> })}</ul>
}
const money = (n: number, cur: string) => cur === 'PHP' ? `₱${n.toLocaleString()}` : `${n.toLocaleString()} ${cur}`
export default function Home() {
  const [s, setS] = useState<Record<string, any>>({}), [pt, setPt] = useState<PT[]>([]), [p, setP] = useState<any>(null), rm = useRoadmap(), { cl } = useChangelog(3)
  useEffect(() => {
    getSettings().then(setS)
    supabase.from('partners').select('id,name,url,description,logo_url').order('sort_order').then(({ data }) => setPt((data as PT[]) ?? []))
    supabase.rpc('support_progress').then(({ data }) => setP(data))
  }, [])
  const v = (k: string) => visible(s, k)
  const showWhy = v('show_why'), showMission = v('show_mission'), showA = v('show_artists'), showL = v('show_listeners'), showPh = v('show_philosophy'),
    showSup = v('show_support') && s.support_enabled !== false, showBeh = v('show_behind'), showCom = v('show_community')
  const words = c(s, 'hero_headline').split(' ')
  const sections: Record<string, ReactNode> = {
    hero: <>
      {v('show_hero') && <section className="relative overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_75%_20%,rgba(22,135,125,.45),transparent_55%),radial-gradient(ellipse_at_10%_90%,rgba(106,219,195,.12),transparent_50%)]"/><div className="absolute inset-0 grain"/>
            <div className="relative mx-auto max-w-6xl px-4 pt-16 pb-36 md:pt-28 grid md:grid-cols-12 gap-10 items-center">
              <div className="md:col-span-7">
                <div className="flex items-center gap-3 text-foam text-xs uppercase tracking-[0.25em]"><Eq/>{c(s, 'hero_eyebrow')}</div>
                <h1 className="mt-6 font-sora font-extrabold text-[2.6rem] sm:text-6xl lg:text-7xl leading-[1.02]">{words.slice(0, -2).join(' ')} <span className="font-serif italic font-semibold text-foam">{words.slice(-2).join(' ')}</span></h1>
                <Rich className="mt-6 text-lg md:text-xl text-sand/80 max-w-xl" text={c(s, 'hero_text')}/>
                <p className="mt-5 inline-block border-l-2 border-foam pl-3 text-sm text-mist">{c(s, 'hero_status')}</p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <A to={c(s, 'hero_cta1_url')} className="bg-teal px-6 py-3 font-semibold hover:bg-foam hover:text-tide transition-colors">{c(s, 'hero_cta1_label')}</A>
                  <A to={c(s, 'hero_cta2_url')} className="border border-foam px-6 py-3 font-semibold hover:bg-foam hover:text-tide transition-colors">{c(s, 'hero_cta2_label')}</A></div>
              </div>
              <div className="md:col-span-5 relative"><Img s={s} slot="hero" icon="mic" className="aspect-[4/5] rounded-t-[999px] ring-1 ring-foam/20"/>
                <div className="absolute -left-4 bottom-10 hidden md:block bg-tide/90 border border-mist/30 px-4 py-3 text-xs text-mist">Independent · Filipino · Yours</div></div></div>
            <Waves className="absolute bottom-0 left-0 right-0"/>
          </section>
      }
    </>,
    why: <>
      {(showWhy || showMission) && <section id="why">
            {showWhy && <div className={sec + (showMission ? ' !pb-12 md:!pb-16' : '')}><div className="grid md:grid-cols-12 gap-12">
              <Reveal className="md:col-span-5 md:sticky md:top-24 self-start"><Title kicker="Why Alon exists">{c(s, 'why_title')}</Title>
                <Rich className="mt-6 text-mist text-lg" text={c(s, 'why_body')}/>
                <Img s={s} slot="why" icon="radio" className="mt-8 aspect-[16/10] hidden md:block"/></Reveal>
              <div className="md:col-span-7 md:pt-24">{pairs(c(s, 'why_points')).map(([t, x], i) => <Reveal key={t} d={1} className="grid grid-cols-[4.5rem_1fr] gap-4 border-t border-mist/25 py-8">
                <span className="font-serif italic text-5xl text-foam/70">{String(i + 1).padStart(2, '0')}</span><div><h3 className="font-sora font-bold text-2xl">{t}</h3><p className="mt-2 text-mist">{x}</p></div></Reveal>)}</div></div></div>}
            {showMission && <div id="mission" className="relative overflow-hidden bg-gradient-to-b from-teal/25 via-tide to-tide"><div className="absolute inset-0 grain"/>
              <div className={sec + (showWhy ? ' !pt-16 md:!pt-24' : '')}><Reveal><p className="text-foam text-xs uppercase tracking-[0.25em] mb-6">{c(s, 'mission_title')}</p>
                <Rich className="font-sora font-bold text-3xl md:text-5xl leading-tight max-w-4xl" text={c(s, 'mission_statement')}/>
                <Rich className="mt-10 font-serif italic text-2xl md:text-3xl text-foam max-w-3xl" text={c(s, 'vision_statement')}/></Reveal>
                <div className="mt-16 grid sm:grid-cols-2 lg:grid-cols-4 gap-y-8 lg:divide-x divide-mist/25">{pairs(c(s, 'mission_values')).map(([t, x], i) => <Reveal key={t} d={Math.min(i, 3) as 0 | 1 | 2 | 3} className="lg:px-6 first:lg:pl-0">
                  <h3 className="font-sora font-bold text-lg text-sand">{t}</h3><p className="mt-2 text-sm text-mist">{x}</p></Reveal>)}</div></div></div>}
          </section>}
    </>,
    artists: <>
      {(showA || showL) && <section id="artists" className={sec}><div className={`grid gap-16 lg:gap-24 ${showA && showL ? 'md:grid-cols-2' : 'max-w-2xl'}`}>
            {showA && <Reveal><Img s={s} slot="artists" icon="mic" className="aspect-[16/10] rounded-tr-[80px]"/><div className="mt-8"><Title kicker="Artists" sm>{c(s, 'artists_title')}</Title><Rich className="mt-5 text-mist text-lg" text={c(s, 'artists_intro')}/><Points v={c(s, 'artists_points')}/>
              <A to={c(s, 'artists_cta_url')} className="inline-block mt-8 text-foam underline underline-offset-4">{c(s, 'artists_cta_label')}</A></div></Reveal>}
            {showL && <div id="listeners"><Reveal d={1}><Img s={s} slot="listeners" icon="phones" className="aspect-[16/10] rounded-bl-[80px]"/><div className="mt-8"><Title kicker="Listeners" sm>{c(s, 'listeners_title')}</Title><Rich className="mt-5 text-mist text-lg" text={c(s, 'listeners_intro')}/><Points v={c(s, 'listeners_points')}/>
              <A to={c(s, 'listeners_cta_url')} className="inline-block mt-8 bg-teal px-6 py-3 font-semibold hover:bg-foam hover:text-tide">{c(s, 'listeners_cta_label')}</A></div></Reveal></div>}</div></section>}
    </>,
    founding: <>
      {v('show_founding') && <section id="founding" className="relative overflow-hidden bg-gradient-to-br from-teal/40 to-tide"><div className="absolute inset-0 grain"/>
            <div className={sec + ' grid md:grid-cols-2 gap-12 items-center'}>
              <Reveal><Title kicker="Founding campaign">{c(s, 'founding_title')}</Title><Rich className="mt-5 text-sand/80 text-lg max-w-md" text={c(s, 'founding_text')}/>
                <A to={c(s, 'founding_cta_url')} className="inline-block mt-8 bg-sand text-tide px-6 py-3 font-semibold hover:bg-foam">{c(s, 'founding_cta')}</A></Reveal>
              <Reveal d={1}><FoundingCounter/></Reveal></div></section>}
    </>,
    philosophy: <>
      {(showPh || showSup) && <section id="philosophy" className={sec}>
            {showPh && <><Reveal><Title kicker="Business philosophy">{c(s, 'philosophy_title')}</Title><Rich className="mt-5 text-mist text-lg max-w-2xl" text={c(s, 'philosophy_intro')}/></Reveal>
              <div className="mt-12">{pairs(c(s, 'philosophy_points')).map(([t, st, x], i) => <Reveal key={t} d={Math.min(i, 3) as 0 | 1 | 2 | 3} className="grid md:grid-cols-[1fr_auto_1.4fr] gap-3 md:gap-8 items-baseline border-t border-mist/25 py-6">
                <h3 className="font-sora font-bold text-xl">{t}</h3><Tag on={/^available/i.test(st ?? '')}>{/^available/i.test(st ?? '') ? 'Available' : 'Planned'}</Tag><p className="text-mist">{x}</p></Reveal>)}</div></>}
            {showSup && <div id="support" className={showPh ? 'mt-16 border-t border-mist/25 pt-12' : ''}><Reveal className="grid md:grid-cols-12 gap-8 items-end">
              <div className="md:col-span-8"><Title kicker="Support Alon" sm={showPh}>{c(s, 'support_home_title')}</Title><Rich className="mt-5 text-mist text-lg max-w-2xl" text={c(s, 'support_home_text')}/>
                {p && p.count > 0 && <p className="mt-4 text-sm text-mist">Verified contributions across {p.count} active campaign{p.count > 1 ? 's' : ''}: <span className="text-sand font-semibold">{money(Number(p.verified), p.currency)}</span>{Number(p.target) > 0 ? ` of ${money(Number(p.target), p.currency)} combined target (${Math.round(percentOf(p.verified, p.target))}%)` : ''}</p>}</div>
              <div className="md:col-span-4 md:text-right"><A to={c(s, 'support_home_cta_url')} className="inline-block bg-teal px-6 py-3 font-semibold hover:bg-foam hover:text-tide">{c(s, 'support_home_cta')}</A></div></Reveal></div>}
          </section>}
    </>,
    roadmap: <>
      {v('show_roadmap') && rm && rm.length > 0 && <section id="roadmap" className="bg-sand/[0.03]"><span id="development-updates"/><div className={sec}><Reveal><Title kicker="Development Updates">{c(s, 'roadmap_title')}</Title><p className="mt-4 text-sm text-mist">Current development version: <span className="text-sand font-semibold">v{APP_VERSION}</span>. Only items tagged Available or Completed work today; everything else is planned or in progress, and dates are estimates.</p></Reveal>
            {s.roadmap_intro && <Rich className="mt-4 text-mist" text={c(s, 'roadmap_intro')}/>}
            <RoadmapLanes items={rm}/>
            {cl && cl.length > 0 && <div className="mt-16 max-w-3xl"><h3 className="text-xs uppercase tracking-[0.2em] text-mist mb-2">Latest releases</h3><ChangelogEntries items={cl}/></div>}
            <AllUpdatesLink/></div></section>}
    </>,
    behind: <>
      {(showBeh || showCom) && <section id="behind" className="border-t border-mist/20">
            {showBeh && <div className={sec + ' grid md:grid-cols-12 gap-10 items-center' + (showCom ? ' !pb-12 md:!pb-16' : '')}>
              <Reveal className="md:col-span-7"><Title kicker="The studio">{c(s, 'behind_title')}</Title><Rich className="mt-5 text-lg text-mist max-w-xl" text={c(s, 'behind_text')}/>
                {s.parent_org_description && <Rich className="mt-4 text-mist max-w-xl" text={s.parent_org_description}/>}
                <a href={PARENT_URL} target="_blank" rel="noopener noreferrer" className="inline-block mt-6 text-foam underline underline-offset-4">Visit {PARENT_NAME} →</a></Reveal>
              <Reveal d={1} className="md:col-span-5"><Img s={s} slot="behind" icon="disc" className="aspect-[4/3]"/></Reveal></div>}
            {showCom && <div id="community" className={sec + (showBeh ? ' !pt-4 md:!pt-4' : '')}><Reveal><Title kicker="Community" sm={showBeh}>{c(s, 'community_title')}</Title><Rich className="mt-5 text-mist text-lg max-w-2xl" text={c(s, 'community_text')}/>
              <div className="mt-8 text-xl"><SocialList placement="homepage"/></div></Reveal>
              {pt.length > 0 && <Reveal className="mt-14"><p className="text-xs uppercase tracking-[0.25em] text-mist mb-5">Partners</p>
                <ul className="flex flex-wrap gap-x-10 gap-y-6">{pt.map(x => <li key={x.id} className="max-w-xs">{x.logo_url && <img src={x.logo_url} alt="" loading="lazy" className="h-10 mb-2"/>}
                  {x.url ? <a className="font-semibold underline underline-offset-4" href={x.url} target="_blank" rel="noopener noreferrer">{x.name}</a> : <span className="font-semibold">{x.name}</span>}{x.description && <Rich className="text-sm text-mist" text={x.description}/>}</li>)}</ul></Reveal>}</div>}
          </section>}
    </>,
  }
  return <>{homeOrder(s.home_order).map(id => <Fragment key={id}>{sections[id]}</Fragment>)}</>
}
