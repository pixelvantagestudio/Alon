import { ReactNode, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { Rich } from './Rich'
import { Reveal } from './Visual'
export type RM = { id: string; title: string; description: string | null; status: string; phase?: string | null; pass_label?: string | null; target_date?: string | null }
export type CL = { id: string; version: string; title: string; category: string; description: string | null; released_on: string }
const LANE: Record<string, string> = { available: 'available', completed: 'available', in_progress: 'in_progress', testing: 'in_progress', planned: 'planned', delayed: 'planned' }
const RS: Record<string, string> = { available: 'Available', completed: 'Completed', in_progress: 'In development', testing: 'Testing', planned: 'Planned', delayed: 'Delayed' }
const CAT: Record<string, string> = { new_feature: 'New feature', improvement: 'Improvement', bug_fix: 'Bug fix', security: 'Security' }
export const Tag = ({ children, on }: { children: ReactNode; on?: boolean }) => <span className={`shrink-0 text-[11px] uppercase tracking-widest px-2 py-0.5 ${on ? 'bg-foam text-tide' : 'border border-mist/50 text-mist'}`}>{children}</span>
/** Roadmap items (public RLS returns published + visible rows only). */
export function useRoadmap() { const [rm, setRm] = useState<RM[] | null>(null); useEffect(() => { supabase.from('roadmap_items').select('*').order('sort_order').then(({ data }) => setRm((data as RM[]) ?? [])) }, []); return rm }
/** Published release notes, newest first. */
export function useChangelog(limit?: number) { const [cl, setCl] = useState<CL[] | null>(null), [err, setErr] = useState(false)
  useEffect(() => { let q = supabase.from('changelog_entries').select('*').order('released_on', { ascending: false }); if (limit) q = q.limit(limit)
    q.then(({ data, error }) => { if (error) setErr(true); else setCl((data as CL[]) ?? []) }) }, [limit]); return { cl, err } }
export function RoadmapLanes({ items }: { items: RM[] }) {
  const lane: [string, string][] = [['available', 'Available now'], ['in_progress', 'In development'], ['planned', 'Planned']]
  return <div className="mt-12 grid md:grid-cols-3 gap-10">{lane.map(([k, label], li) => { const rows = items.filter(r => (LANE[r.status] ?? 'planned') === k); return <div key={k}>
    <h3 className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-mist mb-5"><span className={`h-2.5 w-2.5 rounded-full ${k === 'available' ? 'bg-foam' : k === 'in_progress' ? 'bg-teal ring-4 ring-teal/30' : 'border border-mist'}`}/>{label}</h3>
    <ol className="border-l border-mist/30 ml-1 space-y-6">{rows.length ? rows.map(r => <Reveal key={r.id} d={Math.min(li, 3) as 0 | 1 | 2 | 3}><li className="pl-5"><p className="font-semibold">{r.title} <Tag on={r.status === 'available' || r.status === 'completed'}>{RS[r.status] ?? r.status}</Tag></p>{(r.phase || r.pass_label || r.target_date) && <p className="text-xs text-mist mt-1">{[r.phase, r.pass_label, r.target_date && `Est. ${r.target_date}`].filter(Boolean).join(' · ')}</p>}{r.description && <Rich className="text-sm text-mist mt-1" text={r.description}/>}</li></Reveal>) : <li className="pl-5 text-sm text-mist/60">Nothing here yet.</li>}</ol></div> })}</div>
}
export function ChangelogEntries({ items }: { items: CL[] }) {
  return <>{items.map(r => <article key={r.id} className="border-t border-mist/25 py-5"><div className="flex flex-wrap items-center gap-3"><h3 className="text-xl font-bold">v{r.version}</h3>
    <Tag>{CAT[r.category] ?? r.category}</Tag><time className="text-sm text-mist ml-auto" dateTime={r.released_on}>{new Date(r.released_on + 'T00:00:00').toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}</time></div>
    <p className="mt-1 font-semibold">{r.title}</p>{r.description && <Rich className="mt-2 text-mist" text={r.description}/>}</article>)}</>
}
export const AllUpdatesLink = () => <Link to="/development-updates" className="inline-block mt-8 text-foam underline underline-offset-4">All development updates →</Link>
