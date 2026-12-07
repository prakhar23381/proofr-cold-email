# Tally form: text to paste

## Your database and founder-email approach

26 Indian startups and 53 founders that I'd want to work at: mostly seed to Series C, product and engineering-heavy, with a strong team signal. The mix covers open-source devtools (Plane, SigNoz, Hasura, Appsmith, ToolJet, Hoppscotch), AI (Sarvam, Composio, Emergent, Bolna, Smallest.ai, Simplismart), B2B SaaS, fintech, careers (Unstop) and deep tech. Every founder fact has source URLs from company pages, YC/VC portfolio pages and funding coverage. I did no LinkedIn scraping; where a background isn't public, the field stays empty instead of being guessed.

Founder emails: published sources first, then common patterns on the company domain, then an MX lookup, then an SMTP RCPT probe that never sends DATA (so nothing is delivered), with catch-all detection using a random address. On the real sample: 26/26 domains have MX, 20/53 founder emails were verified (all `first@domain`), 15 domains are catch-all (30 founders marked "best guess"), 2 were greylisted and 1 had every pattern rejected. Cost per 1,000 founders: about ₹50–100 doing it yourself (a $5 VPS with port 25), or about ₹1,200–1,400 if you also use a finder like Hunter for just the catch-all subset. Fully outsourced costs about ₹3,000–5,000+.

## Beyond the product (short)

Warm paths before cold (use the Proofr community graph for intros); "why now" triggers from funding and job posts; a per-founder proof-of-work page; sequences that stop on reply; a founder-side opt-in that turns cold email into a consented two-sided marketplace; and optimising for positive replies per email, not volume. Details are in the Methodology Doc.
