import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { HOME_DESCRIPTION, PUBLIC_PAGES, SITE_ORIGIN, pageTitle } from '../lib/site'

export default function PageMetadata() {
  const { pathname } = useLocation()
  useEffect(() => {
    const path = pathname.replace(/\/+$/, '') || '/'
    const page = Object.prototype.hasOwnProperty.call(PUBLIC_PAGES, path) ? PUBLIC_PAGES[path] : undefined
    const title = page ? pageTitle(path, page.title) : 'Alon'
    const description = page?.description ?? HOME_DESCRIPTION
    document.title = title
    for (const [selector, value] of [
      ['meta[name="description"]', description],
      ['meta[property="og:title"]', title],
      ['meta[property="og:description"]', description],
    ]) document.querySelector(selector)?.setAttribute('content', value)

    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    const openGraphUrl = document.querySelector('meta[property="og:url"]')
    if (page) {
      const link = canonical ?? document.createElement('link')
      link.rel = 'canonical'
      link.href = SITE_ORIGIN + path
      if (!canonical) document.head.append(link)
      const og = openGraphUrl ?? document.createElement('meta')
      og.setAttribute('property', 'og:url')
      og.setAttribute('content', link.href)
      if (!openGraphUrl) document.head.append(og)
    } else {
      canonical?.remove()
      openGraphUrl?.remove()
    }
  }, [pathname])
  return null
}
