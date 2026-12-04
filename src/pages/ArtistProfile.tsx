import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ArtistProfileCard, { ArtistProfile as Profile } from '../components/ArtistProfileCard'
import { supabase } from '../lib/supabase'

export default function ArtistProfile() {
  const { artistId } = useParams()
  return <ArtistProfilePage key={artistId} id={artistId}/>
}

function ArtistProfilePage({ id }: { id?: string }) {
  const [result, setResult] = useState<Profile | null | undefined>(undefined)
  const [error, setError] = useState(false)
  useEffect(() => {
    if (!id || !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)) { setResult(null); return }
    let active = true
    supabase.rpc('public_artist_profile', { p_artist: id }).then(({ data, error }) => {
      if (!active) return
      setError(Boolean(error))
      setResult(data ?? null)
    })
    return () => { active = false }
  }, [id])
  return <div className="mx-auto max-w-3xl px-4 py-16">
    {result ? <ArtistProfileCard artist={result} standalone/> : <p className="text-mist" role={error ? 'alert' : 'status'}>
      {error ? 'This profile could not be loaded. Try again shortly.' : result === undefined ? 'Loading artist profile…' : 'This artist profile is unavailable.'}
    </p>}
    <Link to="/artists" className="inline-block mt-8 text-foam underline">For Artists</Link>
  </div>
}
