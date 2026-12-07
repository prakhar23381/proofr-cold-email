# Tally form: answers to paste

**Link to your tool:** https://common-ground-outreach.vercel.app (click "Use a sample CV" to try the whole flow in about a minute)

**GitHub repository:** https://github.com/prakhar23381/proofr-cold-email

## Your startup database

26 Indian startups and 53 founders, stored as versioned JSON in the repo (`data/startups.json`, with a CSV export). They span open-source developer tools (Plane, SigNoz, Hasura, Appsmith, ToolJet, Hoppscotch), AI (Sarvam, Composio, Emergent, Bolna, Smallest.ai, Simplismart), B2B SaaS (Atlan, Sprinto, Rocketlane, Zluri, SpotDraft, Atomicwork), fintech (Jar, FamPay, Plum, Dodo Payments), careers (Unstop) and hardware and space tech (Pixxel, Skyroot, Ultrahuman).

I sourced them from company sites, YC and VC portfolio pages, and funding coverage. Every founder fact links to its source, and I did no LinkedIn scraping. Where a founder's background isn't public, the field stays empty instead of being guessed.

How I chose them: I'd want to work at each one as a software engineer. They're mostly seed to Series C, so an intern ships real work. They're product- and engineering-led, often open source, so I can read their code before writing to them. Each has a clear team or traction signal. Each entry has a "why it's on the list" line, which the app shows on the profile page.

## Founder emails: method and cost per 1,000

Method, in order: published addresses first, then common patterns on the company domain (first@, first.last@, and so on), then an MX lookup, then an SMTP RCPT probe that never sends DATA, so nothing is delivered. A random-address probe detects catch-all domains. A pattern confirmed for one founder is reused for their co-founders. Every email in the app carries a confidence label: verified, best guess (catch-all), unverified or invalid.

Results on the real data: all 26 domains have MX records, and 20 of 53 emails are verified (all `first@domain`). 15 domains are catch-all, so 30 founders are marked "best guess". 2 were greylisted and 1 had every pattern rejected.

Cost per 1,000 founders: about ₹50–100 doing it yourself on a $5 VPS with port 25 open. About ₹1,200–1,400 if you add a paid finder like Hunter for only the catch-all subset. About ₹3,000–5,000+ if it's fully outsourced. The Methodology Doc has the breakdown.

## AI tools

- **Claude Code (Claude Opus 5.5)** as my coding agent. It wrote the phased plan, did web research for the database (I tied every fact to a source), implemented and tested the app, and checked the flow with headless-browser screenshots. I made the product decisions at set checkpoints: the step-by-step flow, the visual direction, the extra features and the name.
- **No AI at runtime, by design.** CV parsing, matching and email writing are rules-based. That makes them free and testable, and they can't make anything up: every sentence in a draft traces back to a real fact, and the app highlights which one.

## Tech stack

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, zustand (state saved in the browser).
- **Backend:** Next.js route handlers on Vercel serverless (Node), zod for validation, unpdf for reading CVs, nodemailer with Gmail SMTP for test sends (the recipient is locked to my own inbox in code).
- **Data:** JSON in the repo instead of a database. It's small and auditable, and a Node script using dns/net does the MX and SMTP checks.
- **Testing:** Vitest, plus Playwright for screenshots.
- **Hosting:** Vercel Hobby (free). No paid APIs or models.

## Beyond the product (optional)

- Warm paths before cold: use the Proofr community graph to find a mutual intro first.
- "Why now" triggers from funding news and new job posts, so outreach lands when a team is hiring.
- A proof-of-work page for each founder that shows the work most relevant to them.
- Follow-up sequences that stop as soon as someone replies.
- A founder-side opt-in, which turns cold email into a consented two-sided marketplace.
- Optimise for positive replies per email sent, not for volume.

The Methodology Doc has more detail.
