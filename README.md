# Common Ground

A cold-emailing tool for students and early-career engineers who want to work at Indian startups. Upload your CV, get a ranked list of founders you have real overlap with, and send short emails where **every sentence is traceable to a fact**: yours, the founder's, or the startup's.

**Live:** https://common-ground-outreach.vercel.app. Click **Use a sample CV** to try the whole flow in about a minute.

Built for the Proofr founding full-stack internship assignment. The methodology (data sourcing, email finding, costs, trade-offs) is in [docs/METHODOLOGY.md](docs/METHODOLOGY.md).

![Review and send](docs/screens/review.png)

## The flow

1. **Your background.** Upload a PDF CV, or paste text. It's parsed in memory and never stored. Schools, companies, skills and "what you've built" by topic appear as editable facts. Add what you're asking for, plus sectors, cities and stage.
2. **Find people.** 53 founders across 26 Indian startups, ranked by a transparent score. Every point comes from a named reason (same school, same past company, shared stack, a topic you've both worked on).
3. **Profiles.** Founder background, the startup, a *shared ground* card (you ↔ founder), and source links for every fact.
4. **Review & send.** A fact-grounded draft per founder, with tone and length options. Hover any sentence to see the fact behind it. Edit freely. Keyboard: `J`/`K` move through the queue, `E` edits, `⌘↵` sends.
5. **Track.** Status per founder (drafted, sent, replied, meeting, no response, closed), a follow-up reminder after 4 days, notes, history and CSV export.

> **Safety:** the server sends only to `TEST_RECIPIENT`. The founder's address appears masked in the subject line (`[TEST → would go to ar***@appsmith.com]`) and is never a recipient. A unit test enforces this. Without SMTP configured, "Send" opens a prefilled Gmail draft for you to send to yourself.

## Run it locally

```bash
pnpm install
cp .env.example .env.local   # optional: Gmail SMTP for real test sends
pnpm dev                     # http://localhost:3000
pnpm test                    # vitest: extraction, matching, composition, send safety
```

| Env var | Purpose |
|---|---|
| `GMAIL_USER`, `GMAIL_APP_PASSWORD` | Gmail account plus [app password](https://myaccount.google.com/apppasswords) used to send test emails |
| `TEST_RECIPIENT` | The **only** address any email is ever sent to (your own) |

No API keys, no paid services, no database. Secrets live only in `.env.local` or Vercel env vars, and `.env*` is git-ignored.

## Data scripts

```bash
pnpm emails:find   # find + verify founder emails: patterns -> MX -> SMTP RCPT probe (no email sent) -> catch-all check
pnpm db:export     # validate data/startups.json and export data/startups.csv
```

`emails:find` needs outbound port 25, which many cloud hosts block. Run it from a machine or VPS that allows it. Results are written to `data/email-verification.json`. Last run: 26/26 domains have MX records, **20 of 53 founder emails were verified**, 15 domains are catch-all (30 founders get a pattern guess), 2 were greylisted and 1 had every pattern rejected.

## How it's built

```
src/lib/cv/extract.ts     PDF text (unpdf) -> sections -> dictionary + regex extraction -> ProfileFacts (+ per-topic evidence)
src/lib/dict.ts           canonical schools / companies / skills / topics with aliases
src/lib/match/score.ts    weighted, explainable scoring; each signal emits a Reason (chip label + true email sentence)
src/lib/email/compose.ts  deterministic composer: only reason sentences, your facts and the startup one-liner; sentence-level provenance
src/lib/mail/send.ts      nodemailer via Gmail SMTP, recipient hard-locked to TEST_RECIPIENT; compose-link fallback
src/app/api/*             parse-cv, startups (emails masked), match, draft, send
src/components/steps/*    the five wizard steps; state in localStorage (zustand)
data/startups.json        hand-sourced database, every founder fact has source URLs
scripts/find-emails.ts    email finder/verifier
```

Next.js 16 (App Router) + TypeScript + Tailwind CSS v4, deployed on Vercel Hobby. Fonts: Bricolage Grotesque, IBM Plex Sans and IBM Plex Serif (the email is set in serif so it reads like a letter).

## Limitations

- CV extraction is rule-based. It's tuned for common one-column CVs, and unusual layouts may miss fields; every field is editable.
- The database is small on purpose (26 startups, 53 founders), and every claim has a source. Where a founder's background isn't public, the field stays empty instead of being guessed.
- State lives in the browser (single user, no accounts).
- No LLM: drafts are template-based so they can't invent facts. An optional local-model rewrite step is described in the methodology.
