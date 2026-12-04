import { allowed } from './consent'
export const isEmail = (s: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s) && s.length <= 254
export const isHttps = (s: string) => { try { return new URL(s).protocol === 'https:' && s.length <= 300 } catch { return false } }
export const CURRENCIES = ['PHP', 'USD', 'EUR', 'GBP', 'AUD', 'CAD', 'JPY', 'SGD', 'HKD']
export const PLATFORMS: Record<string, { name: string; hosts: string[] }> = {
  instagram: { name: 'Instagram', hosts: ['instagram.com'] }, tiktok: { name: 'TikTok', hosts: ['tiktok.com'] },
  discord: { name: 'Discord', hosts: ['discord.gg', 'discord.com', 'discordapp.com'] }, facebook: { name: 'Facebook', hosts: ['facebook.com', 'fb.com', 'fb.me'] },
  youtube: { name: 'YouTube', hosts: ['youtube.com', 'youtu.be'] }, spotify: { name: 'Spotify', hosts: ['spotify.com'] },
  x: { name: 'X', hosts: ['x.com', 'twitter.com'] }, custom: { name: 'Custom link', hosts: [] } }
/** Returns an error string, or null if the URL fits the platform. */
export function checkSocial(platform: string, url: string): string | null {
  if (!isHttps(url)) return 'URL must start with https://'
  const p = PLATFORMS[platform]; if (!p) return 'Unknown platform'
  if (!p.hosts.length) return null
  const u = new URL(url), h = u.hostname.replace(/^www\./, '')
  if (!p.hosts.some(x => h === x || h.endsWith('.' + x))) return `URL doesn't look like a ${p.name} link`
  if (platform === 'discord' && h !== 'discord.gg' && !u.pathname.startsWith('/invite/')) return 'Use a Discord invite link (discord.gg/… or discord.com/invite/…)'
  return null
}
export function csvCell(v: unknown) {
  let s = v == null ? '' : Array.isArray(v) ? v.join('; ') : String(v)
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s // formula-injection guard
  return '"' + s.replace(/"/g, '""') + '"'
}
export function downloadCsv(name: string, rows: Record<string, unknown>[]) {
  if (!rows.length) return
  const cols = Object.keys(rows[0])
  const body = [cols.join(','), ...rows.map(r => cols.map(c => csvCell(r[c])).join(','))].join('\r\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(['﻿' + body], { type: 'text/csv;charset=utf-8' }))
  a.download = `${name}-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); URL.revokeObjectURL(a.href)
}
export function getUtm() {
  if (!allowed('analytics')) return { referral: null, utm: null }
  const q = new URLSearchParams(location.search), g = (k: string) => (q.get(k) ?? '').slice(0, 100) || null
  const utm = Object.fromEntries(['utm_source', 'utm_medium', 'utm_campaign', 'ref'].map(k => [k, g(k)]).filter(([, v]) => v))
  return { referral: g('utm_source') ?? g('ref'), utm: Object.keys(utm).length ? utm : null }
}
export const lines = (v: unknown): string[] => (typeof v === 'string' ? v.split('\n').map(x => x.trim()).filter(Boolean) : [])
export const dbError = (e: { code?: string; message: string }) =>
  e.code === '23505' ? 'This email is already registered.' : e.code === '42501' ? 'Submissions are currently closed.' : e.message
/** Shared PayPal payment link used by every fundraising campaign (admin can change it under Fundraising). */
export const DEFAULT_PAYPAL_URL = 'https://www.paypal.com/ncp/payment/XKW9ALYSFWPW6'
export const PAYPAL_RE = /^https:\/\/(www\.)?(paypal\.com|paypal\.me)\//
