/*
 * PlainInvoice configuration.
 *
 * ── YOUR 5 LINES TO EDIT (see LAUNCH.md) ────────────────────────────
 * After creating your Lemon Squeezy store and a "PlainInvoice Pro"
 * product ($29, one-time, "Generate license keys" enabled), fill in:
 *
 *   CHECKOUT_URL — the product's checkout link, e.g.
 *                  "https://yourstore.lemonsqueezy.com/buy/xxxxxxxx"
 *
 * Leave CHECKOUT_URL empty ("") and the Buy button shows "coming soon"
 * while everything else keeps working.
 * ─────────────────────────────────────────────────────────────────────
 */
window.PLAININVOICE_CONFIG = {
  CHECKOUT_URL: "",
  PRICE_LABEL: "$29 one-time",
  LICENSE_VALIDATE_URL: "https://api.lemonsqueezy.com/v1/licenses/validate",
  SITE_URL: "https://plaininvoice-app.github.io/plaininvoice/",
};
