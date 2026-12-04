import { useSearchParams } from 'react-router-dom'
import { ChangelogAdmin, Roadmap } from './Crud'
/** Admin → Development Updates: one place for the roadmap and the changelog (same tables as before, nothing migrated). */
export default function DevUpdatesAdmin() {
  const [sp, setSp] = useSearchParams(), tab = sp.get('tab') === 'changelog' ? 'changelog' : 'roadmap'
  const T = ({ k, children }: { k: string; children: string }) => <button onClick={() => setSp(k === 'roadmap' ? {} : { tab: k })} aria-pressed={tab === k}
    className={`px-4 py-2 text-sm border ${tab === k ? 'bg-teal text-sand border-teal' : 'border-mist/40 text-mist hover:text-sand'}`}>{children}</button>
  return <><p className="text-xs uppercase tracking-widest text-mist mb-2">Development Updates</p>
    <p className="text-sm text-mist mb-4 max-w-3xl">Roadmap items and release notes are both shown publicly on the Development Updates page.</p>
    <div className="flex gap-2 mb-6" role="group" aria-label="Development updates section"><T k="roadmap">Roadmap</T><T k="changelog">Changelog (release notes)</T></div>
    {tab === 'roadmap' ? <Roadmap/> : <ChangelogAdmin/>}</>
}
