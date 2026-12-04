import { useState } from 'react'
import { Link } from 'react-router-dom'
import { log, supabase } from '../../lib/supabase'
import { CURRENCIES } from '../../lib/util'
import { AGREEMENT, label, money, PARTNER_CATS, PARTNER_STATUS, SPONSOR_STATUS } from '../../lib/biz'
import { btn2, Msg, Note } from '../../components/ui'
import Crm, { F } from './Crm'
const Card = ({ k, v }: { k: string; v: string | number }) => <div className="border border-mist/30 p-3"><p className="text-xs text-mist">{k}</p><p className="mt-1 text-xl font-bold font-sora break-words">{v}</p></div>
const sumBy = (rows: any[], f: (r: any) => number | null | undefined) => { const o: Record<string, number> = {}; rows.forEach(r => { const v = f(r); if (v && r.currency) o[r.currency] = (o[r.currency] ?? 0) + Number(v) }); return o }
const fmt = (o: Record<string, number>) => Object.entries(o).map(([c, v]) => money(v, c)).join(' · ') || '—'
const common: F[] = [{ k: 'email', label: 'Email', t: 'email', req: true }, { k: 'phone', label: 'Phone', t: 'text' }]
const CUR = (req = false): F => ({ k: 'currency', label: 'Currency', t: 'select', opts: CURRENCIES, req })

/* ---------- Partnerships ---------- */
const PF: F[] = [{ k: 'org_name', label: 'Organization', t: 'text', req: true }, { k: 'contact_name', label: 'Contact person', t: 'text' }, ...common, { k: 'website', label: 'Website', t: 'url' },
  { k: 'category', label: 'Category', t: 'select', opts: PARTNER_CATS, req: true }, { k: 'status', label: 'Negotiation status', t: 'select', opts: PARTNER_STATUS, req: true },
  { k: 'agreement_status', label: 'Agreement status', t: 'select', opts: AGREEMENT, req: true }, { k: 'agreement_ref', label: 'Private agreement reference', t: 'text' },
  { k: 'meeting_date', label: 'Meeting date', t: 'date' }, { k: 'follow_up_date', label: 'Follow-up date', t: 'date' }, { k: 'start_date', label: 'Partnership start', t: 'date' }, { k: 'end_date', label: 'Partnership end', t: 'date' },
  { k: 'message', label: 'Inquiry message', t: 'area' }, { k: 'private_notes', label: 'Private notes', t: 'area' }]
const PB = { org_name: '', contact_name: '', email: '', phone: '', website: '', category: 'other', status: 'new_inquiry', agreement_status: 'none', agreement_ref: '', meeting_date: '', follow_up_date: '', start_date: '', end_date: '', message: '', private_notes: '' }
export function PartnershipCrm() {
  const mk = async (r: any, set: (n: Note) => void) => { if (r.partner_id) return
    const { data, error } = await supabase.from('partners').insert({ name: r.org_name, url: r.website, category: r.category, is_confirmed: false, is_visible: true, pub_status: 'draft', description: null }).select('id').single()
    if (error) return set({ t: 'err', s: error.message }); const u = await supabase.from('partnership_prospects').update({ partner_id: data.id }).eq('id', r.id)
    if (u.error) return set({ t: 'err', s: u.error.message }); log('partner listing draft created', { id: data.id }); set({ t: 'ok', s: 'Draft listing created (not public). Approve it under Partners → Confirmed + Published.' }) }
  return <><Crm title="Partnerships" table="partnership_prospects" entity="partner" nameKey="org_name" statuses={PARTNER_STATUS} blank={PB} fields={PF}
    intro="Partnership inquiries and prospective partners (admin only). Public listings are approved separately: only Partners marked Confirmed + Visible + Published appear on /partnerships."
    cols={r => [label(r.category), 'agreement: ' + r.agreement_status].join(' · ')}
    validate={f => f.end_date && f.start_date && f.end_date < f.start_date ? 'End date must be after the start date.' : null}
    extra={r => <PartnerListing r={r} mk={mk}/>}/>
    <p className="mt-6 text-sm"><Link className="text-foam underline" to="/admin/partners">Manage public partner directory →</Link> · <Link className="text-foam underline" to="/admin/partnerships/content">Edit page content →</Link></p></>
}
function PartnerListing({ r, mk }: { r: any; mk: (r: any, s: (n: Note) => void) => void }) {
  const [m, setM] = useState<Note>(null)
  return <div className="mt-4 border-t border-mist/20 pt-3 text-sm"><p>Public listing: {r.partner_id ? <Link className="text-foam underline" to="/admin/partners">linked — approve or edit under Partners</Link> : <button className={btn2} onClick={() => mk(r, setM)}>Create draft public listing</button>}</p><Msg m={m}/></div>
}

/* ---------- Sponsors ---------- */
const SF: F[] = [{ k: 'org_name', label: 'Organization', t: 'text', req: true }, { k: 'contact_name', label: 'Contact person', t: 'text' }, ...common, { k: 'website', label: 'Website', t: 'url' },
  { k: 'status', label: 'Status', t: 'select', opts: SPONSOR_STATUS, req: true }, { k: 'interest', label: 'Interest / package requested', t: 'text' }, CUR(true),
  { k: 'proposed_amount', label: 'Proposed amount', t: 'num', hint: 'An offer — not revenue.' }, { k: 'contracted_amount', label: 'Contracted amount', t: 'num', hint: 'Agreed — not revenue until received.' }, { k: 'invoiced_amount', label: 'Invoiced amount', t: 'num', hint: 'Billed — not revenue until received.' },
  { k: 'payment_status', label: 'Payment status', t: 'select', opts: ['none', 'invoiced', 'partially_paid', 'paid', 'overdue', 'cancelled'], req: true },
  { k: 'start_date', label: 'Sponsorship start', t: 'date' }, { k: 'end_date', label: 'Sponsorship end', t: 'date' }, { k: 'renewal_date', label: 'Renewal date', t: 'date' }, { k: 'follow_up_date', label: 'Follow-up date', t: 'date' },
  { k: 'deliverables', label: 'Deliverables (one per line)', t: 'area' }, { k: 'deliverables_status', label: 'Deliverables status', t: 'select', opts: ['not_started', 'in_progress', 'delivered'], req: true },
  { k: 'agreement_ref', label: 'Private agreement reference', t: 'text' }, { k: 'message', label: 'Inquiry message', t: 'area' }, { k: 'private_notes', label: 'Private notes', t: 'area' }]
const SB = { org_name: '', contact_name: '', email: '', phone: '', website: '', status: 'new_inquiry', interest: '', currency: 'PHP', proposed_amount: '', contracted_amount: '', invoiced_amount: '', payment_status: 'none', start_date: '', end_date: '', renewal_date: '', follow_up_date: '', deliverables: '', deliverables_status: 'not_started', agreement_ref: '', message: '', private_notes: '' }
export function SponsorCrm() {
  return <><Crm title="Sponsorships" table="sponsors" entity="sponsor" nameKey="org_name" statuses={SPONSOR_STATUS} blank={SB} fields={SF}
    intro="Sponsorship inquiries and sponsors (admin only). Proposed, contracted and invoiced amounts are NOT revenue. Payments and accounting are not tracked here."
    cols={r => [r.contracted_amount != null ? 'contracted ' + money(r.contracted_amount, r.currency) : r.proposed_amount != null ? 'proposed ' + money(r.proposed_amount, r.currency) : '', 'payment: ' + r.payment_status, r.renewal_date ? 'renews ' + r.renewal_date : ''].filter(Boolean).join(' · ')}
    validate={f => f.end_date && f.start_date && f.end_date < f.start_date ? 'End date must be after the start date.' : null}
    head={rows => { const live = rows.filter(r => !r.archived && r.status !== 'declined')
      return <div className="mb-6"><div className="grid gap-3 sm:grid-cols-3"><Card k="Proposed (not revenue)" v={fmt(sumBy(live, r => r.proposed_amount))}/><Card k="Contracted (not revenue)" v={fmt(sumBy(live, r => r.contracted_amount))}/>
        <Card k="Invoiced (not revenue)" v={fmt(sumBy(live, r => r.invoiced_amount))}/></div>
        <p className="text-xs text-mist mt-2">Grouped by currency; currencies are never combined.</p></div> }}/>
    <p className="mt-6 text-sm"><Link className="text-foam underline" to="/admin/sponsorships/content">Edit page content →</Link></p></>
}
