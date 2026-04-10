// pages/api/scrape-page.js
// Fetches and parses landing page server-side.
// Smart fallback: static first, Firecrawl only if needed.

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { url } = req.body
  if (!url) return res.status(400).json({ error: 'URL required' })

  const fullUrl = url.startsWith('http') ? url : `https://${url}`

  try {
    // Attempt 1: direct fetch (server-side, no CORS issues)
    const staticResult = await fetchStatic(fullUrl)

    // Check if static fetch gave us enough
    const isAdequate = staticResult.h1?.length > 10 || staticResult.metaDesc?.length > 20
    if (isAdequate) {
      return res.status(200).json({ success: true, data: { ...staticResult, fetchMethod: 'static' } })
    }

    // Attempt 2: Firecrawl for JS-heavy pages (only if needed)
    if (process.env.FIRECRAWL_API_KEY) {
      try {
        const fcResult = await fetchFirecrawl(fullUrl)
        return res.status(200).json({ success: true, data: { ...fcResult, fetchMethod: 'firecrawl' } })
      } catch (fcErr) {
        console.warn('Firecrawl failed, using static result:', fcErr.message)
      }
    }

    // Return static result even if thin, with fetched:false flag
    return res.status(200).json({
      success: true,
      data: { ...staticResult, fetchMethod: 'static_partial', fetched: false }
    })

  } catch (err) {
    console.error('scrape-page error:', err.message)
    return res.status(200).json({
      success: true,
      data: {
        h1: '', h2: '', title: url, metaDesc: '', cta: '', heroPara: '',
        fetched: false, fetchMethod: 'failed', error: err.message
      }
    })
  }
}

async function fetchStatic(url) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 10000)

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; AdMatchBot/1.0)',
        'Accept': 'text/html,application/xhtml+xml',
      }
    })
    clearTimeout(timeout)
    const html = await res.text()
    return parseHtml(html, url)
  } finally {
    clearTimeout(timeout)
  }
}

async function fetchFirecrawl(url) {
  const res = await fetch('https://api.firecrawl.dev/v1/scrape', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${process.env.FIRECRAWL_API_KEY}`,
    },
    body: JSON.stringify({ url, formats: ['html', 'markdown'] })
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data?.error || 'Firecrawl error')
  return parseHtml(data.html || '', url)
}

function parseHtml(html, url) {
  // Server-side HTML parsing without DOMParser (not available in Node)
  function extract(pattern, fallback = '') {
    const m = html.match(pattern)
    return m ? decodeEntities(m[1]?.trim() || '') : fallback
  }

  function decodeEntities(str) {
    return str
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, ' ')
  }

  function stripTags(str) {
    return str.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
  }

  const h1 = stripTags(extract(/<h1[^>]*>([\s\S]*?)<\/h1>/i))
  const h2 = stripTags(extract(/<h2[^>]*>([\s\S]*?)<\/h2>/i))
  const title = extract(/<title[^>]*>([\s\S]*?)<\/title>/i)
  const metaDesc = extract(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)/i)
    || extract(/<meta[^>]*content=["']([^"']*?)["'][^>]*name=["']description["']/i)

  // CTA: find first button-like element with short text
  let cta = ''
  const ctaPatterns = [
    /<button[^>]*>([\s\S]*?)<\/button>/gi,
    /<a[^>]*class=["'][^"']*btn[^"']*["'][^>]*>([\s\S]*?)<\/a>/gi,
    /<a[^>]*class=["'][^"']*cta[^"']*["'][^>]*>([\s\S]*?)<\/a>/gi,
  ]
  for (const pattern of ctaPatterns) {
    const matches = [...html.matchAll(pattern)]
    const found = matches
      .map(m => stripTags(m[1]))
      .find(t => t.length > 1 && t.length < 55)
    if (found) { cta = found; break }
  }

  // Hero paragraph: first paragraph in hero/header area
  const heroPara = stripTags(
    extract(/<(?:section|div|header)[^>]*class=["'][^"']*hero[^"']*["'][^>]*>[\s\S]*?<p[^>]*>([\s\S]*?)<\/p>/i)
    || extract(/<header[^>]*>[\s\S]*?<p[^>]*>([\s\S]*?)<\/p>/i)
    || extract(/<p[^>]*>([\s\S]{40,300}?)<\/p>/i)
  ).slice(0, 300)

  const fetched = !!(h1 || h2 || metaDesc)

  return { h1, h2, title, metaDesc, cta, heroPara, fetched }
}
