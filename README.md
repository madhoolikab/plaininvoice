# PlainInvoice

A privacy-first invoice generator for freelancers. Runs entirely in the browser — no server, no accounts, no analytics. Invoice data lives in localStorage and never leaves the device.

**Live:** https://plaininvoice-app.github.io/plaininvoice/

- **Free:** unlimited invoices, Classic & Modern templates, auto-calculated totals/tax/discount, 19 currencies, print-to-PDF.
- **Pro ($29 one-time, via Lemon Squeezy):** 4 extra templates, logo upload, saved clients, saved line-item library, one-click duplicate with auto-numbering, no footer credit.

## Stack

Plain HTML/CSS/JS, zero dependencies, zero build step. Hosted on GitHub Pages. Pro licenses are validated client-side against Lemon Squeezy's public `licenses/validate` endpoint.

## Development

Serve locally: `npx serve .` (or any static server) and open the URL.

## Going live with payments

See [LAUNCH.md](LAUNCH.md) — one config value in `js/config.js` connects the checkout.
