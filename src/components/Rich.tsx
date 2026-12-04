import { Fragment, ReactNode } from 'react'
import { validHref } from '../lib/content'
import { Link } from 'react-router-dom'
// Lightweight formatting stored as plain text (Markdown subset): blank line = paragraph, newline = line break,
// "# ", "## ", "### " headings, "- " bullets, "1. " numbered, **bold**, *italic*, [text](https://… | /path | mailto:…).
// Rendered as React elements (never raw HTML), so content cannot inject scripts. Unsafe link targets render as plain text.
// Bold **x**, underline __x__, italic *x*, link [t](u). No lookbehind (old Safari). A fresh regex per call: the previous shared
// global regex had its lastIndex reset by recursive calls, which corrupted nested formatting (e.g. **bold *italic***).
const INLINE_SRC = '\\*\\*(.+?)\\*\\*|__(.+?)__|\\*(?!\\s)([^*]+?)\\*|\\[([^\\]]+)\\]\\(([^)\\s]+)\\)'
function inline(s: string): ReactNode[] {
  const re = new RegExp(INLINE_SRC, 'g'), out: ReactNode[] = []; let last = 0, k = 0, m: RegExpExecArray | null
  while ((m = re.exec(s))) {
    if (m.index > last) out.push(s.slice(last, m.index))
    if (m[1] != null) out.push(<strong key={k++}>{inline(m[1])}</strong>)
    else if (m[2] != null) out.push(<u key={k++}>{inline(m[2])}</u>)
    else if (m[3] != null) out.push(<em key={k++}>{inline(m[3])}</em>)
    else if (!validHref(m[5], true)) out.push(m[4])
    else if (m[5].startsWith('/')) out.push(<Link key={k++} to={m[5]} className="text-sand underline">{m[4]}</Link>)
    else out.push(<a key={k++} href={m[5]} className="text-sand underline" target={m[5].startsWith('https') ? '_blank' : undefined} rel="noopener noreferrer">{m[4]}</a>)
    last = m.index + m[0].length
  }
  if (last < s.length) out.push(s.slice(last)); return out
}
const lineBreaks = (ls: string[]) => ls.map((l, i) => <Fragment key={i}>{i > 0 && <br/>}{inline(l)}</Fragment>)
export function Rich({ text, className = '' }: { text?: string | null; className?: string }) {
  if (!text) return null
  const L = String(text).replace(/\r\n?/g, '\n').split('\n'), B: ReactNode[] = []; let i = 0, key = 0
  while (i < L.length) {
    const t = L[i]
    if (!t.trim()) { let n = 0; while (i < L.length && !L[i].trim()) { n++; i++ } if (n > 1 && B.length && i < L.length) B.push(<div key={key++} style={{ height: (n - 1) * 1.25 + 'rem' }} aria-hidden="true"/>); continue }
    const h = /^(#{1,3})\s+(.*)$/.exec(t)
    if (h) { const c = ['text-2xl font-bold text-sand', 'text-xl font-bold text-sand', 'text-lg font-semibold text-sand'][h[1].length - 1]; B.push(<p key={key++} role="heading" aria-level={h[1].length + 2} className={c}>{inline(h[2])}</p>); i++; continue }
    const ul = /^\s*[-•]\s+/, ol = /^\s*\d+[.)]\s+/
    if (ul.test(t) || ol.test(t)) { const re = ul.test(t) ? ul : ol, items: string[] = []
      while (i < L.length && re.test(L[i])) items.push(L[i++].replace(re, ''))
      const li = items.map((x, j) => <li key={j}>{inline(x)}</li>); B.push(re === ul ? <ul key={key++} className="list-disc pl-5 space-y-1">{li}</ul> : <ol key={key++} className="list-decimal pl-5 space-y-1">{li}</ol>); continue }
    const para: string[] = []
    while (i < L.length && L[i].trim() && !/^(#{1,3})\s+(.*)$/.test(L[i]) && !ul.test(L[i]) && !ol.test(L[i])) para.push(L[i++])
    B.push(<p key={key++}>{lineBreaks(para)}</p>)
  }
  return <div className={`space-y-4 ${className}`}>{B}</div>
}
