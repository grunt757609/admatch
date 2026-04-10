import { useState, useRef, useCallback } from 'react'

// ─── HELPERS ──────────────────────────────────────────────────────────────────

function scoreColor(n) { return n >= 80 ? '#0A7040' : n >= 60 ? '#8A5200' : '#9B2020' }
function scoreBg(n) { return n >= 80 ? '#E6F5EE' : n >= 60 ? '#FFF3DC' : '#FEF0F0' }

// ─── TOP BAR ─────────────────────────────────────────────────────────────────

function TopBar({ right }) {
  return (
    <div className="topbar">
      <div className="topbar-brand">
        <div className="dot" />
        AdMatch
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>{right}</div>
    </div>
  )
}

// ─── INPUT SCREEN ─────────────────────────────────────────────────────────────

function InputScreen({ onRun }) {
  const [adImg, setAdImg] = useState(null)
  const [adMime, setAdMime] = useState('image/jpeg')
  const [adText, setAdText] = useState('')
  const [adTab, setAdTab] = useState('upload')
  const [adUrl, setAdUrl] = useState('')
  const [pageUrl, setPageUrl] = useState('')
  const [drag, setDrag] = useState(false)
  const [err, setErr] = useState('')
  const [fetchingUrl, setFetchingUrl] = useState(false)
  const fileRef = useRef()

  function handleFile(file) {
    if (!file?.type.startsWith('image/')) { setErr('Please upload an image file.'); return }
    const r = new FileReader()
    r.onload = e => { setAdImg(e.target.result); setAdMime(file.type); setErr('') }
    r.readAsDataURL(file)
  }

  async function fetchFromUrl() {
    if (!adUrl.trim()) return
    setFetchingUrl(true)
    try {
      const res = await fetch(`https://api.allorigins.win/raw?url=${encodeURIComponent(adUrl)}`)
      const blob = await res.blob()
      const r = new FileReader()
      r.onload = e => { setAdImg(e.target.result); setAdMime(blob.type || 'image/jpeg'); setErr('') }
      r.readAsDataURL(blob)
    } catch { setErr('Could not fetch image. Try uploading directly.') }
    finally { setFetchingUrl(false) }
  }

  const hasAd = adImg || adText.trim().length > 10
  const canRun = hasAd && pageUrl.trim()

  return (
    <div className="shell">
      <TopBar right={null} />
      <div className="page fade-up">
        <div className="mb-24">
          <div className="label mb-6">Troopod · AI Personalization Agent</div>
          <h1 style={{ fontSize: 24, fontWeight: 600, marginBottom: 8 }}>Match your landing page to your ad</h1>
          <p style={{ fontSize: 14, color: 'var(--text2)', lineHeight: 1.65, maxWidth: 500 }}>
            Upload your ad creative and a landing page URL. The agent extracts the ad&apos;s promise and rewrites key elements to fulfill it — in your brand&apos;s voice, without inventing anything that isn&apos;t there.
          </p>
        </div>

        <div className="input-grid mb-20">
          {/* Ad input */}
          <div>
            <label className="label">01 — Ad creative</label>
            <div className="tabs mb-12">
              {['upload', 'url', 'text'].map(t => (
                <button key={t} className={`tab-btn ${adTab === t ? 'active' : ''}`} onClick={() => setAdTab(t)}>{t}</button>
              ))}
            </div>

            {adTab === 'upload' && (
              adImg ? (
                <div style={{ position: 'relative' }}>
                  <img src={adImg} alt="Ad" style={{ width: '100%', borderRadius: 'var(--r2)', border: '1px solid var(--border)', maxHeight: 200, objectFit: 'contain', background: 'var(--surface2)', display: 'block' }} />
                  <button className="btn btn-ghost sm" style={{ position: 'absolute', top: 8, right: 8 }} onClick={() => setAdImg(null)}>Remove</button>
                </div>
              ) : (
                <div
                  className={`dropzone ${drag ? 'drag' : ''}`}
                  onDrop={e => { e.preventDefault(); setDrag(false); handleFile(e.dataTransfer.files[0]) }}
                  onDragOver={e => { e.preventDefault(); setDrag(true) }}
                  onDragLeave={() => setDrag(false)}
                  onClick={() => fileRef.current.click()}
                >
                  <div className="dropzone-inner">
                    <div style={{ fontSize: 28, opacity: .2 }}>⬆</div>
                    <div style={{ fontSize: 13, color: 'var(--text2)' }}>Drop ad image here or click to upload</div>
                    <div style={{ fontSize: 11, color: 'var(--text3)' }}>PNG · JPG · WEBP</div>
                  </div>
                </div>
              )
            )}

            {adTab === 'url' && (
              <div>
                <input className="input mb-8" placeholder="https://cdn.example.com/ad.jpg" value={adUrl} onChange={e => setAdUrl(e.target.value)} />
                <button className="btn btn-ghost w-full" onClick={fetchFromUrl} disabled={fetchingUrl || !adUrl}>
                  {fetchingUrl ? 'Fetching...' : 'Load image →'}
                </button>
                {adImg && <img src={adImg} alt="Ad preview" style={{ width: '100%', marginTop: 8, borderRadius: 'var(--r)', maxHeight: 120, objectFit: 'contain', background: 'var(--surface2)' }} />}
              </div>
            )}

            {adTab === 'text' && (
              <textarea className="input" rows={6} placeholder="Paste your ad copy here — headline, body text, CTA, offer..." value={adText} onChange={e => setAdText(e.target.value)} />
            )}

            <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => handleFile(e.target.files[0])} />
          </div>

          {/* Page input */}
          <div>
            <label className="label">02 — Landing page URL</label>
            <input
              className="input mb-8"
              placeholder="https://yourpage.com/campaign"
              value={pageUrl}
              onChange={e => setPageUrl(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && canRun && onRun({ adImg, adMime, adText, adTab, pageUrl })}
            />
            <p className="text-xs text-faint mb-16">Must be publicly accessible — not behind login or authentication.</p>

            <div className="card sm" style={{ background: 'var(--surface2)' }}>
              <div className="card-label">Pipeline</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                {[
                  ['01', 'Ad decoded for promise, tone, and voice'],
                  ['02', 'Page fetched and audited server-side'],
                  ['03', 'Copy rewritten to fulfill the ad\'s promise'],
                  ['04', 'Match score computed — deterministic, not AI-graded'],
                ].map(([n, t]) => (
                  <div key={n} style={{ display: 'flex', gap: 10, fontSize: 12, color: 'var(--text2)' }}>
                    <span style={{ color: 'var(--accent)', fontFamily: 'var(--mono)', flexShrink: 0 }}>{n}</span>{t}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {err && <div className="flag amber mb-12">{err}</div>}
        <button className="btn btn-primary" disabled={!canRun} onClick={() => onRun({ adImg, adMime, adText, adTab, pageUrl })}>
          Run personalization →
        </button>
      </div>
    </div>
  )
}

// ─── PROCESSING SCREEN ────────────────────────────────────────────────────────

function ProcStep({ done, active, label, sub }) {
  return (
    <div className="proc-step">
      <div className={`proc-dot ${done ? 'done' : active ? 'active' : 'wait'}`}>
        {done ? '✓' : active ? <div className="spinner" /> : null}
      </div>
      <div style={{ paddingTop: 2 }}>
        <div style={{ fontSize: 13, fontWeight: 500, color: done || active ? 'var(--text)' : 'var(--text3)' }}>{label}</div>
        <div style={{ fontSize: 11, color: 'var(--text3)', fontFamily: 'var(--mono)' }}>{sub}</div>
      </div>
    </div>
  )
}

function ProcessingScreen({ state }) {
  const { adDone, pageDone, adData, pageData, currentStep } = state
  return (
    <div className="shell">
      <TopBar right={null} />
      <div className="page fade-up" style={{ maxWidth: 640 }}>
        <div className="label mb-6">Pipeline running</div>
        <h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 24 }}>Analyzing your ad and page</h2>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
          <div className="card sm">
            <div className="card-label">Ad creative</div>
            <div className="proc-track">
              <ProcStep done={adDone} active={!adDone} label="Reading creative" sub="Claude Vision" />
              <ProcStep done={adDone} active={false} label="Extracting brand DNA" sub="Tone, anchors, rhythm" />
              <ProcStep done={adDone} active={false} label="Scoring confidence" sub="Per-field check" />
            </div>
            {adData && (
              <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                {adData.headline && <div style={{ fontSize: 12, fontWeight: 500, marginBottom: 6 }}>&ldquo;{adData.headline}&rdquo;</div>}
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {adData.ad_type && <span className="tag blue">{adData.ad_type.replace(/_/g, ' ')}</span>}
                  {adData.sentence_rhythm && <span className="tag gray">{adData.sentence_rhythm}</span>}
                </div>
              </div>
            )}
          </div>

          <div className="card sm">
            <div className="card-label">Landing page</div>
            <div className="proc-track">
              <ProcStep done={pageDone} active={!pageDone} label="Fetching page" sub="Smart static-first" />
              <ProcStep done={pageDone} active={false} label="Parsing elements" sub="H1, CTA, meta, hero" />
              <ProcStep done={pageDone} active={false} label="Gap analysis" sub="vs. ad promise" />
            </div>
            {pageData && (
              <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                {pageData.h1
                  ? <div style={{ fontSize: 12, fontWeight: 500, marginBottom: 6 }}>&ldquo;{pageData.h1.slice(0, 55)}{pageData.h1.length > 55 ? '…' : ''}&rdquo;</div>
                  : <div style={{ fontSize: 12, color: 'var(--text3)', fontStyle: 'italic', marginBottom: 6 }}>H1 not detected</div>
                }
                <span className={`tag ${pageData.fetched ? 'green' : 'amber'}`}>{pageData.fetched ? 'Page read' : 'Partial read'}</span>
              </div>
            )}
          </div>
        </div>

        {adDone && pageDone && (
          <div className="card sm" style={{ textAlign: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: 13, color: 'var(--text2)' }}>
              <div className="spinner" style={{ borderColor: 'rgba(0,0,0,.15)', borderTopColor: 'var(--accent)' }} />
              {currentStep === 'personalize' ? 'Generating personalized copy...' : currentStep === 'validate' ? 'Validating output...' : 'Almost ready...'}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── CONFIRM SCREEN ───────────────────────────────────────────────────────────

function ConfirmScreen({ fields, adData, onConfirm }) {
  const labels = { headline: 'Main headline', cta_text: 'CTA button text', offer: 'Offer or promotion' }
  const [vals, setVals] = useState(() => {
    const v = {}
    fields.forEach(f => { v[f] = adData[f] || '' })
    return v
  })
  return (
    <div className="shell">
      <TopBar right={null} />
      <div className="page fade-up" style={{ maxWidth: 480 }}>
        <div className="label mb-6">Quick verification</div>
        <h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 8 }}>We want to confirm a few things</h2>
        <p style={{ fontSize: 13, color: 'var(--text2)', lineHeight: 1.65, marginBottom: 24 }}>
          We weren&apos;t fully confident reading these elements from your ad. Correct anything that looks wrong — takes 15 seconds and makes all downstream copy significantly more accurate.
        </p>
        <div className="card mb-20">
          {fields.map(f => (
            <div key={f} style={{ marginBottom: 16 }}>
              <label className="label">{labels[f] || f}</label>
              <input className="input" value={vals[f]} onChange={e => setVals(v => ({ ...v, [f]: e.target.value }))} placeholder={`What does the ${labels[f] || f} say?`} />
            </div>
          ))}
        </div>
        <button className="btn btn-primary" onClick={() => onConfirm(vals)}>Looks right, continue →</button>
      </div>
    </div>
  )
}

// ─── RESULTS SCREEN ───────────────────────────────────────────────────────────

function ResultsScreen({ results, adImg, onNew }) {
  const { adData, pageData, parsed, score, domain } = results
  const [view, setView] = useState('after')
  const [varChoice, setVarChoice] = useState('A')
  const [showPreview, setShowPreview] = useState(false)
  const [expandedRationale, setExpandedRationale] = useState({})
  const [copied, setCopied] = useState(false)

  const vari = varChoice === 'A' ? parsed.variationA : parsed.variationB

  const elements = [
    { key: 'heroHeadline', label: 'Hero headline · H1', orig: pageData.h1, pers: vari?.heroHeadline, type: 'headline' },
    { key: 'subheadline', label: 'Subheadline · H2', orig: pageData.h2, pers: vari?.subheadline, type: 'normal' },
    { key: 'ctaText', label: 'Primary CTA', orig: pageData.cta, pers: vari?.ctaText, type: 'cta' },
    { key: 'heroParagraph', label: 'Hero paragraph', orig: pageData.heroPara, pers: vari?.heroParagraph, type: 'para' },
  ]

  function copyReport() {
    const v = vari || {}
    const text = `ADMATCH PERSONALIZATION REPORT
Match Score: ${score}/100 · ${domain}

─ AD ANALYSIS ─
Type: ${adData.ad_type?.replace(/_/g, ' ')}
Headline: ${adData.headline}
Offer: ${adData.offer || '—'}
CTA: ${adData.cta_text}
Tone: ${(adData.tone_descriptors || []).join(', ')}
Verbal anchors: ${(adData.verbal_anchors || []).join(', ')}

─ ORIGINAL PAGE ─
H1: ${pageData.h1 || '—'}
H2: ${pageData.h2 || '—'}
CTA: ${pageData.cta || '—'}
Meta: ${pageData.metaDesc || '—'}

─ PERSONALIZED (Variation ${varChoice}) ─
H1: ${v.heroHeadline || '—'}
H2: ${v.subheadline || '—'}
CTA: ${v.ctaText || '—'}
Para: ${v.heroParagraph || '—'}

─ RATIONALE ─
${Object.entries(parsed.rationale || {}).map(([k, val]) => `${k}: ${val}`).join('\n')}

─ KEY CHANGES ─
${(parsed.changes || []).map(c => `• ${c}`).join('\n')}

─ DEPLOY CHECKLIST ─
□ Confirm time-limited offers are still active
□ Verify all specific claims are accurate
□ Test on mobile before publishing
□ A/B test Variation A vs B — target 1,000+ impressions
□ Review any flagged invented claims before deploying`

    navigator.clipboard.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2500) })
  }

  const sc = scoreColor(score)
  const sb = scoreBg(score)

  return (
    <div className="shell">
      <TopBar right={
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: sc, background: sb, padding: '4px 11px', borderRadius: 6, fontFamily: 'var(--mono)' }}>{score}/100</div>
            <div style={{ fontSize: 12, color: 'var(--text2)' }}>match score</div>
          </div>
          <button className="btn btn-ghost sm" onClick={onNew}>New analysis</button>
        </>
      } />

      <div style={{ padding: '24px', maxWidth: 1080, margin: '0 auto', width: '100%', flex: 1 }}>

        {/* Controls bar */}
        <div className="card sm mb-20" style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 160 }}>
            <div className="label mb-6">Message match score</div>
            <div className="score-bar">
              <div className="score-fill">
                <div className="score-fill-inner" style={{ width: `${score}%`, background: sc }} />
              </div>
              <span style={{ fontSize: 12, fontFamily: 'var(--mono)', color: sc, fontWeight: 500, minWidth: 38, textAlign: 'right' }}>{score}%</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {adData.ad_type && <span className="tag blue">{adData.ad_type.replace(/_/g, ' ')}</span>}
            {adData.funnel_stage && <span className="tag gray">{adData.funnel_stage}</span>}
            {adData.sentence_rhythm && <span className="tag gray">{adData.sentence_rhythm}</span>}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <div className="tabs">
              <button className={`tab-btn ${view === 'before' ? 'active' : ''}`} onClick={() => setView('before')}>Before</button>
              <button className={`tab-btn ${view === 'after' ? 'active' : ''}`} onClick={() => setView('after')}>After</button>
            </div>
            {view === 'after' && (
              <div className="tabs">
                <button className={`tab-btn ${varChoice === 'A' ? 'active' : ''}`} onClick={() => setVarChoice('A')}>Var A</button>
                <button className={`tab-btn ${varChoice === 'B' ? 'active' : ''}`} onClick={() => setVarChoice('B')}>Var B</button>
              </div>
            )}
          </div>
        </div>

        {view === 'after' && vari?.approach && (
          <div style={{ marginBottom: 14, display: 'flex', gap: 8, alignItems: 'center' }}>
            <span className="tag blue">Variation {varChoice}</span>
            <span style={{ fontSize: 12, color: 'var(--text2)' }}>{vari.approach}</span>
          </div>
        )}

        {/* Invention flags */}
        {(parsed.inventionFlags || []).map((f, i) => (
          <div key={i} className="flag amber mb-8">{f}</div>
        ))}

        <div className="results-grid">
          {/* Left: Ad + DNA */}
          <div>
            {adImg && (
              <div className="card sm mb-12">
                <img src={adImg} alt="Ad creative" style={{ width: '100%', borderRadius: 'var(--r)', maxHeight: 180, objectFit: 'contain', background: 'var(--surface2)', display: 'block', marginBottom: 12 }} />
                <div className="card-label">Extracted brand DNA</div>
                {[
                  { k: 'Headline', v: adData.headline },
                  { k: 'Offer', v: adData.offer },
                  { k: 'Ad CTA', v: adData.cta_text },
                  { k: 'Tone', v: (adData.tone_descriptors || []).slice(0, 3).join(', ') },
                  { k: 'Anchors', v: (adData.verbal_anchors || []).slice(0, 2).join(' · ') },
                  { k: 'Language', v: adData.language },
                ].filter(x => x.v).map((x, i) => (
                  <div key={i} className="dna-item">
                    <span className="dna-key">{x.k}</span>
                    <span className="dna-val">{x.v.length > 38 ? x.v.slice(0, 38) + '…' : x.v}</span>
                  </div>
                ))}
              </div>
            )}

            {(parsed.structuralFlags || []).length > 0 && (
              <div className="card sm mb-12">
                <div className="card-label">Structural flags</div>
                {parsed.structuralFlags.map((f, i) => <div key={i} className="flag amber">{f}</div>)}
              </div>
            )}

            {!pageData.fetched && (
              <div className="flag amber">Page partially rendered — some elements may be inferred from context. Review carefully.</div>
            )}
          </div>

          {/* Right: Element cards */}
          <div>
            {elements.map(el => (
              <div key={el.key} className="element-card fade-up">
                <div className="element-card-header">
                  <span className="element-label">{el.label}</span>
                  {view === 'after' && el.pers && el.pers !== el.orig && el.pers !== 'INSUFFICIENT_DATA' && (
                    <span style={{ fontSize: 11, color: 'var(--green)', fontFamily: 'var(--mono)' }}>updated</span>
                  )}
                  {el.pers === 'INSUFFICIENT_DATA' && <span className="tag amber">needs input</span>}
                </div>
                <div className="element-card-body">
                  {view === 'before' ? (
                    el.orig
                      ? <div className="before-text">{el.orig}</div>
                      : <div className="before-text" style={{ color: 'var(--text3)', fontStyle: 'italic' }}>Not detected on page</div>
                  ) : el.pers === 'INSUFFICIENT_DATA' ? (
                    <div className="flag amber" style={{ marginBottom: 0 }}>Not enough source material — write this element manually or add the relevant claim to your ad brief and regenerate.</div>
                  ) : el.type === 'cta' ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div className="cta-pill">{el.pers || el.orig || 'Get started'}</div>
                      {el.orig && el.pers && el.pers !== el.orig && (
                        <span style={{ fontSize: 11, color: 'var(--green)', fontFamily: 'var(--mono)' }}>verb matched</span>
                      )}
                    </div>
                  ) : (
                    <div className={`after-text ${el.type}`}>
                      {el.pers || <span style={{ color: 'var(--text3)', fontStyle: 'italic' }}>Not generated</span>}
                    </div>
                  )}
                </div>
                {parsed.rationale?.[el.key] && (
                  <div className="rationale" onClick={() => setExpandedRationale(r => ({ ...r, [el.key]: !r[el.key] }))}>
                    {expandedRationale[el.key]
                      ? <>{parsed.rationale[el.key]}<span style={{ display: 'block', marginTop: 4, fontSize: 11, color: 'var(--accent)', fontFamily: 'var(--mono)' }}>↑ collapse</span></>
                      : <><span style={{ color: 'var(--text2)' }}>Why this change?</span><span style={{ display: 'block', marginTop: 2, fontSize: 11, color: 'var(--accent)', fontFamily: 'var(--mono)' }}>↓ expand</span></>
                    }
                  </div>
                )}
              </div>
            ))}

            {(parsed.changes || []).length > 0 && (
              <div className="card sm">
                <div className="card-label">Summary of changes</div>
                {parsed.changes.map((c, i) => (
                  <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 7, fontSize: 12, color: 'var(--text2)' }}>
                    <span style={{ color: 'var(--green)', flexShrink: 0, fontFamily: 'var(--mono)' }}>→</span>{c}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Preview */}
        <div className="preview-section">
          <div className="preview-toggle" onClick={() => setShowPreview(s => !s)}>
            <span>Above-the-fold preview</span>
            <span>{showPreview ? '▲ collapse' : '▼ expand'}</span>
          </div>
          {showPreview && <AboveFoldPreview adData={adData} variation={vari} />}
        </div>

        {/* Deploy checklist */}
        <div className="card sm mt-16">
          <div className="card-label">Before you publish</div>
          {[
            'Confirm any time-limited offers in the ad are still active',
            'Verify all specific claims — numbers, percentages, product names',
            'Test on mobile before publishing',
            'A/B test Variation A vs B — aim for 1,000+ impressions before deciding',
            'Manually fill any INSUFFICIENT_DATA fields',
          ].map((c, i) => (
            <div key={i} style={{ display: 'flex', gap: 10, marginBottom: 8, fontSize: 12, color: 'var(--text2)' }}>
              <span style={{ color: 'var(--border2)', flexShrink: 0, fontFamily: 'var(--mono)' }}>□</span>{c}
            </div>
          ))}
        </div>
      </div>

      {/* Sticky bar */}
      <div className="sticky-bar">
        <div style={{ fontSize: 12, color: 'var(--text2)' }}>Variation {varChoice} · {domain || 'landing page'}</div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-ghost sm" onClick={copyReport}>{copied ? '✓ Copied' : 'Copy report'}</button>
          <button className="btn btn-ghost sm" onClick={onNew}>New analysis</button>
        </div>
      </div>
    </div>
  )
}

function AboveFoldPreview({ adData, variation }) {
  const v = variation || {}
  const bgColor = adData.color_primary || '#1A1918'
  const isLight = parseInt(bgColor.replace('#', '').slice(0, 2), 16) > 170
  const textColor = isLight ? '#1A1918' : '#FFFFFF'
  const subColor = isLight ? 'rgba(0,0,0,.55)' : 'rgba(255,255,255,.7)'

  return (
    <div style={{ padding: 24, background: 'var(--surface2)' }}>
      <div style={{ borderRadius: 'var(--r2)', overflow: 'hidden', border: '1px solid var(--border)', maxWidth: 620, margin: '0 auto' }}>
        <div style={{ background: bgColor, padding: '40px 36px', minHeight: 240, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 14 }}>
          {v.heroHeadline && v.heroHeadline !== 'INSUFFICIENT_DATA' && (
            <h2 style={{ fontSize: 26, fontWeight: 700, color: textColor, lineHeight: 1.2, maxWidth: 460 }}>{v.heroHeadline}</h2>
          )}
          {v.subheadline && v.subheadline !== 'INSUFFICIENT_DATA' && (
            <p style={{ fontSize: 15, color: subColor, lineHeight: 1.5, maxWidth: 400 }}>{v.subheadline}</p>
          )}
          {v.heroParagraph && v.heroParagraph !== 'INSUFFICIENT_DATA' && (
            <p style={{ fontSize: 13, color: subColor, lineHeight: 1.6, maxWidth: 380, opacity: .85 }}>{v.heroParagraph}</p>
          )}
          {v.ctaText && v.ctaText !== 'INSUFFICIENT_DATA' && (
            <div>
              <div style={{ display: 'inline-block', background: isLight ? bgColor : '#FFFFFF', color: isLight ? '#FFFFFF' : bgColor, border: isLight ? '2px solid rgba(255,255,255,.5)' : 'none', borderRadius: 7, padding: '10px 20px', fontSize: 14, fontWeight: 600 }}>
                {v.ctaText}
              </div>
            </div>
          )}
        </div>
        <div style={{ padding: '11px 20px', background: 'var(--surface)', borderTop: '1px solid var(--border)', display: 'flex', gap: 20, justifyContent: 'center', flexWrap: 'wrap' }}>
          {['4.8★ from 2,000+ reviews', 'No credit card required', 'Cancel anytime'].map((t, i) => (
            <span key={i} style={{ fontSize: 11, color: 'var(--text3)', fontFamily: 'var(--mono)' }}>{t}</span>
          ))}
        </div>
      </div>
      <p style={{ textAlign: 'center', fontSize: 11, color: 'var(--text3)', marginTop: 10, fontFamily: 'var(--mono)' }}>
        Content preview — implement in your page builder
      </p>
    </div>
  )
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────

export default function Home() {
  const [screen, setScreen] = useState('input')
  const [procState, setProcState] = useState({ adDone: false, pageDone: false, adData: null, pageData: null, currentStep: '' })
  const [confirmData, setConfirmData] = useState(null)
  const [results, setResults] = useState(null)
  const [adImgGlobal, setAdImgGlobal] = useState(null)

  async function handleRun({ adImg, adMime, adText, adTab, pageUrl }) {
    setAdImgGlobal(adImg)
    setScreen('processing')
    setProcState({ adDone: false, pageDone: false, adData: null, pageData: null, currentStep: 'ad' })

    try {
      // Parallel: analyze ad + scrape page simultaneously
      const [adRes, pageRes] = await Promise.all([
        fetch('/api/analyze-ad', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: adImg ? adImg.split(',')[1] : null,
            imageMime: adMime,
            adText: adText || null,
          })
        }).then(r => r.json()),

        fetch('/api/scrape-page', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: pageUrl })
        }).then(r => r.json()),
      ])

      if (!adRes.success) throw new Error(adRes.error || 'Ad analysis failed')
      if (!pageRes.success) throw new Error(pageRes.error || 'Page scrape failed')

      const adData = adRes.data
      const pageData = pageRes.data

      setProcState({ adDone: true, pageDone: true, adData, pageData, currentStep: 'personalize' })
      await new Promise(r => setTimeout(r, 600))

      // Confidence check — only ask if something was uncertain
      const conf = adData.confidence || {}
      const lowConf = Object.entries(conf)
        .filter(([k, v]) => v < 0.75 && ['headline', 'cta_text', 'offer'].includes(k))
        .map(([k]) => k)

      if (lowConf.length > 0) {
        setConfirmData({ fields: lowConf, adData, pageData, pageUrl })
        setScreen('confirm')
      } else {
        await generateResults(adData, pageData, pageUrl, {})
      }
    } catch (e) {
      alert('Something went wrong: ' + e.message)
      setScreen('input')
    }
  }

  async function handleConfirm(overrides) {
    const { adData, pageData, pageUrl } = confirmData
    setProcState(p => ({ ...p, currentStep: 'personalize' }))
    setScreen('processing')
    try {
      await generateResults({ ...adData, ...overrides }, pageData, pageUrl, {})
    } catch (e) {
      alert('Something went wrong: ' + e.message)
      setScreen('input')
    }
  }

  async function generateResults(adData, pageData, pageUrl, _overrides) {
    let domain = ''
    try { domain = new URL(pageUrl.startsWith('http') ? pageUrl : 'https://' + pageUrl).hostname } catch {}

    const res = await fetch('/api/personalize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ adData, pageData })
    })
    const data = await res.json()
    if (!res.ok || !data.success) throw new Error(data.error || 'Personalization failed')

    setResults({ adData, pageData, parsed: data.data, score: data.data.matchScore || 0, domain })
    setScreen('results')
  }

  if (screen === 'input') return <InputScreen onRun={handleRun} />
  if (screen === 'processing') return <ProcessingScreen state={procState} />
  if (screen === 'confirm' && confirmData) return <ConfirmScreen fields={confirmData.fields} adData={confirmData.adData} onConfirm={handleConfirm} />
  if (screen === 'results' && results) return <ResultsScreen results={results} adImg={adImgGlobal} onNew={() => { setScreen('input'); setResults(null) }} />
  return null
}
