# CLAUDE.md

PlainInvoice — privacy-first invoice generator. Static site, **zero dependencies, zero build step**. Live at https://plaininvoice-app.github.io/plaininvoice/ via GitHub Pages (main branch, root). Pushing to `main` deploys automatically in ~1 minute.

## Architecture

- `index.html` — the app: editor form (left) + live invoice preview (right). PDF export = `window.print()` with `css/print.css`.
- `js/app.js` — all app logic in one IIFE. State is a single object persisted to localStorage (`plaininvoice.doc`); saved clients (`plaininvoice.clients`) and the line-item library (`plaininvoice.itemlib`) are separate keys.
- `js/config.js` — **user-managed payment config.** Never overwrite `CHECKOUT_URL`; empty string means the Buy button shows "coming soon".
- `js/license.js` — Pro licensing: validates keys against Lemon Squeezy's public CORS-enabled `licenses/validate` endpoint; caches in localStorage (`plaininvoice.license`).
- `css/app.css` (editor UI), `css/templates.css` (invoice document + 6 template variants), `css/print.css`, `css/site.css` (marketing pages).
- Marketing/SEO pages: `pro.html`, `privacy.html`, `terms.html`, and landing pages as subdirectories (`free-invoice-template/index.html` etc.).

## Hard rules

- **No servers, no analytics, no external requests** except the Lemon Squeezy license check. The privacy claim ("data never leaves your device") is the product's core promise — don't add anything that violates it, including CDN scripts and web fonts.
- **No user data in the site owner's name.** Keep the owner's personal name/username out of visible page content.
- Render user-entered data with DOM APIs (`textContent`), never string-interpolated `innerHTML`.
- The site is hosted at a subpath (`/plaininvoice/`), so all links/assets must be relative (`../css/...` from landing pages). `404.html` is the only file allowed absolute paths.
- ES5-style vanilla JS (var, function callbacks) to match the existing code; no frameworks, no npm packages.

## Free vs Pro gating

Templates are declared in the `TEMPLATES` array in `js/app.js` with a `pro` flag (free: Classic, Modern). Pro-only features go through `gatePro("Feature name")` which redirects non-Pro users to `pro.html`. When changing what's free vs Pro, update the copy everywhere it's mentioned: `pro.html` feature list, `README.md`, `LAUNCH.md` product description, and the landing pages.

## Adding a landing page

Copy the structure of `free-invoice-template/index.html` (header, canonical URL, meta description, useful content, CTA buttons to `../`, cross-links to sibling guides, footer). Then add the URL to `sitemap.xml` and cross-link it from at least one existing page.

## Verification

```sh
for f in js/*.js; do node --check "$f"; done
npx --yes serve -l 4173 .   # then:
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu \
  --virtual-time-budget=4000 --dump-dom http://localhost:4173/ 2>/dev/null | grep -c "Total due"
```

A working app render contains `Invoice #`, `Total due`, and `tpl-swatch` elements; stderr should contain no `Uncaught` errors. After pushing, spot-check the live URL the same way (Pages takes ~1 min to rebuild).
