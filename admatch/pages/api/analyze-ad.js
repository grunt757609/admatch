// pages/api/analyze-ad.js
// Server-side only. ANTHROPIC_API_KEY never reaches the browser.

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { imageBase64, imageMime, adText } = req.body

  if (!imageBase64 && !adText) {
    return res.status(400).json({ error: 'Provide imageBase64 or adText' })
  }

  const schema = `{
  "headline": "",
  "subheadline": "",
  "cta_text": "",
  "offer": "",
  "tone_descriptors": [""],
  "sentence_rhythm": "punchy|direct|considered",
  "power_words": [""],
  "verbal_anchors": ["exact phrases from ad"],
  "ad_type": "direct_offer|problem_solution|social_proof|comparison|urgency|retargeting|b2b|awareness",
  "funnel_stage": "awareness|consideration|conversion|re-engagement",
  "language": "en",
  "color_primary": "#hex",
  "confidence": {
    "headline": 0.95,
    "cta_text": 0.9,
    "offer": 0.85
  }
}`

  let messages
  if (imageBase64) {
    messages = [{
      role: 'user',
      content: [
        {
          type: 'image',
          source: { type: 'base64', media_type: imageMime || 'image/jpeg', data: imageBase64 }
        },
        {
          type: 'text',
          text: `Analyze this ad creative carefully. Read every visible word precisely.
Return ONLY valid JSON matching this schema exactly — no markdown, no backticks, no explanation:
${schema}

Confidence scoring: 0.9+ for clearly legible text, 0.6-0.8 for partially visible or stylized fonts, 0.3-0.5 for guessed or inferred. Be honest about confidence.`
        }
      ]
    }]
  } else {
    messages = [{
      role: 'user',
      content: `Analyze this ad copy carefully. Extract all elements precisely.

AD COPY:
"${adText}"

Return ONLY valid JSON matching this schema — no markdown, no backticks:
${schema}`
    }]
  }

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
        max_tokens: 1000,
        system: 'Expert ad analyst. Read every word carefully. Return only valid JSON with no markdown or extra text. Confidence scores reflect how clearly each element is evidenced in the creative.',
        messages,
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
      else throw new Error('Could not parse JSON from model response')
    }

    return res.status(200).json({ success: true, data: parsed })
  } catch (err) {
    console.error('analyze-ad error:', err.message)
    return res.status(500).json({ error: err.message })
  }
}
