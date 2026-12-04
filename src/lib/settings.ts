import { log, supabase } from './supabase'
export async function loadAdminSettings(): Promise<Record<string, any>> {
  const { data } = await supabase.from('site_settings').select('key,value')
  return Object.fromEntries((data ?? []).map((r: any) => [r.key, r.value]))
}
/** Upserts non-null values; deletes keys set to null/'' so public defaults apply. Validation is also enforced by a DB trigger. */
export async function saveSettings(vals: Record<string, any>): Promise<string | null> {
  const set = Object.entries(vals).filter(([, v]) => v !== null && v !== '').map(([key, value]) => ({ key, value, is_public: true }))
  const del = Object.entries(vals).filter(([, v]) => v === null || v === '').map(([k]) => k)
  if (set.length) { const { error } = await supabase.from('site_settings').upsert(set, { onConflict: 'key' }); if (error) return error.message }
  if (del.length) { const { error } = await supabase.from('site_settings').delete().in('key', del); if (error) return error.message }
  log('settings saved', { keys: Object.keys(vals) }); return null
}
