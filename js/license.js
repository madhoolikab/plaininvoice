/* Pro license handling: validate against Lemon Squeezy, cache in localStorage. */
(function () {
  "use strict";

  var CFG = window.PLAININVOICE_CONFIG || {};
  var STORAGE_KEY = "plaininvoice.license";

  function getStored() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function store(licenseKey) {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ key: licenseKey, activatedAt: new Date().toISOString() })
      );
    } catch (e) {
      /* storage full/blocked — Pro simply won't persist */
    }
  }

  function clear() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {}
  }

  function isPro() {
    var lic = getStored();
    return !!(lic && lic.key);
  }

  /*
   * Validate a key with Lemon Squeezy. The /licenses/validate endpoint is
   * public and CORS-enabled, so this works from a static site.
   * Calls done(err, ok, message).
   */
  function validate(licenseKey, done) {
    licenseKey = (licenseKey || "").trim();
    if (!licenseKey) return done(null, false, "Please enter a license key.");
    if (!CFG.LICENSE_VALIDATE_URL) return done(null, false, "Licensing is not configured yet.");

    fetch(CFG.LICENSE_VALIDATE_URL, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ license_key: licenseKey }),
    })
      .then(function (res) { return res.json().catch(function () { return {}; }); })
      .then(function (data) {
        if (data && data.valid) {
          store(licenseKey);
          done(null, true, "License activated — Pro features unlocked on this device.");
        } else {
          var msg = (data && data.error) || "That license key is not valid.";
          done(null, false, msg);
        }
      })
      .catch(function (err) {
        done(err, false, "Could not reach the license server. Check your connection and try again.");
      });
  }

  window.PlainInvoiceLicense = {
    isPro: isPro,
    validate: validate,
    deactivate: clear,
  };
})();
