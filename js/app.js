/* PlainInvoice — invoice editor, live preview, print-to-PDF. No server, no tracking. */
(function () {
  "use strict";

  var DOC_KEY = "plaininvoice.doc";
  var CLIENTS_KEY = "plaininvoice.clients";
  var ITEMLIB_KEY = "plaininvoice.itemlib";

  var TEMPLATES = [
    { id: "classic", name: "Classic", color: "#1d3557", pro: false },
    { id: "modern", name: "Modern", color: "#e63946", pro: false },
    { id: "minimal", name: "Minimal", color: "#999999", pro: true },
    { id: "bold", name: "Bold", color: "#14181f", pro: true },
    { id: "elegant", name: "Elegant", color: "#b3985a", pro: true },
    { id: "compact", name: "Compact", color: "#457b9d", pro: true },
  ];

  var CURRENCIES = ["USD", "EUR", "GBP", "INR", "CAD", "AUD", "NZD", "CHF", "SEK", "NOK", "DKK", "JPY", "SGD", "HKD", "ZAR", "BRL", "MXN", "PLN", "AED"];

  function isPro() {
    return window.PlainInvoiceLicense && window.PlainInvoiceLicense.isPro();
  }

  /* ---------- state ---------- */

  function today(offsetDays) {
    var d = new Date();
    d.setDate(d.getDate() + (offsetDays || 0));
    return d.toISOString().slice(0, 10);
  }

  function defaultState() {
    return {
      template: "classic",
      currency: "USD",
      from: { name: "", address: "", logo: "" },
      to: { name: "", address: "" },
      number: "INV-001",
      date: today(0),
      due: today(14),
      items: [{ desc: "", qty: 1, rate: 0 }],
      taxRate: 0,
      discountRate: 0,
      notes: "",
    };
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(DOC_KEY);
      if (!raw) return defaultState();
      var s = JSON.parse(raw);
      var d = defaultState();
      for (var k in d) if (!(k in s)) s[k] = d[k];
      if (!Array.isArray(s.items) || !s.items.length) s.items = d.items;
      return s;
    } catch (e) {
      return defaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(DOC_KEY, JSON.stringify(state));
    } catch (e) {
      /* private mode / storage full: app still works, just no persistence */
    }
  }

  function loadClients() {
    try {
      return JSON.parse(localStorage.getItem(CLIENTS_KEY)) || [];
    } catch (e) {
      return [];
    }
  }

  function saveClients(list) {
    try {
      localStorage.setItem(CLIENTS_KEY, JSON.stringify(list));
    } catch (e) {}
  }

  function loadItemLib() {
    try {
      return JSON.parse(localStorage.getItem(ITEMLIB_KEY)) || [];
    } catch (e) {
      return [];
    }
  }

  function saveItemLib(list) {
    try {
      localStorage.setItem(ITEMLIB_KEY, JSON.stringify(list));
    } catch (e) {}
  }

  var state = loadState();

  /* ---------- math ---------- */

  function computeTotals(s) {
    var subtotal = 0;
    s.items.forEach(function (it) {
      subtotal += (Number(it.qty) || 0) * (Number(it.rate) || 0);
    });
    var discount = subtotal * ((Number(s.discountRate) || 0) / 100);
    var taxable = subtotal - discount;
    var tax = taxable * ((Number(s.taxRate) || 0) / 100);
    var total = taxable + tax;
    return { subtotal: subtotal, discount: discount, tax: tax, total: total };
  }

  function money(n, currency) {
    try {
      return new Intl.NumberFormat(undefined, { style: "currency", currency: currency }).format(n);
    } catch (e) {
      return currency + " " + (Math.round(n * 100) / 100).toFixed(2);
    }
  }

  /* ---------- DOM helpers ---------- */

  function $(sel) { return document.querySelector(sel); }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function gatePro(featureName) {
    if (isPro()) return true;
    if (window.confirm(featureName + " is a Pro feature ($29 one-time, yours forever).\n\nSee what Pro includes?")) {
      window.location.href = "pro.html";
    }
    return false;
  }

  /* ---------- preview rendering ---------- */

  function formatDate(iso) {
    if (!iso) return "";
    var parts = iso.split("-");
    if (parts.length !== 3) return iso;
    var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
  }

  function renderPreview() {
    var inv = $("#invoice");
    inv.className = "invoice tpl-" + state.template;
    inv.innerHTML = "";

    // Header: title/logo + meta
    var head = el("div", "inv-head");
    var left = el("div");
    if (state.from.logo && isPro()) {
      var img = el("img", "inv-logo");
      img.src = state.from.logo;
      img.alt = "";
      left.appendChild(img);
    }
    left.appendChild(el("h1", "inv-title", "INVOICE"));
    var meta = el("div", "inv-meta");
    var numDiv = el("div", null, "Invoice # " + (state.number || "—"));
    meta.appendChild(numDiv);
    meta.appendChild(el("div", null, "Date: " + (formatDate(state.date) || "—")));
    if (state.due) meta.appendChild(el("div", null, "Due: " + formatDate(state.due)));
    head.appendChild(left);
    head.appendChild(meta);
    inv.appendChild(head);

    // Parties
    var parties = el("div", "inv-parties");
    parties.appendChild(renderParty("From", state.from.name, state.from.address));
    parties.appendChild(renderParty("Bill to", state.to.name, state.to.address));
    inv.appendChild(parties);

    // Items table
    var table = el("table");
    var thead = el("thead");
    var hr = el("tr");
    hr.appendChild(el("th", null, "Description"));
    var thQty = el("th", "num", "Qty"); hr.appendChild(thQty);
    hr.appendChild(el("th", "num", "Rate"));
    hr.appendChild(el("th", "num", "Amount"));
    thead.appendChild(hr);
    table.appendChild(thead);
    var tbody = el("tbody");
    var hasItems = false;
    state.items.forEach(function (it) {
      var qty = Number(it.qty) || 0;
      var rate = Number(it.rate) || 0;
      if (!it.desc && !qty && !rate) return;
      hasItems = true;
      var tr = el("tr");
      tr.appendChild(el("td", null, it.desc || ""));
      tr.appendChild(el("td", "num", String(qty)));
      tr.appendChild(el("td", "num", money(rate, state.currency)));
      tr.appendChild(el("td", "num", money(qty * rate, state.currency)));
      tbody.appendChild(tr);
    });
    if (!hasItems) {
      var tr0 = el("tr");
      var td0 = el("td", "inv-empty", "Add line items on the left…");
      td0.colSpan = 4;
      tr0.appendChild(td0);
      tbody.appendChild(tr0);
    }
    table.appendChild(tbody);
    inv.appendChild(table);

    // Totals
    var t = computeTotals(state);
    var totals = el("div", "inv-totals");
    totals.appendChild(trow("Subtotal", money(t.subtotal, state.currency)));
    if (t.discount > 0) totals.appendChild(trow("Discount (" + state.discountRate + "%)", "−" + money(t.discount, state.currency)));
    if (t.tax > 0) totals.appendChild(trow("Tax (" + state.taxRate + "%)", money(t.tax, state.currency)));
    var grand = trow("Total due", money(t.total, state.currency));
    grand.className = "trow grand";
    totals.appendChild(grand);
    inv.appendChild(totals);

    // Notes
    if (state.notes) {
      var notes = el("div", "inv-notes");
      notes.appendChild(el("h3", null, "Notes"));
      notes.appendChild(el("p", null, state.notes));
      inv.appendChild(notes);
    }

    // Branding line (free tier)
    if (!isPro()) {
      var brand = el("div", "inv-brandline");
      brand.appendChild(document.createTextNode("Made with "));
      var a = el("a", null, "PlainInvoice");
      a.href = (window.PLAININVOICE_CONFIG && window.PLAININVOICE_CONFIG.SITE_URL) || "./";
      brand.appendChild(a);
      brand.appendChild(document.createTextNode(" — free private invoicing"));
      inv.appendChild(brand);
    }
  }

  function renderParty(label, name, address) {
    var p = el("div", "party");
    p.appendChild(el("h3", null, label));
    p.appendChild(el("div", "party-name", name || "—"));
    if (address) p.appendChild(el("div", "party-address", address));
    return p;
  }

  function trow(label, value) {
    var r = el("div", "trow");
    r.appendChild(el("span", null, label));
    r.appendChild(el("span", null, value));
    return r;
  }

  /* ---------- editor rendering ---------- */

  function renderTemplatePicker() {
    var wrap = $("#template-picker");
    wrap.innerHTML = "";
    TEMPLATES.forEach(function (tpl) {
      var btn = el("button", "tpl-swatch" + (state.template === tpl.id ? " active" : ""));
      btn.type = "button";
      btn.title = tpl.name + (tpl.pro ? " (Pro)" : "");
      var bar = el("span", "swatch-bar");
      bar.style.background = tpl.color;
      btn.appendChild(bar);
      btn.appendChild(el("span", "swatch-name", tpl.name));
      if (tpl.pro && !isPro()) btn.appendChild(el("span", "lock", "Pro"));
      btn.addEventListener("click", function () {
        if (tpl.pro && !gatePro('The "' + tpl.name + '" template')) return;
        state.template = tpl.id;
        update();
        renderTemplatePicker();
      });
      wrap.appendChild(btn);
    });
  }

  function renderItemsEditor() {
    var wrap = $("#items");
    wrap.innerHTML = "";
    var head = el("div", "items-head");
    ["Description", "Qty", "Rate", "Amount", "", ""].forEach(function (h) {
      head.appendChild(el("span", null, h));
    });
    wrap.appendChild(head);

    state.items.forEach(function (it, i) {
      var row = el("div", "item-row");

      var desc = el("input");
      desc.placeholder = "Design work, consulting…";
      desc.value = it.desc || "";
      desc.addEventListener("input", function () { it.desc = desc.value; update(); });

      var qty = el("input");
      qty.type = "number"; qty.min = "0"; qty.step = "any"; qty.value = it.qty;
      qty.addEventListener("input", function () { it.qty = qty.value; updateAmount(); update(); });

      var rate = el("input");
      rate.type = "number"; rate.min = "0"; rate.step = "any"; rate.value = it.rate;
      rate.addEventListener("input", function () { it.rate = rate.value; updateAmount(); update(); });

      var amount = el("span", "amount");
      function updateAmount() {
        amount.textContent = money((Number(it.qty) || 0) * (Number(it.rate) || 0), state.currency);
      }
      updateAmount();

      var save = el("button", "item-save", "☆");
      save.type = "button";
      save.title = "Save to item library for reuse (Pro)";
      save.addEventListener("click", function () {
        if (!gatePro("The saved-items library")) return;
        if (!it.desc) { alert("Give the item a description first."); return; }
        var lib = loadItemLib().filter(function (x) { return x.desc !== it.desc; });
        lib.push({ desc: it.desc, qty: Number(it.qty) || 1, rate: Number(it.rate) || 0 });
        saveItemLib(lib);
        renderItemLibSelect();
        alert('Saved "' + it.desc + '" — insert it on any future invoice from the "Saved items" list.');
      });

      var rm = el("button", "item-remove", "×");
      rm.type = "button";
      rm.title = "Remove item";
      rm.addEventListener("click", function () {
        state.items.splice(i, 1);
        if (!state.items.length) state.items.push({ desc: "", qty: 1, rate: 0 });
        renderItemsEditor();
        update();
      });

      [desc, qty, rate, amount, save, rm].forEach(function (n) { row.appendChild(n); });
      wrap.appendChild(row);
    });
  }

  function renderItemLibSelect() {
    var sel = $("#itemlib-select");
    var lib = loadItemLib();
    sel.innerHTML = "";
    var opt0 = el("option", null, lib.length ? "Saved items…" : "No saved items yet — ☆ a row to save it");
    opt0.value = "";
    sel.appendChild(opt0);
    lib.forEach(function (it, i) {
      var o = el("option", null, it.desc + " (" + money(it.rate, state.currency) + ")");
      o.value = String(i);
      sel.appendChild(o);
    });
  }

  function renderClientsSelect() {
    var sel = $("#client-select");
    var clients = loadClients();
    sel.innerHTML = "";
    var opt0 = el("option", null, clients.length ? "Saved clients…" : "No saved clients yet");
    opt0.value = "";
    sel.appendChild(opt0);
    clients.forEach(function (c, i) {
      var o = el("option", null, c.name);
      o.value = String(i);
      sel.appendChild(o);
    });
  }

  /* ---------- bind editor inputs ---------- */

  function bindField(sel, get, set) {
    var input = $(sel);
    input.value = get();
    input.addEventListener("input", function () { set(input.value); update(); });
    return input;
  }

  function incrementNumber(num) {
    var m = /^(.*?)(\d+)\s*$/.exec(num || "");
    if (!m) return (num || "INV") + "-2";
    var next = String(Number(m[2]) + 1);
    while (next.length < m[2].length) next = "0" + next;
    return m[1] + next;
  }

  function update() {
    saveState();
    renderPreview();
  }

  function refreshProUI() {
    var pro = isPro();
    document.querySelectorAll("[data-lock]").forEach(function (n) { n.hidden = pro; });
    $("#pro-badge").hidden = !pro;
    $("#nav-pro").textContent = pro ? "Pro ✓" : "Pro";
  }

  function init() {
    bindField("#from-name", function () { return state.from.name; }, function (v) { state.from.name = v; });
    bindField("#from-address", function () { return state.from.address; }, function (v) { state.from.address = v; });
    bindField("#to-name", function () { return state.to.name; }, function (v) { state.to.name = v; });
    bindField("#to-address", function () { return state.to.address; }, function (v) { state.to.address = v; });
    bindField("#inv-number", function () { return state.number; }, function (v) { state.number = v; });
    bindField("#inv-date", function () { return state.date; }, function (v) { state.date = v; });
    bindField("#inv-due", function () { return state.due; }, function (v) { state.due = v; });
    bindField("#inv-tax", function () { return state.taxRate; }, function (v) { state.taxRate = v; });
    bindField("#inv-discount", function () { return state.discountRate; }, function (v) { state.discountRate = v; });
    bindField("#inv-notes", function () { return state.notes; }, function (v) { state.notes = v; });

    // Currency
    var cur = $("#inv-currency");
    CURRENCIES.forEach(function (c) {
      var o = el("option", null, c);
      o.value = c;
      cur.appendChild(o);
    });
    cur.value = state.currency;
    cur.addEventListener("change", function () {
      state.currency = cur.value;
      renderItemsEditor();
      renderItemLibSelect();
      update();
    });

    // Logo (Pro)
    var logoInput = $("#from-logo");
    var logoClear = $("#logo-clear");
    logoInput.addEventListener("click", function (e) {
      if (!isPro()) {
        e.preventDefault();
        gatePro("Adding your logo");
      }
    });
    logoInput.addEventListener("change", function () {
      var f = logoInput.files && logoInput.files[0];
      if (!f) return;
      var reader = new FileReader();
      reader.onload = function () {
        state.from.logo = reader.result;
        logoClear.hidden = false;
        update();
      };
      reader.readAsDataURL(f);
    });
    logoClear.hidden = !(state.from.logo && isPro());
    logoClear.addEventListener("click", function () {
      state.from.logo = "";
      logoInput.value = "";
      logoClear.hidden = true;
      update();
    });

    // Saved clients (Pro)
    var clientSel = $("#client-select");
    clientSel.addEventListener("mousedown", function (e) {
      if (!isPro()) {
        e.preventDefault();
        gatePro("Saved clients");
      }
    });
    clientSel.addEventListener("change", function () {
      var clients = loadClients();
      var c = clients[Number(clientSel.value)];
      if (!c) return;
      state.to.name = c.name;
      state.to.address = c.address;
      $("#to-name").value = c.name;
      $("#to-address").value = c.address;
      update();
    });
    $("#client-save").addEventListener("click", function () {
      if (!gatePro("Saved clients")) return;
      if (!state.to.name) { alert("Fill in a client name first."); return; }
      var clients = loadClients().filter(function (c) { return c.name !== state.to.name; });
      clients.push({ name: state.to.name, address: state.to.address });
      saveClients(clients);
      renderClientsSelect();
      alert('Saved "' + state.to.name + '".');
    });

    // Saved item library (Pro)
    var itemSel = $("#itemlib-select");
    itemSel.addEventListener("mousedown", function (e) {
      if (!isPro()) {
        e.preventDefault();
        gatePro("The saved-items library");
      }
    });
    itemSel.addEventListener("change", function () {
      var lib = loadItemLib();
      var it = lib[Number(itemSel.value)];
      itemSel.value = "";
      if (!it) return;
      // Replace a single empty starter row instead of appending after it
      var last = state.items[state.items.length - 1];
      if (state.items.length === 1 && last && !last.desc && !(Number(last.rate) || 0)) state.items.pop();
      state.items.push({ desc: it.desc, qty: it.qty, rate: it.rate });
      renderItemsEditor();
      update();
    });

    // Items
    $("#item-add").addEventListener("click", function () {
      state.items.push({ desc: "", qty: 1, rate: 0 });
      renderItemsEditor();
      update();
    });

    // Actions
    $("#btn-print").addEventListener("click", function () { window.print(); });
    $("#btn-new").addEventListener("click", function () {
      if (!confirm("Start a new invoice? Your business details, template and currency are kept.")) return;
      var keep = { from: state.from, template: state.template, currency: state.currency };
      var next = defaultState();
      next.from = keep.from;
      next.template = keep.template;
      next.currency = keep.currency;
      next.number = incrementNumber(state.number);
      state = next;
      saveState();
      initFieldValues();
      renderItemsEditor();
      renderPreview();
    });
    $("#btn-duplicate").addEventListener("click", function () {
      if (!gatePro("Duplicating invoices")) return;
      state.number = incrementNumber(state.number);
      state.date = today(0);
      state.due = today(14);
      $("#inv-number").value = state.number;
      $("#inv-date").value = state.date;
      $("#inv-due").value = state.due;
      update();
      alert("Duplicated as " + state.number + " with today's date. Edit and download.");
    });

    refreshProUI();
    renderTemplatePicker();
    renderItemsEditor();
    renderClientsSelect();
    renderItemLibSelect();
    renderPreview();
  }

  function initFieldValues() {
    $("#from-name").value = state.from.name;
    $("#from-address").value = state.from.address;
    $("#to-name").value = state.to.name;
    $("#to-address").value = state.to.address;
    $("#inv-number").value = state.number;
    $("#inv-date").value = state.date;
    $("#inv-due").value = state.due;
    $("#inv-tax").value = state.taxRate;
    $("#inv-discount").value = state.discountRate;
    $("#inv-notes").value = state.notes;
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
