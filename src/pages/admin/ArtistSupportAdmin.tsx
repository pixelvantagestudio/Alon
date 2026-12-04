import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { btn, btn2, Check, Field, inp, Msg, Note } from '../../components/ui'
import { isQrProvider, PROVIDERS, Provider, qrSource, validSupportUrl } from '../../lib/artistSupport'
import { supabase } from '../../lib/supabase'
import { readQrImage } from './readQrImage'

type Method = { id: string; provider: Provider; payment_url: string | null; qr_png: string | null; authorization_note: string; review_token: string; verified_at: string | null; enabled: boolean }
type Editor = { id: string | null; provider: Provider; url: string; qr: string | null; authorization: string; token: string | null }
const blank: Editor = { id: null, provider: 'gcash', url: '', qr: null, authorization: '', token: null }

export default function ArtistSupportAdmin({ artistId, listed }: { artistId: string; listed: boolean }) {
  const [methods, setMethods] = useState<Method[]>([])
  const [message, setMessage] = useState('')
  const [editor, setEditor] = useState<Editor>(blank)
  const [attested, setAttested] = useState<string | null>(null)
  const [open, setOpen] = useState(false), [ready, setReady] = useState(false), [busy, setBusy] = useState(false)
  const [note, setNote] = useState<Note>(null)
  const load = async () => {
    const [payment, settings] = await Promise.all([
      supabase.from('artist_support_methods').select('id,provider,payment_url,qr_png,authorization_note,review_token,verified_at,enabled').eq('artist_id', artistId).order('created_at'),
      supabase.from('artist_support_settings').select('message').eq('artist_id', artistId).maybeSingle(),
    ])
    const error = payment.error ?? settings.error
    if (error) { setNote({ t: 'err', s: error.message }); return false }
    setAttested(null)
    setMethods(payment.data as Method[])
    setMessage(settings.data?.message ?? '')
    setReady(true)
    return true
  }
  useEffect(() => { if (open && !ready) void load() }, [open, ready, artistId])
  const saveMethod = async () => {
    if (isQrProvider(editor.provider) ? !editor.qr : !validSupportUrl(editor.provider, editor.url.trim())) {
      return setNote({ t: 'err', s: 'Add a valid payment URL from the selected provider or an uploaded QR image.' })
    }
    if (methods.some(method => method.id === editor.id && method.enabled) &&
        !confirm('Saving changes will hide this payment method until it is verified and enabled again. Continue?')) return
    setBusy(true)
    try {
      const { error } = await supabase.rpc('save_artist_support_method', {
        p_artist: artistId, p_method: editor.id, p_provider: editor.provider,
        p_url: isQrProvider(editor.provider) ? null : editor.url.trim(),
        p_qr: isQrProvider(editor.provider) ? editor.qr : null,
        p_authorization: editor.authorization, p_review_token: editor.token,
      })
      if (error) return setNote({ t: 'err', s: error.message })
      setEditor(blank)
      if (await load()) setNote({ t: 'ok', s: 'Saved for review.' })
    } finally { setBusy(false) }
  }
  const review = async (method: Method, action: 'verify' | 'enable' | 'disable' | 'remove') => {
    if (action === 'remove' && !confirm('Remove this payment method from the artist profile?')) return
    setBusy(true)
    try {
      const { error } = await supabase.rpc('review_artist_support_method', {
        p_artist: artistId, p_method: method.id, p_action: action,
        p_attested: attested === method.id, p_review_token: method.review_token,
      })
      if (error) return setNote({ t: 'err', s: error.message })
      setAttested(null)
      if (editor.id === method.id && action === 'remove') setEditor(blank)
      if (await load()) setNote({ t: 'ok', s: action === 'verify' ? 'Verified. Enable the method to show it on the public profile.' : 'Payment method updated.' })
    } finally { setBusy(false) }
  }
  const saveMessage = async () => {
    setBusy(true)
    try {
      const { error } = await supabase.rpc('save_artist_support_message', { p_artist: artistId, p_message: message })
      setNote(error ? { t: 'err', s: error.message } : { t: 'ok', s: 'Support message saved.' })
    } finally { setBusy(false) }
  }
  const upload = async (file?: File) => {
    if (!file) return
    setBusy(true)
    try {
      const qr = await readQrImage(file)
      setEditor(current => ({ ...current, qr }))
      setNote({ t: 'ok', s: 'QR image ready. Review the preview and save the method.' })
    } catch (error) {
      setNote({ t: 'err', s: error instanceof Error ? error.message : 'The image could not be read.' })
    } finally { setBusy(false) }
  }
  return <details className="border border-mist/30 p-4 max-w-xl" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary className="font-semibold cursor-pointer">Support and Monetization</summary>
    <p className="my-3 text-sm text-mist">Verify the recipient with the artist and confirm the provider allows the account and intended use. Use a public receiving QR or payment page. Keep credentials, phone numbers, ID images and unrelated account details out of this editor.</p>
    {listed ? <Link className="text-foam underline" to={`/artists/${artistId}`}>View public artist profile</Link>
      : <p className="text-sm text-mist">Support options are visible only when the artist profile is publicly listed.</p>}
    <Msg m={note}/>
    {open && !ready && (note?.t === 'err' ? <button className={btn2} onClick={() => void load()}>Retry</button> : <p>Loading support settings…</p>)}
    {open && ready && <fieldset disabled={busy} className="mt-4">
      <Field label="Public support message"><textarea className={inp} maxLength={800} rows={3} value={message} onChange={event => setMessage(event.target.value)}/></Field>
      <button className={btn2} onClick={() => void saveMessage()}>Save support message</button>
      <h3 className="mt-5 mb-3 font-semibold">Payment methods</h3>
      <ul className="space-y-3">{methods.map(method => <li key={method.id} className="border border-mist/25 p-3">
        <p className="font-semibold">{PROVIDERS[method.provider]} · {method.enabled ? 'Enabled' : method.verified_at ? 'Verified, disabled' : 'Needs review'}</p>
        {method.payment_url && validSupportUrl(method.provider, method.payment_url) &&
          <a href={method.payment_url} target="_blank" rel="noopener noreferrer" className="text-foam underline break-all">{method.payment_url}</a>}
        {method.qr_png && <img className="w-36 mt-2 bg-white" src={qrSource(method.qr_png)} alt={`${PROVIDERS[method.provider]} QR awaiting review or management`}/>}
        {method.authorization_note && <p className="mt-2 text-sm text-mist whitespace-pre-wrap break-words">Authorization reference · {method.authorization_note}</p>}
        {!method.verified_at && <div className="mt-2">
          <Check checked={attested === method.id} onChange={checked => setAttested(checked ? method.id : null)}
            label="I confirmed artist permission, checked the intended recipient in the provider, and verified account eligibility."/>
        </div>}
        <div className="mt-2 flex flex-wrap gap-2">
          {!method.verified_at ? <button className={btn2} disabled={attested !== method.id} onClick={() => void review(method, 'verify')}>Verify method</button>
            : <button className={btn2} onClick={() => void review(method, method.enabled ? 'disable' : 'enable')}>{method.enabled ? 'Disable' : 'Enable'}</button>}
          <button className={btn2} onClick={() => setEditor({
            id: method.id, provider: method.provider, url: method.payment_url ?? '', qr: method.qr_png, authorization: method.authorization_note, token: method.review_token,
          })}>Edit</button>
          <button className={btn2} onClick={() => void review(method, 'remove')}>Remove</button>
        </div>
      </li>)}</ul>
      <div className="mt-5 border-t border-mist/30 pt-4">
        <h3 className="mb-3 font-semibold">{editor.id ? 'Edit payment method' : 'Add a payment method'}</h3>
        <Field label="Payment provider"><select className={inp} value={editor.provider} onChange={event => setEditor({ ...editor, provider: event.target.value as Provider, url: '', qr: null })}>
          {Object.entries(PROVIDERS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select></Field>
        {isQrProvider(editor.provider) ? <>
          <Field label="Upload payment QR" hint="PNG, JPG or WebP. Crop out unrelated account details and keep the QR border.">
            <input key={`${editor.id ?? 'new'}-${editor.provider}`} type="file" accept="image/png,image/jpeg,image/webp" onChange={event => void upload(event.target.files?.[0])}/>
          </Field>
          {editor.qr && <img className="mb-3 w-40 bg-white" src={qrSource(editor.qr)} alt="QR image preview"/>}
        </> : <Field label="Payment URL" hint="Use the public receiving or support page from the selected provider.">
          <input className={inp} type="url" maxLength={500} value={editor.url} onChange={event => setEditor({ ...editor, url: event.target.value })}/>
        </Field>}
        <Field label="Artist authorization reference (private)" hint="For example, the date and reference for written permission. Leave out credentials and personal identifiers. Required before verification.">
          <input className={inp} maxLength={500} value={editor.authorization} onChange={event => setEditor({ ...editor, authorization: event.target.value })}/>
        </Field>
        <button className={btn} onClick={() => void saveMethod()}>Save for review</button>
        {editor.id && <button className={btn2 + ' ml-2'} onClick={() => setEditor(blank)}>Cancel edit</button>}
      </div>
    </fieldset>}
  </details>
}
