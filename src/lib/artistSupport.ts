export const PROVIDERS = {
  gcash: 'GCash',
  maya: 'Maya',
  paypal: 'PayPal',
  kofi: 'Ko-fi',
  buymeacoffee: 'Buy Me a Coffee',
  other: 'External support page',
} as const
export type Provider = keyof typeof PROVIDERS
export type SupportMethod = { id: string; provider: Provider; url: string | null; qr: string | null }
export const isQrProvider = (provider: Provider) => provider === 'gcash' || provider === 'maya'
export const qrSource = (png: string) => 'data:image/png;base64,' + png

const PAYPAL = /^(www\.)?(paypal\.me\/[a-z0-9_-]+\/?|paypal\.com\/(ncp\/payment\/[a-z0-9]+\/?|paypalme\/[a-z0-9_-]+\/?|donate\/\?hosted_button_id=[a-z0-9]+))$/i
const KOFI = /^(www\.)?ko-fi\.com\/[a-z0-9_-]+\/?$/i
const COFFEE = /^(www\.)?buymeacoffee\.com\/[a-z0-9_-]+\/?$/i
export function validSupportUrl(provider: Provider, url: string) {
  if (url.length > 500 || /[\s\\\u0000-\u001f\u007f]/.test(url) ||
    !/^https:\/\/([a-zA-Z0-9][a-zA-Z0-9-]*\.)+[a-zA-Z]{2,63}(\/[^#]*)?$/.test(url)) return false
  let hostname: string
  try { hostname = new URL(url).hostname } catch { return false }
  if (/\.(local|localhost|internal|test|invalid|example)$/i.test(hostname)) return false
  const address = url.slice(8)
  if (provider === 'paypal') return PAYPAL.test(address)
  if (provider === 'kofi') return KOFI.test(address)
  if (provider === 'buymeacoffee') return COFFEE.test(address)
  return provider === 'other' && !/(^|\.)(paypal\.com|paypal\.me|ko-fi\.com|buymeacoffee\.com)$/i.test(hostname)
}
