import { LEGAL } from './legal'
// Single source of truth for editable public copy. Blank in admin = default here. Planned features are labelled "Planned" — streaming is NOT available.
export type Kind = 'text' | 'area' | 'lines' | 'link' | 'date'
export type Field = { key: string; label: string; kind: Kind; def: string; hint?: string }
export type Section = { id: string; title: string; show?: string; fields: Field[] }
const f = (key: string, label: string, kind: Kind, def: string, hint?: string): Field => ({ key, label, kind, def, hint })
const PAGE_TITLES = {
  artists: 'For Artists', listeners: 'Listener Waitlist', founding: 'Founding Artists',
  faq: 'Frequently asked questions', contact: 'Contact and Support', partnerships: 'Partnerships',
  sponsorships: 'Sponsorships',
}
const PAGE_INTROS: Record<string, string> = {
  listeners: 'Alon is in development. Join the waitlist to hear when it opens.',
  founding: 'Meet the independent Filipino artists and bands who joined Alon during its founding period.',
  partnerships: 'Alon works with organizations that care about independent Filipino music.',
  sponsorships: 'Sponsor Alon to reach people who care about independent Filipino music.',
  faq: "Can't find your answer? [Send us a message](/contact).",
  contact: 'Ask about artist applications, the waitlist or contributions. For a privacy request, select **Privacy inquiry** below. To report material, use the [copyright complaint form](/copyright#report).',
}
export const SECTIONS: Section[] = [
  { id: 'hero', title: 'Hero', show: 'show_hero', fields: [
    f('hero_eyebrow', 'Eyebrow', 'text', 'Filipino independent music · in development'),
    f('hero_headline', 'Headline', 'text', 'Every Filipino artist deserves to be heard.'),
    f('hero_text', 'Supporting text', 'area', "Some of the most extraordinary music is made by people you've never heard of. We're building a home for their sound."),
    f('hero_status', 'Status note', 'text', 'Alon is in development. Music streaming is not available yet.'),
    f('hero_cta1_label', 'Button 1 label', 'text', 'Join the listener waitlist'), f('hero_cta1_url', 'Button 1 link', 'link', '/listeners', 'Start with / or https://'),
    f('hero_cta2_label', 'Button 2 label', 'text', 'Meet the Founding Artists'), f('hero_cta2_url', 'Button 2 link', 'link', '/founding-artists')] },
  { id: 'why', title: 'Why Alon exists', show: 'show_why', fields: [
    f('why_title', 'Title', 'text', 'Great music gets lost.'),
    f('why_body', 'Body', 'area', 'Across the Philippines, independent musicians write, record and perform with extraordinary talent, often with little money, little reach and no clear path to an audience.\n\nPlatforms built for global scale can make a local artist feel like they are shouting into a stadium.'),
    f('why_points', 'Challenges', 'lines', 'Exposure|Discovery tends to favor artists who are already well known, so new voices stay hidden.\nAudience|Reaching listeners who would love your sound is hard without a marketing budget.\nSustainability|Making music costs time and money, and independent artists carry most of that cost themselves.', 'One per line: Title|Text')] },
  { id: 'mission', title: 'Mission and vision', show: 'show_mission', fields: [
    f('mission_title', 'Title', 'text', 'Our mission'),
    f('mission_statement', 'Mission', 'area', 'To make publishing music accessible to every independent Filipino artist, and to connect their work with listeners who want to discover it.'),
    f('vision_statement', 'Vision', 'area', 'A Philippines where independent music is heard, celebrated and sustained by a community that listens.'),
    f('mission_values', 'Commitments', 'lines', 'Accessible|Publishing should not require a label or a budget.\nIndependent|Artists keep their creative independence.\nDiscovery|Local sound deserves to be found.\nCommunity|Artists and listeners build this together.', 'One per line: Title|Text')] },
  { id: 'artists', title: 'For artists', show: 'show_artists', fields: [
    f('artists_title', 'Title', 'text', 'For artists'),
    f('artists_intro', 'Intro', 'area', 'Alon is being built so independent artists can publish and be discovered. What follows is planned, not live.'),
    f('artists_points', 'Points', 'lines', 'Free publishing|Planned: publish your music on Alon at no cost.\nFounding artist profiles|Explore published biographies, genres and links in the Founding Artists directory.\nDistribution within Alon|Planned: your music available to Alon listeners.\nDiscovery|Planned: ways for listeners to find new Filipino artists.\nCreative independence|Your music, your decisions.', 'One per line: Title|Text')] },
  { id: 'listeners', title: 'For listeners', show: 'show_listeners', fields: [
    f('listeners_title', 'Title', 'text', 'For listeners'),
    f('listeners_intro', 'Intro', 'area', 'A place to explore Filipino independent music. Streaming is not available yet; the waitlist is how you hear first.'),
    f('listeners_points', 'Points', 'lines', 'Free streaming|Planned: listen to music on Alon for free.\nDiscover local artists|Planned: find Filipino independent artists you will not hear elsewhere.\nSupport local music|Planned: ways to directly back the artists you love.', 'One per line: Title|Text')] },
  { id: 'founding', title: 'Founding Artists homepage section', show: 'show_founding', fields: [
    f('founding_title', 'Title', 'text', 'Founding Artists'),
    f('founding_text', 'Text', 'area', "Meet the artists and bands who helped shape Alon from the beginning."),
    f('founding_cta', 'Button label', 'text', 'Meet the Founding Artists')] },
  { id: 'philosophy', title: 'Business philosophy', show: 'show_philosophy', fields: [
    f('philosophy_title', 'Title', 'text', 'How Alon plans to sustain itself'),
    f('philosophy_intro', 'Intro', 'area', 'Everything below is a plan unless marked Available.'),
    f('philosophy_points', 'Points', 'lines', 'Free access|Planned|Listening and publishing are planned to be free.\nOptional Supporter membership|Planned|An optional membership for listeners who want to back the platform.\nVoluntary contributions|Available|One-time contributions toward development, via PayPal.\nLimited advertising|Planned|If advertising is used, it will be limited.\nFinancial sustainability|Planned|Revenue is intended to keep Alon running and improving.', 'One per line: Title|Planned or Available|Text')] },
  { id: 'roadmap', title: 'Development Updates', show: 'show_roadmap', fields: [
    f('roadmap_title', 'Title', 'text', 'Where Alon is today'), f('roadmap_intro', 'Intro', 'area', 'Roadmap and release notes are managed under Admin → Development Updates.')] },
  { id: 'support', title: 'Support Alon', show: 'show_support', fields: [
    f('support_home_title', 'Title', 'text', 'Help build the next wave.'),
    f('support_home_text', 'Text', 'area', 'Voluntary, one-time contributions help fund development, hosting and infrastructure. Progress and settings are managed under Development Support.'),
    f('support_home_cta', 'Button label', 'text', "Support Alon's development")] },
  { id: 'behind', title: 'Behind Alon', show: 'show_behind', fields: [
    f('behind_title', 'Title', 'text', 'Behind Alon'),
    f('behind_text', 'Text', 'area', 'Alon is created, owned, and developed by PixelVantage Studio™.'),
    f('parent_org_description', 'More about PixelVantage Studio', 'area', '', 'Name and link are fixed.')] },
  { id: 'community', title: 'Community and partnerships', show: 'show_community', fields: [
    f('community_title', 'Title', 'text', 'Follow the movement'), f('community_text', 'Text', 'area', 'Follow along as Alon takes shape. Social links are managed under Social Media; confirmed partners under Partners.')] },
  { id: 'support-page', title: 'Support Alon page', fields: [
    f('support_headline', 'Title', 'text', 'Help build the next wave.'),
    f('support_subtitle', 'Subtitle', 'text', ''),
    f('support_description', 'Description', 'area', 'Alon is being developed to give independent Filipino artists a platform where their music can be heard without financial barriers. Your voluntary contribution helps fund our development, infrastructure, hosting, and future improvements.'),
    f('support_campaign_instructions', 'Additional campaign instructions', 'area', ''),
    f('support_button_label', 'Contribution button label', 'text', 'Contribute with PayPal')] },
  { id: 'updates-page', title: 'Development Updates page', fields: [
    f('updates_title', 'Title', 'text', 'Development Updates'), f('updates_subtitle', 'Subtitle', 'area', ''),
    f('updates_roadmap_title', 'Roadmap heading', 'text', 'Roadmap'), f('updates_release_title', 'Release notes heading', 'text', 'Release notes')] },
  { id: 'navigation', title: 'Navigation and footer links', fields: [
    f('nav_links', 'Main navigation', 'lines', 'For Artists|/artists\nFor Listeners|/listeners\nFounding Artists|/founding-artists\nDevelopment Updates|/development-updates\nFAQ|/faq', 'One per line: Label|Destination'),
    f('footer_links', 'Explore links', 'lines', 'For Artists|/artists\nFor Listeners|/listeners\nFounding Artists|/founding-artists\nDevelopment Updates|/development-updates\nFAQ|/faq\nAbout|/about\nSupport development|/support\nPartnerships|/partnerships\nSponsorships|/sponsorships', 'One per line: Label|Destination'),
    f('footer_legal_links', 'Legal links', 'lines', 'Privacy Policy|/privacy\nTerms of Use|/terms\nCookie Policy|/cookies\nCopyright and Takedown Policy|/copyright', 'One per line: Label|Destination'),
    f('nav_support_label', 'Support button label', 'text', 'Support Alon'), f('nav_support_url', 'Support button destination', 'link', '/support')] },
  ...Object.entries(PAGE_TITLES).map(([id, title]) => ({ id: id + '-page', title: title + ' page', fields: [
    f(id + '_page_title', 'Title', 'text', title),
    f(id + '_page_subtitle', 'Subtitle / introduction', 'area', PAGE_INTROS[id] ?? ''),
    ...(['faq', 'contact'].includes(id) ? [f(id + '_effective_on', 'Effective date (Philippine time)', 'date', '')] : []),
  ] })),
  ...Object.entries(LEGAL).map(([id, policy]) => ({ id: id + '-policy', title: policy.title, fields: [
    f(id + '_page_title', 'Title', 'text', policy.title),
    f(id + '_page_subtitle', 'Subtitle / introduction', 'area', ''),
    f(id + '_body', 'Policy text', 'area', ''),
    f(id + '_effective_on', 'Effective date (Philippine time)', 'date', ''),
  ] })),
  { id: 'home-buttons', title: 'Homepage buttons', fields: [
    f('artists_cta_label', 'Artists button label', 'text', 'More for artists →'), f('artists_cta_url', 'Artists destination', 'link', '/artists'),
    f('listeners_cta_label', 'Listeners button label', 'text', 'Join the waitlist'), f('listeners_cta_url', 'Listeners destination', 'link', '/listeners'),
    f('founding_cta_url', 'Founding destination', 'link', '/founding-artists'), f('support_home_cta_url', 'Support destination', 'link', '/support'),
  ] },
  { id: 'pages', title: 'Pages and footer', fields: [
    f('about_title', 'About page title', 'text', 'About Alon'), f('about_subtitle', 'About page subtitle', 'area', ''),
    f('about_body', 'About page', 'area', ''), f('artist_benefits', 'Artist benefits (For Artists page)', 'lines', ''), f('founding_benefits', 'Founding Artist benefits', 'lines', ''),
    f('contact_email', 'Contact email', 'text', ''), f('contact_info', 'Other contact info', 'area', ''), f('supporter_info', 'Supporter program info (waitlist page)', 'area', ''),
    f('footer_text', 'Footer text', 'area', '')] },
]
export const IMAGE_SLOTS: [string, string][] = [['hero', 'Hero'], ['why', 'Why Alon exists'], ['mission', 'Mission'], ['artists', 'For artists'], ['listeners', 'For listeners'], ['founding', 'Founding Artists'], ['behind', 'Behind Alon'], ['support', 'Support Alon page'], ['about', 'About page'], ['updates', 'Development Updates page']]
export const c = (s: Record<string, any>, key: string): string => {
  if (typeof s[key] === 'string' && s[key].trim()) return modernFoundingCopy(s[key])
  for (const sec of SECTIONS) { const fd = sec.fields.find(x => x.key === key); if (fd) return fd.def }
  return ''
}
export const visible = (s: Record<string, any>, key?: string) => !key || s[key] !== false
export const pairs = (v: string) => v.split('\n').map(l => l.split('|').map(x => x.trim())).filter(p => p[0])
export function validHref(value: unknown, mail = false): value is string {
  if (typeof value !== 'string' || /[\s\\\u0000-\u001f\u007f]/.test(value)) return false
  if (/^\/(?!\/)/.test(value)) return true
  if (mail && /^mailto:[^@]+@[^@]+$/i.test(value)) return true
  if (!value.startsWith('https://')) return false
  try { return Boolean(new URL(value).hostname) } catch { return false }
}
export const safeHref = (u: string) => validHref(u) ? u : '/'
export const linksFor = (s: Record<string, any>, key: string) => pairs(c(s, key)).filter(p => validHref(p[1]))
export const HOME_GROUPS = ['hero', 'why', 'artists', 'founding', 'philosophy', 'roadmap', 'behind']
export function homeOrder(value: unknown) {
  const ids = typeof value === 'string' ? value.split(' ').filter(id => HOME_GROUPS.includes(id)) : []
  return [...new Set([...ids, ...HOME_GROUPS])]
}

// Translate legacy public copy when read, including historical CMS revisions.
export function modernFoundingCopy(value: string) {
  return value
    .replace(/100 Artists\. One Movement\.\s*/gi, '')
    .replace(/one of the first 100 Founding Artists/gi, 'a Founding Artist')
    .replace(/the first 100 artists/gi, 'artists who join during the founding period')
    .replace(/(?:The )?Founding 100\b/gi, 'Founding Artists')
    .replace(/\/founding-100\b/gi, '/founding-artists')
    .replace(/Applications are reviewed manually; submitting does not guarantee a spot\./gi, 'Applications are reviewed manually before approval.')
}
