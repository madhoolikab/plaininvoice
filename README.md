# PlainInvoice

A privacy-first invoice generator for freelancers. Runs entirely in the browser — no server, no accounts, no analytics. Invoice data lives in localStorage and never leaves the device.

**Live:** https://plaininvoice-app.github.io/plaininvoice/

- **Free:** unlimited invoices, Classic & Modern templates, auto-calculated totals/tax/discount, 19 currencies, print-to-PDF.
- **Pro ($29 one-time, via Lemon Squeezy):** 4 extra templates, logo upload, saved clients, saved line-item library, one-click duplicate with auto-numbering, no footer credit.

## Architecture

Plain HTML/CSS/JS — zero dependencies, zero build step. Everything below runs on the visitor's device; the only network request the app ever makes is the optional Pro license check.

```mermaid
flowchart LR
    subgraph browser["Visitor's browser (everything happens here)"]
        html["index.html<br/>editor + live preview"]
        app["js/app.js<br/>state, rendering, totals"]
        config["js/config.js<br/>checkout URL & site config"]
        license["js/license.js<br/>Pro key validation"]
        css["css/templates.css<br/>6 invoice templates"]
        print["css/print.css<br/>window.print() → PDF"]

        subgraph ls["localStorage"]
            doc[("plaininvoice.doc<br/>current invoice")]
            clients[("plaininvoice.clients<br/>saved clients")]
            itemlib[("plaininvoice.itemlib<br/>line-item library")]
            lic[("plaininvoice.license<br/>cached license")]
        end

        html --> app
        config --> app
        app <--> doc
        app <--> clients
        app <--> itemlib
        app --> css
        css --> print
        license <--> lic
    end

    pages["GitHub Pages<br/>static hosting"] -->|"serves files"| html
    license -.->|"only external request<br/>(Pro users, optional)"| lemon["Lemon Squeezy<br/>licenses/validate"]
```

### Pro license flow

```mermaid
sequenceDiagram
    participant U as User
    participant A as App (js/license.js)
    participant LS as localStorage
    participant L as Lemon Squeezy API

    U->>A: paste license key
    A->>L: POST /v1/licenses/validate (CORS, public)
    L-->>A: valid + product match
    A->>LS: cache under plaininvoice.license
    Note over A,LS: later visits read the cache —<br/>no repeat network calls
    A-->>U: Pro features unlocked
```

No invoice data is ever sent anywhere — the license check transmits only the key itself.

## Development

Serve locally: `npx serve .` (or any static server) and open the URL. There is nothing to install or compile; edit a file and refresh.

Pushing to `main` deploys to GitHub Pages automatically (~1 minute).

## Going live with payments

See [LAUNCH.md](LAUNCH.md) — one config value in `js/config.js` connects the checkout.
