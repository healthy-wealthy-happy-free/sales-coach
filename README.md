# Sales Coach App — Painting & Wallpaper

AI-powered sales training app with Clerk auth and Anthropic prompt caching.

---

## Deploy in 4 steps

### Step 1 — Get your API keys

**Anthropic**
1. Go to https://console.anthropic.com
2. Create an API key
3. Copy it

**Clerk**
1. Go to https://dashboard.clerk.com
2. Create a new application
3. Copy the Publishable Key and Secret Key

---

### Step 2 — Deploy to Vercel

1. Push this folder to a GitHub repo
2. Go to https://vercel.com → New Project → import your repo
3. Vercel detects Next.js automatically — no config needed

---

### Step 3 — Add environment variables in Vercel

In your Vercel project → Settings → Environment Variables, add:

```
ANTHROPIC_API_KEY=sk-ant-...
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_live_...
CLERK_SECRET_KEY=sk_live_...
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/login
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/
```

---

### Step 4 — Add your Vercel URL to Clerk

1. Go to Clerk Dashboard → your app → Domains
2. Add your Vercel URL (e.g. https://sales-coach.vercel.app)

Hit deploy — you're live.

---

## Local development

```bash
# Install dependencies
npm install

# Copy env file and fill in your keys
cp .env.local.example .env.local

# Run locally
npm run dev
```

Open http://localhost:3000

---

## How prompt caching works in this app

Every API call sends your sales guide with `cache_control: { type: "ephemeral" }`.

- **First message** → guide is written to cache (1.25× token cost)
- **Every message after** → guide is read from cache (0.1× token cost = 90% cheaper)

The Cache Stats card in the coach panel shows live token usage per request.

---

## Adding your full sales knowledge base

Open `lib/salesGuide.ts` and replace `DEFAULT_SALES_GUIDE` with your full content.
Up to ~100,000 tokens (roughly 75,000 words) fits in a single cache block.

---

## Project structure

```
sales-coach/
├── app/
│   ├── api/chat/route.ts     ← Secure API route (Anthropic key lives here)
│   ├── login/page.tsx        ← Clerk login page
│   ├── page.tsx              ← Main app page (auth protected)
│   ├── layout.tsx            ← Root layout with ClerkProvider
│   └── globals.css
├── components/
│   └── SalesCoach.tsx        ← Full UI: conversation + coaching panels
├── lib/
│   └── salesGuide.ts         ← Your sales knowledge base (cached each session)
├── middleware.ts              ← Protects all routes, redirects to /login
├── .env.local.example        ← Copy this to .env.local and fill in keys
└── README.md
```

---

## Next steps (v2)

- [ ] Add voice input (Web Speech API) + TTS for client messages
- [ ] Load sales guide from database instead of hardcoded file
- [ ] RAG layer for best dialogue examples (200-page document)
- [ ] Session history — save and review past training sessions
- [ ] Admin panel — manage team members and view scores
