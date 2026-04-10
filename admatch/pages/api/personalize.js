// pages/api/personalize.js
// Generates personalized copy server-side and runs deterministic validation.
// Key never reaches the browser.

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { adData, pageData } = req.body
  if (!adData || !pageData) return res.status(400).json({ error: 'adData and pageData required' })

  const rhythmGuide = {
    punchy: 'SHORT sentences — under 6 words each. Fragments are fine. Like ad copy.',
    direct: 'MEDIUM sentences — 6–10 words. Clear and confident. No fluff.',
    considered: 'LONGER sentences — 10+ words. Educational, thorough, professional.',
  }

  const prompt = `AD ANALYSIS:
Type: ${adData.ad_type?.replace(/_/g, ' ')}
Headline: ${adData.headline}
Subheadline: ${adData.subheadline || 'none'}
Offer: ${adData.offer || 'none'}
CTA: ${adData.cta_text}
Tone descriptors: ${(adData.tone_descriptors || []).join(', ')}
Power words: ${(adData.power_words || []).join(', ')}
Verbal anchors (use verbatim): ${(adData.verbal_anchors || []).join(' | ')}
Sentence rhythm: ${adData.sentence_rhythm} — ${rhythmGuide[adData.sentence_rhythm] || rhythmGuide.direct}
Funnel stage: ${adData.funnel_stage}

LANDING PAGE CONTENT:
H1: ${pageData.h1 || 'not found'}
H2: ${pageData.h2 || 'not found'}
Meta description: ${pageData.metaDesc || 'not found'}
Current CTA: ${pageData.cta || 'not found'}
Hero paragraph: ${pageData.heroPara || 'not found'}
Page fetched: ${pageData.fetched ? 'yes' : 'partial — may be missing content'}

TASK:
The visitor just clicked an ad promising "${adData.offer || adData.headline}".
Personalize the landing page so the first thing they see fulfills that exact promise.

Return ONLY valid JSON — no markdown, no backticks, no explanation:
{
  "variationA": {
    "heroHeadline": "",
    "subheadline": "",
    "ctaText": "",
    "heroParagraph": "",
    "approach": "one sentence describing this variation's angle"
  },
  "variationB": {
    "heroHeadline": "",
    "subheadline": "",
    "ctaText": "",
    "heroParagraph": "",
    "approach": "one sentence describing this variation's angle"
  },
  "rationale": {
    "heroHeadline": "why this specific change",
    "subheadline": "why this specific change",
    "ctaText": "why this specific change",
    "heroParagraph": "why this specific change"
  },
  "structuralFlags": [],
  "changes": ["change 1", "change 2", "change 3"]
}

HARD RULES — violations make the output useless:
1. Variation A: built tightly around ad's exact language and verbal anchors
2. Variation B: same strategic goal, genuinely different angle and phrasing — not synonyms
3. CTA action verb MUST match the ad CTA verb exactly (ad says: "${adData.cta_text}")
4. Sentence rhythm MUST match: ${adData.sentence_rhythm} — ${rhythmGuide[adData.sentence_rhythm] || rhythmGuide.direct}
5. NEVER invent specifics not in source material — no numbers, percentages, product names, or timeframes unless they appear above
6. Use INSUFFICIENT_DATA for any field you cannot write without fabricating facts
7. BANNED phrases: "discover", "unlock", "revolutionize", "seamlessly", "leverage", "journey", "transform your", "take your X to the next level"
8. Write in the brand's own voice — mirror power words: ${(adData.power_words || []).join(', ') || 'from the ad'}
9. If the page already matches the ad well (score would be >85), say so in structuralFlags and make minimal changes`

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 2000,
        system: 'Expert CRO copywriter. Return ONLY valid JSON. No markdown. Match brand voice from the ad precisely. Never invent claims not in the source material.',
        messages: [{ role: 'user', content: prompt }],
      }),
    })

    const data = await response.json()
    if (!response.ok) throw new Error(data?.error?.message || `Anthropic error ${response.status}`)

    const raw = data.content[0].text
    let parsed
    try {
      parsed = JSON.parse(raw.replace(/```json\n?|```\n?/g, '').trim())
    } catch {
      const match = raw.match(/\{[\s\S]*\}/)
      if (match) parsed = JSON.parse(match[0])
      else throw new Error('Could not parse JSON from response')
    }

    // Run deterministic validator — no AI involved
    const score = computeMatchScore(adData, parsed.variationA)
    const flags = detectInventedClaims(adData, pageData, parsed.variationA)

    return res.status(200).json({
      success: true,
      data: { ...parsed, matchScore: score, inventionFlags: flags }
    })

  } catch (err) {
    console.error('personalize error:', err.message)
    return res.status(500).json({ error: err.message })
  }
}

// ─── DETERMINISTIC VALIDATOR ──────────────────────────────────────────────────
// No LLM involved. Honest score.

function computeMatchScore(adData, variationA) {
  if (!variationA) return 0
  let score = 0
  const outputText = JSON.stringify(variationA).toLowerCase()

  // 1. Anchor presence (30 pts)
  const anchors = (adData.verbal_anchors || []).filter(a => a && a.length > 3)
  if (anchors.length > 0) {
    const found = anchors.filter(a => outputText.includes(a.toLowerCase().slice(0, 15)))
    score += Math.round((found.length / anchors.length) * 30)
  } else {
    score += 18 // partial credit when no anchors detected
  }

  // 2. CTA verb match (20 pts)
  const adVerb = (adData.cta_text || '').split(' ')[0].toLowerCase().replace(/[^a-z]/g, '')
  const outCta = (variationA.ctaText || '').toLowerCase()
  if (adVerb && outCta.includes(adVerb)) score += 20
  else if (outCta.length > 0) score += 8

  // 3. Reading simplicity (15 pts) — avg word length proxy
  const words = (variationA.heroHeadline || '').split(' ').filter(Boolean)
  if (words.length > 0) {
    const avgWordLen = words.reduce((a, w) => a + w.replace(/[^a-z]/gi, '').length, 0) / words.length
    score += avgWordLen < 4.5 ? 15 : avgWordLen < 5.5 ? 11 : avgWordLen < 6.5 ? 7 : 3
  }

  // 4. Rhythm match (10 pts)
  const rhythm = adData.sentence_rhythm || 'direct'
  const headlineWords = words.length
  if (rhythm === 'punchy' && headlineWords <= 6) score += 10
  else if (rhythm === 'direct' && headlineWords >= 4 && headlineWords <= 12) score += 10
  else if (rhythm === 'considered' && headlineWords >= 8) score += 10
  else score += 4

  // 5. No INSUFFICIENT_DATA (25 pts)
  const hasInsufficient = JSON.stringify(variationA).includes('INSUFFICIENT_DATA')
  score += hasInsufficient ? 14 : 25

  return Math.min(100, Math.max(0, score))
}

function detectInventedClaims(adData, pageData, variationA) {
  if (!variationA) return []
  const flags = []
  const sourceText = [
    adData.headline, adData.offer, adData.cta_text,
    ...(adData.verbal_anchors || []),
    pageData.h1, pageData.h2, pageData.metaDesc, pageData.heroPara
  ].filter(Boolean).join(' ').toLowerCase()

  const outputText = JSON.stringify(variationA)

  // Check for invented percentages and numbers
  const numbers = outputText.match(/\d+[\.\d]*\s*%|\$\d+|\d+x\b|\d+\s*(?:days?|weeks?|hours?|minutes?)/gi) || []
  for (const num of numbers) {
    const clean = num.toLowerCase().replace(/[^a-z0-9]/g, '')
    // Check if this number-pattern appears in source
    const inSource = sourceText.match(new RegExp(clean.slice(0, 6), 'i'))
    if (!inSource) {
      flags.push(`Unverified claim: "${num}" — not found in ad or page. Verify before publishing.`)
    }
  }

  return [...new Set(flags)] // deduplicate
}
