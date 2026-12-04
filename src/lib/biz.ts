export const label = (s?: string | null) => s ? s.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase()) : ''
export const PARTNER_CATS = ['record_label', 'artist_organization', 'distributor', 'technology', 'media', 'community', 'other']
export const PARTNER_STATUS = ['new_inquiry', 'contacted', 'in_negotiation', 'agreement_pending', 'active', 'completed', 'declined', 'archived']
export const SPONSOR_STATUS = ['new_inquiry', 'contacted', 'proposal_sent', 'negotiating', 'agreed', 'active', 'completed', 'declined', 'archived']
export const AGREEMENT = ['none', 'draft', 'sent', 'signed', 'expired']
export const money = (n: number | string | null | undefined, c?: string | null) => n == null || n === '' ? '' : `${Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${c ?? ''}`.trim()
/** Page sections editable by admins: [key, public heading]. Unpublished/empty sections are hidden on the public page. */
export const SECTIONS: Record<string, [string, string][]> = {
  partnerships: [['overview', 'Partnership overview'], ['benefits', 'Benefits of partnering with Alon'], ['record_labels', 'Record label partnerships'], ['artist_organizations', 'Independent artist organizations'],
    ['distributors', 'Music distributors'], ['technology', 'Technology partners'], ['media', 'Media partners'], ['community', 'Community organizations']],
  sponsorships: [['overview', 'Sponsorship overview'], ['benefits', 'Sponsorship benefits'], ['audience', 'Audience information'], ['advertising', 'Available advertising opportunities'], ['custom', 'Custom sponsorship opportunities']]
}

