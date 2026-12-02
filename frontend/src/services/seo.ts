import { useEffect } from 'react'

/**
 * What a page says about itself to a search engine or a link preview.
 *
 * `index.html` carries the values for the home page, which is what a crawler
 * that does not run JavaScript reads. Every other route overrides them here
 * once it renders, and puts them back when it unmounts, so navigating from a
 * legal page to the application never leaves a stale title or a stray
 * `noindex` behind.
 */

/** The public address, without a trailing slash. Set at build time. */
export const SITE_URL = (
  (import.meta.env.VITE_SITE_URL as string | undefined)?.trim() ||
  'https://campaignmailer.nagoloum.dev'
).replace(/\/+$/, '')

export const SITE_NAME = 'Campaign Mailer'

interface PageMeta {
  title: string
  description?: string
  /** Path of the page, for the canonical link. Omit on a page kept out of the index. */
  path?: string
  /** `false` keeps the page out of search results. Default `true`. */
  index?: boolean
}

function metaTag(selector: string, create: () => HTMLElement): HTMLElement {
  let element = document.head.querySelector<HTMLElement>(selector)
  if (!element) {
    element = create()
    document.head.append(element)
  }
  return element
}

function nameMeta(name: string): HTMLMetaElement {
  return metaTag(`meta[name="${name}"]`, () => {
    const meta = document.createElement('meta')
    meta.name = name
    return meta
  }) as HTMLMetaElement
}

function propertyMeta(property: string): HTMLMetaElement {
  return metaTag(`meta[property="${property}"]`, () => {
    const meta = document.createElement('meta')
    meta.setAttribute('property', property)
    return meta
  }) as HTMLMetaElement
}

function canonicalLink(): HTMLLinkElement {
  return metaTag('link[rel="canonical"]', () => {
    const link = document.createElement('link')
    link.rel = 'canonical'
    return link
  }) as HTMLLinkElement
}

export function usePageMeta({ title, description, path, index = true }: PageMeta) {
  useEffect(() => {
    const robots = nameMeta('robots')
    const desc = nameMeta('description')
    const canonical = canonicalLink()
    const ogTitle = propertyMeta('og:title')
    const ogDescription = propertyMeta('og:description')
    const ogUrl = propertyMeta('og:url')

    const before = {
      title: document.title,
      robots: robots.content,
      description: desc.content,
      canonical: canonical.href,
      ogTitle: ogTitle.content,
      ogDescription: ogDescription.content,
      ogUrl: ogUrl.content,
    }

    document.title = title
    ogTitle.content = title
    robots.content = index ? 'index, follow' : 'noindex, nofollow'

    if (description) {
      desc.content = description
      ogDescription.content = description
    }

    if (index && path !== undefined) {
      const url = `${SITE_URL}${path === '/' ? '/' : path}`
      canonical.href = url
      ogUrl.content = url
    } else {
      // A page kept out of the index names no canonical: pointing it at the
      // home page would tell the engine the two are the same document.
      canonical.removeAttribute('href')
    }

    return () => {
      document.title = before.title
      robots.content = before.robots
      desc.content = before.description
      ogTitle.content = before.ogTitle
      ogDescription.content = before.ogDescription
      ogUrl.content = before.ogUrl
      if (before.canonical) canonical.href = before.canonical
    }
  }, [title, description, path, index])
}
