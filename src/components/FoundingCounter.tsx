import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export default function FoundingCounter() {
  const [count, setCount] = useState<number | null>(null)
  useEffect(() => {
    supabase.rpc('founding_count').then(({ data }) => { if (typeof data === 'number') setCount(data) })
  }, [])
  if (count === null) return null
  return <div><p className="font-sora font-extrabold leading-none text-7xl md:text-9xl">{count.toLocaleString()}</p>
    <p className="mt-3 text-mist">{count === 1 ? 'Founding Artist' : 'Founding Artists'}</p></div>
}
