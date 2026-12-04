import { LEGAL, Policy } from '../../lib/legal'
import { LEGAL_DRAFTS } from './legalDrafts'
import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { isEmail } from '../../lib/util'
import { homeOrder, pairs, SECTIONS, validHref } from '../../lib/content'
import { btn, btn2, Check, Field, inp, Msg, Note, RichEditor } from '../../components/ui'
export default function Content() {
  const [v, setV] = useState<Record<string, string>>({}), [vis, setVis] = useState<Record<string, boolean>>({}), [ready, setReady] = useState(false), [m, setM] = useState<Note>(null)
  const [baseline, setBaseline] = useState<Record<string, any>>({})
  const [order, setOrder] = useState(homeOrder(null))
  const [history, setHistory] = useState<{ id: number; published_at: string; previous: Record<string, any> }[]>([])
  const [loadError, setLoadError] = useState('')
  const [busy, setBusy] = useState(false)
  const fields = SECTIONS.flatMap(section => section.fields)
  const apply = (settings: Record<string, any>) => {
    setV(Object.fromEntries(fields.map(f => [f.key, typeof settings[f.key] === 'string' ? settings[f.key] : ''])))
    setVis(Object.fromEntries(SECTIONS.filter(x => x.show).map(x => [x.show!, settings[x.show!] !== false])))
    setOrder(homeOrder(settings.home_order))
  }
  const load = async () => {
    const [published, draft, revisions] = await Promise.all([
      supabase.from('site_settings').select('key,value').eq('is_public', true),
      supabase.from('cms_drafts').select('changes,baseline').maybeSingle(),
      supabase.from('cms_revisions').select('id,published_at,previous').order('id', { ascending: false }).limit(20),
    ])
    const error = published.error ?? draft.error ?? revisions.error
    if (error) return setLoadError(error.message)
    const settings = Object.fromEntries(published.data!.map(row => [row.key, row.value]))
    setBaseline({ ...settings, ...draft.data?.baseline })
    apply({ ...settings, ...draft.data?.changes })
    setHistory(revisions.data ?? [])
    setLoadError('')
    setReady(true)
  }
  useEffect(() => { void load() }, [])
  const save = async (publish: boolean) => {
    const values: Record<string, any> = Object.fromEntries(fields.map(f => [f.key, v[f.key] === (baseline[f.key] ?? '') ? baseline[f.key] ?? null : v[f.key].trim() || null]))
    for (const [key, value] of Object.entries(vis)) values[key] = value === (baseline[key] !== false) ? baseline[key] ?? null : value
    values.home_order = order.join(' ') === homeOrder(baseline.home_order).join(' ') ? baseline.home_order ?? null : order.join(' ')
    const changes = Object.fromEntries(Object.entries(values).filter(([k, value]) => value !== (baseline[k] ?? null)))
    if (changes.contact_email && !isEmail(changes.contact_email)) return setM({ t: 'err', s: 'Contact email is not valid.' })
    for (const f of fields) {
      const value = changes[f.key]
      if (value && f.kind === 'link' && !validHref(value)) return setM({ t: 'err', s: `${f.label}: use a site path or HTTPS address.` })
      if (value && ['nav_links', 'footer_links', 'footer_legal_links'].includes(f.key) &&
          (pairs(value).length !== value.split('\n').filter((line: string) => line.trim()).length ||
          pairs(value).some(p => p.length !== 2 || !validHref(p[1])))) return setM({ t: 'err', s: `${f.label}: enter one label and valid destination per line.` })
    }
    if (publish) {
      const policies = (Object.keys(LEGAL) as Policy[]).filter(policy =>
        Object.prototype.hasOwnProperty.call(changes, policy + '_body') && !!values[policy + '_body'])
      for (const policy of policies) {
        if (!values[policy + '_effective_on']) return setM({ t: 'err', s: `${LEGAL[policy].title} needs an effective date before publication.` })
      }
      if (policies.length && !window.confirm('Publish the selected policy changes? Confirm that the final text and effective dates have been reviewed.')) return
    }
    const prior = Object.fromEntries(Object.keys(changes).map(k => [k, baseline[k] ?? null]))
    setBusy(true)
    try {
      const result = publish
        ? await supabase.rpc('publish_cms', { p_changes: changes, p_baseline: prior })
        : await (async () => {
          const { data, error } = await supabase.auth.getUser()
          if (error || !data.user) return { error: error ?? { message: 'Sign in to save a draft.' } }
          return supabase.from('cms_drafts').upsert({ editor_id: data.user.id, changes, baseline: prior })
        })()
      if (result.error) return setM({ t: 'err', s: result.error.message })
      if (publish) {
        setReady(false)
        await load()
      }
      setM({ t: 'ok', s: publish ? 'Published.' : 'Draft saved privately.' })
    } finally { setBusy(false) }
  }
  const discard = async () => {
    if (!window.confirm('Discard your saved draft and reload published content?')) return
    const { data, error: authError } = await supabase.auth.getUser()
    if (authError || !data.user) return setM({ t: 'err', s: authError?.message ?? 'Sign in to manage your draft.' })
    const { error } = await supabase.from('cms_drafts').delete().eq('editor_id', data.user.id)
    if (error) return setM({ t: 'err', s: error.message })
    await load()
    setM(null)
  }
  const move = (index: number, offset: number) => {
    const next = [...order]
    ;[next[index], next[index + offset]] = [next[index + offset], next[index]]
    setOrder(next)
  }
  if (loadError) return <><Msg m={{ t: 'err', s: loadError }}/><button className={btn2} onClick={() => void load()}>Retry</button></>
  if (!ready) return <p className="text-mist">Loading…</p>
  return <div className="max-w-2xl"><h1 className="text-3xl font-bold mb-2">Website Content</h1>
    <p className="text-sm text-mist mb-6">Formatting buttons and Preview are available on text-area fields (headings, bold, italics, lists, links; blank line = new paragraph). “One per line” fields stay plain. Leave a field blank to use the default shown as placeholder. Planned features must stay labelled “Planned”.</p>
    <p className="text-sm text-mist mb-6">
      Manage uploads in <Link className="underline" to="/admin/images">Images</Link>, roadmap and release entries in <Link className="underline" to="/admin/development-updates">Development Updates</Link>, and payment links, campaigns and budgets in <Link className="underline" to="/admin/support">Fundraising</Link>.
    </p>
    <fieldset disabled={busy}>
    <details className="border border-mist/30 mb-3 p-4"><summary>Homepage section order</summary>
      <p className="text-sm text-mist my-2">Sections that share a layout move together.</p>
      <ol>{order.map((id, index) => <li key={id} className="flex items-center gap-2 mb-2">
        <span className="mr-auto">{{ why: 'Why Alon exists and mission', artists: 'Artists and listeners', philosophy: 'Business philosophy and Support Alon', behind: 'Behind Alon and community' }[id] ?? SECTIONS.find(s => s.id === id)?.title}</span>
        <button className={btn2} disabled={index === 0} onClick={() => move(index, -1)}>Move up</button>
        <button className={btn2} disabled={index === order.length - 1} onClick={() => move(index, 1)}>Move down</button>
      </li>)}</ol>
    </details>
    {SECTIONS.map(sec => {
      const policy = sec.id.endsWith('-policy') ? sec.id.slice(0, -7) as Policy : null
      return <details key={sec.id} className="border border-mist/30 mb-3 p-4" open={sec.id === 'hero'}><summary className="font-semibold cursor-pointer">{sec.title}</summary>
      <div className="mt-4">
        {policy && <div className="mb-4 border-b border-mist/25 pb-4">
          <p className="text-sm text-mist mb-2">The suggested text is a draft for Philippine legal review. Verify the operator details, data practices and procedures before publishing.</p>
          <button className={btn2} onClick={() => {
            const key = policy + '_body'
            if (!v[key] || window.confirm('Replace this working copy with the suggested draft? Published text stays live until you publish.')) {
              setV({ ...v, [key]: LEGAL_DRAFTS[policy] })
            }
          }}>Load review draft</button>
        </div>}
        {sec.id === 'faq-page' && <Link className="block mb-3 text-foam underline" to="/admin/faq">Manage FAQ entries and their revisions</Link>}
        {sec.show && <Check label="Show this section on the homepage" checked={vis[sec.show]} onChange={x => setVis({ ...vis, [sec.show!]: x })}/>}
        {sec.fields.map(f => <Field key={f.key} label={f.label} hint={f.hint}>{f.kind === 'area' ? <RichEditor rows={5} placeholder={f.def} value={v[f.key]} onChange={x => setV({ ...v, [f.key]: x })}/>
          : f.kind === 'lines'
          ? <textarea className={inp} rows={f.kind === 'lines' ? 6 : 4} maxLength={5000} placeholder={f.def} value={v[f.key]} onChange={e => setV({ ...v, [f.key]: e.target.value })}/>
          : <input className={inp} type={f.kind === 'date' ? 'date' : 'text'} maxLength={500} placeholder={f.def} value={v[f.key]} onChange={e => setV({ ...v, [f.key]: e.target.value })}/>}</Field>)}</div></details>
    })}
    <button className={btn2} onClick={() => void save(false)}>Save draft</button>{' '}
    <button className={btn} onClick={() => void save(true)}>Publish</button>{' '}
    <button className={btn2} onClick={() => void discard()}>Discard draft and reload</button><Msg m={m}/>
    <details className="mt-6"><summary>Revision history</summary>
      {history.length === 0 && <p className="text-mist">No publications yet.</p>}
      <ul>{history.map(r => <li className="mt-2" key={r.id}>{new Date(r.published_at).toLocaleString()} · {Object.keys(r.previous).join(', ')}{' '}
        <button className={btn2} onClick={() => {
          apply({ ...baseline, ...v, ...vis, home_order: order.join(' '), ...r.previous })
          setM({ t: 'ok', s: 'Previous values loaded into the editor. Review and publish to restore them.' })
        }}>Load previous values</button></li>)}</ul>
    </details></fieldset></div>
}
