import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { APP_PASS, APP_VERSION } from '../../lib/version'
const count = async (t: string, f?: (q: any) => any) => { let q: any = supabase.from(t).select('id', { count: 'exact', head: true }); if (f) q = f(q); const { count: c } = await q; return c ?? 0 }
export default function Overview() {
  const [s, setS] = useState<[string, number | string][] | null>(null), [act, setAct] = useState<any[]>([])
  useEffect(() => { (async () => {
    const [pending, approved, waitlisted, rejected, founding, listeners, socials, contribs, unread, camps, newPartners, newSponsors, recent] = await Promise.all([
      count('artist_applications', q => q.eq('status', 'pending')), count('artist_applications', q => q.eq('status', 'approved')),
      count('artist_applications', q => q.eq('status', 'waitlisted')), count('artist_applications', q => q.eq('status', 'rejected')),
      count('artist_applications', q => q.eq('is_founding', true).eq('status', 'approved').eq('archived', false)), count('listener_waitlist'),
      count('social_links', q => q.eq('is_enabled', true)), supabase.from('contributions').select('amount,fee,currency').eq('status', 'verified').eq('is_duplicate', false),
      count('inquiries', q => q.eq('status', 'unread')), count('campaigns', q => q.eq('active', true)),
      count('partnership_prospects', q => q.eq('status', 'new_inquiry').eq('archived', false)), count('sponsors', q => q.eq('status', 'new_inquiry').eq('archived', false)),
      supabase.from('activity_log').select('id,action,record,admin_email,created_at').order('created_at', { ascending: false }).limit(6)])
    const byCur: Record<string, number> = {}; (contribs.data ?? []).forEach((r: any) => { byCur[r.currency] = (byCur[r.currency] ?? 0) + Number(r.amount) - Number(r.fee) })
    setAct(recent.data ?? [])
    setS([['Pending applications', pending], ['Approved artists', approved], ['Founding Artists', founding], ['Waitlisted artists', waitlisted],
      ['Rejected', rejected], ['Listener waitlist', listeners], ['Unread inquiries', unread], ['Active campaigns', camps], ['New partnership inquiries', newPartners], ['New sponsorship inquiries', newSponsors], ['Visible social links', socials],
      ['Verified net contributions', Object.entries(byCur).map(([c, v]) => `${v.toLocaleString()} ${c}`).join(', ') || '0'], ['Development version', `v${APP_VERSION}`]])
  })() }, [])
  return <><h1 className="text-3xl font-bold mb-6">Overview</h1>
    {!s ? <p className="text-mist">Loading…</p> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{s.map(([k, v]) =>
      <div key={k} className="border border-mist/30 p-4"><p className="text-sm text-mist">{k}</p><p className="mt-1 text-2xl font-bold font-sora break-words">{v}</p></div>)}</div>}
    <section className="mt-8"><div className="flex items-center mb-2"><h2 className="font-semibold mr-auto">Recent activity</h2><Link to="/admin/activity" className="text-sm text-foam underline">View all</Link></div>
      {act.length ? <ul className="text-sm text-mist">{act.map(a => <li key={a.id} className="border-t border-mist/20 py-2">{new Date(a.created_at).toLocaleString()} · {a.admin_email ?? 'admin'} · <span className="text-sand">{a.action}</span>{a.record ? ` · ${a.record}` : ''}</li>)}</ul> : <p className="text-sm text-mist">No activity yet.</p>}</section>
    <p className="mt-6 text-xs text-mist">{APP_PASS} (v{APP_VERSION}). Figures are live database counts; only verified contributions are included. Nothing is estimated.</p></>
}
