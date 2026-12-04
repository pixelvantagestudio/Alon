import ArtistProfileCard, { ArtistProfile, ARTIST_TYPES } from '../components/ArtistProfileCard'
import { useEffect, useState } from 'react'
import { inp } from '../components/ui'
import { supabase } from '../lib/supabase'

type Directory = { count: number; artists: ArtistProfile[] }
export default function FoundingDirectory() {
  const [directory, setDirectory] = useState<Directory | null>(null)
  const [error, setError] = useState(false)
  const [query, setQuery] = useState(''), [genre, setGenre] = useState(''), [type, setType] = useState('')
  useEffect(() => {
    supabase.rpc('founding_directory').then(({ data, error }) => {
      if (error || !data) setError(true)
      else setDirectory(data)
    })
  }, [])

  if (error) return <p role="alert" className="mt-8 text-mist">The artist directory could not be loaded. Please try again later.</p>
  if (!directory) return <p role="status" className="mt-8 text-mist">Loading founding artists…</p>

  const genres = [...new Set(directory.artists.map(artist => artist.genre))].sort((a, b) => a.localeCompare(b))
  const search = query.trim().toLowerCase()
  const matches = directory.artists.filter(artist =>
    (!genre || artist.genre === genre) && (!type || artist.type === type) &&
    [artist.name, artist.genre, artist.bio, artist.label].some(value => value?.toLowerCase().includes(search))
  )
  return <section className="mt-10" aria-label="Founding artist directory">
    <p className="mb-4 text-mist">{directory.count.toLocaleString()} founding {directory.count === 1 ? 'artist' : 'artists'}</p>
    {!directory.artists.length ? <p className="border border-mist/30 p-5 text-mist">No founding artist profiles have been published yet.</p> : <>
      <div className="grid gap-3 sm:grid-cols-3 mb-5">
        <input className={inp} type="search" aria-label="Search founding artists" placeholder="Search artists or labels" value={query} onChange={event => setQuery(event.target.value)}/>
        <select className={inp} aria-label="Filter by genre" value={genre} onChange={event => setGenre(event.target.value)}>
          <option value="">All genres</option>{genres.map(value => <option key={value}>{value}</option>)}
        </select>
        <select className={inp} aria-label="Filter by artist type" value={type} onChange={event => setType(event.target.value)}>
          <option value="">All artist types</option>{Object.entries(ARTIST_TYPES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>
      {!matches.length && <p className="py-4 text-mist" role="status">No profiles match your search and filters.</p>}
      <ul className="grid gap-4 sm:grid-cols-2">{matches.map(artist => <li key={artist.id} className="border border-mist/30 p-5 min-w-0">
        <ArtistProfileCard artist={artist}/>
      </li>)}</ul>
    </>}
  </section>
}

