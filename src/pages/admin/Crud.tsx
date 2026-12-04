import { Link } from 'react-router-dom'
import { useCallback, useEffect, useState } from 'react'
import { log, supabase } from '../../lib/supabase'
import { PARTNER_CATS, SECTIONS } from '../../lib/biz'
import { btn, btn2, Check, Field, inp, Msg, Note, RichEditor } from '../../components/ui'
type FD = { k: string; label: string; t: 'text' | 'area' | 'url' | 'bool' | 'int' | 'num' | 'select' | 'date'; opts?: string[]; req?: boolean; https?: boolean; hint?: string }
const PUB: FD = { k: 'pub_status', label: 'Publication status (draft is never public)', t: 'select', opts: ['published', 'draft'] }
export function Crud({ title, table, intro, fields, titleKey, order, blank, sub, where }: { title: string; table: string; intro: string; fields: FD[]; titleKey: string; order: string; blank: Record<string, any>; sub?: string; where?: [string, string] }) {
  const [rows, setRows] = useState<any[]>([]), [f, setF] = useState<Record<string, any>>(blank), [edit, setEdit] = useState<string | null>(null), [m, setM] = useState<Note>(null), [q, setQ] = useState(''), [fs, setFs] = useState('all')
  const faq = table === 'faq_items'
  const sk = fields.find(d => d.k === 'pub_status') ? 'pub_status' : fields.find(d => d.k === 'status' && d.t === 'select') ? 'status' : null
  const desc = order === 'created_at' || order === 'released_on'
  const load = useCallback(async () => { let q = supabase.from(table).select('*'); if (where) q = q.eq(where[0], where[1]); const { data, error } = await q.order(order, { ascending: !desc }); if (error) setM({ t: 'err', s: error.message }); else setRows(data ?? []) }, [table, order, desc, where?.[1]])
  useEffect(() => { load() }, [load])
  const save = async () => {
    const body: Record<string, any> = {}
    for (const d of fields) { let x = f[d.k]; if (typeof x === 'string') x = x.trim()
      if (d.req && !x) return setM({ t: 'err', s: `${d.label} is required.` })
      if (d.t === 'url' && x && !(d.https ? /^https:\/\//.test(x) : /^(\/(?!\/)|https:\/\/)/.test(x))) return setM({ t: 'err', s: `${d.label} must start with ${d.https ? 'https://' : '/ or https://'}` })
      body[d.k] = d.t === 'int' ? Number(x) || 0 : d.t === 'num' ? (x === '' || x == null ? null : Number(x)) : x === '' ? null : x
      if (d.t === 'num' && body[d.k] != null && !(body[d.k] >= 0)) return setM({ t: 'err', s: `${d.label} must be a number, 0 or more.` }) }
    if (faq && body.status === 'published' && !body.effective_on) return setM({ t: 'err', s: 'Choose an effective date before publishing the FAQ entry.' })
    if (where) body[where[0]] = where[1]
    const prev = rows.find(r => r.id === edit), changed = !!prev && sk && prev[sk] !== body[sk]
    const { error } = edit ? await supabase.from(table).update(body).eq('id', edit) : await supabase.from(table).insert(body)
    if (error) return setM({ t: 'err', s: error.message })
    log(changed ? `${table} status → ${body[sk!]}` : `${table} ${edit ? 'updated' : 'added'}`, { id: edit ?? undefined, title: body[titleKey] })
    setM({ t: 'ok', s: 'Saved.' }); setF(blank); setEdit(null); load()
  }
  const del = async (r: any) => { if (!confirm(`Delete "${r[titleKey]}"? This cannot be undone.`)) return; const { error } = await supabase.from(table).delete().eq('id', r.id)
    if (error) return setM({ t: 'err', s: error.message }); log(`${table} deleted`, { id: r.id, title: r[titleKey] }); setM({ t: 'ok', s: 'Deleted.' }); load() }
  const move = async (i: number, d: number) => { const j = i + d; if (j < 0 || j >= rows.length) return; const a = [...rows];[a[i], a[j]] = [a[j], a[i]]
    const res = await Promise.all(a.map((r, n) => supabase.from(table).update({ sort_order: n }).eq('id', r.id))); const bad = res.find(x => x.error)
    if (bad) setM({ t: 'err', s: bad.error!.message }); else log(`${table} reordered`, { id: rows[i].id, title: rows[i][titleKey] }); load() }
  const filtering = !!q || fs !== 'all', canMove = order === 'sort_order' && !filtering
  const list = rows.filter(r => (fs === 'all' || r[sk!] === fs) && (!q || JSON.stringify(Object.values(r)).toLowerCase().includes(q.toLowerCase())))
  return <div className="max-w-3xl"><h1 className="text-3xl font-bold mb-2">{title}</h1><p className="text-sm text-mist mb-6">{intro}{faq && <> Edit the page heading, introduction and effective date under <Link className="underline" to="/admin/content">Website Content</Link>.</>}</p>
    <div className="border border-mist/30 p-4 mb-6"><h2 className="font-semibold mb-3">{edit ? 'Edit' : 'Add'}</h2>
      {fields.map(d => d.t === 'bool' ? <Check key={d.k} label={d.label} checked={!!f[d.k]} onChange={v => setF({ ...f, [d.k]: v })}/>
        : <Field key={d.k} label={d.label + (d.req ? ' *' : '')} hint={d.hint}>{d.t === 'area' ? <RichEditor rows={4} value={f[d.k] ?? ''} onChange={x => setF({ ...f, [d.k]: x })}/>
          : d.t === 'select' ? <select className={inp} value={f[d.k]} onChange={e => setF({ ...f, [d.k]: e.target.value })}>{d.opts!.map(o => <option key={o}>{o}</option>)}</select>
            : <input className={inp} type={d.t === 'date' ? 'date' : 'text'} inputMode={d.t === 'int' ? 'numeric' : d.t === 'num' ? 'decimal' : undefined} value={f[d.k] ?? ''} onChange={e => setF({ ...f, [d.k]: e.target.value })}/>}</Field>)}
      <button className={btn} onClick={save}>{faq ? f.status === 'published' ? 'Publish entry' : 'Save draft' : edit ? 'Update' : 'Add'}</button>{edit && <button className={btn2 + ' ml-3'} onClick={() => { setEdit(null); setF(blank) }}>Cancel</button>}<Msg m={m}/></div>
    {faq && <FaqRevisions onLoad={(previous, faqId) => {
      const id = rows.some(row => row.id === faqId) ? faqId : null
      setEdit(id)
      setF({ ...blank, ...previous, status: id ? previous.status : 'draft' })
      scrollTo({ top: 0 })
      setM({ t: 'ok', s: 'Revision loaded into the editor. Review it before saving or publishing.' })
    }}/>}
    <div className="flex flex-wrap gap-3 mb-3"><input className={inp + ' !w-56'} placeholder="Search" aria-label="Search" value={q} onChange={e => setQ(e.target.value)}/>
      {sk && <select className={inp + ' !w-auto'} aria-label="Status filter" value={fs} onChange={e => setFs(e.target.value)}><option value="all">All statuses</option>{fields.find(d => d.k === sk)!.opts!.map(o => <option key={o}>{o}</option>)}</select>}</div>
    {order === 'sort_order' && filtering && <p className="text-xs text-mist mb-2">Clear search/filter to reorder.</p>}
    <ul className="space-y-2">{list.map(r => { const i = rows.indexOf(r); return <li key={r.id} className="border border-mist/30 p-3 flex flex-wrap items-center gap-2"><div className="mr-auto min-w-0"><p className="font-semibold break-words">{r[titleKey] || (sub && r[sub]) || '(untitled)'}</p>
      <p className="text-xs text-mist">{sub ? r[sub] : ''}{sk ? ` · ${r[sk]}` : ''}{r.is_visible === false ? ' · hidden' : ''}{r.is_active === false ? ' · inactive' : ''}{r.category && table === 'partners' ? ` · ${r.category}` : ''}{table === 'partners' ? (r.is_confirmed ? ' · confirmed' : ' · NOT confirmed (not public)') : ''}</p></div>
      {canMove && <><button className={btn2} aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>↑</button><button className={btn2} aria-label="Move down" disabled={i === rows.length - 1} onClick={() => move(i, 1)}>↓</button></>}
      <button className={btn2} onClick={() => { setEdit(r.id); setF({ ...blank, ...r }); scrollTo({ top: 0 }) }}>Edit</button><button className={btn2} onClick={() => del(r)}>Delete</button></li> })}
      {!list.length && <li className="text-mist">Nothing {filtering ? 'matches' : 'yet'}.</li>}</ul></div>
}
const ST = ['planned', 'in_progress', 'testing', 'completed', 'delayed', 'available']
export const Roadmap = () => <Crud title="Roadmap" table="roadmap_items" titleKey="title" order="sort_order" sub="status" intro="Shown on the homepage and on Development Updates. Be honest: only mark “available” or “completed” what works today. Use ↑↓ to reorder."
  blank={{ title: '', description: '', status: 'planned', phase: '', pass_label: '', target_date: '', sort_order: 0, is_visible: true, pub_status: 'published' }}
  fields={[{ k: 'title', label: 'Title', t: 'text', req: true }, { k: 'description', label: 'Description', t: 'area' }, { k: 'status', label: 'Status', t: 'select', opts: ST },
    { k: 'phase', label: 'Development phase (e.g. Phase 1)', t: 'text' }, { k: 'pass_label', label: 'Pass (e.g. Pass 7)', t: 'text' }, { k: 'target_date', label: 'Estimated release (e.g. Q1 2027)', t: 'text', hint: 'An estimate, not a promise.' },
    { k: 'sort_order', label: 'Order (lower first)', t: 'int' }, { k: 'is_visible', label: 'Visible', t: 'bool' }, PUB]}/>
export const Announcements = () => <Crud title="Announcements" table="announcements" titleKey="title" order="created_at" intro="The newest active, published announcement appears as a banner across the public site."
  blank={{ title: '', body: '', link_url: '', is_active: true, pub_status: 'published' }}
  fields={[{ k: 'title', label: 'Title', t: 'text', req: true }, { k: 'body', label: 'Text (optional)', t: 'area' }, { k: 'link_url', label: 'Link (optional)', t: 'url', hint: '/path or https://' }, { k: 'is_active', label: 'Active', t: 'bool' }, PUB]}/>
export const Partners = () => <Crud title="Partners" table="partners" titleKey="name" order="sort_order" intro="Only partners marked Confirmed AND Visible AND Published appear publicly. Never list a partner that has not agreed."
  blank={{ name: '', url: '', description: '', logo_url: '', category: 'other', is_confirmed: false, is_visible: true, sort_order: 0, pub_status: 'published' }}
  fields={[{ k: 'name', label: 'Name', t: 'text', req: true }, { k: 'url', label: 'Website', t: 'url', https: true }, { k: 'description', label: 'Description', t: 'area' }, { k: 'logo_url', label: 'Logo URL', t: 'url', https: true }, { k: 'category', label: 'Partnership category', t: 'select', opts: PARTNER_CATS },
    { k: 'is_confirmed', label: 'Partnership confirmed in writing/with their consent', t: 'bool' }, { k: 'is_visible', label: 'Visible', t: 'bool' }, { k: 'sort_order', label: 'Order', t: 'int' }, PUB]}/>
function FaqRevisions({ onLoad }: { onLoad: (previous: Record<string, any>, faqId: string) => void }) {
  const [items, setItems] = useState<{ id: number; faq_id: string; revised_at: string; previous: Record<string, any> }[]>([])
  const [message, setMessage] = useState<Note>(null)
  return <details className="mb-5 border border-mist/30 p-3" onToggle={async event => {
    if (!event.currentTarget.open) return
    const { data, error } = await supabase.from('faq_revisions').select('id,faq_id,revised_at,previous').order('id', { ascending: false }).limit(30)
    setMessage(error ? { t: 'err', s: error.message } : null)
    setItems(data ?? [])
  }}>
    <summary>FAQ revision history</summary>
    <Msg m={message}/>
    <ul className="mt-3 space-y-2">{items.map(item => <li className="flex flex-wrap items-center gap-2" key={item.id}>
      <span>{item.previous.question} · {new Date(item.revised_at).toLocaleString()}</span>
      <button className={btn2} onClick={() => onLoad(item.previous, item.faq_id)}>Load previous values</button>
    </li>)}</ul>
    {!message && !items.length && <p className="text-mist">No previous values to display.</p>}
  </details>
}

export const FaqAdmin = () => <Crud title="FAQ" table="faq_items" titleKey="question" order="sort_order" sub="category" intro="Shown on /faq, grouped by category. Only Published entries are public. Use ↑↓ to reorder."
  blank={{ category: 'general', question: '', answer: '', sort_order: 0, status: 'draft', effective_on: '' }}
  fields={[{ k: 'category', label: 'Category', t: 'select', opts: ['listeners', 'artists', 'fundraising', 'general'] }, { k: 'question', label: 'Question', t: 'text', req: true }, { k: 'answer', label: 'Answer', t: 'area', req: true },
    { k: 'sort_order', label: 'Order (lower first)', t: 'int' }, { k: 'effective_on', label: 'Effective date (Philippine time)', t: 'date' }, { k: 'status', label: 'Status', t: 'select', opts: ['draft', 'published'] }]}/>

export const ChangelogAdmin = () => <Crud title="Changelog" table="changelog_entries" titleKey="title" order="released_on" sub="version" intro="Shown on Development Updates (/development-updates). Only Published entries are public; Archived entries are hidden but kept."
  blank={{ version: '', title: '', category: 'improvement', description: '', released_on: new Date().toISOString().slice(0, 10), status: 'draft' }}
  fields={[{ k: 'version', label: 'Version (e.g. 0.1.7)', t: 'text', req: true }, { k: 'title', label: 'Title', t: 'text', req: true }, { k: 'category', label: 'Category', t: 'select', opts: ['new_feature', 'improvement', 'bug_fix', 'security'] },
    { k: 'description', label: 'Description', t: 'area' }, { k: 'released_on', label: 'Release date', t: 'date', req: true }, { k: 'status', label: 'Status', t: 'select', opts: ['draft', 'published', 'archived'] }]}/>

const BL = (page: string, title: string, intro: string) => <Crud key={page} title={title} table="site_blocks" where={['page', page]} titleKey="title" sub="section" order="sort_order" intro={intro}
  blank={{ section: SECTIONS[page][0][0], title: '', body: '', image_url: '', link_url: '', sort_order: 0, pub_status: 'draft' }}
  fields={[{ k: 'section', label: 'Section', t: 'select', opts: SECTIONS[page].map(x => x[0]) }, { k: 'title', label: 'Item title (optional)', t: 'text' }, { k: 'body', label: 'Text (rich formatting supported)', t: 'area' },
    { k: 'image_url', label: 'Image URL (optional)', t: 'url', https: true }, { k: 'link_url', label: 'Link / document URL (optional)', t: 'url', hint: '/path or https://' }, { k: 'sort_order', label: 'Order (lower first)', t: 'int' }, PUB]}/>
const note = 'Several items can share a section. Drafts are never public. Do not enter unverified statistics, valuations, partnerships, revenue or user counts.'

export const PartnershipsContent = () => BL('partnerships', 'Partnerships page content', 'Content for /partnerships. Confirmed partners are managed under Partners (public directory). ' + note)
export const SponsorshipsContent = () => BL('sponsorships', 'Sponsorships page content', 'Content for /sponsorships. Do not enter audience reach, impressions or performance figures unless verified. ' + note)
