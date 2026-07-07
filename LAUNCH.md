# LAUNCH.md — your 30-minute part

The site is live and fully functional in free mode. Two things only you can do: connect payments (requires your identity for the payment account) and a one-time round of distribution. Do them in this order.

---

## Part 1 — Connect payments (~15 min)

Lemon Squeezy is the merchant of record: they run the checkout, handle card processing, and remit sales tax/VAT worldwide, so a one-person operation stays fully compliant. They take 5% + 50¢ per sale; there are no monthly fees.

1. Sign up at **https://app.lemonsqueezy.com/register** and create a store (e.g. name "PlainInvoice").
2. **Products → New product**:
   - Name: `PlainInvoice Pro`
   - Price: **$29**, one-time purchase
   - In the product's settings, enable **"Generate license keys"** (set activation limit to something generous like 5).
   - Description (paste): *Unlocks four extra invoice templates, logo upload, saved clients, a saved line-item library, one-click invoice duplication, and removes the footer credit line. One-time purchase — no subscription. Your invoice data always stays on your own device.*
3. Click **Share** on the product and copy the checkout link (looks like `https://yourstore.lemonsqueezy.com/buy/xxxxxxxx-xxxx-...`).
4. Open `js/config.js` in this repo and paste it:
   ```js
   CHECKOUT_URL: "https://yourstore.lemonsqueezy.com/buy/xxxxxxxx-...",
   ```
5. Commit and push:
   ```sh
   git add js/config.js && git commit -m "Connect checkout" && git push
   ```
   GitHub Pages redeploys automatically in ~1 minute. The "Buy Pro" button goes live.
6. **Test it:** in Lemon Squeezy, keep the store in *test mode* first, buy with the test card (`4242 4242 4242 4242`), take the license key from the receipt, and activate it at `https://madhoolikab.github.io/plaininvoice/pro.html`. When it works, flip the store to live mode (Lemon Squeezy will ask for payout details/identity — that's the part only you can do).

## Part 2 — Distribution (~15 min once, then optional)

Traffic is what turns this into revenue. The SEO pages will compound over 2–6 months on their own, but each of these gives an immediate backlink and trickle of visitors. Honest listings only — the tool genuinely is free and private, so say exactly that.

**Submit the URL (`https://madhoolikab.github.io/plaininvoice/`) to:**

- [ ] **Google Search Console** — https://search.google.com/search-console → add property → submit `sitemap.xml`. This is the highest-value 3 minutes on this list.
- [ ] **AlternativeTo** — https://alternativeto.net/manage-item/ (list as alternative to Invoice Simple / Zoho Invoice / invoice-generator.com)
- [ ] **Product Hunt** — https://www.producthunt.com/posts/new (see draft below; launch on a Tue–Thu)
- [ ] **Indie Hackers** — post in "Product launch" group
- [ ] **ToolFinder / free-for.dev / awesome-selfhosted-adjacent lists** — any "free tools" directory you find; each backlink helps rankings.

**Reddit (2–3 posts max, honest tone, engage with replies):** r/freelance, r/smallbusiness, r/SideProject. Draft:

> **I built a free invoice generator with no signup and no server — your data literally can't leave your browser**
>
> I kept seeing "free" invoice tools that demand an account and then store your whole client list on their servers. So I made PlainInvoice: a static page that generates clean PDF invoices entirely in your browser. No accounts, no analytics, no uploads — the privacy claim is verifiable because there's no backend at all (code is on GitHub).
>
> Free version is unlimited. There's an optional $29 one-time Pro tier (more templates, logo, saved clients) which is how I keep it running. Feedback very welcome.

**Product Hunt draft:**
- Tagline: *Invoices that never leave your browser*
- First comment: same story as the Reddit post, plus "ask me anything about building it with zero dependencies".

## What to expect

- **Weeks 1–4:** indexing; a few visits/day from directories. Revenue $0–50.
- **Months 2–6:** long-tail pages ("self employed invoice template", etc.) start ranking; typical conversion for a tool like this is 0.5–2% of engaged visitors. 20–40 sales/month ≈ **$550–1,100** — the target band. Not guaranteed; it scales with rankings.
- **Boosters (optional, later):** a custom domain (~$10/yr) noticeably helps SEO trust — buy one, point it in repo Settings → Pages, and update `SITE_URL` in `js/config.js`, the canonicals, and `sitemap.xml`. Adding 2–3 more landing pages per month (e.g. "photography invoice template", "invoice template UK") compounds; ask Claude Code to generate them in this repo's style.

## Hiding your username from the URL

The site content never shows your name, but the GitHub Pages URL (`madhoolikab.github.io/...`) contains your GitHub username. Two fixes, in order of preference:

1. **Custom domain (~$10/yr, best for SEO too).** Buy something like `plaininvoice.com` (Namecheap/Porkbun), then: repo → Settings → Pages → Custom domain, add the DNS records GitHub shows, and ask Claude Code to update `SITE_URL`, every canonical/OG URL, and `sitemap.xml` to the new domain.
2. **Free GitHub organization (5 min, $0).** Create an org at https://github.com/organizations/plan (choose Free) named e.g. `plaininvoice-app`, then transfer the repo (repo → Settings → Danger Zone → Transfer, or ask Claude Code to run the transfer via `gh api` once the org exists). Re-enable Pages after transfer. New URL: `plaininvoice-app.github.io/plaininvoice` — no personal username. Claude Code can then update all hardcoded URLs in one pass.

Either way the old URL should redirect or be resubmitted in Search Console — do the switch *before* heavy distribution if the URL matters to you.

## Support

Buyers reply to their Lemon Squeezy receipt email (goes to your account email) or open GitHub issues. Expect near-zero volume — there's no server to break.
