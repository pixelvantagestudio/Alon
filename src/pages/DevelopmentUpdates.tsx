import { useEffect, useState } from 'react'
import { getSettings } from '../lib/supabase'
import { c } from '../lib/content'
import { Rich } from '../components/Rich'
import { Img } from '../components/Visual'
import { APP_VERSION } from '../lib/version'
import { ChangelogEntries, RoadmapLanes, useChangelog, useRoadmap } from '../components/DevUpdates'
/** Public Development Updates: roadmap (what is planned / in progress / available) plus release notes. Replaces the separate Roadmap and Changelog. */
export default function DevelopmentUpdates() {
  const [s, setS] = useState<Record<string, any>>({})
  useEffect(() => { getSettings().then(setS) }, [])
  const rm = useRoadmap(), { cl, err } = useChangelog()
  return <div className="mx-auto max-w-6xl px-4 py-16"><h1 className="text-5xl font-extrabold">{c(s, 'updates_title')}</h1>
    <Rich text={c(s, 'updates_subtitle')} className="mt-4 text-mist"/>{s.img_updates && <Img s={s} slot="updates" icon="disc" className="mt-4 aspect-video max-w-3xl"/>}
    <p className="mt-4 text-mist max-w-3xl">Current development version: <span className="text-sand font-semibold">v{APP_VERSION}</span>. Alon is in development. Only items tagged Available or Completed work today; everything else is planned or in progress, and dates are estimates.</p>
    <section aria-labelledby="du-roadmap" className="mt-12"><h2 id="du-roadmap" className="text-3xl font-bold">{c(s, 'updates_roadmap_title')}</h2>
      {!rm ? <p className="mt-4 text-mist">Loading…</p> : rm.length ? <RoadmapLanes items={rm}/> : <p className="mt-4 text-mist">Roadmap items are coming soon.</p>}</section>
    <section aria-labelledby="du-changelog" className="mt-20 max-w-3xl"><h2 id="du-changelog" className="text-3xl font-bold mb-4">{c(s, 'updates_release_title')}</h2>
      {err ? <p className="text-red-400" role="alert">Could not load release notes right now. Please try again later.</p> : !cl ? <p className="text-mist">Loading…</p> : cl.length ? <ChangelogEntries items={cl}/> : <p className="text-mist">No updates published yet.</p>}</section></div>
}
