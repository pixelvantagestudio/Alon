import { useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { isQrProvider, PROVIDERS, qrSource, SupportMethod, validSupportUrl } from '../lib/artistSupport'
import { btn, btn2 } from './ui'

export default function ArtistSupport({ id, name }: { id: string; name: string }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const request = useRef(0)
  const [result, setResult] = useState<{ message: string; methods: SupportMethod[] } | null>(null)
  const [error, setError] = useState(false)
  const [available, setAvailable] = useState(true)
  const open = async () => {
    const current = ++request.current
    setError(false)
    setResult(null)
    dialog.current?.showModal()
    const response = await supabase.rpc('public_artist_support', { p_artist: id })
    if (current !== request.current) return
    if (response.error) return setError(true)
    const methods: SupportMethod[] = (response.data?.methods ?? []).filter((method: SupportMethod) =>
      isQrProvider(method.provider) ? /^iVBORw0KGgo[A-Za-z0-9+/]+={0,2}$/.test(method.qr ?? '')
        : !!method.url && validSupportUrl(method.provider, method.url))
    setAvailable(methods.length > 0)
    setResult({ message: response.data?.message ?? '', methods })
  }
  return <>
    {available && <button className={btn + ' mt-4'} onClick={() => void open()}>Support Artist</button>}
    <dialog ref={dialog} aria-label={`Support ${name}`} className="border border-mist/40 bg-tide text-sand backdrop:bg-black/70 p-5 w-[min(92vw,36rem)] max-h-[85dvh] overflow-auto">
      <div className="flex items-start justify-between gap-4">
        <h2 className="text-2xl font-bold break-words">Support {name}</h2>
        <form method="dialog"><button className={btn2}>Close</button></form>
      </div>
      <p className="mt-3 text-sm text-mist">Payments go directly to the artist through their chosen provider. Provider fees may apply. Alon charges no platform commission.</p>
      <p className="mt-2 text-sm text-mist">Check the recipient in your payment app before sending money.</p>
      {error ? <p className="mt-4" role="alert">Support options could not be loaded. Try again shortly.</p>
        : !result ? <p className="mt-4" role="status">Loading support options…</p>
        : !result.methods.length ? <p className="mt-4">This artist has no available support options right now.</p>
        : <>
          {result.message && <p className="mt-4 whitespace-pre-wrap break-words">{result.message}</p>}
          <ul className="mt-4 space-y-4">{result.methods.map(method => <li key={method.id} className="border-t border-mist/30 pt-3">
            <h3 className="font-semibold">{PROVIDERS[method.provider]}</h3>
            {method.qr ? <img className="mt-2 w-56 max-w-full bg-white object-contain" src={qrSource(method.qr)} alt={`${PROVIDERS[method.provider]} payment QR for ${name}`}/>
              : method.url && <a className="mt-2 inline-block text-foam underline break-all" href={method.url} target="_blank" rel="noopener noreferrer">
                Open payment page · {new URL(method.url).hostname}
              </a>}
          </li>)}</ul>
        </>}
    </dialog>
  </>
}
