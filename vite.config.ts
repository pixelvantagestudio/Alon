import { writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { PUBLIC_PAGES, SITE_ORIGIN, pageTitle } from './src/lib/site'

function isPublicKey(key: string) {
  if (/^sb_publishable_[\w-]+$/.test(key)) return true
  const parts = key.split('.')
  if (parts.length !== 3 || parts.some(part => !/^[\w-]+$/.test(part))) return false
  try { return JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')).role === 'anon' }
  catch { return false }
}

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, char => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]!
))

function metadata(path: string) {
  const page = PUBLIC_PAGES[path]
  const title = escapeHtml(pageTitle(path, page.title))
  const description = escapeHtml(page.description)
  const canonical = SITE_ORIGIN + path
  return [
    '<!-- page-metadata:start -->', `<title>${title}</title>`,
    `<meta name="description" content="${description}">`,
    `<link rel="canonical" href="${canonical}">`,
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="Alon">',
    '<meta property="og:locale" content="en_PH">',
    `<meta property="og:title" content="${title}">`,
    `<meta property="og:description" content="${description}">`,
    `<meta property="og:url" content="${canonical}">`,
    '<!-- page-metadata:end -->',
  ].join('\n')
}

const METADATA = /<!-- page-metadata:start -->[\s\S]*?<!-- page-metadata:end -->/
function pagesMetadata(): Plugin {
  return {
    name: 'alon-pages-metadata',
    transformIndexHtml: html => html.replace(METADATA, metadata('/')),
    async writeBundle(output, bundle) {
      const outputDir = output.dir
      const root = bundle['index.html']
      if (!outputDir || root?.type !== 'asset' || typeof root.source !== 'string' || !METADATA.test(root.source)) {
        throw new Error('Cannot generate Cloudflare Pages metadata from the built index.html')
      }
      const html = root.source
      const paths = Object.keys(PUBLIC_PAGES)
      // Flat .html siblings let Pages serve clean paths without a trailing slash.
      await Promise.all(paths.filter(path => path !== '/').map(path =>
        writeFile(resolve(outputDir, '.' + path + '.html'), html.replace(METADATA, metadata(path))),
      ))
      const urls = paths.map(path => `  <url><loc>${SITE_ORIGIN}${path}</loc></url>`).join('\n')
      await writeFile(resolve(outputDir, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`)
      await writeFile(resolve(outputDir, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`)
    },
  }
}

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const key = env.VITE_SUPABASE_ANON_KEY ?? ''
  if (key && !isPublicKey(key)) {
    throw new Error('VITE_SUPABASE_ANON_KEY accepts only a Supabase publishable or legacy anon key. Keep privileged keys server-side.')
  }
  if (command === 'build') {
    let url: URL | undefined
    try { url = new URL(env.VITE_SUPABASE_URL ?? '') } catch { /* Report one safe configuration error below. */ }
    if (!url || url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash ||
        !key) {
      throw new Error('Set VITE_SUPABASE_URL to the HTTPS project origin and VITE_SUPABASE_ANON_KEY to a publishable or legacy anon key in Cloudflare Pages. Keep privileged keys server-side.')
    }
  }
  return { plugins: [react(), pagesMetadata()] }
})
