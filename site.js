/* anythrift storefront. Reads window.ANYTHRIFT (items.js).
   Pages are shared with the dev copy: when <body class="is-dev"> every link points at the dev-* pages,
   and "at:render" events let dev.js add its layer on top. */
function boot() {
  var D = window.ANYTHRIFT || { items: [], stores: [], sample: false };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var money = function (n) { return "$" + Number(n).toFixed(2); };
  var isLink = function (u) { return /^https:\/\/(buy|checkout)\.stripe\.com\//.test(u || ""); };
  var P = document.body.classList.contains("is-dev") ? "dev-" : "";
  var page = function (f) { return P + f; };
  var fire = function (view) { document.dispatchEvent(new CustomEvent("at:render", { detail: { view: view } })); };
  window.AT_SITE = { data: D, money: money, esc: esc };

  var bar = $("#sample-bar");
  if (bar) bar.hidden = !D.sample;

  // Simple line drawings stand in for photos until real ones exist.
  var ICONS = {
    Kitchen: '<path d="M10 30h44"/><path d="M14 30c0 12 8 20 18 20s18-8 18-20"/><path d="M26 22c0-4 4-4 4-8M36 22c0-4 4-4 4-8"/>',
    "Home decor": '<path d="M22 14h20l6 18H16z"/><path d="M32 32v16"/><path d="M22 52h20"/>',
    Clothing: '<path d="M24 12l-12 8 5 9 5-3v26h20V26l5 3 5-9-12-8c-1 4-4 6-8 6s-7-2-8-6z"/>',
    Accessories: '<path d="M16 26h32l-3 24H19z"/><path d="M24 26c0-8 4-12 8-12s8 4 8 12"/>',
    Books: '<path d="M14 14h16v36H14zM30 18h14v32H30zM44 22l8 2-6 26-8-2"/>',
    Electronics: '<rect x="10" y="20" width="44" height="28" rx="4"/><circle cx="32" cy="34" r="8"/><path d="M22 20l4-6h12l4 6"/>'
  };
  var TINT = { Kitchen: "t1", "Home decor": "t2", Clothing: "t3", Accessories: "t4", Books: "t5", Electronics: "t6" };
  var STAMP = '<div class="sold-stamp" aria-hidden="true"><b>Sold</b></div>';
  function photo(cat, label, src, sold) {
    var st = sold ? STAMP : "", cls = sold ? " is-sold" : "";
    if (src) return '<div class="photo' + cls + '"><img src="' + esc(src) + '" alt="' + esc(label) + (sold ? " (sold)" : "") + '" loading="lazy">' + st + "</div>";
    var p = ICONS[cat] || '<rect x="14" y="14" width="36" height="36" rx="4"/>';
    return '<div class="photo ' + (TINT[cat] || "") + cls + '" role="img" aria-label="Photo placeholder: ' + esc(label) + '"><svg viewBox="0 0 64 64" aria-hidden="true">' + p +
      "</svg>" + (sold ? "" : "<span>Photo coming</span>") + st + "</div>";
  }
  var PIN = '<svg class="ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 15s5-4.6 5-8.5A5 5 0 0 0 3 6.5C3 10.4 8 15 8 15z"/><circle cx="8" cy="6.5" r="1.8"/></svg>';

  function cardHtml(i) {
    var sold = i.status === "sold";
    var priceHtml = sold ? '<span class="pill warn">Sold</span>'
      : i.ship_price != null
        ? '<div class="price"><span class="ptag">' + money(i.ship_price) + '</span></div>'
        : '<span class="pill">In-store only</span>';
    return '<a class="card" data-id="' + esc(i.id) + '" href="' + page("item-" + esc(i.id) + ".html") + '">' + photo(i.category, i.title, (i.photos || [])[0], sold) +
      '<div class="body"><span class="cat">' + esc(i.category) + '</span><h3>' + esc(i.title) + '</h3>' + priceHtml +
      '<div class="meta">' + PIN + esc(i.store) + ", " + esc(i.town) + "</div></div></a>";
  }
  window.AT_SITE.cardHtml = cardHtml;

  /* ---------- shop page ---------- */
  var grid = $("#grid");
  if (grid) {
    var q = $("#q"), sort = $("#sort"), count = $("#count"), chips = $("#chips"), current = "";
    var cats = D.items.map(function (i) { return i.category; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).sort();
    chips.innerHTML = ['<button type="button" class="chip-btn" aria-pressed="true" data-cat="">All</button>'].concat(cats.map(function (c) {
      return '<button type="button" class="chip-btn" aria-pressed="false" data-cat="' + esc(c) + '">' + esc(c) + "</button>";
    })).join("");
    var st = $("#stat-items"), ss = $("#stat-shops");
    if (st) st.textContent = D.items.filter(function (i) { return i.status !== "removed"; }).length;
    if (ss) ss.textContent = (D.stores || []).length;

    var render = function () {
      var term = q.value.trim().toLowerCase();
      var list = D.items.filter(function (i) {
        if (i.status === "removed") return false;
        if (current && i.category !== current) return false;
        if (!term) return true;
        return (i.title + " " + i.category + " " + i.description + " " + i.town + " " + i.store).toLowerCase().indexOf(term) > -1;
      });
      var key = sort.value;
      list.sort(function (a, b) {
        var pa = a.ship_price == null ? Infinity : a.ship_price, pb = b.ship_price == null ? Infinity : b.ship_price;
        if (key === "low") return pa - pb;
        if (key === "high") return (b.ship_price || 0) - (a.ship_price || 0);
        return a.id < b.id ? 1 : -1; // newest first
      });
      count.textContent = list.length + (list.length === 1 ? " find" : " finds");
      grid.innerHTML = list.length ? list.map(cardHtml).join("")
        : '<p class="empty">Nothing matches that yet. Try a broader word, like "bowl" or "jacket".</p>';
      fire("shop");
    };
    $$(".chip-btn", chips).forEach(function (b) {
      b.addEventListener("click", function () {
        current = b.getAttribute("data-cat");
        $$(".chip-btn", chips).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        render();
      });
    });
    [q, sort].forEach(function (el) { el.addEventListener("input", render); });
    $("#shop-form").addEventListener("submit", function (e) { e.preventDefault(); render(); });
    render();
  }

  function gallery(it) {
    var ph = it.photos || [];
    var sold = it.status === "sold";
    if (!ph.length) return photo(it.category, it.title, null, sold) + '<div class="thumbs">' +
      photo(it.category, "detail") + photo(it.category, "flaw close-up") + photo(it.category, "label") + "</div>";
    var cr = it.credit ? '<p class="credit">Example photo, not the actual item. <a href="' + esc(it.credit.page) + '" rel="noopener">' + esc(it.credit.by) + '</a>, ' + esc(it.credit.license) + ', via Wikimedia Commons.</p>' : "";
    return photo(it.category, it.title, ph[0], sold) + cr + (ph.length > 1 ? '<div class="thumbs">' +
      ph.slice(1, 7).map(function (s, n) { return photo(it.category, it.title + " photo " + (n + 2), s); }).join("") + "</div>" : "");
  }

  /* ---------- map page ---------- */
  var TOWNS = [["New Rochelle", 40.9115, -73.7824], ["Larchmont", 40.9279, -73.7518], ["Mamaroneck", 40.9487, -73.7326],
    ["Harrison", 40.9690, -73.7126], ["Rye", 40.9807, -73.6837], ["Port Chester", 41.0018, -73.6657],
    ["Scarsdale", 41.0051, -73.7846], ["White Plains", 41.0340, -73.7629]];
  var COAST = [[40.875, -73.805], [40.893, -73.778], [40.905, -73.760], [40.918, -73.742], [40.932, -73.726],
    [40.941, -73.712], [40.952, -73.698], [40.962, -73.684], [40.974, -73.672], [40.988, -73.657], [41.000, -73.645], [41.012, -73.630]];
  var B = { n: 41.050, s: 40.875, w: -73.815, e: -73.630 }, W = 640;
  var K = Math.cos(40.96 * Math.PI / 180), H = Math.round(W * (B.n - B.s) / ((B.e - B.w) * K));
  function px(lat, lng) { return [((lng - B.w) / (B.e - B.w)) * W, ((B.n - lat) / (B.n - B.s)) * H]; }
  function drawMap(el, stores, onPick) {
    var waterPts = COAST.map(function (c) { return px(c[0], c[1]).join(","); }).concat([W + "," + px(41.012, -73.630)[1], W + "," + H, "0," + H]).join(" ");
    var svg = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Approximate map of lower Westchester with shop locations">' +
      '<rect width="' + W + '" height="' + H + '" class="m-land"/><polygon points="' + waterPts + '" class="m-water"/>' +
      '<text x="' + (W * 0.72) + '" y="' + (H * 0.9) + '" class="m-sound">Long Island Sound</text>' +
      TOWNS.map(function (t) { var p = px(t[1], t[2]); return '<text x="' + p[0] + '" y="' + (p[1] - 18) + '" class="m-town">' + esc(t[0]) + "</text>"; }).join("") +
      stores.map(function (s, n) {
        var p = px(s.lat, s.lng);
        return '<g class="m-pin" tabindex="0" role="button" data-store="' + esc(s.id) + '" aria-label="' + esc(s.name) + ", " + esc(s.town) + '">' +
          '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="11"/><text x="' + p[0] + '" y="' + (p[1] + 4) + '">' + (n + 1) + "</text></g>";
      }).join("") + "</svg>";
    el.innerHTML = svg + '<figcaption>Approximate positions. Not for navigation.</figcaption>';
    $$(".m-pin", el).forEach(function (g) {
      var go = function () { onPick(g.getAttribute("data-store")); };
      g.addEventListener("click", go);
      g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
    });
  }

  var mapEl = $("#map");
  if (mapEl && D.stores) {
    var list = $("#store-list"), out = $("#store-items");
    var pick = function (id) {
      var st = D.stores.filter(function (s) { return s.id === id; })[0];
      if (!st) return;
      $$(".m-pin, .store-list button").forEach(function (n) { n.classList.toggle("is-active", n.getAttribute("data-store") === id); });
      var its = D.items.filter(function (i) { return i.store === st.name && i.status !== "removed"; });
      out.setAttribute("data-store", st.id);
      out.innerHTML = '<div class="store-head"><h2>' + esc(st.name) + '</h2><p class="fine">' + PIN + esc(st.town) + " · " + esc(st.kind) + (D.sample ? " (sample)" : "") +
        " · Open " + esc(st.hours) + '</p></div><div class="grid">' + its.map(cardHtml).join("") + "</div>";
      fire("map");
    };
    var lmap = null, markers = {};
    var fallback = function () {
      if (lmap) { try { lmap.remove(); } catch (e) {} lmap = null; markers = {}; }
      mapEl.className = "map"; drawMap(mapEl, D.stores, pick);
    };
    if (window.L && location.protocol.indexOf("http") === 0) {
      try {
        mapEl.className = "map map-live";
        mapEl.innerHTML = '<div id="leaflet" style="height:460px"></div><figcaption>Sample shops at approximate locations. Map data © OpenStreetMap contributors.</figcaption>';
        lmap = window.L.map("leaflet", { scrollWheelZoom: false }).setView([40.965, -73.735], 12);
        var tiles = window.L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(lmap);
        var fails = 0; tiles.on("tileerror", function () { if (++fails === 3) fallback(); });
        D.stores.forEach(function (s, n) {
          var mk = window.L.marker([s.lat, s.lng], { title: s.name, alt: s.name }).addTo(lmap)
            .bindTooltip(String(n + 1), { permanent: true, direction: "top", offset: [-15, -12], className: "m-num" })
            .bindPopup("<strong>" + esc(s.name) + "</strong><br>" + esc(s.town));
          mk.on("click", function () { pick(s.id); });
          markers[s.id] = mk;
        });
        var basePick = pick;
        pick = function (id) { basePick(id); var mk = markers[id]; if (lmap && mk) { mk.openPopup(); lmap.panTo(mk.getLatLng()); } };
      } catch (e) { fallback(); }
    } else {
      drawMap(mapEl, D.stores, pick);
    }
    list.innerHTML = D.stores.map(function (s, n) {
      var c = D.items.filter(function (i) { return i.store === s.name; }).length;
      return '<button type="button" data-store="' + esc(s.id) + '"><b>' + (n + 1) + "</b><span>" + esc(s.name) +
        "<small>" + esc(s.town) + " · " + c + " find" + (c === 1 ? "" : "s") + "</small></span></button>";
    }).join("");
    $$("button", list).forEach(function (b) { b.addEventListener("click", function () { pick(b.getAttribute("data-store")); }); });
    pick(D.stores[0].id);
  }

  /* ---------- item page ---------- */
  var box = $("#item");
  if (box) {
    var show = function () {
      var id = box.getAttribute("data-id") || decodeURIComponent(location.hash.slice(1));
      var it = D.items.filter(function (i) { return i.id === id; })[0];
      if (!it) {
        box.innerHTML = '<div class="prose"><h1>Item not found</h1><p>This item may have sold or the link is wrong. <a href="' + page("index.html") + '">Back to the shop</a>.</p></div>';
        document.title = "Item not found · anythrift";
        return;
      }
      document.title = (P ? "dev · " : "") + it.title + " · anythrift";
      var sold = it.status === "sold";
      var canShip = it.ship_price != null && !sold;
      var buy = isLink(it.payment_link)
        ? '<a class="btn primary" href="' + esc(it.payment_link) + '" rel="noopener">Buy &amp; ship</a>'
        : '<span class="btn primary" role="button" aria-disabled="true" title="Checkout isn\'t connected yet">Checkout coming soon</span>';
      var tag = sold
        ? '<div class="tag"><span class="pill warn">Sold</span><p class="fine">This one found a home. <a href="' + page("index.html") + '">See what else is in the shop</a>.</p></div>'
        : '<div class="tag">' +
            (canShip
              ? '<div class="price">' + money(it.ship_price) + ' <small>+ shipping, shown at checkout</small></div>' +
                '<p class="fine">Ships within 7–9 days from Westchester, NY. The moment you order, the shop is told to set it aside for you. In the rare case it already sold in the store, you get a full refund.</p>' +
                buy +
                '<p class="fine"><a href="' + page("returns.html") + '">Returns &amp; refunds</a></p>'
              : '<span class="pill">In-store only</span><p class="fine">This one isn\'t available for shipping. You can see it in person at the shop below.</p>') +
            '<div class="instore"><strong>' + PIN + "Also at " + esc(it.store) + ", " + esc(it.town) + '</strong>' +
            '<p class="fine">Live nearby? Go see it in person and pay the shop\'s own price at the register.</p></div>' +
          "</div>";
      box.innerHTML =
        '<p class="back"><a href="' + page("index.html") + '">← Back to the shop</a></p>' +
        '<div class="item"><div class="gallery">' + gallery(it) + "</div>" +
        '<div class="info"><span class="cat">' + esc(it.category) + "</span><h1>" + esc(it.title) + "</h1>" + tag +
          '<dl class="specs"><dt>Condition</dt><dd>' + esc(it.condition) + "</dd>" +
          "<dt>Flaws</dt><dd>" + esc(it.flaws || "None we could find") + "</dd>" +
          "<dt>Size</dt><dd>" + esc(it.measurements) + "</dd>" +
          "<dt>Item #</dt><dd>" + esc(it.id) + "</dd></dl>" +
          '<p class="desc">' + esc(it.description) + "</p></div></div>";
      box.setAttribute("data-shown", it.id);
      fire("item");
    };
    window.addEventListener("hashchange", show);
    show();
  }

  // sold.html: the page a shop's cashier opens by scanning the QR on an anythrift tag.
  var scan = $("#sold-scan");
  if (scan) {
    var qs = new URLSearchParams(location.search), sid = (qs.get("i") || "").toUpperCase(), code = (qs.get("c") || "").toUpperCase();
    var sit = D.items.filter(function (i) { return i.id.toUpperCase() === sid; })[0];
    var feed = D.sold_feed || {};
    var shop = sit && (D.stores || []).filter(function (s) { return s.name === sit.store; })[0];
    var pinKey = shop ? "at_pin_" + shop.id : "", pin = "";
    try { pin = localStorage.getItem(pinKey) || ""; } catch (e) {}
    var send = function (value) {
      var body = new URLSearchParams();
      body.append(feed.e_item, sit.id); body.append(feed.e_code, value + "|" + pin);
      return fetch(feed.form, { method: "POST", mode: "no-cors", body: body });
    };
    var head = function () {
      return (sit.photos && sit.photos[0] ? '<img class="scan-photo" src="' + esc(sit.photos[0]) + '" alt="">' : "") +
        '<p class="cat">' + esc(sit.id) + " · " + esc(sit.store) + "</p><h1>" + esc(sit.title) + "</h1>";
    };
    var done = function (msg) {
      scan.innerHTML = head() + '<p class="scan-ok">' + msg + "</p>" +
        '<p class="fine">Scanned by mistake? <button type="button" class="linkish" id="scan-undo">Undo</button></p>';
      $("#scan-undo").addEventListener("click", function () {
        this.disabled = true;
        send("UNDO:" + code).then(function () { sit.status = ""; ask(); }, function () { scan.insertAdjacentHTML("beforeend", '<p class="fine">Couldn\'t reach the internet. Try again in a moment.</p>'); });
      });
    };
    var askPin = function (wrong) {
      scan.innerHTML = head() +
        '<p class="lede">Shop staff: enter your shop\'s 4-digit anythrift PIN. This phone will remember it, so you only do this once.</p>' +
        '<form id="pin-form" class="pin-form"><label for="pin-in">Shop PIN</label>' +
        '<input id="pin-in" inputmode="numeric" autocomplete="off" maxlength="4" pattern="[0-9]{4}" required>' +
        '<button class="btn primary" type="submit">Continue</button></form>' +
        (wrong ? '<p class="fine scan-err">That PIN isn\'t right for ' + esc(sit.store) + ".</p>" : "") +
        '<p class="fine">Shopping? This tag is for the cashier. <a href="' + page("item-" + esc(sit.id) + ".html") + '">See this item online</a>.</p>';
      $("#pin-form").addEventListener("submit", function (e) {
        e.preventDefault();
        var v = $("#pin-in").value.trim();
        window.AT_SOLD.pinHash(shop.id, v).then(function (h) {
          if (h !== shop.pin_hash) return askPin(true);
          pin = v; try { localStorage.setItem(pinKey, v); } catch (err) {}
          if (sit.status === "sold") done("This item is already marked sold on anythrift."); else ask();
        });
      });
    };
    var ask = function () {
      scan.innerHTML = head() +
        '<p class="lede">For shop staff at checkout: tap below when this item is sold, so it comes off anythrift right away.</p>' +
        '<button type="button" class="btn primary scan-btn" id="scan-sold">Mark as sold</button>' +
        '<p class="fine">Shopping? This tag is for the cashier. <a href="' + page("item-" + esc(sit.id) + ".html") + '">See this item online</a>.</p>';
      $("#scan-sold").addEventListener("click", function () {
        var b = this; b.disabled = true; b.textContent = "Marking…";
        send(code).then(function () { sit.status = "sold"; done("Done. It's marked sold and comes off anythrift within a minute. Thank you!"); },
          function () { b.disabled = false; b.textContent = "Mark as sold"; scan.insertAdjacentHTML("beforeend", '<p class="fine">Couldn\'t reach the internet. Check the connection and tap again.</p>'); });
      });
    };
    document.title = "Mark sold · anythrift";
    if (!sit || !code || !feed.form) {
      scan.innerHTML = "<h1>Tag not recognized</h1><p>This QR code doesn't match an anythrift item. Please text or email anythrift so we can take it down by hand.</p>";
    } else {
      window.AT_SOLD.hash(code).then(function (h) {
        if (h !== sit.sold_hash) { scan.innerHTML = "<h1>Tag not recognized</h1><p>This tag's code doesn't match item " + esc(sit.id) + ". Please let anythrift know.</p>"; return; }
        var go = function () { if (sit.status === "sold") done("This item is already marked sold on anythrift."); else ask(); };
        if (!shop || !shop.pin_hash) { scan.innerHTML = "<h1>Shop not set up</h1><p>Please let anythrift know.</p>"; return; }
        if (!pin) return askPin(false);
        window.AT_SOLD.pinHash(shop.id, pin).then(function (ph) {
          if (ph !== shop.pin_hash) { try { localStorage.removeItem(pinKey); } catch (e) {} pin = ""; askPin(false); } else go();
        });
      });
    }
  }

  if (!grid && !mapEl && !box && !scan) fire("page");
}

/* Sold scans: shop staff scan the QR on an anythrift tag at checkout (sold.html), which adds a row
   to a Google Sheet. Before drawing the page we read that sheet and mark matching items sold.
   A row only counts if its code hashes to the item's sold_hash, so nobody can mark items sold
   without the physical tag. If the sheet is slow or down, the page still draws after 1.5s. */
window.AT_SOLD = (function () {
  function hex(buf) { return [].map.call(new Uint8Array(buf), function (b) { return ("0" + b.toString(16)).slice(-2); }).join(""); }
  function hash(code) {
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(code).trim().toUpperCase())).then(function (b) { return hex(b).slice(0, 16); });
  }
  function pinHash(storeId, pin) {
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode("PIN:" + storeId + ":" + String(pin).trim())).then(function (b) { return hex(b).slice(0, 16); });
  }
  function parseCsv(t) {
    var rows = [], row = [], f = "", q = false;
    for (var i = 0; i < t.length; i++) {
      var c = t[i];
      if (q) { if (c === '"' && t[i + 1] === '"') { f += '"'; i++; } else if (c === '"') q = false; else f += c; }
      else if (c === '"') q = true;
      else if (c === ",") { row.push(f); f = ""; }
      else if (c === "\n") { row.push(f); rows.push(row); row = []; f = ""; }
      else if (c !== "\r") f += c;
    }
    if (f || row.length) { row.push(f); rows.push(row); }
    return rows;
  }
  // Returns a promise of {itemId: true} for items whose latest valid scan is "sold" (an "UNDO:" scan reverses it).
  function load(D) {
    var feed = D && D.sold_feed;
    if (!feed || !feed.csv || !window.fetch || !window.crypto || !crypto.subtle) return Promise.resolve({});
    var byId = {}, shopOf = {};
    (D.stores || []).forEach(function (s) { shopOf[s.name] = s; });
    (D.items || []).forEach(function (i) { if (i.sold_hash) byId[i.id.toUpperCase()] = i; });
    return fetch(feed.csv + "&_=" + Date.now(), { cache: "no-store" }).then(function (r) { return r.text(); }).then(function (t) {
      var rows = parseCsv(t).slice(1);
      return Promise.all(rows.map(function (r) {
        var id = String(r[1] || "").trim().toUpperCase(), code = String(r[2] || "").trim().toUpperCase(), undo = code.indexOf("UNDO:") === 0;
        if (undo) code = code.slice(5);
        var parts = code.split("|"), it = byId[id], shop = it && shopOf[it.store];
        if (!it || !shop || !shop.pin_hash || parts.length !== 2) return null;
        return Promise.all([hash(parts[0]), pinHash(shop.id, parts[1])]).then(function (h) {
          return h[0] === it.sold_hash && h[1] === shop.pin_hash ? { id: it.id, sold: !undo } : null;
        });
      }));
    }).then(function (res) {
      var out = {};
      res.forEach(function (x) { if (x) { if (x.sold) out[x.id] = true; else delete out[x.id]; } });
      return out;
    });
  }
  return { hash: hash, pinHash: pinHash, load: load };
})();

(function () {
  var D = window.ANYTHRIFT, started = false;
  function go() { if (!started) { started = true; boot(); } }
  if (!D || !D.sold_feed || !D.sold_feed.csv || document.body.classList.contains("no-sold-check")) { go(); return; }
  var t = setTimeout(go, 1500);
  window.AT_SOLD.load(D).then(function (sold) {
    if (started) return;
    D.items.forEach(function (i) { if (sold[i.id]) { i.status = "sold"; i.payment_link = ""; } });
  }).catch(function () {}).then(function () { clearTimeout(t); go(); });
})();
