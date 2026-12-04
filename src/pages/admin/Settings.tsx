import { useEffect, useState } from 'react'
import { loadAdminSettings, saveSettings } from '../../lib/settings'
import { btn, Check, Msg, Note } from '../../components/ui'
export default function Settings() {
  const [a, setA] = useState(true), [w, setW] = useState(true), [ready, setReady] = useState(false), [m, setM] = useState<Note>(null)
  useEffect(() => { loadAdminSettings().then(s => { setA(s.artist_applications_open !== false); setW(s.waitlist_open !== false); setReady(true) }) }, [])
  const save = async () => { const e = await saveSettings({ artist_applications_open: a, waitlist_open: w }); setM(e ? { t: 'err', s: e } : { t: 'ok', s: 'Saved.' }) }
  if (!ready) return <p className="text-mist">Loading…</p>
  return <div className="max-w-xl"><h1 className="text-3xl font-bold mb-6">General Settings</h1>
    <Check label="Artist applications open (enforced by the database)" checked={a} onChange={setA}/>
    <Check label="Listener waitlist open (enforced by the database)" checked={w} onChange={setW}/>
    <button className={btn} onClick={save}>Save</button><Msg m={m}/></div>
}
