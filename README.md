# KAD Design Alterations: demo site (v1)

Live demo: https://corbancarroll-1.github.io/kad-design-alterations-demo/

Concept site for KAD Design Alterations, 1619 Williams Drive, Georgetown, TX 78628, (512) 868-5345.
Plain HTML/CSS/JS, no build. Preview with `python3 -m http.server` in this folder.

## What it does for KAD
Reviews say prices and the wait (about 3 weeks) surprise people. So the site leads with:
- **Price guide**: tabbed, receipt-style list of starting prices (Everyday, Suits & formal, Bridal, Upholstery & home).
- **Turnaround**: typical times, a "When will it be ready?" pickup estimator (skips Sundays, adds a week in busy season) and a wedding fitting planner (10, 4 and 1 week before the date).
- **Request a quote** form (phone or email), live "Open now" status in Texas time, hours with today highlighted.

## Look
Bodoni Moda (display, couture) + Schibsted Grotesk (text), self-hosted. Navy, warm paper, tailor's-chalk yellow and pin red.
Motifs: scrolling tape measure, fabric swatch cards with pinked edges, torn-receipt price ticket, stitch lines that sew in on scroll, count-up stats.

## Facts used (from public listings, Dec 2026)
- Address, phone, services (bridal, suit/tux, mending, upholstery, draperies, slipcovers, bedspreads/skirts, pillow covers, leatherwork), "We guarantee our work and your satisfaction": tex.biznet-us.com listing.
- 4.8 stars / 98 reviews, owner/lead "Kim", hours: BestProsInTown. Hours Mon–Fri 10–6:30, Sat 10–4:30 from MapQuest.
- Customer since 2008 (review), review excerpts: Yelp via MapQuest and BestProsInTown.
- No live website found (old domain kaddesignalterations.com no longer loads). No Facebook page found while signed out.

## GUESSES: confirm with KAD before launch
- **All prices** are sample starting prices based on typical Central Texas rates.
- **Turnaround times** (7–10 days, 1–2 weeks, 2–3 weeks, 8–10 weeks for gowns) and the busy-season extra week.
- **Hours**: listings disagree (another lists Mon–Fri 10–5, Sat 10–4).
- "18+ years" stat is from one customer saying they've used KAD since 2008.
- Leatherwork wording and the "how it works" steps.

## Images
Real photos from KAD's public BestProsInTown listing (shop front room, lace garter, bolero), saved as WebP in `assets/img/` with alt text. Listing photos showing customers' faces were left out on purpose. The hero stays an SVG illustration.

## Before going live
Wire the form to a real endpoint and validate on the server; add its host to `connect-src`/`form-action` in `_headers` and `vercel.json`. Security headers and strict CSP are already set.

GitHub Pages ignores `_headers` and `vercel.json`, so on the demo only the `<meta>` CSP applies. Host on Netlify, Cloudflare Pages or Vercel for the full header set.
