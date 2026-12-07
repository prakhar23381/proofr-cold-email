# Common Ground: Methodology

**Tool:** https://common-ground-outreach.vercel.app (click "Use a sample CV" to run the full flow)
**Code:** https://github.com/prakhar23381/proofr-cold-email

---

## Approach

**The problem as I understood it.** A student or early-career engineer wants to work at a specific kind of Indian startup. The usual cold email fails for one of three reasons: it goes to the wrong person, it bounces, or it reads like a template. Mapped's workflow (background, people, profile, review and send, track) is right. What decides whether a founder replies is whether the email says something *true and specific* about why this sender is writing to this founder. So I treated **truthfulness and specificity as the core product requirement**, ahead of volume.

**What I built.** Common Ground is a five-step web app that follows the reference workflow:

1. **Your background.** Upload a PDF CV (or paste text). The tool extracts education, companies, skills and, for each topic, *evidence* from the CV ("built a full-stack analytics platform", "designed an AI-powered ATS at Talnt"). Every fact is shown and editable, because the email will quote it.
2. **Find people.** 53 founders from my own database of 26 Indian startups, ranked by an explainable score. Every point comes from a named reason chip, such as "Both IIT Delhi", "Uses TypeScript and React" or "Hiring and careers, like your Talnt work".
3. **Profiles.** Founder background, the startup, a *shared ground* card (you on one side, the founder on the other, overlap in the middle) and a source link for every fact on the page.
4. **Review & send.** A short draft (about 100 words) per founder. Hovering any sentence shows the fact it came from. Tone (warm, direct, formal) and length options; a keyboard-driven queue (J/K, E, ⌘↵); a test send that can only reach your own inbox.
5. **Track.** Status per founder, a follow-up reminder after 4 days, notes, history and CSV export.

**From minimal brief to product.** I wrote a phased plan first (data, then backend, then a frontend design checkpoint, then the UI), deployed an empty app in the first 15 minutes so deployment couldn't surprise me at the end, and kept a written list of what to cut if time ran out. I built the data and the email-verification pipeline before any UI, because the brief weights a working flow on a real sample and data credibility above polish. I decided the UI direction (five-step wizard, dark theme, four signature interactions) at an explicit checkpoint before writing UI code.

## Data sourcing

**What's in it:** 26 startups and 53 founders (`data/startups.json`, plus a CSV export). Every founder fact and every startup fact carries source URLs, which are visible in the app.

**How I chose the startups.** These are companies I'd want to work at as an engineer: Indian-founded or India-first, mostly **seed to Series C** (where an intern's work actually ships), product and engineering-heavy, with a strong team signal (YC, Peak XV/Surge, Accel, Lightspeed, Elevation, General Catalyst, Khosla or similar, or founders with a previous exit). I deliberately mixed sectors: open-source developer tools (Plane, SigNoz, Hasura, Appsmith, ToolJet, Hoppscotch), AI (Sarvam, Composio, Emergent, Bolna, Smallest.ai, Simplismart), B2B SaaS (Atlan, Sprinto, Rocketlane, Zluri, SpotDraft, Atomicwork), fintech (Jar, FamPay, Plum, Dodo Payments), careers (Unstop), and deep tech (Pixxel, Skyroot, Ultrahuman). Each record has a one-line "why it's on the list".

**How I sourced it.** I used public sources that permit reading: company About pages and blogs, YC company pages, VC portfolio pages, funding coverage (TechCrunch, YourStory, Inc42, Entrepreneur India), university alumni pages and Wikipedia. **I did not scrape LinkedIn** or any site against its terms. LinkedIn URLs are stored only as links where a public source already gave them.

**Quality rules.**
- No fact without a source. If a founder's education or past employers weren't in a credible source, the field stays **empty** and the UI says "Not found in public sources".
- Aggregator-only claims (auto-generated profile sites) were dropped. For example, I dropped an unconfirmed college for one founder, and an "IIT" claim that turned out to belong to a different person with a similar name.
- I removed one startup (Portkey) during research because it had been acquired.
- I removed tech stacks I had inferred for closed-source companies. Stacks appear only where the code is public, because the email may say "your stack is what I build with".

**Scaling it.** Seed the list from accelerator and VC portfolio pages and funding news (structured, permitted sources), use an LLM to extract founder bios from those pages *with the source span kept*, then human-review a sample. Re-crawl funding news weekly for "why now" signals.

## Email-finding method

**Pipeline** (`scripts/find-emails.ts`, run on the real sample of all 53 founders):

1. **Published first.** Use any email the founder or company published (company site, press kit, a personal site, public GitHub commit metadata). This is the highest-confidence source and the most respectful of the founder's choice.
2. **Pattern candidates.** Generate `first@`, `first.last@`, `firstlast@`, `flast@`, `f.last@`, `firstl@` and `last@` on the company domain. A pattern confirmed for one founder is tried first for co-founders at the same domain.
3. **MX check.** A DNS MX lookup confirms the domain receives mail and identifies the provider (Google Workspace, Microsoft 365, Zoho), which affects how far a probe can be trusted.
4. **SMTP RCPT probe without sending.** Connect to the MX on port 25, `EHLO`, `MAIL FROM:<>`, `RCPT TO:<candidate>`, then `QUIT`. **No DATA is ever sent**, so nothing is delivered. 250 means the server accepts the address; 550 means it doesn't exist. Probes are rate-limited (about 1 per 1.2 s per server) and limited to 6 candidates per founder.
5. **Catch-all detection.** Before the candidates, probe a random address like `zz3f9a…@domain`. If the server accepts it, it accepts everything, so a 250 proves nothing. Those founders get the most common pattern, marked **"Best guess"**.
6. **Confidence and status.** Verified (0.95), catch-all best guess (0.45), unverified because of greylisting or no probe (0.3), or invalid (all rejected). The app shows this status on every founder, masks addresses, and ranks verified emails slightly higher as a tie-break.

**Results on the real sample (7 Dec 2026):**

| | Count |
|---|---|
| Domains with MX | 26 / 26 (24 Google Workspace, 2 Microsoft 365) |
| SMTP reachable | 26 / 26 |
| **Founder emails verified** | **20 / 53 (38%)**, all using the `first@domain` pattern |
| Catch-all domains | 15 / 26, so 30 founders get a pattern-based best guess |
| Greylisted (452) | 2 founders, at one domain |
| All patterns rejected | 1 founder (the address probably uses a different alias) |

The headline finding: **among small Indian startups whose server rejects unknown addresses, `first@domain` was correct every time (20/20)**. That makes it a strong prior for the catch-all domains too. Even so, I would not claim those as verified.

**Improving the catch-all 57%.** Catch-all is the real ceiling. Paid verifiers also return "accept-all/unknown" for these domains, so paying for verification alone doesn't fix it. What does help: (a) published addresses (GitHub commits, talks, blog bylines); (b) finder databases with observed addresses (Hunter and similar), only for the catch-all subset; (c) in production, bounce feedback from real sends, used to update the domain's pattern.

**Cost per 1,000 founders.** Vendor prices are from third-party 2026 comparisons and vendor pages; check them before purchase. ₹ at about ₹88/$.

| Step | How | Cost per 1,000 founders |
|---|---|---|
| Names + domains | Semi-automated research from public pages (about 1 min per startup with tooling) | about 8 hours of time, ₹0 cash |
| MX + SMTP probe | Own script on a VPS that allows port 25 (about $5/month; most clouds, including Vercel/AWS by default, block port 25) | ≈ ₹0–50 amortised |
| Greylisted/unknown (about 5%) | Bulk verifier, e.g. MillionVerifier at about $3.7–3.9 per 1k (10k tier) | ≈ ₹20 |
| Catch-all (about 55–60%) | Finder lookup, e.g. Hunter Starter ($49/month for about 2,000 credits, 1 credit per find) → ≈ $14 for about 570 lookups | ≈ ₹1,200 |
| **Total: DIY only** | patterns + MX + probe, catch-all left as best guess | **≈ ₹50–100** |
| **Total: DIY + finder for catch-all** | recommended | **≈ ₹1,200–1,400** |
| Fully outsourced, for comparison | finder + verifier for every founder (Hunter at 1.5 credits each, or Apollo seats) | ≈ ₹3,000–5,000+ |

## Matching and personalisation

**Matching is explainable by construction.** The score is a sum of named signals, and each one produces a `Reason` with a chip label (shown in the UI) and, when it is a specific true statement, a first-person sentence the email may use:

| Signal | Points | Example reason |
|---|---|---|
| Same school (canonicalised, e.g. "IIT-B" = "IIT Bombay") | 25 | "Both IIT Delhi" |
| Same past company | 20 | "Both worked at Zomato" |
| Founder's own path overlaps your evidence | 12 | "Girish also worked on hiring and careers" (he built Recruiterbox, an ATS; you designed one) |
| Sector you picked | 15 | "Developer tools, a sector you picked" |
| Tech-stack overlap (public stacks only) | 5 per shared skill, max 15 | "Uses TypeScript, Java and React" |
| Shared topic, backed by CV evidence | 10 each, max 2 | "Analytics and observability, like your Trailmark" |
| City / stage preference | 3 / 2 | |
| Tie-breaks | +3 for the CTO when you want an engineering role; + email confidence | |

Topics are matched with the **same keyword dictionary on both sides** (CV bullets and projects vs. startup tags and one-liner), so a topic match always has evidence on both sides. I also handled the false positives I found while testing: "Applicant **Tracking**" isn't analytics, "**engine**ering" isn't an engine, and "Row Level **Security**" isn't a security interest.

**Keeping emails true.** The composer is deterministic and can only use three kinds of material:
1. reason sentences produced by the matcher (true on both sides by construction),
2. your own extracted and **user-reviewed** facts and evidence, and
3. the startup's sourced one-liner.

Each sentence carries its provenance, so the review screen highlights it (lilac = shared, cyan = from your CV, pink = about the startup) and shows the underlying fact on hover. A unit test checks that a draft names no company or school that isn't in its facts. If there's no personal overlap, the email doesn't invent one: it leads with your best work and the startup itself.

**Keeping emails personal.** The opener is the strongest *personal* overlap (school, company, or the founder's own path), then a one-line intro, why this startup, at most two pieces of evidence, and a specific small ask (a 15-minute chat about the role you named). About 100 words, three tones, and the user can rewrite it.

## Tools and AI used

- **Claude Code (Claude Opus 5.5)** as the coding agent: writing the phased plan, web research for the startup database (every fact then tied to a source URL), implementation, tests, and visual QA through headless-browser screenshots of the full flow. I made the product decisions at explicit checkpoints, including the UI direction.
- **No LLM at runtime.** I chose this deliberately: it costs nothing, works on the hosted demo with no keys, and makes hallucination impossible by construction. The trade-off is less varied prose.
- **Open-source and free tools:** Next.js 16, React 19, TypeScript, Tailwind CSS v4, `unpdf` (pdf.js) for CV text, `zod` for validation, `zustand` for client state, `nodemailer` for Gmail SMTP, Node's `dns`/`net` for MX lookups and SMTP probes, Vitest, Playwright for walkthrough screenshots, Vercel Hobby for hosting, Google Fonts (Bricolage Grotesque, IBM Plex).
- **Optional next step:** a local open-model rewrite (e.g. Qwen or Llama via Ollama) that may only rephrase. A post-check rejects any proper noun or number not in the facts and falls back to the template.

## Tech stack and architecture

```
Browser (Next.js client, 5-step wizard)
  state: profile, matches, picks, drafts, outreach log -> localStorage (zustand)
        │  /api/parse-cv   /api/startups   /api/match   /api/draft   /api/send
Next.js route handlers (Vercel serverless, Node)
  cv/extract.ts   PDF -> text -> sections -> dictionaries/regex -> ProfileFacts + evidence
  match/score.ts  ProfileFacts × Founder -> score + Reasons
  email/compose   Reasons + your facts + startup one-liner -> draft with sentence provenance
  mail/send.ts    nodemailer (Gmail SMTP); recipient hard-locked to TEST_RECIPIENT
        │ reads (bundled at build)
data/startups.json + data/email-verification.json   <- scripts/find-emails.ts (run locally, needs port 25)
```

**Why these choices.**
- *One Next.js app* for UI and API: one deploy, free hosting, a typed contract shared end to end.
- *Data as versioned JSON in the repo:* small, auditable (diffs show what changed and where it came from), no database to run, and the email pipeline writes a separate verification file.
- *Browser storage for user data:* the brief is a single-user demo, so there's no auth and no personal data on my server. The CV is parsed in memory and discarded.
- *Rules before models:* deterministic extraction and composition are testable, free, and truthful; an editable review step absorbs extraction mistakes.
- *Safety in code, not in policy:* the send route ignores any recipient from the client, and a unit test asserts delivery only to `TEST_RECIPIENT`.

## Costs

**Running it today: ₹0.** Vercel Hobby, no database, no paid APIs, Gmail SMTP from my own account for test sends, and the email-verification script run from my laptop.

**At scale (e.g. 10,000 active users a month, each emailing about 30 founders):**

| Item | Choice | Monthly (approx., check before committing) |
|---|---|---|
| Hosting | Vercel Pro (Hobby is non-commercial only) | about $20 per seat |
| Database | Managed Postgres (Neon/Supabase) for users, drafts and the outreach log | $0–25 |
| Sending | Users send from their own Gmail/Outlook via OAuth (best deliverability, no cost to us) | $0 |
| Verification box | VPS with port 25 for MX/SMTP probes | about $5 |
| Email data | Finder lookups only for catch-all founders, cached and shared across users | ≈ ₹1,300 per 1,000 *new* founders, once |
| Optional LLM rewrite | Small open model on a serverless GPU or an open-model API | a few dollars per 100k drafts at about 300 tokens each |

The founder database is a shared asset: each founder is verified once and reused by every user, so data costs fall per user as usage grows.

## Limitations and trade-offs

- **Small database (26 startups, 53 founders).** I chose sourced quality over size, as the brief asked. Some founders have sparse backgrounds because their details aren't public, so they rank lower instead of getting invented facts.
- **57% of founders are on catch-all domains**, so their emails are pattern guesses, labelled "Best guess". I didn't pay for finder lookups.
- **Rule-based CV parsing** works well on standard one-column CVs (tested on my own CV and a synthetic one). Multi-column or unusual CVs may miss fields. The editable review step and paste-text option are the mitigation.
- **Prose variety.** Template composition is truthful but less varied than an LLM. I cut the optional LLM rewrite to protect the "every line is true" guarantee within the time I had.
- **No reply detection.** Status updates are manual; there's a 4-day follow-up reminder but no Gmail inbox sync.
- **Single user, browser storage:** no accounts, no multi-device sync.
- **Test sends only.** On the hosted demo without SMTP configured, "Send" opens a prefilled Gmail draft for you to send to yourself. With SMTP env vars set, it sends a real test email to `TEST_RECIPIENT`.

## Beyond the product

**What I'd add to the reference workflow**
1. **Warm paths before cold.** Proofr's community is the moat: "3 Proofr members have worked with this founder; ask for an intro" beats any cold email. Cold email should be the fallback.
2. **"Why now" triggers.** Funding announcements, new job posts and launches, so emails go out when a founder is hiring and can say something timely.
3. **Proof of work per founder.** Auto-generate a one-page "why me for your startup" link (relevant projects, a small teardown or idea for their product). This turns "hire me" into "here's what I'd do".
4. **Sequences with reply detection.** Read-only Gmail scope, auto-pause on reply, one polite follow-up, then stop.
5. **A founder-side opt-in.** Founders mark themselves "open to intern pings", with preferred channel and topics. Cold becomes consented, and Proofr gets a two-sided marketplace with a supply of hiring signal.
6. **A learning loop.** Track reply rate per signal, template and sector, and re-weight the matcher with the data.

**How I'd engineer it to scale**
- Postgres + pgvector for founders, users and embeddings, with the deterministic signals kept for explainability and embeddings used only for topic similarity.
- A job queue (BullMQ or SQS) for verification, enrichment and sending; per-domain probe rate limits; a cache of verification results with re-checks after 90 days.
- Sending through users' own mailboxes via OAuth, with daily caps, an SPF/DKIM/DMARC check on the user's domain, and bounce handling that feeds back into the domain's email pattern.
- An audit trail of which facts produced which email, to support moderation and the "every line is true" promise.

**How I'd shape its direction.** The product's north-star metric shouldn't be emails sent. It should be **positive replies per email sent**. That pushes everything towards fewer, truer, better-timed emails and warm intros, which suits founders (less spam) and suits Proofr (a community that founders actually want to hear from). The cold-email tool becomes the wedge into a hiring network.
