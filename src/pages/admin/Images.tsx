import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { loadAdminSettings, saveSettings } from '../../lib/settings'
import { IMAGE_SLOTS } from '../../lib/content'
import { isHttps } from '../../lib/util'
import { btn, btn2, Field, inp, Msg, Note } from '../../components/ui'
type V = { url: string; alt: string; credit: string }
export default function Images() {
  const [v, setV] = useState<Record<string, V>>({}), [ready, setReady] = useState(false), [m, setM] = useState<Note>(null), [busy, setBusy] = useState('')
  useEffect(() => { loadAdminSettings().then(s => { setV(Object.fromEntries(IMAGE_SLOTS.map(([k]) => [k, { url: s['img_' + k] ?? '', alt: s['img_' + k + '_alt'] ?? '', credit: s['img_' + k + '_credit'] ?? '' }]))); setReady(true) }) }, [])
  const up = (k: string, p: Partial<V>) => setV(x => ({ ...x, [k]: { ...x[k], ...p } }))
  const upload = async (k: string, file?: File) => {
    if (!file) return; if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return setM({ t: 'err', s: 'Use JPG, PNG or WebP.' }); if (file.size > 3 * 1024 * 1024) return setM({ t: 'err', s: 'Max 3 MB.' })
    setBusy(k); const path = `${k}-${Date.now()}.${file.type.split('/')[1].replace('jpeg', 'jpg')}`
    const { error } = await supabase.storage.from('site-images').upload(path, file, { contentType: file.type, upsert: false }); setBusy('')
    if (error) return setM({ t: 'err', s: error.message }); up(k, { url: supabase.storage.from('site-images').getPublicUrl(path).data.publicUrl }); setM({ t: 'ok', s: 'Uploaded. Press Save to publish.' })
  }
  const save = async () => {
    const out: Record<string, string> = {}
    for (const [k] of IMAGE_SLOTS) { const x = v[k]; if (x.url && !isHttps(x.url.trim())) return setM({ t: 'err', s: `${k}: URL must start with https://` })
      out['img_' + k] = x.url.trim(); out['img_' + k + '_alt'] = x.alt.trim(); out['img_' + k + '_credit'] = x.credit.trim() }
    const e = await saveSettings(out); setM(e ? { t: 'err', s: e } : { t: 'ok', s: 'Saved.' })
  }
  if (!ready) return <p className="text-mist">Loading…</p>
  return <div className="max-w-2xl"><h1 className="text-3xl font-bold mb-2">Images</h1>
    <p className="text-sm text-mist mb-6">Upload your own or properly licensed photos (JPG/PNG/WebP, max 3 MB), or paste an https URL. Empty slots show an abstract placeholder. Add credit/licence text where required.</p>
    {IMAGE_SLOTS.map(([k, label]) => <section key={k} className="border border-mist/30 p-4 mb-4"><h2 className="font-semibold mb-3">{label}</h2>
      {v[k].url && <img src={v[k].url} alt="" className="h-32 mb-3 object-cover"/>}
      <input type="file" accept="image/jpeg,image/png,image/webp" aria-label={`Upload ${label}`} disabled={busy === k} onChange={e => upload(k, e.target.files?.[0])} className="mb-3 text-sm"/>
      <Field label="Image URL"><input className={inp} value={v[k].url} onChange={e => up(k, { url: e.target.value })}/></Field>
      <Field label="Alt text (describe the image)"><input className={inp} maxLength={200} value={v[k].alt} onChange={e => up(k, { alt: e.target.value })}/></Field>
      <Field label="Credit / licence (shown on image)"><input className={inp} maxLength={120} value={v[k].credit} onChange={e => up(k, { credit: e.target.value })}/></Field>
      {v[k].url && <button className={btn2} onClick={() => up(k, { url: '', alt: '', credit: '' })}>Remove image</button>}</section>)}
    <button className={btn} onClick={save}>Save images</button><Msg m={m}/></div>
}
