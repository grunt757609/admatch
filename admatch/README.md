# AdMatch — Landing Page Personalization Agent
### Troopod AI PM Assignment

Upload an ad creative + landing page URL → get personalized above-the-fold copy that fulfills the ad's promise, in your brand's voice.

**The founder needs zero setup.** API key lives server-side on Vercel. Just open the URL and use it.

---

## Deploy to Vercel (one-time, ~5 minutes)

### Step 1 — Push this folder to GitHub

Create a new repo on github.com called `admatch`, then:

```bash
cd admatch
git init
git add .
git commit -m "AdMatch — Troopod PM assignment"
git remote add origin https://github.com/YOUR_USERNAME/admatch.git
git push -u origin main
```

### Step 2 — Connect to Vercel

1. Go to [vercel.com](https://vercel.com) → Sign in with GitHub
2. Click **"Add New Project"**
3. Import the `admatch` repo
4. Framework: **Next.js** (auto-detected)
5. Click **"Environment Variables"** — add one:
   - Key: `ANTHROPIC_API_KEY`
   - Value: `sk-ant-your-actual-key-here`
6. Click **Deploy**

Vercel builds and deploys in ~60 seconds.

### Step 3 — Share

Your URL: `https://admatch.vercel.app` (or similar)

Send the URL. The founder opens it and uses it directly — no API key, no setup, no friction.

---

## Local development

```bash
npm install
cp .env.example .env.local
# Edit .env.local and add your real Anthropic key
npm run dev
# Open http://localhost:3000
```

---

## Project structure

```
admatch/
├── pages/
│   ├── index.js          ← Full UI (all screens)
│   ├── _app.js           ← App wrapper
│   └── api/
│       ├── analyze-ad.js ← Claude Vision call (server-side)
│       ├── scrape-page.js← Page fetch + parse (server-side)
│       └── personalize.js← Copy generation + validator (server-side)
├── styles/
│   └── globals.css       ← All styles
├── .env.example          ← Template for your key
├── .gitignore            ← Keeps .env.local out of git
├── next.config.js
└── package.json
```

## Security

- `ANTHROPIC_API_KEY` lives in Vercel environment variables — never in the codebase
- `.env.local` is in `.gitignore` — never committed to GitHub
- The browser calls `/api/analyze-ad`, `/api/personalize` — your own Next.js routes
- Those routes call Anthropic's API server-side using `process.env.ANTHROPIC_API_KEY`
- The founder never sees the key, never needs one, never touches it

---

## How it works

**4-agent pipeline (parallel where possible):**

1. **Ad Analyzer** — Claude Vision reads the ad, extracts headline, offer, CTA, verbal anchors, sentence rhythm, tone fingerprint, confidence per field
2. **Page Auditor** — server-side fetch (static-first, Firecrawl fallback) extracts H1, H2, CTA, meta description, hero paragraph
3. **Personalization Generator** — rewrites above-the-fold elements to fulfill the ad's promise in the brand's voice. Two genuinely different variations. Banned: "discover", "unlock", "revolutionize", "seamlessly" and all other AI-isms
4. **Deterministic Validator** — no LLM self-grading. Rule-based: anchor presence, CTA verb match, reading level, rhythm, invention detection

**Match score** is computed by a rule engine, not the model that wrote the copy. A score of 62 means there are real gaps. A score of 88 means the output is genuinely tight.
