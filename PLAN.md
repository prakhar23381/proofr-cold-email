# PLAN.md — Cold-emailing tool for Indian startups (Proofr assignment)

> **Name:** **Common Ground** (decided at the Phase 3 checkpoint)
> **Deadline:** Monday 7 Dec 2026, **18:00 IST** (planned at 13:38 IST, so about **4h 20m** of work time)
> **Submit:** https://tally.so/r/KplXXz with a hosted tool link, a GitHub repo with a README, a Methodology Google Doc, a database note, and an optional "beyond" note.

---

## Progress (updated 14:57 IST)
- [x] Phase 0: setup, repo https://github.com/prakhar23381/proofr-cold-email, live at **https://common-ground-outreach.vercel.app**
- [x] Phase 1: 26 startups / 53 founders, sourced; email verifier run on all 53 (20 verified, 30 catch-all best guess)
- [x] Phase 2: APIs + 9 unit tests
- [x] Phase 3: frontend checkpoint (decisions in §6)
- [x] Phase 4: frontend; full flow verified in a headless browser on the production URL
- [ ] Phase 5: Gmail SMTP env vars on Vercel (needs the user's app password) and a real test send
- [x] Phase 6: docs/METHODOLOGY.md + docs/SUBMISSION_NOTES.md written; [ ] publish as a Google Doc (anyone with the link)
- [ ] Phase 7: submit on Tally

## 0. How to read this plan

- The work is split into **8 phases (0–7)**, and each one has a time box, deliverables and a "done when" check.
- **Frontend is the priority.** Phase 3 is a **hard stop**: before any UI code, we talk through the frontend together (agenda in §6). The phases before it only build what the frontend needs (data, APIs, contracts) and stay light, so we keep the most time for the UI.
- §10 lists **cut lines**: what gets dropped, in order, if we fall behind.

---

## 1. The problem, as I understand it

Make a **working, end-to-end cold-emailing tool** modelled on Mapped's workflow:

1. **Add your background.** Upload a CV (PDF) or fill in a profile plus a few answers. Pull out structured facts: education, past companies, skills, interests, and what the user is looking for.
2. **Find the right people.** A **ranked** list of founders from *our own database of Indian startups*, each with role, company and a **reason it's relevant to this user**.
3. **Profile view.** For each person: background, experience, the startup, and the shared ground.
4. **Review and send.** A short personalised email per person, built **only from true shared facts**. The user edits it and sends it. **Test sends go to the user's own inbox only.**
5. **Track outreach.** Who was contacted, and what happened next.

There's also a **data and email-finding deliverable**: a self-sourced database of Indian startups and founders, a working method to **find and verify founder emails on a real sample**, and the **cost per 1,000 founders**.

**Constraints:** no paid API keys, open-source and free tools only, frugal, no keys in the repo, respect site terms (**no LinkedIn scraping**), **never email real founders**.

**How we're judged (in order):** the tool works end to end, then judgment (the Doc), then data and email credibility, then engineering and frugality, then product thinking, then UI/UX.

---

## 2. Key decisions (recommended defaults, all open to change)

| Area | Recommendation | Why | Alternatives |
|---|---|---|---|
| Framework | **Next.js 15 (App Router) + TypeScript** | One repo for UI and API routes, free hosting on Vercel, fast to ship | Vite + Express (two deploys) |
| Styling/UI | **Tailwind CSS + shadcn/ui** (Radix) + lucide icons | Polished, accessible parts quickly, easy to theme | Mantine, custom CSS |
| Startup DB | **Versioned JSON in the repo** (`data/startups.json`) plus a CSV export | Zero cost, diffable, auditable sources, no DB to host | SQLite/Turso, Supabase |
| User state | **Browser localStorage** (profile, drafts, outreach log) behind a small store (Zustand) | Single-user demo, no auth, no DB, $0 | Turso/Supabase if we need multi-device |
| CV parsing | **`unpdf` / pdf.js text extraction**, then a **rule-based extractor** (section headers, a dictionary of known companies, colleges and skills) | Deterministic, no key, runs on Vercel | Local LLM via Ollama (optional, below) |
| Matching | **Transparent weighted scoring** over shared signals (§5.3). Optional: **Transformers.js `all-MiniLM-L6-v2`** embeddings for interest↔domain similarity | Explainable "why relevant", free, no hallucination | Pure-LLM ranking (opaque, slow) |
| Email writing | **Fact-grounded templates**: pick the strongest 1–2 true shared facts and slot them into tone variants. **Optional LLM polish** through local Ollama (Qwen2.5 / Llama 3.x) when it's running | Keeps every claim *true*, works with no model on the hosted demo | WebLLM in the browser (multi-GB download, needs WebGPU) |
| Sending | **Nodemailer + the user's own Gmail SMTP (app password in env)**. The **recipient is forced to `TEST_RECIPIENT`** on the server. Fallback: open a prefilled Gmail compose / `mailto:` link | Real send to yourself, satisfies the brief, can't reach founders | Ethereal fake SMTP (preview only) |
| Email finding | **Node script**: pattern generation, then **DNS MX check**, then an optional **SMTP RCPT probe** with **catch-all detection**, then a confidence score (§4) | Works on a real sample, costs about ₹0 | Hunter/Apollo free tiers (limited, need keys) |
| Hosting | **Vercel (Hobby, free)** | Push to deploy | Netlify, Render |
| Methodology Doc | Draft as `docs/METHODOLOGY.md`, then publish as a **Google Doc** (I can create it through the Google Drive connector, or you paste it) | The brief asks for a Google Doc open to anyone with the link | |

> "No API keys needed" principle: the **hosted demo needs no keys at all** for the whole flow. Gmail SMTP is the only *optional* secret, it lives in Vercel env vars, and without it the send button falls back to a compose link.

---

## 3. Architecture

```
┌──────────────────────── Browser (Next.js client) ────────────────────────┐
│  Onboarding ─► Matches (ranked list) ─► Profile drawer ─► Compose ─► Tracker │
│        │                 ▲                                   │             │
│  localStorage store (Zustand): profile, matches, drafts, outreach log      │
└────────┬─────────────────┼───────────────────────────────────┬─────────────┘
         │ POST /api/parse-cv   GET /api/startups   POST /api/match   POST /api/draft   POST /api/send
┌────────▼─────────────────┴───────────────────────────────────▼─────────────┐
│ Next.js route handlers (Vercel serverless)                                 │
│  lib/cv/extract.ts      PDF → text → ProfileFacts (rules + dictionaries)   │
│  lib/match/score.ts     ProfileFacts × Founder → score + reasons[]         │
│  lib/email/compose.ts   reasons → subject + body (templates, opt. LLM)     │
│  lib/mail/send.ts       nodemailer, recipient hard-locked to TEST_RECIPIENT│
└────────┬───────────────────────────────────────────────────────────────────┘
         │ reads
┌────────▼──────────────┐      ┌──────────────────────────────────────────────┐
│ data/startups.json    │◄─────│ scripts/ (offline, run locally)              │
│ data/startups.csv     │      │  build-db.ts      validate + normalise data  │
│ data/dictionaries/*   │      │  find-emails.ts   patterns → MX → SMTP probe │
└───────────────────────┘      │  verify-report.ts sample stats for the Doc   │
                               └──────────────────────────────────────────────┘
```

### Folder layout

```
Proofr/
├─ PLAN.md
├─ README.md
├─ .env.example                 # GMAIL_USER, GMAIL_APP_PASSWORD, TEST_RECIPIENT, OLLAMA_URL (optional)
├─ data/
│  ├─ startups.json             # source of truth
│  ├─ startups.csv              # export for the submission note
│  ├─ email-verification.json   # results of the finder/verifier on the real sample
│  └─ dictionaries/             # colleges.json, companies.json, skills.json, domains.json
├─ scripts/
│  ├─ build-db.ts
│  ├─ find-emails.ts
│  └─ verify-report.ts
├─ src/
│  ├─ app/                      # routes (exact UI decided at the Phase 3 checkpoint)
│  │  └─ api/{parse-cv,startups,match,draft,send}/route.ts
│  ├─ lib/{cv,match,email,mail,store,types}/
│  └─ components/
├─ docs/
│  ├─ METHODOLOGY.md            # source for the Google Doc
│  └─ SUBMISSION_NOTES.md       # text for the Tally form
└─ tests/                       # vitest unit tests for extract / score / compose
```

---

## 4. Data: the startup database and founder emails

### 4.1 Selection criteria ("startups I'd want to work at")
Indian HQ or an India-first team; **Seed to Series C** (still small enough for interns to have impact); product or tech-heavy; hiring engineers or interns in the last 12 months; a strong founder or team signal (YC/Sequoia Surge/Peak XV/Accel/Elevation backing, or notable operator founders). The domain mix is chosen on purpose: AI, devtools, fintech, B2B SaaS, consumer, climate, health.

### 4.2 Sources (public, inside terms of service)
- Company websites: About/Team pages, blogs, careers pages.
- The YC company directory (public pages), accelerator and VC portfolio pages (Peak XV/Surge, Accel, Elevation, Blume, Lightspeed India).
- Press: Inc42, YourStory, Entrackr, TechCrunch funding announcements; Wikipedia where it exists.
- Founder bios on public company pages, talks and podcasts. **We store LinkedIn URLs as links only and never scrape them.**
- Every record carries `sources[]` (URLs), so each fact can be audited.

### 4.3 Target size
**About 40–60 startups and 60–100 founders**, every one with sources. The brief says "a working approach on a real sample matters more than a big database", so quality beats size. Every field is checked against a source. **Nothing is made up; if a fact can't be sourced, the field is left empty.**

### 4.4 Schema (`data/startups.json`)
```ts
type Startup = {
  id: string;                 // slug
  name: string;
  website: string;
  domain: string;             // email domain, e.g. "acme.in"
  city: string;               // Bengaluru, Mumbai, Delhi NCR, …
  sector: string[];           // ["fintech","b2b-saas"]
  stage: "seed"|"series-a"|"series-b"|"series-c"|"bootstrapped";
  founded: number;
  teamSize?: string;          // "11-50"
  investors?: string[];
  oneLiner: string;
  techStack?: string[];
  hiring?: { roles: string[]; url?: string };
  whyWorkHere: string;        // my own reason for picking it (editorial)
  founders: Founder[];
  sources: string[];
};
type Founder = {
  id: string;
  name: string; firstName: string; lastName: string;
  role: string;               // "Co-founder & CTO"
  education: { school: string; degree?: string; year?: number }[];
  pastCompanies: { name: string; role?: string }[];
  interests?: string[];       // public topics they write or talk about
  location?: string;
  linkedin?: string; twitter?: string; github?: string;
  email?: { address: string; status: "verified"|"likely"|"catch-all"|"unverified"|"invalid";
            confidence: number; method: string; checkedAt: string };
  sources: string[];
};
```

### 4.5 Email finding and verification pipeline (`scripts/find-emails.ts`)
1. **Collect candidates**
   - Public sources first: the email shown on the company site, press-kit contacts, GitHub commit emails (public API, unauthenticated, rate-limited), the founder's personal site. Confidence ~0.9 if it was published.
   - **Pattern generation** on the company domain: `first@`, `first.last@`, `firstlast@`, `f.last@`, `flast@`, `first_l@`, `last@`. Each pattern gets a prior from Indian-startup norms (`first@` is the most common at small startups).
   - **Learning from the same domain**: if one confirmed email at the domain shows the pattern, reuse it for co-founders.
2. **Check the domain**: DNS MX lookup (`dns.promises.resolveMx`). No MX means the domain can't receive mail. Note the provider (Google Workspace, Microsoft 365, Zoho), which changes how far a probe can be trusted.
3. **SMTP RCPT probe** (optional, local only): connect to the MX on port 25, `EHLO`, `MAIL FROM`, `RCPT TO:<candidate>`, then **QUIT without sending DATA**. A 250 reply means it's accepted; 550 means it's rejected.
   - **Catch-all detection**: probe a random `zx91q…@domain` first. If that is accepted too, the domain is a catch-all and candidates are only `catch-all` (pattern prior only).
   - Rate-limit to about 1 probe every few seconds per domain, and cache results.
   - ⚠️ Many home ISPs and clouds (including Vercel/AWS by default) **block outbound port 25**. If it's blocked on this machine, we record `unverified` and explain that production would run the probe on a VPS that allows port 25.
4. **Score**: `confidence = source_prior × pattern_prior × mx_ok × probe_result` (catch-all is capped at about 0.5). Bucket into verified (≥0.85), likely, catch-all, unverified, invalid.
5. **Output**: `data/email-verification.json` plus a short report (hit rate, the mix of MX providers, catch-all %), used in the Doc.
6. **In the UI**: show the email status badge, mask the address (e.g. `ra***@acme.in`), and say clearly that sends go only to the test inbox.

### 4.6 Cost per 1,000 founders (estimate for the Doc; **re-check vendor prices before quoting**)
| Step | DIY approach | Cost / 1,000 |
|---|---|---|
| Founder names and domains | Manual or semi-automated research from public sources | Time (~5–8 h per 1,000 with tooling), ₹0 in cash |
| Pattern generation + MX | Script | ₹0 |
| SMTP probe | $4–6/mo VPS with port 25 open, plus a warmed probe domain | ≈ ₹0.5–5 (amortised) |
| Fallback verifier for catch-all/unknown (~30–40%) | Paid bulk verifier (MillionVerifier / ZeroBounce / NeverBounce tier) | ≈ $1–3 on those 300–400 emails |
| Finder API (optional) | Hunter/Apollo/Snov paid tiers | $20–50+ / 1,000 lookups |
| **Blended DIY estimate** | | **≈ ₹100–300 per 1,000 founders** (vs about ₹2,000–4,000 with finder APIs) |

### 4.7 Phase 1 data deliverables
- `data/startups.json` (40–60 startups) and `data/startups.csv`
- `data/email-verification.json` run on the **real sample**
- A dictionaries starter: about 150 Indian colleges plus aliases (IIT Bombay = IITB…), about 200 companies plus aliases, a skills taxonomy, and a sector taxonomy

---

## 5. Backend core logic

### 5.1 API contracts
| Route | In | Out |
|---|---|---|
| `POST /api/parse-cv` | `multipart` PDF (≤5 MB) **or** `{ text }` | `ProfileFacts` + `rawText` + `confidence` per field |
| `GET /api/startups` | `?sector&city&stage&q` | `Startup[]` (emails masked) |
| `POST /api/match` | `{ profile: ProfileFacts, prefs }` | `Match[]` sorted (founder, startup, score, reasons[]) |
| `POST /api/draft` | `{ profile, founderId, tone, length }` | `{ subject, body, factsUsed[] }` |
| `POST /api/send` | `{ subject, body, founderId }` | `{ ok, messageId, deliveredTo: TEST_RECIPIENT }` (the server **ignores** any recipient the client sends) |

### 5.2 Profile extraction (`ProfileFacts`)
```ts
type ProfileFacts = {
  name: string; email: string;
  education: { school: string; canonical: string; degree?: string; year?: number }[];
  companies: { name: string; canonical: string; role?: string }[];
  skills: string[];             // normalised against the taxonomy
  interests: string[];          // from answers + projects
  projects?: { name: string; summary: string }[];
  links: { github?: string; linkedin?: string; portfolio?: string };
  prefs: { roles: string[]; sectors: string[]; cities: string[]; stages: string[] };
  pitch?: string;               // one line the user is proud of
};
```
The method: split the text into sections (Education / Experience / Skills / Projects), match against the dictionaries with aliases and fuzzy matching (Fuse.js), and pull years and degrees with regex. **The user reviews and fixes every extracted field in the UI**, which matters more than perfect parsing. Short questions fill the gaps: roles wanted, sectors, cities, and "something you built that you're proud of".

### 5.3 Matching and ranking (explainable)
`score = Σ wᵢ · signalᵢ`, normalised to 0–100. Each signal that fires adds a **reason string**.

| Signal | Weight | Reason example |
|---|---|---|
| Same college (canonical) | 25 | "Both IIT Delhi alumni" |
| Same past company | 20 | "You both worked at Razorpay" |
| Sector ∈ user prefs | 15 | "Builds in fintech, one of your target sectors" |
| Skill ↔ startup tech stack overlap | 15 | "Uses Go and Postgres, which are on your CV" |
| Interest ↔ founder interests/oneLiner (keyword, or embedding sim if enabled) | 10 | "Writes about developer tooling, like your side project" |
| Role fit (hiring roles ↔ desired roles) | 10 | "Hiring SDE interns" |
| City / remote match | 3 | "Bengaluru-based" |
| Stage pref | 2 | "Series A, your preferred stage" |
| Email confidence (tie-break) | +ε | |

- One row per founder, deduplicated per startup (the best-matching founder first: CTO for engineering roles, CEO otherwise).
- Filters: sector, city, stage, "has verified email". Sort: score, recency of funding.

### 5.4 Email composition (truthful by construction)
- The input is **only** the `reasons[]` facts and the user's own facts. The composer **can't add a claim that isn't in `factsUsed`**.
- Structure (≤120 words): a hook built on the strongest shared fact, then one line of credibility from the user's best project or experience, then why *this* startup (from `oneLiner`/`whyWorkHere`), then a specific small ask (a 15-minute chat or an internship role), then a sign-off with links.
- Tones: *warm*, *direct*, *formal*. Three subject-line variants.
- **Optional LLM polish** (`OLLAMA_URL` set, local dev only): the prompt has strict instructions to rephrase without adding facts, then a **post-check** flags any proper noun or number that isn't in the input facts. If the check fails, we fall back to the template.
- A "Facts used" panel in the UI shows exactly which facts each email relies on.

### 5.5 Sending and safety
- Server-side `TEST_RECIPIENT` env var. **Every send goes there**, whatever the founder email is. The subject gets the prefix `[TEST → would go to ra***@acme.in]`.
- Per-session rate limit (e.g. 10 sends a minute). Without SMTP env vars, the button becomes "Open in Gmail" with the user's own address prefilled.

### 5.6 Outreach tracking
`OutreachItem { founderId, status, subject, body, sentAt?, events[], nextFollowUpAt?, notes }`
- Statuses: **Shortlisted, Drafted, Sent (test), Replied, Meeting, Closed (or No response)**.
- Auto rule: Sent with no reply for 4 days means "Follow-up due". A one-click follow-up draft.
- Manual status changes with a timestamped event log; export as CSV.

### 5.7 Tests (vitest, small but real)
- `extract`: 2–3 sample CVs (mine plus synthetic ones) give the expected schools, companies and skills.
- `score`: known profile × founder gives the expected reasons and order.
- `compose`: the output contains no entity outside `factsUsed`.
- `send`: the recipient is always `TEST_RECIPIENT`.

---

## 6. ⛔ Phase 3 checkpoint: frontend discussion (before any UI code)

### ✅ Decisions (13:58 IST)
- **Layout:** linear 5-step wizard, close to the reference flow: **1 Background, 2 People, 3 Profiles, 4 Review & send, 5 Track**. Progress stepper at the top, Back/Next at the bottom, every step reachable once unlocked.
- **Visual direction:** **Dark pro**. Dark UI, high-contrast type, one neon-ish accent, dense but readable.
- **Signature touches (all four):** shared-ground card (You ↔ Founder), animated CV-parse reveal, keyboard review queue (J/K, E, ⌘↵), fact-to-sentence highlighting in the email.
- **Name:** Common Ground.

### Status at the checkpoint
Phases 0–2 were done by 13:58: the app is live, the data and email verification are in, the backend APIs are tested (9 unit tests).

### Original agenda

We stop here and decide these together:

1. **Visual direction**: e.g. a clean light SaaS look (Linear/Mapped-like) versus bold and editorial versus dark. Colour, type pairing, density.
2. **Information architecture**: a wizard (Onboard, Matches, Send, Track) versus an app shell with a sidebar (Profile, Discover, Inbox/Drafts, Tracker). A landing page or not.
3. **Key screens and their layouts:**
   - Onboarding: drop a CV, then an editable "facts we found" view with chips, then 3–4 quick questions.
   - Matches: a card list versus a table; how the score and "why relevant" chips look; filters.
   - Profile view: a side drawer versus a full page; timeline of experience; the shared-ground highlight.
   - Compose: a split view (founder context | editor), tone and length controls, the facts-used panel, a batch review queue (next/prev).
   - Tracker: a kanban versus a table with status pills, follow-up due badges.
4. **Signature moments** (the brownie points): e.g. a "connection graph" showing shared ground, an animated parse reveal, keyboard shortcuts for reviewing many emails.
5. **Mobile support level** (responsive basics versus desktop-only).
6. **Demo data**: preload a sample profile so evaluators can try it with one click.
7. **Name and logo** for the product.

I'll bring 2–3 quick layout options (ASCII or a quick mockup) to that conversation.

---

## 7. Phases and timeline (IST, today)

| # | Phase | Window | Box |
|---|---|---|---|
| 0 | Setup | 13:45–14:00 | 15m |
| 1 | Data: startup DB + email finder/verifier | 14:00–15:00 | 60m |
| 2 | Backend core (extract, match, compose, send, tracking store) | 14:30–15:15 | 45m (overlaps with Phase 1) |
| 3 | ⛔ **Frontend discussion** | 15:15–15:25 | 10m |
| 4 | **Frontend build** | 15:25–16:55 | 90m |
| 5 | Deploy, README, end-to-end QA on the hosted URL | 16:55–17:15 | 20m |
| 6 | Methodology Google Doc + submission notes | 17:15–17:40 | 25m (drafted progressively from Phase 1) |
| 7 | Submit on Tally | 17:40–17:50 | 10m, 10m buffer |

### Phase 0: Setup (15m)
- `git init`, create the Next.js app (TS, Tailwind, App Router, src dir), add shadcn/ui, `.gitignore`, `.env.example`, vitest.
- Create a GitHub repo (`gh repo create`, with your OK) and link a Vercel project.
- **Done when:** `pnpm dev` serves a blank page, the first commit is pushed, and Vercel deploys a preview.

### Phase 1: Data (60m)
- Research and compile 40–60 startups and their founders with sources (§4). I draft the records from public sources; **you check the shortlist** (it should be places *you'd* want to work).
- Dictionaries: colleges, companies, skills, sectors.
- `scripts/build-db.ts` (zod validation, normalisation, CSV export).
- `scripts/find-emails.ts` run on the real sample, giving `email-verification.json` and report stats.
- **Done when:** the JSON validates, every record has ≥1 source, and the verifier has run on all domains with stats recorded.

### Phase 2: Backend core (45m, starts once the schema is fixed)
- `lib/cv/extract.ts`, `lib/match/score.ts`, `lib/email/compose.ts`, `lib/mail/send.ts`, plus the API routes in §5.1.
- The tests in §5.7.
- **Done when:** curling each route with a sample CV returns sensible facts, then ranked matches with reasons, then a draft, then a test email landing in your inbox.

### Phase 3: ⛔ Frontend discussion (10m)
- See §6. **No UI code before this.**

### Phase 4: Frontend (90m)
- Build the screens we agree on, wired to the APIs and the localStorage store.
- Empty, loading and error states; a one-click "try with sample profile".
- **Done when:** a fresh browser can upload a CV, see matches, open a profile, edit and send a test email, and see it in the tracker.

### Phase 5: Deploy and QA (20m)
- Set the Vercel env vars (`GMAIL_USER`, `GMAIL_APP_PASSWORD`, `TEST_RECIPIENT`).
- Run the full flow on the **hosted** URL; check console errors, mobile width and a Lighthouse pass.
- README: what it is, a screenshot or GIF, setup steps, env vars, scripts, the safety note.

### Phase 6: Methodology Doc (25m)
- Fill in `docs/METHODOLOGY.md` under the **exact headings, in order**: Approach · Data sourcing · Email-finding method · Matching and personalisation · Tools and AI used · Tech stack and architecture · Costs · Limitations and trade-offs · Beyond the product.
- Publish it as a Google Doc with sharing set to "anyone with the link" (you confirm the sharing).
- `docs/SUBMISSION_NOTES.md`: the database note (count, sourcing, email method) and the "beyond" note.

### Phase 7: Submit (10m)
- Tally form: hosted link, GitHub link, Doc link, notes, hours spent.

---

## 8. Costs (for the Doc)
- **Running the demo today:** ₹0 (Vercel Hobby, JSON data, no paid APIs, Gmail SMTP).
- **At scale (10k users/month):** Vercel Pro (~$20/mo) + Postgres (Neon/Supabase ~$0–25) + a verification VPS (~$5) + a sending infrastructure ESP (e.g. SES at ~$0.10/1k emails) + optional hosted open-source LLM inference (e.g. a small model on a shared GPU or a cheap provider at a few dollars per million tokens). **Re-check every price before writing it into the Doc.**

## 9. "Beyond the product" ideas (brownie points)
- **Warm paths before cold**: use the Proofr community graph ("3 members worked with this founder") for intro requests.
- **Why-now triggers**: recent funding, new job posts, a launch. Fresh context makes emails more relevant.
- **Sequenced follow-ups** with reply detection (Gmail API, read-only scope), and auto-pausing when someone replies.
- **Deliverability layer**: sending from the user's own Gmail through OAuth, daily caps, SPF/DKIM checks, bounce handling that feeds back into email confidence.
- **Proof-of-work attachments**: auto-generate a one-page "why me for *your* startup" link per founder.
- **Founder-side opt-in directory**: founders mark "open to intern pings", which turns cold into consented outreach. This is a two-sided marketplace angle for Proofr.
- **Learning loop**: track reply rate per template, signal and sector, and reweight the matching.
- **Scale engineering**: a queue (BullMQ/SQS) for verification and sending, Postgres + pgvector for matching, per-tenant rate limits, an audit log.

## 10. Cut lines (drop in this order if behind)
1. LLM polish (Ollama), embeddings, and kanban drag-and-drop (status dropdown instead)
2. Follow-up auto-drafts, CSV export
3. SMTP probe (keep pattern + MX and explain the probe in the Doc)
4. Startup count drops to about 25 (quality kept)
5. **Never cut:** the end-to-end flow on the hosted URL, test send, the Doc, sources on the data.

## 11. Risks and mitigations
| Risk | Mitigation |
|---|---|
| Port 25 blocked locally, so no SMTP probe | Record `unverified`, document the VPS approach, still show MX + pattern results |
| Wrong founder facts (hallucination) | Every field needs a source URL; empty beats invented; you review the shortlist |
| CV parse misses fields | An editable facts review step plus manual profile entry |
| Gmail SMTP blocked on Vercel | Fallback to a Gmail compose link; Resend's free tier as plan B (needs a key in env only) |
| Time overrun | Cut lines in §10; deploy early (Phase 0) so deployment isn't a last-minute surprise |
| Accidentally emailing a founder | The recipient is hard-locked server-side, plus a unit test |

## 12. Inputs I need from you
- [ ] Your CV PDF (as the demo or sample profile), or permission to use a synthetic one
- [ ] OK to create a **GitHub repo** (public?) and a **Vercel** project under your account
- [ ] A Gmail **app password** + test recipient (you put them into Vercel env; I never see or commit them), or we go with the compose-link fallback
- [ ] A quick look at the startup shortlist in Phase 1
- [ ] Your frontend preferences at the **Phase 3 checkpoint**
