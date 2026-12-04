import { useCallback, useEffect, useState } from 'react'
import { log, supabase } from '../../lib/supabase'
import { checkSocial, PLATFORMS } from '../../lib/util'
import { btn, btn2, Check, Field, inp, Msg, Note } from '../../components/ui'
type S = { id: string; platform: string; label: string; url: string; is_enabled: boolean; placements: string[]; sort_order: number }
const PLACES = ['homepage', 'footer', 'contact']
const blank = { platform: 'instagram', label: '', url: '', placements: ['footer', 'homepage'] }
export default function Socials() {
  const [rows, setRows] = useState<S[]>([]), [f, setF] = useState(blank), [edit, setEdit] = useState<string | null>(null), [m, setM] = useState<Note>(null)
  const load = useCallback(async () => { const { data, error } = await supabase.from('social_links').select('*').eq('scope', 'alon').order('sort_order').order('created_at')
    if (error) setM({ t: 'err', s: error.message }); else setRows(data as S[]) }, [])
  useEffect(() => { load() }, [load])
  const save = async () => {
    const url = f.url.trim(), label = (f.label.trim() || PLATFORMS[f.platform].name)
    const bad = checkSocial(f.platform, url); if (bad) return setM({ t: 'err', s: bad })
    if (f.platform === 'custom' && !f.label.trim()) return setM({ t: 'err', s: 'Custom links need a label.' })
    const body = { platform: f.platform, label, url, placements: f.placements, scope: 'alon' }
    const { error } = edit ? await supabase.from('social_links').update(body).eq('id', edit) : await supabase.from('social_links').insert({ ...body, sort_order: rows.length })
    if (error) return setM({ t: 'err', s: error.message })
    log(edit ? 'social updated' : 'social added', { platform: f.platform }); setM({ t: 'ok', s: 'Saved. It is live on the public site now.' }); setF(blank); setEdit(null); load()
  }
  const toggle = async (r: S) => { await supabase.from('social_links').update({ is_enabled: !r.is_enabled }).eq('id', r.id); load() }
  const del = async (r: S) => { if (!confirm(`Delete ${r.label}?`)) return; await supabase.from('social_links').delete().eq('id', r.id); log('social deleted', { platform: r.platform }); load() }
  const move = async (i: number, d: number) => { const j = i + d; if (j < 0 || j >= rows.length) return
    const a = [...rows]; [a[i], a[j]] = [a[j], a[i]]
    const res = await Promise.all(a.map((r, k) => supabase.from('social_links').update({ sort_order: k }).eq('id', r.id)))
    const err = res.find(r => r.error); if (err?.error) setM({ t: 'err', s: err.error.message }); load() }
  return <><h1 className="text-3xl font-bold mb-2">Social Media</h1><p className="text-sm text-mist mb-6">Changes appear on the public site immediately, with no redeploy.</p>
    <div className="border border-mist/30 p-4 mb-6 max-w-xl"><h2 className="font-semibold mb-3">{edit ? 'Edit link' : 'Add link'}</h2>
      <Field label="Platform"><select className={inp} value={f.platform} onChange={e => setF({ ...f, platform: e.target.value })}>{Object.entries(PLATFORMS).map(([k, v]) => <option key={k} value={k}>{v.name}</option>)}</select></Field>
      <Field label="Label" hint="Optional, defaults to the platform name"><input className={inp} maxLength={60} value={f.label} onChange={e => setF({ ...f, label: e.target.value })}/></Field>
      <Field label={f.platform === 'discord' ? 'Discord invite URL' : 'URL'}><input className={inp} type="url" placeholder="https://" value={f.url} onChange={e => setF({ ...f, url: e.target.value })}/></Field>
      <fieldset className="mb-4"><legend className="text-sm mb-1">Show in</legend>{PLACES.map(p => <Check key={p} label={p} checked={f.placements.includes(p)}
        onChange={v => setF({ ...f, placements: v ? [...f.placements, p] : f.placements.filter(x => x !== p) })}/>)}</fieldset>
      <button className={btn} onClick={save}>{edit ? 'Update' : 'Add'}</button>{edit && <button className={btn2 + ' ml-3'} onClick={() => { setEdit(null); setF(blank) }}>Cancel</button>}<Msg m={m}/></div>
    <ul className="space-y-2 max-w-3xl">{rows.map((r, i) => <li key={r.id} className="border border-mist/30 p-3 flex flex-wrap items-center gap-2">
      <div className="mr-auto min-w-0"><p className="font-semibold">{r.label} <span className="text-xs text-mist">({r.platform}{r.is_enabled ? '' : ', hidden'})</span></p><p className="text-xs text-mist break-all">{r.url} · {r.placements.join(', ') || 'nowhere'}</p></div>
      <button className={btn2} disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">↑</button><button className={btn2} disabled={i === rows.length - 1} onClick={() => move(i, 1)} aria-label="Move down">↓</button>
      <button className={btn2} onClick={() => toggle(r)}>{r.is_enabled ? 'Hide' : 'Show'}</button>
      <button className={btn2} onClick={() => { setEdit(r.id); setF({ platform: r.platform, label: r.label, url: r.url, placements: r.placements }); scrollTo({ top: 0 }) }}>Edit</button>
      <button className={btn2} onClick={() => del(r)}>Delete</button></li>)}{!rows.length && <li className="text-mist">No links yet.</li>}</ul></>
}
