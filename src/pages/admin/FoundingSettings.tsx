import { useEffect, useState } from 'react'
import { btn, btn2, Field, inp, Msg, Note } from '../../components/ui'
import { supabase } from '../../lib/supabase'

const modes = {
  manual: 'Manual closure at public launch',
  date: 'Scheduled date and time',
  launch: 'Confirmed official launch',
  milestone: 'Verified platform milestone',
}
type Mode = keyof typeof modes
type Period = { mode: Mode; cutoff_at: string | null; milestone: string | null; closed_at: string | null; evidence: string | null }
const localInput = (value: string) => new Date(new Date(value).getTime() + 8 * 3600000).toISOString().slice(0, 16)
const displayDate = (value: string) => new Date(value).toLocaleString('en-PH', { timeZone: 'Asia/Manila', dateStyle: 'medium', timeStyle: 'short' })

export default function FoundingSettings() {
  const [period, setPeriod] = useState<Period | null>(null)
  const [mode, setMode] = useState<Mode>('manual')
  const [cutoff, setCutoff] = useState(''), [milestone, setMilestone] = useState(''), [evidence, setEvidence] = useState('')
  const [busy, setBusy] = useState(false), [message, setMessage] = useState<Note>(null)
  const load = async () => {
    const { data, error } = await supabase.from('founding_period').select('mode,cutoff_at,milestone,closed_at,evidence').single()
    if (error) { setMessage({ t: 'err', s: error.message }); return false }
    const row = data as Period
    setPeriod(row)
    setMode(row.mode)
    setCutoff(row.cutoff_at ? localInput(row.cutoff_at) : '')
    setMilestone(row.milestone ?? '')
    setEvidence('')
    return true
  }
  useEffect(() => { void load() }, [])
  const save = async (close: boolean) => {
    const timestamp = mode === 'date' && cutoff ? new Date(cutoff + '+08:00') : null
    if (!close && mode === 'date' && (!timestamp || !Number.isFinite(timestamp.getTime()) || timestamp.getTime() <= Date.now())) {
      return setMessage({ t: 'err', s: 'Enter a future date and time in Philippine time.' })
    }
    if (close && period?.mode === 'milestone' && evidence.trim().length < 10) {
      return setMessage({ t: 'err', s: 'Describe the evidence you reviewed before verifying the milestone.' })
    }
    if (close && !confirm('Close founding qualification now? Applications already received can still qualify when approved.')) return
    setBusy(true)
    try {
      const { error } = await supabase.rpc('manage_founding_period', {
        p_mode: mode, p_cutoff: timestamp?.toISOString() ?? null, p_milestone: milestone, p_close: close, p_evidence: evidence,
      })
      if (error) return setMessage({ t: 'err', s: error.message })
      if (await load()) setMessage({ t: 'ok', s: close ? 'Founding qualification closed.' : 'Qualification settings saved.' })
    } finally { setBusy(false) }
  }
  const closedAt = period?.closed_at ?? (period?.cutoff_at && Date.parse(period.cutoff_at) <= Date.now() ? period.cutoff_at : null)
  const changed = period && (mode !== period.mode || milestone.trim() !== (period.milestone ?? '') ||
    cutoff !== (period.cutoff_at ? localInput(period.cutoff_at) : ''))
  return <section className="border border-mist/30 p-4 mb-6 max-w-2xl">
    <h2 className="text-xl font-semibold mb-2">Founding qualification</h2>
    <p className="text-sm text-mist mb-4">Applications submitted before the cutoff qualify when approved. Closing qualification keeps existing designations and leaves the general application setting in effect.</p>
    {!period && !message && <p className="text-mist">Loading qualification settings…</p>}
    {closedAt ? <><p>Closed {displayDate(closedAt)} Philippine time · {modes[period!.mode]}</p>
      {period?.milestone && <p className="mt-2">Milestone: {period.milestone}</p>}
      {period?.evidence && <p className="mt-2 text-mist whitespace-pre-wrap">Evidence: {period.evidence}</p>}</>
    : period && <fieldset disabled={busy}>
      <Field label="Qualification ends at"><select className={inp} value={mode} onChange={e => {
        setMode(e.target.value as Mode)
        setCutoff('')
        setMilestone('')
      }}>{Object.entries(modes).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></Field>
      {mode === 'date' && <Field label="Cutoff date and time (Philippine time)"><input className={inp} type="datetime-local" value={cutoff} onChange={e => setCutoff(e.target.value)}/></Field>}
      {mode === 'milestone' && <Field label="Platform milestone"><input className={inp} maxLength={200} value={milestone} onChange={e => setMilestone(e.target.value)}/></Field>}
      <button className={btn} disabled={!changed} onClick={() => void save(false)}>Save qualification settings</button>
      {period.mode !== 'date' && !changed && <div className="mt-4">
        {period.mode === 'milestone' && <Field label="Verification evidence" hint="Record the result, source or report you reviewed."><textarea className={inp} maxLength={1000} value={evidence} onChange={e => setEvidence(e.target.value)}/></Field>}
        <button className={btn2} onClick={() => void save(true)}>{period.mode === 'milestone' ? 'Verify milestone and close' : period.mode === 'launch' ? 'Confirm official launch and close' : 'Close founding qualification'}</button>
      </div>}
    </fieldset>}
    <Msg m={message}/>
  </section>
}
