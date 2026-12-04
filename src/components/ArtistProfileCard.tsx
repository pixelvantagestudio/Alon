import { useState } from 'react'
import { Disc3 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Rich } from './Rich'
import ArtistSupport from './ArtistSupport'
import { validHref } from '../lib/content'
export type ArtistProfile = { id: string; name: string; type: string; genre: string; bio: string; photo: string | null; label: string | null; links: string[]; founding: boolean; has_support: boolean }
export const ARTIST_TYPES: Record<string, string> = { solo: 'Solo artist', band: 'Band', group: 'Group' }
const external = (url: unknown): url is string => validHref(url) && url.startsWith('https://')

export default function ArtistProfileCard({ artist, standalone = false }: { artist: ArtistProfile; standalone?: boolean }) {
  const [failed, setFailed] = useState(false)
  const Heading = standalone ? 'h1' : 'h2'
  return <>
    <div className="flex items-center gap-4">
      <div className="w-16 h-16 shrink-0 overflow-hidden rounded-full bg-teal/30 grid place-items-center">
        {external(artist.photo) && !failed ? <img src={artist.photo} onError={() => setFailed(true)} alt="" loading="lazy" referrerPolicy="no-referrer" className="w-full h-full object-cover"/>
          : <Disc3 className="text-foam" size={26} aria-hidden="true"/>}
      </div>
      <div className="min-w-0 break-words">
        <Heading className={standalone ? 'font-sora text-4xl font-bold' : 'font-sora text-xl font-bold'}>
          {standalone ? artist.name : <Link className="hover:text-foam hover:underline" to={`/artists/${artist.id}`}>{artist.name}</Link>}
        </Heading>
        <p className="text-sm text-mist">{ARTIST_TYPES[artist.type]} · {artist.genre}{standalone && artist.founding ? ' · Founding Artist' : ''}</p>
        {artist.label && <p className="text-sm text-foam">{artist.label}</p>}
      </div>
    </div>
    <Rich text={artist.bio} className="mt-4 text-mist break-words"/>
    <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2">
      {[...new Set((Array.isArray(artist.links) ? artist.links : []).filter(external))].map(url => <a key={url} href={url} target="_blank" rel="noopener noreferrer" className="text-sm text-foam underline break-all">{new URL(url).hostname.replace(/^www\./, '')}</a>)}
    </div>
    {artist.has_support && <ArtistSupport id={artist.id} name={artist.name}/>}
  </>
}
