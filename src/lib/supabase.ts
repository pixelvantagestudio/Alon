import { createClient } from '@supabase/supabase-js'
const url = import.meta.env.VITE_SUPABASE_URL, key = import.meta.env.VITE_SUPABASE_ANON_KEY
export const configured = !!url && !!key
// Placeholders only avoid an import-time crash; App renders <ConfigError/> and never queries when !configured.
export const supabase = createClient(url || 'https://missing-config.invalid', key || 'missing-anon-key')
export type Social = { id: string; platform: string; label: string; url: string; placements: string[]; sort_order: number }
export const PARENT_NAME = 'PixelVantage Studio™'
export async function getSettings(): Promise<Record<string, any>> {
  const { data } = await supabase.from('site_settings').select('key,value').eq('is_public', true)
  return Object.fromEntries((data ?? []).map((r: any) => [r.key, r.value]))
}
export async function getSocials(placement: string): Promise<Social[]> {
  const { data } = await supabase.from('social_links').select('id,platform,label,url,placements,sort_order')
    .eq('is_enabled', true).eq('scope', 'alon').contains('placements', [placement]).order('sort_order')
  return ((data as Social[]) ?? []).filter(s => s.url.startsWith('https://'))
}
// Never pass passwords, tokens or payment details in `detail`; ids/titles only. admin_email is set by a DB trigger.
export const log = (action: string, detail?: object) => { const d: any = detail; void supabase.from('activity_log').insert({ action, detail, record: d?.id ? String(d.id) : d?.title ? String(d.title).slice(0, 120) : null }) }
export { PARENT_URL } from './site'
