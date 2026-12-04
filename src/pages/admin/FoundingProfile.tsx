import { useState } from 'react'
import { btn, Check, Field, inp, Msg, Note, RichEditor } from '../../components/ui'
import { validHref } from '../../lib/content'
import { supabase } from '../../lib/supabase'

export type Profile = { name: string; genre: string; bio: string; photo: string; label: string; links: string[] }
const https = (url: string) => validHref(url) && url.startsWith('https://') && url.length <= 300

export default function FoundingProfile({ id, initial, listed, reload }: {
  id: string; initial: Profile; listed: boolean; reload: () => void
}) {
  const [profile, setProfile] = useState(initial)
  const [links, setLinks] = useState(initial.links.join('\n'))
  const [publish, setPublish] = useState(listed)
  const [message, setMessage] = useState<Note>(null), [busy, setBusy] = useState(false)
  const set = (key: keyof Omit<Profile, 'links'>, value: string) => setProfile(current => ({ ...current, [key]: value }))
  const save = async () => {
    const urls = [...new Set(links.split('\n').map(url => url.trim()).filter(Boolean))]
    const photo = profile.photo.trim()
    if ((photo && !https(photo)) || urls.length > 12 || !urls.every(https)) {
      return setMessage({ t: 'err', s: 'Use up to 12 HTTPS links. URLs must be 300 characters or fewer.' })
    }
    if (!profile.name.trim() || !profile.genre.trim() || !profile.bio.trim()) return setMessage({ t: 'err', s: 'Enter a name, genre and biography.' })
    setBusy(true)
    try {
      const { error } = await supabase.from('artist_applications').update({
        public_listing: publish,
        public_profile: {
          name: profile.name.trim(), genre: profile.genre.trim(), bio: profile.bio.trim(),
          photo, label: profile.label.trim(), links: urls,
        },
      }).eq('id', id).select('id').single()
      if (error) return setMessage({ t: 'err', s: error.message })
      setMessage({ t: 'ok', s: 'Artist profile saved.' })
      reload()
    } finally { setBusy(false) }
  }
  return <fieldset disabled={busy} className="border-t border-mist/20 pt-4 max-w-xl">
    <legend className="font-semibold">Public artist profile</legend>
    <Field label="Display name"><input className={inp} maxLength={120} value={profile.name} onChange={e => set('name', e.target.value)}/></Field>
    <Field label="Genre"><input className={inp} maxLength={80} value={profile.genre} onChange={e => set('genre', e.target.value)}/></Field>
    <Field label="Biography"><RichEditor maxLength={1000} value={profile.bio} onChange={value => set('bio', value)}/></Field>
    <Field label="Profile picture URL"><input className={inp} type="url" maxLength={300} value={profile.photo} onChange={e => set('photo', e.target.value)}/></Field>
    <Field label="Record label (optional)"><input className={inp} maxLength={120} value={profile.label} onChange={e => set('label', e.target.value)}/></Field>
    <Field label="Public music and social links" hint="One HTTPS URL per line."><textarea className={inp} rows={4} value={links} onChange={e => setLinks(e.target.value)}/></Field>
    <Check label="Publish this profile in the directory. I have confirmed the artist’s permission." checked={publish} onChange={setPublish}/>
    <button className={btn} onClick={() => void save()}>Save profile</button><Msg m={message}/>
  </fieldset>
}
