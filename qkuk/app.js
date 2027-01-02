if (window.top !== window.self) { try { window.top.location = window.self.location; }
  catch (e) { document.documentElement.style.display = "none"; } }

(function () {
  "use strict";
  /* 6 Okt — "2h" (🩸 HARVEST) WAJIB ada di ORDER: tab bubbles/watchlist/signals
     dan kartu winrate strip() semuanya memakai ord() yang menyaring daftar
     ini. Tanpa "2h", tab & winrate HARVEST lenyap diam-diam walau data.json
     sudah membawanya. "30m" dibiarkan (REVERSAL mati) — ord() menyaring
     otomatis kalau datanya tak ada. */
  /* 27 Okt — WYCKOFF & SWING 4h DIMATIKAN (permintaan user) → kanal "4h"
     (label SWING) keluar dari ORDER; kanal baru "ob2h" = ⭐ SCALP 2H
     (engine ob_premium_watch_2h.py: OB premium 2h + gate BTC b24>1%). */
  /* 22 Nov — BASTION 4H (ob4h) & engine OB 1 HARI (ob1d) masuk ORDER supaya
     ikut tampil di bubbles, watchlist, tab sinyal, dan strip performa. OB 1
     jam TIDAK ditambah: 🧱 BRICK ("ob") memang sudah engine OB bar 1 jam. */
  var DATA = null, ORDER = ["csrs", "rcl4h", "apex4h", "ob", "tile", "2h", "ob2h", "ob4h", "ob1d", "wlign", "smc4h", "combo", "amd", "oiflush", "recovery", "smc_sweep", "wyckoff_reclaim"], LEFT = 60;
  /* ⚠️ GitHub Pages menyajikan index.html dgn cache-control 600 dtk, dan tab
     yang dibiarkan terbuka TIDAK PERNAH mengambil ulang HTML-nya sama sekali —
     ia hanya menarik data.json. Akibatnya pembaruan tampilan tak terlihat
     sampai pembaca menekan hard-reload, dan itu tidak masuk akal untuk halaman
     yang memang dimaksudkan ditinggal terbuka. Versi build ditanam saat terbit;
     kalau data.json membawa versi lain, halaman memuat ulang dirinya sendiri. */
  /* 20 Okt: 🏰 BASTION 4H (OB 4H) menggantikan 🐳 WHALE.
     BUILD dinaikkan bersama ?v= di index.html supaya tab lama memuat ulang. */
  var BUILD = "qkuk-r51-20270102a";
  var BOT_LAST = null;   /* 12 Nov — snapshot kartu bot terakhir yang sah */
  var NOTIF_SINYAL_ON = false;   /* 12 Nov — hanya bot-open yang berbunyi */
  /* 4 engine aktif (1 Nov): 🩸 HARVEST 2h = merah darah · 🧱 BRICK
     (kanal "ob", bukan TF — engine ob_premium_watch.py, setup bar 1h → TVI 60;
     oranye bata) · ⭐ SCALP 2H = kuning emas (OB 2h, TVI 120) ·
     🏰 BASTION 4H = amber (OB 4h, TVI 240). Reversal 30m = ungu (mati).
     TVI = interval TradingView — tanpa entri tf-nya link chart jatuh ke
     fallback "240", interval salah. */
  /* 1 Nov — kanal "4h" (SWING) dimatikan permanen; warna kuning emasnya
     diwariskan ke ⭐ SCALP 2H (ob2h). */
  var COLOR = { "csrs": "#10B981", "rcl4h": "#06B6D4", "apex4h": "#38BDF8", "30m": "#C792EA", "2h": "#FF6B6B", "ob": "#E8965A", "ob4h": "#E8B04B", "ob1d": "#9C7BFF", "ob2h": "#F5C542", "tile": "#8BC34A", "wlign": "#A78BFA", "smc4h": "#F472B6", "combo": "#34D399", "amd": "#F97316", "oiflush": "#22D3EE", "recovery": "#2DD4BF", "pump_a1": "#FB923C", "smc_sweep": "#38BDF8", "wyckoff_reclaim": "#D946EF" };
  var TVI = { "csrs": "60", "rcl4h": "240", "apex4h": "240", "30m": "30", "15m": "15", "1d": "1440", "2h": "120", "ob": "60", "ob4h": "240", "ob1d": "1440", "ob2h": "120", "tile": "30", "wlign": "30", "smc4h": "240", "combo": "60", "amd": "60", "oiflush": "60", "recovery": "5", "pump_a1": "240", "smc_sweep": "5", "wyckoff_reclaim": "240" };

  function $(s) { return document.querySelector(s); }
  function el(t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }
  function num(v) { var f = parseFloat(v); return isFinite(f) ? f : null; }
  function sgn(v, d) { var f = num(v); return f === null ? "—" : (f > 0 ? "+" : "") + f.toFixed(d == null ? 2 : d); }
  /* 27 Sep — isFinite(null) === true di JS! pct pick open disimpan null, jadi
     semua cek "ada tidaknya hasil %" wajib lewat hasPct (cek null dulu),
     bukan isFinite mentah — sumber bug crash toFixed di popup detail. */
  function hasPct(v) { return v !== null && v !== undefined && v !== "" && isFinite(v); }
  function ord() { return ORDER.filter(function (t) { return DATA.live && DATA.live[t]; }); }
  /* 21 Sep — pelapor error di layar: error JS apa pun yang tadinya hilang diam
     di konsol (yang tidak dilihat pengunjung) kini tampil sebagai chip merah
     kecil di kiri-bawah — klik untuk menutup. Memudahkan diagnosis bila ada
     yang gagal di device tertentu. */
  function showErr(msg) {
    try {
      var c = document.getElementById("qk-err");
      if (!c) {
        c = document.createElement("button"); c.id = "qk-err"; c.type = "button";
        c.style.cssText = "position:fixed;left:10px;bottom:10px;z-index:9999;max-width:76vw;"
          + "background:#3a1418;color:#ffb4ab;border:1px solid rgba(232,135,124,.45);"
          + "border-radius:8px;padding:6px 10px;font:11px/1.5 monospace;text-align:left;cursor:pointer";
        c.addEventListener("click", function () { c.style.display = "none"; });
        (document.body || document.documentElement).appendChild(c);
      }
      c.textContent = "⚠ " + String(msg || "error").slice(0, 220);
      c.style.display = "block";
      clearTimeout(c._t); c._t = setTimeout(function () { c.style.display = "none"; }, 15000);
    } catch (e) {}
  }
  window.addEventListener("error", function (ev) {
    showErr((ev && ev.error && (ev.error.stack || ev.error.message)) || (ev && ev.message) || "error");
  });
  window.addEventListener("unhandledrejection", function (ev) {
    var rsn = ev && ev.reason;
    showErr((rsn && (rsn.stack || rsn.message || String(rsn))) || "promise rejected");
  });
  /* harga dari CSV adalah hasil float mentah (0.013629999999999998) */
  function fp(v) {
    var f = num(v); if (f === null) return "—";
    var a = Math.abs(f), d = a >= 1000 ? 2 : a >= 1 ? 4 : a >= .01 ? 5 : a >= .0001 ? 7 : 9;
    var t = f.toFixed(d);
    if (t.indexOf(".") >= 0) t = t.replace(/0+$/, "").replace(/\.$/, "");
    return t;
  }
  function tvUrl(sym, tf) {
    return "https://www.tradingview.com/chart/?symbol=BINANCE%3A" + encodeURIComponent(sym)
         + ".P&interval=" + (TVI[tf] || "240");
  }
  function tvCell(sym, tf) {
    var td = el("td");
    var a = document.createElement("a");
    a.className = "tv"; a.href = tvUrl(sym, tf);
    a.target = "_blank"; a.rel = "noopener noreferrer";
    a.title = "Open " + sym + " on TradingView, " + tf.toUpperCase() + " chart";
    a.setAttribute("aria-label", a.title);
    a.addEventListener("click", function (ev) { ev.stopPropagation(); });
    a.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"'
      + ' stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
      + '<path d="M3 20h18"/><path d="M7 20V9"/><path d="M12 20V4"/><path d="M17 20v-7"/></svg>';
    td.appendChild(a); return td;
  }

  /* ===== arah altcoin: spidometer + aura api =====
     Jarum dipetakan dari KODE REZIM, bukan dari satu angka mentah: rezimnya
     memang kategorial (5 kombinasi BTC x BTC.D x USDT.D), jadi memaksakan
     skala kontinu dari btc_chg saja akan mengarang presisi yang tak ada.
     Peta di bawah mengurutkan 5 rezim itu dari paling bearish ke paling
     bullish menurut label yang dipakai engine. */
  var GPOS = { "1": .85, "3": .55, "2": 0, "4": -.7, "5": -.85 };
  /* 25 Sep v33 — 6 status gauge: long, altseason (long kuat), netral,
     short, crash (short kuat), deg (degraded). ALTSEASON & CRASH bukan
     sekadar LONG/SHORT ekstrem: faktor dominannya beda (altseason syarat
     BTC.D TURUN; crash syarat BTC turun dalam), makanya warnanya sendiri. */
  /* 16 Okt (permintaan user, PILIHAN): nuansa LONG = Jade-Emas (teal #2DD4A7
     + kilau emas), ALTSEASON = CYBER LIME (#B6F36B + cyan #22D3EE, grid
     digital) — dipilih user dari 3 kandidat. GC dipakai di: needle gauge,
     arc flow, glow, dan label bias. */
  var GC = { long: "#2DD4A7", altseason: "#B6F36B", short: "#E8877C", crash: "#FF6D5E",
             netral: "#EEF4F1", deg: "#EEB44C" };
  var GA = 140, GB = 146, GR = 98;             // pusat & radius busur (v2)
  function pol(r, deg) {
    var t = deg * Math.PI / 180;
    return [GA + r * Math.cos(t), GB - r * Math.sin(t)];
  }
  function arcPath(r, a1, a2) {
    var p0 = pol(r, a1), p1 = pol(r, a2);
    var large = Math.abs(a1 - a2) > 180 ? 1 : 0;
    var sweep = a2 < a1 ? 1 : 0;
    return "M" + p0[0].toFixed(1) + "," + p0[1].toFixed(1)
      + " A" + r + "," + r + " 0 " + large + " " + sweep + " "
      + p1[0].toFixed(1) + "," + p1[1].toFixed(1);
  }
  function gaugeStatik() {
    var arc = $("#g-arc"), fl = $("#g-fl");
    if (!arc || arc.childNodes.length) return;  // cukup sekali
    /* 30 Nov — 5 zona warna tersegmentasi pada busur utama */
    var segs = [
      ["crash", 180, 146, GC.crash],
      ["short", 143, 109, GC.short],
      ["netral", 106, 74, "#788A81"],
      ["long", 71, 37, GC.long],
      ["altseason", 34, 0, GC.altseason]
    ];
    segs.forEach(function (s) {
      arc.appendChild(mk("path", {
        "class": "g-seg",
        "data-seg": s[0],
        stroke: s[3],
        d: arcPath(GR, s[1], s[2])
      }));
    });
    arc.appendChild(mk("path", { "class": "g-inner", d: arcPath(GR - 13, 180, 0) }));
    for (var i = 0; i <= 16; i++) {
      var d = 180 - i * 11.25;
      var maj = i % 2 === 0;
      var mid = i === 8;
      var a = pol(mid ? GR - 16 : maj ? GR - 12 : GR - 10, d);
      var b = pol(mid ? GR - 4 : maj ? GR - 5 : GR - 6, d);
      arc.appendChild(mk("line", {
        "class": "tick" + (mid ? " mid" : maj ? "" : " minor"),
        x1: a[0].toFixed(1), y1: a[1].toFixed(1),
        x2: b[0].toFixed(1), y2: b[1].toFixed(1)
      }));
    }
    var zt = mk("text", { "class": "g-zero", x: GA, y: (GB - GR + 29), "text-anchor": "middle" });
    zt.textContent = "0";
    arc.appendChild(zt);
    // Api dua lapis dengan jitter deterministik — tajam saat ALTSEASON/CRASH
    var N = 36;
    for (var k = 0; k < N; k++) {
      var jit = Math.sin(k * 12.9898) * 43758.5453;
      jit = jit - Math.floor(jit);
      var deg = 177 - (k + (jit - .5) * .8) * (174 / (N - 1));
      var pt = pol(GR + 8, deg);
      var g = mk("g", { transform: "translate(" + pt[0].toFixed(1) + "," + pt[1].toFixed(1)
        + ") rotate(" + (90 - deg).toFixed(1) + ")" });
      var base = 0.48 + jit * 0.95;
      var f1 = mk("path", { "class": "fl", opacity: .34,
        d: "M0,0 C-5.8,-5 -4.6,-11 0,-16 C4.6,-11 5.8,-5 0,0 Z",
        transform: "scale(" + (base * .92).toFixed(2) + ",1)" });
      var f2 = mk("path", { "class": "fl", opacity: .18,
        d: "M0,0 C-3.1,-7 -2.4,-17 0,-27 C2.4,-17 3.1,-7 0,0 Z",
        transform: "scale(" + (0.72 + jit * .55).toFixed(2) + "," + (0.76 + jit * .7).toFixed(2) + ")" });
      [f1, f2].forEach(function (f, j) {
        f.style.animationDelay = ((k * 137 + j * 430) % 1900) + "ms";
        f.style.animationDuration = (1250 + (k * 197 + j * 350) % 1100) + "ms";
        g.appendChild(f);
      });
      fl.appendChild(g);
    }
    var n = mk("g", { "class": "ndl", id: "ndl-g" });
    n.appendChild(mk("path", { d: "M" + GA + "," + GB + " L" + (GA - 4.2) + "," + (GB - 7)
      + " L" + GA + "," + (GB - 80) + " L" + (GA + 4.2) + "," + (GB - 7) + " Z" }));
    n.appendChild(mk("circle", { cx: GA, cy: GB, r: 7.5 }));
    n.appendChild(mk("circle", { cx: GA, cy: GB, r: 3.2, fill: "#070B09" }));
    $("#g-ndl").appendChild(n);
  }
  function gaugeSetVisual(opts) {
    var st = opts.st || "netral";
    var col = opts.col || GC[st] || GC.netral;
    var v = isFinite(opts.v) ? opts.v : 0;
    var deg = 90 - v * 90;
    var card = $("#dir-card") || document.querySelector("#dir .dir");
    if (card) card.style.setProperty("--g-col", col);
    var g = $("#ndl-g");
    if (g) {
      g.setAttribute("transform", "rotate(" + (90 - deg).toFixed(2) + " " + GA + " " + GB + ")");
      g.querySelectorAll("path,circle").forEach(function (e, i) {
        if (i < 2) { e.setAttribute("fill", col); e.setAttribute("stroke", "none"); }
      });
    }
    var tr = $("#g-trail");
    if (tr) {
      tr.innerHTML = "";
      if (!opts.isDegraded && Math.abs(v) > 0.025) {
        tr.appendChild(mk("path", {
          "class": "g-trail-path",
          stroke: col,
          d: arcPath(GR, 90, deg)
        }));
      }
    }
    var arc = $("#g-arc");
    if (arc) {
      arc.querySelectorAll(".g-seg").forEach(function (s) {
        s.classList.toggle("on", s.getAttribute("data-seg") === st);
      });
    }
    var gf = $("#g-fl");
    if (gf) {
      gf.querySelectorAll(".fl").forEach(function (e) { e.setAttribute("fill", col); });
      gf.classList.toggle("st-alt", st === "altseason");
      gf.classList.toggle("st-crash", st === "crash");
      var FAK = st === "crash" ? .5 : st === "altseason" ? .62 : 1;
      gf.querySelectorAll(".fl").forEach(function (e) {
        if (!e.dataset.bd) e.dataset.bd = parseInt(e.style.animationDuration) || 1700;
        e.style.animationDuration = Math.round(e.dataset.bd * FAK) + "ms";
      });
    }
    var glw = $("#glow");
    if (glw) glw.style.background = "radial-gradient(circle, " + col + "48 0%, transparent 68%)";
    var gw = document.querySelector(".gwrap");
    if (gw) {
      gw.classList.toggle("st-alt", st === "altseason");
      gw.classList.toggle("st-crash", st === "crash");
      gw.classList.toggle("pv-on", !!opts.isPreview);
      gw.classList.toggle("is-deg", !!opts.isDegraded);
    }
    var bA = $("#gbias"), bTxt = $("#gbias-txt");
    if (bTxt) bTxt.textContent = opts.label || "--";
    else if (bA) bA.textContent = opts.label || "--";
    if (bA) {
      bA.style.color = col;
      bA.style.borderColor = col + "55";
      if (opts.title) bA.title = opts.title; else bA.removeAttribute("title");
    }
    var sv = $("#gscore-val"), sl = $("#gscore-lbl");
    if (sv) { sv.textContent = opts.scoreTxt != null ? opts.scoreTxt : "—"; sv.style.color = col; }
    if (sl) sl.textContent = opts.scoreSub || "skor arah";
  }
  /* ── 15 Okt — NUANSA LATAR IKUT GAUGE (disatukan dgn footer dock 30 Nov) ── */
  var TEMA_DAFTAR = ["netral","long","altseason","short","crash","deg"];
  var TEMA_NAMA = { netral: "NETRAL", long: "LONG", altseason: "ALTSEASON",
                    short: "SHORT", crash: "CRASH", deg: "DEGRADED" };
  var PRATINJAU_TEMA = null, TEMA_LIVE = "netral";
  try {
    var _qt = new URLSearchParams(location.search).get("tema");
    if (_qt && TEMA_DAFTAR.indexOf(_qt) >= 0) PRATINJAU_TEMA = _qt;
  } catch (e) {}
  function temaApply(t, pratinjau) {
    if (TEMA_DAFTAR.indexOf(t) < 0) t = "netral";
    if (!document.getElementById("tema")) {
      var l = el("div"); l.id = "tema"; l.setAttribute("aria-hidden", "true");
      document.body.insertBefore(l, document.body.firstChild);
    }
    TEMA_DAFTAR.forEach(function (x) {
      document.body.classList.toggle("tema-" + x, x === t);
    });
    nuansaSet(t);
    if (pratinjau) PRATINJAU_TEMA = t; else TEMA_LIVE = t;
    var r = document.getElementById("dir-dock") || document.querySelector(".tema-demo");
    if (r) {
      r.querySelectorAll("button[data-t]").forEach(function (b) {
        var on = b.dataset.t === t;
        b.classList.toggle("on", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
      var g = r.querySelector(".tag");
      var gt = r.querySelector(".tag-txt");
      var rs = r.querySelector(".dock-reset");
      if (g) {
        g.classList.toggle("pratinjau", !!pratinjau);
        g.classList.toggle("live", !pratinjau);
      }
      if (gt) gt.textContent = pratinjau
        ? ("Pratinjau · " + (TEMA_NAMA[t] || t.toUpperCase()))
        : "Ikut live";
      if (rs) rs.hidden = !pratinjau;
    }
  }
  function temaChip() {
    var r = document.getElementById("dir-dock") || document.querySelector(".tema-demo");
    if (!r) {
      var kotak = document.querySelector("#dir .dir");
      if (!kotak) return;
      r = el("div", "dir-dock tema-demo"); r.id = "dir-dock";
      kotak.appendChild(r);
    }
    if (r.dataset.built === "1") return;
    r.dataset.built = "1";
    r.innerHTML = "";
    var stBox = el("div", "dock-st");
    var tag = el("span", "tag live");
    tag.appendChild(el("i"));
    tag.appendChild(el("span", "tag-txt", "Ikut live"));
    var reset = document.createElement("button");
    reset.type = "button"; reset.className = "dock-reset";
    reset.textContent = "\u21a9 Kembali ke live";
    reset.hidden = true;
    reset.title = "Kembalikan gauge & nuansa ke kondisi live";
    reset.addEventListener("click", function () { gaugePreviewSet(null); });
    stBox.appendChild(tag);
    stBox.appendChild(reset);
    var ctl = el("div", "dock-ctl");
    ctl.appendChild(el("span", "tt", "Nuansa"));
    var pills = el("div", "dock-pills");
    pills.setAttribute("role", "group");
    pills.setAttribute("aria-label", "Pratinjau nuansa gauge");
    [["netral","NETRAL"],["long","LONG"],["altseason","ALTSEASON"],
     ["short","SHORT"],["crash","CRASH"],["deg","DEGRADED"]]
      .forEach(function (p) {
        var b = document.createElement("button");
        b.type = "button"; b.dataset.t = p[0]; b.textContent = p[1];
        b.setAttribute("aria-pressed", "false");
        b.title = "Pratinjau gauge & latar: " + p[1];
        b.addEventListener("click", function () {
          if (PRATINJAU_TEMA === p[0] && PVMODE === p[0]) gaugePreviewSet(null);
          else gaugePreviewSet(p[0]);
        });
        pills.appendChild(b);
      });
    ctl.appendChild(pills);
    r.appendChild(stBox);
    r.appendChild(ctl);
  }
  /* ── 4 Des 2026 — NUANSA PARTIKEL v3 (ZERO-LAG 60FPS, 100% BATCHED) ──
     Nol `createLinearGradient` per partikel, nol `save/restore` di dalam loop,
     DPR dibatasi 1.5× → beban GPU <2% di laptop Retina & HP:
     • crash     = Blood Rain (#3) + Blood Moon Ash (#5) + 166 Bara & Percikan Api Membara (60fps)
     • netral    = Zero-G Deep Mist (debu bintang melayang datar horizontal)
     • long      = Emerald Current (garis arus + cahaya zamrud-emas naik-kanan)
     • altseason = Cyber-Prism Aurora (sprite aurora cached + warp streaks naik)
     • short/deg = dipertahankan (batched). */
  var NU = { cv: null, cx: null, W: 0, H: 0, parts: [], mode: null,
             raf: 0, last: 0, auSp: null, emSp: null,
             k: { next: 0, t0: -9, pts: null },     // kilat (short)
             th: { next: 0, t0: -9 } };             // guntur jauh redup (crash)
  var NU_REDUCED = false;
  try { NU_REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  var NU_KEDALIM = { zerog: 64, current: 38, pulsa: 24, warp: 52, aspark: 18,
                     driz: 110, brain: 54, ash: 32, ember: 120, espark: 46, debu: 28 };
  function nuAuroraSprite() {   // 1 sprite pita aurora pra-render (nol alokasi per frame)
    if (NU.auSp) return NU.auSp;
    var s = document.createElement("canvas"); s.width = 256; s.height = 64;
    var g = s.getContext("2d");
    var gx = g.createLinearGradient(0, 0, 256, 0);
    gx.addColorStop(0, "rgba(34,211,238,0)");
    gx.addColorStop(.28, "rgba(34,211,238,.22)");
    gx.addColorStop(.55, "rgba(182,243,107,.24)");
    gx.addColorStop(.80, "rgba(45,212,167,.18)");
    gx.addColorStop(1, "rgba(34,211,238,0)");
    g.fillStyle = gx; g.fillRect(0, 0, 256, 64);
    g.globalCompositeOperation = "destination-in";
    var gy = g.createLinearGradient(0, 0, 0, 64);
    gy.addColorStop(0, "rgba(0,0,0,0)");
    gy.addColorStop(.5, "rgba(0,0,0,1)");
    gy.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gy; g.fillRect(0, 0, 256, 64);
    NU.auSp = s; return s;
  }
  function nuEmberSprites() {   // 3 sprite bara api (crimson, amber-oranye, inti putih-emas)
    if (NU.emSp) return NU.emSp;
    var pal = [
      [[0, "rgba(254,202,202,0.96)"], [.32, "rgba(239,68,68,0.84)"], [.68, "rgba(185,28,28,0.28)"], [1, "rgba(185,28,28,0)"]],
      [[0, "rgba(254,240,138,0.98)"], [.28, "rgba(249,115,22,0.88)"], [.66, "rgba(220,38,38,0.32)"], [1, "rgba(220,38,38,0)"]],
      [[0, "rgba(255,255,255,1.0)"], [.25, "rgba(253,224,71,0.94)"], [.60, "rgba(251,146,60,0.42)"], [1, "rgba(234,88,12,0)"]],
    ];
    NU.emSp = pal.map(function (stops) {
      var s = document.createElement("canvas"); s.width = 28; s.height = 28;
      var g = s.getContext("2d"), rg = g.createRadialGradient(14, 14, 0, 14, 14, 14);
      stops.forEach(function (st) { rg.addColorStop(st[0], st[1]); });
      g.fillStyle = rg; g.fillRect(0, 0, 28, 28);
      return s;
    });
    return NU.emSp;
  }
  function nuResize() {
    if (!NU.cv) return;
    var d = Math.min(window.devicePixelRatio || 1, 1.5);
    NU.W = window.innerWidth; NU.H = window.innerHeight;
    NU.cv.width = Math.round(NU.W * d); NU.cv.height = Math.round(NU.H * d);
    NU.cx.setTransform(d, 0, 0, d, 0, 0);
  }
  function nuInit() {
    if (NU.cv) return;
    var c = document.createElement("canvas");
    c.id = "nuansa"; c.setAttribute("aria-hidden", "true");
    var body = document.body;
    var t = document.getElementById("tema");
    if (t && t.parentNode) t.parentNode.insertBefore(c, t.nextSibling);
    else body.insertBefore(c, body.firstChild);
    NU.cv = c; NU.cx = c.getContext("2d");
    nuResize();
    window.addEventListener("resize", nuResize);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { cancelAnimationFrame(NU.raf); NU.raf = 0; }
      else if (NU.mode && !NU_REDUCED) { NU.last = 0; NU.raf = requestAnimationFrame(nuLoop); }
    });
  }
  function nuSpawn(kind, isi) {
    var r = Math.random, p = { k: kind, ph: r() * 6.283, fs: .7 + r() * 1.2, b: 0 };
    if (kind === "zerog") {                 // NETRAL: Zero-G Deep Mist (datar super pelan)
      var arah = r() < .5 ? 1 : -1;
      p.x = isi ? r() * NU.W : (arah > 0 ? -8 : NU.W + 8);
      p.y = r() * NU.H;
      p.vx = arah * (4 + r() * 10);
      p.sw = 1.4 + r() * 2.2;
      p.r = .9 + r() * 1.8;
      p.b = (r() * 3) | 0;                  // 0=pearl, 1=sage, 2=champagne
    } else if (kind === "current") {        // LONG: Emerald Current (arus naik-kanan tenang)
      if (isi) { p.x = r() * NU.W; p.y = r() * NU.H; }
      else if (r() < .68) { p.x = r() * NU.W; p.y = NU.H + 30 + r() * 40; }
      else { p.x = -30; p.y = NU.H * (.25 + r() * .75); }
      p.vx = 32 + r() * 34;
      p.vy = -(44 + r() * 44);
      p.ln = 26 + r() * 34;
      p.b = r() < .78 ? 0 : 1;              // 0=emerald, 1=gold whisper
    } else if (kind === "pulsa") {          // LONG: cahaya jade-emas naik-kanan lembut
      p.x = r() * NU.W; p.y = isi ? r() * NU.H : NU.H + 6;
      p.vx = 10 + r() * 16; p.vy = -(16 + r() * 24);
      p.r = 1.0 + r() * 1.9;
      p.umur = isi ? r() * 2.4 : 0; p.ttl = 2.6 + r() * 2.6;
      p.c = r() < .68 ? "#2DD4A7" : "#D8C89A";
      p.a = .36 + r() * .38;
    } else if (kind === "warp") {           // ALTSEASON: Hyper-warp streaks melesat vertikal ke atas
      p.x = r() * NU.W;
      p.y = isi ? r() * NU.H : NU.H + 20 + r() * 110;
      p.vy = -(350 + r() * 350);
      p.ln = 32 + r() * 58;
      p.b = (r() * 3) | 0;                  // 0=lime, 1=cyan, 2=mint
    } else if (kind === "aspark") {         // ALTSEASON: percikan emas-lime di tepi naik cepat
      var tepi = r() < .5 ? r() * .26 : (.74 + r() * .26);
      p.x = NU.W * (isi ? r() : tepi);
      p.y = isi ? r() * NU.H : NU.H + 10;
      p.vx = (r() - .5) * 24; p.vy = -(95 + r() * 125);
      p.r = 1.2 + r() * 1.9;
      p.umur = isi ? r() * 1.6 : 0; p.ttl = 1.6 + r() * 1.6;
      p.c = r() < .5 ? "#F5C45C" : "#B6F36B";
      p.a = .45 + r() * .40;
    } else if (kind === "brain") {          // CRASH #3: Blood Rain (hujan miring badai Black Swan)
      p.x = r() * (NU.W + 120);
      p.y = isi ? r() * NU.H : -24 - r() * 140;
      p.b = r() < .55 ? 0 : 1;              // 0=jauh redup, 1=dekat merah darah
      p.vx = p.b ? -(58 + r() * 26) : -(36 + r() * 18);
      p.vy = p.b ? (430 + r() * 170) : (290 + r() * 120);
      p.ln = p.b ? (19 + r() * 13) : (12 + r() * 9);
    } else if (kind === "ash") {            // CRASH #5: Silent Ash (abu merah-kelabu jatuh pelan)
      p.x = r() * NU.W;
      p.y = isi ? r() * NU.H : -10 - r() * 40;
      p.vy = 14 + r() * 20;
      p.sw = 8 + r() * 14;
      p.r = 1.0 + r() * 1.6;
      p.b = r() < .6 ? 0 : 1;               // 0=abu gelap, 1=bara merah redup
    } else if (kind === "ember") {          // CRASH: Bara api membara berterbangan naik berombak
      p.x = r() * (NU.W + 60) - 30;
      p.y = isi ? r() * NU.H : NU.H + 8 + r() * 48;
      p.vx = -22 + r() * 58;
      p.vy = -(30 + r() * 88);
      p.sw = 18 + r() * 34;
      p.fs = 1.4 + r() * 2.6;
      p.r = 2.6 + r() * 5.8;
      p.b = r() < .26 ? 2 : r() < .68 ? 1 : 0; // 0=crimson, 1=amber-oranye, 2=white-hot spark
      p.ttl = 3.2 + r() * 4.4;
      p.umur = isi ? r() * p.ttl : 0;
    } else if (kind === "espark") {         // CRASH: Percikan bara cepat melesat naik
      p.x = r() * (NU.W + 40) - 20;
      p.y = isi ? r() * NU.H : NU.H + 12 + r() * 60;
      p.vx = -35 + r() * 85;
      p.vy = -(105 + r() * 155);
      p.ln = 7 + r() * 14;
      p.b = r() < .45 ? 0 : 1;              // 0=oranye, 1=emas terang
      p.ttl = 1.4 + r() * 2.2;
      p.umur = isi ? r() * p.ttl : 0;
    } else if (kind === "driz") {           // SHORT: gerimis merah gelap (tetap)
      p.x = r() * (NU.W + 40) - 20; p.y = isi ? r() * NU.H : -14;
      p.vx = -12 - r() * 12; p.vy = 320 + r() * 150;
      p.ln = 9 + r() * 9;
    } else {                                // debu amber (deg)
      p.x = r() * NU.W; p.y = r() * NU.H;
      p.vy = 6 + r() * 10; p.sw = 6 + r() * 10; p.r = .7 + r() * 1.3;
    }
    NU.parts.push(p);
  }
  function nuTick(dt, t) {
    var W = NU.W, H = NU.H, r = Math.random, i, p, alive;
    /* CRASH #3: kedipan guntur merah redup dari kejauhan tiap 8–13 detik */
    if (NU.mode === "crash") {
      if (!NU.th.next) NU.th.next = t + 2.4 + r() * 3.0;
      if (t >= NU.th.next) { NU.th.t0 = t; NU.th.next = t + 8.0 + r() * 5.0; }
    } else if (NU.th.next) { NU.th.next = 0; NU.th.t0 = -9; }
    /* SHORT: kilat halus sesekali (dipertahankan) */
    var K = NU.k;
    if (NU.mode === "short") {
      if (!K.next) K.next = t + 1.2 + r() * 2;
      if (t >= K.next) {
        K.t0 = t; K.next = t + 4 + r() * 7;
        var bp = [], bx = W * (.12 + r() * .76), by = -8;
        var seg = 6 + (r() * 4 | 0);
        for (var q = 0; q < seg; q++) {
          bp.push([bx, by]);
          bx += (r() - .5) * W * .07;
          by += H * (.05 + r() * .06);
          if (by > H * .68) break;
        }
        K.pts = bp;
      }
    } else if (K.next) { K.next = 0; K.pts = null; K.t0 = -9; }
    for (i = NU.parts.length - 1; i >= 0; i--) {
      p = NU.parts[i]; alive = true;
      if (p.k === "zerog") {
        p.x += p.vx * dt;
        p.y += Math.sin(t * p.fs * .55 + p.ph) * p.sw * dt;
        if (p.x < -12) p.x = W + 10;
        else if (p.x > W + 12) p.x = -10;
      } else if (p.k === "current") {
        p.x += (p.vx + Math.sin(t * p.fs + p.ph) * 5) * dt;
        p.y += p.vy * dt;
        if (p.y < -p.ln - 16 || p.x > W + p.ln + 20) alive = false;
      } else if (p.k === "pulsa") {
        p.x += p.vx * dt; p.y += p.vy * dt; p.umur += dt;
        if (p.umur > p.ttl || p.y < -14 || p.x > W + 14) alive = false;
      } else if (p.k === "warp") {
        p.y += p.vy * dt;
        if (p.y < -p.ln - 24) alive = false;
      } else if (p.k === "aspark") {
        p.x += p.vx * dt; p.y += p.vy * dt; p.umur += dt;
        if (p.umur > p.ttl || p.y < -14) alive = false;
      } else if (p.k === "brain") {
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.y > H + 28 || p.x < -30) alive = false;
      } else if (p.k === "ash") {
        p.x += Math.sin(t * p.fs + p.ph) * p.sw * dt;
        p.y += p.vy * dt;
        if (p.y > H + 12) alive = false;
      } else if (p.k === "ember") {
        p.x += (p.vx + Math.sin(t * p.fs + p.ph) * p.sw) * dt;
        p.y += p.vy * dt;
        p.umur += dt;
        if (p.umur > p.ttl || p.y < -24 || p.x < -40 || p.x > W + 40) alive = false;
      } else if (p.k === "espark") {
        p.x += (p.vx + Math.sin(t * p.fs * 1.4 + p.ph) * 28) * dt;
        p.y += p.vy * dt;
        p.umur += dt;
        if (p.umur > p.ttl || p.y < -24 || p.x < -40 || p.x > W + 40) alive = false;
      } else if (p.k === "driz") {
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.y > H + 14) alive = false;
      } else {
        p.x += Math.sin(t * p.fs + p.ph) * p.sw * dt; p.y += p.vy * dt;
        if (p.y > H + 8) p.y = -6;
      }
      if (!alive) {
        NU.parts[i] = NU.parts[NU.parts.length - 1];
        NU.parts.pop();
        nuSpawn(p.k, false);
      }
    }
  }
  function nuPaint() {   // 100% BATCHED draw calls (nol createLinearGradient, nol save/restore di loop)
    var cx = NU.cx, W = NU.W, H = NU.H, t = performance.now() / 1000, m = NU.mode;
    var i, p, pts = NU.parts, n = pts.length;
    if (m === "crash") {
      /* 1. Blood Rain (#3) — cuma 2 batched stroke calls! */
      cx.lineCap = "round";
      var rainStyles = ["rgba(180,68,72,0.22)", "rgba(239,68,68,0.44)"];
      var rainWidths = [1.0, 1.35];
      for (var rl = 0; rl < 2; rl++) {
        cx.strokeStyle = rainStyles[rl]; cx.lineWidth = rainWidths[rl];
        cx.beginPath();
        for (i = 0; i < n; i++) {
          p = pts[i]; if (p.k !== "brain" || p.b !== rl) continue;
          var dx = (p.vx / p.vy) * p.ln;
          cx.moveTo(p.x, p.y); cx.lineTo(p.x - dx, p.y - p.ln);
        }
        cx.stroke();
      }
      /* 2. Silent Ash (#5) — 2 batched fill calls! */
      var ashStyles = ["rgba(165,135,138,0.28)", "rgba(232,96,86,0.44)"];
      for (var al = 0; al < 2; al++) {
        cx.fillStyle = ashStyles[al];
        cx.beginPath();
        for (i = 0; i < n; i++) {
          p = pts[i]; if (p.k !== "ash" || p.b !== al) continue;
          cx.moveTo(p.x + p.r, p.y); cx.arc(p.x, p.y, p.r, 0, 6.283);
        }
        cx.fill();
      }
      /* 3. Percikan bara api melesat cepat — 2 batched stroke calls! */
      var spCols = ["rgba(249,115,22,0.72)", "rgba(253,224,71,0.85)"];
      var spW = [1.3, 1.1];
      for (var sl = 0; sl < 2; sl++) {
        cx.strokeStyle = spCols[sl]; cx.lineWidth = spW[sl];
        cx.beginPath();
        for (i = 0; i < n; i++) {
          p = pts[i]; if (p.k !== "espark" || p.b !== sl) continue;
          var invs = 1 / (Math.hypot(p.vx, p.vy) || 1);
          cx.moveTo(p.x - p.vx * invs * p.ln, p.y - p.vy * invs * p.ln);
          cx.lineTo(p.x, p.y);
        }
        cx.stroke();
      }
      /* 4. Partikel bara api berpendar (3 sprite cache, zero gradient allocation!) */
      var sps = nuEmberSprites();
      cx.globalCompositeOperation = "lighter";
      for (i = 0; i < n; i++) {
        p = pts[i]; if (p.k !== "ember") continue;
        var life = Math.min(1, p.umur / p.ttl);
        var alEm = Math.sin(life * Math.PI) * (.55 + .45 * Math.sin(t * (p.fs * 3.1) + p.ph));
        if (alEm <= .04) continue;
        var sz = p.r * (.78 + .32 * Math.sin(life * Math.PI));
        cx.globalAlpha = alEm;
        cx.drawImage(sps[p.b], p.x - sz, p.y - sz, sz * 2, sz * 2);
      }
      cx.globalAlpha = 1; cx.globalCompositeOperation = "source-over";
      /* 5. Guntur jauh redup (1 fillRect saja, 0% lag) */
      var ta = t - NU.th.t0;
      if (ta >= 0 && ta < .48) {
        var te = ta < .11 ? (1 - ta / .11)
          : (ta > .18 && ta < .34 ? (1 - (ta - .18) / .16) * .55 : 0);
        if (te > 0) {
          cx.fillStyle = "rgba(220,38,38," + (te * .065).toFixed(3) + ")";
          cx.fillRect(0, 0, W, H);
        }
      }
      return;
    }
    if (m === "netral") {
      /* Zero-G Deep Mist — 3 batched circle passes */
      var zCols = ["rgba(217,226,221,0.34)", "rgba(156,176,166,0.28)", "rgba(216,200,154,0.34)"];
      for (var zb = 0; zb < 3; zb++) {
        cx.fillStyle = zCols[zb];
        cx.beginPath();
        for (i = 0; i < n; i++) {
          p = pts[i]; if (p.b !== zb) continue;
          cx.moveTo(p.x + p.r, p.y); cx.arc(p.x, p.y, p.r, 0, 6.283);
        }
        cx.fill();
      }
      return;
    }
    if (m === "long") {
      /* Emerald Current — 3 batched streak/dot calls + 1 lighter pass utk pulsa */
      cx.lineCap = "round";
      /* Ekor halus penuh */
      var cTail = ["rgba(45,212,167,0.18)", "rgba(216,200,154,0.16)"];
      var cHead = ["rgba(110,231,183,0.44)", "rgba(232,201,122,0.40)"];
      for (var cb = 0; cb < 2; cb++) {
        cx.strokeStyle = cTail[cb]; cx.lineWidth = 1.6;
        cx.beginPath();
        for (i = 0; i < n; i++) {
          p = pts[i]; if (p.k !== "current" || p.b !== cb) continue;
          var inv = 1 / (Math.hypot(p.vx, p.vy) || 1);
          cx.moveTo(p.x - p.vx * inv * p.ln, p.y - p.vy * inv * p.ln);
          cx.lineTo(p.x, p.y);
        }
        cx.stroke();
        cx.strokeStyle = cHead[cb]; cx.lineWidth = 1.1;
        cx.beginPath();
        for (i = 0; i < n; i++) {
          p = pts[i]; if (p.k !== "current" || p.b !== cb) continue;
          var inv2 = 1 / (Math.hypot(p.vx, p.vy) || 1);
          cx.moveTo(p.x - p.vx * inv2 * (p.ln * .42), p.y - p.vy * inv2 * (p.ln * .42));
          cx.lineTo(p.x, p.y);
        }
        cx.stroke();
      }
      /* Titik kepala mint */
      cx.fillStyle = "rgba(167,243,208,0.58)";
      cx.beginPath();
      for (i = 0; i < n; i++) {
        p = pts[i]; if (p.k !== "current") continue;
        cx.moveTo(p.x + 1.4, p.y); cx.arc(p.x, p.y, 1.4, 0, 6.283);
      }
      cx.fill();
      /* Pulsa kilau ringan (tanpa save/restore di loop) */
      cx.globalCompositeOperation = "lighter"; cx.lineWidth = 1;
      for (i = 0; i < n; i++) {
        p = pts[i]; if (p.k !== "pulsa") continue;
        var um = Math.min(1, p.umur / p.ttl), env = Math.sin(Math.PI * um);
        cx.globalAlpha = p.a * env; cx.fillStyle = p.c; cx.strokeStyle = p.c;
        var kl = p.r * 2 + 2 * env;
        cx.beginPath(); cx.arc(p.x, p.y, p.r * (.8 + .4 * env), 0, 6.283); cx.fill();
        cx.beginPath();
        cx.moveTo(p.x - kl, p.y); cx.lineTo(p.x + kl, p.y);
        cx.moveTo(p.x, p.y - kl); cx.lineTo(p.x, p.y + kl);
        cx.stroke();
      }
      cx.globalAlpha = 1; cx.globalCompositeOperation = "source-over";
      return;
    }
    if (m === "altseason") {
      /* Cyber-Prism Aurora: 2 cached sprite draws (0 alokasi) + 3 batched warp buckets */
      var au = nuAuroraSprite();
      cx.globalCompositeOperation = "lighter";
      cx.globalAlpha = .34;
      cx.drawImage(au, -W * .08 + Math.sin(t * .35) * 36, H * .06 + Math.cos(t * .42) * 14, W * 1.16, H * .26);
      cx.globalAlpha = .26;
      cx.drawImage(au, -W * .08 - Math.sin(t * .31) * 32, H * .68 + Math.sin(t * .38) * 14, W * 1.16, H * .24);
      cx.globalAlpha = 1; cx.lineCap = "round";
      var wTail = ["rgba(182,243,107,0.22)", "rgba(34,211,238,0.22)", "rgba(110,231,183,0.20)"];
      var wCore = ["rgba(196,255,130,0.58)", "rgba(103,232,249,0.58)", "rgba(167,243,208,0.52)"];
      for (var wb = 0; wb < 3; wb++) {
        cx.strokeStyle = wTail[wb]; cx.lineWidth = 2.0;
        cx.beginPath();
        for (i = 0; i < n; i++) {
          p = pts[i]; if (p.k !== "warp" || p.b !== wb) continue;
          cx.moveTo(p.x, p.y + p.ln); cx.lineTo(p.x, p.y);
        }
        cx.stroke();
        cx.strokeStyle = wCore[wb]; cx.lineWidth = 1.1;
        cx.beginPath();
        for (i = 0; i < n; i++) {
          p = pts[i]; if (p.k !== "warp" || p.b !== wb) continue;
          cx.moveTo(p.x, p.y + p.ln * .38); cx.lineTo(p.x, p.y);
        }
        cx.stroke();
      }
      /* Titik puncak warp */
      cx.fillStyle = "rgba(235,255,220,0.75)";
      cx.beginPath();
      for (i = 0; i < n; i++) {
        p = pts[i]; if (p.k !== "warp") continue;
        cx.moveTo(p.x + 1.3, p.y); cx.arc(p.x, p.y, 1.3, 0, 6.283);
      }
      cx.fill();
      /* Percikan emas-lime di sisi */
      cx.lineWidth = 1;
      for (i = 0; i < n; i++) {
        p = pts[i]; if (p.k !== "aspark") continue;
        var um2 = Math.min(1, p.umur / p.ttl), ev2 = Math.sin(Math.PI * um2);
        cx.globalAlpha = p.a * ev2; cx.fillStyle = p.c; cx.strokeStyle = p.c;
        var k2 = p.r * 2.1 + 2 * ev2;
        cx.beginPath(); cx.arc(p.x, p.y, p.r * (.75 + .4 * ev2), 0, 6.283); cx.fill();
        cx.beginPath();
        cx.moveTo(p.x - k2, p.y); cx.lineTo(p.x + k2, p.y);
        cx.moveTo(p.x, p.y - k2); cx.lineTo(p.x, p.y + k2);
        cx.stroke();
      }
      cx.globalAlpha = 1; cx.globalCompositeOperation = "source-over";
      return;
    }
    if (m === "short") {
      cx.strokeStyle = "rgba(190,74,66,0.34)"; cx.lineWidth = 1;
      cx.beginPath();
      for (i = 0; i < n; i++) {
        p = pts[i];
        cx.moveTo(p.x, p.y); cx.lineTo(p.x - p.vx * .028, p.y - p.ln);
      }
      cx.stroke();
      var K = NU.k, age = t - K.t0;
      if (K.pts && age >= 0 && age < .5) {
        var env = age < .09 ? 1 - age / .09
          : (age > .13 && age < .24 ? (0.24 - age) / .11 * .7 : 0);
        if (env > 0) {
          cx.fillStyle = "rgba(255,110,100," + (env * .06).toFixed(3) + ")";
          cx.fillRect(0, 0, W, H);
          for (var g = 0; g < 2; g++) {
            cx.strokeStyle = g === 0
              ? "rgba(255,96,84," + (env * .3).toFixed(3) + ")"
              : "rgba(255,224,214," + (env * .85).toFixed(3) + ")";
            cx.lineWidth = g === 0 ? 4 : 1.4; cx.lineJoin = "round";
            cx.beginPath();
            for (var s2 = 0; s2 < K.pts.length; s2++) {
              if (s2 === 0) cx.moveTo(K.pts[s2][0], K.pts[s2][1]);
              else cx.lineTo(K.pts[s2][0], K.pts[s2][1]);
            }
            cx.stroke();
          }
        } else if (age >= .24) K.pts = null;
      }
      return;
    }
    /* DEGRADED: debu amber batched */
    cx.fillStyle = "rgba(238,180,76,0.22)";
    cx.beginPath();
    for (i = 0; i < n; i++) {
      p = pts[i]; cx.moveTo(p.x + p.r, p.y); cx.arc(p.x, p.y, p.r, 0, 6.283);
    }
    cx.fill();
  }
  function nuLoop(ts) {
    NU.raf = 0;
    if (!NU.mode || !NU.cx || NU_REDUCED || document.hidden) {
      if (!NU.mode && NU.cv) NU.cv.style.display = "none";
      return;
    }
    if (!NU.last) NU.last = ts;
    var dt = Math.min(.05, (ts - NU.last) / 1000 || .016);
    NU.last = ts;
    NU.cx.clearRect(0, 0, NU.W, NU.H);
    nuTick(dt, ts / 1000);
    nuPaint();
    NU.raf = requestAnimationFrame(nuLoop);
  }
  function nuansaSet(mode) {
    if (NU_REDUCED) mode = null;
    if (mode === NU.mode) return;
    NU.mode = mode || null;
    NU.parts.length = 0;
    NU.k.next = 0; NU.k.pts = null; NU.k.t0 = -9;
    NU.th.next = 0; NU.th.t0 = -9;
    if (!NU.mode) { if (NU.cv) NU.cv.style.display = "none"; return; }
    nuInit();
    NU.cv.style.display = "block";
    var m = NU.mode;
    var jenis = m === "netral" ? ["zerog"]
              : m === "long" ? ["current", "pulsa"]
              : m === "altseason" ? ["warp", "aspark"]
              : m === "short" ? ["driz"]
              : m === "crash" ? ["brain", "ash", "ember", "espark"]
              : ["debu"];
    var scaleMob = (NU.W < 640) ? .62 : 1;
    jenis.forEach(function (k) {
      var c = NU_KEDALIM[k] || 24;
      if (k === "ember" || k === "espark") c = Math.max(12, Math.round(c * scaleMob));
      for (var q = 0; q < c; q++) nuSpawn(k, true);
    });
    if (!NU.raf && !document.hidden && NU.cx) { NU.last = 0; NU.raf = requestAnimationFrame(nuLoop); }
  }

  function arrow(s) { return s === "naik" ? "\u2191" : s === "turun" ? "\u2193" : "\u2192"; }
  function gauge() {
    var A = DATA.altdir;
    if (!A) {
      $("#g-fl").innerHTML = ""; $("#g-arc").innerHTML = "";
      if ($("#g-trail")) $("#g-trail").innerHTML = "";
      $("#g-ndl").innerHTML = "";
      $("#glow").style.background = "none";
      gaugeSetVisual({ st: "deg", col: "var(--gold)", v: 0, label: "NO DATA", scoreTxt: "—", scoreSub: "data kosong", isDegraded: true });
      $("#gname").textContent = "altdir missing from data.json";
      $("#dmeta").innerHTML = "";
      return;
    }
    gaugeStatik();
    var bias = (A.bias || "netral").toLowerCase();
    var col = GC[bias] || GC.netral;
    var v = GPOS.hasOwnProperty(A.kode) ? GPOS[A.kode] : 0;
    var lab = bias === "long" ? "LONG" : bias === "short" ? "SHORT" : "NEUTRAL";
    gaugeSetVisual({
      st: bias, col: col, v: v,
      label: lab, scoreTxt: A.kode || "—", scoreSub: "kode rezim"
    });
    $("#gname").textContent = A.nama || "altcoin direction";

    var m = $("#dmeta"); m.innerHTML = "";
    function r(l, v2, c) {
      var x = el("div", "dr");
      x.appendChild(el("span", "l", l));
      x.appendChild(el("span", "d"));
      x.appendChild(el("span", "v " + (c || ""), v2));
      m.appendChild(x);
    }
    r("BTC", arrow(A.btc) + "  " + sgn(A.btc_chg, 2) + "%", A.btc_chg < 0 ? "neg" : "pos");
    r("BTC.D", arrow(A.btcd) + "  " + sgn(A.d_btcd, 2) + "pp \u2192 " + A.btcd_now + "%", "mut");
    r("USDT.D", arrow(A.usdtd) + "  " + sgn(A.d_usdtd, 2) + "pp \u2192 " + A.usdtd_now + "%", "mut");
    r("regime", A.nama || "--", "");
    r("bias (table)", lab, "");
    if (A.bias_data) {
      var bd = A.bias_data.toLowerCase();
      r("bias (measured 365d)",
        bd === "netral" ? "NEUTRAL" : bd.toUpperCase(), "mut");
    }
    gaugeLivePaint();
  }
  function btc1h(cb) {
    if (GBTC.rows && Date.now() - GBTC.at < 5 * 60e3) { cb(GBTC.rows); return; }
    var ctl = ("AbortController" in window) ? new AbortController() : null;
    var to = ctl ? setTimeout(function () { ctl.abort(); }, 8000) : null;
    fetch("https://fapi.binance.com/fapi/v1/klines?symbol=BTCUSDT&interval=1h&limit=120",
        { signal: ctl ? ctl.signal : undefined })
      .then(function (r) { if (!r.ok) throw 0; clearTimeout(to); return r.json(); })
      .then(function (k) {
        GBTC.rows = k.slice(0, -1).map(function (x) { return { h: +x[2], l: +x[3], c: +x[4] }; });
        GBTC.at = Date.now();
        cb(GBTC.rows);
      })
      .catch(function () { clearTimeout(to); cb(GBTC.rows); });
  }
  /* 30 Nov — Pratinjau gauge + nuansa tersinkron lewat footer dock (#dir-dock). */
  var PVMODE = null, PVF = null, PVLIVE = null, PVPAINT = null;
  function pvFake(mode) {
    var P = {
      netral: { status: "netral", bias: "netral", scoreRaw: 0.0, score: 0,
        usdtDir: 0, dUsdtDominan: 0, dirBtc: 0, btc24h: 0.18,
        sBtcd: 0.01, btcDNow: 56.10, sUsdtd: 0.0, usdtDNow: 5.12, domAda: true,
        maj: 0, nMaj: 10, nLong: 5, nShort: 5, dHv: 0,
        altCond: "alt_netral", altWhy: "alt netral: aliran seimbang antara long dan short",
        why: "Pratinjau NETRAL — mayoritas berimbang, BTC & USDT.D datar", degraded: false },
      long: { status: "long", bias: "long", scoreRaw: 4.5, score: 5,
        usdtDir: -1, dUsdtDominan: -2, dirBtc: 1, btc24h: 2.85,
        sBtcd: -0.18, btcDNow: 55.40, sUsdtd: -0.12, usdtDNow: 4.95, domAda: true,
        maj: 6, nMaj: 14, nLong: 10, nShort: 4, dHv: 0, harvestWatch: 2,
        altCond: "alt_kuat", altWhy: "alt menguat: BTC naik & BTC.D melandai",
        why: "Pratinjau LONG — mayoritas + BTC sepakat bullish", degraded: false },
      altseason: { status: "altseason", bias: "long", scoreRaw: 12.0, score: 12,
        usdtDir: -1, dUsdtDominan: -2, dirBtc: 1, btc24h: 4.60,
        sBtcd: -0.65, btcDNow: 53.80, sUsdtd: -0.34, usdtDNow: 4.58, domAda: true,
        maj: 11, nMaj: 17, nLong: 14, nShort: 3, dHv: 3,
        harvest: { sym: "ETHUSDT", dir: "long" }, harvestAge: 420,
        altCond: "alt_kuat", altWhy: "alt menguat: rotasi likuiditas penuh ke altcoin",
        why: "Pratinjau ALTSEASON — semua engine hijau + BTC.D turun tajam", degraded: false },
      short: { status: "short", bias: "short", scoreRaw: -5.5, score: -6,
        usdtDir: 1, dUsdtDominan: 4, dirBtc: -1, btc24h: -2.10,
        sBtcd: 0.14, btcDNow: 56.45, sUsdtd: 0.11, usdtDNow: 5.38, domAda: true,
        maj: -8, nMaj: 16, nLong: 4, nShort: 12, dHv: 0, harvestWatch: -2,
        altCond: "alt_lemah", altWhy: "alt melemah: dominasi stabilcoin naik",
        why: "Pratinjau SHORT — mayoritas + BTC + USDT.D sepakat bearish", degraded: false },
      crash: { status: "crash", bias: "short", scoreRaw: -16.0, score: -16,
        usdtDir: 1, dUsdtDominan: 4, dirBtc: -1, btc24h: -6.40,
        sBtcd: 0.58, btcDNow: 57.60, sUsdtd: 0.42, usdtDNow: 5.95, domAda: true,
        maj: -15, nMaj: 19, nLong: 2, nShort: 17, dHv: -3,
        harvest: { sym: "SOLUSDT", dir: "short" }, harvestAge: 180,
        altCond: "alt_lemah", altWhy: "alt melemah: risk-off serentak seluruh pasar",
        why: "Pratinjau CRASH — semua engine bearish + BTC jatuh + USDT.D melonjak", degraded: false },
      deg: { status: "deg", bias: "netral", scoreRaw: -4.0, score: -4,
        usdtDir: 0, dUsdtDominan: 0, dirBtc: 0,
        maj: 0, nMaj: 0, nLong: 0, nShort: 0, dHv: 0,
        why: "Pratinjau DEGRADED — input melewati batas segar",
        degraded: true, degrade_reason: "BTC >15 mnt / gelombang grup >8 jam" }
    };
    var base = P[mode] || P.netral;
    base.ageBtc = 120; base.ageMaj = 900;
    return base;
  }
  function gaugePreviewSet(mode) {
    if (!mode || TEMA_DAFTAR.indexOf(mode) < 0) {
      PVMODE = null; PVF = null; PRATINJAU_TEMA = null;
      if (PVLIVE && PVPAINT) PVPAINT(PVLIVE);
      else temaApply(TEMA_LIVE, false);
      return;
    }
    PVMODE = mode;
    PVF = pvFake(mode);
    PRATINJAU_TEMA = mode;
    if (PVPAINT) PVPAINT(PVF);
    else temaApply(mode, true);
  }
  function pvStep(d) {
    var list = [null, "long", "short", "altseason", "crash"];
    var i = list.indexOf(PVMODE);
    i = (i + d + list.length) % list.length;
    gaugePreviewSet(list[i]);
  }
  function gaugeLivePaint() {
    if (!DATA || !DATA.altdir) return;
    var A = DATA.altdir;
    PVPAINT = paint;
    function paint(V) {
      if (PVF) V = PVF; else PVLIVE = V;
      GLIVE = V;
      var DEG = (!!V.degraded && !V.sweepCrash) || V.status === "deg";
      var st = DEG ? "deg" : (V.status || V.bias || "netral");
      temaChip();
      temaApply(PRATINJAU_TEMA || st, !!PRATINJAU_TEMA);
      var col = GC[st] || GC[V.bias] || GC.netral;
      var NAMA = { long: "LONG", altseason: "ALTSEASON", netral: "NETRAL",
                   short: "SHORT", crash: "CRASH", deg: "DEGRADED" };
      var lab = NAMA[st] || st.toUpperCase();
      var scVal = V.scoreRaw != null ? V.scoreRaw : (V.score != null ? V.score : 0);
      var v = DEG ? 0 : Math.max(-1, Math.min(1, scVal / 6)) * .85;
      var scTxt = DEG ? "—" : (scVal > 0 ? "+" : "") + Number(scVal).toFixed(Math.abs(scVal) >= 10 ? 0 : 1);
      gaugeSetVisual({
        st: st, col: col, v: v,
        label: lab + (PVF ? " · PREVIEW" : " · LIVE"),
        title: DEG && V.degrade_reason ? ("input basi: " + V.degrade_reason) : "",
        scoreTxt: scTxt,
        scoreSub: DEG ? "data basi" : (PVF ? "skor pratinjau" : "skor arah"),
        isPreview: !!PVF,
        isDegraded: DEG
      });
      $("#gname").textContent = "dominan USDT.D (reclaim 2 jam) · mayoritas · BTC";

      var m = $("#dmeta"); m.innerHTML = "";
      var ar = function (d) { return d > 0 ? "\u2191" : d < 0 ? "\u2193" : "\u2192"; };
      var fc = function (d) { return d > 0 ? "pos" : d < 0 ? "neg" : "mut"; };
      var umur = function (s) {
        s = Math.max(0, Math.floor(+s || 0));
        if (s < 90) return s + " dtk";
        if (s < 3600) return Math.round(s / 60) + " mnt";
        var j = Math.floor(s / 3600), mm = Math.floor((s % 3600) / 60);
        return mm < 5 ? j + "j" : j + "j " + mm + "m";
      };
      function makeTile(label, badgeTxt, badgeCls, valTxt, valCls, subTxt, extraEl) {
        var t = el("div", "gm-tile");
        var th = el("div", "gm-th");
        th.appendChild(el("span", "gm-tl", label));
        if (badgeTxt != null && badgeTxt !== "") {
          th.appendChild(el("span", "gm-tb " + (badgeCls || "mut"), badgeTxt));
        }
        t.appendChild(th);
        var tv = el("div", "gm-tv " + (valCls || ""), valTxt);
        tv.title = valTxt;
        t.appendChild(tv);
        if (extraEl) t.appendChild(extraEl);
        if (subTxt) {
          var ts = el("div", "gm-ts", subTxt);
          ts.title = subTxt;
          t.appendChild(ts);
        }
        return t;
      }

      /* ── Layer 1: Verdict & Freshness Header ── */
      var head = el("div", "gm-head");
      var vd = el("div", "gm-verdict");
      var vtxt = DEG
        ? ("DEGRADED — " + (V.degrade_reason || "input melewati batas segar"))
        : (V.why || (lab + " · skor " + scTxt));
      vd.appendChild(el("div", "gm-vtxt", vtxt));
      if (V.pubTs && !PVF) {
        vd.appendChild(el("div", "gm-vsub", "Dihitung engine · " + V.pubTs + " WIB"));
      }
      head.appendChild(vd);
      if (V.ageBtc != null && V.ageMaj != null) {
        var ub = +V.ageBtc || 0, ug = +V.ageMaj || 0;
        var fr = el("div", "gm-fresh");
        var pB = el("span", "gm-fpill " + (ub > 540 ? "warn" : "pos"));
        pB.appendChild(el("i")); pB.appendChild(document.createTextNode("BTC " + umur(ub)));
        pB.title = "Umur data BTC 1h: " + umur(ub) + " lalu (batas segar 15 mnt)";
        var gCls = V.majKosong ? "mut" : (ug > 17280 ? "warn" : "pos");
        var pG = el("span", "gm-fpill " + gCls);
        pG.appendChild(el("i"));
        pG.appendChild(document.createTextNode("Grup " + umur(ug) + (V.majKosong ? " (kosong)" : "")));
        pG.title = "Umur gelombang sinyal grup: " + umur(ug) + " lalu (batas segar 8 jam)";
        fr.appendChild(pB); fr.appendChild(pG);
        head.appendChild(fr);
      }
      m.appendChild(head);

      /* Prepare USDT.D & HARVEST tiles (dipakai baik normal maupun degraded) */
      var usdtVal = V.usdtDir > 0 ? "\u2191 Naik · SHORT"
        : V.usdtDir < 0 ? "\u2193 Turun · LONG" : "\u2192 Datar";
      var usdtCls = V.usdtDir > 0 ? "neg" : V.usdtDir < 0 ? "pos" : "mut";
      var hasUsdtRaw = (V.domAda || V.usdtD != null) && V.usdtDNow != null && Number(V.usdtDNow) > 0;
      var usdtSub = hasUsdtRaw
        ? ("\u03943j " + ar(V.sUsdtd || 0) + " " + sgn(V.sUsdtd, 2) + "pp \u2192 " + Number(V.usdtDNow).toFixed(2) + "%")
        : "Δ3j fallback datar";
      if (V.usdtRclConflict) usdtSub += " · reclaim lama diabaikan";

      var hvBadge = "dHv " + sgn(V.dHv || 0, 1);
      var hvVal, hvCls, hvSub;
      if (V.harvest) {
        var hlv = V.harvest;
        hvVal = "SINYAL " + (hlv.sym || "").replace(/USDT$/, "") + " " + (hlv.dir || "").toUpperCase();
        hvCls = hlv.dir === "long" ? "pos" : "neg";
        hvSub = V.harvestAge != null ? ("aktif · " + umur(V.harvestAge) + " lalu") : "konfirmasi sinyal aktif";
      } else if (V.harvestWatch) {
        hvVal = "WL · bias " + (V.harvestWatch > 0 ? "LONG" : "SHORT");
        hvCls = V.harvestWatch > 0 ? "pos" : "neg";
        hvSub = "watchlist pending (konfirmasi)";
      } else {
        hvVal = "Tidak ada sinyal";
        hvCls = "mut";
        hvSub = "belum ada sinyal / watchlist baru";
      }

      if (DEG) {
        var degB = el("div", "gm-deg-banner");
        degB.appendChild(el("b", null, "Mode aman aktif — arah ditahan netral"));
        degB.appendChild(el("span", null, "Skor terakhir: " + sgn(V.score, 0) + " (data basi)"));
        m.appendChild(degB);
        var degGrid = el("div", "gm-grid");
        degGrid.appendChild(makeTile("USDT.D (dominan)", "dU " + sgn(V.dUsdtDominan || 0, 1), usdtCls, usdtVal, usdtCls, usdtSub));
        degGrid.appendChild(makeTile("HARVEST 2H", hvBadge, hvCls, hvVal, hvCls, hvSub));
        m.appendChild(degGrid);
        return;
      }

      /* ── Layer 2: 2x3 Flat Bento Signal Grid ── */
      var grid = el("div", "gm-grid");

      // 1. Mayoritas Grup + horizontal L/S split bar
      var majSplit = null;
      var majVal = "Belum ada gelombang", majCls = "mut", majBadge = "0", majSub = "menunggu gelombang sinyal";
      if (V.nMaj > 0) {
        var nL = +V.nLong || 0, nS = +V.nShort || 0, tot = Math.max(1, nL + nS);
        var pL = Math.round(nL * 100 / tot), pS = 100 - pL;
        majVal = nL + "L · " + nS + "S";
        majCls = V.maj > 0 ? "pos" : V.maj < 0 ? "neg" : "mut";
        majBadge = sgn(V.maj, 0);
        majSub = pL + "% long · " + pS + "% short";
        majSplit = el("div", "gm-split");
        majSplit.setAttribute("aria-hidden", "true");
        var spL = el("div", "gm-sp-l"); spL.style.width = pL + "%";
        var spS = el("div", "gm-sp-s"); spS.style.width = pS + "%";
        majSplit.appendChild(spL); majSplit.appendChild(spS);
      } else if (V.majKosong && V.majNote) {
        majVal = "Kosong";
        majSub = V.majNote;
      }
      grid.appendChild(makeTile("Mayoritas grup", majBadge, majCls, majVal, majCls, majSub, majSplit));

      // 2. BTC 1h + Momentum 24j (merged cleanly, zero duplication)
      var bp = PVF ? V.btc24h : bbTicker("BTCUSDT");
      if (bp === null || !isFinite(bp)) bp = (V.btc24h != null) ? V.btc24h : A.btc_chg;
      var btcMom = (V.btc24h != null) ? V.btc24h : (isFinite(bp) ? bp : (A.btc_chg != null ? A.btc_chg : null));
      var btcCls = bp < 0 ? "neg" : bp > 0 ? "pos" : "mut";
      var btcSub = (btcMom != null && isFinite(btcMom) && isFinite(bp) && Math.abs(btcMom - bp) >= 0.05)
        ? ("momentum 24j " + sgn(btcMom, 2) + "%")
        : ("arah 1h " + (V.dirBtc > 0 ? "naik" : V.dirBtc < 0 ? "turun" : "datar") + " · 24 jam");
      grid.appendChild(makeTile("BTC 1h · 24j", "1h " + ar(V.dirBtc), fc(V.dirBtc),
        sgn(bp, 2) + "%", btcCls, btcSub));

      // 3. USDT.D (dominan — merged)
      grid.appendChild(makeTile("USDT.D (dominan)", "dU " + sgn(V.dUsdtDominan || 0, 1),
        usdtCls, usdtVal, usdtCls, usdtSub));

      // 4. BTC.D
      var btcdOk = (V.domAda || V.btcD != null) && V.btcDNow != null;
      grid.appendChild(makeTile("BTC.D",
        btcdOk ? (ar(V.sBtcd || 0) + " " + sgn(V.sBtcd, 2) + "pp") : "—",
        btcdOk ? fc(V.sBtcd || 0) : "mut",
        btcdOk ? (Number(V.btcDNow).toFixed(2) + "%") : "Tidak tersedia",
        btcdOk ? "" : "mut",
        btcdOk ? "perubahan 3 jam" : "tanpa data dominasi"));

      // 5. HARVEST 2H (konfirmasi)
      grid.appendChild(makeTile("HARVEST 2H", hvBadge, hvCls, hvVal, hvCls, hvSub));

      // 6. Rotasi Altcoin
      var altMap = { alt_kuat: ["KUAT", "Alt menguat", "pos"], alt_lemah: ["LEMAH", "Alt melemah", "neg"], alt_netral: ["NETRAL", "Alt netral", "mut"] };
      var altInf = altMap[V.altCond] || ["NETRAL", "Alt netral", "mut"];
      var altSub = String(V.altWhy || "rotasi belum terkonfirmasi")
        .replace(/^alt\s+(netral|kuat|lemah|menguat|melemah)\s*:\s*/i, "");
      grid.appendChild(makeTile("Rotasi altcoin", altInf[0], altInf[2], altInf[1], altInf[2], altSub));

      m.appendChild(grid);

      /* ── Layer 3: Formula Attribution Strip ── */
      var fm = el("div", "gm-formula");
      fm.appendChild(el("span", "gm-flbl", "Rumus"));
      function addChip(name, val, cls) {
        var c = el("span", "gm-chip " + (cls || "mut"));
        c.appendChild(document.createTextNode(name + " "));
        c.appendChild(el("b", null, val));
        fm.appendChild(c);
      }
      addChip("Grup", sgn(V.maj || 0, 0), fc(V.maj || 0));
      fm.appendChild(el("span", "gm-op", "+"));
      addChip("BTC", ar(V.dirBtc || 0), fc(V.dirBtc || 0));
      fm.appendChild(el("span", "gm-op", "\u2212"));
      addChip("BTC.D", ar(V.sBtcd || 0), fc(V.sBtcd || 0));
      fm.appendChild(el("span", "gm-op", "\u2212"));
      addChip("USDT.D", ar(V.sUsdtd || 0), fc(V.sUsdtd || 0));
      if (V.dUsdtDominan) {
        fm.appendChild(el("span", "gm-op", "+"));
        addChip("dU", sgn(V.dUsdtDominan, 1), V.dUsdtDominan > 0 ? "neg" : "pos");
      }
      if (V.dHv) {
        fm.appendChild(el("span", "gm-op", "+"));
        addChip("dHv", sgn(V.dHv, 1), V.dHv > 0 ? "pos" : "neg");
      }
      if (V.dBreadth) {
        fm.appendChild(el("span", "gm-op", "+"));
        addChip("Alt1h", sgn(V.dBreadth, 1), V.dBreadth > 0 ? "pos" : "neg");
      }
      var eq = el("span", "gm-eq");
      eq.appendChild(document.createTextNode("= skor "));
      eq.appendChild(el("b", null, sgn(scVal, 1)));
      fm.appendChild(eq);
      m.appendChild(fm);

      /* ── Layer 4: Full-Width Interactive 48h Regime Ribbon ── */
      (function () {
        var H = DATA.altdir_hist || [];
        if (H.length < 2) return;
        var n = H.length;
        var W = Math.max(300, Math.min(720, Math.round((m.clientWidth || 600) - 24)));
        var Hh = 54, padX = 8, padY = 7, midY = Hh / 2;
        var maxAbs = 2;
        for (var k = 0; k < n; k++) {
          var a = Math.abs(+H[k].score || 0);
          if (a > maxAbs) maxAbs = a;
        }
        var colmap = { long: "#2DD4A7", short: "#E8877C", netral: "#8B968F" };
        var box = el("div", "gm-hist");
        var hh = el("div", "gm-hist-h");
        hh.appendChild(el("span", null, "Riwayat " + n + " jam"));
        var cur = el("span", "gm-hist-cur");
        function fmtPt(pt, prefix) {
          var dt = new Date(pt.t * 1000);
          var hhW = String((dt.getUTCHours() + 7) % 24).padStart(2, "0") + ".00 WIB";
          var b = String(pt.bias || "netral").toUpperCase();
          var sc = (+pt.score > 0 ? "+" : "") + pt.score;
          cur.textContent = (prefix || "") + hhW + " · " + b + " (" + sc + ")";
          cur.className = "gm-hist-cur " + (pt.bias === "long" ? "pos" : pt.bias === "short" ? "neg" : "");
        }
        fmtPt(H[n - 1], "Terakhir: ");
        hh.appendChild(cur);
        box.appendChild(hh);

        var NS = "http://www.w3.org/2000/svg";
        var svg = document.createElementNS(NS, "svg");
        svg.setAttribute("class", "gm-hist-svg");
        svg.setAttribute("viewBox", "0 0 " + W + " " + Hh);
        svg.setAttribute("role", "img");
        svg.setAttribute("tabindex", "0");
        svg.setAttribute("aria-label", "Grafik riwayat arah " + n + " jam terakhir. Gunakan tombol panah kiri atau kanan untuk menelusuri jam.");

        function cx(i) { return padX + i * (W - 2 * padX) / (n - 1); }
        function cy(sc) {
          var norm = Math.max(-1, Math.min(1, (+sc || 0) / maxAbs));
          return midY - norm * (midY - padY);
        }

        var uid = "gmh" + Math.floor(Math.random() * 1e6);
        var defs = document.createElementNS(NS, "defs");
        var cpUp = document.createElementNS(NS, "clipPath"); cpUp.id = uid + "u";
        var rUp = document.createElementNS(NS, "rect");
        rUp.setAttribute("x", 0); rUp.setAttribute("y", 0); rUp.setAttribute("width", W); rUp.setAttribute("height", midY);
        cpUp.appendChild(rUp); defs.appendChild(cpUp);
        var cpDn = document.createElementNS(NS, "clipPath"); cpDn.id = uid + "d";
        var rDn = document.createElementNS(NS, "rect");
        rDn.setAttribute("x", 0); rDn.setAttribute("y", midY); rDn.setAttribute("width", W); rDn.setAttribute("height", Hh - midY);
        cpDn.appendChild(rDn); defs.appendChild(cpDn);
        svg.appendChild(defs);

        var pts = [], areaPts = cx(0).toFixed(1) + "," + midY + " ";
        for (var i = 0; i < n; i++) {
          var px = cx(i).toFixed(1), py = cy(H[i].score).toFixed(1);
          pts.push(px + "," + py);
          areaPts += px + "," + py + " ";
        }
        areaPts += cx(n - 1).toFixed(1) + "," + midY;

        var polyUp = document.createElementNS(NS, "polygon");
        polyUp.setAttribute("points", areaPts);
        polyUp.setAttribute("fill", "rgba(45,212,167,0.16)");
        polyUp.setAttribute("clip-path", "url(#" + uid + "u)");
        svg.appendChild(polyUp);

        var polyDn = document.createElementNS(NS, "polygon");
        polyDn.setAttribute("points", areaPts);
        polyDn.setAttribute("fill", "rgba(232,135,124,0.16)");
        polyDn.setAttribute("clip-path", "url(#" + uid + "d)");
        svg.appendChild(polyDn);

        var base = document.createElementNS(NS, "line");
        base.setAttribute("x1", padX); base.setAttribute("x2", W - padX);
        base.setAttribute("y1", midY); base.setAttribute("y2", midY);
        base.setAttribute("stroke", "rgba(139,150,143,.28)");
        base.setAttribute("stroke-dasharray", "3 3");
        svg.appendChild(base);

        var pl = document.createElementNS(NS, "polyline");
        pl.setAttribute("points", pts.join(" "));
        pl.setAttribute("fill", "none");
        pl.setAttribute("stroke", "rgba(217,226,221,.68)");
        pl.setAttribute("stroke-width", "1.5");
        pl.setAttribute("vector-effect", "non-scaling-stroke");
        svg.appendChild(pl);

        for (i = 0; i < n; i++) {
          var isLast = i === n - 1;
          var changed = i === 0 || H[i].bias !== H[i - 1].bias;
          if (!isLast && !changed) continue;
          var dot = document.createElementNS(NS, "circle");
          dot.setAttribute("cx", cx(i).toFixed(1));
          dot.setAttribute("cy", cy(H[i].score).toFixed(1));
          dot.setAttribute("r", isLast ? 3.5 : 2.1);
          dot.setAttribute("fill", colmap[H[i].bias] || colmap.netral);
          svg.appendChild(dot);
        }

        var hLine = document.createElementNS(NS, "line");
        hLine.setAttribute("y1", padY - 2); hLine.setAttribute("y2", Hh - padY + 2);
        hLine.setAttribute("stroke", "rgba(238,244,241,.35)");
        hLine.setAttribute("stroke-width", "1");
        hLine.style.display = "none";
        svg.appendChild(hLine);

        var hDot = document.createElementNS(NS, "circle");
        hDot.setAttribute("r", "4");
        hDot.setAttribute("stroke", "#070B09");
        hDot.setAttribute("stroke-width", "1.5");
        hDot.style.display = "none";
        svg.appendChild(hDot);

        var step = (W - 2 * padX) / Math.max(1, n - 1);
        var activeIdx = n - 1;
        function showIdx(idx) {
          idx = Math.max(0, Math.min(n - 1, idx));
          activeIdx = idx;
          var hx = cx(idx).toFixed(1), hy = cy(H[idx].score).toFixed(1);
          hLine.setAttribute("x1", hx); hLine.setAttribute("x2", hx); hLine.style.display = "";
          hDot.setAttribute("cx", hx); hDot.setAttribute("cy", hy);
          hDot.setAttribute("fill", colmap[H[idx].bias] || colmap.netral);
          hDot.style.display = "";
          fmtPt(H[idx], "");
        }
        function resetIdx() {
          hLine.style.display = "none";
          hDot.style.display = "none";
          activeIdx = n - 1;
          fmtPt(H[n - 1], "Terakhir: ");
        }
        for (i = 0; i < n; i++) {
          (function (idx) {
            var hit = document.createElementNS(NS, "rect");
            hit.setAttribute("class", "gm-hist-hit");
            hit.setAttribute("x", Math.max(0, cx(idx) - step / 2).toFixed(1));
            hit.setAttribute("y", 0);
            hit.setAttribute("width", Math.max(4, step).toFixed(1));
            hit.setAttribute("height", Hh);
            hit.addEventListener("mouseenter", function () { showIdx(idx); });
            hit.addEventListener("touchstart", function () { showIdx(idx); }, { passive: true });
            svg.appendChild(hit);
          })(i);
        }
        svg.addEventListener("mouseleave", resetIdx);
        svg.addEventListener("blur", resetIdx);
        svg.addEventListener("keydown", function (ev) {
          if (ev.key === "ArrowLeft") { ev.preventDefault(); showIdx(activeIdx - 1); }
          else if (ev.key === "ArrowRight") { ev.preventDefault(); showIdx(activeIdx + 1); }
          else if (ev.key === "Escape") { resetIdx(); }
        });

        box.appendChild(svg);
        m.appendChild(box);
      })();
    }
    var gw = document.querySelector(".gwrap");
    if (gw) window.__gwrap = gw;
    /* 20 Sep v28: nilai arah dihitung JUGA di engine (dashboard_data →
       altdir_live, logika rcl identik) dan diterbitkan di data.json. */
    var pub = DATA.altdir_live;
    if (pub && (pub.src && (pub.src.btc || pub.src.maj || pub.src.dom))) {
      var V0 = { dirBtc: pub.dirBtc || 0,
              maj: pub.maj || 0, nLong: pub.nLong || 0, nShort: pub.nShort || 0,
              nMaj: pub.nMaj || 0,
              pubTs: pub.ts, btc24h: pub.btc24h,
              revLong: !!pub.revLong, revLongIgnition: !!pub.revLongIgnition,
              revLongInfo: pub.revLongInfo || null,
              degraded: !!pub.degraded, degrade_reason: pub.degrade_reason || "",
              majKosong: !!pub.majKosong, majNote: pub.majNote || "",
              ageBtc: pub.age_btc_s, ageMaj: pub.age_maj_s };
      domGlobal(function (D) {
        if (D) {
          V0.btcD = D.btcd; V0.sBtcd = D.btcd; V0.btcDNow = D.btcdNow;
          V0.usdtD = D.usdtd; V0.sUsdtd = D.usdtd; V0.usdtDNow = D.usdtdNow;
          V0.domAda = true;
        }
        usdtDseri(function (rc) {
          if (rc != null) V0.usdtRcl = rc;
          hitungStatus(V0);
          paint(V0);
        });
      });
    }
    btc1h(function (rows) {
      /* 23 Sep v31 — penyegaran real-time: mayoritas diambil dari engine
         (browser tak punya CSV grup), dirBtc dihitung ulang dari klines live.
         25 Sep v33 — BTC.D & USDT.D ikut di-refresh real-time (domGlobal,
         cache 15 mnt) dan klasifikasi pakai hitungStatus: 6 status dgn
         ALTSEASON/CRASH menuntut konfirmasi dominan + momentum BTC. */
      var pub2 = DATA.altdir_live || {};
      var V = { dirBtc: 0,
                maj: pub2.maj || 0, nLong: pub2.nLong || 0, nShort: pub2.nShort || 0, nMaj: pub2.nMaj || 0,
                revLong: !!pub2.revLong, revLongIgnition: !!pub2.revLongIgnition,
                revLongInfo: pub2.revLongInfo || null,
                /* v32: status degraded engine selalu dihormati — refresh browser
                   tak boleh menyembunyikan gate (BTC segar di browser ≠ gelombang
                   grup segar di engine) */
                degraded: !!pub2.degraded, degrade_reason: pub2.degrade_reason || "",
                majKosong: !!pub2.majKosong, majNote: pub2.majNote || "",
                ageBtc: pub2.age_btc_s, ageMaj: pub2.age_maj_s };
      if (rows && rows.length > 30) {
        V.dirBtc = rclSweep(rows.map(function (r) { return r.h; }),
                             rows.map(function (r) { return r.l; }),
                             rows.map(function (r) { return r.c; }), .01)
          || rclSlope(rows.map(function (r) { return r.c; }), 24, .3);
        if (rows.length > 25) V.btc24h = Math.round((rows[rows.length-1].c / rows[rows.length-25].c - 1) * 10000) / 100;
      }
      domGlobal(function (D) {
        if (D) {
          V.btcD = D.btcd; V.sBtcd = D.btcd; V.btcDNow = D.btcdNow;
          V.usdtD = D.usdtd; V.sUsdtd = D.usdtd; V.usdtDNow = D.usdtdNow;
          V.domAda = true;
        }
        usdtDseri(function (rc) {
          if (rc != null) V.usdtRcl = rc;
          hitungStatus(V);
          if (rows && rows.length > 30 && !V.degraded) paint(V);   // v32: degraded tetap tampil dari engine
        });
      });
    });
  }
  /* ===== PENENTU ARAH LIVE — engine reclaim 1 jam =====
     Replikasi _detect_sweep + _find_pivots (smc_engine): pivot order 3,
     sweep di luar level ±EPS 0.15%, MAX_WAIT 48 bar. Tiga pemilih:
     BTC (klines Binance 1h) + BTC.D & USDT.D (share mcap CoinGecko dari
     basket 5 koin besar, di-anchor ke nilai sejati dari /global).
     Arah alt: BTC mengikuti arahnya; BTC.D / USDT.D naik = menekan alts. */
  var RCL = { order: 3, eps: 0.0015, maxWait: 48 };
  var GLIVE = null;   // hasil arah live terakhir (untuk debug/inspeksi)
  var GD = { at: 0, btcd: null, usdtd: null, btcdNow: 0, usdtdNow: 0 };
  var GBTC = { at: 0, rows: null };
  function rclPivots(hi, lo, minMove) {
    var n = hi.length; if (n < RCL.order * 2 + 3) return [];
    var raw = [];
    for (var i = RCL.order; i < n - RCL.order; i++) {
      var hm = -1e18, lm = 1e18;
      for (var k = i - RCL.order; k <= i + RCL.order; k++) {
        if (hi[k] > hm) hm = hi[k];
        if (lo[k] < lm) lm = lo[k];
      }
      if (hi[i] >= hm - 1e-10) raw.push({ type: "high", price: hi[i], idx: i });
      if (lo[i] <= lm + 1e-10) raw.push({ type: "low", price: lo[i], idx: i });
    }
    var alt = [];
    raw.forEach(function (p) {
      if (!alt.length) { alt.push(p); return; }
      if (alt[alt.length - 1].type === p.type) {
        if (p.type === "high" && p.price > alt[alt.length - 1].price) alt[alt.length - 1] = p;
        else if (p.type === "low" && p.price < alt[alt.length - 1].price) alt[alt.length - 1] = p;
      } else alt.push(p);
    });
    var out = [];
    alt.forEach(function (p) {
      if (!out.length) { out.push(p); return; }
      var mv = Math.abs(p.price - out[out.length - 1].price) / Math.max(out[out.length - 1].price, 1e-10);
      if (mv >= minMove) out.push(p);
      else if (p.type === "high" && p.price > out[out.length - 1].price) out[out.length - 1] = p;
      else if (p.type === "low" && p.price < out[out.length - 1].price) out[out.length - 1] = p;
    });
    return out;
  }
  /* arah sweep+reclaim pada bar tertutup terakhir: +1 bull, -1 bear, 0 netral.
     Engine asli: sweep & reclaim di bar yang SAMA (lo[cur] menembus level,
     close balik). Untuk seri close-only (dominan) dipakai kedalaman sweep
     dari 6 bar sebelumnya. */
  function rclSweep(hi, lo, cl, minMove, win) {
    var n = cl.length; if (n < RCL.order * 2 + 6) return 0;
    var cur = n - 1, piv = rclPivots(hi, lo, minMove);
    var w0 = Math.max(RCL.order + 1, cur - (win || 6));
    var loMin = Math.min.apply(null, lo.slice(w0, cur));
    var hiMax = Math.max.apply(null, hi.slice(w0, cur));
    for (var i = piv.length - 1; i >= 0; i--) {
      var p = piv[i];
      if (p.idx >= cur || p.idx + RCL.order > cur) continue;
      if (cur - p.idx > RCL.maxWait) break;
      if (p.type === "low") {
        if ((lo[cur] < p.price * (1 - RCL.eps) || loMin < p.price * (1 - RCL.eps)) && cl[cur] > p.price) return 1;
      } else {
        if ((hi[cur] > p.price * (1 + RCL.eps) || hiMax > p.price * (1 + RCL.eps)) && cl[cur] < p.price) return -1;
      }
    }
    return 0;
  }
  /* fallback peka: arah momentum di antara dua sweep supaya jarum tidak tidur */
  function rclSlope(c, n, thr) {
    if (!c || c.length < n + 1) return 0;
    var d = (c[c.length - 1] - c[c.length - 1 - n]) / c[c.length - 1 - n] * 100;
    return d > thr ? 1 : d < -thr ? -1 : 0;
  }
  /* ═══ 25 Sep v33 — DOMINAN KEMBALI (permintaan user): BTC.D & USDT.D ═══
     Dihapus di v31 atas permintaan yang lama; kini diminta lagi sebagai
     faktor gauge. Sumber utama: mesin (altdir_live, selisih 3 jam asli).
     Cadangan bila data mesin >3 jam: CoinGecko /global, nilai sekarang saja
     tanpa selisih. Cache 15 mnt.
     Bila CoinGecko kebanjiran 429: cache terakhir dipakai selama 24 jam,
     kalau benar-benar kosong gauge otomatis DEGRADED (tidak mengarang). */
  function domGlobal(cb) {
    /* 23 Des — ANGKA MESIN DULU. Kolomnya "perubahan 3 jam" dalam poin
       dominasi (pp), tapi yang dimasukkan CoinGecko di bawah adalah perubahan
       KAPITALISASI BTC 3 HARI (%): BTC turun 4% tampil "BTC.D −3,98pp · 3 jam",
       USDT.D "+3,80pp", dan skor bergeser ±4. Mesin mengukur selisih 3 jam yang
       benar tiap jam (dominance_log.csv → altdir_live). */
    var E = (DATA && DATA.altdir_live) || {}, uE = umurSinyalS(E.ts);
    if (E.domAda && E.btcdNow && uE != null && uE < 3 * 3600) {
      cb({ btcd: +E.dBtcd || 0, usdtd: +E.dUsdtd || 0,
           btcdNow: +E.btcdNow, usdtdNow: +E.usdtdNow || 0 });
      return;
    }
    function jadi(dBtc, dUsdt, anchorBtc, usdtdNow) {
      if (GD.btcd == null && isFinite(dBtc)) {
        GD.btcd = dBtc; GD.usdtd = dUsdt;
        GD.btcdNow = anchorBtc; GD.usdtdNow = usdtdNow;
        GD.at = Date.now();
      }
      cb(GD.btcd != null ? GD : null);
    }
    if (GD.at && Date.now() - GD.at < 15 * 60e3) { cb(GD); return; }
    /* gone: CoinGecko gagal (mis. 429). Cadangan CoinPaprika /global — punya
       BTC.D sekarang saja (tanpa seri delta → delta 0, arah →): gauge tetap
       punya faktor dominan nilai-nya, klasifikasi ekstrem tetap konservatif.
       Bila dua-duanya gagal → null (baris dominan: tidak tersedia). */
    var gone = function () {
      if (GD.btcd != null) { cb(GD); return; }                     // cache 24 jam
      fetch("https://api.coinpaprika.com/v1/global")
        .then(function (r) { return r.ok ? r.json() : null; })
        .catch(function () { return null; })
        .then(function (p) {
          if (p && p.bitcoin_dominance_percentage) {
            GD.btcd = 0; GD.usdtd = null;                          // delta tak diketahui
            GD.btcdNow = +p.bitcoin_dominance_percentage;
            GD.usdtdNow = 0;
            GD.at = Date.now();
            cb(GD);
          } else cb(null);
        });
    };
    fetch("https://api.coingecko.com/api/v3/global")
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (g) {
        var d = g && g.data; if (!d) throw 0;
        var usdtdNow = +d.market_cap_percentage.usdt || 0;   /* kunci CoinGecko = "usdt" */
        var anchorBtc = +d.market_cap_percentage.btc || 0;
        /* selisih 3 jam tidak tersedia gratis → 0, bukan proksi 3 hari */
        jadi(0, 0, anchorBtc, usdtdNow);
      })
      .catch(gone);
  }
  /* ═══ 11 Okt v35 — NILAI TETAP GAUGE (keluhan user: "terlalu sensitif") ══
     Rumus skor tetap 4 faktor, tapi:
       • USDT.D dikompresi ×0.5 (proksi 3 hari tak setara data per jam)
       • ambang: LONG ≥±3 (dulu ±2) · ALTSEASON/CRASH ≥±6 (dulu ±5)
       • konfirmasi keluar netral & balik arah ditangani engine (data.json
         altdir_live.bias sudah melewati gate v35 — browser cuma mengikuti;
         bila tanpa data engine, browser memakai baris "tahan" di bawah).
     Sinkron dengan gauge_live.py v35 — satu sumber kebenaran. */
  var G35 = { thLong: 3, thShort: -3, thExtreme: 6, usdtW: 0.5 };
  /* 21 Okt — sinyal lama tidak boleh menahan gauge selamanya. Hanya
     sinyal `fired` ≤24 jam yang dihitung; di luar itu = histori. */
  var G37 = { breadthH: 24, hv2H: 24, btcLedMom: 0.5, btcLedMajFloor: -3, usdtConflict: 0.05 };
  function umurSinyalS(ts) {
    var t = Date.parse(String(ts || "").replace(" ", "T") + "+07:00");
    return isNaN(t) ? null : Math.max(0, (Date.now() - t) / 1000);
  }
  /* ═══ 15 Okt revisi-2 — SERI USDT.D utk detektor reclaim (V.usdtRcl) ══
     Sumber: DefiLlama stablecoins API (gratis, tanpa kunci, rate-limit santai):
       • /stablecoincharts/all?stablecoin=1  → pasokan USDT harian (sejak 2014)
       • /stablecoincharts/all               → pasokan total stablecoin harian
     USDT.D = pasokan USDT ÷ pasokan total ×100 — proksi harian dari seri
     dominasi yang dibacktest (92% sisi SHORT / 47% sisi LONG). Rata-rata
     harian, jadi sinyal bisa telat beberapa jam vs grafik 2H TradingView.
     Cache 6 jam (data harian tak perlu lebih sering); gagal → null →
     gauge jatuh ke fallback Δ3j USDT.D seperti semula. */
  var USDTS = { at: 0, dir: null };
  function usdtDseri(cb) {
    if (USDTS.at && Date.now() - USDTS.at < 6 * 3600e3) { cb(USDTS.dir); return; }
    function ambil(url, done) {
      fetch(url).then(function (r) { return r.ok ? r.json() : null; })
        .catch(function () { return null; }).then(done);
    }
    ambil("https://stablecoins.llama.fi/stablecoincharts/all?stablecoin=1", function (u) {
      if (!u || u.length < 60) { USDTS.at = Date.now(); cb(USDTS.dir); return; }
      ambil("https://stablecoins.llama.fi/stablecoincharts/all", function (t) {
        if (!t || t.length < 60) { USDTS.at = Date.now(); cb(USDTS.dir); return; }
        var mu = {}, mt = {};
        u.forEach(function (x) {
          var d = new Date(x.date * 1000).toISOString().slice(0, 10);
          mu[d] = x.totalCirculating && x.totalCirculating.peggedUSD;
        });
        t.forEach(function (x) {
          var d = new Date(x.date * 1000).toISOString().slice(0, 10);
          mt[d] = x.totalCirculating && x.totalCirculating.peggedUSD;
        });
        var hari = Object.keys(mu).filter(function (d) { return mt[d] && mu[d]; }).sort();
        if (hari.length < 60) { USDTS.at = Date.now(); cb(USDTS.dir); return; }
        var s = hari.map(function (d) { return mu[d] / mt[d] * 100; });
        // detektor sama dgn backtest: sweep+reclaim di seri harian dominasi
        USDTS.dir = rclSweep(s, s, s, .002) || 0;
        USDTS.at = Date.now();
        cb(USDTS.dir);
      });
    });
  }
  function hitungStatus(V) {
    /* 15 Okt revisi-2 — GAUGE DIDOMINASI USDT DOMINANCE (USDT.D): dominan =
       RECLAIM 2H pada grafik USDT.D itu sendiri (detektor DefiLlama).
       USDT.D bullish (reclaim swing high) → pasar SHORT/CRASH; bearish
       (breakdown swing low) → LONG/ALTSEASON (butuh konfirmasi, sisi ini
       cuma 47% di backtest). Komponen 2h/mayoritas/BTC tinggal ±1–3. */
    var S2 = (DATA && DATA.live && DATA.live["2h"]) || {};
    var sig2 = S2.sinyal || [], wat2 = S2.pantau || [];
    var dom = null;
    for (var i2 = sig2.length - 1; i2 >= 0; i2--) {
      var s2 = sig2[i2];
      var u2 = s2 ? umurSinyalS(s2.ts) : null;
      if (s2 && s2.st === "fired" && (s2.dir === "long" || s2.dir === "short")
          && u2 != null && u2 <= G37.hv2H * 3600) { dom = s2; break; }
    }
    /* konfirmasi: sinyal terbuka ±3; tanpa sinyal → 3 watchlist ±3 (skala) */
    var dHv = dom ? (dom.dir === "long" ? 3 : -3) : 0;
    var wdom = 0;
    if (!dom && wat2.length) {
      var mw = 0;
      for (var j2 = Math.max(0, wat2.length - 3); j2 < wat2.length; j2++) {
        var w2 = wat2[j2];
        var uw = w2 ? umurSinyalS(w2.ts) : null;
        if (uw == null || uw > G37.hv2H * 3600) continue;
        if (w2.dir === "long") mw++; else if (w2.dir === "short") mw--;
      }
      if (mw !== 0) wdom = (mw > 0 ? 3 : -3) * Math.min(1, Math.abs(mw) / 2);
    }
    var domAge = null;
    if (dom) {
      var t2 = Date.parse(String(dom.ts).replace(" ", "T") + "+07:00");
      if (!isNaN(t2)) domAge = Math.max(0, (Date.now() - t2) / 1000);
    }
    V.harvest = dom; V.harvestWatch = wdom; V.harvestAge = domAge; V.dHv = dHv;
    /* ── KONFIRMASI: sinyal/watchlist HARVEST 2h (bukan komponen utama) ──
       Komponen utama = USDT.D reclaim (dibawah); 2h hanya konfirmasi ±3. */
    var dUraw = +V.sUsdtd || 0, dUproyek = (V.usdtDNow != null) ? +V.usdtDNow : null;
    /* 15 Okt revisi-2 (koreksi user) — dominan = RECLAIM 2H PADA GRAFIK
       USDT.D itu sendiri (detektor sweep+reclaim atas seri dominasi dari
       DefiLlama). Backtest 18 bln: sisi USDT-bullish→SHORT 92% (KUAT),
       sisi USDT-bearish→LONG 47% (LEMAH — dipakai hanya sbg penimbang). */
    var dirUsdtRaw;
    if (V.usdtRcl != null && V.usdtRcl !== 0) dirUsdtRaw = V.usdtRcl;   // +1 = USDT.D bullish (bearish pasar), −1 = bearish (bullish pasar)
    else dirUsdtRaw = dUraw < -0.05 ? 1 : dUraw > 0.05 ? -1 : 0;
    /* Reclaim harian bisa tertinggal dari Δ3 jam. Bila bertabrakan kuat,
       jangan biarkan sinyal lama menang (kasus 21 Okt: USDT.D turun tapi
       why bilang "USDT.D naik"). */
    var konflik = (dirUsdtRaw > 0 && dUraw < -G37.usdtConflict)
               || (dirUsdtRaw < 0 && dUraw > G37.usdtConflict);
    var dirUsdt = konflik ? 0 : dirUsdtRaw;
    var dUDominan = dirUsdt > 0 ? 4 : dirUsdt < 0 ? -2 : 0;
    V.usdtRclRaw = dirUsdtRaw; V.usdtRcl = dirUsdt;
    V.usdtRclConflict = !!konflik;
    V.usdtDir = dirUsdt; V.dUsdtDominan = dUDominan;
    var mom = (V.btc24h != null) ? V.btc24h : 0;
    var dU = dUraw * G35.usdtW, dBF = V.sBtcd || 0;
    var skor = (V.maj || 0) + (V.dirBtc || 0) - dBF - dU + dUDominan + dHv;
    V.scoreRaw = Math.round(skor * 10) / 10;
    V.score = Math.round(skor);
    V.strength = Math.abs(V.scoreRaw);
    var domAda = V.domAda !== undefined ? V.domAda : (V.btcD != null);
    var sR = V.scoreRaw;
    /* ── KOMPOSISI PER-ENGINE (15 Okt, koreksi user) ──
       • Harvest 2h TERBUKA banyak SHORT → SHORT; banyak LONG → LONG.
       • Swing 4h + OB dua-duanya long-majority → LONG.
       • SEMUA engine bearish + BTC turun + USDT.D naik → CRASH.
       • SEMUA engine hijau + USDT.D turun → ALTSEASON.
       USDT.D tetap d-bobot asimetris di skor (92%/47% backtest). */
    var hitungKanal = function (tf) {
      var L2 = (DATA.live || {})[tf] || {};
      var uniq = {};
      (L2.sinyal || []).forEach(function (r) {
        if (!r || (r.st !== "fired" && r.st !== "closed")) return;
        if (r.dir !== "long" && r.dir !== "short") return;
        var k = [r.ts, r.sym, r.dir].join("\u0001");
        if (!uniq[k] || r.st === "closed") uniq[k] = r;
      });
      var L = 0, S = 0;
      for (var k in uniq) {
        var r = uniq[k];
        if (r.st !== "fired") continue;
        var u = umurSinyalS(r.ts);
        if (u == null || u > G37.breadthH * 3600) continue;
        r.dir === "long" ? L++ : S++;
      }
      return { L: L, S: S };
    };
    /* 1 Nov — SWING "4h" mati → komposit gauge memakai arah ⭐ SCALP 2H (ob2h). */
    var K2 = hitungKanal("2h"), K4 = hitungKanal("ob2h"), KO = hitungKanal("ob"), KB = hitungKanal("tile");
    var arahK = function (k) { return (k.L + k.S) ? (k.L > k.S ? 1 : k.S > k.L ? -1 : 0) : 0; };
    var d2 = arahK(K2), d4 = arahK(K4), dO = arahK(KO), dB4 = arahK(KB);
    var berdata = [d2, d4, dO, dB4].filter(function (d) { return d !== 0; });
    var altPos = berdata.filter(function (d) { return d > 0; }).length;
    var altNeg = berdata.filter(function (d) { return d < 0; }).length;
    var semuaMerah = berdata.length >= 2 && berdata.every(function (d) { return d < 0; });
    var semuaHijau = berdata.length >= 2 && berdata.every(function (d) { return d > 0; });
    var banyakShort2h = (K2.S >= 2 && K2.S > K2.L);
    var banyakLong2h = (K2.L >= 2 && K2.L > K2.S);
    var swingObLong = (d4 > 0 && dO > 0);   /* d4 = arah SCALP 2H (pengganti kanal 4h lamanya) */
    var usdtNaik = dirUsdt > 0, usdtTurun = dirUsdt < 0;
    /* Kondisi alt dipisah dari arah BTC: BTC.D naik belum tentu alt rusak
       bila USDT.D turun dan arus alt masih positif. */
    var altCond, altWhy;
    if (dUraw < -G37.usdtConflict && dBF <= 0.05 && altPos >= 2) {
      altCond = "alt_kuat";
      altWhy = "alt kuat: USDT.D turun, arus alt positif (" + altPos + "/" + berdata.length + ")";
    } else if (dBF > 0.05 || altNeg >= 2) {
      altCond = "alt_lemah";
      altWhy = "alt lemah: BTC.D " + sgn(dBF, 2) + "pp, arus alt negatif (" + altNeg + "/" + berdata.length + ")";
    } else {
      altCond = "alt_netral";
      altWhy = "alt netral: rotasi belum terkonfirmasi";
    }
    V.altCond = altCond; V.altWhy = altWhy;
    var btcLedLong = (V.dirBtc > 0 && mom >= G37.btcLedMom && dirUsdt <= 0
                      && dUraw <= G37.usdtConflict
                      && (V.maj || 0) >= G37.btcLedMajFloor);
    V.kanalArah = { "2h": d2, "ob2h": d4, ob: dO, tile: dB4 };
    /* 16 Okt — SWEEP KEBAWAH BERSAMAAN (engine v36): mayoritas altcoin
       menyapu low 24 jam dalam 3 bar 1h = keadaan darurat → CRASH, tanpa
       menunggu gate dominan & tanpa ditahan histeresis. Angka dihitung
       engine dari klines segar & diterbitkan di data.json (sweepN/
       sweepSyms/sweepCrash) — browser hanya mengikuti. */
    var sw = DATA.altdir_live || {};
    var revLongOn = !!(sw.revLong || V.revLong);
    if (sw.sweepCrash) {
      V.status = "crash"; V.bias = "short"; V.sweepCrash = true;
      V.sweepMin = sw.sweepMin || 6; V.sweepTotal = sw.sweepTotal || 11;
      V.why = "SWEEP KEBAWAH BERSAMAAN (" + (sw.sweepN || 0) + "/" + V.sweepTotal
        + " altcoin: " + ((sw.sweepSyms || []).join(", ") || "?") + ") → CRASH"
        + (usdtNaik ? " + USDT.D naik" : "");
    } else if (revLongOn && !sw.sweepCrash) {
      V.status = sw.status || "long"; V.bias = "long"; V.revLong = true;
      V.revLongInfo = sw.revLongInfo || V.revLongInfo || null;
      V.why = sw.why || "MTF REVERSAL LONG AKTIF (Rust) — fast MTF + breadth alt + USDT.D turun";
    } else if (semuaMerah && mom < -3 && usdtNaik) {
      V.status = "crash"; V.bias = "short";
      V.why = "semua engine merah + BTC " + sgn(mom, 1) + "% (24 jam) + USDT.D naik — "
        + "uang lari ke stable → CRASH";
    } else if (semuaMerah && mom < -3) {
      V.status = "crash"; V.bias = "short";
      V.why = "semua engine merah + BTC " + sgn(mom, 1)
        + "% (24 jam) jatuh — risk-off → CRASH (skor " + sR + ")";
    } else if (semuaMerah) {
      V.status = "short"; V.bias = "short";
      V.why = "semua engine merah (bearish) — komposisi short" + (usdtNaik ? " + USDT.D naik" : "") + " (skor " + sR + ")";
    } else if (semuaHijau && usdtTurun) {
      V.status = "altseason"; V.bias = "long";
      V.why = "semua engine hijau + USDT.D turun (uang masuk alt) — "
        + "BTC " + (mom > -1 ? "tak jatuh" : sgn(mom, 1) + "% (24 jam)") + " (skor " + sR + ")";
    } else if (banyakShort2h) {
      V.status = "short"; V.bias = "short";
      V.why = "Harvest 2h terbuka banyak SHORT (" + K2.S + "S vs " + K2.L + "L)"
        + (usdtNaik ? " + USDT.D naik" : "") + " → komposisi short";
    } else if (banyakLong2h) {
      V.status = "long"; V.bias = "long";
      V.why = "Harvest 2h terbuka banyak LONG (" + K2.L + "L vs " + K2.S + "S)"
        + (usdtTurun ? " + USDT.D turun" : "") + " → komposisi long";
    } else if (swingObLong) {
      V.status = "long"; V.bias = "long";
      V.why = "Swing 4h + OB dua-duanya long-majority → komposisi long"
        + (usdtTurun ? " + USDT.D turun" : "") + " (skor " + sR + ")";
    } else if (btcLedLong) {
      V.status = "long"; V.bias = "long";
      V.why = "BTC-led LONG — BTC " + sgn(mom, 2) + "% (24 jam), BTC.D "
        + sgn(dBF, 2) + "pp, USDT.D " + sgn(dUraw, 2) + "pp; " + altWhy;
    } else if (dirUsdt > 0 && mom < -3) {
      V.status = "crash"; V.bias = "short";
      V.why = "USDT.D reclaim bullish + BTC " + sgn(mom, 1) + "% (24 jam) — risk-off";
    } else if (dirUsdt > 0) {
      V.status = "short"; V.bias = "short";
      V.why = "USDT.D reclaim 2H bullish (dominan — sisi 92% backtest)";
    } else if (dirUsdt < 0 && domAda && dBF < 0 && mom > -1 && sR >= G35.thLong) {
      V.status = "long"; V.bias = "long";
      V.why = "USDT.D reclaim bearish + BTC.D turun + BTC tak jatuh — "
        + "konfirmasi komposit lolos (skor " + sR + ") → long/altseason";
    } else if (sR <= -G35.thExtreme && domAda && mom < -3) {
      V.status = "crash"; V.bias = "short";
      V.why = "skor " + sR + " + BTC " + sgn(mom, 1) + "% (24 jam) — risk-off dalam";
    } else if (sR >= G35.thExtreme && domAda && dBF <= -0.10 && mom > -1
               && (sw.altUp1hPct == null || +sw.altUp1hPct >= 60)) {
      V.status = "altseason"; V.bias = "long";
      V.why = "skor " + sR + " + BTC.D " + sgn(dBF, 2) + "pp (rotasi ke alt) + BTC tak jatuh";
    } else if (sR >= G35.thLong) {
      V.status = "long"; V.bias = "long";
      V.why = domAda ? "skor " + sR + " — mayoritas + BTC sepakat (USDT.D datar)"
                     : "skor " + sR + " (tanpa data dominan)";
    } else if (sR <= G35.thShort) {
      V.status = "short"; V.bias = "short";
      V.why = domAda ? "skor " + sR + " — mayoritas + BTC sepakat (USDT.D datar)"
                     : "skor " + sR + " (tanpa data dominan)";
    } else {
      V.status = "netral"; V.bias = "netral";
      V.why = "skor " + sR + " di zona tengah — USDT.D datar, tanpa konfirmasi kuat";
    }
    /* R25 — Sinkronkan gauge & Nuansa situs dengan bot (altdir_live) saat data
       engine segar (<3 jam & tidak degraded). Hindari browser-only btcLedLong
       menampilkan LONG saat bot SHORT. */
    var pubBias = sw.bias;
    var uPub = umurSinyalS(sw.ts);
    var engineSegar = !!(pubBias && !sw.degraded && uPub != null && uPub < 3 * 3600);
    if (engineSegar && !V.sweepCrash && !V.revLong) {
      V.bias = pubBias;
      V.status = sw.status || (pubBias === "long" ? "long" : pubBias === "short" ? "short" : "netral");
      if (sw.score_raw != null) V.scoreRaw = Math.round(Number(sw.score_raw) * 10) / 10;
      if (sw.score != null) V.score = sw.score;
      if (sw.dHv2 != null) V.dHv = sw.dHv2;
      if (sw.dBreadth != null) V.dBreadth = sw.dBreadth;
      if (sw.altUp1hPct != null) V.altUp1hPct = sw.altUp1hPct;
      if (sw.altCond) { V.altCond = sw.altCond; V.altWhy = sw.altWhy || V.altWhy; }
      if (sw.why) V.why = sw.why;
    } else if (dirUsdt === 0 && pubBias && pubBias !== V.bias && pubBias !== "netral"
        && V.bias !== "netral" && !V.sweepCrash && !V.revLong) {
      V.bias = pubBias;
      V.status = (pubBias === "long" ? "long" : pubBias === "short" ? "short" : "netral");
      V.why = "rezim ditahan " + pubBias.toUpperCase() + " — " + V.why;
    }
    return V;
  }

  function strip() {
    var host = $("#strip"); host.innerHTML = "";
    ord().forEach(function (tf) {
      var L = DATA.live[tf], E = (DATA.engine || {})[tf], P = L.pantau_akurasi;
      var c = el("div", "ch");
      var h = el("div", "ch-h");
      h.appendChild(el("span", "ch-n", L.nama));
      h.appendChild(el("span", "ch-tf", tf.toUpperCase()));
      /* 6 Okt — tag per jalur: "sinyal shadow" = sinyal tak dikirim tapi
         watchlistnya dikirim; "shadow" penuh = kedua jalur tak dikirim.
         (6 Okt malam: DART dimatikan — kanal uji kini kosong, semua tag
         "live"; logika dipertahankan untuk kanal uji berikutnya.) */
      var _tag = L.uji ? (L.pantau_shadow ? "shadow" : "sinyal shadow")
                       : (L.pantau_shadow ? "watchlist shadow" : "live");
      h.appendChild(el("span", "tag " + (_tag === "live" ? "live" : "test"), _tag));
      c.appendChild(h);

      function blok(judul, baris) {
        var w = el("div", "ch-sep");
        w.appendChild(el("div", "ch-sep-l", judul));
        var r = el("div", "rows");
        baris.forEach(function (b) {
          var x = el("div", "row");
          x.appendChild(el("span", "l", b[0]));
          x.appendChild(el("span", "d"));
          x.appendChild(el("span", "v " + (b[2] || ""), b[1]));
          r.appendChild(x);
        });
        w.appendChild(r); return w;
      }

      var wr = L.tutup ? (L.menang / L.tutup * 100) : null;
      var blokSig = [
        ["sent", String(L.kirim), ""],
        ["closed", String(L.tutup), ""],
        ["win rate", wr === null ? "—" : wr.toFixed(0) + "%", wr === null ? "mut" : ""],
        ["net R", L.tutup ? sgn(L.totR, 2) : "—", L.tutup ? (L.totR > 0 ? "pos" : "neg") : "mut"]
      ];
      /* 17 Sep — sinyal yang kamu ambil sendiri (ditandai via ambil_stats.py).
         Winrate mentah mengukur engine TANPA penyaringanmu; baris ini menampilkan
         hasil sinyal yang benar-benar dieksekusi — versi yang kamu rasakan. */
      if (L.diambil && L.diambil.tutup) {
        var D = L.diambil;
        blokSig.push(["taken by you", D.tutup + " · "
          + (D.wr === null ? "—" : D.wr.toFixed(0) + "%")
          + (D.pf == null ? "" : " · PF " + D.pf) + " · " + sgn(D.totR, 1) + "R",
          D.totR > 0 ? "pos" : "neg"]);
      }
      c.appendChild(blok("signals · engine R", blokSig));

      c.appendChild(blok("watchlist · 1R:1R", P ? [
        ["scored", String(P.n), ""],
        ["win rate", P.wr === null ? "—" : P.wr.toFixed(1) + "%",
          P.wr === null ? "mut" : (P.wr >= 50 ? "pos" : "neg")],
        ["EV / entry", sgn(P.evR, 3) + "R", P.evR > 0 ? "pos" : "neg"],
        ["net R", sgn(P.totR, 1), P.totR > 0 ? "pos" : "neg"]
      ] : [["scored", "0", "mut"], ["win rate", "—", "mut"],
           ["EV / entry", "—", "mut"], ["net R", "—", "mut"]]));

      /* 18 Sep — blok "picked by you": hasil LIVE dari centang manual kolom
         `picked` di CSV engine (lihat dashboard_data.py). WR dihitung dari
         resolver/pnl_r yang SUDAH TERJADI — bukan backtest. Populasinya kecil
         dan jujur: n ditampilkan, sinyal open/pending tidak ikut WR. */
      var PIK = L.pilih;
      if (PIK) {
        function blokPik(judul, S, flip) {
          if (!S || !S.n) return null;            // belum ada centang → blok hilang
          var baris = [
            ["picked", String(S.n) + (S.tutup < S.n ? " · " + S.tutup + " closed" : "")
              + (flip ? " · ⇄" + flip : ""), ""],
            ["win rate (live)", S.wr === null ? "—" : S.wr.toFixed(1) + "%",
              S.wr === null ? "mut" : (S.wr >= 50 ? "pos" : "neg")],
            ["net R", S.totR === null ? "—" : sgn(S.totR, 2),
              S.totR === null ? "mut" : (S.totR > 0 ? "pos" : S.totR < 0 ? "neg" : "mut")],
            ["profit factor", S.pf == null ? "—" : String(S.pf), "mut"]];
          /* 18 Sep v2 — streak & drawdown: bukan pemanis, ini ukuran risiko.
             maxDD = jurang terdalam dari puncak kumulatif R; streak = run
             menang/rugi yang sedang berjalan (angka minus = rugi beruntun). */
          if (S.maxdd !== null && S.maxdd !== undefined)
            baris.push(["max drawdown", sgn(S.maxdd, 2) + "R", S.maxdd < 0 ? "neg" : "mut"]);
          if (S.streak)
            baris.push(["streak", Math.abs(S.streak) + (Math.abs(S.streak) > 1 ? "x" : "x")
              + (S.streak > 0 ? " win" : " loss"), S.streak > 0 ? "pos" : "neg"]);
          return blok(judul, baris);
        }
        var bPikSig = blokPik("picked sinyal · live R", PIK.sig, PIK.sig_flip);
        if (bPikSig) c.appendChild(bPikSig);
        var bPikPt = blokPik("picked watchlist · 1R:1R", PIK.pt, PIK.pt_flip);
        if (bPikPt) c.appendChild(bPikPt);
      }

      /* 20 Okt — kartu "backtest reference" untuk SEMUA engine. Sumber:
         HARVEST/SWING dari DATA.engine[tf], BRICK dari DATA.bt_brick,
         BASTION 4H dari DATA.bt_brick4h (schema sendiri, tak punya per_bln
         → dihitung n / n_bulan; tooltip jendela + populasi). */
      /* 16 Nov — TILE 30M punya TF sendiri: JANGAN pakai backtest BRICK 1h
         (angka 1h di tab 30m = menyesatkan). Kartu muncul hanya kalau
         backtest 30m benar-benar ada (DATA.bt_brick30m). */
      var BT = (tf === "ob" && DATA.bt_brick) || (tf === "tile" && DATA.bt_brick30m) || (tf === "ob4h" && DATA.bt_brick4h) || E;
      if (BT && BT.n) {
        var _pr = BT.per_bln;
        if (_pr == null && BT.n_bulan) _pr = Math.round(BT.n / BT.n_bulan * 10) / 10;
        var _tip = BT.jendela ? (BT.jendela + (BT.populasi ? " · " + BT.populasi : "")) : null;
        var _rows = [
          ["entries", Number(BT.n).toLocaleString("en"), ""],
          ["win rate", BT.wr == null ? "—" : BT.wr.toFixed(1) + "%", ""],
          ["EV / trade", BT.ev == null ? "—" : sgn(BT.ev, 3) + "R", BT.ev > 0 ? "pos" : "neg"]];
        if (_pr != null) _rows.push(["per month", String(_pr), ""]);
        var bb = blok("backtest reference", _rows);
        if (_tip) bb.title = _tip;
        c.appendChild(bb);
      }
      host.appendChild(c);
    });
  }

  /* ── tables ── */
  /* 8 Okt (permintaan user): label tab pakai NAMA ENGINE — BRICK/HARVEST/SWING
     bukan kode TF "OB"/"2H"/"4H", biar konsisten dgn grup WA & strip riset. */
  var TAB_NAME = { "csrs": "MACRO CS-RS", "rcl4h": "RECLAIM 4H", "apex4h": "APEX 4H", "30m": "REA", "2h": "HARVEST",
                   "ob": "BRICK", "ob4h": "BASTION 4H", "ob1d": "OB 1D", "ob2h": "SCALP 2H", "1h": "SNIPER", "15m": "DART",
                   "tile": "TILE 30M", "4h": "SWING 4H",
                   "wlign": "WATCHER IGN", "smc4h": "SMC 4H", "combo": "KOMBO SHADOW", "amd": "AMD", "oiflush": "OI FLUSH", "recovery": "LONG RECOVERY", "pump_a1": "JALUR 2 PUMP", "smc_sweep": "SMC SWEEP+OB", "wyckoff_reclaim": "WYCKOFF 4H" };
  /* 25 Nov (permintaan user) — kandidat dari baris WATCHLIST memakai kode
     kanal berawalan "wl" (wl2h = watchlist HARVEST 2h, wlob4h = watchlist
     BASTION 4H). Sebelum ini kode itu muncul mentah di tabel antrean dan
     statistik, jadi terbaca seolah engine baru — padahal itu engine yang sama
     lewat kanal watchlist. Satu penerjemah untuk semua tempat. */
  function namaEngine(k) {
    var s = String(k || "");
    if (TAB_NAME[s]) return TAB_NAME[s];
    if (s.indexOf("wl") === 0 && TAB_NAME[s.slice(2)]) {
      return TAB_NAME[s.slice(2)] + " · WATCHLIST";
    }
    return s.toUpperCase();
  }
  function tabs(host, active, pick, withAll) {
    host.innerHTML = "";
    if (withAll) {
      var all = el("button", "tab", "SEMUA");
      all.setAttribute("role", "tab");
      all.setAttribute("aria-selected", active === "all" ? "true" : "false");
      all.title = "Semua sinyal entry hari ini dari seluruh engine";
      all.addEventListener("click", function () { pick("all"); });
      host.appendChild(all);
    }
    ord().forEach(function (tf) {
      var b = el("button", "tab", TAB_NAME[tf] || tf.toUpperCase());
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", tf === active ? "true" : "false");
      b.addEventListener("click", function () { pick(tf); });
      host.appendChild(b);
    });
  }
  /* 23 Nov (permintaan user) — penanda visual kolom tersembunyi: tabel yang
     masih punya kolom di luar layar diberi gradien di tepi kanan (dan kiri
     setelah digeser). Dipasang sekali per kontainer; pembungkus .tw-grad
     memakai pseudo-element supaya gradien tidak ikut tergulir bersama isi. */
  function pasangGradien(h) {
    if (!h || h.__grad) return;
    h.__grad = 1;
    var wrap = document.createElement("div");
    wrap.className = "tw-grad";
    if (h.parentNode) { h.parentNode.insertBefore(wrap, h); wrap.appendChild(h); }
    var upd = function () {
      var kiri = h.scrollLeft > 2;
      var kanan = h.scrollLeft + h.clientWidth < h.scrollWidth - 2;
      wrap.classList.toggle("ada-kiri", kiri);
      wrap.classList.toggle("ada-kanan", kanan);
    };
    h.addEventListener("scroll", upd, { passive: true });
    if (window.ResizeObserver) { try { new ResizeObserver(upd).observe(h); } catch (e) {} }
    setTimeout(upd, 80);
    setTimeout(upd, 700);
    upd();
  }
  function table(host, cols, rows, msg, onRow) {
    host.innerHTML = "";
    /* 23 Nov (permintaan user) — SEMUA tabel harus bisa di-scroll. Dulu
       sebagian tabel dirender langsung ke kontainer kartu tanpa pembungkus
       .tw, jadi tabel lebar (banyak kolom, nowrap) terpotong dan tak bisa
       digeser. Sekarang pembungkusnya dipasang di sini, satu tempat. */
    if (host.classList && !host.classList.contains("tw")) host.classList.add("tw");
    pasangGradien(host);
    if (!rows.length) { host.appendChild(el("div", "empty", msg)); return; }
    var t = el("table"), th = el("thead"), tr = el("tr");
    cols.forEach(function (c) { var h = el("th", null, c.h); if (c.n) h.style.textAlign = "right"; tr.appendChild(h); });
    th.appendChild(tr); t.appendChild(th);
    var tb = el("tbody");
    rows.forEach(function (r) {
      var x = el("tr");
      /* baris watchlist/sinyal yang diambil admin → latar emas tipis */
      if (r && r.apick && r.apick.taken) x.classList.add("pickrow");
      cols.forEach(function (c) { x.appendChild(c.c(r)); });
      tb.appendChild(x);
      if (onRow) onRow(x, r);
    });
    t.appendChild(tb); host.appendChild(t);
  }
  function side(d) {
    var td = el("td");
    td.appendChild(el("span", "side " + (d === "long" ? "long" : "short"), d === "long" ? "long" : "short"));
    return td;
  }
  function txt(v, c) { var td = el("td", c); td.textContent = (v == null || v === "") ? "—" : v; return td; }
  /* 12 Nov — label status di dalam sel tabel (OPEN / TP / SL / CLOSE). */
  function pill(label, cls) {
    var td = el("td");
    td.appendChild(el("span", "bc-chip " + (cls || "mut"), label));
    return td;
  }
  /* sel pair dengan highlight kata pencarian (watchlist & signals).
     23 Okt — konsTfs = daftar engine yang men-sinyal koin yang sama hari
     ini; ≥2 → badge 🔥N "konsensus" (setup terkuat: lebih dari satu engine
     melihat setup yang sama). */
  function pairCell(sym, q, konsTfs) {
    var td = el("td", "sym");
    var s = sym || "—";
    if (q && q.length >= 2) {
      var U = s.toUpperCase(), i = U.indexOf(q);
      if (i !== -1) {
        if (i > 0) td.appendChild(el("span", null, s.slice(0, i)));
        td.appendChild(el("mark", "hlmark", s.slice(i, i + q.length)));
        if (i + q.length < s.length) td.appendChild(el("span", null, s.slice(i + q.length)));
      } else td.textContent = s;
    } else td.textContent = s;
    if (konsTfs && konsTfs.length > 1) {
      var b = el("span", "konsen", "🔥" + konsTfs.length);
      b.title = "konsensus " + konsTfs.length + " engine: "
        + konsTfs.map(function (t) { return TAB_NAME[t] || String(t).toUpperCase(); }).join(" + ");
      td.appendChild(document.createTextNode(" "));
      td.appendChild(b);
    }
    return td;
  }
  function rcell(v, h) {
    var td = el("td", "n"), f = num(v);
    if (f === null) { td.textContent = h ? "open" : "—"; td.className = "n st open"; return td; }
    td.textContent = sgn(f, 2);
    td.style.color = f > 0 ? "var(--up)" : f < 0 ? "var(--dn)" : "var(--fg-3)";
    return td;
  }

  /* ══ 14 Okt (prioritas #4) — JARAK LIVE & HARGA TERAKHIR ════════════
     Kolom "last" & "jarak" di tabel Signals: seberapa jauh harga Binance
     SAAT INI dari entry sinyal/watchlist. Admin tak perlu hitung manual.
     Sumber: api.binance.com/ticker/price (sudah di CSP) — dikumpul sekali
     per render (batch) utk semua simbol tabel, cache 20 dtk per render,
     auto-refresh list harga tiap 60 dtk selama tab terbuka. */
  var LPRICE = {};          // sym → {p: harga, t: ms}, cache
  var LPRICE_PENDING = false;
  var LPRICE_WAIT = [];     // callback yang menunggu SATU batch harga
  function lpriceGet(sym, cb) {
    var c = LPRICE[sym];
    if (c && Date.now() - c.t < 20000) { cb(c.p); return; }
    if (LPRICE_PENDING) {   // jangan buka request kedua utk simbol berikutnya
      LPRICE_WAIT.push(function () { var c2 = LPRICE[sym]; cb(c2 ? c2.p : null); });
      return;
    }
    lpriceBatch(function () { var c2 = LPRICE[sym]; cb(c2 ? c2.p : null); });
  }
  function lpriceBatch(done) {
    if (_MODE_CUR === "creator") { if (done) done(); return; }
    if (LPRICE_PENDING) {   // satu request ticker/price utk SEMUA simbol
      if (done) LPRICE_WAIT.push(done);
      return;
    }
    LPRICE_PENDING = true;
    fetch("https://api.binance.com/api/v3/ticker/price", { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (j) {
        var now = Date.now();
        (j || []).forEach(function (x) {
          if (x && x.symbol) LPRICE[x.symbol] = { p: +x.price || 0, t: now };
        });
      })
      .catch(function () { /* diam: kolom hanya kosong */ })
      .then(function () {
        LPRICE_PENDING = false;
        var tunggu = LPRICE_WAIT; LPRICE_WAIT = [];
        tunggu.forEach(function (f) { try { f(); } catch (e) {} });
        done && done();
      });
  }
  function lastCell(sym, tf) {
    var td = el("td", "n jrk-last");
    td.textContent = "…";
    var S = decodeURIComponent(tvUrl(sym, tf).split("symbol=")[1] || "");
    var s = S.replace("BINANCE:", "").replace(".P", "");
    lpriceGet(s, function (p) {
      if (p) { td.textContent = fp(p); td.dataset.px = p; }
      else { td.textContent = "—"; }
    });
    return td;
  }
  /* 23 Okt — kolom "jarak" jadi PROGRESS BAR: untuk sinyal, posisi harga
     antara stop → target (tick = entry); untuk watchlist, kedekatan ke
     level reclaim (skala 3%). Angka % tetap ada di samping bar. */
  function jarakCell(r) {
    var td = el("td", "n jrk-c");
    td.textContent = "…";
    var e = r._jenis === "watch" ? r.lv : r.e;
    var eF = num(e);
    if (eF === null) { td.textContent = "—"; return td; }
    lpriceGet(r.sym, function (p) {
      if (!p) { td.textContent = "—"; return; }
      var dJ = (p - eF) / eF * 100;
      td.innerHTML = "";
      var bar = el("span", "jbar" + (r._jenis === "watch" ? " jbar-w" : ""));
      var fill = el("i", "jbar-f");
      var sF = r._jenis === "watch" ? null : num(r.s);
      var tF = r._jenis === "watch" ? null : num(r.t);
      var prog = null;
      if (sF !== null && tF !== null && sF !== tF) {
        prog = r.dir === "short" ? (sF - p) / (sF - tF) : (p - sF) / (tF - sF);
        var ep = r.dir === "short" ? (sF - eF) / (sF - tF) : (eF - sF) / (tF - sF);
        if (isFinite(ep) && ep >= 0 && ep <= 1) {
          var tick = el("i", "jbar-e");
          tick.style.left = (ep * 100).toFixed(1) + "%";
          bar.appendChild(tick);
        }
      }
      if (r._jenis === "watch") {
        fill.style.width = Math.min(100, Math.abs(dJ) / 3 * 100).toFixed(1) + "%";
        bar.title = "jarak " + sgn(dJ, 2) + "% ke level reclaim " + fp(eF) + " (harga " + fp(p) + ")";
      } else if (prog !== null && isFinite(prog)) {
        fill.style.width = (Math.max(0, Math.min(1, prog)) * 100).toFixed(1) + "%";
        if (prog > 1) bar.classList.add("jbar-hit");        // target terlampaui
        else if (prog < 0) bar.classList.add("jbar-stop");  // di bawah stop
        bar.title = "stop " + fp(sF) + " → target " + fp(tF)
          + " · entry " + fp(eF) + " · harga " + fp(p);
      } else {
        fill.style.width = Math.min(100, Math.abs(dJ) / 3 * 100).toFixed(1) + "%";
        bar.title = "harga " + fp(p) + " vs entry " + fp(eF);
      }
      bar.appendChild(fill);
      td.appendChild(bar);
      var tx = el("span", "jbar-t", sgn(dJ, 2) + "%");
      tx.style.color = Math.abs(dJ) < 0.3 ? "var(--up)" : Math.abs(dJ) > 3 ? "var(--dn)" : "var(--fg-2)";
      td.appendChild(tx);
    });
    return td;
  }

  /* 23 Okt — SPARKLINE 24 JAM per baris: kurva harga 1j × 24 bar Binance
     (spot klines → futures klines fallback), cache 10 menit per simbol,
     pool maks 4 fetch paralel biar tabel besar tak membanjiri API. */
  var SPARK = {};                    // sym → { c:[close…], t: ms, up: bool }
  var SPARK_POOL = [], SPARK_RUN = 0;
  function sparkQueue(sym, cb) {
    var c = SPARK[sym];
    if (c && Date.now() - c.t < 600000) { cb(c); return; }
    SPARK_POOL.push([sym, cb]);
    sparkPump();
  }
  function sparkPump() {
    if (_MODE_CUR === "creator") { SPARK_POOL.length = 0; return; }
    while (SPARK_RUN < 4 && SPARK_POOL.length) {
      var job = SPARK_POOL.shift(), sym = job[0], cb = job[1];
      if (SPARK[sym] && Date.now() - SPARK[sym].t < 600000) { cb(SPARK[sym]); continue; }
      SPARK_RUN++;
      (function (sym, cb) {
        // Futures dulu: seluruh universe QKUK adalah USDT-M, jadi spot
        // menghasilkan 400 utk simbol seperti 1000SHIBUSDT/KGENUSDT dan
        // membanjiri console. Spot hanya fallback bila futures tidak ada.
        fetch("https://fapi.binance.com/fapi/v1/klines?symbol=" + encodeURIComponent(sym)
            + "&interval=1h&limit=24", { cache: "no-store" })
          .then(function (r) { return r.ok ? r.json() : Promise.reject(0); })
          .catch(function () {
            if (_MODE_CUR === "creator") return [];
            return fetch("https://api.binance.com/api/v3/klines?symbol=" + encodeURIComponent(sym)
              + "&interval=1h&limit=24", { cache: "no-store" })
              .then(function (r2) { return r2.ok ? r2.json() : []; });
          })
          .then(function (k) {
            var c = null;
            if (Array.isArray(k) && k.length > 2) {
              var cl = k.map(function (x) { return +x[4]; }).filter(isFinite);
              if (cl.length > 2) c = { c: cl, t: Date.now(), up: cl[cl.length - 1] >= cl[0] };
            }
            if (c) SPARK[sym] = c;
            cb(c);
          })
          .catch(function () { cb(null); })
          .then(function () { SPARK_RUN--; sparkPump(); });
      })(sym, cb);
    }
  }
  function sparkCell(sym) {
    var td = el("td", "n spark-c");
    var box = el("span", "spark", "…");
    td.appendChild(box);
    if (!sym) { box.textContent = "—"; return td; }
    sparkQueue(sym, function (c) {
      box.innerHTML = "";
      if (!c) { box.textContent = "—"; return; }
      var W = 72, H = 22, lo = Math.min.apply(null, c.c), hi = Math.max.apply(null, c.c);
      var rg = (hi - lo) || 1;
      var pts = c.c.map(function (v, i) {
        return [2 + i / (c.c.length - 1) * (W - 6), H - 3 - (v - lo) / rg * (H - 6)];
      });
      var col = c.up ? "var(--up)" : "var(--dn)";
      var svg = mk("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H });
      svg.appendChild(mk("path", {
        d: "M" + pts.map(function (q) { return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join("L"),
        fill: "none", stroke: col, "stroke-width": 1.4,
        "stroke-linecap": "round", "stroke-linejoin": "round" }));
      svg.appendChild(mk("circle", { cx: pts[pts.length - 1][0].toFixed(1),
        cy: pts[pts.length - 1][1].toFixed(1), r: 1.8, fill: col }));
      box.appendChild(svg);
      box.title = "harga 24 jam terakhir — " + sgn((c.c[c.c.length - 1] / c.c[0] - 1) * 100, 2) + "%";
    });
    return td;
  }

  /* 8 Okt — section Watchlist & Winrate-accuracy DIHAPUS (permintaan user:
     satukan watchlist + sinyal dalam SATU section Signals, tanpa pindah-pindah).
     8 Okt (lanjutan, permintaan user): watchlist MASUK KE DAFTAR SIGNAL — satu
     tabel berisi sinyal entry DAN baris watchlist (kolom "jenis" membedakan).
     sMode = filter: "semua" (default, gabungan) / "sig" / "watch". */
  var sMode = "semua";
  var wTf = null, sTf = "all", sQ = "", sSort = "ts", sSide = "", bq = "", bSort = "mcap";
  /* 12 Nov (permintaan user) — filter periode tabel Signals + panel performa
     per engine. Lampu 🔥 menyala bila engine konsisten bagus. */
  var sPeriode = "7";
  /* 18 Nov (permintaan user) — filter "hanya open": tampilkan posisi hidup
     saja, supaya tidak perlu menyaring manual saat memantau. */
  var sOnlyOpen = "";
  /* 18 Nov (permintaan user) — periode tabel HASIL PER KOIN (7/30 hari/semua).
     Server mengirim tiga jendela waktu supaya tak perlu hitung ulang di sini. */
  var HK_PERIODE = "all";
  function hkData(B) {
    if (HK_PERIODE === "7") return B.hasil_koin_7d || [];
    if (HK_PERIODE === "30") return B.hasil_koin_30d || [];
    return B.hasil_koin || [];
  }

  /* 18 Nov (permintaan user) — pilihan filter tabel sinyal (sisi, periode,
     hanya open) disimpan di localStorage supaya tidak reset tiap reload. */
  var LS_FILTER = "qkuk_sig_filter_v1";
  function bacaFilter() {
    try {
      var j = JSON.parse(localStorage.getItem(LS_FILTER) || "{}") || {};
      if (typeof j.side === "string") sSide = j.side;
      if (typeof j.periode === "string" && j.periode) sPeriode = j.periode;
      if (typeof j.open === "string") sOnlyOpen = j.open;
    } catch (e) { /* storage diblokir / JSON rusak — pakai bawaan */ }
  }
  function simpanFilter() {
    try {
      localStorage.setItem(LS_FILTER, JSON.stringify(
        { side: sSide, periode: sPeriode, open: sOnlyOpen }));
    } catch (e) { /* mode privat — abaikan */ }
  }

  /* 16 Nov — TILE 30M menggantikan BASTION 4H (juga premium-only). */
  var KANAL_LANGKA = {
    ob4h: {
      w: "🏰 Watchlist BASTION 4H kosong — hanya tier premium yang ditampilkan.",
      s: "🏰 Belum ada sinyal BASTION 4H — kanal ini hanya mengirim tier premium."
    },
    tile: {
      w: "🧱 Watchlist TILE 30M kosong — hanya tier premium yang ditampilkan.",
      s: "🧱 Belum ada sinyal TILE 30M — kanal ini hanya mengirim tier premium."
    },
    /* 27 Okt — kanal ⭐ SCALP 2H: juga premium-only, pola sama dgn BASTION. */
    ob2h: {
      w: "⭐ Watchlist SCALP 2H kosong — hanya tier premium yang ditampilkan.",
      s: "⭐ Belum ada sinyal SCALP 2H — kanal ini hanya mengirim tier premium."
    },
    /* 22 Nov — engine OB 1 hari (bar 1 jam sudah = BRICK). */
    ob1d: {
      w: "🏛️ Watchlist OB 1D kosong — baru hidup 22 Nov, hanya tier premium.",
      s: "🏛️ Belum ada sinyal OB 1D — baru hidup 22 Nov, tunggu bar harian tutup."
    },
    /* 4 Des — engine baru ⚡ APEX 4H (Sweep+Reclaim+CHOP14+RS4h+Candle). */
    apex4h: {
      w: "⚡ Watchlist APEX 4H kosong — sinyal lahir di bar 4H tutup (Sweep+CHOP+RS).",
      s: "⚡ Belum ada sinyal APEX 4H — menunggu bar 4H tutup yang memenuhi syarat."
    },
    /* 7 Des — engine kuantitatif non-ICT MACRO CS-RS 1H & RECLAIM 4H (Top-100). */
    csrs: {
      w: "🚀 Watchlist MACRO CS-RS kosong — scanner Donchian-20 + RS24 + Macro Gate aktif di bar 1H tutup.",
      s: "🚀 Belum ada sinyal MACRO CS-RS — menunggu koin Top-100 lolos gerbang Macro/Impulse + breakout 1H."
    },
    rcl4h: {
      w: "🧲 Watchlist RECLAIM 4H kosong — scanner Sweep→Reclaim→Break aktif di bar 4H tutup.",
      s: "🧲 Belum ada sinyal RECLAIM 4H — menunggu struktur Sweep→Reclaim→Break selesai di 4H."
    },
    wlign: {
      w: "👁 Watchlist WATCHER IGN kosong — detektor EMA cross + CVD + lonjakan volume 30m (mode shadow/analisa).",
      s: "👁 WATCHER IGN hanya mengisi watchlist 30m (tidak langsung membuka trade otomatis)."
    },
    smc4h: {
      w: "🔍 Watchlist SMC 4H kosong — sinyal tier core 4H muncul di sini saat setup terbentuk.",
      s: "🔍 Belum ada sinyal SMC 4H tier sniper — menunggu sweep+reclaim+engulfing 4H dengan SL≥3%."
    },
    combo: {
      w: "🧪 Watchlist KOMBO SHADOW kosong — engine KOMBO hanya mencatat sinyal filter pemenang (mode shadow).",
      s: "🧪 Belum ada sinyal KOMBO SHADOW — menunggu konfluensi KOMBO-SMC atau KOMBO-RSI."
    },
    amd: {
      w: "🧬 Watchlist AMD kosong — engine AMD mencatat sinyal saat fase Accumulation→Manipulation→Distribution terpenuhi.",
      s: "🧬 Belum ada sinyal ENGINE AMD — menunggu fase Accumulation→Manipulation (4-12j)→Distribution selesai (mode collect)."
    },
    wyckoff_reclaim: {
      w: "🏛️ Watchlist WYCKOFF 4H berisi sinyal LONG (pantau/shadow) — eksekusi live fokus pada 4H SHORT.",
      s: "🏛️ Belum ada sinyal WYCKOFF 4H — menunggu fase Cause→TR Climax→Spring/UTAD→Reclaim 4H."
    }
  };
  function kosong(tf, jenis) {
    var k = KANAL_LANGKA[tf];
    if (k) return jenis === "sinyal" ? k.s : k.w;
    return jenis === "sinyal"
      ? "No signals recorded on this channel yet."
      : "Nothing on the watchlist for this channel.";
  }

  /* 8 Okt — SATU TABEL: sinyal entry + watchlist dalam daftar yang sama
     (permintaan user: "watchlist masuk ke daftar signal biar gampang
     maintenance"). Kolom "jenis" membedakan; sMode memfilter bila perlu. */
  function signals(tf) {
    sTf = tf; tabs($("#s-tabs"), tf, signals, true);
    var semua = tf === "all";
    var hariIni = wibDate(new Date().toISOString());
    var gabung = sMode === "semua" && !semua;
    /* Batas tanggal filter periode. "1" = hari ini; "7"/"30" = N hari terakhir
       (termasuk hari ini); "all" = tanpa batas. */
    var batas = "";
    if (sPeriode === "1") batas = hariIni;
    else if (sPeriode !== "all") {
      var d = new Date(); d.setDate(d.getDate() - (parseInt(sPeriode, 10) || 7) + 1);
      batas = wibDate(d.toISOString());
    }
    function lolosPeriode(r) {
      var t = (r.ts || "").slice(0, 10);
      if (!t) return false;
      /* 18 Nov (permintaan user) — SINYAL YANG MASIH OPEN selalu ditampilkan,
         walau tanggal sinyalnya di luar periode. Dulu posisi hidup yang
         lahir kemarin terbuang filter tanggal, sehingga tabel terlihat
         "cuma 2 sinyal" padahal engine masih memegang banyak posisi. */
      if (String(r.st || "") === "fired") return true;
      if (sPeriode === "1") return t === hariIni;
      return !batas || t >= batas;
    }
    var rows = [];
    if (semua) {
      ord().forEach(function (t) {
        (DATA.live[t].sinyal || []).forEach(function (r) {
          /* SEMUA tab: dulu hari ini saja; kini ikut filter periode (permintaan user). */
          if (!lolosPeriode(r)) return;
          rows.push(Object.assign({}, r, { _jenis: "sig", _tf: t, _wl: !!r.wl }));
        });
      });
    } else {
      if (sMode !== "watch")
        (DATA.live[tf].sinyal || []).forEach(function (r) {
          if (!lolosPeriode(r)) return;
          rows.push(Object.assign({}, r, { _jenis: "sig", _tf: tf, _wl: !!r.wl }));
        });
      if (sMode !== "sig")
        (DATA.live[tf].pantau || []).forEach(function (r) {
          if (!lolosPeriode(r)) return;
          rows.push(Object.assign({}, r, { _jenis: "watch", _tf: tf }));
        });
    }
    /* 12 Nov — panel performa per engine + penanda 🔥 untuk yang konsisten
       bagus. Ambang sengaja ketat: n≥8, WR≥55%, EV bersih > +0,05R. */
    function perf(t) {
      var L = (DATA.live || {})[t] || {}, n = num(L.tutup) || 0;
      var menang = num(L.menang) || 0, tot = num(L.totR) || 0;
      var wr = n ? menang / n * 100 : null, ev = n ? tot / n : null;
      var panas = n >= 8 && wr !== null && wr >= 45 && ev !== null && ev > 0.05;
      return { n: n, wr: wr, ev: ev, panas: panas, tot: tot };
    }
    var pHost = $("#s-perf");
    if (pHost) {
      pHost.innerHTML = "";
      var daftar = semua ? ord() : [tf];
      daftar.forEach(function (t) {
        var P = perf(t);
        var c = el("span", "bc-chip sp-chip" + (P.panas ? " panas" : ""));
        c.innerHTML = "<b>" + (TAB_NAME[t] || String(t).toUpperCase()) + "</b> "
          + (P.n ? (P.wr.toFixed(0) + "% · " + (P.ev >= 0 ? "+" : "") + P.ev.toFixed(2) + "R · n" + P.n)
                  : "belum ada trade tertutup");
        c.title = (P.panas ? "🔥 performa konsisten bagus — " : "") +
          (P.n ? ("WR " + P.wr.toFixed(1) + "% dari " + P.n + " trade · total "
                   + (P.tot >= 0 ? "+" : "") + P.tot.toFixed(2) + "R") : "belum ada data")
          + "\nambang 🔥: EV > +0,05R, WR ≥45%, n ≥8";
        if (P.panas) c.appendChild(el("span", "sp-fire", "🔥"));
        pHost.appendChild(c);
        /* 12 Nov — statistik WATCHLIST dipisah: performanya beda dengan sinyal.
           Dihitung dari baris ber-tanda wl yang sudah punya hasil (pnl). */
        var wl = ((DATA.live || {})[t] || {}).sinyal || [];
        var wr2 = 0, wl_n = 0, wl_r = 0;
        wl.forEach(function (x) {
          if (!x || !x.wl) return;
          var v = num(x.pnl); if (v === null) return;
          wl_n++; wl_r += v; if (v > 0) wr2++;
        });
        if (wl_n) {
          var cw = el("span", "bc-chip sp-chip wl");
          cw.innerHTML = "👁 <b>watchlist " + (TAB_NAME[t] || String(t).toUpperCase()) + "</b> "
            + (wr2 / wl_n * 100).toFixed(0) + "% · "
            + (wl_r >= 0 ? "+" : "") + (wl_r / wl_n).toFixed(2) + "R · n" + wl_n;
          cw.title = "performa khusus sinyal hasil WATCHLIST — dipisah dari sinyal engine";
          pHost.appendChild(cw);
        }
      });
    }
    /* 22 Nov (permintaan user) — KARTU PERBANDINGAN ENGINE: OB 1 jam (BRICK),
       OB 1 hari, BASTION 4H, dan TILE 30M dalam satu baris. Angka dari
       blok `live` yang sudah dinilai dashboard_data (bukan backtest), jadi
       kartu ikut terisi sendiri begitu sinyal OB 1D/BASTION terkumpul. */
    var cmpHost = $("#s-engcmp");
    if (cmpHost) {
      cmpHost.innerHTML = "";
      cmpHost.appendChild(el("span", "sp-lead", "perbandingan engine · n tertutup / live open"));
      [["csrs", "🚀 MACRO CS-RS"], ["rcl4h", "🧲 RECLAIM 4H"], ["apex4h", "⚡ APEX 4H"],
       ["ob", "🧱 BRICK 1H"], ["ob2h", "⭐ SCALP 2H"],
       ["ob4h", "🏰 BASTION 4H"], ["ob1d", "🏛️ OB 1D"], ["tile", "🧱 TILE 30M"],
       ["wlign", "👁 WATCHER IGN"], ["smc4h", "🔍 SMC 4H"], ["combo", "🧪 KOMBO SHADOW"], ["amd", "🧬 AMD"], ["oiflush", "💧 OI FLUSH"], ["recovery", "Long Recovery"], ["smc_sweep", "⚡ SMC SWEEP+OB"], ["wyckoff_reclaim", "🏛️ WYCKOFF 4H"]].forEach(function (pas) {
        var t = pas[0], P = perf(t), L = (DATA.live || {})[t] || {};
        var buka = 0;
        (L.sinyal || []).forEach(function (r) { if (String(r.st || "") === "fired") buka++; });
        var c = el("span", "bc-chip sp-chip" + (P.panas ? " panas" : ""));
        c.innerHTML = "<b>" + pas[1] + "</b> "
          + (P.n ? (P.wr.toFixed(0) + "% · " + (P.ev >= 0 ? "+" : "") + P.ev.toFixed(2) + "R · n" + P.n
                    + " / " + buka + " open")
                  : (buka ? (buka + " open · belum ada yang tertutup") : "menunggu sinyal"));
        c.title = pas[1] + " — " + (P.n
          ? ("WR " + P.wr.toFixed(1) + "% dari " + P.n + " trade tertutup · total "
              + (P.tot >= 0 ? "+" : "") + P.tot.toFixed(2) + "R · " + buka + " posisi masih open")
          : (buka ? buka + " posisi open, belum ada hasil tertutup" : "belum ada sinyal tertutup"))
          + "\nangka live dari penilaian dashboard, bukan backtest";
        c.style.borderColor = COLOR[t] || "";
        cmpHost.appendChild(c);
      });
    }
    /* 23 Okt — KONSENSUS ENGINE (tab SEMUA): hitung berapa engine yang
       men-sinyal koin yang sama hari ini (SEBELUM filter search/side,
       supaya badge tetap benar saat mencari). */
    var kons = null;
    if (semua) {
      kons = {};
      rows.forEach(function (r) {
        var a = kons[r.sym] || (kons[r.sym] = []);
        if (a.indexOf(r._tf) < 0) a.push(r._tf);
      });
    }
    if (sQ) rows = rows.filter(function (r) { return (r.sym || "").toUpperCase().indexOf(sQ) !== -1; });
    if (sSide) rows = rows.filter(function (r) { return r.dir === sSide; });
    if (sOnlyOpen) rows = rows.filter(function (r) {
      return r._jenis === "sig" && String(r.st || "") === "fired";
    });
    if (sSort === "pick") {
      rows.sort(function (a, b) {               // pilihan user dulu, lalu terbaru
        return ((b.pick ? 1 : 0) - (a.pick ? 1 : 0)) || (b.ts || "").localeCompare(a.ts || "");
      });
    } else if (sSort === "sym") {
      rows.sort(function (a, b) { return (a.sym || "").localeCompare(b.sym || ""); });
    } else if (sSort !== "ts") {
      rows.sort(function (a, b) {            /* open (pnl null) selalu di bawah */
        var av = num(a.pnl), bv = num(b.pnl);
        if (av === null) av = sSort === "pnl" ? -Infinity : Infinity;
        if (bv === null) bv = sSort === "pnl" ? -Infinity : Infinity;
        return sSort === "pnl" ? bv - av : av - bv;
      });
    } else {
      rows.sort(function (a, b) { return (b.ts || "").localeCompare(a.ts || ""); });
    }
    var kolom = [
      { h: "", c: function (r) { return tvCell(r.sym, r._tf); } },
      { h: "time WIB", c: function (r) { return txt(r.ts); } },
      { h: "pair", c: function (r) {
          var td = pairCell(r.sym, sQ, kons ? kons[r.sym] : null);
          if (r._wl) td.appendChild(el("span", "wlbadge", "👁 WL"));
          return td; } }];
    if (semua) kolom.push({ h: "engine", c: function (r) {
      var td = el("td", "st", TAB_NAME[r._tf] || String(r._tf || "").toUpperCase());
      td.style.color = COLOR[r._tf] || "var(--fg-2)";
      /* 12 Nov — logo api di nama engine bila performanya konsisten bagus;
         baris tabel tetap normal (tidak diwarnai hijau). */
      if (perf(r._tf).panas) td.appendChild(el("span", "sp-fire", "🔥"));
      return td; } });
    kolom.push(
      { h: "side", c: function (r) { return side(r.dir); } },
      /* 23 Nov — skor komposisi (arah + sesi + breadth + lebar SL + tier).
         Prior kasar dari ledger, bukan probabilitas: lihat sk_alasan. */
      { h: "komposisi", c: function (r) {
          var sk = num(r.sk);
          if (sk === null) return txt("—", "dim");
          var td = el("td", "st"), b = el("span", "sk-chip " + (r.sk_kelas || ""));
          b.textContent = Math.round(sk);
          b.title = (r.sk_kelas ? r.sk_kelas + " — " : "") + (r.sk_alasan || "")
            + "\nskor komposisi historis (bukan probabilitas menang)";
          td.appendChild(b);
          return td; } },
      /* 30 Nov — zona SMC Premium/Discount (Fib 0/0.5/1) + EQL (Equal Low) & EQH (Equal High) */
      { h: "P/D · EQ", c: function (r) {
          var pd = r.pd;
          if (!pd || !pd.z) return txt("—", "dim");
          var td = el("td", "st");
          var z = String(pd.z).toUpperCase();
          var lbl = z === "DISCOUNT" ? "DISC" : z === "PREMIUM" ? "PREM" : "0.5";
          var cls = pd.ev === "ideal" ? "pos" : (pd.ev === "mahal" || pd.ev === "murah") ? "neg" : "warn";
          var ch = el("span", "bc-chip " + cls, lbl + (pd.pos != null ? " " + Number(pd.pos).toFixed(2) : ""));
          var tip = z + " [" + (pd.tf || "1h") + "] · Fib pos " + (pd.pos != null ? pd.pos : "—")
            + " (" + (pd.ev || "netral") + ")"
            + "\nFib 0 (Low): " + fp(pd.f0)
            + "\nFib 0.5 (Mid): " + fp(pd.f05)
            + "\nFib 1 (High): " + fp(pd.f1)
            + "\nDiscount: " + fp(pd.f0) + " – " + fp(pd.f05)
            + "\nPremium: " + fp(pd.f05) + " – " + fp(pd.f1);
          if (pd.eqh) {
            tip += "\nEQH (Equal High · " + pd.eqh.st + ", " + pd.eqh.n + "×): " + fp(pd.eqh.lv) + " (" + pd.eqh.jr + "%)";
          }
          if (pd.eql) {
            tip += "\nEQL (Equal Low · " + pd.eql.st + ", " + pd.eql.n + "×): " + fp(pd.eql.lv) + " (" + pd.eql.jr + "%)";
          }
          if (pd.ote) {
            tip += "\nOTE (Fib 0.618–0.786): " + (pd.ote === "L" ? "Discount OTE Long" : "Premium OTE Short");
          }
          if (pd.vwap != null) {
            tip += "\nVWAP 24j: " + fp(pd.vwap) + " (z=" + (pd.vwz != null ? Number(pd.vwz).toFixed(2) : "—") + "σ)";
          }
          if (pd.pdh != null && pd.pdl != null) {
            tip += "\nPDH / PDL: " + fp(pd.pdh) + (pd.pdhs ? " ⚡SWEPT" : "") + " / " + fp(pd.pdl) + (pd.pdls ? " ⚡SWEPT" : "");
          }
          if (pd.dol) {
            tip += "\nDraw on Liquidity: " + pd.dol;
          }
          if (pd.sr) {
            tip += "\nSupport 1h: " + fp(pd.sr.sup) + " (" + (pd.sr.sup_p != null ? Number(pd.sr.sup_p).toFixed(1) + "%" : "—") + ")"
              + "\nResistance 1h: " + fp(pd.sr.res) + " (" + (pd.sr.res_p != null ? Number(pd.sr.res_p).toFixed(1) + "%" : "—") + ")"
              + "\nRuang S/R: " + (pd.sr.room_r != null ? Number(pd.sr.room_r).toFixed(1) + "R" : "—")
              + (pd.sr.ssl ? "\nSSL Sweep 1h: YA" : "")
              + (pd.sr.bsl ? "\nBSL Sweep 1h: YA" : "")
              + (pd.sr.ob_brk ? "\nOB Breaker 1h: YA" : "")
              + (pd.sr.mss ? "\n1H MSS: YA" : "");
          }
          if (pd.tp_z) {
            tip += "\nTarget TP di " + pd.tp_z + " (Fib " + pd.tp_pos + ")";
          }
          ch.title = tip;
          td.appendChild(ch);
          if (pd.eqh) {
            var qh = el("span", "bc-chip " + (pd.eqh.st === "swept" ? "neg" : "warn"),
              pd.eqh.st === "swept" ? "EQH⚡" : "EQH");
            qh.style.marginLeft = "3px";
            qh.title = "EQH (Equal High · " + pd.eqh.st + ") @ " + fp(pd.eqh.lv);
            td.appendChild(qh);
          }
          if (pd.eql) {
            var ql = el("span", "bc-chip " + (pd.eql.st === "swept" ? "pos" : "warn"),
              pd.eql.st === "swept" ? "EQL⚡" : "EQL");
            ql.style.marginLeft = "3px";
            ql.title = "EQL (Equal Low · " + pd.eql.st + ") @ " + fp(pd.eql.lv);
            td.appendChild(ql);
          }
          if (pd.sr) {
            var isShortSr = String(r.dir || "").toLowerCase() === "short";
            if (!isShortSr && pd.sr.rdy) {
              var brk = el("span", "bc-chip pos", "⚡BRK·MSS");
              brk.style.marginLeft = "3px";
              brk.title = "1H Bearish OB Breaker + MSS (" + pd.sr.sc + "/3 · LONG-only) · ruang " + (pd.sr.room_r != null ? pd.sr.room_r + "R" : "—");
              td.appendChild(brk);
            } else if (isShortSr && pd.sr.st === "TEMBUS_SUP") {
              var wSup = el("span", "bc-chip neg", "⚠SUP");
              wSup.style.marginLeft = "3px";
              wSup.title = "Peringatan chase SHORT: harga sudah tembus support 1h (audit R22: 27.3% WR / −0.244R)";
              td.appendChild(wSup);
            } else if (pd.sr.st === "DEKAT_SUP" || pd.sr.st === "DEKAT_RES") {
              var srClsZ = (!isShortSr && pd.sr.st === "DEKAT_SUP") || (isShortSr && pd.sr.st === "DEKAT_RES") ? "pos" : "warn";
              var srChip = el("span", "bc-chip " + srClsZ, pd.sr.st === "DEKAT_SUP" ? "SUP" : "RES");
              srChip.style.marginLeft = "3px";
              srChip.title = "S/R 1h: SUP " + fp(pd.sr.sup) + " · RES " + fp(pd.sr.res) + " · ruang " + (pd.sr.room_r != null ? pd.sr.room_r + "R" : "—");
              td.appendChild(srChip);
            }
          }
          return td; } });
    if (gabung) kolom.push({ h: "jenis", c: function (r) {
      var td = el("td", "st", r._jenis === "sig" ? "⚡ sinyal" : "👁 watchlist");
      if (r._jenis !== "sig") td.style.color = "var(--fg-2)";
      return td; } });
    kolom.push(
      { h: "entry", n: true, c: function (r) {
          return txt(fp(r._jenis === "watch" ? r.lv : r.e), "n"); } },
      { h: "stop", n: true, c: function (r) {
          return r._jenis === "watch" ? txt("—", "n") : txt(fp(r.s), "n"); } },
      { h: "target", n: true, c: function (r) {
          return r._jenis === "watch" ? txt("—", "n") : txt(fp(r.t), "n"); } },
      /* 23 Okt — sparkline 24 jam: konteks tren harga sebelum entry,
         kurva 1j × 24 bar Binance (cache 10 mnt, pool 4 fetch). */
      { h: "24j", n: true, c: function (r) { return sparkCell(r.sym); } },
      /* 14 Okt (prioritas #4) — JARAK LIVE: post(list harga terakhir ke
         harga entry). Hitung dari entry vs harga Binance lastPrice
         (cache 20 dtk per batch — CSP sudah mengizinkan api.binance.com).
         watchlist lv = level reclaim (bhk jarak) + sinyal e = entry.
         Tidak perlu memilih TP/SL manual — mata admin langsung melihat
         dekat/dah mana posisi entry. Baris open atau "jauh" (>|3%|)
         di-highlight via class jrk-far agar gampang dipindahkan. */
      { h: "last", n: true, c: function (r) { return lastCell(r.sym, r._tf); } },
      { h: "jarak", n: true, c: function (r) { return jarakCell(r); } },
      { h: "status", c: function (r) {
          var td = el("td", "st");
          if (r._jenis === "watch") {
            td.textContent = r.h ? (r.h === "menang" ? "win" : r.h === "kalah" ? "loss" : "timeout") : "watchlist";
            if (r.h === "menang") td.style.color = "var(--up)";
            else if (r.h === "kalah") td.style.color = "var(--dn)";
          } else {
            td.className = "st" + (r.st === "fired" ? " open" : "");
            td.textContent = r.st === "fired" ? "open" : r.st;
          }
          return td; } },
      { h: "harness", c: function (r) {
          if (r._jenis !== "sig") return txt("—");
          var hs = r.hs || {}, st = String(hs.status || "");
          var td = el("td", "st");
          if (st === "buka") { td.textContent = "✅ dibuka"; td.style.color = "var(--up)"; }
          else if (st === "tunggu") { td.textContent = "⏳ ditunggu"; td.style.color = "var(--gold)"; }
          else if (st === "tolak" || st === "gate" || st === "basi" || st === "tidak_diproses") {
            td.textContent = "⛔ ditolak"; td.style.color = "var(--dn)"; }
          else if (st === "analisa" || st === "antre") { td.textContent = "🧠 analisa…"; }
          else { td.textContent = "—"; td.className = "st dim"; }
          if (st) td.title = (hs.alasan || st) + (hs.skor != null ? "\nskor " + hs.skor : "")
            + (hs.t ? "\n" + hs.t : "");
          return td; } },
      { h: "result R", n: true, c: function (r) {
          return r._jenis === "watch" ? rcell(r.r, false) : rcell(r.pnl, r.st === "fired"); } },
      { h: "live", c: function (r) { return pickCell(r, r._tf, r._jenis); } });
    kolom.push({ h: "★", c: function (r) {                 // dipilih user di CSV (kolom picked)
          var td = el("td", "st" + (r.pick ? " pickb" : " dim"));
          td.textContent = r.pick ? (r.flip ? "★⇄" : "★") : "—";
          if (r.pick) td.title = "picked by you"
            + (r.flip ? " — ARAH DIPERBAIKI: kamu ambil "
              + (r.dir === "long" ? "short" : "long") + ", R dihitung dari arahmu" : "")
            + (r.note ? " — " + r.note : "");
          return td; } });
    kolom.push({ h: "bagikan", c: function (r) {
          var td = el("td", "st");
          var b = el("button", "sig-share-btn", "\ud83d\udce4");
          b.type = "button";
          b.title = "Bagikan kartu sinyal Qkuk Terminal";
          b.addEventListener("click", function (ev) {
            ev.stopPropagation();
            if (!window.QKUK_SHARE) return;
            var isW = r._jenis === "watch";
            var ent = num(isW ? r.lv : r.e);
            var sl = isW ? null : num(r.s);
            var tp = isW ? null : num(r.t);
            var pnlR = isW ? num(r.r) : num(r.pnl);
            var closed = isW ? Boolean(r.h) : (r.st === "closed");
            var exitPx = null;
            if (closed && pnlR != null) {
              if (pnlR > 0 && tp != null) exitPx = tp;
              else if (pnlR < 0 && sl != null) exitPx = sl;
            }
            var livePx = (LPRICE[r.sym] && LPRICE[r.sym].p) ? LPRICE[r.sym].p : null;
            var rawK = (DATA && DATA.live && DATA.live[r._tf] && DATA.live[r._tf].nama)
              ? DATA.live[r._tf].nama : String(r._tf || "");
            var kLbl = String(rawK).replace(/[^\x20-\x7E]/g, "").trim() || String(r._tf || "").toUpperCase();
            if (isW && kLbl.indexOf("WL") === -1) kLbl = "WL " + kLbl;
            var stLbl = closed
              ? (pnlR > 0 ? "WIN \u00b7 TARGET HIT" : pnlR < 0 ? "LOSS \u00b7 STOP HIT" : "CLOSED")
              : (isW ? "WATCHLIST" : "SINYAL AKTIF");
            window.QKUK_SHARE.open({
              sym: r.sym,
              dir: r.dir,
              entry: ent,
              last: livePx,
              exit: exitPx,
              sl: sl,
              tp: tp,
              leverage: (DATA && DATA.bot && num(DATA.bot.leverage)) || 10,
              pnlR: pnlR,
              kanal: kLbl,
              status: stLbl,
              waktu: (r.ts_kirim || r.ts || "") + " WIB",
              kind: closed ? "closed" : "signal"
            });
            if (!closed && livePx == null && r.sym) {
              fetch("https://fapi.binance.com/fapi/v1/ticker/price?symbol=" + encodeURIComponent(r.sym), { cache: "no-store" })
                .then(function (res) { return res.ok ? res.json() : null; })
                .then(function (j) {
                  var px = j && num(j.price);
                  if (px && window.QKUK_SHARE && window.QKUK_SHARE.refreshLast) {
                    LPRICE[r.sym] = { p: px, t: Date.now() };
                    window.QKUK_SHARE.refreshLast(r.sym, px);
                  }
                })
                .catch(function () {});
            }
          });
          td.appendChild(b);
          return td; } });
    /* 18 Nov (permintaan user) — COUNTER VISIBLE: kalau tabel terlihat
       "cuma 2 baris", angka ini langsung menunjukkan apakah datanya memang
       sedikit atau ada yang menyaring baris. */
    if (pHost) {
      var _open = rows.filter(function (r) { return r._jenis === "sig" && r.st === "fired"; }).length;
      var cf = el("span", "bc-chip sp-chip");
      cf.innerHTML = "tabel <b>" + rows.length + " baris</b> · open " + _open;
      cf.title = "jumlah baris yang lolos pencarian, filter sisi, dan periode"
        + " (sinyal open selalu ikut tampil)";
      pHost.appendChild(cf);
    }
    table($("#s-table"), kolom, rows, sQ
      ? "No signal matches \u201C" + sQ + "\u201D" + (semua ? " in any engine today." : " on this channel.")
      : semua
      ? "Belum ada sinyal entry hari ini di semua engine."
      : DATA.live[tf].uji
      ? "Shadow channel — no entry signal recorded yet."
      : kosong(tf, "sinyal"));
  }

  /* ═══ 24 Okt — BIG CAPS TOP-20 (permintaan user) ══════════════════════
     Tabel di bawah Signals: 20 koin market cap terbesar (stablecoin & token
     wrap dibuang) sebagai pembanding — "pergerakan big cap sama atau beda
     dengan sinyal alt?". Data dihitung DI ENGINE (dashboard_data.bangun →
     CoinGecko, cache 15 mnt) lalu ditanam data.json; browser nol panggilan
     API tambahan. Ringkasan + badge perbandingan arah vs sinyal hari ini. */
  function pctf(v) {
    var f = num(v);
    return f === null ? "—" : (f > 0 ? "+" : "") + f.toFixed(2) + "%";
  }
  function fdu(v) {                       /* dolar ringkas: $1.23T/$456.7B/$78.9M */
    var f = num(v); if (f === null) return "—";
    if (f >= 1e12) return "$" + (f / 1e12).toFixed(2) + "T";
    if (f >= 1e9) return "$" + (f / 1e9).toFixed(1) + "B";
    if (f >= 1e6) return "$" + (f / 1e6).toFixed(1) + "M";
    return "$" + Math.round(f).toLocaleString("en-US");
  }
  function bcpct(v, strong) {
    var f = num(v);
    var cls = "n bcp " + (f === null || f === 0 ? "mut" : f > 0 ? "pos" : "neg")
            + (strong ? " bcs" : "");
    var td = el("td", cls);
    td.textContent = f === null ? "—" : pctf(f);
    return td;
  }
  function bcspark(arr) {
    var td = el("td", "bc-sp");
    var a = (arr || []).filter(function (x) { return isFinite(+x); });
    if (a.length < 2) { td.textContent = "—"; return td; }
    var mn = Math.min.apply(null, a), mx = Math.max.apply(null, a), sp = (mx - mn) || 1;
    var w = 100, h = 28, pts = [];
    for (var i = 0; i < a.length; i++)
      pts.push(((i / (a.length - 1)) * w).toFixed(1) + ","
             + (h - 3 - ((a[i] - mn) / sp) * (h - 6)).toFixed(1));
    var NS = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 " + w + " " + h);
    svg.setAttribute("class", "bc-spark " + (a[a.length - 1] >= a[0] ? "s-up" : "s-dn"));
    svg.setAttribute("preserveAspectRatio", "none");
    var pl = document.createElementNS(NS, "polyline");
    pl.setAttribute("points", pts.join(" "));
    pl.setAttribute("fill", "none");
    svg.appendChild(pl);
    td.title = "3 hari terakhir (per jam)";
    td.appendChild(svg);
    return td;
  }
  /* 25 Okt — kolom baru: posisi range 24j · korelasi BTC 7d · funding. */
  function bcpos(r) {
    var p = num(r.pos24);
    var td = el("td", "n " + (p === null ? "mut" : p >= 70 ? "pos" : p <= 30 ? "neg" : "mut"));
    td.textContent = p === null ? "—" : p.toFixed(0) + "%";
    td.title = (r.r24approx ? "perkiraan dari spark per jam" : "high/low 24 jam Binance")
      + (r.lo24 != null && r.hi24 != null
        ? " · low $" + fp(r.lo24) + " → high $" + fp(r.hi24) + " · sekarang $" + fp(r.harga)
        : "");
    return td;
  }
  function bccorr(v) {
    var f = num(v);
    var td = el("td", "n " + (f === null ? "mut" : f >= 0.75 ? "bcw" : f <= 0.25 ? "pos" : "mut"));
    td.textContent = f === null ? "—" : f.toFixed(2);
    td.title = "korelasi return per jam, 7 hari vs BTC — ≥0.75 ikutan kuat · ≤0.25 mandiri";
    return td;
  }
  function bcfund(v) {
    var f = num(v);
    var td = el("td", "n " + (f === null ? "mut" : f > 0 ? "neg" : f < 0 ? "pos" : "mut"));
    td.textContent = f === null ? "—" : f.toFixed(3) + "%";
    td.title = "funding rate per 8 jam — positif = long bayar short (caution)";
    return td;
  }
  function bigcaps() {
    var host = $("#bc-table"); if (!host) return;
    var B = DATA.bigcaps, sum = $("#bc-sum");
    if (sum) sum.innerHTML = "";
    if (!B || !B.coins || !B.coins.length) {
      table(host, [], [], "Data big caps belum tersedia — CoinGecko gagal saat penerbitan, coba lagi nanti.");
      return;
    }
    var R = B.ringkas || {}, coins = B.coins.slice();
    if (bSort === "g1") coins.sort(function (a, b) {
      return (num(b.h1) == null ? -1e9 : b.h1) - (num(a.h1) == null ? -1e9 : a.h1); });
    else if (bSort === "1h") coins.sort(function (a, b) {          /* 1 Nov: terburuk 1h */
      return (num(a.h1) == null ? 1e9 : a.h1) - (num(b.h1) == null ? 1e9 : b.h1); });
    else if (bSort === "g24") coins.sort(function (a, b) {
      return (num(b.h24) == null ? -1e9 : b.h24) - (num(a.h24) == null ? -1e9 : a.h24); });
    else if (bSort === "24h") coins.sort(function (a, b) {         /* 1 Nov: terburuk 24h */
      return (num(a.h24) == null ? 1e9 : a.h24) - (num(b.h24) == null ? 1e9 : b.h24); });
    else if (bSort === "g7") coins.sort(function (a, b) {
      return (num(b.d7) == null ? -1e9 : b.d7) - (num(a.d7) == null ? -1e9 : a.d7); });
    else if (bSort === "7d") coins.sort(function (a, b) {          /* 1 Nov: terburuk 7d */
      return (num(a.d7) == null ? 1e9 : a.d7) - (num(b.d7) == null ? 1e9 : b.d7); });
    else if (bSort === "pos24") coins.sort(function (a, b) {
      return (num(b.pos24) == null ? -1 : b.pos24) - (num(a.pos24) == null ? -1 : a.pos24); });
    else if (bSort === "corr") coins.sort(function (a, b) {
      return (num(b.corr7) == null ? -2 : b.corr7) - (num(a.corr7) == null ? -2 : a.corr7); });
    else if (bSort === "vol") coins.sort(function (a, b) { return (num(b.vol) || 0) - (num(a.vol) || 0); });
    else if (bSort === "oi") coins.sort(function (a, b) { return (num(b.oi) || 0) - (num(a.oi) || 0); });
    else if (bSort === "ath") coins.sort(function (a, b) {
      return (num(a.ath) == null ? 0 : a.ath) - (num(b.ath) == null ? 0 : b.ath); });
    /* badge pembanding: arah bigcaps (avg 24j) vs arah sinyal alt hari ini
       (semua engine — hitungan sama dgn tab SEMUA di Signals). */
    var L = 0, S = 0, hari = wibDate(new Date().toISOString());
    var xsig = {};   /* 25 Okt — crossover: koin big-cap yang di-sinyal engine hari ini */
    ord().forEach(function (t) {
      ((DATA.live[t] || {}).sinyal || []).forEach(function (r) {
        if ((r.ts || "").slice(0, 10) !== hari) return;
        if (r.dir === "long") L++; else if (r.dir === "short") S++;
        if (r.sym) xsig[r.sym] = (xsig[r.sym] || 0) + 1;
      });
    });
    var dB = num(R.avg24) || 0, dA = L - S, bcls = "mut", btxt;
    if (!L && !S) btxt = "alt: belum ada sinyal hari ini";
    else if (dB > 0.05 && dA > 0) { bcls = "pos"; btxt = "SEARAH — bigcaps naik · alt LONG " + L + "/" + (L + S); }
    else if (dB < -0.05 && dA < 0) { bcls = "pos"; btxt = "SEARAH — bigcaps turun · alt SHORT " + S + "/" + (L + S); }
    else if (Math.abs(dB) <= 0.05 || Math.abs(dA) < 2) { bcls = "mut"; btxt = "NETRAL — bigcaps " + pctf(dB) + " · alt " + L + "L/" + S + "S"; }
    else { bcls = "warn"; btxt = "BERLAWANAN — bigcaps " + pctf(dB) + " · alt " + L + "L/" + S + "S"; }
    if (sum) {
      var chip = function (l, v, cls) {
        var s = el("span", "bc-chip " + (cls || ""));
        s.appendChild(el("b", null, l));
        s.appendChild(el("span", null, v));
        return s;
      };
      sum.appendChild(chip("naik 1j", (num(R.up1) || 0) + "/" + (B.n || coins.length), "pos"));
      sum.appendChild(chip("naik 24j", (num(R.up24) || 0) + "/" + (B.n || coins.length), "pos"));
      sum.appendChild(chip("turun 24j", (num(R.down24) || 0) + "/" + (B.n || coins.length), "neg"));
      sum.appendChild(chip("avg 24j", pctf(R.avg24), dB > 0 ? "pos" : dB < 0 ? "neg" : "mut"));
      sum.appendChild(chip("avg 7d", pctf(R.avg7), (num(R.avg7) || 0) > 0 ? "pos" : (num(R.avg7) || 0) < 0 ? "neg" : "mut"));
      sum.appendChild(chip("vol 24j", fdu(R.vol)));
      sum.appendChild(chip("total mcap", fdu(R.mcap)));
      if (R.btc_share != null) sum.appendChild(chip("BTC share", R.btc_share + "%"));
      if (B.stale) sum.appendChild(chip("cache basi", "+" + (num(B.usia_menit) || 0) + " mnt", "warn"));
      sum.appendChild(chip("vs sinyal alt", btxt, bcls));
      if (B.ts) sum.appendChild(chip("update", B.ts, "mut"));
    }
    var kolom = [
      /* 25 Okt — tombol TradingView di ujung kiri, persis gaya Signals. */
      { h: "", c: function (r) {
          if (!r.binance) { var td0 = el("td", "dim"); td0.textContent = "—"; return td0; }
          return tvCell(r.sym, "1h"); } },
      { h: "#", n: true, c: function (r) { return txt(r.rank, "n dim"); } },
      { h: "coin", c: function (r) {
          var td = el("td", "sym");
          var a = document.createElement("a");
          a.className = "bc-link";
          a.href = r.binance ? tvUrl(r.sym + "USDT", "1d")
                             : ("https://www.coingecko.com/en/coins/" + (r.cg || r.sym));
          a.target = "_blank"; a.rel = "noopener noreferrer";
          a.textContent = r.sym;
          a.title = r.nama + (r.binance ? " — perp TradingView (chart 1d)" : " — CoinGecko");
          td.appendChild(a);
          if (xsig[r.sym]) {
            var x = el("span", "bc-xmark", "🟡");
            x.title = "ada sinyal engine hari ini (" + xsig[r.sym] + " engine)";
            td.appendChild(x);
          }
          td.appendChild(el("span", "bc-nama", r.nama));
          return td; } },
      { h: "price", n: true, c: function (r) { return txt("$" + fp(r.harga), "n"); } },
      { h: "1j", n: true, c: function (r) { return bcpct(r.h1, true); } },
      { h: "24j", n: true, c: function (r) { return bcpct(r.h24); } },
      { h: "7d", n: true, c: function (r) { return bcpct(r.d7); } },
      { h: "30d", n: true, c: function (r) { return bcpct(r.d30); } },
      { h: "3d", c: function (r) { return bcspark(r.spark); } },
      { h: "pos 24j", n: true, c: function (r) { return bcpos(r); } },
      { h: "corr BTC 7d", n: true, c: function (r) { return bccorr(r.corr7); } },
      { h: "funding", n: true, c: function (r) { return bcfund(r.funding); } },
      { h: "OI", n: true, c: function (r) { return txt(r.oi != null ? fdu(r.oi) : null, "n"); } },
      { h: "vol 24j", n: true, c: function (r) { return txt(fdu(r.vol), "n"); } },
      { h: "mcap", n: true, c: function (r) { return txt(fdu(r.mcap), "n"); } },
      { h: "vs ATH", n: true, c: function (r) { return bcpct(r.ath); } }
    ];
    table(host, kolom, coins, "Belum ada data big caps.");
    /* 25 Okt — highlight crossover: garis emas kiri utk koin yang juga
       di-sinyal engine hari ini (urutan tr = urutan coins setelah sort). */
    var trs = host.querySelectorAll("tbody tr");
    coins.forEach(function (c, i) {
      var tr = trs[i];
      if (!tr || !xsig[c.sym]) return;
      tr.classList.add("bc-x");
      tr.title = "🟡 ada sinyal engine hari ini (" + xsig[c.sym] + " engine)";
    });
  }

  /* ═══ 11 Nov — BOT AUTO-TRADE (permintaan user): posisi & akurasi live ═══
     Blok DATA.bot diisi engine dari journal bot (zenbnb/autotrade), bukan
     backtest: posisi yang SEDANG dipegang + hasil TP/lose per engine. */
  /* ═══ 12 Nov — EQUITY HARIAN BOT (permintaan user) ════════════════════
     Kurva kumulatif DOLAR dari trade bot yang sudah tertutup, satu titik per
     hari (WIB). Sumber: journal autotrade (bukan backtest) — tiap titik =
     Σ (R × risiko$) hari itu, dijumlah berantai. Hari tanpa trade tertutup
     tidak dibuat, jadi kurva hanya bergerak saat benar-benar ada hasil. */
  /* ═══ 17 Nov — EQUITY LIVE PER SIKLUS (permintaan user) ═══════════════
     Beda dari kurva harian di bawah: kurva ini ABSOLUT (modal + realisasi +
     PnL mengambang), satu titik tiap ~10 menit, 48 jam terakhir. Jadi kalau
     satu posisi ditutup minus, nilainya langsung turun di siklus berikutnya —
     bukan menunggu rekap harian. Sumber: DATA.bot.equity_hist.
     20 Nov (permintaan user) — digambar sebagai CANDLESTICK seperti chart
     crypto: titik-titik dirapatkan per rentang waktu, lalu tiap rentang jadi
     satu batang OHLC (open = close rentang sebelumnya, jadi hijau = equity
     naik dan merah = turun pada rentang itu) lengkap dengan wick, grid, garis
     modal, tag harga terakhir, dan penanda R. Tema tetap tema terminal
     (var(--s1)/var(--line)/var(--up)/var(--dn)) — bukan palet chart lain. */
  /* 14 Des (permintaan user) — grafik equity live menggunakan CANDLESTICK HARIAN
     (1 candle = 1 hari WIB / 1D) dari `DATA.bot.equity_hist.candles_1d`,
     supaya progres pertumbuhan saldo harian terbaca jernih lengkap dengan wick
     High/Low intraday, garis modal, dan tag close hari berjalan. */
  function equityLiveChart(hist, modal, tutupTitik) {
    var svg = $("#bot-eqv"), val = $("#bot-eqv-val");
    if (!svg) return;
    svg.innerHTML = "";
    var candlesRaw = (hist && Array.isArray(hist.candles_1d) && hist.candles_1d.length)
      ? hist.candles_1d.slice() : null;
    var titik = (hist && hist.titik) || [];
    var M = num(hist && hist.modal != null ? hist.modal : modal);
    var cap = $("#bot-eqv-cap");
    var W = 760, H = 460, P = { t: 40, r: 96, b: 34, l: 70 };
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.setAttribute("preserveAspectRatio", "none");
    var usd = function (v, d) { return (v < 0 ? "−$" : "$") + Math.abs(v).toFixed(d == null ? 2 : d); };

    var cd = [];
    if (candlesRaw) {
      candlesRaw.forEach(function (c) {
        var o = num(c.o), h = num(c.h), l = num(c.l), cl = num(c.c);
        if (o == null || h == null || l == null || cl == null) return;
        cd.push({
          day: c.day || "", t: c.t || c.day || "", ts: num(c.ts),
          o: o, h: h, l: l, c: cl, n: num(c.n) || 0, delta: num(c.delta)
        });
      });
    } else if (titik.length) {
      /* Fallback: kelompokkan titik menjadi 1 candle per hari WIB */
      var byDay = {}, dayOrder = [];
      titik.forEach(function (r) {
        var v = num(r.total); if (v == null) return;
        var tsSec = num(r.ts);
        var dKey = r.day || (tsSec != null
          ? new Date((tsSec + 7 * 3600) * 1000).toISOString().slice(0, 10)
          : String(r.t || "").slice(0, 10));
        if (!byDay[dKey]) {
          byDay[dKey] = { day: dKey, t: String(r.t || dKey).slice(0, 6), ts: tsSec, vals: [] };
          dayOrder.push(dKey);
        }
        byDay[dKey].vals.push(v);
      });
      var prevC = null;
      dayOrder.sort().forEach(function (dKey) {
        var b = byDay[dKey], vals = b.vals;
        var o0 = prevC != null ? prevC : vals[0];
        var c1 = vals[vals.length - 1];
        cd.push({
          day: dKey, t: b.t, ts: b.ts,
          o: o0,
          h: Math.max.apply(null, vals.concat([o0])),
          l: Math.min.apply(null, vals.concat([o0])),
          c: c1,
          n: vals.length
        });
        prevC = c1;
      });
    }

    if (!cd.length) {
      if (cap) cap.textContent = "equity live · 1 Hari (1D) · 0 hari";
      if (val) { val.textContent = "—"; val.style.color = ""; }
      var k = mk("text", { x: W / 2, y: H / 2, "text-anchor": "middle" });
      k.textContent = "riwayat equity belum terkumpul — candle 1D dibuat saat build berikutnya";
      svg.appendChild(k);
      return;
    }

    if (M != null && M > 0 && cd.length > 2) {
      for (var iAwal = 0; iAwal < cd.length - 1; iAwal++) {
        if (cd[iAwal].c >= M * .95) {
          if (iAwal > 0) cd = cd.slice(iAwal);
          break;
        }
      }
    }

    if (cap) {
      cap.textContent = "equity live · 1 Hari (1D) · " + cd.length + " hari";
      if (hist && hist.dari && hist.sampai) {
        cap.title = "dari " + hist.dari + " sampai " + hist.sampai
          + (hist.n_mentah ? " · " + hist.n_mentah + " siklus tercatat" : "");
      }
    }

    var ys = [];
    cd.forEach(function (c) { ys.push(c.h, c.l, c.o, c.c); });
    var hi = Math.max.apply(null, ys), lo = Math.min.apply(null, ys);
    var rentangData = hi - lo || Math.max(1, Math.abs(hi) * .01);
    var modalTampil = M != null && M >= lo - rentangData * .20 && M <= hi + rentangData * .20;
    if (modalTampil) { if (M > hi) hi = M; if (M < lo) lo = M; }
    if (hi === lo) { hi += 1; lo -= 1; }
    var pd = (hi - lo) * .12, bawah = (hi - lo) * .05;
    hi += pd; lo -= bawah;

    var plotW = W - P.l - P.r, step = plotW / cd.length;
    var barW = Math.max(10, Math.min(34, step * .56));
    var X = function (i) { return P.l + step * (i + .5); };
    var Y = function (v) { return P.t + (1 - (v - lo) / (hi - lo)) * (H - P.t - P.b); };
    var cls = function (c) { return c > 0 ? "eq-up" : c < 0 ? "eq-dn" : "eq-flat"; };
    var akhir = cd[cd.length - 1].c;
    var warna = cls(akhir - (M != null ? M : cd[0].o));
    if (val) {
      val.textContent = usd(akhir) + (M == null ? "" : " · "
        + (akhir - M >= 0 ? "+" : "−") + "$" + Math.abs(akhir - M).toFixed(2));
      val.style.color = "var(--" + (akhir < (M == null ? akhir : M) ? "dn" : "up") + ")";
    }

    var defs = mk("defs"); svg.appendChild(defs);
    var pat = mk("pattern", { id: "boteqvdot", width: 15, height: 15, patternUnits: "userSpaceOnUse" });
    pat.appendChild(mk("circle", { cx: 1.6, cy: 1.6, r: 1.35, style: "fill:var(--line-2)", "fill-opacity": 1 }));
    defs.appendChild(pat);
    svg.appendChild(mk("rect", { x: P.l, y: P.t, width: plotW, height: H - P.t - P.b,
      fill: "url(#boteqvdot)", "fill-opacity": .62, "class": "eq-bgdots" }));

    var nG = 5, dasar = (M != null && M > lo && M < hi) ? M : lo;
    for (var g = 0; g <= nG; g++) {
      var nv = hi - (hi - dasar) * g / nG;
      var yy = Y(nv);
      svg.appendChild(mk("line", { x1: P.l, x2: W - P.r, y1: yy, y2: yy, "class": "g" }));
      var lb = mk("text", { x: P.l - 8, y: yy + 3, "text-anchor": "end" });
      lb.textContent = Math.abs(nv) >= 1000
        ? "$" + (nv / 1000).toFixed(nv >= 10000 ? 0 : 2) + "k"
        : "$" + nv.toFixed(1);
      svg.appendChild(lb);
    }

    var tick = [];
    if (cd.length <= 10) {
      for (var ti = 0; ti < cd.length; ti++) tick.push(ti);
    } else {
      var nTicks = 6;
      for (var tj = 0; tj < nTicks; tj++) {
        tick.push(Math.round(tj * (cd.length - 1) / (nTicks - 1)));
      }
    }
    var sudah = {};
    tick.forEach(function (i) {
      if (sudah[i] || !cd[i]) return; sudah[i] = 1;
      svg.appendChild(mk("line", { x1: X(i), x2: X(i), y1: P.t, y2: H - P.t - P.b, "class": "eq-vgrid" }));
      var t = mk("text", { x: X(i), y: H - 7, "text-anchor": "middle" });
      t.textContent = String(cd[i].t || cd[i].day || "");
      svg.appendChild(t);
    });

    if (M != null) {
      var yM = modalTampil ? Y(M) : H - P.b;
      svg.appendChild(mk("line", { x1: P.l, x2: W - P.r, y1: yM, y2: yM, "class": "z" }));
      var lm = mk("text", { x: W - P.r + 8, y: yM + (modalTampil ? 3 : -3), "class": "eq-end" });
      lm.textContent = "modal " + usd(M, 0) + (modalTampil ? "" : " · di bawah skala");
      svg.appendChild(lm);
    }

    var delay = function (el, i) { el.style.setProperty("--d", Math.min(760, i * 28) + "ms"); };
    cd.forEach(function (c, i) {
      var naik = c.c >= c.o, kls = naik ? "eq-up" : "eq-dn";
      var x = X(i), yO = Y(c.o), yC = Y(c.c);
      var wick = mk("line", { x1: x, x2: x, y1: Y(c.h), y2: Y(c.l),
        "class": "eq-wick eq-c " + kls });
      var datar = Math.abs(yC - yO) < 3;
      var tinggi = datar ? 3 : Math.abs(yC - yO);
      var top = datar ? yO - tinggi / 2 : Math.min(yO, yC);
      var body = mk("rect", { x: x - barW / 2, y: top, width: barW, height: tinggi,
        rx: datar ? 0 : Math.min(2, barW / 5),
        "class": "eq-body eq-c " + kls + (datar ? " doji" : "") + (i === cd.length - 1 ? " last" : "") });
      var dVal = c.delta != null ? c.delta : (c.c - c.o);
      var tt = mk("title");
      tt.textContent = (c.t || "") + (c.day ? " (" + c.day + ")" : "")
        + " · O " + usd(c.o) + " · H " + usd(c.h) + " · L " + usd(c.l) + " · C " + usd(c.c)
        + " (" + (dVal >= 0 ? "+" : "−") + "$" + Math.abs(dVal).toFixed(2) + ")"
        + (c.n ? " · " + c.n + " titik" : "");
      wick.appendChild(tt); body.appendChild(tt.cloneNode(true));
      delay(wick, i); delay(body, i);
      svg.appendChild(wick); svg.appendChild(body);
    });

    var garisAkhir = mk("line", { x1: X(cd.length - 1) + barW / 2, x2: W - P.r + 4,
      y1: Y(akhir), y2: Y(akhir), "class": "eq-lastline " + warna });
    svg.appendChild(garisAkhir);
    var tagW = 74, tagH = 17, tagY = Math.min(H - P.b - tagH, Math.max(P.t, Y(akhir) - tagH / 2));
    var tag = mk("g", { "class": "eq-tag" });
    tag.appendChild(mk("rect", { x: W - P.r + 6, y: tagY, width: tagW, height: tagH, rx: 4,
      "class": "eq-tagbox" }));
    var tagTxt = mk("text", { x: W - P.r + 12, y: tagY + 12, "class": "eq-tag " + warna });
    tagTxt.textContent = usd(akhir, 1);
    tag.appendChild(tagTxt);
    svg.appendChild(tag);
    svg.appendChild(mk("circle", { cx: X(cd.length - 1), cy: Y(akhir), r: 3.6,
      "class": "eq-live " + warna, style: "fill:var(--" + (warna === "eq-up" ? "up" : warna === "eq-dn" ? "dn" : "fg-3") + ");stroke:none" }));

    var badge = $("#bot-eqv-now");
    if (badge) {
      badge.hidden = false;
      badge.className = "eq-now on dot";
      badge.style.color = warna === "eq-up" ? "var(--up)" : warna === "eq-dn" ? "var(--dn)" : "var(--fg-3)";
      badge.textContent = "live 1D · " + String((cd[cd.length - 1] || {}).t || "");
    }

    var tk = (tutupTitik || []).slice().sort(function (a, b) { return a.ts - b.ts; });
    var xLabelTerakhir = -1e9, nLabel = 0;
    tk.forEach(function (t) {
      var tDay = t.day || (t.ts ? new Date((Number(t.ts) + 7 * 3600) * 1000).toISOString().slice(0, 10) : "");
      var idx = -1;
      if (tDay) {
        for (var di = cd.length - 1; di >= 0; di--) if (cd[di].day === tDay) { idx = di; break; }
      }
      if (idx < 0) {
        idx = 0;
        for (var i = cd.length - 1; i >= 0; i--) if (cd[i].ts && cd[i].ts <= t.ts) { idx = i; break; }
      }
      var menang = t.r > 0, x = X(idx);
      var kls = menang ? "eq-up" : t.r < 0 ? "eq-dn" : "eq-flat";
      var kolor = menang ? "var(--up)" : t.r < 0 ? "var(--dn)" : "var(--fg-3)";
      var y = menang ? Y(cd[idx].h) - 14 : Y(cd[idx].l) + 14;
      var tri = mk("path", {
        d: menang ? "M0,-5.2 L4.8,3.4 L-4.8,3.4 Z" : "M0,5.2 L4.8,-3.4 L-4.8,-3.4 Z",
        transform: "translate(" + x.toFixed(1) + "," + y.toFixed(1) + ")",
        "class": "eq-mk " + kls, style: "fill:" + kolor + ";stroke:none"
      });
      var ttl = mk("title");
      ttl.textContent = (t.sym || "") + " ditutup " + t.r.toFixed(2) + "R · "
        + String((cd[idx] || {}).t || "");
      tri.appendChild(ttl);
      delay(tri, idx + 4);
      svg.appendChild(tri);
      if (nLabel < 10 && x - xLabelTerakhir >= 58 && x < W - P.r - 26) {
        var lx = Math.max(P.l + 16, x);
        var ly = menang ? Math.max(P.t + 10, y - 8) : Math.min(H - P.b - 4, y + 15);
        var lbr = mk("text", { x: lx, y: ly, "text-anchor": "middle",
          "class": "eq-mk eq-mknum " + kls, style: "fill:" + kolor });
        lbr.textContent = (t.r > 0 ? "+" : t.r < 0 ? "−" : "") + Math.abs(t.r).toFixed(2) + "R";
        delay(lbr, idx + 4);
        svg.appendChild(lbr);
        xLabelTerakhir = lx; nLabel++;
      }
    });

    /* animasi hanya pada render pertama per muat halaman; refresh 60 dtk
       tidak mengulang supaya grafik tidak berkedip tiap menit. */
    if (!svg.dataset.anim) {
      svg.dataset.anim = "1";
      void svg.getBoundingClientRect();          /* paksa reflow agar animasi mulai */
      svg.classList.add("eq-anim");
      /* lepas lagi setelah semua batang selesai tumbuh: refresh 60 dtk tidak
         mengulang animasi dan grafik tidak berkedip tiap menit. */
      setTimeout(function () { svg.classList.remove("eq-anim"); }, 2800);
    }
  }

  /* 12 Nov — kurva equity dipakai dua kali: harian dalam $ (#bot-eq) dan
     per-trade dalam R (#bot-eqr). `o` memilih host, satuan, dan id gradient
     supaya dua SVG di halaman yang sama tidak saling menimpa. */
  function botEquity(seri, o) {
    o = o || {};
    var svg = $(o.host || "#bot-eq"), val = $(o.val || "#bot-eq-val");
    if (!svg) return;
    svg.innerHTML = "";
    var W = 620, H = 170, P = { t: 16, r: 58, b: 24, l: 50 };
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.setAttribute("preserveAspectRatio", "none");
    var isR = o.unit === "R";
    var fd = function (v) {
      return (v > 0 ? "+" : v < 0 ? "−" : "")
        + (isR ? Math.abs(v).toFixed(2) + "R" : "$" + Math.abs(v).toFixed(2));
    };
    if (val) { val.textContent = "—"; val.style.color = ""; }
    if (!seri.length) {
      var kosong = mk("text", { x: W / 2, y: H / 2, "text-anchor": "middle" });
      kosong.textContent = "belum ada trade tertutup — kurva muncul setelah TP/SL pertama";
      svg.appendChild(kosong);
      return;
    }
    var ys = seri.map(function (r) { return num(r.kum) || 0; });
    var hi = Math.max.apply(null, ys.concat([0]));
    var lo = Math.min.apply(null, ys.concat([0]));
    if (hi === lo) { hi += 1; lo -= 1; }
    var pd = (hi - lo) * .15; hi += pd; lo -= pd;
    var X = function (i) {
      return seri.length === 1 ? (P.l + W - P.r) / 2
        : P.l + i / (seri.length - 1) * (W - P.l - P.r);
    };
    var Y = function (v) { return P.t + (1 - (v - lo) / (hi - lo)) * (H - P.t - P.b); };
    var akhir = ys[ys.length - 1];
    var warna = akhir >= 0 ? "#6EE7B7" : "#E8877C";
    if (val) { val.textContent = fd(akhir); val.style.color = warna; }
    for (var g = 0; g <= 3; g++) {
      var yy = P.t + g / 3 * (H - P.t - P.b);
      svg.appendChild(mk("line", { x1: P.l, x2: W - P.r, y1: yy, y2: yy, "class": "g" }));
      var lb = mk("text", { x: P.l - 6, y: yy + 3, "text-anchor": "end" });
      lb.textContent = fd(hi - g / 3 * (hi - lo));
      svg.appendChild(lb);
    }
    svg.appendChild(mk("line", { x1: P.l, x2: W - P.r, y1: Y(0), y2: Y(0), "class": "z" }));
    /* label tanggal: awal, tengah (kalau muat), akhir — ringkas tapi terbaca */
    var xt = [0, seri.length - 1];
    if (seri.length > 6) xt.splice(1, 0, Math.floor((seri.length - 1) / 2));
    xt.forEach(function (i) {
      var t = mk("text", { x: X(i), y: H - 7, "text-anchor": "middle" });
      t.textContent = String(seri[i].t || "").slice(5);   // MM-DD
      svg.appendChild(t);
    });
    var pts = seri.map(function (r, i) { return [X(i), Y(num(r.kum) || 0)]; });
    var dLine = "M" + pts[0][0] + "," + pts[0][1];
    pts.slice(1).forEach(function (p) { dLine += "L" + p[0] + "," + p[1]; });
    if (pts.length > 1) {
      var gid = o.gid || "boteq";
      var defs = mk("defs"); svg.appendChild(defs);
      var gr = mk("linearGradient", { id: gid, x1: 0, y1: 0, x2: 0, y2: 1 });
      gr.appendChild(mk("stop", { offset: "0%", "stop-color": warna, "stop-opacity": .18 }));
      gr.appendChild(mk("stop", { offset: "100%", "stop-color": warna, "stop-opacity": 0 }));
      defs.appendChild(gr);
      svg.appendChild(mk("path", { d: dLine + "L" + pts[pts.length - 1][0] + "," + Y(0)
        + "L" + pts[0][0] + "," + Y(0) + "Z", fill: "url(#" + gid + ")", stroke: "none" }));
      svg.appendChild(mk("path", { d: dLine, fill: "none", stroke: warna, "stroke-width": 2,
        "stroke-linecap": "round", "stroke-linejoin": "round" }));
    }
    /* titik per hari + tooltip (tanggal · Σ hari itu · kumulatif) */
    seri.forEach(function (r, i) {
      var c = mk("circle", { cx: pts[i][0], cy: pts[i][1], r: 2.8, fill: warna });
      var tt = mk("title");
      tt.textContent = r.t + " · " + (isR ? "trade " : (r.n || 0) + " trade · hari ")
        + fd(num(r.usd) || 0) + " · kumulatif " + fd(num(r.kum) || 0);
      c.appendChild(tt);
      svg.appendChild(c);
    });
    var lab = mk("text", { x: pts[pts.length - 1][0] + 8, y: pts[pts.length - 1][1] + 3,
      "class": "eq-end", fill: warna });
    lab.textContent = fd(akhir);
    svg.appendChild(lab);
  }

  /* 12 Nov (permintaan user) — satu-satunya notifikasi yang berbunyi: saat
     BOT MEMBUKA POSISI. Isinya entry/SL/TP/margin supaya user bisa ikut open
     manual, dan klik = chart TradingView. Baseline diambil pada muatan pertama
     agar posisi lama tidak memicu bunyi. */
  var BOT_SEEN = null;
  try { BOT_SEEN = JSON.parse(localStorage.getItem("qkuk_bot_seen") || "null"); }
  catch (e) { BOT_SEEN = null; }
  function botNotifBaru(B) {
    var rows = (B && B.terbuka) || [];
    var ids = rows.map(function (r) { return String(r.id || (r.sym + "|" + (r.dibuka || ""))); });
    function simpan() {
      BOT_SEEN = ids;
      try { localStorage.setItem("qkuk_bot_seen", JSON.stringify(ids)); } catch (e) {}
    }
    if (BOT_SEEN == null) { simpan(); return; }
    var baru = rows.filter(function (r, i) { return BOT_SEEN.indexOf(ids[i]) < 0; });
    simpan();
    baru.forEach(function (r) {
      var jam = String(r.dibuka || "").slice(11, 16);
      toast("bot", r.sym, r.kanal, jam, r.dir);
      var body = (r.dir === "long" ? "LONG" : "SHORT") + " " + r.sym
        + " · entry " + fp(r.entry) + " · SL " + fp(r.sl)
        + " · TP " + (r.tp == null ? "—" : fp(r.tp))
        + (r.margin_usd == null ? "" : " · margin $" + (+r.margin_usd).toFixed(2));
      notifikasiKirim("🤖 BOT BUKA POSISI — " + r.sym,
        { body: body, tag: "bot-open-" + r.sym + "-" + (r.dibuka || ""),
          icon: QKUK_ICON, badge: QKUK_ICON, renotify: true,
          data: { url: tvUrl(r.sym, r.kanal) } });
      try { ding(); } catch (e) {}
    });
  }

  /* 12 Nov — label status harness dipakai di top bar DAN chip kartu bot,
     supaya keduanya tidak pernah beda kata. */
  function harnessLabel(HS, SK) {
    if (!HS || !HS.status) return "—";
    var kata = HS.status === "hidup" ? "hidup"
      : HS.status === "macet" ? "macet"
      : HS.status === "belum" ? "belum ada siklus" : "mati";
    if (HS.status === "hidup" || HS.status === "macet") {
      var m = SK && SK.umur_menit;
      if (m != null) kata += " · " + m + " mnt";
    }
    return kata;
  }
  function harnessTop(HS, SK, ag) {
    var a = $("#harness-top"), t = $("#harness-top-txt");
    if (!a || !t) return;
    if (!HS || !HS.status) {
      a.className = "pill hp mut";
      t.textContent = "harness —";
      a.title = "Status agent harness belum ada di data.";
      return;
    }
    var cls = HS.status === "hidup" ? "pos"
      : HS.status === "macet" ? "warn" : "neg";
    a.className = "pill hp " + cls;
    t.textContent = "harness " + harnessLabel(HS, SK);
    a.title = "Agent harness (autotrade watch): " + (HS.status || "?")
      + (ag && ag.pid ? " · PID " + ag.pid : "")
      + (ag && ag.umur ? " · umur proses " + ag.umur : "")
      + "\nSiklus terakhir: " + ((SK && SK.t) || "belum ada")
      + (SK && SK.umur_menit != null ? " (" + SK.umur_menit + " mnt lalu)" : "")
      + (SK && SK.kandidat != null ? "\nKandidat dinilai: " + SK.kandidat : "")
      + "\n\u226412 mnt = hidup; >12 mnt = macet; proses tidak ada = mati."
      + "\nKlik untuk ke kartu Bot auto-trade.";
  }

  /* 13 Nov — panel PERTAHANAN: regime, anggaran risiko, postmortem, coach
     proses, dan bukti Time Machine v2. Semua dari server. */
  function botPertahanan(P) {
    var host = $("#bot-pertahanan");
    if (!host) return;
    host.innerHTML = "";
    if (!P) return;
    var R = P.risk || {}, RG = P.regime || {}, PM = P.postmortem || {};
    var TR = R.terbuka || {}, CO = P.coach || {};
    var TM = P.tm || {}, GH = P.gate_hari || {};
    var chip = function (l, v, cls) {
      var s = el("span", "bc-chip " + (cls || "mut"));
      s.appendChild(el("b", null, l));
      s.appendChild(el("span", null, v));
      return s;
    };
    var h = el("div", "bot-eq-h");
    h.appendChild(el("span", null, "pertahanan & regime · kenapa bot boleh / tidak boleh masuk"));
    h.appendChild(el("b", null, "ENTRY TERBUKA · TANPA CIRCUIT BREAKER"));
    host.appendChild(h);
    var cs = el("div", "bc-sum");
    if (RG.skor != null) {
      var rcls = RG.label === "RISK_ON" ? "pos" : RG.label === "NETRAL" ? "warn" : "neg";
      cs.appendChild(chip("regime", (RG.skor | 0) + "/100 · " + (RG.label || "?"), rcls));
    } else {
      cs.appendChild(chip("regime", "belum dihitung", "mut"));
    }
    cs.appendChild(chip("risiko terbuka",
      (TR.usd == null ? "—" : "$" + (+TR.usd).toFixed(2))
      + (R.terbuka_pct == null ? "" : " · " + R.terbuka_pct.toFixed(2) + "%"),
      (R.terbuka_pct || 0) > (R.batas || {}).total_terbuka_pct ? "neg" : "mut"));
    cs.appendChild(chip("gate hari ini",
      (GH.blok || 0) + " BLOCK · " + (GH.kecil || 0) + " kecil",
      (GH.blok || 0) ? "warn" : "pos"));
    if (PM.trade && PM.trade.label) {
      var L = PM.trade.label || {};
      cs.appendChild(chip("postmortem",
        "menang " + (L.TRUE_POSITIVE || 0) + " · rugi " + (L.FALSE_POSITIVE || 0)
        + " · regime " + (L.REGIME_MISMATCH || 0), "mut"));
    }
    if (CO.skor_proses != null) {
      cs.appendChild(chip("skor proses", CO.skor_proses + "/100",
        CO.skor_proses >= 70 ? "pos" : CO.skor_proses >= 45 ? "warn" : "neg"));
    }
    if (TM.n) {
      cs.appendChild(chip("Time Machine v2",
        TM.n + " setup · hist WR " + (TM.avg_hist_wr == null ? "—" : TM.avg_hist_wr + "%")
        + " · avg R " + (TM.avg_hist_R == null ? "—" : (TM.avg_hist_R > 0 ? "+" : "") + TM.avg_hist_R),
        (TM.avg_hist_R || 0) >= 0 ? "pos" : "neg"));
    }
    host.appendChild(cs);

    /* 23 Nov (permintaan user) — status gerbang LONG & SHORT juga di panel
       pertahanan, bukan cuma di kartu breadth: chip status + breadth sisi/butuh
       + alasan, dari snapshot state/breadth_terakhir.json yang sama. */
    var BDS = P.breadth || {};
    var gs = el("div", "bc-sum"), gnote = [];
    [["long", BDS.gerbang_long], ["short", BDS.gerbang_short]].forEach(function (g) {
      var nm = g[0], G = g[1] || {};
      if (G.ok === undefined) {
        gs.appendChild(chip("gerbang " + nm, "tak terbaca", "mut"));
        return;
      }
      var nG = +G.n || 0;
      var st = G.ok == null ? "gagal hitung"
        : (G.ok ? (nG ? "LOLOS" : "tak terbaca") : "tertahan");
      var bar = nG ? " \u00b7 " + (+G.sisi || 0) + "/" + nG
        + (G.butuh == null ? "" : " (butuh " + G.butuh + ")") : "";
      gs.appendChild(chip("gerbang " + nm, st + bar,
        st === "LOLOS" ? "pos" : st === "tertahan" ? "neg" : "mut"));
      if (G.sebab) gnote.push(nm + ": " + G.sebab);
    });
    host.appendChild(gs);
    if (gnote.length) host.appendChild(el("p", "def-note", gnote.join(" \u00b7 ")));

    var grid = el("div", "def-grid");
    host.appendChild(grid);
    var card = function (judul, sub) {
      var c = el("div", "def-card");
      var hh = el("div", "def-h");
      hh.appendChild(el("b", null, judul));
      if (sub) hh.appendChild(el("span", null, sub));
      c.appendChild(hh);
      grid.appendChild(c);
      return c;
    };

    /* regime: 6 komponen + bar */
    var cR = card("Regime kripto", RG.dibuat ? String(RG.dibuat).slice(0, 16).replace("T", " ") + " UTC" : "belum ada data");
    var komp = RG.komponen || {};
    var keys = Object.keys(komp);
    if (keys.length) {
      keys.forEach(function (k) {
        var v = komp[k] || {}, s = num(v.skor) || 0;
        var row = el("div", "def-bar-row");
        row.appendChild(el("span", "def-lab", k.replace(/_/g, " ")));
        var bar = el("span", "def-bar");
        var fill = el("i", null);
        fill.style.width = Math.max(0, Math.min(100, s)) + "%";
        fill.className = s >= 60 ? "pos" : s >= 40 ? "warn" : "neg";
        bar.appendChild(fill);
        row.appendChild(bar);
        row.appendChild(el("b", "n", Math.round(s)));
        row.title = JSON.stringify(v.detail || {});
        cR.appendChild(row);
      });
      cR.appendChild(el("p", "def-note", RG.ringkas || ""));
    } else {
      cR.appendChild(el("div", "def-note", "regime belum dihitung — jalankan satu siklus bot atau cek jaringan Binance/CoinGecko."));
    }

    /* anggaran risiko (tanpa circuit breaker) */
    var cC = card("Anggaran risiko", "per order & total terbuka");
    var line = function (l, v, cls) {
      var row = el("div", "def-line");
      row.appendChild(el("span", null, l));
      row.appendChild(el("b", "n " + (cls || ""), v));
      cC.appendChild(row);
    };
    line("risiko terbuka", (TR.usd == null ? "—" : "$" + (+TR.usd).toFixed(2)) + " · " + (TR.n || 0) + " posisi");
    line("porsi modal", R.terbuka_pct == null ? "—" : R.terbuka_pct.toFixed(2) + "% equity");
    line("cap per trade", ((R.batas || {}).per_trade_pct == null ? "—" : (R.batas || {}).per_trade_pct + "% equity"));
    line("cap total terbuka", ((R.batas || {}).total_terbuka_pct == null ? "—" : (R.batas || {}).total_terbuka_pct + "% equity"));
    line("gate hari ini", (GH.blok || 0) + " BLOCK · " + (GH.kecil || 0) + " kecil",
      (GH.blok || 0) ? "warn" : "pos");
    cC.appendChild(el("p", "def-note pos", "Tidak ada circuit breaker akun — entry tetap jalan selama order lolos gate risiko."));

    /* postmortem + coach + penolakan */
    var cM = card("Postmortem & coach", (PM.trade && PM.trade.n != null ? PM.trade.n + " trade dianalisis" : "belum ada"));
    var L2 = (PM.trade || {}).label || {};
    line = function (l, v, cls) {
      var row = el("div", "def-line");
      row.appendChild(el("span", null, l));
      row.appendChild(el("b", "n " + (cls || ""), v));
      cM.appendChild(row);
    };
    line("menang (true positive)", L2.TRUE_POSITIVE || 0, "pos");
    line("rugi sinyal (false positive)", L2.FALSE_POSITIVE || 0, "neg");
    line("regime berubah", L2.REGIME_MISMATCH || 0, "warn");
    line("hasil tipis", L2.NEUTRAL || 0, "mut");
    var PK = PM.penolakan_ringkas || {};
    if (Object.keys(PK).length) {
      line("penolakan dinilai", Object.keys(PK).map(function (k) { return k + " " + PK[k]; }).join(" · "), "mut");
    }
    (CO.catatan || []).forEach(function (t) { cM.appendChild(el("p", "def-note", "• " + t)); });

    /* Time Machine v2 */
    var cT = card("Time Machine v2", TM.n ? TM.n + " setup terbuka" : "belum ada");
    line = function (l, v, cls) {
      var row = el("div", "def-line");
      row.appendChild(el("span", null, l));
      row.appendChild(el("b", "n " + (cls || ""), v));
      cT.appendChild(row);
    };
    line("horizon replay", TM.horizon_jam == null ? "— (entry lama)" : TM.horizon_jam + " jam tetap", "mut");
    line("rata-rata p(target) MC", TM.avg_p_target == null ? "—" : (TM.avg_p_target * 100).toFixed(1) + "%");
    // 19 Nov — satu setup diuji beberapa horizon dalam satu lintasan, supaya
    // kelihatan apakah target lebih likely dalam 6 jam atau butuh 24 jam.
    var PH = TM.per_horizon || {}, phTeks = Object.keys(PH).map(function (k) {
      var v = PH[k] || {};
      return k + " " + (v.p_target == null ? "—" : (v.p_target * 100).toFixed(1)) + "%/"
        + (v.p_stop == null ? "—" : (v.p_stop * 100).toFixed(1)) + "%";
    }).join(" · ");
    if (phTeks) line("target/stop per horizon", phTeks, "mut");
    line("historis cukup (n≥20)", (TM.n_hist_cukup || 0) + " / " + (TM.n || 0), "mut");
    line("WR historis rata-rata", TM.avg_hist_wr == null ? "—" : TM.avg_hist_wr + "%",
      (TM.avg_hist_wr || 0) >= 50 ? "pos" : "neg");
    line("avg R historis", TM.avg_hist_R == null ? "—" : (TM.avg_hist_R > 0 ? "+" : "") + TM.avg_hist_R,
      (TM.avg_hist_R || 0) >= 0 ? "pos" : "neg");
    cT.appendChild(el("p", "def-note", "Replay aturan yang sama di sesi historis, bukan hanya Monte Carlo. Sesi < 20 ditandai belum cukup. 19 Nov: horizon tetap (bukan sisa hari UTC), jadi setup jam 02:00 dan 23:30 diuji dengan jangkauan yang sama; p(target) juga dilaporkan per 6/12/24 jam."));

    /* 23 Nov (permintaan user) — BREADTH TIGA KELAS. Dulu gerbang short menulis
       "breadth turun 15/20", padahal 15 itu = 20 − bullish, jadi koin NETRAL
       ikut terhitung turun. Panel ini memisahkan bullish (close > EMA9 > EMA21),
       bearish penuh (cermin persisnya), dan netral, supaya jelas apakah pasar
       benar-benar jatuh atau hanya kehilangan momentum. Sumber: bot menulis
       state/breadth_terakhir.json tiap siklus dari potret pasar yang sudah
       dihitung — panel tidak memanggil bursa sendiri. */
    var BDS = P.breadth || {};
    var BD = BDS.breadth || {};
    var cBD = card("Breadth alt 15m", BD.n ? "sampel " + BD.n + " koin" : "belum ada data");
    cBD.className += " lh-card";
    var csBD = el("div", "lh-chips");
    var nBD = num(BD.n) || 0;
    var pBD = num(BD.turun_penuh), sBD = num(BD.netral);
    var spBD = function (v) { return v == null ? "\u2014" : String(Math.round(v)); };
    csBD.appendChild(chip("bullish", (num(BD.naik) || 0) + "/" + nBD, "pos"));
    csBD.appendChild(chip("bearish penuh", spBD(pBD) + "/" + nBD,
      (pBD || 0) > (num(BD.naik) || 0) ? "neg" : "mut"));
    csBD.appendChild(chip("netral", spBD(sBD) + "/" + nBD, "mut"));
    var BDBTC = BDS.btc || {};
    if (BDBTC.ok) {
      var _p1 = num(BDBTC.pct_1h);
      csBD.appendChild(chip("BTC 15m",
        (_p1 == null ? "" : (_p1 > 0 ? "+" : "") + _p1.toFixed(2) + "% 1h \u00b7 ")
        + (BDBTC["15m_di_atas"] ? "di atas EMA9" : "di bawah EMA9"),
        BDBTC["15m_di_atas"] ? "mut" : "neg"));
    }
    cBD.appendChild(csBD);
    /* 23 Nov (permintaan user) — STATUS GERBANG LONG: biar kelihatan kenapa long
       belum entry (sisi/butuh berapa, BTC 1h berapa, 15m di atas/bawah). Sumber
       sama dengan gerbang yang dipakai bot: state/breadth_terakhir.json →
       gerbang_long, ditulis dari `_gerbang_sisi("long")` — bukan hitungan panel. */
    [["long", BDS.gerbang_long], ["short", BDS.gerbang_short]].forEach(function (g) {
      var nm = g[0], GL = g[1] || {};
      if (GL.ok === undefined) return;
      var csGL = el("div", "lh-chips");
      /* breadth n=0 = sampel/futures tak terbaca: gerbang memang "dilewati",
         tapi jangan ditulis LOLOS seolah syaratnya terpenuhi. */
      var glTeks = GL.ok == null ? "gagal hitung"
        : (GL.ok ? ((num(GL.n) || 0) ? "LOLOS" : "tak terbaca") : "tertahan");
      csGL.appendChild(chip("gerbang " + nm, glTeks,
        glTeks === "LOLOS" ? "pos" : glTeks === "tertahan" ? "neg" : "mut"));
      var nGL = num(GL.n) || 0, bGL = num(GL.butuh), sisiGL = num(GL.sisi);
      if (nGL && sisiGL != null) {
        csGL.appendChild(chip("breadth " + (nm === "short" ? "turun" : "naik"),
          sisiGL + "/" + nGL + (bGL == null ? "" : " \u00b7 butuh " + bGL + "/" + nGL),
          bGL != null && sisiGL >= bGL ? "pos" : "mut"));
      }
      var pGL = num(GL.btc_1h);
      csGL.appendChild(chip("BTC 1h", pGL == null ? "\u2014"
        : (pGL > 0 ? "+" : "") + pGL.toFixed(2) + "%",
        pGL == null ? "mut" : (nm === "short" ? (pGL <= 0 ? "pos" : "neg") : (pGL >= 0 ? "pos" : "neg"))));
      if (GL.btc_15m_butuh) {
        csGL.appendChild(chip("BTC 15m",
          (GL.btc_15m_di_atas ? "di atas" : "di bawah") + " EMA9 \u00b7 butuh " + GL.btc_15m_butuh,
          (GL.btc_15m_di_atas ? "di atas" : "di bawah") === GL.btc_15m_butuh ? "pos" : "neg"));
      }
      cBD.appendChild(csGL);
      if (GL.sebab) cBD.appendChild(el("p", "def-note", GL.sebab));
    });
    cBD.appendChild(el("p", "def-note",
      (BD.ringkas || "") + (BD.ringkas ? " \u2014 " : "")
      + "Sejak 23 Nov short HANYA dari pasangan: BTC 15m di atas EMA9 + bearish penuh "
      + "\u2265 8/20 yang baru memburuk (\u2264 2 jam) — ambang 16/20 tidak lagi cukup sendiri. "
      + "Long butuh bullish \u2265 8/20 + BTC 1h \u2265 0 + BTC 15m di bawah EMA9 (pullback)."));

    /* 23 Nov (permintaan user) — SHORT LOLOS vs DITOLAK GERBANG: rincian tiap
       short yang sudah tutup, dipisah menurut putusan gerbang pasangan
       (15m di atas EMA9 + bearish penuh baru memburuk). Sumber: journal
       (buka.breadth_saat_buka → tutup ber-id sama), dirakit server tiap
       siklus. Tujuannya supaya dampak aturan 23 Nov terlihat tanpa buka log. */
    var SG = P.short_gerbang || {};
    var SGL = SG.lolos || {}, SGT = SG.tolak || {};
    var sgRingkas = function (s) {
      var n = num(s.n) || 0, r = num(s.r) || 0, m = num(s.menang) || 0;
      return { n: n, r: r, wr: n ? (m / n * 100) : null, avg: n ? (r / n) : null };
    };
    var RL = sgRingkas(SGL), RT = sgRingkas(SGT);
    var cSG = card("Short: lolos vs ditolak gerbang",
      (RL.n + RT.n) ? (RL.n + RT.n) + " short tutup sejak aturan pasangan"
                    : "belum ada short tutup dengan catatan breadth");
    cSG.className += " lh-card";
    var csSG = el("div", "lh-chips");
    var sgR = function (v) { return v == null ? "—" : (v > 0 ? "+" : "") + v.toFixed(2) + "R"; };
    csSG.appendChild(chip("lolos: entry", String(RL.n), RL.n ? "pos" : "mut"));
    csSG.appendChild(chip("lolos: WR", RL.wr == null ? "—" : RL.wr.toFixed(0) + "%",
      RL.wr == null ? "mut" : (RL.wr >= 50 ? "pos" : "neg")));
    csSG.appendChild(chip("lolos: avgR", sgR(RL.avg),
      RL.avg == null ? "mut" : (RL.avg >= 0 ? "pos" : "neg")));
    csSG.appendChild(chip("ditolak: entry", String(RT.n), "mut"));
    csSG.appendChild(chip("ditolak: WR", RT.wr == null ? "—" : RT.wr.toFixed(0) + "%",
      RT.wr == null ? "mut" : (RT.wr >= 50 ? "pos" : "neg")));
    csSG.appendChild(chip("ditolak: avgR", sgR(RT.avg),
      RT.avg == null ? "mut" : (RT.avg >= 0 ? "pos" : "neg")));
    cSG.appendChild(csSG);
    cSG.appendChild(el("p", "def-note", SG.estimasi
      ? "Belum ada short BARU yang membawa catatan breadth. Angka di atas = 92 short "
        + "historis yang dipasangkan ULANG ke potret breadth per jam (bukan catatan saat "
        + "entry), dihitung dengan aturan pasangan 23 Nov."
      : "Aturan 23 Nov: short hanya dari pasangan BTC 15m di atas EMA9 + bearish penuh "
        + "\u2265 8/20 yang baru memburuk (\u2264 2 jam). Trade tanpa catatan breadth "
        + "(entry sebelum aturan aktif) tidak dihitung di sini."));
    var SGB = SG.baris || [];
    if (SGB.length) {
      var twSG = el("div", "tw");
      table(twSG, [
        { h: "waktu UTC", c: function (x) { return txt(String(x.t || "").slice(5, 16), "dim"); } },
        { h: "pair", c: function (x) { return txt(x.sym, "st"); } },
        { h: "kanal", c: function (x) { return txt(String(x.kanal || "\u2014").toUpperCase(), "dim"); } },
        { h: "gerbang", c: function (x) {
            return txt(x.lolos ? "LOLOS" : "DITOLAK", x.lolos ? "pos st" : "neg st");
          } },
        { h: "BTC 15m", c: function (x) { return txt(x.atas ? "di atas" : "di bawah", "dim"); } },
        { h: "penuh", n: 1, c: function (x) {
            var p = num(x.penuh);
            return txt(p == null ? null : p + "/" + (x.n || 20), "n dim");
          } },
        { h: "umur gugus", n: 1, c: function (x) {
            var m = num(x.umur);
            if (m == null) return txt(null, "n dim");
            return txt(m < 90 ? Math.round(m) + " mnt" : (m / 60).toFixed(1) + " jam",
              "n " + (m <= 120 ? "pos" : "neg"));
          } },
        { h: "R", n: 1, c: function (x) {
            var v = num(x.r);
            return txt(v == null ? null : (v > 0 ? "+" : "") + v.toFixed(2),
              "n " + (v == null ? "dim" : v > 0 ? "pos" : "neg"));
          } },
        { h: "sebab", c: function (x) {
            var s = String(x.sebab || "");
            var td = txt(s.length > 60 ? s.slice(0, 60) + "\u2026" : s, "dim");
            if (s) td.title = s;
            return td;
          } }
      ], SGB, "belum ada short dengan catatan breadth");
      cSG.appendChild(twSG);
    }

    /* 21 Nov (permintaan user) — PANEL GERBANG HARI TREN: setiap kali gerbang
       menaikkan ukuran otomatis, hasilnya harus bisa dipantau tanpa buka log.
       Sumber: journal (buka.hari_tren → tutup ber-id sama), dihitung ulang
       server tiap siklus dashboard; fallback ke laporan harian. */
    var HT = P.hari_tren || ((P.laporan_harian || {}).hari_tren) || {};
    var HTP = HT.pembanding || {};
    var cHT = card("Gerbang hari tren",
      HT.n ? HT.n + " entry dinaikkan" + (HT.jendela ? " \u00b7 " + HT.jendela : "")
           : "belum menaikkan ukuran");
    /* 22 Nov (permintaan user) — tabel gerbang hari tren tadinya sempit di
       kolom grid; lebarkan penuh supaya sejajar dengan Postmortem & coach. */
    cHT.className += " lh-card";
    var rHT = function (v) {
      var x = num(v);
      return x == null ? "\u2014" : (x > 0 ? "+" : "") + x.toFixed(2) + "R";
    };
    var csHT = el("div", "lh-chips");
    csHT.appendChild(chip("entry \u00d7 naik", String(HT.n || 0), "warn"));
    csHT.appendChild(chip("tertutup", String(HT.tertutup || 0), "mut"));
    csHT.appendChild(chip("WR", HT.wr == null ? "\u2014" : HT.wr + "%",
      HT.wr == null ? "mut" : (HT.wr >= 50 ? "pos" : "neg")));
    csHT.appendChild(chip("avgR", rHT(HT.avgR),
      (num(HT.avgR) || 0) >= 0 ? "pos" : "neg"));
    if (HTP.n) {
      csHT.appendChild(chip("pembanding non-tren",
        "n " + HTP.n + " \u00b7 WR " + (HTP.wr == null ? "\u2014" : HTP.wr + "%")
        + " \u00b7 avgR " + rHT(HTP.avgR),
        (num(HTP.avgR) || 0) >= 0 ? "pos" : "neg"));
    }
    cHT.appendChild(csHT);
    var avgT = num(HT.avgR), avgP = num(HTP.avgR);
    if (!HT.n) {
      cHT.appendChild(el("p", "def-note mut",
        "Gerbang hanya menaikkan ukuran saat kanal, arah, skor, dan breadth "
        + "cocok dengan klaster terbaik \u2014 belum terjadi dalam "
        + (HT.jendela || "30hr") + " terakhir."));
    } else if (avgT != null && avgP != null && (HTP.n || 0) >= 5) {
      var selisih = avgT - avgP;
      cHT.appendChild(el("p", "def-note " + (selisih > 0 ? "pos" : "neg"),
        (selisih > 0
          ? "Menaikkan ukuran SELARAS hasil: " + rHT(avgT) + " vs " + rHT(avgP)
            + " pada trade non-tren hari yang sama (" + selisih.toFixed(2) + "R/entry lebih baik)."
          : "Menaikkan ukuran TIDAK terbukti: " + rHT(avgT) + " vs " + rHT(avgP)
            + " pada trade non-tren hari yang sama (" + selisih.toFixed(2) + "R/entry lebih buruk) \u2014 pertimbangkan turunkan HARI_TREN_QTY_MULT.")));
    } else if (avgT != null) {
      cHT.appendChild(el("p", "def-note mut",
        "Belum ada pembanding non-tren yang cukup di hari yang sama; angka ini "
        + "belum bisa menyimpulkan apa pun."));
    }
    var LK = HT.langkah || [];
    if (LK.length) {
      var twHT = el("div", "tw");
      table(twHT, [
        { h: "waktu WIB", c: function (x) { return txt(String(x.waktu || "").slice(5), "dim"); } },
        { h: "pair", c: function (x) { return txt(x.sym, "st"); } },
        { h: "kanal", c: function (x) { return txt(String(x.kanal || "\u2014").toUpperCase(), "dim"); } },
        { h: "arah", c: function (x) { return side(x.dir === "long" ? "long" : "short"); } },
        { h: "\u00d7", n: 1, c: function (x) { return txt(x.faktor == null ? "\u2014" : "\u00d7" + (+x.faktor).toFixed(2), "n dim"); } },
        { h: "R", n: 1, c: function (x) {
            var v = num(x.r);
            return txt(v == null ? "\u2014" : (v > 0 ? "+" : "") + v.toFixed(2),
                       "n " + (v == null ? "dim" : v > 0 ? "pos" : "neg"));
          } },
        { h: "status", c: function (x) {
            return pill(x.status === "tertutup" ? "tutup" : "terbuka",
                        x.status === "tertutup" ? "mut" : "warn");
          } }
      ], LK.slice(0, 12), "belum ada entry");
      cHT.appendChild(twHT);
    }
    cHT.appendChild(el("p", "def-note mut",
      "Dihitung dari journal: buka.hari_tren \u2192 tutup ber-id sama. "
      + "\u00d7 = pengali ukuran yang dipakai saat entry."));

    /* 14 Nov — LAPORAN HARIAN (coach deterministik): hasil hari ini, sinyal
       yang ditahan retest, penolakan dinilai, dan saran. Ditulis sekali sehari
       oleh watcher ke state/laporan_harian.json. */
    var LH = P.laporan_harian || {};
    if (LH.tanggal) {
      /* 17 Nov (permintaan user) — kartu ini dulu menumpuk 7 baris teks + 2
         baris per trade sehingga memanjang ke bawah. Sekarang: kartu lebar
         penuh, KPI + funnel di kiri, RINCIAN TRADE jadi TABEL di kanan. */
      var cH = card("Laporan harian coach", LH.tanggal);
      cH.className += " lh-card";
      var M = LH.metrik || {};
      var wrapH = el("div", "lh-wrap");
      cH.appendChild(wrapH);
      var kiri = el("div", "lh-left");
      wrapH.appendChild(kiri);

      var vR = function (v, desimal) {
        var x = num(v);
        if (x == null) return "\u2014";
        return (x > 0 ? "+" : "") + x.toFixed(desimal == null ? 2 : desimal) + "R";
      };
      var kpi = el("div", "lh-kpi");
      var kt = function (lab, val, cls) {
        var d = el("div", "lh-k");
        d.appendChild(el("span", null, lab));
        d.appendChild(el("b", cls || null, val));
        kpi.appendChild(d);
      };
      kt("equity", M.equity == null ? "\u2014" : "$" + (+M.equity).toFixed(0));
      kt("tutup", M.n_tutup == null ? "\u2014" : String(M.n_tutup));
      kt("total", vR(M.total_r), (num(M.total_r) || 0) >= 0 ? "pos" : "neg");
      kt("WR", M.wr == null ? "\u2014" : M.wr + "%",
        M.wr == null ? null : (M.wr >= 50 ? "pos" : "neg"));
      kt("proses", M.skor_proses == null ? "\u2014" : M.skor_proses + "/100",
        M.skor_proses == null ? null
          : M.skor_proses >= 70 ? "pos" : M.skor_proses >= 45 ? "warn" : "neg");
      kiri.appendChild(kpi);

      var chipsH = el("div", "lh-chips");
      chipsH.appendChild(chip("eksekusi", String(M.n_buka == null ? 0 : M.n_buka), "pos"));
      chipsH.appendChild(chip("tahan retest",
        (M.n_retest == null ? 0 : M.n_retest) + " · "
        + (M.n_lokasi == null ? 0 : M.n_lokasi) + " lokasi", "warn"));
      chipsH.appendChild(chip("ditolak",
        (M.n_tolak == null ? 0 : M.n_tolak) + " · "
        + (M.n_agent == null ? 0 : M.n_agent) + " agent", "mut"));
      chipsH.appendChild(chip("antrean", String(M.antrean == null ? 0 : M.antrean), "mut"));
      /* 17 Nov — trade hasil escape RSI-momen (breakout bervolume). */
      var ES = LH.escape || {};
      if (ES.n) {
        chipsH.appendChild(chip("escape RSI",
          ES.n + " \u00b7 WR " + (ES.wr == null ? "\u2014" : ES.wr + "%")
          + " \u00b7 EV " + (ES.ev == null ? "\u2014"
                            : (ES.ev > 0 ? "+" : "") + (+ES.ev).toFixed(2) + "R"),
          (num(ES.ev) || 0) >= 0 ? "pos" : "neg"));
      }
      if (M.over_risk != null) {
        chipsH.appendChild(chip("risiko berlebih", String(M.over_risk),
          M.over_risk > 0 ? "neg" : "pos"));
      }
      if (M.revenge != null) {
        chipsH.appendChild(chip("revenge", String(M.revenge),
          M.revenge > 0 ? "neg" : "pos"));
      }
      if (M.slip_bps != null) {
        chipsH.appendChild(chip("slip", num(M.slip_bps).toFixed(2) + " bps",
          (num(M.slip_bps) || 0) < -8 ? "neg" : "mut"));
      }
      chipsH.appendChild(chip("penolakan",
        (M.hindari_rugi == null ? 0 : M.hindari_rugi) + " hindari rugi · "
        + (M.peluang_terlewat == null ? 0 : M.peluang_terlewat) + " terlewat", "mut"));
      kiri.appendChild(chipsH);

      var CAT = (M.catatan && M.catatan.length) ? M.catatan : [];
      if (CAT.length) {
        kiri.appendChild(el("p", "lh-cap", "catatan proses"));
        var ulC = el("ul", "lh-list");
        CAT.forEach(function (t) { ulC.appendChild(el("li", null, String(t))); });
        kiri.appendChild(ulC);
      }
      if ((LH.saran || []).length) {
        kiri.appendChild(el("p", "lh-cap", "saran"));
        var ulS = el("ul", "lh-list");
        (LH.saran || []).forEach(function (t) { ulS.appendChild(el("li", null, String(t))); });
        kiri.appendChild(ulS);
      }
      if (LH.kesimpulan) {
        var kb = el("div", "lh-box");
        kb.appendChild(el("b", null, "kesimpulan "));
        kb.appendChild(document.createTextNode(String(LH.kesimpulan)));
        kiri.appendChild(kb);
      }

      /* kanan: tabel rincian trade. Alasan deterministik masuk tooltip supaya
         tabel tetap ringkas; label disingkat TP/FP supaya kolomnya sempit. */
      var kanan = el("div", "lh-right");
      wrapH.appendChild(kanan);
      var TR = LH.trade || [];
      kanan.appendChild(el("p", "lh-cap",
        "rincian trade" + (TR.length ? " \u00b7 " + TR.length : "")));
      var NAMA = { TRUE_POSITIVE: "TP", FALSE_POSITIVE: "FP",
                   NEUTRAL: "NEUTRAL", REGIME_MISMATCH: "REGIME" };
      if (!TR.length) {
        kanan.appendChild(el("p", "def-note", "Belum ada trade tertutup hari ini."));
      } else {
        var twH = el("div", "tw lh-tw");
        var tbl = el("table", "lh-tab");
        var thead = el("thead"), trh = el("tr");
        [["jam", 0], ["pair", 0], ["kanal", 0], ["arah", 0], ["R", 1], ["label", 0]]
          .forEach(function (c) {
            var th = el("th", null, c[0]);
            if (c[1]) th.style.textAlign = "right";
            trh.appendChild(th);
          });
        thead.appendChild(trh);
        tbl.appendChild(thead);
        var tbody = el("tbody");
        TR.forEach(function (t) {
          var rv = num(t.r); if (rv == null) rv = 0;
          var tr = el("tr");
          tr.appendChild(txt(t.jam || "\u2014", "st"));
          var tdS = el("td", "sym"); tdS.textContent = t.sym || "\u2014";
          tr.appendChild(tdS);
          tr.appendChild(txt(String(t.kanal || "\u2014").toUpperCase(), "st"));
          var tdD = el("td");
          tdD.appendChild(el("span", "side " + (t.dir === "long" ? "long" : "short"),
            t.dir === "long" ? "long" : "short"));
          tr.appendChild(tdD);
          var tdR = el("td", "n " + (rv > 0 ? "pos" : rv < 0 ? "neg" : "dim"));
          tdR.textContent = (rv > 0 ? "+" : "") + rv.toFixed(2);
          tr.appendChild(tdR);
          var tdL = el("td");
          var lbl = String(t.label || "");
          var lcls = lbl === "TRUE_POSITIVE" ? "pos" : lbl === "NEUTRAL" ? "warn" : "neg";
          var chipL = el("span", "bc-chip " + lcls, NAMA[lbl] || lbl);
          chipL.title = lbl + (t.alasan ? "\n" + t.alasan : "");
          tdL.appendChild(chipL);
          tr.appendChild(tdL);
          tbody.appendChild(tr);
        });
        tbl.appendChild(tbody);
        twH.appendChild(tbl);
        kanan.appendChild(twH);
        kanan.appendChild(el("p", "def-note mut",
          "TP = sinyal & eksekusi terbukti \u00b7 FP = sinyal/setup salah \u00b7 "
          + "arahkan kursor ke label untuk alasan lengkap."));
      }
      if ((LH.evaluasi || []).length) {
        var ulE = el("ul", "lh-eval");
        (LH.evaluasi || []).forEach(function (e) { ulE.appendChild(el("li", null, String(e))); });
        kanan.appendChild(ulE);
      }
      kanan.appendChild(el("p", "def-note mut",
        "Dihitung sekali sehari dari journal \u2014 tanpa LLM."));
    }

    /* 17 Nov (permintaan user) — EVALUASI HARIAN AGENT (00:00 WIB): semua sinyal
       hari itu dinilai terhadap target/SL-nya, termasuk pump/crash, arah balik,
       komposisi fitur menang/kalah, dan ilmu yang masuk harness.
       Sumber state/riset_agent.json + state/ilmu_evaluasi.json. */
    var EVH = P.evaluasi || {};
    if (EVH.tanggal) {
      var cE2 = card("Evaluasi harian agent",
        EVH.tanggal + " \u00b7 " + (EVH.n_dinilai == null ? 0 : EVH.n_dinilai)
        + " sinyal dinilai");
      var kE2 = el("div", "lh-chips");
      kE2.appendChild(chip("sinyal", String(EVH.n_sinyal == null ? 0 : EVH.n_sinyal), "mut"));
      kE2.appendChild(chip("win", String(EVH.n_win == null ? 0 : EVH.n_win), "pos"));
      kE2.appendChild(chip("loss", String(EVH.n_loss == null ? 0 : EVH.n_loss), "neg"));
      kE2.appendChild(chip("flip lebih baik", String(EVH.n_flip == null ? 0 : EVH.n_flip), "warn"));
      kE2.appendChild(chip("pump", String(EVH.n_pump == null ? 0 : EVH.n_pump), "mut"));
      kE2.appendChild(chip("crash", String(EVH.n_crash == null ? 0 : EVH.n_crash), "mut"));
      cE2.appendChild(kE2);
      var SE = EVH.sinyal || [];
      if (SE.length) {
        var twE = el("div", "tw");
        cE2.appendChild(twE);
        table(twE, [
          { h: "jam UTC", c: function (s) {
              return txt(String(s.t || "").slice(11, 16) || "\u2014", "dim"); } },
          { h: "pair", c: function (s) { return txt(s.sym, "st"); } },
          { h: "engine", c: function (s) {
              return txt(String(s.kanal || "\u2014").toUpperCase(), "dim"); } },
          { h: "arah", c: function (s) { return side(s.dir === "long" ? "long" : "short"); } },
          { h: "hasil", c: function (s) {
              var h = String(s.hasil_real || s.hasil || "\u2014");
              return pill(h === "target" ? "TP" : h === "stop" ? "SL"
                          : h === "time" ? "waktu" : h,
                          h === "target" ? "pos" : h === "stop" ? "neg" : "warn"); } },
          { h: "R", n: true, c: function (s) {
              var rv = num(s.r_real); if (rv == null) rv = num(s.r); if (rv == null) rv = 0;
              return txt((rv > 0 ? "+" : "") + rv.toFixed(2),
                         "n " + (rv > 0 ? "pos" : rv < 0 ? "neg" : "dim")); } },
          { h: "catatan", c: function (s) {
              var t = String((s.diagnosa || {}).teks || "\u2014");
              var td = txt(t.length > 48 ? t.slice(0, 48) + "\u2026" : t, "dim");
              td.title = t; return td; } }
        ], SE, "Tidak ada sinyal dinilai.");
      }
      var KM = EVH.komposisi_menang || [], KK = EVH.komposisi_kalah || [];
      if (KM.length || KK.length) {
        var wrE = el("div", "lh-wrap");
        var mkList = function (judul, arr, cls) {
          var d = el("div", "lh-left");
          d.appendChild(el("p", "lh-cap", judul));
          var ul = el("ul", "lh-list");
          (arr || []).forEach(function (x) {
            var ev = num(x.ev) || 0;
            var li = el("li", cls || null,
              String(x.n) + "\u00d7 \u00b7 WR " + x.wr + "% \u00b7 EV "
              + (ev > 0 ? "+" : "") + ev.toFixed(2) + "R \u2014 "
              + String(x.komposisi || ""));
            ul.appendChild(li);
          });
          d.appendChild(ul);
          return d;
        };
        wrE.appendChild(mkList("komposisi menang", KM, "pos"));
        wrE.appendChild(mkList("komposisi kalah", KK, "neg"));
        cE2.appendChild(wrE);
      }
      if ((EVH.ilmu || []).length) {
        cE2.appendChild(el("p", "lh-cap", "ilmu harness (terbaru per kombinasi)"));
        var ulI = el("ul", "lh-list");
        (EVH.ilmu || []).forEach(function (t) {
          ulI.appendChild(el("li", null, String(t)));
        });
        cE2.appendChild(ulI);
      }
      cE2.appendChild(el("p", "def-note mut",
        "Dinilai 00:00 WIB dari journal hari itu (5m Binance, stop didahulukan). "
        + "Temuan jadi konteks agent \u2014 bukan izin entry."));
    }

    /* 16 Nov (permintaan user) — EV PER ATURAN GERBANG: mana aturan yang masih
       layak dipertahankan. Sumber logs/gate_ev.json, dihasilkan
       backtest_lokasi_breakout.py (klines tertutup, tanpa look-ahead). */
    var GE = P.gate_ev || {};
    var GS = GE.set || {};
    if (Object.keys(GS).length) {
      var cG = card("EV per aturan gerbang",
        GE.diperbarui ? "uji " + String(GE.diperbarui).slice(0, 10) : "hasil backtest");
      cG.className += " gev-card";
      var fmtR = function (v) {
        var n = num(v);
        if (n == null) return "\u2014";
        return (n > 0 ? "+" : "") + n.toFixed(3) + "R";
      };
      var selisih = function (A) {
        var a = A.ditahan || {}, b = A.lolos || {};
        if (num(a.ev) == null || num(b.ev) == null) return null;
        return num(a.ev) - num(b.ev);   /* + = yang ditahan lebih baik = aturan merugikan */
      };
      var twG = el("div", "tw gev-tw");
      var tg = el("table", "gev-tab");
      var thG = el("thead"), trg = el("tr");
      [["engine \u00b7 aturan", 0], ["ditahan\nn · EV", 1],
       ["lolos\nn · EV", 1], ["\u0394 EV", 1], ["vonis", 0]].forEach(function (c) {
        var th = el("th", null, c[0]);
        if (c[1]) th.style.textAlign = "right";
        trg.appendChild(th);
      });
      thG.appendChild(trg); tg.appendChild(thG);
      var tbG = el("tbody");
      var chipV = function (v) {
        var t = String(v || "");
        var cls = t.indexOf("MERUGIKAN") >= 0 ? "neg"
                : t.indexOf("BERGUNA") >= 0 ? "pos" : "mut";
        var c = el("span", "bc-chip " + cls,
          t.indexOf("MERUGIKAN") >= 0 ? "merugikan"
          : t.indexOf("BERGUNA") >= 0 ? "berguna"
          : t.indexOf("escape") >= 0 ? "escape" : "\u2014");
        c.title = t || "tidak ada vonis";
        return c;
      };
      Object.keys(GS).forEach(function (kN) {
        var S = GS[kN] || {}, SM = S.semua || {};
        var rg = el("tr", "gev-set" + (S.live_set ? " qk-set-live" : ""));
        var tds = el("td"); tds.colSpan = 2;
        tds.appendChild(el("b", null, kN));
        if (S.badge) {
          var bStr = String(S.badge);
          var bCls = S.live_set ? "qk-badge-live"
                   : bStr.indexOf("ARAH SAJA") >= 0 ? "qk-badge-kompas"
                   : "qk-badge-off";
          tds.appendChild(el("span", "qk-badge-set " + bCls, (S.live_set ? "● " : "") + bStr));
        }
        tds.appendChild(el("span", "mut",
          " \u00b7 " + (SM.n || 0) + " sinyal \u00b7 WR "
          + (SM.wr == null ? "\u2014" : SM.wr + "%")));
        rg.appendChild(tds);
        var tde = el("td", "n"); tde.colSpan = 3;
        tde.appendChild(el("span", "mut", "EV keseluruhan "));
        tde.appendChild(el("b", (num(SM.ev) || 0) >= 0 ? "pos" : "neg", fmtR(SM.ev)));
        rg.appendChild(tde);
        tbG.appendChild(rg);
        (S.aturan || []).forEach(function (A) {
          var tr = el("tr", A.live_aktif === true ? "qk-row-live" : (A.live_aktif === false ? "qk-row-off" : ""));
          var tdN = el("td", "gev-nama");
          tdN.appendChild(document.createTextNode(A.nama || "\u2014"));
          if (A.catatan_live) tdN.title = String(A.catatan_live);
          if (A.live_aktif !== undefined || A.terbaik) {
            var bw = el("span", "qk-badges");
            if (A.live_aktif === true) {
              var mb = String(A.mode_badge || "").toUpperCase();
              if (mb === "HARNESS") bw.appendChild(el("span", "qk-badge-harness", "\u25cf HARNESS"));
              else if (mb === "KONTEKS") bw.appendChild(el("span", "qk-badge-kompas", "\u25cf KONTEKS"));
              else bw.appendChild(el("span", "qk-badge-live", "\u25cf AKTIF LIVE"));
            } else if (A.live_aktif === false) {
              var mb2 = String(A.mode_badge || "").toUpperCase();
              if (mb2 === "KONTEKS") bw.appendChild(el("span", "qk-badge-kompas", "KONTEKS"));
              else bw.appendChild(el("span", "qk-badge-off", "NONAKTIF"));
            }
            if (A.terbaik) bw.appendChild(el("span", "qk-badge-best", A.terbaik_label || "\u2605 TERBAIK"));
            tdN.appendChild(bw);
          }
          tr.appendChild(tdN);
          [A.ditahan, A.lolos].forEach(function (o) {
            var td = el("td", "n");
            if (!o || o.n == null) { td.textContent = "\u2014"; tr.appendChild(td); return; }
            td.appendChild(el("b", (num(o.ev) || 0) >= 0 ? "pos" : "neg", fmtR(o.ev)));
            td.appendChild(el("span", "gev-sub", "n=" + o.n));
            tr.appendChild(td);
          });
          var d = selisih(A);
          var tdD = el("td", "n " + (d == null ? "mut" : d > 0 ? "neg" : d < 0 ? "pos" : "mut"));
          tdD.textContent = d == null ? "\u2014" : (d > 0 ? "+" : "") + d.toFixed(3) + "R";
          tr.appendChild(tdD);
          var tdV = el("td");
          if (A.vonis) tdV.appendChild(chipV(A.vonis));
          else tdV.textContent = "\u2014";
          tr.appendChild(tdV);
          tbG.appendChild(tr);
        });
      });
      tg.appendChild(tbG);
      twG.appendChild(tg);
      cG.appendChild(twG);
      cG.appendChild(el("p", "def-note mut",
        "\u201cditahan\u201d = sinyal yang diblokir aturan. \u0394 EV = EV ditahan \u2212 EV lolos; "
        + "negatif berarti aturan berguna (yang diblokir memang buruk), positif berarti merugikan. "
        + "Untuk baris escape, kolom \u201cditahan\u201d = tetap di dalam pocket. "
        + "Sumber: " + (GE.sumber || "backtest_lokasi_breakout.py, klines tertutup tanpa look-ahead.")));
    }

    /* 23 Nov (permintaan user) — AUDIT JOURNAL: teks alasan/filter yang tidak
       sinkron dengan aturan aktif. Sumber: state/laporan_audit_journal.json,
       ditulis audit_journal.py sekali sehari. Tujuannya supaya teks basi
       (mis. kanal lambat yang masih menyebut breadth) ketahuan tanpa buka log. */
    var AJ = P.audit_journal || {};
    var cAJ = card("Audit journal",
      AJ.dibuat ? String(AJ.dibuat).slice(0, 16).replace("T", " ") + " UTC"
                : "belum pernah jalan");
    cAJ.className += " lh-card";
    /* 26 Nov — badge NEW bila ada temuan pada hari yang belum pernah dibaca.
       Klik badge = tandai sudah dibaca (tersimpan di browser ini). */
    var AJKEY = "qkuk_audit_seen", seen = "";
    try { seen = localStorage.getItem(AJKEY) || ""; } catch (e) { seen = ""; }
    if (AJ.terbaru && AJ.terbaru > seen) {
      var nb = el("span", "op-new", "NEW");
      nb.title = "Ada " + (AJ.n_terbaru || 0) + " temuan baru " + AJ.terbaru
        + ". Klik untuk menandai sudah dibaca.";
      nb.onclick = function () {
        try { localStorage.setItem(AJKEY, AJ.terbaru || ""); } catch (e) {}
        if (typeof botPertahanan === "function") botPertahanan(P);
      };
      cAJ.appendChild(nb);
    }
    if (AJ.kode_terbaru && Object.keys(AJ.kode_terbaru).length) {
      var ring = Object.keys(AJ.kode_terbaru).map(function (k) {
        return k + " " + AJ.kode_terbaru[k];
      }).join(" | ");
      cAJ.appendChild(el("p", "def-note", "temuan " + (AJ.terbaru || "?") + ": " + ring));
    }
    if (!AJ.dipindai) {
      cAJ.appendChild(el("p", "def-note mut",
        AJ.dibuat ? "Tidak ada baris journal di jendela ini."
                  : "Belum ada laporan − jalankan `python audit_journal.py` "
                    + "(atau tunggu slot harian supervisor)."));
    } else {
      var csAJ = el("div", "lh-chips");
      csAJ.appendChild(chip("dipindai", String(AJ.dipindai), "mut"));
      csAJ.appendChild(chip("temuan", String(AJ.temuan || 0),
        (AJ.temuan || 0) ? "warn" : "pos"));
      var pctAJ = AJ.rasio == null ? null : AJ.rasio * 100;
      csAJ.appendChild(chip("porsi", pctAJ == null ? "\u2014" : pctAJ.toFixed(1) + "%",
        pctAJ == null ? "mut" : (pctAJ > 10 ? "warn" : "pos")));
      if (AJ.duplikat) csAJ.appendChild(chip("baris kembar", String(AJ.duplikat), "mut"));
      csAJ.appendChild(chip("jendela", AJ.hari || (AJ.jendela_hari ? AJ.jendela_hari + " hari" : "\u2014"), "mut"));
      cAJ.appendChild(csAJ);

      /* per jenis: apa yang salah dan berapa baris */
      var PK = AJ.per_kode || {};
      var rowsK = Object.keys(PK).map(function (k) {
        var r = PK[k] || {};
        var sim = Object.keys(r.simbol || {}).slice(0, 4).join(", ");
        return { kode: k, label: r.label || k, n: r.n || 0,
                 rentang: r.dari === r.sampai ? (r.dari || "\u2014")
                          : ((r.dari || "?") + " \u2192 " + (r.sampai || "?")),
                 sim: sim || "\u2014" };
      }).sort(function (a, b) { return b.n - a.n; });
      if (rowsK.length) {
        var twAJ = el("div", "tw");
        table(twAJ, [
          { h: "jenis temuan", c: function (x) { return txt(x.label, "st"); } },
          { h: "baris", n: 1, c: function (x) { return txt(String(x.n), "n warn"); } },
          { h: "rentang", c: function (x) { return txt(x.rentang, "dim"); } },
          { h: "simbol terbanyak", c: function (x) { return txt(x.sim, "dim"); } }
        ], rowsK, "tidak ada temuan");
        cAJ.appendChild(twAJ);
      }

      /* per hari: kapan teks basi muncul (hari setelah aturan berubah = drift) */
      var PH = AJ.per_hari || [];
      if (PH.length) {
        var twAH = el("div", "tw");
        table(twAH, [
          { h: "hari WIB", c: function (x) { return txt(x.hari, "st"); } },
          { h: "baris", n: 1, c: function (x) { return txt(String(x.n || 0), "n"); } },
          { h: "rincian", c: function (x) {
              var KD = x.kode || {};
              var s = Object.keys(KD).map(function (k) { return k + " " + KD[k]; }).join(" \u00b7 ");
              return txt(s || "\u2014", "dim");
            } }
        ], PH.slice(0, 14), "belum ada temuan per hari");
        cAJ.appendChild(twAH);
      }
      cAJ.appendChild(el("p", "def-note mut",
        "Baris lama tidak diubah (journal = bukti historis). Temuan di hari-hari "
        + "SETELAH aturan berubah berarti ada jalur yang masih menulis teks lama. "
        + "Sumber: audit_journal.py, offline, tanpa candle."));
    }

    /* 23 Nov (permintaan user) — AUDIT BRACKET BURSA: SL/TP yang benar-benar
       terpasang di bursa vs niat journal. Sumber: state/laporan_bracket.json,
       ditulis bracket_audit.py sekali sehari. Journal tidak bisa menunjukkan
       ini: baris `tutup` BARDUSDT sehat, tapi stop yang menjaga posisi bisa
       jauh lebih rapat dari niatnya. */
    var AB = P.bracket_audit || {};
    var cAB = card("Audit bracket bursa",
      AB.dibuat ? String(AB.dibuat).slice(0, 16).replace("T", " ") + " UTC"
                : "belum pernah jalan");
    cAB.className += " lh-card";
    if (AB.dibuat == null) {
      cAB.appendChild(el("p", "def-note mut",
        "Belum ada laporan − jalankan `python bracket_audit.py` "
        + "(atau tunggu slot harian supervisor)."));
    } else {
      var csAB = el("div", "lh-chips");
      csAB.appendChild(chip("mode", AB.mode || "\u2014", "mut"));
      csAB.appendChild(chip("posisi terbuka", String(AB.n_posisi || 0), "mut"));
      csAB.appendChild(chip("bracket terbaca", String(AB.n_dicek || 0),
        (AB.n_posisi || 0) && (AB.n_dicek || 0) < (AB.n_posisi || 0) ? "warn" : "pos"));
      csAB.appendChild(chip("temuan", String(AB.temuan || 0),
        (AB.temuan || 0) ? "warn" : "pos"));
      if (AB.sumber) csAB.appendChild(chip("sumber", AB.sumber, "mut"));
      cAB.appendChild(csAB);

      /* 23 Nov (permintaan user) — pengingat bila tangkapan sudah basi:
         laporan >24 jam berarti pengintai belum menangkap entry baru, jadi
         angka "0 temuan" di bawah bukan berarti bracket sedang bersih. */
      var umurAB = null;
      if (AB.dibuat) {
        var tAB = Date.parse(AB.dibuat);
        if (!isNaN(tAB)) umurAB = (Date.now() - tAB) / 36e5;
      }
      if (umurAB != null && umurAB > 24) {
        cAB.appendChild(el("p", "def-note warn",
          "Laporan terakhir " + umurAB.toFixed(0) + " jam lalu (>24 jam) — pengintai "
          + "posisi belum menangkap entry baru, jadi angka di bawah bukan "
          + "keadaan saat ini."));
      }

      if (!AB.n_posisi) {
        cAB.appendChild(el("p", "def-note mut",
          "Tidak ada posisi terbuka − tidak ada bracket untuk diaudit. "
          + "Kartu ini hanya bisa menilai posisi yang masih hidup."));
      } else {
        var PKB = AB.per_kode || {};
        var rowsB = Object.keys(PKB).map(function (k) {
          var r = PKB[k] || {};
          var sim = (r.simbol || []).slice(0, 4).join(", ");
          var c0 = (r.contoh || [])[0] || {};
          return { kode: k, label: r.label || k, n: r.n || 0, sim: sim || "\u2014",
                   contoh: (c0.sym || "") + (c0.catatan ? " — " + c0.catatan : "") };
        }).sort(function (a, b) { return b.n - a.n; });
        if (rowsB.length) {
          var twAB = el("div", "tw");
          table(twAB, [
            { h: "jenis temuan", c: function (x) { return txt(x.label, "st"); } },
            { h: "posisi", n: 1, c: function (x) { return txt(String(x.n), "n warn"); } },
            { h: "simbol", c: function (x) { return txt(x.sim, "dim"); } },
            { h: "contoh", c: function (x) { return txt(x.contoh || "\u2014", "dim"); } }
          ], rowsB, "tidak ada temuan");
          cAB.appendChild(twAB);
        } else if (!AB.catatan && !(umurAB != null && umurAB > 24)) {
          /* laporan basi TIDAK boleh menyimpulkan "bersih": posisi yang hidup
             sekarang mungkin belum pernah diaudit sama sekali. */
          cAB.appendChild(el("p", "def-note pos",
            "BERSIH − SL/TP bursa cocok dengan journal pada semua posisi terbuka."));
        }
      }
      if (AB.catatan) {
        cAB.appendChild(el("p", "def-note neg", "Catatan: " + AB.catatan));
      }
      cAB.appendChild(el("p", "def-note mut",
        "`sl_rapat` dan `sl_sisi_salah` paling berbahaya: R jadi tak terdefinisi "
        + "walau journal mencatat SL yang wajar. Sumber: bracket_audit.py, "
        + "membaca posisi + bracket bursa saat laporan ditulis."));
    }

    /* 14 Nov — BERITA & ACARA MAKRO: hanya ditampilkan bila ada acara
       high-impact dekat atau berita kilat yang cukup kuat. Selain itu gate
       tidak mempengaruhi entry sama sekali. */
    var BR = P.berita || {};
    var MB = BR.makro_blokir || {};
    var cB = card("Berita & acara makro",
      BR.on === false ? "nonaktif" : (MB.blok ? "BLOKIR ENTRI" : (BR.acara ? "acara dekat" : "pantau")));
    var lnB = function (l, v, cls) {
      var row = el("div", "def-line");
      row.appendChild(el("span", null, l));
      row.appendChild(el("b", "n " + (cls || ""), v));
      cB.appendChild(row);
    };
    if (MB.blok) {
      lnB("status entri", MB.mode === "fomc_fed" ? "DIBLOKIR (hari FOMC / The Fed)" : "DIBLOKIR (hari rilis makro AS / Fed)", "neg");
      if (MB.selesai_wib) lnB("buka kembali", MB.selesai_wib, "warn");
      var mbAc = MB.acara || [];
      for (var mi = 0; mi < mbAc.length; mi++) {
        lnB("jadwal", (mbAc[mi].judul || "\u2014") + " \u00b7 " + (mbAc[mi].waktu_wib || ""), "warn");
      }
      if (MB.alasan) cB.appendChild(el("p", "def-note", String(MB.alasan).slice(0, 220)));
    }
    if (BR.acara) {
      var mA = num(BR.acara.menit);
      lnB("acara high-impact", BR.acara.judul || "\u2014", "warn");
      lnB("waktu", mA == null ? "\u2014" :
        (mA >= 0 ? "dalam " + mA.toFixed(0) + " mnt" : "lewat " + Math.abs(mA).toFixed(0) + " mnt"),
        "warn");
    }
    if (BR.berita) {
      lnB("berita teratas", BR.berita.arah + " \u00b7 skor " + BR.berita.skor,
        BR.berita.arah === "negatif" ? "neg" : "pos");
      cB.appendChild(el("p", "def-note", String(BR.berita.judul || "").slice(0, 200)));
    } else if (!MB.blok) {
      cB.appendChild(el("p", "def-note mut", "tidak ada berita kuat / acara dekat \u2014 gate berita tidak aktif."));
    }
    if (BR.catatan) cB.appendChild(el("p", "def-note mut", String(BR.catatan).slice(0, 160)));
  }

  /* 14 Nov (permintaan user) — LAPORAN MINGGUAN: cut lama vs aturan tahan baru.
     Sumber: state/laporan_tahan.json (ditulis `run.py laporan-tahan`, dijadwalkan
     tiap Senin oleh publisher loop). Semua angka dari journal, bukan tafsiran. */
  function botLaporanTahan(LT) {
    var host = $("#bot-laporan-tahan");
    if (!host) return;
    host.innerHTML = "";
    if (!LT || !LT.n_tutup) return;
    var h = el("div", "bot-eq-h");
    h.appendChild(el("span", null, "laporan tahan vs cut \u00b7 mingguan"));
    var tgl = String(LT.dibuat || "").slice(0, 10);
    h.appendChild(el("b", null, LT.n_tutup + " trade tertutup" + (tgl ? " \u00b7 " + tgl : "")));
    host.appendChild(h);

    var CU = LT.cut || {}, cs = el("div", "bc-sum");
    var sg = function (v, d) {
      var n = num(v);
      if (n == null) return "\u2014";
      return (n > 0 ? "+" : n < 0 ? "\u2212" : "") + Math.abs(n).toFixed(d == null ? 2 : d);
    };
    var chip = function (l, v, cls) {
      var s = el("span", "bc-chip " + (cls || "mut"));
      s.appendChild(el("b", null, l));
      s.appendChild(el("span", null, v));
      cs.appendChild(s);
      return s;
    };
    chip("cut prematur", CU.n == null ? "\u2014" : CU.n + " trade");
    chip("hasil aktual", sg(CU.r_aktual) + "R", (CU.r_aktual || 0) < 0 ? "neg" : "pos");
    chip("kalau ditahan", sg(CU.r_tahan) + "R", (CU.r_tahan || 0) > 0 ? "pos" : "neg");
    chip("selisih", sg(CU.selisih) + "R", (CU.selisih || 0) > 0 ? "pos" : "neg");
    chip("target tetap kena", (CU.capai_tp == null ? "\u2014" : CU.capai_tp + "/" + (CU.sampel || 0)),
      (CU.capai_tp || 0) > 0 ? "pos" : "mut");
    chip("lanjut \u2265 +1R", (CU.lanjut_1r == null ? "\u2014" : CU.lanjut_1r + "/" + (CU.sampel || 0)),
      (CU.lanjut_1r || 0) > 0 ? "pos" : "mut");
    /* 14 Nov — dampak aturan agent-close baru (≤ -0,8R + momentum ≥8).
       Angka = kandidat cut yang dulu terjadi di atas ambang R; syarat
       momentum belum tersimpan di record lama, jadi ini batas atas. */
    var AB = LT.aturan_baru || {};
    if (AB.n_dicegah != null) {
      chip("aturan baru", "cut \u2264 " + (num(AB.min_r) == null ? "-0,8" : num(AB.min_r).toFixed(1)) + "R"
        + " \u00b7 momen \u2265 " + (AB.skor_lawan == null ? "8" : AB.skor_lawan), "mut");
      chip("cut dicegah", AB.n_dicegah + " trade", AB.n_dicegah > 0 ? "warn" : "mut");
      chip("EV dicegah", sg(AB.selisih_dicegah) + "R",
        (AB.selisih_dicegah || 0) > 0 ? "pos" : "neg");
    }
    host.appendChild(cs);

    var box = el("div", "tw");
    host.appendChild(box);
    table(box, [
      { h: "cara keluar", c: function (r) {
          /* 18 Nov — sebab keluar dibaca apa adanya dari journal (balik_1h,
             balik_15m, time_stop, …). Tanpa peta ini yang tampil nama kunci
             mentah; yang tak dikenal tetap ditampilkan apa adanya. */
          var HT = { "balik_1h": "balik 1H", "balik_15m": "balik 15m",
                     "balik_5m": "balik 5m", "time_stop": "time-stop",
                     "tp": "TP", "sl": "SL", "trail": "trail SL",
                     "agent": "agent tutup", "close_bursa": "ditutup bursa",
                     "partial_tp": "partial TP" };
          var k = String(r.hasil || "");
          return txt(HT[k] || r.hasil, "st");
        } },
      { h: "n", n: true, c: function (r) { return txt(r.n, "n"); } },
      { h: "WR", n: true, c: function (r) { return txt(r.wr == null ? null : r.wr + "%", "n dim"); } },
      { h: "total R", n: true, c: function (r) {
          var v = num(r.r);
          return txt(v == null ? null : (v > 0 ? "+" : "") + v.toFixed(2),
                     "n " + (v == null ? "" : v < 0 ? "neg" : "pos"));
        } },
      { h: "EV", n: true, c: function (r) {
          var v = num(r.ev);
          return txt(v == null ? null : (v > 0 ? "+" : "") + v.toFixed(3) + "R",
                     "n " + (v == null ? "" : v < 0 ? "neg" : "pos"));
        } }
    ], LT.per_hasil || [], "Belum ada trade tertutup.");

    var W = LT.waktu || {}, cap = el("p", "cap");
    cap.textContent = "waktu: median ke +0,5R "
      + (W.med_half == null ? "\u2014" : W.med_half + " mnt (n=" + (W.n_half || 0) + ")")
      + " \u00b7 median ke TP " + (W.med_tp == null ? "\u2014" : W.med_tp + " mnt (n=" + (W.n_tp || 0) + ")")
      + (W.n_tp ? " \u00b7 TP setelah 75 mnt " + (W.lewat_75 || 0) + "/" + W.n_tp : "");
    host.appendChild(cap);
    (LT.kesimpulan || []).forEach(function (s) {
      var p = el("p", "cap");
      p.textContent = "\u2192 " + s;
      host.appendChild(p);
    });
  }

  /* 17 Nov (permintaan user) — ANTREAN AGENT: daftar setup yang SEDANG
     ditunggu bot/harness. Sumber server: bot.antrean (state/pending.json +
     state/signal_status.json). Baris hilang sendiri begitu entry jalan atau
     antreannya kedaluwarsa, jadi tabel ini selalu = yang benar-benar ditunggu. */
  /* 19 Nov (permintaan user) — SKOR REGIME KOMPOSIT 0–100 di tab bot.
     Enam komponen (tren BTC, breadth alt, dominance, funding, drawdown/vol,
     momentum) masing-masing 0–100 lalu ditimbang 25/20/15/15/15/10. Angka
     besar = kondisi mendukung risiko; skor ini juga yang menjadi pengali
     ukuran entry, jadi ditampilkan sebelum posisi & antrean.
     Rincian mentah tiap komponen ada di tooltip baris dan di kartu
     "pertahanan" (tetap ada, tidak diganti). */
  var _rgTanda = null;
  var RG_NAMA = { tren_btc: "tren BTC", breadth_alt: "breadth alt",
                  dominance: "dominance", funding: "funding",
                  drawdown_vol: "drawdown & vol", momentum: "momentum" };
  function _rgKls(v) { return v >= 60 ? "pos" : v >= 40 ? "warn" : "neg"; }
  /* 19 Nov (permintaan user) — KARTU VALIDASI & RISET.
     Isinya hasil dua skill referensi yang dijalankan MANUAL, bukan bagian
     siklus bot:
       • backtest-expert        → menilai MUTU uji strategi (kecukupan sampel,
                                  expectancy, slipage, panjang periode) lalu
                                  memberi vonis deploy/refine/tolak.
       • crypto-regime-analyzer → skor regime 0–100 dari CoinGecko + funding
                                  Binance, pembanding skor regime internal.
     Datanya datang dari logs/skill_ringkas.json (skill_ringkas.py) lewat
     dashboard_data.py; kalau berkasnya belum ada kartunya disembunyikan. */
  function botSkill(S) {
    var host = $("#bot-skill"); if (!host) return;
    host.textContent = "";
    if (!S || (!S.backtest && !S.regime)) { host.hidden = true; return; }
    host.hidden = false;

    var VONIS = {
      DEPLOY: ["siap dipakai", "pos"], REFINE: ["perlu diperbaiki", "mid"],
      ABANDON: ["ditinggalkan", "neg"], REJECT: ["ditolak", "neg"],
      RISK_LIMIT_EXCEEDED: ["lewat batas risiko", "neg"],
      VALIDATION_REQUIRED: ["validasi kurang", "mid"],
      NOT_EVALUABLE: ["sampel belum cukup", "mid"]
    };
    var jam = function (iso) {
      return iso ? String(iso).slice(0, 16).replace("T", " ") : "";
    };

    var wrap = el("div", "skl");
    var head = el("div", "skl-head");
    head.appendChild(el("span", null, "validasi & riset"));
    head.appendChild(el("b", null, "dua skill referensi · dijalankan manual, bukan jalur live"));
    wrap.appendChild(head);

    var grid = el("div", "skl-grid");

    var B = S.backtest;
    if (B) {
      var c1 = el("div", "skl-card");
      c1.appendChild(el("div", "skl-t", "backtest-expert · layak dipercaya atau tidak"));
      var v = VONIS[B.keputusan] || [String(B.keputusan || "—"), "mid"];
      var vb = el("div", "skl-v " + v[1]);
      vb.appendChild(el("b", null, v[0]));
      if (B.mutu != null) vb.appendChild(el("span", null, "mutu " + B.mutu + "/100"));
      c1.appendChild(vb);
      var m = B.masukan || {}, meta = [];
      if (m.trade != null) meta.push(m.trade + " trade");
      if (m.wr != null) meta.push("WR " + m.wr + "%");
      if (m.win != null && m.loss != null) meta.push("win " + m.win + "% / loss " + m.loss + "%");
      if (m.dd != null) meta.push("maxDD " + m.dd + "%");
      if (m.parameter != null) meta.push(m.parameter + " parameter");
      if (m.slippage === false) meta.push("slippage belum diuji");
      c1.appendChild(el("div", "skl-m", meta.join(" · ")));
      var ul = el("ul", "skl-f");
      (B.bendera || []).slice(0, 3).forEach(function (f) {
        ul.appendChild(el("li", f.tingkat === "high" ? "high" : "mid", f.pesan || ""));
      });
      c1.appendChild(ul);
      c1.appendChild(el("div", "skl-s", "berkas " + (B.berkas || "—") +
        (B.waktu ? " · " + jam(B.waktu) : "") +
        " · vonis ini soal metode, bukan soal bot sedang rugi/untung"));
      grid.appendChild(c1);
    }

    var R = S.regime;
    if (R) {
      var c2 = el("div", "skl-card");
      c2.appendChild(el("div", "skl-t", "crypto-regime-analyzer · skor regime independen"));
      var zona = String(R.zona || "").toUpperCase();
      var c2c = zona === "RISK_ON" ? "pos" : zona === "NEUTRAL" ? "mid" : "neg";
      var v2 = el("div", "skl-v " + c2c);
      v2.appendChild(el("b", null, R.skor == null ? "—" : R.skor + " /100"));
      v2.appendChild(el("span", null, zona || "—"));
      c2.appendChild(v2);
      if (R.dalam && R.dalam.skor != null) {
        c2.appendChild(el("div", "skl-m", "pembanding skor internal QKUK: " +
          R.dalam.skor + "/100 " + (R.dalam.label || "")));
      }
      var chips = el("div", "skl-chips");
      (R.komponen || []).forEach(function (k) {
        var ada = k.ada && k.skor != null;
        var chip = el("span", "skl-chip" + (ada ? "" : " off"));
        chip.appendChild(el("i", null, k.nama));
        chip.appendChild(el("b", null, ada ? k.skor : "n/a"));
        if (k.signal) chip.title = k.signal;
        chips.appendChild(chip);
      });
      c2.appendChild(chips);
      c2.appendChild(el("div", "skl-s", "CoinGecko + funding Binance · universe top " +
        (R.universe || "?") + " · " + (R.ada_komponen || "?") + "/" +
        (R.total_komponen || 6) + " komponen" +
        (R.waktu ? " · " + jam(R.waktu) + " UTC" : "")));
      grid.appendChild(c2);
    }

    /* 23 Nov — kartu VALIDASI BACKTEST (purgedcv): PBO/DSR, IC faktor pasar,
       dan meta-labeling. Semua hasil jalankan manual (reports/*.py); kartu ini
       mengukur kejujuran metode, bukan performa harian. */
    var V = S.validasi || {};
    if (V.pbo) {
      var pb = V.pbo;
      var c3 = el("div", "skl-card");
      c3.appendChild(el("div", "skl-t", "PBO varian long · purgedcv (CSCV)"));
      var pcls = pb.pbo <= 0.2 ? "pos" : pb.pbo <= 0.4 ? "mid" : "neg";
      var v3 = el("div", "skl-v " + pcls);
      v3.appendChild(el("b", null, pb.pbo == null ? "—"
        : (pb.pbo * 100).toFixed(1) + "%"));
      v3.appendChild(el("span", null, "peluang juara in-sample jatuh di bawah median OOS"));
      c3.appendChild(v3);
      c3.appendChild(el("div", "skl-m", (pb.n_konfig || "?") + " konfigurasi × "
        + (pb.n_jam || "?") + " jam · " + (pb.n_combos || "?") + " kombinasi CSCV"
        + (pb.slope == null ? "" : " · slope " + (+pb.slope).toFixed(2))));
      /* histogram logit λ: makin banyak di kiri 0, makin sering juara IS gugur */
      var hs = pb.hist || {};
      if ((hs.n || []).length) {
        var maks = Math.max.apply(null, hs.n) || 1;
        var hb = el("div", "pbo-hist");
        hs.n.forEach(function (c, i) {
          var b = el("i");
          b.style.height = Math.round(c / maks * 100) + "%";
          b.title = "logit " + hs.bin[i] + " · " + c + " kombinasi";
          if (hs.bin[i] < 0) b.className = "neg";
          hb.appendChild(b);
        });
        c3.appendChild(hb);
        c3.appendChild(el("div", "skl-s", "histogram logit λ (batang kiri = juara "
          + "in-sample kalah OOS). λ < 0 terjadi pada "
          + Math.round(hs.n.reduce(function (a, c, i) { return a + (hs.bin[i] < 0 ? c : 0); }, 0)
            / (hs.n.reduce(function (a, c) { return a + c; }, 0) || 1) * 100) + "% kombinasi."));
      }
      if ((pb.terbaik || []).length) {
        var lb = el("div", "skl-m", "terbaik: " + pb.terbaik.map(function (t) {
          return t.konfig + " " + (+t.rerata_pct).toFixed(3) + "% (" + t.jam_aktif + " jam)";
        }).join(" · "));
        c3.appendChild(lb);
      }
      var ak = pb.aktif || {};
      if (ak.dsr != null) {
        c3.appendChild(el("div", "skl-f", "konfigurasi aktif " + (ak.label || "") +
          ": SR tahunan " + (+ak.sr).toFixed(1) + " · DSR " + (ak.dsr * 100).toFixed(1) +
          "% (butuh ≥95% untuk dipercaya)"));
      }
      grid.appendChild(c3);
    }
    if (V.ic) {
      var c4 = el("div", "skl-card");
      c4.appendChild(el("div", "skl-t", "IC faktor pasar → return 1–4 jam"));
      var rows = V.ic.hasil || {};
      var tw = el("div", "pbo-ic");
      Object.keys(rows).forEach(function (nm) {
        var r = rows[nm], a = (r["1 jam"] || {}), b = (r["4 jam"] || {});
        var baris = el("div", "pbo-ic-r");
        baris.appendChild(el("span", "k", nm));
        [a, b].forEach(function (q) {
          var ok = q.ic != null && q.ci && q.ci[0] != null
            && ((q.ci[0] > 0 && q.ci[1] > 0) || (q.ci[0] < 0 && q.ci[1] < 0));
          var s = el("span", "v" + (ok ? " nyata" : ""));
          s.textContent = q.ic == null ? "—"
            : (q.ic > 0 ? "+" : "") + q.ic.toFixed(3)
              + (q.ci && q.ci[0] != null
                ? " [" + q.ci[0].toFixed(2) + ", " + q.ci[1].toFixed(2) + "]" : "");
          baris.appendChild(s);
        });
        tw.appendChild(baris);
      });
      c4.appendChild(el("div", "skl-m", "kolom: IC 1 jam · IC 4 jam skala penuh"));
      c4.appendChild(tw);
      c4.appendChild(el("div", "skl-s", "IC time-series (bukan cross-section: breadth "
        + "dan funding itu faktor satu pasar) · tebal = CI 95 % tidak melewati 0 · "
        + (V.ic.n_jam || "?") + " jam"));
      grid.appendChild(c4);
    }
    if (V.meta) {
      var mm = V.meta;
      var c5 = el("div", "skl-card");
      c5.appendChild(el("div", "skl-t", "meta-labeling · saring sinyal atau tidak"));
      var wf = mm.walk_forward || [];
      var lift = mm.wf_lift_pp;
      var okWf = lift > 0 && wf.every(function (r) { return r.wr_30 > r.wr_semua; });
      var v5 = el("div", "skl-v " + (okWf ? "pos" : "neg"));
      v5.appendChild(el("b", null, lift == null ? "—" : (lift > 0 ? "+" : "") + lift + " pp"));
      v5.appendChild(el("span", null, okWf ? "lift walk-forward konsisten"
        : "lift walk-forward TIDAK konsisten — jangan dipakai memblokir entry"));
      c5.appendChild(v5);
      c5.appendChild(el("div", "skl-m", (mm.n || 0) + " sinyal · WR dasar "
        + (mm.dasar_wr == null ? "—" : mm.dasar_wr + "%") + " · AUC OOS "
        + (mm.auc == null ? "—" : mm.auc)));
      if (wf.length) {
        c5.appendChild(el("div", "skl-m", wf.map(function (r) {
          return "F" + r.lipatan + " " + r.wr_semua + "→" + r.wr_30 + "%";
        }).join(" · ")));
      }
      if ((mm.fitur || []).length) {
        c5.appendChild(el("div", "skl-s", "fitur paling berpengaruh: "
          + mm.fitur.slice(0, 5).map(function (f) { return f.nama; }).join(", ")));
      }
      grid.appendChild(c5);
    }

    wrap.appendChild(grid);
    wrap.appendChild(el("div", "skl-note",
      "Dijalankan manual di luar siklus bot: tidak ada angka di kartu ini yang " +
      "memblokir entry atau mengubah ukuran posisi. Gunanya menilai METODE " +
      "(kartu kiri) dan jadi pendapat kedua soal regime (kartu kanan)."));
    host.appendChild(wrap);
  }

  function botRegime(P) {
    var host = $("#bot-regime");
    if (!host) return;
    var RG = (P && P.regime) || {};
    if (RG.skor == null) {
      if (_rgTanda !== "kosong") {
        _rgTanda = "kosong";
        host.innerHTML = "";
        var kos = el("div", "rgx rgx-kosong");
        kos.appendChild(el("span", null, "regime kripto · skor komposit 0–100"));
        kos.appendChild(el("b", null, "belum dihitung"));
        kos.appendChild(el("p", "rgx-note",
          "Regime baru terisi setelah satu siklus bot menulis state/regime.json "
          + "(butuh akses Binance + CoinGecko)."));
        host.appendChild(kos);
      }
      return;
    }
    var tanda = [RG.skor, RG.label, RG.faktor_ukuran, RG.dibuat].join("|");
    if (tanda === _rgTanda) return;
    _rgTanda = tanda;

    var skor = Math.max(0, Math.min(100, num(RG.skor) || 0));
    var lab = String(RG.label || "?").toUpperCase();
    var kls = lab === "RISK_ON" ? "on" : lab === "NETRAL" ? "mid" : "off";
    var fak = num(RG.faktor_ukuran);
    host.innerHTML = "";

    var box = el("div", "rgx rgx-v2 " + kls);
    var head = el("div", "rgx-head");
    var hl = el("span", null, "regime kripto · skor komposit 0–100");
    head.appendChild(hl);
    var hRight = el("div", "rgx-meta");
    if (fak != null) {
      hRight.appendChild(el("span", "rgx-mult " + kls, "ukuran ×" + fak.toFixed(2)));
    }
    hRight.appendChild(el("b", null,
      (RG.dibuat ? String(RG.dibuat).slice(11, 16) + " UTC" : "—")
      + (RG.sumber ? " · " + RG.sumber : "")));
    head.appendChild(hRight);
    box.appendChild(head);

    var body = el("div", "rgx-body");
    var dial = el("div", "rgx-dial");
    var ringBox = el("div", "rgx-dial-ring");
    ringBox.appendChild(el("i", "rgx-halo " + kls));

    var NS = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 116 116");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "skor regime " + Math.round(skor) + " dari 100, " + lab);

    /* Outer dashed orbital telemetry ring (continuous gentle spin) */
    var orb = document.createElementNS(NS, "circle");
    orb.setAttribute("cx", "58"); orb.setAttribute("cy", "58"); orb.setAttribute("r", "52");
    orb.setAttribute("class", "rgx-orbit " + kls);
    svg.appendChild(orb);

    /* Inner dial arcs rotated -90° so 0% starts cleanly at 12 o'clock */
    var arcG = document.createElementNS(NS, "g");
    arcG.setAttribute("transform", "rotate(-90 58 58)");
    var lingkar = 2 * Math.PI * 42;
    var bg = document.createElementNS(NS, "circle");
    bg.setAttribute("cx", "58"); bg.setAttribute("cy", "58"); bg.setAttribute("r", "42");
    bg.setAttribute("class", "rgx-ring-bg");
    arcG.appendChild(bg);
    var fg = document.createElementNS(NS, "circle");
    fg.setAttribute("cx", "58"); fg.setAttribute("cy", "58"); fg.setAttribute("r", "42");
    fg.setAttribute("class", "rgx-ring-fg " + kls);
    fg.setAttribute("stroke-dasharray", String(lingkar.toFixed(1)));
    fg.setAttribute("stroke-dashoffset", String(lingkar.toFixed(1)));
    arcG.appendChild(fg);
    svg.appendChild(arcG);
    ringBox.appendChild(svg);

    var tengah = el("div", "rgx-tengah");
    var skorEl = el("b", null, "0");
    tengah.appendChild(skorEl);
    tengah.appendChild(el("span", null, "/100"));
    ringBox.appendChild(tengah);
    dial.appendChild(ringBox);

    var pile = el("span", "rgx-lab " + kls);
    pile.appendChild(el("i", null));
    pile.appendChild(el("span", null, lab));
    dial.appendChild(pile);
    body.appendChild(dial);

    var komp = RG.komponen || {};
    var keys = Object.keys(komp);
    var wrap = el("div", "rgx-komp");
    keys.forEach(function (k, i) {
      var v = komp[k] || {}, s = Math.max(0, Math.min(100, num(v.skor) || 0));
      var rk = _rgKls(s);
      var row = el("div", "rgx-row is-" + rk);
      row.style.animationDelay = (i * 55) + "ms";
      var rowHead = el("div", "rgx-row-h");
      rowHead.appendChild(el("span", "rgx-nm", RG_NAMA[k] || k.replace(/_/g, " ")));
      var bob = num(v.bobot);
      rowHead.appendChild(el("em", "rgx-bb", bob == null ? "" : bob + "%"));
      rowHead.appendChild(el("b", "rgx-v n " + rk, String(Math.round(s))));
      row.appendChild(rowHead);
      var bar = el("span", "rgx-bar");
      var fill = el("i", null);
      fill.className = rk;
      fill.style.width = "0%";
      bar.appendChild(fill);
      row.appendChild(bar);
      row.title = (RG_NAMA[k] || k) + " · skor " + Math.round(s)
        + (bob == null ? "" : " · bobot " + bob + "%")
        + "\n" + JSON.stringify(v.detail || {});
      wrap.appendChild(row);
      setTimeout(function () { fill.style.width = s + "%"; }, 80 + i * 65);
    });
    body.appendChild(wrap);
    box.appendChild(body);

    if (RG.ringkas) box.appendChild(el("p", "rgx-note", RG.ringkas));
    host.appendChild(box);
    var petunjuk = { RISK_ON: "kondisi mendukung risiko — nominal penuh",
                     NETRAL: "campuran — nominal dikecilkan sedikit",
                     RISK_OFF: "defensif — nominal dipotong",
                     PANIK: "panik — nominal dipotong paling dalam" }[lab];
    if (petunjuk && fak != null) {
      box.appendChild(el("p", "rgx-note rgx-dim",
        "ukuran entry ×" + fak.toFixed(2) + " — " + petunjuk + ". Skor tidak pernah memblokir entry, hanya mengecilkan."));
    }
    /* Smooth cubic ease-out count-up + arc sweep (respects reduced-motion) */
    var targetSkor = Math.round(skor);
    var noMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (noMotion) {
      skorEl.textContent = String(targetSkor);
      fg.setAttribute("stroke-dashoffset", String((lingkar * (1 - skor / 100)).toFixed(1)));
    } else {
      setTimeout(function () {
        fg.setAttribute("stroke-dashoffset",
          String((lingkar * (1 - skor / 100)).toFixed(1)));
      }, 45);
      var tStart = null, dur = 820;
      (function tickSkor(ts) {
        if (!tStart) tStart = ts;
        var p = Math.min(1, (ts - tStart) / dur);
        var eased = 1 - Math.pow(1 - p, 3);
        skorEl.textContent = String(Math.round(targetSkor * eased));
        if (p < 1) requestAnimationFrame(tickSkor);
      })(performance.now());
    }
  }

  /* R5 · only show activities explicitly present in the current snapshot. */
  var _rkManualSym=null, _rkPop=null;
  var RK_TAHAP = { siklus: "siklus", analisa: "memindai", menimbang: "menimbang",
                   memutus: "berpikir", eksekusi: "eksekusi", istirahat: "istirahat" };
  function _rkNum(v) {
    var n = num(v);
    if (n == null) return "\u2014";
    return n >= 100 ? n.toFixed(2) : n >= 1 ? n.toFixed(4) : String(+n.toPrecision(4));
  }
  function _rkStat(s) {
    var cls = (s === "Open Posisi" || s === "Dieksekusi") ? "pos"
            : s === "Ditolak" ? "neg" : s === "Dibatalkan" ? "warn" : "mut";
    var t = s === "Open Posisi" ? "open" : s === "Menunggu" ? "antre"
          : s === "Ditolak" ? "ditolak" : s === "Dibatalkan" ? "batal"
          : s === "Selesai" ? "selesai" : s === "Dieksekusi" ? "eksekusi"
          : (s || "pantau").toLowerCase();
    return { t: t, cls: cls };
  }
  function _rkHex(s) {
    var h = 0, t = String(s || "");
    for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0;
    return ("000000" + (h >>> 0).toString(16).toUpperCase()).slice(-6);
  }
  function _rkSvg(tag, at) {
    var n = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (var k in at) if (at.hasOwnProperty(k)) n.setAttribute(k, at[k]);
    return n;
  }
  /* Sparkline 15m dari harga penutupan yang dikirim dashboard_data. */
  function _rkSpark(deret, w, h) {
    if (!deret || deret.length < 4) return null;
    var mn = Math.min.apply(null, deret), mx = Math.max.apply(null, deret);
    var sp = (mx - mn) || 1, n = deret.length;
    var d = "";
    for (var i = 0; i < n; i++) {
      var x = (i / (n - 1)) * w;
      var y = h - 2 - ((deret[i] - mn) / sp) * (h - 4);
      d += (i ? "L" : "M") + x.toFixed(1) + "," + y.toFixed(1);
    }
    var svg = _rkSvg("svg", { "class": "rk-spark " + (deret[n - 1] >= deret[0] ? "up" : "dn"),
                              viewBox: "0 0 " + w + " " + h, preserveAspectRatio: "none",
                              "aria-hidden": "true" });
    svg.appendChild(_rkSvg("path", { d: d }));
    return svg;
  }
  function _rkCd(sisaUntil) {
    var u = num(sisaUntil);
    if (u == null) return null;
    var box = el("div", "rk-cd");
    box.appendChild(el("span", "rk-cd-lbl", "sisa antrean"));
    var t = el("b", "rk-cd-t", "--:--");
    t.setAttribute("data-until", String(u));
    box.appendChild(t);
    var bar = el("div", "rk-cd-bar");
    bar.appendChild(el("i", null));
    box.appendChild(bar);
    return box;
  }
  function _rkHms(u) {
    var sisa = Math.max(0, u - Date.now() / 1000);
    var mm = Math.floor(sisa / 60), ss = Math.floor(sisa % 60);
    return (mm < 10 ? "0" : "") + mm + ":" + (ss < 10 ? "0" : "") + ss;
  }
  function _rkTick() {
    var kini = Date.now() / 1000;
    Array.prototype.forEach.call(document.querySelectorAll("[data-until]"), function (n) {
      var until = parseFloat(n.getAttribute("data-until"));
      if (isNaN(until)) return;
      var sisa = Math.max(0, until - kini);
      if (n.classList.contains("habis")) return;
      var mm = Math.floor(sisa / 60), ss = Math.floor(sisa % 60);
      n.textContent = (mm < 10 ? "0" : "") + mm + ":" + (ss < 10 ? "0" : "") + ss;
      if(mm>=60 && n.closest(".r5-time")){
        n.textContent = Math.floor(mm/60)+"j "+String(mm%60).padStart(2,"0")+"m";
        n.title = "Berakhir "+new Date(until*1000).toLocaleString("id-ID",{timeZone:"Asia/Jakarta"})+" WIB";
      }
      var bar = n.parentNode && n.parentNode.querySelector(".rk-cd-bar i,.r6-clock i");
      if (bar) {
        var total = parseFloat(n.getAttribute("data-total") || "");
        if (!total) { total = Math.max(1, sisa); n.setAttribute("data-total", total); }
        bar.style.width = Math.max(2, Math.min(100, sisa / total * 100)) + "%";
      }
      if (sisa <= 0 && !n.classList.contains("habis")) {
        n.classList.add("habis");
        n.textContent = "jatuh tempo";
        var cd = n.parentNode;
        if (cd) { cd.classList.add("habis"); }
      }
    });
  }
  function _rkTutupPop() {
    if (_rkPop) _rkPop.hidden = true;
  }
  /* Rincian alasan dari snapshot bot. */
  function _rkBukaPop(anchor, r, ambang) {
    if (!_rkPop) {
      _rkPop = el("div", "rk-pop");
      _rkPop.hidden = true;
      document.body.appendChild(_rkPop);
      document.addEventListener("click", function (e) {
        if (!_rkPop || _rkPop.hidden) return;
        if (_rkPop.contains(e.target)) return;
        if (e.target.closest && e.target.closest("[data-rk]")) return;
        _rkTutupPop();
      });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") _rkTutupPop();
      });
    }
    _rkPop.innerHTML = "";
    var c = r.candle || {};
    var h = el("div", "rk-pop-h");
    h.appendChild(el("b", null, String(r.sym || "").replace("USDT", "")));
    h.appendChild(el("span", "rk-pill " + _rkStat(r.status_antre).cls, _rkStat(r.status_antre).t));
    _rkPop.appendChild(h);
    var line = function (k, v, cls) {
      var row = el("div", "rk-pop-r");
      row.appendChild(el("span", null, k));
      row.appendChild(el("b", cls || "", v));
      _rkPop.appendChild(row);
    };
    line("skor", r.skor == null ? "—" : Math.round(num(r.skor)) + " / 100",
         ambang != null && num(r.skor) != null
           ? (num(r.skor) >= ambang ? "pos" : "neg") : "mut");
    line("ambang lolos hari ini", ambang == null ? "belum ada yang lolos" : "≥ " + ambang, "mut");
    if (num(c.ke_sl_pct) != null) line("jarak ke SL", num(c.ke_sl_pct).toFixed(2) + "%", "neg");
    if (num(c.ke_tp_pct) != null) line("jarak ke TP", num(c.ke_tp_pct).toFixed(2) + "%", "pos");
    line("umur pantauan", r.umur == null ? "—" : r.umur + " mnt", "mut");
    line("sinyal terkumpul", (r.n_sinyal || 1) + "×", "mut");
    if (r.alasan) {
      _rkPop.appendChild(el("p", "rk-pop-a", String(r.alasan)));
    } else {
      _rkPop.appendChild(el("p", "rk-pop-a", "belum ada catatan alasan dari bot untuk koin ini."));
    }
    _rkPop.appendChild(el("p", "rk-pop-id", "#" + _rkHex([r.sym, r.kanal, r.dir, r.sejak].join("|"))
      + " · " + String(r.kanal || "?").toUpperCase() + " · " + String(r.dir || "").toUpperCase()));
    _rkPop.hidden = false;
    var b = anchor.getBoundingClientRect();
    var w = Math.min(300, window.innerWidth - 24);
    _rkPop.style.width = w + "px";
    var left = Math.min(Math.max(12, b.left + b.width / 2 - w / 2), window.innerWidth - w - 12);
    var top = b.bottom + 8;
    var hh = _rkPop.offsetHeight || 200;
    if (top + hh > window.innerHeight - 12) top = Math.max(12, b.top - hh - 8);
    _rkPop.style.left = left + "px";
    _rkPop.style.top = top + "px";
  }
  function _r5Symbol(s) { return String(s || "").replace(/USDT$/, ""); }
  function _r5Side(r) {
    var d = String(r.dir || r.dir_antre || "").toLowerCase();
    return d === "long" ? "long" : d === "short" ? "short" : "neutral";
  }
  function _r5Price(r) {
    var a = num((r.candle || {}).harga);
    return a == null ? num((r.arah_pantau || {}).harga) : a;
  }
  function _r5Score(r) {
    var a = num(r.skor);
    return a == null ? "—" : String(+a.toFixed(1));
  }
  function _r5PairRows(B) {
    var a = (B && B.antrean) || {}, byKey = Object.create(null);
    (a.baris || []).forEach(function (r) {
      var key = [r.sym, r.dir, r.kanal].join("|");
      if (!byKey[key]) byKey[key] = r;
    });
    return (a.baris_aktif || []).map(function (r) {
      var prior = byKey[[r.sym, r.dir, r.kanal].join("|")];
      var copy = Object.assign({}, prior || {}, r);
      // Only the actual queue record knows its expiry. Older builds rounded minutes.
      copy.sisa_until = r.sisa_until;
      if (prior && String(prior.sejak) !== String(r.sejak)) {
        copy.candle = r.candle || (prior.candle && {harga: prior.candle.harga});
      }
      return copy;
    });
  }
  function _r5Dial(rows, onSelect, active, history) {
    var svg = _rkSvg("svg", {"class":"r5-dial",viewBox:"0 0 416 340",role:"group","aria-label":"Radar skor kandidat. Skor lebih tinggi berada lebih dekat ke pusat."});
    function draw(tag, attrs, parent, text) {
      var node = _rkSvg(tag, attrs);
      if (text != null) node.textContent = text;
      (parent || svg).appendChild(node);
      return node;
    }
    var cx=208, cy=170;
    var defs=draw("defs",{});
    var gradient=draw("radialGradient",{id:"r5-depth"},defs);
    draw("stop",{offset:0,"stop-color":"#22554c","stop-opacity":.44},gradient);
    draw("stop",{offset:1,"stop-color":"#081b1b","stop-opacity":.15},gradient);
    draw("circle",{cx:cx,cy:cy,r:133,fill:"url(#r5-depth)"});
    [42,70,98,126,133].forEach(function (radius,i) {
      draw("circle",{cx:cx,cy:cy,r:radius,fill:"none",stroke:i===3?"#3d6962":"#23423d","stroke-dasharray":i===2?"2 5":"none"});
    });
    var ticks="",majors="";
    for (var i=0;i<96;i++) {
      var angle = Math.PI*i/48, x=Math.cos(angle), y=Math.sin(angle);
      var from=i%12===0?43:i%4===0?118:123;
      var path="M"+(cx+from*x).toFixed(1)+" "+(cy+from*y).toFixed(1)+"L"+(cx+130*x).toFixed(1)+" "+(cy+130*y).toFixed(1);
      if(i%4===0)majors+=path;else ticks+=path;
    }
    draw("path",{d:ticks,stroke:"#39655e",fill:"none"});
    draw("path",{d:majors,stroke:"#4a8379","stroke-opacity":.5,fill:"none"});
    // R14: sweep is ALWAYS alive (calm emerald in SIAGA, fast cyan twin-sweep in SCAN/ANALISA).
    var sweep=draw("g",{"class":"r5-sweep"+(active?" is-active":""),"aria-hidden":"true"});
    for(var j=0;j<16;j++) {
      draw("path",{d:"M208 170L208 44A126 126 0 0 0 201.4 44.17Z",transform:"rotate("+(-j*3)+" 208 170)",fill:"var(--r13-accent, #64f4cd)","fill-opacity":(active?(16-j)*.011:(16-j)*.006)},sweep);
    }
    draw("path",{d:"M208 170V44",stroke:"var(--r13-accent, #77ffe0)","stroke-opacity":active?.78:.48,"stroke-width":active?1.5:1.1},sweep);
    // R14 targeting beam + moving Agent Scanner Probe/Drone
    var beam=draw("line",{x1:cx,y1:cy,x2:cx,y2:cy,"class":"r14-scan-beam","aria-hidden":"true"});
    var probe=draw("g",{"class":"r14-agent-probe","aria-hidden":"true",transform:"translate("+cx+" "+cy+")"});
    draw("circle",{cx:0,cy:0,r:13,fill:"none",stroke:"var(--r13-accent, #67e8f9)","stroke-width":1.4,"stroke-dasharray":"4 3"},probe);
    draw("circle",{cx:0,cy:0,r:3,fill:"var(--r13-accent, #67e8f9)"},probe);
    var coords=[];
    var sonar=draw("g",{"class":"r13-sonar","aria-hidden":"true"});
    draw("circle",{cx:cx,cy:cy,r:42,"class":"r13-sonar-ring"});
    draw("circle",{cx:cx,cy:cy,r:42,"class":"r13-sonar-ring d2"});
    var busMode=(window.QKUK_BOT_BUS&&window.QKUK_BOT_BUS.mode)||"live";
    var modeLbl={analisa:"SCAN",burst:"BURST",eksekusi:"EXEC",tolak:"VETO",antre:"ANTRE",pump2:"PUMP2",reclaim:"SMC·OB",hold:"HOLD"}[busMode];
    draw("circle",{cx:cx,cy:cy,r:39,fill:"#0a1a18",stroke:"var(--r13-accent, #2d5d52)"});
    draw("text",{x:cx,y:cy-4,"text-anchor":"middle","class":"r5-tally"},null,String(rows.length).padStart(2,"0"));
    draw("text",{x:cx,y:cy+14,"text-anchor":"middle","class":"r5-kind"},null,modeLbl||(active?"DIPINDAI":history?"RIWAYAT":"PANTAU"));
    rows.forEach(function (r,i) {
      var a=(2*Math.PI*i/rows.length)-Math.PI/2, c=Math.cos(a),s=Math.sin(a);
      var score=num(r.skor);
      var ratio=score==null?0:Math.max(0,Math.min(100,score))/100;
      var radius=score==null?126:122-67*ratio;
      var x=cx+radius*c,y=cy+radius*s,tx=cx+145*c,ty=cy+148*s;
      coords.push([x,y,r.sym]);
      var g=draw("g",{"class":"r5-target "+_r5Side(r),tabindex:0,role:"button","data-pick":i,"aria-label":r.sym+" · "+_r5Score(r)});
      draw("title",{},g,r.sym+" · "+_r5Side(r)+" · skor "+_r5Score(r));
      draw("path",{d:"M"+x+" "+y+"L"+(cx+137*c)+" "+(cy+137*s),stroke:"currentColor","stroke-width":1,"stroke-opacity":.43},g);
      draw("circle",{cx:x,cy:y,r:17,fill:"transparent"},g);
      draw("circle",{cx:x,cy:y,r:10,fill:"none",stroke:"currentColor","class":"r5-aim"},g);
      draw("circle",{cx:x,cy:y,r:14,fill:"none",stroke:"currentColor","class":"r13-lock-ring"},g);
      draw("circle",{cx:x,cy:y,r:5,fill:score==null?"#0a1918":"currentColor",stroke:"currentColor"},g);
      var label=_r5Symbol(r.sym);
      draw("text",{x:tx,y:ty+4,"text-anchor":Math.abs(c)<.15?"middle":c>0?"start":"end"},g,label.length>7?label.slice(0,6)+"…":label);
      g.addEventListener("click",function(){onSelect(i);});
      g.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();onSelect(i);}});
    });
    svg._r14SetProbe=function(idx){
      if(!coords.length)return;
      var pt=coords[idx%coords.length];
      beam.setAttribute("x2",pt[0].toFixed(1));
      beam.setAttribute("y2",pt[1].toFixed(1));
      probe.setAttribute("transform","translate("+pt[0].toFixed(1)+" "+pt[1].toFixed(1)+")");
      Array.prototype.forEach.call(svg.querySelectorAll(".r5-target"),function(n){
        n.classList.toggle("is-scanning",Number(n.getAttribute("data-pick"))===idx);
      });
      return pt[2];
    };
    if(coords.length)svg._r14SetProbe(0);
    return svg;
  }

  // Closed candles only. Nine fixed references, distinct from live breadth.
  function _marketRibbon(host,B) {
    var p=((B||{}).backtest_agent||{}).market_turn;
    if(!p)return;
    var strip=el("section","r6-market");
    strip.setAttribute("aria-label","Momentum dari candle tertutup");
    host.appendChild(strip);
    var title=el("div","r6-caption"), at=p.at?new Date(p.at).toLocaleTimeString("id-ID",{timeZone:"Asia/Jakarta",hour:"2-digit",minute:"2-digit"}):"";
    title.appendChild(el("b",null,"Breadth · 9 alt"));
    title.appendChild(el("span",null,at?at+" WIB":"Belum tersedia"));
    strip.appendChild(title);
    if(!p.ready || !p.at || Math.abs(Date.now()-p.at)>600000){
      strip.appendChild(el("p","r6-wait",p.ready?"Snapshot sudah lama. Menunggu candle terkini.":"Menunggu data lengkap"+(p.complete==null?"":" · "+p.complete+"/13 kontrak siap")));
      return;
    }
    var ladder=el("div","r6-ladder");
    ["15m","30m","1j","4j"].forEach(function(label,i){
      var row=el("div","r6-vote"),up=p.up[i],down=p.down[i];
      row.appendChild(el("span",null,label));
      var bar=el("div","r6-breadth");
      bar.setAttribute("aria-hidden","true");
      for(var a=0;a<9;a++)bar.appendChild(el("i",a<up?"rise":a>=9-down?"fall":""));
      row.appendChild(bar);
      var count=el("b",null,up+"/9");
      row.title=label+" · "+up+" naik · "+down+" turun · "+(9-up-down)+" datar";
      row.setAttribute("aria-label",row.title);
      row.appendChild(count);ladder.appendChild(row);
    });
    strip.appendChild(ladder);
    var coins=el("div","r6-coins");
    ["BTC","HYPE","DOT","FET"].forEach(function(name){
      var val=(p.returns[name]||[])[2],item=el("div");
      item.appendChild(el("b",null,name));
      item.appendChild(el("span",val>0?"pos":val<0?"neg":"",val==null?"—":(val>0?"+":"")+val.toFixed(2)+"%"));
      coins.appendChild(item);
    });
    strip.appendChild(coins);
    var hint=el("p","r6-context","Jumlah alt naik dan perubahan harga 1j. Panel tetap ini terpisah dari breadth dinamis 20 pair.");
    var detail=el("a",null,"Uji reversal ↗");
    detail.href="#bt-agent";
    hint.appendChild(detail);
    strip.appendChild(hint);
  }

  function _queueFlow(host,rows){
    var flow=el("div","r6-flow"), buy=0,sell=0,next=null;
    rows.forEach(function(q){
      var side=_r5Side(q),expiry=num(q.sisa_until);
      if(side==="long")buy++;
      if(side==="short")sell++;
      if(expiry && expiry>Date.now()/1000 && (!next||expiry<next.sisa_until))next=q;
    });
    flow.appendChild(el("b","pos",buy+" long"));
    var track=el("div","r6-stream");
    track.setAttribute("aria-hidden","true");
    ["rise","neutral","fall"].forEach(function(cls,i){
      var n=[buy,rows.length-buy-sell,sell][i];
      if(n){var mark=el("i",cls);mark.style.flexGrow=n;track.appendChild(mark);}
    });
    flow.appendChild(track);
    flow.appendChild(el("b","neg",sell+" short"));
    if(next) {
      var jump=el("button","r5-link","Terdekat · "+_r5Symbol(next.sym)+" · "+new Date(next.sisa_until*1000).toLocaleTimeString("id-ID",{timeZone:"Asia/Jakarta",hour:"2-digit",minute:"2-digit"})+" WIB ↓");
      jump.type="button";
      jump.onclick=function(){
        var node=host.querySelectorAll(".r5-line")[rows.indexOf(next)];
        if(node){node.open=true;node.querySelector("summary").focus();}
      };
      flow.appendChild(jump);
    }
    host.appendChild(flow);
  }

  function botRadar(B) {
    var host = $("#bot-radar");
    if (!host) return;
    var F=((B && B.ai)||{}).fokus||{}, A=(B&&B.antrean)||{};
    var rows=A.baris||[], pending=_r5PairRows(B);
    var stage=String(F.tahap||"").toLowerCase(), epoch = typeof DATA==="object" && DATA ? num(DATA.epoch) : null;
    var stale=!epoch || Date.now()/1000-epoch>240;
    var active=!!F.aktif && (num(F.umur_s)||0)<=240 && stage!=="istirahat" && !stale;
    var listed=[], bySym=Object.create(null), all=[];
    pending.concat(rows).forEach(function(r){
      if(!r.sym || bySym[r.sym])return;
      bySym[r.sym]=r;
      all.push(r);
    });
    if(active) {
      [F.sym].concat(Array.isArray(F.syms)?F.syms:[]).forEach(function(s){
        if(!s || listed.some(function(q){return q.sym===s;}))return;
        var r=bySym[s]||{sym:s};
        if (s===F.sym && (F.kanal || F.dir)) {
          r=pending.concat(rows).find(function(q){return q.sym===s && (!F.kanal||q.kanal===F.kanal) && (!F.dir||q.dir===F.dir);}) || {sym:s,kanal:F.kanal,dir:F.dir};
        }
        listed.push(r);
      });
    }
    active=active && listed.length>0;
    var pendingSymbols=new Set(pending.map(function(q){return q.sym;}));
    var pool=active?listed:pending.length?all.filter(function(q){return pendingSymbols.has(q.sym);}):all;
    var visible=pool.slice(0,8), extra=all.filter(function(q){return !visible.some(function(x){return x.sym===q.sym;});});
    if (listed.length>8)extra=listed.slice(8).concat(extra.filter(function(q){return !listed.some(function(x){return x.sym===q.sym;});}));
    var index=visible.findIndex(function(q){return q.sym===_rkManualSym;});
    if(index<0){index=0;_rkManualSym=null;}
    if (window.__r14ProbeTimer) { clearInterval(window.__r14ProbeTimer); window.__r14ProbeTimer = null; }
    var previous=host.querySelector(".r5-extras[open]");
    _rkTutupPop();
    host.textContent="";
    host.className="r5-radar";
    var curModeR=(window.QKUK_BOT_BUS&&window.QKUK_BOT_BUS.mode)||"live";
    host.setAttribute("data-bot-mode", curModeR);
    var head=el("div","r5-heading");
    var title=el("div");
    title.appendChild(el("span","r5-kicker","RADAR AGENT"));
    title.appendChild(el("h3",null,active?(RK_TAHAP[stage]||"Meninjau")+" "+listed.length+" pair":stale?"Snapshot terakhir":"Menunggu siklus berikutnya"));
    head.appendChild(title);
    var detail=el("div","r5-meta");
    var mark=el("span",active?"is-live":"",active?"AKTIF":stale?"DATA LAMA":"SIAGA");
    detail.appendChild(mark);
    if (active && num(F.workers)>0)detail.appendChild(el("span",null,F.workers+" pekerja"+(F.cluster?" · cluster":"")));
    if(epoch)detail.appendChild(el("time",null,new Date(epoch*1000).toLocaleTimeString("id-ID",{timeZone:"Asia/Jakarta",hour:"2-digit",minute:"2-digit"})+" WIB"));
    head.appendChild(detail);host.appendChild(head);
    _marketRibbon(host,B);
    // R14: animated Agent Pipeline Stage Progression Bar synced with QKUK_BOT_BUS & Tata Surya 14.
    var stageBar=el("div","r14-stage-bar");
    var stageTrack=el("div","r14-stage-track");
    var stageIdxMap={live:0,analisa:1,burst:1,reclaim:1,pump2:1,antre:2,hold:2,eksekusi:3,tolak:3};
    var sIdx=stageIdxMap[curModeR]!=null?stageIdxMap[curModeR]:0;
    stageBar.setAttribute("data-stage",String(sIdx));
    var runner=el("span","r14-agent-runner");
    runner.setAttribute("aria-hidden","true");
    stageTrack.appendChild(runner);
    ["1. SCAN","2. ANALISA MTF","3. HARNESS AI",curModeR==="tolak"?"4. TOLAK":"4. EKSEKUSI"].forEach(function(lbl,si){
      var stBtn=el("span","r14-stage"+(si===sIdx?" on":si<sIdx?" pass":""),lbl);
      stBtn.setAttribute("data-stage-i",String(si));
      stageTrack.appendChild(stBtn);
    });
    stageBar.appendChild(stageTrack);
    var quickPills=el("div","r14-quick-modes");
    [["live","LIVE"],["analisa","SCAN"],["eksekusi","EKSEKUSI"],["tolak","TOLAK"],["reclaim","SMC·OB"]].forEach(function(p){
      var qb=el("button","r14-qbtn m-"+p[0]+(curModeR===p[0]?" on":""),p[1]);
      qb.type="button";
      qb.setAttribute("data-r14-mode",p[0]);
      qb.onclick=function(){if(window.QKUK_BOT_BUS)window.QKUK_BOT_BUS.setMode(p[0],"radar");};
      quickPills.appendChild(qb);
    });
    stageBar.appendChild(quickPills);
    host.appendChild(stageBar);
    var body=el("div","r5-body"), tracks=el("div","r5-tracks"), focus=el("section","r5-focus");
    focus.setAttribute("aria-live","polite");
    var action = active ? (F.catatan||("Tahap "+(RK_TAHAP[stage]||"analisis"))) : pending.length ? "Menunggu konfirmasi dari "+pending.length+" setup" : "Belum ada pantauan aktif";
    var ambang=num((A.gate||{}).ambang);
    function choose(i,automatic) {
      var q=visible[i];
      if(!q)return;
      if(!automatic)_rkManualSym=q.sym;
      Array.prototype.forEach.call(body.querySelectorAll("[data-pick]"),function(n){
        var selected=Number(n.dataset.pick)===i;
        n.classList.toggle("selected",selected);n.setAttribute("aria-pressed",String(selected));
      });
      focus.textContent="";
      var side=_r5Side(q), c=q.candle||{}, price=_r5Price(q);
      var kicker=active?(F.sym===q.sym?"Fokus agent":"Dalam kelompok aktif"):pending.length?"Dalam antrean":"Riwayat terakhir";
      focus.appendChild(el("span","r5-kicker",kicker));
      var name=el("div","r5-name "+side);
      name.appendChild(el("strong",null,_r5Symbol(q.sym)));
      name.appendChild(el("span",null,side==="neutral"?"":side.toUpperCase()));
      focus.appendChild(name);
      focus.appendChild(el("p","r5-engine",namaEngine(q.kanal)||"Kanal belum dilaporkan"));
      var spark=_rkSpark(q.spark,260,48);
      var priceRow=el("div","r5-price");
      priceRow.appendChild(el("b",null,price==null?"—":_rkNum(price)));
      var pct=num(c.chg_pct);
      if(pct!=null)priceRow.appendChild(el("span",pct<0?"neg":"pos",(pct>0?"+":"")+pct.toFixed(2)+"%"));
      focus.appendChild(priceRow);
      if(spark)focus.appendChild(spark);
      var nums=el("dl","r5-values");
      [["Skor",_r5Score(q)],["Entry",_rkNum(q.entry)],["SL",_rkNum(q.sl)],["TP",_rkNum(q.tp)]].forEach(function(p){var v=el("div");v.appendChild(el("dt",null,p[0]));v.appendChild(el("dd",null,p[1]));nums.appendChild(v);});
      focus.appendChild(nums);
      var note=el("p","r5-note",q.alasan||action);
      note.title=note.textContent;focus.appendChild(note);
      var see=el("button","r5-link","Lihat rincian ↗");
      see.type="button";see.setAttribute("data-rk",q.sym);
      see.onclick=function(){_rkBukaPop(see,q,ambang);};focus.appendChild(see);
      var orb=el("button","r5-link r13-focus-btn","Fokus di Tata Surya ↗");
      orb.type="button";
      orb.onclick=function(){
        if(window.QKUK_BOT_BUS)window.QKUK_BOT_BUS.focusCoin(q.sym,side,"radar");
        var dEl=document.getElementById("bot-agent-3d");
        if(dEl&&dEl.scrollIntoView)dEl.scrollIntoView({behavior:"smooth",block:"nearest"});
      };
      focus.appendChild(orb);
      if(!automatic&&window.QKUK_BOT_BUS)window.QKUK_BOT_BUS.focusCoin(q.sym,side,"radar");
      if(num(q.sisa_until)>0)focus.appendChild(_rkCd(q.sisa_until));
      _rkTick();
    }
    var plot=el("div","r5-plot");
    var dialSvg=_r5Dial(visible,choose,active,!pending.length);
    plot.appendChild(dialSvg);
    plot.appendChild(el("p","r5-legend","Makin dekat pusat, makin tinggi skor. Lingkaran kosong berarti skor belum tersedia."));
    body.appendChild(plot);body.appendChild(focus);
    var banner=el("div","r5-batch");
    banner.appendChild(el("span","r5-kicker",active?"Sedang diproses":pending.length?"Pantauan":"Riwayat"));
    banner.appendChild(el("span",null,"SKOR"));
    tracks.appendChild(banner);
    visible.forEach(function(q,i){
      var b=el("button","r5-track "+_r5Side(q));
      b.type="button";b.dataset.pick=i;
      b.appendChild(el("span","r5-rank",String(i+1).padStart(2,"0")));
      b.appendChild(el("b",null,_r5Symbol(q.sym)));
      b.appendChild(el("small",null,_r5Side(q)==="neutral"?"—":_r5Side(q).toUpperCase()));
      b.appendChild(_rkSpark(q.spark,84,23)||el("span"));
      b.appendChild(el("strong",null,_r5Score(q)));
      b.onclick=function(){choose(i);};
      tracks.appendChild(b);
    });
    body.appendChild(tracks);
    if (visible.length){
      host.appendChild(body);
      choose(index,true);
      var probeIdx=index;
      function syncScanHighlight(i){
        var sym=dialSvg._r14SetProbe?dialSvg._r14SetProbe(i):null;
        Array.prototype.forEach.call(tracks.querySelectorAll(".r5-track"),function(btn){
          btn.classList.toggle("is-scanning",Number(btn.dataset.pick)===i);
        });
        Array.prototype.forEach.call(document.querySelectorAll("#bot-antrean .r5-line"),function(ln){
          ln.classList.toggle("is-scanning",!!sym && ln.getAttribute("data-sym")===sym);
        });
      }
      syncScanHighlight(probeIdx);
      var reduced=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if(!reduced && visible.length>1){
        window.__r14ProbeTimer=setInterval(function(){
          if(!document.body.contains(dialSvg)){clearInterval(window.__r14ProbeTimer);window.__r14ProbeTimer=null;return;}
          if(_rkManualSym)return;
          probeIdx=(probeIdx+1)%visible.length;
          syncScanHighlight(probeIdx);
        },2400);
      }
    }
    else host.appendChild(el("p","r5-empty","Belum ada kandidat yang dilaporkan."));
    var foot=el("div","r5-foot");
    foot.appendChild(el("span",null,action));
    if(ambang!=null)foot.appendChild(el("span",null,"Skor terendah lolos hari ini "+ambang));
    host.appendChild(foot);
    if(extra.length){
      var more=el("details","r5-extras");
      more.open=!!previous;
      more.appendChild(el("summary",null,"Pair lain dalam pantauan dan riwayat · "+extra.length));
      var list=el("div","r5-more-list");
      extra.forEach(function(q){
        var b=el("button","r5-link "+_r5Side(q),_r5Symbol(q.sym)+" · "+_rkStat(q.status_antre).t);
        b.type="button";b.setAttribute("data-rk",q.sym);
        b.onclick=function(){_rkBukaPop(b,q,ambang);};list.appendChild(b);
      });
      more.appendChild(list);host.appendChild(more);
    }
  }

  var _ANTRE_UI = { q: "", f: "all" };
  var _PUMP2_UI = { q: "", f: "all" };
  var _TIER_S_KANAL = { wlob: 1, ob4h: 1, ob2h: 1, "2h": 1, wl2h: 1, ob: 1, amd: 1, smc4h: 1, smc_sweep: 1, wyckoff_reclaim: 1 };
  function _isTierSKanal(k) { return !!_TIER_S_KANAL[String(k || "").toLowerCase()]; }
  function _mkMtfLeds(aligned, avail, obCount, isShort) {
    var av = Math.max(0, Math.min(5, num(avail) != null ? Math.round(num(avail)) : 5));
    var al = Math.max(0, Math.min(av, num(aligned) != null ? Math.round(num(aligned)) : 0));
    var tfs = ["5m", "15m", "1h", "2h", "4h"];
    var row = el("div", "qk-mtf-row");
    row.appendChild(el("span", "qk-mtf-lbl", "MTF"));
    var leds = el("span", "qk-mtf-leds");
    tfs.forEach(function (tf, i) {
      var cls = i >= av ? "na" : (i < al ? ("on" + (isShort ? " short" : "")) : "off");
      var d = el("i", "qk-led " + cls);
      d.title = tf + ": " + (i >= av ? "belum tersedia" : (i < al ? "searah EMA50" : "belum searah"));
      leds.appendChild(d);
    });
    row.appendChild(leds);
    var txt = "E50 " + al + "/" + av + (obCount != null ? (" · OB " + obCount) : "");
    row.appendChild(el("span", "qk-mtf-txt", txt));
    row.title = "Konfluensi EMA50 multi-timeframe (" + al + "/" + av + " TF)" + (obCount != null ? " · Order Block aktif: " + obCount : "");
    return row;
  }
  function _mkSmcStepper(stage, verdict) {
    var st = Math.max(0, Math.min(7, num(stage) != null ? Math.round(num(stage)) : 0));
    var names = ["BOS", "IND", "LIQ", "OB", "SWP", "STR", "OK"];
    var row = el("div", "qk-smc-row");
    var bar = el("div", "qk-smc-step");
    bar.setAttribute("role", "img");
    bar.setAttribute("aria-label", "SMC 7-tahap " + st + " dari 7");
    names.forEach(function (nm, i) {
      var seg = el("i", "qk-smc-seg" + (st >= 7 ? " full" : (st >= i + 1 ? " on" : "")));
      seg.title = (i + 1) + ". " + nm;
      bar.appendChild(seg);
    });
    row.appendChild(bar);
    row.appendChild(el("span", "qk-smc-txt", "SMC " + st + "/7"));
    row.title = "Alur SMC 7-tahap: BOS → IND → LIQ → OB → SWP → STR → OK" + (verdict ? " · " + verdict : "");
    return row;
  }
  function _applyAntreanFilter(host) {
    if (!host) return;
    var q = String(_ANTRE_UI.q || "").trim().toLowerCase();
    var f = _ANTRE_UI.f || "all";
    var lines = host.querySelectorAll(".r5-line[data-sym]");
    var shown = 0, total = lines.length;
    Array.prototype.forEach.call(lines, function (ln) {
      var sym = String(ln.getAttribute("data-sym") || "").toLowerCase();
      var kn = String(ln.getAttribute("data-kanal") || "").toLowerCase();
      var side = String(ln.getAttribute("data-side") || "").toLowerCase();
      var st = String(ln.getAttribute("data-st") || "").toLowerCase();
      var okQ = !q || sym.indexOf(q) >= 0 || kn.indexOf(q) >= 0;
      var okF = f === "all"
        || (f === "ready" && st === "st-ready")
        || (f === "tier_s" && _isTierSKanal(kn))
        || (f === "blocked" && st === "st-blocked")
        || (f === "short" && side === "short")
        || (f === "long" && side === "long");
      var vis = okQ && okF;
      ln.classList.toggle("qk-filt-hide", !vis);
      if (vis) shown++;
    });
    var cnt = host.querySelector(".qk-qtools .qk-qcount");
    if (cnt) cnt.textContent = shown + " / " + total + " tampil";
  }
  function _applyPump2Filter(host) {
    if (!host) return;
    var q = String(_PUMP2_UI.q || "").trim().toLowerCase();
    var f = _PUMP2_UI.f || "all";
    var cards = host.querySelectorAll(".pump2-card[data-sym]");
    var shown = 0, total = cards.length;
    Array.prototype.forEach.call(cards, function (c) {
      var sym = String(c.getAttribute("data-sym") || "").toLowerCase();
      var ready = c.getAttribute("data-ready") === "1";
      var p72 = Number(c.getAttribute("data-p72") || 0);
      var mode = String(c.getAttribute("data-mode") || "");
      var red4h = c.getAttribute("data-red4h") === "1";
      var okQ = !q || sym.indexOf(q) >= 0;
      var okF = f === "all"
        || (f === "ready" && ready)
        || (f === "mode_a" && (mode === "A" || p72 >= 80))
        || (f === "mode_b" && (mode === "B" || p72 >= 100))
        || (f === "red4h" && red4h);
      var vis = okQ && okF;
      c.classList.toggle("qk-filt-hide", !vis);
      if (vis) shown++;
    });
    var cnt = host.querySelector(".pump2-tools .qk-qcount");
    if (cnt) cnt.textContent = shown + " / " + total + " tampil";
  }

  function _r5Timeline(host, rows, hide, expanded, key) {
    if (!rows.length) {
      host.appendChild(el("p","r5-empty","Belum ada setup dalam antrean aktif."));
      return;
    }
    _queueFlow(host,rows);
    var stream=el("div","r5-stream");
    var heading=el("div","r5-stream-head");
    ["Pair · kanal","Harga & jarak entry","Posisi harga","Alasan menunggu","Sisa waktu",""].forEach(function(s){heading.appendChild(el("span",null,s));});
    stream.appendChild(heading);
    rows.forEach(function(q){
      var side=_r5Side(q), reasonLow=String(q.alasan||"").toLowerCase(), knLow=String(q.kanal||"").toLowerCase();
      var stCls=knLow==="pump_a1"?"st-pump":knLow==="smc_sweep"?"st-smc":(reasonLow.indexOf("blok")>=0||reasonLow.indexOf("tolak")>=0||reasonLow.indexOf("ditahan")>=0)?"st-blocked":(reasonLow.indexOf("siap")>=0||reasonLow.indexOf("buka")>=0)?"st-ready":"st-wait";
      var line=el("details","r5-line "+side+" "+stCls);
      line.setAttribute("data-sym",String(q.sym||""));
      line.setAttribute("data-kanal",knLow);
      line.setAttribute("data-side",side);
      line.setAttribute("data-st",stCls);
      line.dataset.row=key(q);
      line.open=expanded.has(line.dataset.row);
      var top=el("summary","r5-line-main");
      var pair=el("div","r5-line-pair");
      var ticker=el("div");
      ticker.appendChild(el("b",null,_r5Symbol(q.sym)));
      ticker.appendChild(el("span",null,side==="neutral"?"":side==="long"?" ↗ LONG":" ↘ SHORT"));
      pair.appendChild(ticker);
      pair.appendChild(el("small",null,namaEngine(q.kanal)||"—"));
      top.appendChild(pair);
      var price=_r5Price(q), entry=num(q.entry), sl=num(q.sl), tp=num(q.tp);
      var priceNode=el("div","r5-line-price");
      priceNode.appendChild(el("b",null,_rkNum(price)));
      var move=entry && price!=null ? 100*(price/entry-1):null;
      priceNode.appendChild(el("small",null,move==null?"Entry "+_rkNum(entry):(move>0?"+":"")+move.toFixed(2)+"% dari entry"));
      top.appendChild(priceNode);
      var spread=el("div","r5-line-rail");
      if (sl!=null && tp!=null && sl!==tp && entry!=null) {
        var rail=el("div","r5-rail");
        var ePct=Math.max(0,Math.min(100,100*(entry-sl)/(tp-sl)));
        var rZone=el("span","r5-rail-risk");
        rZone.style.left="0%";rZone.style.width=ePct+"%";
        var wZone=el("span","r5-rail-rew");
        wZone.style.left=ePct+"%";wZone.style.width=(100-ePct)+"%";
        rail.appendChild(rZone);rail.appendChild(wZone);
        function pin(name,x){
          var pct=Math.max(0,Math.min(100,100*(x-sl)/(tp-sl)));
          var p=el("i",name);
          p.style.left=pct+"%";p.title=(name==="entry"?"Entry ":"Harga ")+_rkNum(x);
          rail.appendChild(p);
        }
        pin("entry",entry);if(price!=null)pin("now",price);
        rail.setAttribute("role","img");
        rail.setAttribute("aria-label","SL "+_rkNum(sl)+", entry "+_rkNum(entry)+", harga "+_rkNum(price)+", target "+_rkNum(tp));
        spread.appendChild(rail);
        var ends=el("div","r5-ends");
        ends.appendChild(el("span",null,"SL "+_rkNum(sl)));
        var rrVal=Math.abs(entry-sl)>0?Math.abs(tp-entry)/Math.abs(entry-sl):null;
        if(rrVal!=null&&isFinite(rrVal))ends.appendChild(el("span","r5-rr-tag","1:"+rrVal.toFixed(1)+"R"));
        ends.appendChild(el("span",null,"TP "+_rkNum(tp)));
        spread.appendChild(ends);
      }else spread.appendChild(_rkSpark(q.spark,140,24)||el("small",null,"Level belum lengkap"));
      top.appendChild(spread);
      var why=el("div","r5-line-reason");
      why.appendChild(el("b",null,String(q.jenis||"pantau").replace(/_/g," ")+" · skor "+_r5Score(q)));
      var note=q.alasan||(q.arah_pantau||{}).ringkas||"Menunggu penilaian berikutnya";
      why.appendChild(el("small",null,note));why.title=note;
      var micro=el("div","qk-inline-micro");
      if(q.smc_stage!=null||knLow==="smc_sweep"){
        micro.appendChild(_mkSmcStepper(q.smc_stage||0,q.smc_verdict));
      }
      if(q.mtf_ema50!=null){
        micro.appendChild(_mkMtfLeds(q.mtf_ema50,q.mtf_ema50_avail||5,q.ob_mtf,side==="short"));
      }else if(q.arah_pantau){
        var ap=q.arah_pantau, apBox=el("span","qk-ap-pips");
        [["BOS",!!ap.bos],["MSS",!!ap.mss],["RET",!!ap.retest]].forEach(function(x){
          apBox.appendChild(el("span","qk-ap-pip"+(x[1]?" on":""),x[0]));
        });
        apBox.title="Indikator struktur 1h dari arah pantau";
        micro.appendChild(apBox);
      }
      if(micro.childNodes.length)why.appendChild(micro);
      top.appendChild(why);
      var clock=el("div","r5-time"), until=num(q.sisa_until), remaining=num(q.sisa);
      var timeEl=el("b",null,remaining==null?"—":Math.max(0,Math.round(remaining))+" mnt");
      if(until!=null && until>0)timeEl.setAttribute("data-until",String(until));
      clock.appendChild(timeEl);
      var elapsed=num(q.umur);
      if(until>0 && remaining!=null && elapsed!=null && elapsed+remaining>0){
        timeEl.setAttribute("data-total",String((elapsed+remaining)*60));
        var duration=el("div","r6-clock");
        duration.setAttribute("aria-hidden","true");duration.appendChild(el("i"));
        clock.appendChild(duration);
      }
      clock.appendChild(el("small",null,"sejak "+(q.sejak||"—")));
      top.appendChild(clock);top.appendChild(el("span","r5-chevron","⌄"));
      line.appendChild(top);
      var sub=el("div","r5-detail");
      var text=el("div");
      text.appendChild(el("p",null,note));
      var pulse=(q.arah_pantau||{}).ringkas;
      if(pulse && pulse!==note)text.appendChild(el("p",null,pulse));
      text.appendChild(el("p",null,"Entry "+_rkNum(entry)+" · SL "+_rkNum(sl)+" · TP "+_rkNum(tp)+" · "+(q.umur==null?"umur belum tersedia":Math.round(q.umur)+" menit dipantau")));
      sub.appendChild(text);
      if(q.spark && q.spark.length>=4)sub.appendChild(_rkSpark(q.spark,124,28));
      var hideButton=el("button","r5-link","Sembunyikan");
      hideButton.type="button";hideButton.title="Hanya di browser ini selama 6 jam";
      hideButton.onclick=function(){hide(q);};sub.appendChild(hideButton);
      var orbQ=el("button","r5-link r13-focus-btn","Orbit Tata Surya ↗");
      orbQ.type="button";
      orbQ.onclick=function(){
        if(window.QKUK_BOT_BUS)window.QKUK_BOT_BUS.focusCoin(q.sym,side,"queue");
        var dEl=document.getElementById("bot-agent-3d");
        if(dEl&&dEl.scrollIntoView)dEl.scrollIntoView({behavior:"smooth",block:"nearest"});
      };
      sub.appendChild(orbQ);
      var tvQ=el("a","r5-link qk-tv-mini","TradingView 5m \u2197");
      tvQ.href=tvUrl(q.sym,"5m");
      tvQ.target="_blank";
      tvQ.rel="noopener noreferrer";
      tvQ.title="Buka chart " + q.sym + " (5m Perpetual) di TradingView";
      sub.appendChild(tvQ);
      if(q.smc_stage!=null||q.mtf_ema50!=null){
        var pips=el("div","r13-pips");
        var stN=Number(q.smc_stage||0);
        ["BOS","IND","LIQ","OB","SWP","CNF","OK"].forEach(function(lbl,pi){
          pips.appendChild(el("span",stN>=pi+1?"on":"",lbl));
        });
        if(q.mtf_ema50!=null){
          pips.appendChild(el("em","r13-ema-tag","EMA50 "+q.mtf_ema50+"/"+(q.mtf_ema50_avail||5)));
        }
        text.appendChild(pips);
      }
      line.appendChild(sub);stream.appendChild(line);
    });
    host.appendChild(stream);
    host.appendChild(el("p","r5-legend","Garis tegak menandai entry, titik menunjukkan harga terakhir. Buka baris untuk rincian."));
    _rkTick();
  }

  /* 25 Nov — kartu operasional bergaya terminal: ringkas, tanpa warna berlebih. */
  function opKartu(hostId, judul, kanan) {
    var host = $(hostId); if (!host) return null;
    host.innerHTML = "";
    var w = el("div", "op-card");
    var h = el("div", "op-h");
    h.appendChild(el("span", null, judul));
    if (kanan) h.appendChild(el("b", null, kanan));
    w.appendChild(h);
    host.appendChild(w);
    return w;
  }
  function opSel(w, label, nilai, kelas) {
    var c = el("div", "op-cell" + (kelas ? " " + kelas : ""));
    c.appendChild(el("span", "op-l", label));
    c.appendChild(el("div", "op-v", nilai == null ? "\u2014" : String(nilai)));
    return c;
  }
  var fmtR = function (v) {
    if (v == null) return "\u2014";
    return (v > 0 ? "+" : "") + Number(v).toFixed(3) + "R";
  };
  function botDampak(D) {
    var d = (D && D.dampak) || {}, sb = d.sebelum || {}, st = d.sesudah || {};
    var w = opKartu("#bot-dampak", "dampak update 24 Nov \u00b7 sebelum vs sesudah",
                    "cutoff " + (d.cutoff || "\u2014"));
    if (!w) return;
    var g = el("div", "op-grid");
    [["short", sb.short, st.short], ["long", sb.long, st.long],
     ["cut paksa", sb.cut_paksa, st.cut_paksa]].forEach(function (x) {
      var a = x[1] || {}, b = x[2] || {};
      var kiri = a.wr == null ? "\u2014" : a.wr + "% / " + fmtR(a.avg_r);
      var kanan = b.wr == null ? "trade baru n=" + (d.n_baru || 0)
                               : b.wr + "% / " + fmtR(b.avg_r);
      g.appendChild(opSel(w, x[0], kiri + "   \u2192   " + kanan,
                          (d.n_baru || 0) >= 20 ? "good" : "netral"));
    });
    w.appendChild(g);
    w.appendChild(el("p", "cap", d.catatan || ""));
  }
  function botPerbandingan(D) {
    var p = (D && D.perbandingan) || {}, lv = p.live || {},
        sp = p.live_sampel_ab || {}, rf = p.rfc || {},
        lt = p.llm_take || {}, ls = p.llm_stand || {};
    var w = opKartu("#bot-perbandingan", "live vs RFC-004 \u00b7 akurasi & net R",
                    "A/B " + (p.n_berpasangan || 0) + " pasangan");
    if (!w) return;
    var g = el("div", "op-grid");
    function baris(label, x, kelas) {
      var v = x && x.n ? (x.wr + "% / " + fmtR(x.avg_r) + " \u00b7 n=" + x.n)
                       : "belum ada data";
      g.appendChild(opSel(w, label, v, kelas));
    }
    baris("LIVE semua trade", lv, (lv.wr || 0) >= 50 ? "good" : "bad");
    baris("LIVE pada sampel A/B", sp, "netral");
    baris("RFC-004 (shadow)", rf, "netral");
    baris("LLM setuju (A/B)", lt, "netral");
    baris("LLM tahan (A/B)", ls, "netral");
    w.appendChild(g);
    w.appendChild(el("p", "cap",
      "live sejak " + (lv.sejak || "\u2014") + " \u00b7 jendela A/B " +
      (p.jendela || "\u2014") + " \u00b7 " + (p.verdict || "") + ". " +
      (p.catatan || "")));
  }
  function botGerbang(D) {
    var g = (D && D.gerbang_ringkas) || {};
    var br = (typeof DATA === "object" && DATA && DATA.breaker) || {};
    var w = opKartu("#bot-gerbang", "gerbang arah \u00b7 kenapa entry ditahan",
                    br.aktif ? "breaker AKTIF sisa " + Math.round((br.sisa_s || 0) / 60) + " mnt"
                             : "breaker mati");
    if (!w) return;
    var grid = el("div", "op-grid");
    ["long", "short"].forEach(function (sisi) {
      var v = g[sisi] || {};
      var c = el("div", "op-cell " + (v.ok ? "good" : "bad"));
      c.appendChild(el("span", "op-l", sisi.toUpperCase() + " gate " + (v.ok ? "\u2714 LOLOS" : "\u2718 DITAHAN")));
      c.appendChild(el("div", "op-v op-kecil", String(v.sebab || "\u2014").slice(0, 170)));
      grid.appendChild(c);
    });
    grid.appendChild(opSel(w, "breadth", g.breadth || "\u2014", "netral"));
    grid.appendChild(opSel(w, "data terbaca", g.dibaca == null ? "\u2014" : g.dibaca + "/20", "netral"));
    w.appendChild(grid);
    w.appendChild(el("p", "cap", "\"bebas\" = tidak ada sisi yang diizinkan pasar, BUKAN semua arah boleh entry. Saat data tak terbaca gerbang dilewati (fail-open)."));
  }
  function botAgentStatus(D) {
    var a = (D && D.agent_status) || {};
    var w = opKartu("#bot-agentstatus", "agent harness \u00b7 yang benar-benar aktif");
    if (!w) return;
    var g = el("div", "op-grid");
    g.appendChild(opSel(w, "model", a.model, "good"));
    g.appendChild(opSel(w, "prompt", a.prompt_version, "netral"));
    g.appendChild(opSel(w, "pending flip", a.pending_flip === "1" ? "AKTIF" : "uji / mati (0)",
                        a.pending_flip === "1" ? "good" : "netral"));
    g.appendChild(opSel(w, "rfc live", a.rfc_live === "1" ? "AKTIF" : "bayangan (0)",
                        a.rfc_live === "1" ? "good" : "netral"));
    g.appendChild(opSel(w, "hold", a.hold === "1" ? "ON" : "OFF", "netral"));
    w.appendChild(g);
  }
  function botRelay(D) {
    var r = (D && D.relay_health) || {};
    var w = opKartu("#bot-relay", "kesehatan relay \u00b7 timeout / retry hari ini");
    if (!w) return;
    var g = el("div", "op-grid");
    g.appendChild(opSel(w, "timeout", r.timeout == null ? "\u2014" : r.timeout, "netral"));
    g.appendChild(opSel(w, "retry", r.retry == null ? "\u2014" : r.retry, "netral"));
    g.appendChild(opSel(w, "llm fallback", r.fallback == null ? "\u2014" : r.fallback, "netral"));
    w.appendChild(g);
    w.appendChild(el("p", "cap", "Retry dibatasi 1\u00d7 + cooldown 5 mnt dan dicatat di journal (relay_retry). Status timeout dibuang otomatis setelah 120 mnt."));
  }

  function botAntrean(A, B) {
    var host = $("#bot-antrean");
    if (!host) return;
    var expanded = new Set(Array.prototype.map.call(host.querySelectorAll(".r5-line[open]"), function(n){return n.dataset.row;}));
    var showing = Array.prototype.map.call(host.querySelectorAll(".antre-riwayat"), function(n){return n.open;});
    host.innerHTML = "";
    var rows = (A && A.baris) || [];
    var aktif = _r5PairRows({antrean:A});
    /* 17 Nov (permintaan user) — baris yang sudah tidak relevan bisa
       disembunyikan. Ini hanya tampilan di browser ini (situs statis tak bisa
       menulis ke bot); untuk benar-benar membatalkan pantauan jalankan
       `run.py antre-batal <SYM>` di mesin bot. */
    var LSKEY = "qkuk_antrean_sembunyi";
    var kunciBaris = function (r) {
      return [r.sym, r.dir, r.kanal, r.jenis, r.sejak].join("|");
    };
    /* 17 Nov — sembunyian KEDALUWARSA (6 jam), bukan selamanya. Dulu entri
       string disimpan permanen, jadi baris dengan kunci sama tak pernah muncul
       lagi walau setup-nya baru — antrean tampak "hilang". Entri format lama
       (string tanpa waktu) dibuang supaya baris lama ikut tampil kembali. */
    var _sembunyi = [], _umurSembunyi = 6 * 3600 * 1000, _kini = Date.now();
    try { _sembunyi = JSON.parse(localStorage.getItem(LSKEY) || "[]") || []; }
    catch (e) { _sembunyi = []; }
    if (!Array.isArray(_sembunyi)) _sembunyi = [];
    var _sudahSembunyi = {}, _simpanBaru = [];
    _sembunyi.forEach(function (e) {
      if (e && typeof e === "object" && e.k && (_kini - (e.ts || 0)) < _umurSembunyi) {
        _sudahSembunyi[e.k] = 1; _simpanBaru.push(e);
      }
    });
    try { localStorage.setItem(LSKEY, JSON.stringify(_simpanBaru)); } catch (e) { /* privat */ }
    var totalAktif=aktif.length;
    rows = rows.filter(function (r) { return !_sudahSembunyi[kunciBaris(r)]; });
    aktif = aktif.filter(function (r) { return !_sudahSembunyi[kunciBaris(r)]; });
    function hideLocal(r) {
      var saved=_simpanBaru.concat([{k:kunciBaris(r),ts:Date.now()}]);
      try{localStorage.setItem(LSKEY,JSON.stringify(saved.slice(-300)));}catch(e){}
      botAntrean(A,B);
    }
    /* 17 Nov (permintaan user) — "antrean kosong" saja membingungkan: bisa
       berarti gate menolak semua kandidat (engine SEHAT, tak ada yang layak)
       atau engine tidak berputar sama sekali (data basi). Badge kini membedakan
       ketiganya, memakai status harness + umur siklus + hitungan gate hari ini
       yang sudah dikirim server. */
    var AI = (B && B.ai) || {}, HS = AI.harness || {}, SK = AI.siklus || {};
    var GH = ((B && B.pertahanan) || {}).gate_hari || {};
    var umurS = num(SK.umur_menit), nBlok = num(GH.blok) || 0, nKecil = num(GH.kecil) || 0;
    var statusEng;
    if (HS.status === "hidup" && (umurS == null || umurS <= 12)) statusEng = "hidup";
    else if (HS.status === "hidup" || HS.status === "macet") statusEng = "macet";
    else if (HS.status === "mati" || HS.status === "belum") statusEng = "mati";
    else if (!HS.status && umurS == null) statusEng = "tak jelas";
    else statusEng = (umurS != null && umurS > 12) ? "macet" : "hidup";
    if (!DATA || !num(DATA.epoch) || Date.now()/1000-num(DATA.epoch)>240) statusEng = "data lama";
    var teksEng = statusEng === "hidup" ? "engine hidup"
      : statusEng === "macet" ? "engine macet"
      : statusEng === "mati" ? "engine mati" : statusEng === "data lama" ? "data lama" : "status engine tak jelas";
    var alasanKosong;
    if (statusEng === "data lama") alasanKosong = "Menunggu pembaruan data antrean";
    else if (statusEng === "mati") alasanKosong = "engine mati";
    else if (nBlok > 0) alasanKosong = "gate tolak " + nBlok + " hari ini";
    else if (statusEng === "macet") alasanKosong = "engine macet";
    else if (statusEng === "tak jelas") alasanKosong = "status engine tak jelas";
    else alasanKosong = "engine hidup, tak ada kandidat";

    host.className = "antrean r5-queue";
    var h = el("div", "antrean-h");
    h.appendChild(el("span", null, "Antrean aktif"));
    var bcls = "antre-badge";
    var btxt = (aktif.length<totalAktif ? aktif.length+" dari " : "")+totalAktif+" aktif · "+rows.length+" riwayat hari ini";
    var badge = el("b", bcls, btxt);
    badge.title = "Status diambil dari harness bot, bukan dari isi tabel: "
      + teksEng + (umurS == null ? " (siklus belum tercatat)"
        : " (siklus terakhir " + umurS + " menit lalu)")
      + "\nGate hari ini: " + nBlok + " entry diblok, " + nKecil + " dikecilkan."
      + "\n\u201ckosong\u201d + gate menolak = engine jalan normal tapi tak ada setup"
      + " yang lolos; \u201cengine mati/macet\u201d = tabel ini tidak sedang diperbarui.";
    h.appendChild(badge);
    host.appendChild(h);

    /* baris status terpisah supaya sebabnya terbaca tanpa hover */
    var barisStatus = el("div", "antre-status st-" + (statusEng === "tak jelas" || statusEng === "data lama" ? "tidak" : statusEng));
    barisStatus.appendChild(el("i", "antre-dot"));
    barisStatus.appendChild(el("span", null,
      teksEng + (umurS == null ? " \u00b7 belum ada siklus" : " \u00b7 siklus " + umurS + " mnt lalu")
      + " \u00b7 gate hari ini " + nBlok + " blok / " + nKecil + " kecil"));
    host.appendChild(barisStatus);
    if (_simpanBaru.length) {
      var reset=el("button","r5-link","Tampilkan kembali baris tersembunyi");
      reset.type="button";
      reset.onclick=function(){try{localStorage.removeItem(LSKEY);}catch(e){}botAntrean(A,B);};
      host.appendChild(reset);
    }
    if(!rows.length && !aktif.length){
      host.appendChild(el("p","r5-empty",totalAktif?"Baris aktif disembunyikan di browser ini.":alasanKosong));
      return;
    }
    if (statusEng !== "hidup") {
      host.appendChild(el("p", "cap",
        "\u26a0 Baris di bawah bisa BASI: " + teksEng
        + (umurS == null ? "" : " (siklus terakhir " + umurS + " mnt lalu)") + "."));
    }
    var qt = el("div", "qk-qtools");
    var qSearch = document.createElement("input");
    qSearch.type = "search";
    qSearch.className = "qk-qsearch";
    qSearch.placeholder = "Cari ticker / kanal…";
    qSearch.setAttribute("aria-label", "Cari ticker di antrean aktif");
    qSearch.value = _ANTRE_UI.q || "";
    qSearch.addEventListener("input", function () {
      _ANTRE_UI.q = qSearch.value;
      _applyAntreanFilter(host);
    });
    qt.appendChild(qSearch);
    var qChips = el("div", "qk-qchips");
    [["all", "Semua"], ["ready", "Lolos/Siap"], ["tier_s", "TIER S"], ["blocked", "Ditahan"], ["short", "SHORT"], ["long", "LONG"]].forEach(function (pair) {
      var cb = el("button", "qk-qchip" + (_ANTRE_UI.f === pair[0] ? " on" : ""), pair[1]);
      cb.type = "button";
      cb.setAttribute("data-qf", pair[0]);
      cb.addEventListener("click", function () {
        _ANTRE_UI.f = pair[0];
        Array.prototype.forEach.call(qChips.querySelectorAll(".qk-qchip"), function (x) {
          x.classList.toggle("on", x.getAttribute("data-qf") === pair[0]);
        });
        _applyAntreanFilter(host);
      });
      qChips.appendChild(cb);
    });
    qt.appendChild(qChips);
    qt.appendChild(el("span", "qk-qcount", aktif.length + " / " + aktif.length + " tampil"));
    host.appendChild(qt);
    _r5Timeline(host,aktif,hideLocal,expanded,kunciBaris);
    _applyAntreanFilter(host);
    /* 19 Nov (permintaan user) — FILTER STATUS: pilih "ditolak" untuk melihat
       semua sinyal yang tidak dieksekusi beserta sebabnya (kolom alasan).
       Pilihan disimpan di browser ini saja, tidak menulis apa pun ke bot. */
    var LSF = "qkuk_antrean_filter";
    var _defFilter = [
      { k: "semua", t: "semua" }, { k: "Menunggu", t: "menunggu" },
      { k: "Open Posisi", t: "open" }, { k: "Ditolak", t: "ditolak" },
      { k: "Selesai", t: "selesai" }
    ];
    var _filter = "semua";
    try { _filter = localStorage.getItem(LSF) || "semua"; } catch (e) { _filter = "semua"; }
    var _adaFilter = _defFilter.some(function (f) { return f.k === _filter; });
    if (!_adaFilter) _filter = "semua";
    var _cocok = function (r, f) {
      if (f === "semua") return true;
      if (f === "Ditolak") return r.status_antre === "Ditolak" || r.status_antre === "Dibatalkan";
      if (f === "Selesai") return r.status_antre === "Selesai" || r.status_antre === "Dieksekusi";
      return r.status_antre === f;
    };
    var _nFilter = function (f) {
      return rows.filter(function (r) { return _cocok(r, f); }).length;
    };
    var fbar = el("div", "antre-filter");
    fbar.appendChild(el("span", "antre-filter-lbl", "Riwayat"));
    _defFilter.forEach(function (f) {
      var n = _nFilter(f.k);
      var b = el("button", "antre-filter-chip" + (_filter === f.k ? " on" : ""),
                 f.t + " " + n);
      b.title = "tampilkan " + (f.k === "semua" ? "seluruh sinyal hari ini" :
        f.k === "Ditolak" ? "sinyal yang ditolak/dibatalkan + sebabnya di kolom alasan" :
        "sinyal berstatus " + f.t);
      b.onclick = function () {
        try { localStorage.setItem(LSF, f.k); } catch (e) { /* privat */ }
        botAntrean(A, B);
      };
      fbar.appendChild(b);
    });
    host.appendChild(fbar);
    if (_filter !== "semua") {
      rows = rows.filter(function (r) { return _cocok(r, _filter); });
      if (!rows.length) {
        host.appendChild(el("p", "cap", "Tidak ada sinyal berstatus "
          + _filter.toLowerCase() + " hari ini. Pilih semua untuk melihat riwayat lain."));
      }
      if (_filter === "Ditolak") {
        /* sebab penolakan dikelompokkan supaya pola gate langsung terbaca */
        var _sebab = {}, _nSebab = 0;
        rows.forEach(function (r) {
          if (!r.alasan) return;
          _nSebab++;
          _sebab[r.alasan] = (_sebab[r.alasan] || 0) + 1;
        });
        var _top = Object.keys(_sebab).sort(function (a, b) { return _sebab[b] - _sebab[a]; }).slice(0, 3);
        if (_top.length) {
          host.appendChild(el("p", "cap", "sebab penolakan: " + _top.map(function (s) {
            return s + " \u00d7" + _sebab[s];
          }).join(" \u00b7 ") + (_nSebab < rows.length ? " \u00b7 " + (rows.length - _nSebab) + " tanpa catatan" : "")));
        }
      }
    }
    /* 19 Nov (permintaan user) — tabel antrean DIRAMPINGKAN dan disamakan
       dengan tabel lain di Qkuk Terminal: tanpa chip warna-warni per engine,
       tanpa pil ganda. Satu kolom = satu pertanyaan:
         jam · pair(engine) · arah · status(+setup & umur) · entry · kini ·
         SL/TP · alasan.
       Warna hanya dipakai untuk hal yang perlu dibedakan (arah, hasil, dan
       status akhir); sisanya abu-abu tema supaya angka yang menonjol. */
    var jenisTeks = { retest: "tunggu retest zona", momentum: "tunggu momentum",
                      breakdown: "tunggu breakdown", pantau: "pantau", agent: "agent",
                      retest_long: "persiapan retest", retest_short: "persiapan retest",
                      retest_zona: "tunggu retest zona",
                      tunggu_arah: "tunggu arah", tolak: "ditolak gate/agent",
                      timeout: "analisa timeout \u00b7 diulang" };
    var STATUS = {
      "Open Posisi": { cls: "pos", txt: "open" },
      "Menunggu":    { cls: "mut", txt: "menunggu" },
      "Ditolak":     { cls: "neg", txt: "ditolak" },
      "Dibatalkan":  { cls: "dim", txt: "batal" },
      "Selesai":     { cls: "dim", txt: "selesai" },
      "Dieksekusi":  { cls: "pos", txt: "eksekusi" }
    };
    var rp = function (v) {
      var n = num(v);
      if (n == null) return "\u2014";
      return n >= 100 ? n.toFixed(2) : n >= 1 ? n.toFixed(4) : String(+n.toPrecision(4));
    };
    var sp = function (v, c) {
      return el("span", c, (v == null || v === "") ? "\u2014" : v);
    };
    var umurTeks = function (m) {
      var n = num(m);
      if (n == null) return null;
      if (n < 60) return Math.round(n) + " mnt";
      return Math.floor(n / 60) + "j " + Math.round(n % 60) + "m";
    };
    var full=el("details","antre-riwayat");
    full.open = !!showing[0];
    full.appendChild(el("summary",null,"Semua indikator antrean aktif · "+aktif.length+" baris"));
    var box = el("div", "tw");
    full.appendChild(box);
    host.appendChild(full);
    var cols = [
      { h: "jam masuk", c: function (r) {
          var td = el("td", "antre-jam");
          td.appendChild(sp(r.sejak, "dim"));
          return td;
        } },
      { h: "pair", c: function (r) {
          var td = el("td", "antre-pair");
          td.appendChild(el("b", null, r.sym || "\u2014"));
          var meta = [namaEngine(r.kanal), umurTeks(r.umur)]
            .filter(function (x) { return x; }).join(" \u00b7 ");
          if (meta) td.appendChild(el("em", null, meta));
          return td;
        } },
      { h: "arah", c: function (r) {
          var d = String(r.dir || "").toLowerCase();
          return txt(d === "long" ? "\u25b2 long" : d === "short" ? "\u25bc short" : "\u2014",
                     "antre-dir " + (d === "long" ? "pos" : d === "short" ? "neg" : "dim"));
        } },
      { h: "status \u00b7 menunggu apa", c: function (r) {
          var j = String(r.jenis || "");
          var st = STATUS[r.status_antre] || STATUS.Menunggu;
          var td = el("td", "antre-sttd");
          var top = el("span", "antre-st " + st.cls);
          top.appendChild(el("span", null, st.txt));
          td.appendChild(top);
          var arah = String(r.dir_antre || r.dir || "").toLowerCase();
          var dasar = jenisTeks[j] || j || "";
          if (r.status_antre === "Ditolak") dasar = "";
          else if (r.status_antre === "Open Posisi") dasar = "posisi " + arah + " terbuka";
          else if (dasar && dasar.indexOf("persiapan") !== 0 && dasar.indexOf("tunggu") !== 0)
            dasar = "persiapan " + arah + " \u00b7 " + dasar;
          var sisa = umurTeks(r.sisa);
          var sub = [dasar, sisa ? "sisa " + sisa : null]
            .filter(function (x) { return x; }).join(" \u00b7 ");
          if (sub) td.appendChild(el("em", "antre-sub", sub));
          /* 24 Nov — arah yang sedang dipantau tiap siklus. */
          var ap = r.arah_pantau || {};
          if (ap.status) {
            var tgl = ap.mss ? "MSS" : ap.bos ? "BOS" : ap.retest ? "retest" : "";
            td.appendChild(el("em", "antre-sub",
              "pantau: " + ap.status + (tgl ? " \u00b7 " + tgl : "")));
          }
          var srq = (r.pd && r.pd.sr) ? r.pd.sr : null;
          if (srq) {
            var isShortQ = String(r.dir || "").toLowerCase() === "short";
            var srTxt = (!isShortQ && srq.rdy)
              ? ("⚡BRK·MSS " + (srq.sc || 0) + "/3")
              : (isShortQ && srq.st === "TEMBUS_SUP")
                ? "⚠SUP"
                : (srq.st === "DEKAT_SUP" ? "SUP" : srq.st === "DEKAT_RES" ? "RES" : "S/R");
            var srCls = (!isShortQ && srq.rdy)
              ? "pos"
              : (isShortQ && srq.st === "TEMBUS_SUP")
                ? "neg"
                : ((!isShortQ && srq.st === "DEKAT_SUP") || (isShortQ && srq.st === "DEKAT_RES"))
                  ? "pos"
                  : (srq.st === "DEKAT_SUP" || srq.st === "DEKAT_RES" ? "warn" : "mut");
            var srLine = el("em", "antre-sub");
            var srChipQ = el("span", "bc-chip " + srCls, srTxt);
            srChipQ.title = "SUP 1h " + fp(srq.sup) + " · RES 1h " + fp(srq.res)
              + (srq.room_r != null ? " · ruang " + Number(srq.room_r).toFixed(1) + "R" : "")
              + (srq.ssl ? " · SSL⚡" : "") + (srq.bsl ? " · BSL⚡" : "")
              + ((!isShortQ && srq.ob_brk) ? " · OB-BRK" : "") + (srq.mss ? " · 1H-MSS" : "");
            srLine.appendChild(srChipQ);
            if (srq.room_r != null) {
              srLine.appendChild(el("span", "dim", " ruang " + Number(srq.room_r).toFixed(1) + "R"));
            }
            td.appendChild(srLine);
          }
          /* 4 Des (Upgrade #3) — Pullback Proximity Bar: seberapa dekat ke Fib 0.5 / entry / trigger */
          if (r.status_antre === "Menunggu" || !r.status_antre) {
            var pxPct = null, pxLbl = "", pxHot = false;
            var al = String(r.alasan || "");
            var mFib = al.match(/kini\s+Fib\s+([0-9.]+)/i);
            var mTgt = al.match(/ke\s+Fib\s+([0-9.]+)/i);
            var mJar = al.match(/hanya\s+([0-9.]+)%/i);
            if (mFib) {
              var fNow = parseFloat(mFib[1]);
              var fTgt = mTgt ? parseFloat(mTgt[1]) : 0.5;
              if (fTgt > 0 && isFinite(fNow)) {
                pxPct = Math.max(8, Math.min(100, (fNow / fTgt) * 100));
                pxLbl = "Fib " + fNow.toFixed(2) + " \u2192 " + fTgt.toFixed(2);
                pxHot = pxPct >= 75;
              }
            } else if (mJar) {
              var jp = parseFloat(mJar[1]);
              if (isFinite(jp)) {
                pxPct = Math.max(12, Math.min(98, 100 - jp * 18));
                pxLbl = "jarak " + jp.toFixed(2) + "%";
                pxHot = jp <= 0.8;
              }
            } else {
              var cNow = num((r.candle || {}).harga), cEnt = num(r.entry);
              if (cNow && cEnt && cEnt > 0) {
                var distP = Math.abs(cNow - cEnt) / cEnt * 100;
                pxPct = Math.max(10, Math.min(98, 100 - distP * 14));
                pxLbl = distP <= 0.6 ? "hampir trigger (" + distP.toFixed(2) + "%)" : "ke entry " + distP.toFixed(2) + "%";
                pxHot = distP <= 1.0;
              } else if (num(r.sisa) != null && num(r.umur) != null) {
                var totW = Math.max(1, num(r.sisa) + num(r.umur));
                pxPct = Math.max(8, Math.min(98, (num(r.umur) / totW) * 100));
                pxLbl = "waktu " + Math.round(pxPct) + "%";
              }
            }
            if (pxPct != null) {
              var prx = el("div", "antre-prox");
              var pbar = el("span", "antre-prox-bar");
              var pfill = el("i", "antre-prox-fill " + (pxHot ? "hot" : pxPct >= 45 ? "mid" : "low"));
              pfill.style.width = pxPct.toFixed(0) + "%";
              pbar.appendChild(pfill);
              prx.appendChild(pbar);
              prx.appendChild(el("span", "antre-prox-lbl" + (pxHot ? " hot" : ""), pxLbl));
              td.appendChild(prx);
            }
          }
          td.title = "status antrean: " + (r.status_antre || "Menunggu")
            + (r.umur == null ? "" : "\numur " + umurTeks(r.umur))
            + (r.alasan ? "\nsebab: " + r.alasan : "");
          return td;
        } },
      { h: "entry", n: true, c: function (r) {
          return txt(r.entry == null ? null : rp(r.entry), "n dim");
        } },
      { h: "kini", n: true, c: function (r) {
          var c = r.candle || {}, h = num(c.harga);
          var td = el("td", "antre-cd");
          td.appendChild(sp(h == null ? null : rp(h), "n"));
          var chg = num(c.chg_pct);
          if (chg != null) {
            td.appendChild(document.createTextNode(" "));
            td.appendChild(sp((chg > 0 ? "+" : "") + chg.toFixed(2) + "%",
                              "antre-chg " + (chg > 0 ? "pos" : chg < 0 ? "neg" : "dim")));
          }
          if (c.sentuh) {
            td.appendChild(document.createTextNode(" "));
            td.appendChild(el("span", "bc-chip " + (c.sentuh === "TP" ? "pos" : "neg"), c.sentuh));
          }
          return td;
        } },
      { h: "SL / TP", n: true, c: function (r) {
          var td = el("td", "antre-sltp");
          td.appendChild(sp(r.sl == null ? null : rp(r.sl), "n dim"));
          td.appendChild(el("span", "antre-sep", " / "));
          td.appendChild(sp(r.tp == null ? null : rp(r.tp), "n"));
          var c = r.candle || {}, a = num(c.ke_sl_pct), b = num(c.ke_tp_pct);
          if (a != null || b != null) {
            var jarak = [a == null ? null : "SL " + a.toFixed(2) + "%",
                         b == null ? null : "TP " + b.toFixed(2) + "%"]
              .filter(function (x) { return x; }).join(" \u00b7 ");
            td.appendChild(el("em", "antre-sub", jarak));
          }
          td.title = "SL / TP posisi, lalu jarak harga sekarang ke masing-masing";
          return td;
        } },
      { h: "alasan", c: function (r) {
          var s = String(r.alasan || "\u2014");
          var td = el("td", "antre-alasan");
          var t = sp(s.length > 88 ? s.slice(0, 88) + "\u2026" : s,
                     r.alasan_harness ? "antre-sebab" : "dim");
          t.title = (r.alasan_harness ? "sebab sinyal tidak dieksekusi: " : "") + s
            + (r.skor == null ? "" : "\nskor " + r.skor)
            + "\nsumber: journal bot hari ini (" + (r.n_sinyal || 1) + " catatan siklus)";
          td.appendChild(t);
          return td;
        } },
      { h: "", c: function (r) {
          var b = el("button", "antre-x", "\u00d7");
          b.title = "sembunyikan baris ini di browser ini "
                    + "(batalkan pantauan: run.py antre-batal " + (r.sym || "") + ")";
          b.onclick = function () {
            var s = _simpanBaru.slice();
            s.push({ k: kunciBaris(r), ts: Date.now() });
            try { localStorage.setItem(LSKEY, JSON.stringify(s.slice(-300))); }
            catch (e) { /* mode privat: cukup sembunyikan sesi ini */ }
            botAntrean(A, B);
          };
          var td = el("td", "antre-xc");
          td.appendChild(b);
          return td;
        } }
    ];
    table(box, cols, aktif, "Antrean aktif kosong (pending.json).");
    var trs = box.querySelectorAll("tbody tr");
    for (var ti = 0; ti < trs.length && ti < aktif.length; ti++) {
      if (aktif[ti].status_antre === "Open Posisi") trs[ti].className = "ar-open";
    }
    var det = el("details", "antre-riwayat");
    det.open = _filter !== "semua" || !!showing[1];
    det.appendChild(el("summary", null,
      "riwayat keputusan hari ini \u00b7 " + rows.length + " baris (klik untuk lihat)"));
    var box2 = el("div", "tw");
    det.appendChild(box2);
    table(box2, cols, rows, "Tidak ada riwayat.");
    host.appendChild(det);
    host.appendChild(el("p", "cap", "Menyembunyikan baris hanya mengubah tampilan di browser ini selama enam jam."));
  }

  /* 6 Des — PANEL ANTREAN KHUSUS JALUR 2 (Pasca-Pump Keras Durasi Panjang A1):
     terpisah visual dari pending.json agar terpantau jelas daftar koin pasca-pump >=30%
     beserta 5 gerbang kesiapan Market Buruk. */
  function botPumpAntrean(PW, B) {
    /* R22: Jalur 2 Pump-4H (pump_a1) dihapus permanen atas instruksi user. */
    var host = $("#bot-pump-antrean");
    if (!host) return;
    host.innerHTML = "";
    host.style.display = "none";
    return;
    var pw = PW || {};
    var mb = pw.market_buruk || {};
    var items = Array.isArray(pw.items) ? pw.items : [];
    var checks = Array.isArray(mb.checks) ? mb.checks : [];
    var passN = mb.passed_count != null ? mb.passed_count : checks.filter(function (c) { return c.ok; }).length;
    var totN = mb.total_gates != null ? mb.total_gates : (checks.length || 5);
    var modeAOk = pw.mode_a_ok != null ? !!pw.mode_a_ok : !!mb.btc_below_e21;
    var siapN = items.filter(function (x) { return String(x.status || "").indexOf("SIAP_SHORT") === 0; }).length;

    var box = el("div", "pump2-panel");
    var hd = el("div", "pump2-h");
    hd.appendChild(el("span", null,
      "🔥 antrean pantau jalur 2 (A+B) · pasca-pump 4H (A: ≥80% + BTC<EMA21 · SL 6% TP 2R | B: ≥100% Bebas BTC · SL Peak TP 1.5R · "
      + (pw.trail_r11 !== false ? "Trail R11" : "noBE") + " · Margin $3)"));
    var bCls = "pump2-badge" + ((modeAOk || siapN > 0) ? " ready" : "");
    var bTxt = items.length
      ? (items.length + " dipantau · " + (siapN ? (siapN + " SIAP SHORT · ") : "")
         + (modeAOk ? "Mode A+B AKTIF (BTC<E21)" : "Mode B ≥100% AKTIF · A Tunggu BTC<E21 (" + passN + "/" + totN + ")"))
      : ("0 koin pasca-pump · " + (modeAOk ? "Mode A+B SIAP" : "Mode B ≥100% SIAP"));
    hd.appendChild(el("b", bCls, bTxt));
    box.appendChild(hd);

    var gBar = el("div", "pump2-gates");
    gBar.appendChild(el("span", "pump2-gate " + (modeAOk ? "ok" : "no"),
      (modeAOk ? "✓ " : "⏳ ") + "Mode A (≥80% · 4H Merah<E9 · BTC<EMA21): " + (modeAOk ? "AKTIF" : "MENUNGGU")));
    gBar.appendChild(el("span", "pump2-gate ok",
      "✓ Mode B (≥100% · 4H Merah<E9 · SL Peak+1%): AKTIF BEBAS BTC"));
    checks.forEach(function (c) {
      var vTxt = c.val == null ? "—" : (c.id === "btc_ema21" ? fp(c.val) : (c.id === "breadth" ? c.val + "%" : (c.val > 0 ? "+" : "") + c.val + "%"));
      var lTxt = c.limit == null ? "" : (c.id === "btc_ema21" ? (" vs " + fp(c.limit)) : (" (≤" + c.limit + "%)"));
      gBar.appendChild(el("span", "pump2-gate " + (c.ok ? "ok" : "no"),
        (c.ok ? "✓ " : "⏳ ") + c.label + ": " + vTxt + lTxt));
    });
    box.appendChild(gBar);

    if (!items.length) {
      box.appendChild(el("p", "cap",
        "Belum ada koin berlikuiditas ≥$10M yang baru mengalami pump keras ≥30% (72j) / ≥40% (7h). "
        + "Begitu ada koin melonjak ekstrem, otomatis masuk antrean pantau panjang di sini & orbit luar Tata Surya 14."));
      host.appendChild(box);
      return;
    }

    var p2Tools = el("div", "pump2-tools");
    var p2Search = document.createElement("input");
    p2Search.type = "search";
    p2Search.className = "qk-qsearch";
    p2Search.placeholder = "Cari koin pump…";
    p2Search.setAttribute("aria-label", "Cari koin di Jalur 2");
    p2Search.value = _PUMP2_UI.q || "";
    p2Search.addEventListener("input", function () {
      _PUMP2_UI.q = p2Search.value;
      _applyPump2Filter(host);
    });
    p2Tools.appendChild(p2Search);
    var p2Chips = el("div", "qk-qchips");
    [["all", "Semua (" + items.length + ")"], ["ready", "Siap Short"], ["mode_a", "Mode A (≥80%)"], ["mode_b", "Mode B (≥100%)"], ["red4h", "4H Merah"]].forEach(function (pair) {
      var cb = el("button", "qk-qchip" + (_PUMP2_UI.f === pair[0] ? " on" : ""), pair[1]);
      cb.type = "button";
      cb.setAttribute("data-pf", pair[0]);
      cb.addEventListener("click", function () {
        _PUMP2_UI.f = pair[0];
        Array.prototype.forEach.call(p2Chips.querySelectorAll(".qk-qchip"), function (x) {
          x.classList.toggle("on", x.getAttribute("data-pf") === pair[0]);
        });
        _applyPump2Filter(host);
      });
      p2Chips.appendChild(cb);
    });
    p2Tools.appendChild(p2Chips);
    p2Tools.appendChild(el("span", "qk-qcount", items.length + " / " + items.length + " tampil"));
    box.appendChild(p2Tools);

    var grid = el("div", "pump2-grid");
    items.forEach(function (r) {
      var stCode = String(r.status || "PANTAU_PUNCAK");
      var isReady = stCode.indexOf("SIAP_SHORT") === 0;
      var stCls = isReady ? "st-ready" : stCode === "SIAP_TUNGGU_MARKET" ? "st-wait" : "st-watch";
      var stLbl = stCode === "SIAP_SHORT_A" ? "SIAP SHORT (A)"
        : stCode === "SIAP_SHORT_B" ? "SIAP SHORT (B)"
        : stCode === "SIAP_SHORT" ? "SIAP SHORT"
        : stCode === "SIAP_TUNGGU_MARKET" ? "TUNGGU BTC<E21" : "PANTAU PUNCAK";
      var p72 = Number(r.pump72h_pct || 0);
      var card = el("div", "pump2-card " + stCls);
      card.setAttribute("data-sym", String(r.sym || "").toUpperCase());
      card.setAttribute("data-ready", isReady ? "1" : "0");
      card.setAttribute("data-mode", String(r.pump_mode || ""));
      card.setAttribute("data-red4h", r.red_4h ? "1" : "0");
      card.setAttribute("data-p72", String(p72));
      var top = el("div", "pump2-top");
      top.appendChild(el("b", "pump2-sym", String(r.sym || "").toUpperCase()));
      var stEl = el("span", "pump2-st " + stCls);
      stEl.appendChild(el("i", "qk-st-dot"));
      stEl.appendChild(document.createTextNode(stLbl));
      top.appendChild(stEl);
      card.appendChild(top);

      var met = el("div", "pump2-metrics");
      var m1 = el("div");
      m1.appendChild(el("span", null, "Pump 72j / 7h"));
      m1.appendChild(el("b", "pos", "+" + p72.toFixed(1) + "% / +" + Number(r.pump7d_pct || 0).toFixed(1) + "%"));
      var m2 = el("div");
      m2.appendChild(el("span", null, "Dari Puncak"));
      m2.appendChild(el("b", Number(r.dd_peak_pct) <= -1 ? "warn" : "dim", Number(r.dd_peak_pct || 0).toFixed(1) + "%"));
      var m3 = el("div");
      m3.appendChild(el("span", null, "Harga Kini"));
      m3.appendChild(el("b", null, fp(r.price)));
      met.appendChild(m1); met.appendChild(m2); met.appendChild(m3);
      card.appendChild(met);

      var bw = el("div", "pump2-bar-wrap");
      var bTrack = el("div", "pump2-bar-track");
      bTrack.setAttribute("role", "img");
      bTrack.setAttribute("aria-label", "Pump 72 jam " + p72.toFixed(1) + "% dari skala 120%");
      var bFill = el("i", "pump2-bar-fill" + (p72 >= 100 ? " mode-b" : p72 >= 80 ? " mode-a" : ""));
      bFill.style.width = Math.max(4, Math.min(100, (p72 / 120) * 100)).toFixed(1) + "%";
      bTrack.appendChild(bFill);
      var tA = el("i", "pump2-tick-a"); tA.title = "Ambang Mode A: +80%";
      var tB = el("i", "pump2-tick-b"); tB.title = "Ambang Mode B: +100%";
      bTrack.appendChild(tA); bTrack.appendChild(tB);
      bw.appendChild(bTrack);
      var bLbl = el("div", "pump2-bar-lbl");
      bLbl.appendChild(el("span", null, "Exhaustion +" + p72.toFixed(0) + "% · A 80% / B 100%"));
      bLbl.appendChild(el("span", null, r.qv24_m != null ? ("Vol $" + Number(r.qv24_m).toFixed(0) + "M") : ""));
      bw.appendChild(bLbl);
      card.appendChild(bw);

      var pMicro = el("div", "pump2-micro");
      pMicro.appendChild(_mkMtfLeds(r.ema50_mtf, r.ema50_avail || 5, r.ob_mtf, true));
      pMicro.appendChild(_mkSmcStepper(r.smc_stage || 0, r.smc_verdict));
      card.appendChild(pMicro);

      var foot = el("div", "pump2-foot");
      var tfTxt = r.red_4h != null ? ("4H " + (r.red_4h ? "Merah" : "Hijau")) : ("1h " + (r.red_1h ? "Merah" : "Hijau"));
      foot.appendChild(el("span", null, tfTxt + " · " + (r.below_ema9 ? "<EMA9" : "≥EMA9")));
      var ruleTxt = r.no_be
        ? ("SL " + Number(r.sl_pct || 6).toFixed(1) + "% · TP " + Number(r.tp_r || 2).toFixed(1) + "R · noBE"
           + (r.pump_mode ? (" [" + r.pump_mode + "]") : ""))
        : (r.trail_r11
           ? ("SL " + Number(r.sl_pct || 6).toFixed(1) + "% · TP " + Number(r.tp_r || 2).toFixed(1) + "R · Trail R11"
              + (r.pump_mode ? (" [" + r.pump_mode + "]") : ""))
           : ("SL " + Number(r.sl_pct || 4).toFixed(1) + "% · Fast-BEP +" + Number(r.fast_be_r || 0.5).toFixed(1) + "R"));
      foot.appendChild(el("span", null, ruleTxt));
      card.appendChild(foot);
      var pTv = el("a", "r5-link r13-focus-btn pump2-tv-btn", "TradingView 4H \u2197");
      pTv.href = tvUrl(r.sym, "4h");
      pTv.target = "_blank";
      pTv.rel = "noopener noreferrer";
      pTv.title = "Buka chart candle " + r.sym + " (4H Perpetual) di TradingView";
      card.appendChild(pTv);
      grid.appendChild(card);
    });
    box.appendChild(grid);
    if (pw.updated_wib) {
      var mRisk = pw.max_risk_usdt != null ? pw.max_risk_usdt : 10;
      var mExit = pw.trail_r11 ? "Exit Trail R11 (BE +0.8R / trail 1R)" : "noBE";
      box.appendChild(el("p", "cap", "Diperbarui 0-API dari hub 1h: " + pw.updated_wib
        + " · Vol 24j ≥ $10M · Lev maks. tiap pair · Cap rugi ≤$" + mRisk + " · " + mExit + "."));
    }
    host.appendChild(box);
    _applyPump2Filter(host);
  }

  /* 14 Nov (permintaan user) — SINYAL LONG REBOUND: mana yang dibuka, ditahan
     menunggu momentum, atau ditolak, beserta alasan syarat rebound dari journal
     (momentum alt, BTC tidak jatuh lagi). Diupgrade 5 Des: scroll log 150 baris,
     filter status, dan tampilkan teks alasan lengkap tanpa dipotong. */
  var RB_FILTER = "all";
  function botRebound(RS, resetScroll) {
    var host = $("#bot-rebound");
    if (!host) return;
    var prevBox = host.querySelector(".rb-scroll");
    var prevTop = (!resetScroll && prevBox) ? prevBox.scrollTop : 0;
    host.innerHTML = "";
    var rows = RS || [];
    var h = el("div", "bot-eq-h");
    h.appendChild(el("span", null, "sinyal long rebound \u00b7 dibuka / ditahan / ditolak"));
    h.appendChild(el("b", null, rows.length ? rows.length + " log tercatat" : "belum ada sinyal"));
    host.appendChild(h);
    if (!rows.length) {
      host.appendChild(el("p", "cap",
        "Belum ada long yang muncul saat regime defensif sejak aturan rebound aktif. "
        + "Long rebound hanya dibuka bila momentum alt sudah naik & BTC tidak jatuh lagi."));
      return;
    }
    var cnt = { all: rows.length, dibuka: 0, ditahan: 0, ditolak: 0 };
    rows.forEach(function (r) {
      if (r.status === "dibuka") cnt.dibuka++;
      else if (r.status === "ditahan") cnt.ditahan++;
      else cnt.ditolak++;
    });
    var bar = el("div", "rb-bar");
    var pills = el("div", "rb-pills");
    [
      { k: "all",     lbl: "Semua (" + cnt.all + ")",       cls: "" },
      { k: "dibuka",  lbl: "Dibuka (" + cnt.dibuka + ")",   cls: "" },
      { k: "ditahan", lbl: "Ditahan (" + cnt.ditahan + ")", cls: "warn" },
      { k: "ditolak", lbl: "Ditolak (" + cnt.ditolak + ")", cls: "neg" }
    ].forEach(function (p) {
      var cls = "rb-pill" + (RB_FILTER === p.k ? " on" : "") + (p.cls ? " " + p.cls : "");
      var b = el("button", cls, p.lbl);
      b.type = "button";
      b.onclick = function () {
        RB_FILTER = p.k;
        botRebound(rows, true);
      };
      pills.appendChild(b);
    });
    bar.appendChild(pills);
    bar.appendChild(el("span", "rb-hint", "\u2195 gulir untuk lihat log lengkap"));
    host.appendChild(bar);
    var shown = RB_FILTER === "all" ? rows : rows.filter(function (r) {
      return String(r.status || "") === RB_FILTER;
    });
    var box = el("div", "tw rb-scroll");
    host.appendChild(box);
    table(box, [
      { h: "waktu", c: function (r) { return txt(r.waktu || r.t, "dim"); } },
      { h: "pair", c: function (r) { return txt(r.sym); } },
      { h: "engine", c: function (r) { return txt(String(r.kanal || "").toUpperCase(), "st"); } },
      { h: "status", c: function (r) {
          var cls = r.status === "dibuka" ? "pos" : r.status === "ditahan" ? "warn" : "neg";
          return pill(r.status || "\u2014", cls);
        } },
      { h: "momentum alt", n: true, c: function (r) {
          if (r.skor == null) return txt("\u2014", "dim");
          return txt((r.skor > 0 ? "+" : "") + r.skor + (r.arah ? " " + r.arah : ""),
                     "n " + (r.skor > 0 ? "pos" : r.skor < 0 ? "neg" : "dim"));
        } },
      { h: "sebab", c: function (r) {
          var td = el("td", "rb-sebab");
          var utama = String(r.rebound_alasan || r.alasan || "\u2014");
          td.appendChild(el("span", null, utama));
          if (r.rebound_alasan && r.alasan && r.alasan !== r.rebound_alasan) {
            td.appendChild(el("span", "rb-meta", "putusan bot: " + r.alasan));
          }
          var metaParts = [];
          if (r.regime) {
            metaParts.push("regime " + r.regime
              + (r.regime_skor == null ? "" : " (" + r.regime_skor + "/100)"));
          }
          if (r.leverage != null) metaParts.push("lev " + Math.round(r.leverage) + "x");
          if (metaParts.length) td.appendChild(el("span", "rb-meta", metaParts.join(" \u00b7 ")));
          td.title = (r.rebound_alasan ? "syarat rebound: " + r.rebound_alasan + "\n" : "")
            + (r.alasan ? "putusan bot: " + r.alasan + "\n" : "")
            + metaParts.join(" \u00b7 ");
          return td;
        } }
    ], shown, "Tidak ada log untuk filter ini.");
    if (prevTop > 0) box.scrollTop = prevTop;
    host.appendChild(el("p", "cap",
      "syarat long rebound: momentum alt \u2265 +" + "2 (15m & 1h di atas EMA9) "
      + "dan BTC tidak jatuh lagi (1h > \u22120,4%, candle 15m tidak merah). "
      + "Ukuran \u00d70,5, TP \u2264 0,8R. Selain itu sinyal tetap ditolak."));
  }

  /* 17 Nov (permintaan user) — STATISTIK DARI SQLITE. Angka di tabel ini
     dihasilkan oleh kueri GROUP BY di state/qkuk_state.sqlite (bukan dihitung
     ulang di browser dari riwayat mentah), jadi yang terlihat = isi DB apa
     adanya: per kanal dan per hari WIB, sejak jam reset. */
  /* ═══ 19 Nov (permintaan user) — METRIK WAL & CHECKPOINT ═══════════════
     Insiden -wal 20 GB terjadi tanpa peringatan. Kartu ini menampilkan ukuran
     db/-wal/-shm dan hasil checkpoint PASSIVE per berkas SQLite, supaya
     keadaan "tertahan" kelihatan jauh sebelum disk penuh. */
  function walDb(W) {
    var host = $("#wal-tabel"), st = $("#wal-status");
    if (!host) return;
    W = W || {};
    var db = W.db || [];
    var masalah = (W.blokir || 0) + (W.besar || 0);
    if ($("#wal-cap")) $("#wal-cap").textContent = "kesehatan DB · WAL & checkpoint"
      + (W.ts ? " · " + W.ts : "");
    if (st) {
      st.textContent = walRingkas(db, W);
      st.style.color = (W.blokir ? "#E8877C" : (W.besar ? "#F5C45C" : "#6EE7B7"));
      if (W.siaga) st.title = W.siaga;
    }
    var mb = function (v) { return v == null ? "—" : (v >= 1024 ? (v / 1024).toFixed(2) + " GB" : v.toFixed(2) + " MB"); };
    table(host, [
      { h: "database", c: function (r) {
          var td = el("td");
          td.appendChild(el("div", null, r.nama));
          var p = el("div", "hint", r.jalur);
          p.style.fontSize = "9.5px"; p.style.color = "var(--fg-3)";
          td.appendChild(p);
          return td; } },
      { h: "db / wal / shm", n: 1, c: function (r) {
          var td = el("td", "n");
          td.textContent = mb(r.db_mb) + " · " + mb(r.wal_mb) + " · " + mb(r.shm_mb);
          var batas = num(W.ambang_mb) || 256;
          if ((num(r.wal_mb) || 0) >= batas) td.style.color = "#F5C45C";
          return td; } },
      { h: "checkpoint (busy · log · ckpt)", n: 1, c: function (r) {
          var td = el("td", "n");
          if (r.busy == null) { td.textContent = "—"; return td; }
          td.textContent = r.busy + " · " + r.log + " · " + r.ckpt;
          td.style.color = r.busy ? "#E8877C" : "#6EE7B7";
          td.title = r.busy
            ? "tertahan: " + (r.belum_ckpt_mb || 0).toFixed(2) + " MB frame belum masuk DB"
            : "semua frame sudah di-checkpoint";
          return td; } },
      { h: "status", c: function (r) {
          var s = String(r.status || "");
          var label = s === "ok" ? "sehat" : s === "blokir" ? "TERTAHAN"
            : s === "besar" ? "wal besar" : s === "bukan-wal" ? "non-WAL"
            : s === "galat" ? "galat" : "belum ada";
          var cls = s === "ok" ? "pos" : s === "blokir" ? "neg"
            : s === "besar" ? "warn" : "mut";
          var td = pill(label, cls);
          if (r.pesan) td.title = r.pesan;
          return td; } }
    ], db, "metrik WAL belum tersedia — build berikutnya mengisinya");
  }

  function walRingkas(db, W) {
    var blok = (db || []).filter(function (r) { return r.status === "blokir"; });
    if (blok.length) return "⚠️ " + blok.length + " DB tertahan";
    if (W && W.besar) return "⚠️ wal " + W.besar + " berkas besar";
    var nyata = (db || []).filter(function (r) { return r.status === "ok"; });
    if (!nyata.length) return "—";
    var mb = nyata.reduce(function (a, r) { return a + (num(r.wal_mb) || 0); }, 0);
    return "aman · wal " + mb.toFixed(2) + " MB";
  }

  /* ═══ 19 Nov (permintaan user) — PANEL REVERSAL ═════════════════════════
     Menampilkan (a) blokir entry arah lawan yang sedang aktif beserta sisa
     menitnya, (b) jejak kejadian reversal terakhir, (c) hasil entry reversal
     yang sudah tertutup vs entry biasa. */
  function reversalDb(R) {
    var host = $("#rev-tabel"), st = $("#rev-status"), cap = $("#rev-hasil");
    if (!host) return;
    R = R || {};
    var blok = R.blok || null;
    if (st) {
      if (blok && blok.aktif) {
        st.textContent = "⛔ " + String(blok.blokir || "").toUpperCase()
          + " diblokir · sisa " + blok.sisa_menit + " mnt";
        st.style.color = "#F5C45C";
        st.title = "reversal " + String(blok.arah || "").toUpperCase()
          + " terbaca " + (blok.dari || "") + " → entry "
          + String(blok.blokir || "").toUpperCase() + " ditolak sampai " + (blok.sampai || "");
      } else {
        st.textContent = "tidak ada blokir";
        st.style.color = "#6EE7B7";
        st.title = "entry kedua arah boleh dieksekusi";
      }
    }
    if ($("#rev-cap")) $("#rev-cap").textContent = "reversal · blokir entry lawan & jejak"
      + (R.ts ? " · " + R.ts : "");
    var NAMA = {
      reversal_blok: "blokir lawan",
      reversal_tutup_segera: "tutup lawan · deteksi",
      reversal_tutup: "tutup lawan · entry",
      momentum_long: "long reversal",
      short_dibatalkan_5m: "short dibatalkan"
    };
    var KLAS = {
      reversal_blok: "warn", reversal_tutup_segera: "neg",
      reversal_tutup: "neg", momentum_long: "pos", short_dibatalkan_5m: "mut"
    };
    var baris = (R.kejadian || []).map(function (e) {
      return { t: e.t, tanggal: e.tanggal, jenis: NAMA[e.jenis] || e.jenis,
               kelas: KLAS[e.jenis] || "mut", sym: e.sym || "—",
               arah: String(e.arah || "").toUpperCase() || "—",
               detail: e.detail || "" };
    });
    table(host, [
      { h: "waktu", c: function (r) {
          var td = el("td", "n");
          td.textContent = r.t + (r.tanggal ? " · " + r.tanggal : "");
          return td; } },
      { h: "kejadian", c: function (r) { return pill(r.jenis, r.kelas); } },
      { h: "koin / arah", c: function (r) {
          var td = el("td");
          td.textContent = r.sym + " · " + r.arah;
          return td; } },
      { h: "detail", c: function (r) {
          var td = el("td");
          td.textContent = r.detail;
          td.title = r.detail;
          return td; } }
    ], baris, "belum ada kejadian reversal");
    if (cap) {
      var H = R.hasil || {};
      var fmt = function (x) {
        if (!x || !x.n) return "n=0";
        return "n=" + x.n + " · WR " + (x.wr == null ? "—" : x.wr + "%") +
          " · avgR " + (x.avgR == null ? "—" : (x.avgR > 0 ? "+" : "−") + Math.abs(x.avgR).toFixed(2)) +
          " · total " + (x.totalR > 0 ? "+" : x.totalR < 0 ? "−" : "") + Math.abs(x.totalR || 0).toFixed(2) + "R";
      };
      cap.textContent = "hasil tertutup — entry reversal: " + fmt(H.reversal)
        + "  |  entry biasa: " + fmt(H.biasa)
        + (H.terbuka ? "  |  " + H.terbuka + " reversal masih terbuka" : "");
    }
  }

  function botStatDb(S) {
    var chanHost = $("#bot-chan"), hariHost = $("#bot-hari");
    if (!chanHost && !hariHost) return;
    S = S || {};
    var cap = $("#bot-stat-cap"), nEl = $("#bot-stat-n"), msEl = $("#bot-stat-ms");
    if (cap) cap.textContent = "statistik SQLite · per kanal & arah"
      + (S.sejak ? " · sejak " + S.sejak : "");
    if (cap) cap.title = "target % = jarak entry→TP · gerak % = perubahan harga "
      + "entry→exit (short dibalik) · $ = R bersih (setelah fee & funding) × risiko USDT";
    if (nEl) nEl.textContent = (S.n == null ? "—" : S.n + " trade tertutup");
    if (msEl) msEl.textContent = S.galat ? "—"
      : (S.ms == null ? "—" : "kueri " + S.ms + " ms");
    /* 25 Nov — kanal watchlist (wl…) kini ikut engine-nya, bukan kode mentah. */
    var NAMA_KANAL = { "csrs": "🚀 MACRO CS-RS", "rcl4h": "🧲 RECLAIM 4H", "apex4h": "⚡ APEX 4H", "ob": "🧱 BRICK", "ob4h": "🏰 BASTION 4H", "ob1d": "🏛️ OB 1D", "ob2h": "⭐ SCALP 2H", "ob30m": "🧱 TILE 30M",
      "tile": "🧱 TILE 30M", "2h": "🩸 HARVEST 2H", "4h": "🌊 SWING 4H",
      "1h": "⚡ SNIPER", "30m": "REVERSAL", "15m": "🎯 DART" };
    /* Satu engine bisa tercatat dengan dua kunci berbeda (mis. "tile" dan
       "ob30m" untuk TILE 30M). Kalau labelnya jadi sama, tambahkan kunci
       mentahnya supaya dua baris tidak terlihat seperti duplikat. */
    var labelKanal = {};
    (S.kanal || []).forEach(function (r) {
      var l = NAMA_KANAL[r.kanal] || namaEngine(r.kanal);
      labelKanal[l] = (labelKanal[l] || 0) + 1;
    });
    var namaKanal = function (k) {
      var l = NAMA_KANAL[k] || namaEngine(k);
      return labelKanal[l] > 1 ? l + " · " + k : l;
    };
    var rcell = function (v) {
      var td = el("td"); td.className = "n";
      if (v == null) { td.textContent = "—"; return td; }
      td.textContent = (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(2) + "R";
      td.style.color = v > 0 ? "#6EE7B7" : v < 0 ? "#E8877C" : "";
      return td;
    };
    var numCell = function (v) { var td = el("td", "n", v == null ? "—" : String(v)); return td; };
    if (chanHost) {
      /* 17 Nov (permintaan user) — tabel ini kini per KANAL + ARAH dan
         menampilkan hal yang benar-benar ditanyakan: arahnya long/short,
         target % (entry→TP), gerak % yang benar-benar terjadi saat posisi
         ditutup, dan uangnya dalam $ (R × risiko USDT). */
      var arahCell = function (r) {
        var d = String(r.dir || "").toLowerCase();
        return pill(d === "long" ? "LONG" : d === "short" ? "SHORT" : "—",
                    d === "long" ? "pos" : d === "short" ? "neg" : "mut");
      };
      var pctCell = function (v) {
        var td = el("td", "n");
        if (v == null) { td.textContent = "—"; return td; }
        td.textContent = (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(2) + "%";
        td.style.color = v > 0 ? "#6EE7B7" : v < 0 ? "#E8877C" : "";
        return td;
      };
      var usdCell = function (v, rata) {
        var td = el("td", "n");
        if (v == null) { td.textContent = "—"; return td; }
        var s = (v > 0 ? "+$" : v < 0 ? "−$" : "$") + Math.abs(v).toFixed(2);
        if (rata && Math.abs(v) >= 0.005) s += " · $" + Math.abs(v).toFixed(2) + "/trade";
        td.textContent = rata ? s : s;
        td.style.color = v > 0 ? "#6EE7B7" : v < 0 ? "#E8877C" : "";
        return td;
      };
      var AR = S.kanal_arah || [];
      var baris = AR.length ? AR : (S.kanal || []).map(function (r) {
        return { kanal: r.kanal, dir: "", n: r.n, m: r.m, l: r.l, wr: r.wr,
                 r: r.r, tp_pct: null, gerak_pct: null, usd: null };
      });
      /* 17 Nov (permintaan user) — klik baris kanal → rincian per trade.
         Trading sudah ikut di payload (dikirim server dengan waktu WIB), jadi
         membuka baris tidak memicu request apa pun. Klik lagi = tutup; satu
         baris terbuka sekaligus supaya tabel tidak jadi tak terbaca. */
      var harga = function (v) {
        if (v == null) return "—";
        var a = Math.abs(v);
        var d = a >= 1000 ? 2 : a >= 1 ? 4 : a >= 0.01 ? 5 : 8;
        return v.toFixed(d).replace(/0+$/, "").replace(/\.$/, "");
      };
      var detAktif = null;
      var bukaRincian = function (tr, trades, judul) {
        if (detAktif && detAktif !== tr) {
          var lama = detAktif.nextSibling;
          if (lama && lama.classList && lama.classList.contains("detrow")) lama.remove();
          detAktif.classList.remove("detbuka");
          var c = detAktif.querySelector(".det-caret");
          if (c) c.textContent = "▸";
        }
        if (detAktif === tr) {          // klik baris yang sama = tutup
          var tutup = tr.nextSibling;
          if (tutup && tutup.classList && tutup.classList.contains("detrow")) tutup.remove();
          tr.classList.remove("detbuka");
          detAktif = null;
          return;
        }
        detAktif = tr; tr.classList.add("detbuka");
        var lebar = tr.children.length || 1;
        var row = el("tr", "detrow");
        var td = el("td"); td.colSpan = lebar;
        row.appendChild(td);
        var kep = el("div", "det-judul", judul + " · " + trades.length + " trade"
          + (trades.length >= 80 ? " (ditampilkan 80 terbaru)" : ""));
        td.appendChild(kep);
        if (!trades.length) {
          td.appendChild(el("div", "empty", "rincian trade belum tersedia untuk baris ini"));
        } else {
          var wrap = el("div", "tw det-tw");
          table(wrap, [
            { h: "waktu (WIB)", c: function (x) { return txt(x.waktu, "st"); } },
            { h: "pair", c: function (x) { return txt(x.sym, "st"); } },
            { h: "arah", c: arahCell },
            { h: "entry", n: 1, c: function (x) { return numCell(harga(x.entry)); } },
            { h: "exit", n: 1, c: function (x) { return numCell(harga(x.exit)); } },
            { h: "R", n: 1, c: function (x) {
                var td3 = rcell(x.r);
                if (x.r_net != null && x.r !== x.r_net) {
                  td3.title = "kotor " + x.r.toFixed(2) + "R · bersih " + x.r_net.toFixed(2) + "R";
                }
                return td3;
              } },
            { h: "$ bersih", n: 1, c: function (x) { return usdCell(x.usd, false); } },
            { h: "hasil", c: function (x) {
                var td2 = txt(x.hasil, "st");
                td2.title = (x.alasan || "")
                  + (x.mfe_r == null ? "" : " · MFE " + x.mfe_r.toFixed(2) + "R")
                  + (x.mae_r == null ? "" : " · MAE " + x.mae_r.toFixed(2) + "R")
                  + (x.tp_sentuh ? " · TP tersentuh" : "");
                return td2;
              } }
          ], trades, "—");
          td.appendChild(wrap);
        }
        tr.parentNode.insertBefore(row, tr.nextSibling);
      };
      table(chanHost, [
        { h: "kanal", c: function (r) { return txt(namaKanal(r.kanal), "st"); } },
        { h: "arah", c: arahCell },
        { h: "n", n: 1, c: function (r) { return numCell(r.n); } },
        { h: "W/L", c: function (r) { return numCell((r.m || 0) + " / " + (r.l || 0)); } },
        { h: "WR", n: 1, c: function (r) { return numCell(r.wr == null ? null : r.wr.toFixed(1) + "%"); } },
        { h: "ΣR", n: 1, c: function (r) { return rcell(r.r); } },
        { h: "target %", n: 1, c: function (r) {
            var td = pctCell(r.tp_pct);
            td.title = "jarak entry→TP yang dikejar"
              + (r.risk_pct == null ? "" : " · risiko SL " + r.risk_pct.toFixed(2) + "%");
            return td;
          } },
        { h: "gerak %", n: 1, c: function (r) {
            var td = pctCell(r.gerak_pct);
            td.title = "perubahan harga entry→exit rata-rata (sudah dibalik untuk short)";
            return td;
          } },
        { h: "$ bersih", n: 1, c: function (r) { return usdCell(r.usd, true); } }
      ], baris,
        S.galat ? "kueri gagal: " + S.galat : "belum ada trade tertutup sejak reset",
        function (tr, r) {
          if (!r.trades || !r.trades.length) return;
          tr.classList.add("bisadet");
          var s = el("span", "det-caret", "▸");
          tr.firstChild.insertBefore(s, tr.firstChild.firstChild);
          tr.addEventListener("click", function () {
            var buka = !tr.classList.contains("detbuka");
            bukaRincian(tr, r.trades, namaKanal(r.kanal) + " · " + (r.dir || "?"));
            s.textContent = buka ? "▾" : "▸";
          });
        });

      /* 17 Nov (permintaan user) — TOTAL $ PER KANAL, gabungan long+short.
         Tabel di atas memecah per arah, jadi untuk menjawab "kanal ini
         untung berapa dolar" orang harus menjumlahkan sendiri dan sering
         salah tanda (short dibalik). Ringkasan ini menjumlahkan apa adanya:
         total $ seluruh arah, plus baris TOTAL semua kanal di bawahnya. */
      var kanalTot = [], peta = {};
      baris.forEach(function (r) {
        var k = String(r.kanal || "?");
        if (!peta[k]) { peta[k] = { kanal: k, n: 0, m: 0, l: 0, r: 0, usd: 0, ada_usd: false, trades: [] }; kanalTot.push(peta[k]); }
        var t = peta[k];
        t.n += num(r.n) || 0; t.m += num(r.m) || 0; t.l += num(r.l) || 0;
        t.r += num(r.r) || 0;
        if (r.usd != null) { t.usd += num(r.usd) || 0; t.ada_usd = true; }
        if (r.trades) t.trades = t.trades.concat(r.trades);
      });
      if (kanalTot.length) {
        var semua = { n: 0, m: 0, l: 0, r: 0, usd: 0, ada_usd: false, trades: [] };
        kanalTot.forEach(function (t) {
          semua.n += t.n; semua.m += t.m; semua.l += t.l; semua.r += t.r;
          if (t.ada_usd) { semua.usd += t.usd; semua.ada_usd = true; }
          semua.trades = semua.trades.concat(t.trades);
        });
        var wadah = el("div", "stat-total");
        var judul = el("div", "bot-eq-h");
        judul.appendChild(el("span", null, "total $ per kanal (long + short)"));
        wadah.appendChild(judul);
        var isi = kanalTot.map(function (t) {
          return { kanal: t.kanal, n: t.n, m: t.m, l: t.l, r: t.r,
                   usd: t.ada_usd ? t.usd : null,
                   trades: t.trades.sort(function (a, b) { return a.waktu < b.waktu ? 1 : -1; }) };
        });
        isi.push({ kanal: "TOTAL", n: semua.n, m: semua.m, l: semua.l,
                   r: semua.r, usd: semua.ada_usd ? semua.usd : null, total: true,
                   trades: semua.trades.sort(function (a, b) { return a.waktu < b.waktu ? 1 : -1; }) });
        table(wadah, [
          { h: "kanal", c: function (r) {
              var td = txt(r.total ? "TOTAL" : namaKanal(r.kanal), "st");
              if (r.total) td.style.fontWeight = "700";
              return td;
            } },
          { h: "n", n: 1, c: function (r) { return numCell(r.n); } },
          { h: "W/L", n: 1, c: function (r) { return numCell((r.m || 0) + " / " + (r.l || 0)); } },
          { h: "ΣR", n: 1, c: function (r) { return rcell(r.r); } },
          { h: "total $ bersih", n: 1, c: function (r) {
              var td = usdCell(r.usd, false);
              if (r.total) td.style.fontWeight = "700";
              return td;
            } }
        ], isi, "—", function (tr, r) {
          if (!r.trades || !r.trades.length) return;
          tr.classList.add("bisadet");
          var s = el("span", "det-caret", "▸");
          tr.firstChild.insertBefore(s, tr.firstChild.firstChild);
          tr.addEventListener("click", function () {
            var buka = !tr.classList.contains("detbuka");
            bukaRincian(tr, r.trades, r.total ? "SEMUA KANAL"
              : namaKanal(r.kanal) + " (long + short)");
            s.textContent = buka ? "▾" : "▸";
          });
        });
        chanHost.appendChild(wadah);
      }
    }
    if (hariHost) {
      table(hariHost, [
        { h: "tanggal (WIB)", c: function (r) { return txt(r.tanggal || "—", "st"); } },
        { h: "n", n: 1, c: function (r) { return numCell(r.n); } },
        { h: "W/L", c: function (r) { return numCell((r.m || 0) + " / " + (r.l || 0)); } },
        { h: "WR", n: 1, c: function (r) { return numCell(r.wr == null ? null : r.wr.toFixed(1) + "%"); } },
        { h: "ΣR", n: 1, c: function (r) { return rcell(r.r); } }
      ], (S.harian || []), "belum ada hari dengan trade tertutup");
    }
  }

  /* 17 Nov (permintaan user) — PANEL DIAGNOSTIK: berapa request Binance yang
     benar-benar dikirim pada build ini dan berapa yang dilayani cache SQLite.
     Angka dari server (binance_throttle menghitung di satu tempat), jadi
     bukan tebakan browser. Tujuannya: kalau build terasa lambat, kelihatan
     apakah penyebabnya antrean jaringan atau bukan. */
  function botDiag(DG) {
    var host = $("#bot-diag");
    if (!host) return;
    host.innerHTML = "";
    DG = DG || {};
    var B = DG.binance || {};
    var nJ = num(B.jaringan), nC = num(B.cache);
    var h = el("div", "bot-eq-h");
    h.appendChild(el("span", null, "diagnostik · request Binance per build"));
    var badge = el("b", "diag-badge " + (nJ === 0 ? "ok" : nJ > 40 ? "bad" : "warn"),
      nJ === 0 ? "0 jaringan" : nJ + " request jaringan");
    h.appendChild(badge);
    host.appendChild(h);
    var sub = el("div", "cap");
    sub.textContent = (nC ? nC + " dilayani cache SQLite · " : "")
      + "build " + (DG.build_ms == null ? "—" : (DG.build_ms / 1000).toFixed(2) + " dtk")
      + (B.weight ? " · bobot " + B.weight : "")
      + (B.terukur === false ? " · (throttle tidak aktif di build ini)" : "");
    host.appendChild(sub);
    var per = B.per || {};
    var kunci = Object.keys(per);
    if (!kunci.length) {
      host.appendChild(el("p", "empty", nJ === 0
        ? "Tidak ada request ke Binance: semua angka build ini datang dari cache/disk."
        : "Rincian endpoint tidak tersedia."));
      return;
    }
    var box = el("div", "tw diag-tw");
    host.appendChild(box);
    table(box, [
      { h: "endpoint", c: function (r) {
          var td = txt(r.endpoint, "st");
          if (/ cache$/.test(r.endpoint)) td.style.color = "#6EE7B7";   // dari SQLite
          return td;
        } },
      { h: "request", n: 1, c: function (r) {
          var td = el("td", "n", String(r.n));
          td.style.color = / cache$/.test(r.endpoint) ? "#6EE7B7" : "#F5C45C";
          td.style.fontWeight = "600";
          return td;
        } }
    ], kunci.map(function (k) { return { endpoint: k, n: per[k] }; }), "—");
  }

  /* 5 Des (permintaan user) — REDESIGN KALENDER PROFIT HARIAN FUTURES.
     Sumber: DATA.bot.kalender (server menghitung tanggal WIB → total $ bersih
     dari trade tertutup). Kotak hijau = profit (tanggal + $), kotak merah = rugi
     (tanggal + minus $), bebas animasi api, plus animasi transisi & KPI modern. */
  var KAL_BULAN = null;
  var KAL_DIR = "";        /* "prev" | "next" | "" arah transisi ganti bulan */
  var KAL_ANIM_KEY = "";   /* cegah kedip re-animasi tiap refresh data 60 dtk */
  var _KAL_LAST_TOT = null;
  var RW_FILTER = "all";   /* "all" | "pos" | "neg" */
  var RW_Q = "";
  var RW_TGL = "";         /* YYYY-MM-DD opsional saat klik sel kalender */
  var _WALLET_LAST_VAL = null;
  var KAL_NAMA = ["Januari", "Februari", "Maret", "April", "Mei", "Juni",
                  "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  var KAL_SINGKAT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
                     "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  function _kalDua(n) { return (n < 10 ? "0" : "") + n; }
  function _wibTodayIso() {
    var d = new Date(Date.now() + 7 * 3600000);
    return d.getUTCFullYear() + "-" + _kalDua(d.getUTCMonth() + 1) + "-" + _kalDua(d.getUTCDate());
  }
  function _animVal(node, from, to, fmtFn) {
    if (!node) return;
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || from == null || Math.abs(to - from) < 0.005) {
      node.textContent = fmtFn(to);
      return;
    }
    var t0 = performance.now(), dur = 520;
    function step(now) {
      var p = Math.min(1, (now - t0) / dur);
      var ease = 1 - Math.pow(1 - p, 3);
      node.textContent = fmtFn(from + (to - from) * ease);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  function _walletSvg() {
    var ns = "http://www.w3.org/2000/svg";
    var s = document.createElementNS(ns, "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("fill", "none");
    s.setAttribute("stroke", "currentColor");
    s.setAttribute("stroke-width", "1.9");
    s.setAttribute("stroke-linecap", "round");
    s.setAttribute("stroke-linejoin", "round");
    var p1 = document.createElementNS(ns, "path");
    p1.setAttribute("d", "M21 7V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-1");
    var r1 = document.createElementNS(ns, "rect");
    r1.setAttribute("x", "15"); r1.setAttribute("y", "9"); r1.setAttribute("width", "7"); r1.setAttribute("height", "6"); r1.setAttribute("rx", "1.5");
    var c1 = document.createElementNS(ns, "circle");
    c1.setAttribute("cx", "18.2"); c1.setAttribute("cy", "12"); c1.setAttribute("r", ".9"); c1.setAttribute("fill", "currentColor");
    s.appendChild(p1); s.appendChild(r1); s.appendChild(c1);
    return s;
  }
  function _kalSvg() {
    var ns = "http://www.w3.org/2000/svg";
    var s = document.createElementNS(ns, "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("fill", "none");
    s.setAttribute("stroke", "currentColor");
    s.setAttribute("stroke-width", "1.9");
    s.setAttribute("stroke-linecap", "round");
    s.setAttribute("stroke-linejoin", "round");
    var r = document.createElementNS(ns, "rect");
    r.setAttribute("x", "3"); r.setAttribute("y", "4"); r.setAttribute("width", "18"); r.setAttribute("height", "17"); r.setAttribute("rx", "2.5");
    var l1 = document.createElementNS(ns, "line");
    l1.setAttribute("x1", "16"); l1.setAttribute("y1", "2"); l1.setAttribute("x2", "16"); l1.setAttribute("y2", "6");
    var l2 = document.createElementNS(ns, "line");
    l2.setAttribute("x1", "8"); l2.setAttribute("y1", "2"); l2.setAttribute("x2", "8"); l2.setAttribute("y2", "6");
    var l3 = document.createElementNS(ns, "line");
    l3.setAttribute("x1", "3"); l3.setAttribute("y1", "10"); l3.setAttribute("x2", "21"); l3.setAttribute("y2", "10");
    var p = document.createElementNS(ns, "path");
    p.setAttribute("d", "M8 15l2.5 2.5L16 13");
    s.appendChild(r); s.appendChild(l1); s.appendChild(l2); s.appendChild(l3); s.appendChild(p);
    return s;
  }

  /* 4 Des 2026 — KARTU DOMPET DIGITAL + 4 KPI BENTO DI TAB RIWAYAT.
     Menampilkan secara jelas apakah saldo dompet bertambah / berkurang dari modal awal. */
  function renderPnlWallet(B) {
    var host = $("#pnl-wallet");
    if (!host) return;
    host.innerHTML = "";
    var dot = $("#mt-pnl-dot");
    var mb = $("#pnl-mode-badge");
    if (!B) {
      if (dot) dot.className = "mt-dot flat";
      return;
    }
    var mStr = String(B.mode || "live").toLowerCase();
    if (mb) {
      mb.textContent = mStr === "live" ? "LIVE MAINNET" : mStr.toUpperCase();
      mb.className = "mode-badge " + (mStr === "live" ? "live" : "demo");
    }

    var EL = B.equity_live || {};
    var DB = B.dompet_binance || null;
    var UP = B.upnl || {};
    var H = B.harian || {};
    var RS = B.riset || {};
    var RW = B.riwayat || [];

    var modal = num(EL.modal) != null ? num(EL.modal) : (num(B.modal) != null ? num(B.modal) : 500);
    var hasBinance = DB && num(DB.usdt) != null;
    /* 23 Des — angka utama = equity live bot, satu-satunya yang setara dengan modal.
       Saldo Binance ikut setoran & posisi manual, jadi ditampilkan terpisah di bawah. */
    var saldo = num(EL.sekarang) != null ? num(EL.sekarang) : (hasBinance ? num(DB.usdt) : modal);
    var realisasi = num(EL.realisasi) != null ? num(EL.realisasi) : 0;
    var mengambang = num(UP.usd) != null ? num(UP.usd) : (num(EL.mengambang) != null ? num(EL.mengambang) : 0);
    var delta = saldo - modal;
    var deltaPct = modal > 0 ? (delta / modal * 100) : 0;
    var arahCls = delta > 0.005 ? "pos" : delta < -0.005 ? "neg" : "flat";
    var cardCls = arahCls === "pos" ? "is-up" : arahCls === "neg" ? "is-dn" : "is-flat";

    if (dot) dot.className = "mt-dot " + arahCls;

    /* ── Kiri: Kartu Dompet Digital ── */
    var card = el("div", "pw-card " + cardCls);
    var top = el("div", "pw-top");
    var brand = el("span", "pw-brand");
    var ico = el("span", "pw-ico");
    ico.appendChild(_walletSvg());
    brand.appendChild(ico);
    brand.appendChild(el("span", null, "Dompet Digital · Equity Live"));
    top.appendChild(brand);

    var statusTxt = arahCls === "pos" ? "\u25b2 BERTAMBAH"
      : arahCls === "neg" ? "\u25bc BERKURANG" : "\u25cf MODAL AWAL";
    var badge = el("span", "pw-badge " + arahCls);
    badge.appendChild(el("i"));
    badge.appendChild(el("span", null, statusTxt));
    top.appendChild(badge);
    card.appendChild(top);

    var main = el("div", "pw-main");
    var balWrap = el("div", "pw-bal");
    var balNum = el("span", null, "$" + saldo.toFixed(2));
    balWrap.appendChild(balNum);
    balWrap.appendChild(el("span", "pw-unit", "USDT"));
    main.appendChild(balWrap);
    var dSign = delta > 0 ? "+" : delta < 0 ? "\u2212" : "";
    var dEl = el("span", "pw-delta " + arahCls,
      dSign + "$" + Math.abs(delta).toFixed(2) + " (" + dSign + Math.abs(deltaPct).toFixed(2) + "%)");
    main.appendChild(dEl);
    card.appendChild(main);

    var prevBal = _WALLET_LAST_VAL == null ? modal : _WALLET_LAST_VAL;
    _WALLET_LAST_VAL = saldo;
    _animVal(balNum, prevBal, saldo, function (v) { return "$" + v.toFixed(2); });

    /* Meter pertumbuhan saldo terhadap modal awal (pusat skala 0..2x modal) */
    var meter = el("div", "pw-meter");
    var mh = el("div", "pw-meter-h");
    mh.appendChild(el("span", null, "Modal awal $" + modal.toFixed(2) + " \u2192 equity kini $" + saldo.toFixed(2)));
    var pctLabel = arahCls === "pos" ? "tumbuh +" + deltaPct.toFixed(1) + "%"
      : arahCls === "neg" ? "turun " + deltaPct.toFixed(1) + "%" : "seimbang 0,0%";
    mh.appendChild(el("b", null, pctLabel));
    meter.appendChild(mh);
    var bar = el("div", "pw-bar");
    var fill = el("div", "pw-bar-fill " + arahCls);
    var pctFill = modal > 0 ? Math.max(8, Math.min(100, (saldo / (modal * 2)) * 100)) : 50;
    bar.appendChild(fill);
    meter.appendChild(bar);
    card.appendChild(meter);
    requestAnimationFrame(function () { fill.style.width = pctFill.toFixed(1) + "%"; });

    /* 4 Sub-Metrik Dompet */
    var meta = el("div", "pw-meta");
    var addMeta = function (lbl, val, cls) {
      var m = el("div", "pw-m");
      m.appendChild(el("span", null, lbl));
      m.appendChild(el("b", cls || "", val));
      meta.appendChild(m);
    };
    addMeta("Modal Awal", "$" + modal.toFixed(2), "gold");
    addMeta("Realisasi", (realisasi < 0 ? "\u2212$" : "+$") + Math.abs(realisasi).toFixed(2),
      realisasi > 0 ? "pos" : realisasi < 0 ? "neg" : "");
    addMeta("Mengambang", (mengambang < 0 ? "\u2212$" : "+$") + Math.abs(mengambang).toFixed(2),
      mengambang > 0 ? "pos" : mengambang < 0 ? "neg" : "");
    if (hasBinance && num(DB.tersedia) != null) {
      addMeta("Tersedia di Binance", "$" + num(DB.tersedia).toFixed(2), "pos");
    } else {
      addMeta("Posisi Aktif", String((B.terbuka || []).length) + " open", "");
    }
    card.appendChild(meta);
    host.appendChild(card);

    /* ── Kanan: 4 KPI Bento Cards ── */
    var kpis = el("div", "pw-kpis");
    var totR = 0, totU = 0, wins = 0, losses = 0;
    RW.forEach(function (r) {
      var rv = num(r.r) || 0, uv = num(r.usd) || 0;
      totR += rv; totU += uv;
      if (rv > 0) wins++; else if (rv < 0) losses++;
    });
    var nTot = RW.length;
    var wr = nTot ? (wins / nTot * 100) : null;
    var pf = num(RS.pf);

    var makeKpi = function (idx, label, val, sub, cls, extra) {
      var k = el("div", "pw-kpi " + (cls || ""));
      k.style.setProperty("--kd", String(idx));
      var kl = el("div", "pw-kl");
      kl.appendChild(el("span", null, label));
      k.appendChild(kl);
      k.appendChild(el("div", "pw-kv " + (cls || ""), val));
      if (extra) k.appendChild(extra);
      k.appendChild(el("div", "pw-ks", sub));
      kpis.appendChild(k);
    };

    /* KPI 1: Net PnL Terealisasi */
    makeKpi(0, "Net PnL Tertutup",
      nTot ? (totU < 0 ? "\u2212$" : "+$") + Math.abs(totU).toFixed(2) : "$0.00",
      nTot ? (totR > 0 ? "+" : "") + totR.toFixed(2) + "R dari " + nTot + " trade tertutup"
        : "Mulai bersih dari modal $" + modal.toFixed(2),
      nTot ? (totU > 0 ? "pos" : totU < 0 ? "neg" : "gold") : "gold");

    /* KPI 2: Winrate + Dual W/L Bar */
    var wlBar = el("div", "pw-wlbar");
    var wEl = el("i", "w"), lEl = el("i", "l");
    wEl.style.width = "0%"; lEl.style.width = "0%";
    wlBar.appendChild(wEl); wlBar.appendChild(lEl);
    var wPct = nTot ? (wins / nTot * 100) : 0;
    var lPct = nTot ? (losses / nTot * 100) : 0;
    requestAnimationFrame(function () {
      wEl.style.width = wPct.toFixed(1) + "%";
      lEl.style.width = lPct.toFixed(1) + "%";
    });
    makeKpi(1, "Win Rate",
      wr == null ? "\u2014" : wr.toFixed(1) + "%",
      nTot ? wins + " Profit \u00b7 " + losses + " Minus" : "Menunggu trade tertutup pertama",
      wr == null ? "gold" : wr >= 50 ? "pos" : "neg", wlBar);

    /* KPI 3: Hari Ini (WIB) */
    var hN = num(H.n) || 0, hU = num(H.usd) || 0, hR = num(H.r) || 0;
    makeKpi(2, "Hari Ini (WIB)",
      hN ? (hU < 0 ? "\u2212$" : "+$") + Math.abs(hU).toFixed(2) : "$0.00",
      hN ? (H.m || 0) + "W / " + (H.l || 0) + "L \u00b7 " + (hR > 0 ? "+" : "") + hR.toFixed(2) + "R"
        : "Belum ada trade ditutup hari ini",
      hN ? (hU > 0 ? "pos" : hU < 0 ? "neg" : "gold") : "gold");

    /* KPI 4: Profit Factor & Rata-rata R */
    var avgR = nTot ? (totR / nTot) : null;
    makeKpi(3, "Profit Factor",
      pf != null ? pf.toFixed(2) : (nTot && losses === 0 && wins > 0 ? "\u221e" : "\u2014"),
      avgR != null ? "Rata-rata " + (avgR > 0 ? "+" : "") + avgR.toFixed(2) + "R / trade"
        : "PF \u2265 1,5 = sehat \u00b7 Rust 1s trail aktif",
      pf != null ? (pf >= 1.3 ? "pos" : pf < 1 ? "neg" : "gold") : "gold");

    host.appendChild(kpis);
  }
  function botKalender(B) {
    var host = $("#bot-kalender");
    if (!host) return;
    host.innerHTML = "";
    var KAL = (B && B.kalender) || [];
    var per = {};                            // kunci = tanggal penuh YYYY-MM-DD
    var bulanAda = {};
    KAL.forEach(function (r) {
      var k = String((r && r.t) || "").slice(0, 10);
      if (/^\d{4}-\d{2}-\d{2}$/.test(k)) {
        per[k] = r;
        bulanAda[k.slice(0, 7)] = true;
      }
    });
    var hariIniWib = _wibTodayIso();
    var bulanNow = hariIniWib.slice(0, 7);
    var daftar = Object.keys(bulanAda);
    if (daftar.indexOf(bulanNow) === -1) daftar.push(bulanNow);
    daftar.sort().reverse();                 // terbaru di atas
    var adaData = Object.keys(bulanAda).sort().reverse();
    if (!KAL_BULAN || daftar.indexOf(KAL_BULAN) === -1) {
      KAL_BULAN = adaData[0] || bulanNow;     // bulan terakhir yang ada isinya
    }

    var thn = parseInt(KAL_BULAN.slice(0, 4), 10);
    var bln = parseInt(KAL_BULAN.slice(5, 7), 10) - 1;
    var totU = 0, totN = 0, totM = 0, totL = 0, adakah = false;
    var maksAbs = 0, nHariPos = 0, nHariNeg = 0;
    var hariU = [];
    Object.keys(per).forEach(function (k) {
      if (k.slice(0, 7) !== KAL_BULAN) return;
      var r = per[k], u = num(r.usd);
      adakah = true;
      totN += num(r.n) || 0;
      totM += num(r.m) || 0;
      totL += num(r.l) || 0;
      if (u != null) {
        totU += u;
        if (u > 0) nHariPos++;
        else if (u < 0) nHariNeg++;
        if (Math.abs(u) > maksAbs) maksAbs = Math.abs(u);
        hariU.push({ t: k, usd: u, n: num(r.n) || 0 });
      }
    });

    var animKey = KAL_BULAN + "|" + totN + "|" + totU.toFixed(2);
    var doAnim = (animKey !== KAL_ANIM_KEY);
    KAL_ANIM_KEY = animKey;
    var kalDir = KAL_DIR;
    KAL_DIR = "";

    var fmtUsd = function (v) {
      return (v > 0 ? "+$" : v < 0 ? "\u2212$" : "$") + Math.abs(v).toFixed(2);
    };
    var tglPendek = function (k) {
      var b = parseInt(k.slice(5, 7), 10) - 1;
      return parseInt(k.slice(8, 10), 10) + " " + KAL_SINGKAT[b];
    };
    var heroCls = adakah ? (totU > 0 ? "pos" : totU < 0 ? "neg" : "mut") : "mut";

    /* 1. Header Terintegrasi (Judul · Navigasi Bulan · Net Profit Bulan Ini) */
    var top = el("div", "kal-top");
    var tWrap = el("div", "kal-title-wrap");
    var ico = el("div", "kal-ico " + (adakah ? (totU > 0 ? "is-pos" : totU < 0 ? "is-neg" : "is-flat") : ""));
    ico.appendChild(_kalSvg());
    tWrap.appendChild(ico);
    var titles = el("div", "kal-titles");
    titles.appendChild(el("div", "kal-title", "Kalender Profit Harian"));
    titles.appendChild(el("div", "kal-subtag", "FUTURES \u00b7 WIB \u00b7 " + KAL_NAMA[bln].toUpperCase() + " " + thn));
    tWrap.appendChild(titles);
    top.appendChild(tWrap);

    var ctrl = el("div", "kal-controls");
    var nav = el("div", "kal-nav");
    var idx = Math.max(0, daftar.indexOf(KAL_BULAN));
    var tombol = function (aksi, label, teks) {
      var b = el("button", null, teks);
      b.type = "button";
      b.title = label;
      b.setAttribute("aria-label", label);
      b.disabled = aksi === "mundur" ? idx >= daftar.length - 1 : idx <= 0;
      b.addEventListener("click", function () {
        var i = daftar.indexOf(KAL_BULAN) + (aksi === "mundur" ? 1 : -1);
        if (i < 0 || i >= daftar.length) return;
        KAL_DIR = aksi === "mundur" ? "prev" : "next";
        KAL_BULAN = daftar[i];
        botKalender(B);
      });
      return b;
    };
    nav.appendChild(tombol("mundur", "bulan sebelumnya", "\u2039"));
    var sel = el("select");
    sel.setAttribute("aria-label", "pilih bulan kalender profit");
    daftar.forEach(function (k) {
      var th = parseInt(k.slice(0, 4), 10), bl = parseInt(k.slice(5, 7), 10) - 1;
      var op = el("option", null, KAL_NAMA[bl] + " " + th);
      op.value = k;
      if (k === KAL_BULAN) op.selected = true;
      sel.appendChild(op);
    });
    sel.addEventListener("change", function () {
      KAL_DIR = this.value < KAL_BULAN ? "prev" : "next";
      KAL_BULAN = this.value;
      botKalender(B);
    });
    nav.appendChild(sel);
    nav.appendChild(tombol("maju", "bulan berikutnya", "\u203a"));
    ctrl.appendChild(nav);

    if (KAL_BULAN !== bulanNow && daftar.indexOf(bulanNow) !== -1) {
      var btnNow = el("button", "kal-now-btn", "Bulan ini");
      btnNow.type = "button";
      btnNow.addEventListener("click", function () {
        KAL_DIR = bulanNow < KAL_BULAN ? "prev" : "next";
        KAL_BULAN = bulanNow;
        botKalender(B);
      });
      ctrl.appendChild(btnNow);
    }

    var hero = el("div", "kal-hero " + heroCls);
    hero.title = KAL_NAMA[bln] + " " + thn + " \u00b7 total $ bersih dari trade tertutup (WIB)";
    hero.appendChild(el("span", "kal-hero-lbl", "Net PnL"));
    var heroVal = el("b", "kal-hero-val", adakah ? fmtUsd(totU) : "Belum ada");
    hero.appendChild(heroVal);
    if (adakah && doAnim) {
      var fromTot = _KAL_LAST_TOT != null ? _KAL_LAST_TOT : 0;
      _animVal(heroVal, fromTot, totU, fmtUsd);
    }
    _KAL_LAST_TOT = adakah ? totU : null;
    ctrl.appendChild(hero);
    top.appendChild(ctrl);
    host.appendChild(top);

    /* 2. Ringkasan 4 Bento KPI Bulan Terpilih */
    var kpis = el("div", "kal-kpis");
    var mkKpi = function (urut, label, val, sub, cls, barRatio) {
      var box = el("div", "kal-kpi " + (cls || ""));
      box.style.setProperty("--kd", String(urut));
      box.appendChild(el("span", "kal-kl", label));
      box.appendChild(el("b", "kal-kv " + (cls || ""), val));
      if (sub) box.appendChild(el("span", "kal-ks", sub));
      if (barRatio != null) {
        var bar = el("div", "kal-wlbar");
        var wEl = el("i", "w");
        var lEl = el("i", "l");
        var wp = Math.max(0, Math.min(100, barRatio * 100));
        var lp = 100 - wp;
        if (doAnim) {
          wEl.style.width = "0%";
          lEl.style.width = "0%";
          requestAnimationFrame(function () {
            requestAnimationFrame(function () {
              wEl.style.width = wp.toFixed(1) + "%";
              lEl.style.width = lp.toFixed(1) + "%";
            });
          });
        } else {
          wEl.style.width = wp.toFixed(1) + "%";
          lEl.style.width = lp.toFixed(1) + "%";
        }
        bar.appendChild(wEl);
        bar.appendChild(lEl);
        box.appendChild(bar);
      }
      kpis.appendChild(box);
    };

    var wrPct = totN ? (totM / totN * 100) : null;
    mkKpi(0, "Total Trade", adakah ? String(totN) : "0",
      adakah ? (nHariPos + " hari hijau \u00b7 " + nHariNeg + " hari merah") : "Belum ada trade",
      adakah ? (totU >= 0 ? "gold" : "neg") : "mut");
    mkKpi(1, "Winrate Bulanan", wrPct != null ? wrPct.toFixed(1) + "%" : "\u2014",
      adakah ? (totM + "W / " + totL + "L") : "Menunggu trade",
      wrPct != null ? (totM >= totL ? "pos" : "neg") : "mut",
      totN ? (totM / totN) : null);

    var urut = hariU.slice().sort(function (a, b) { return a.usd - b.usd; });
    var jelek = urut.length ? urut[0] : null;
    var bagus = urut.length ? urut[urut.length - 1] : null;
    if (bagus && bagus.usd > 0) {
      mkKpi(2, "Hari Terbaik", "+$" + Math.abs(bagus.usd).toFixed(2),
        tglPendek(bagus.t) + " \u00b7 " + bagus.n + " trade", "pos");
    } else if (bagus) {
      mkKpi(2, "Hari Terbaik", fmtUsd(bagus.usd),
        tglPendek(bagus.t) + " \u00b7 " + bagus.n + " trade", "mut");
    } else {
      mkKpi(2, "Hari Terbaik", "\u2014", "Belum ada hari profit", "mut");
    }
    if (jelek && jelek.usd < 0) {
      mkKpi(3, "Hari Terburuk", "\u2212$" + Math.abs(jelek.usd).toFixed(2),
        tglPendek(jelek.t) + " \u00b7 " + jelek.n + " trade", "neg");
    } else if (adakah && nHariPos > 0) {
      mkKpi(3, "Hari Terburuk", "Nol minus",
        "100% hari profit bulan ini", "pos");
    } else {
      mkKpi(3, "Hari Terburuk", "\u2014", "Belum ada data", "mut");
    }
    host.appendChild(kpis);

    /* 3. Grid Kalender 7 Kolom (Kotak Hijau Profit · Kotak Merah Rugi) */
    var gridCls = "kal-grid " + (doAnim ? "kal-anim" : "kal-static")
      + (kalDir ? " dir-" + kalDir : "");
    var grid = el("div", gridCls);
    ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].forEach(function (d, di) {
      grid.appendChild(el("div", "kal-dow" + (di >= 5 ? " wknd" : ""), d));
    });
    var awal = new Date(thn, bln, 1).getDay();            // 0 = Minggu
    var geser = (awal + 6) % 7;                            // Senin = kolom 0
    var jmlHari = new Date(thn, bln + 1, 0).getDate();
    for (var g = 0; g < geser; g++) grid.appendChild(el("div", "kal-pad"));
    for (var d = 1; d <= jmlHari; d++) {
      var tgl = KAL_BULAN + "-" + _kalDua(d);
      var r = per[tgl];
      var isToday = (tgl === hariIniWib);
      var c = el("div", "kal-cell");
      c.style.setProperty("--ki", String(d - 1));
      if (isToday) c.className += " kal-today";
      if (RW_TGL && tgl === RW_TGL) c.className += " kal-sel";

      var crow = el("div", "kal-crow");
      var dwrap = el("span", "kal-dwrap");
      dwrap.appendChild(el("span", "kal-d", String(d)));
      if (isToday) {
        var tdot = el("i", "kal-tdot");
        tdot.title = "Hari ini (WIB)";
        tdot.setAttribute("aria-hidden", "true");
        dwrap.appendChild(tdot);
      }
      crow.appendChild(dwrap);

      if (!r) {
        c.className += " kosong";
        c.appendChild(crow);
      } else {
        var u = num(r.usd);
        var rv = num(r.r);
        var nTrade = num(r.n) || 0;
        var stCls = u == null ? " flat" : u > 0 ? " pos" : u < 0 ? " neg" : " flat";
        c.className += " aktif" + stCls;

        var mag = (u != null && maksAbs > 0)
          ? Math.max(0.20, Math.min(1, Math.abs(u) / maksAbs))
          : 0.25;
        var tint = (u != null && maksAbs > 0)
          ? (0.14 + 0.16 * Math.min(1, Math.abs(u) / maksAbs))
          : 0.14;
        c.style.setProperty("--mag", mag.toFixed(3));
        c.style.setProperty("--tint", tint.toFixed(3));

        crow.appendChild(el("span", "kal-meta", nTrade + "t"));
        c.appendChild(crow);

        c.appendChild(el("div", "kal-v", u == null ? "\u2014" : fmtUsd(u)));

        var foot = el("div", "kal-foot");
        var rLbl = rv != null
          ? (rv > 0 ? "+" : "") + rv.toFixed(1) + "R"
          : (r.wr != null ? "WR " + r.wr + "%" : " ");
        foot.appendChild(el("span", "kal-r", rLbl));
        var bar = el("span", "kal-bar");
        bar.setAttribute("aria-hidden", "true");
        bar.appendChild(el("i"));
        foot.appendChild(bar);
        c.appendChild(foot);

        c.title = d + " " + KAL_SINGKAT[bln] + " " + thn
          + " \u00b7 " + nTrade + " trade (" + (num(r.m) || 0) + "W/" + (num(r.l) || 0) + "L)"
          + (r.wr == null ? "" : " \u00b7 WR " + r.wr + "%")
          + " \u00b7 " + (u == null ? "$ tak terhitung" : fmtUsd(u))
          + " \u00b7 klik untuk filter tabel riwayat";
        c.setAttribute("role", "button");
        c.setAttribute("tabindex", "0");
        c.setAttribute("aria-pressed", RW_TGL === tgl ? "true" : "false");
        (function (tglPilih) {
          var toggleTgl = function () {
            RW_TGL = (RW_TGL === tglPilih) ? "" : tglPilih;
            botCard();
            var rwEl = $("#bot-riwayat");
            if (RW_TGL && rwEl) rwEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
          };
          c.addEventListener("click", toggleTgl);
          c.addEventListener("keydown", function (ev) {
            if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); toggleTgl(); }
          });
        })(tgl);
      }
      grid.appendChild(c);
    }
    host.appendChild(grid);

    /* 4. Banner Filter Tanggal Terpilih (bila user klik kotak tanggal) */
    if (RW_TGL && RW_TGL.slice(0, 7) === KAL_BULAN && per[RW_TGL]) {
      var rp = per[RW_TGL];
      var ru = num(rp.usd);
      var rrv = num(rp.r);
      var selBar = el("div", "kal-selbar");
      var info = el("span");
      info.appendChild(document.createTextNode("Filter aktif: "));
      info.appendChild(el("b", null, tglPendek(RW_TGL) + " " + thn));
      info.appendChild(document.createTextNode(
        " \u00b7 " + (num(rp.n) || 0) + " trade (" + (num(rp.m) || 0) + "W/" + (num(rp.l) || 0) + "L)"
        + (ru == null ? "" : " \u00b7 " + fmtUsd(ru))
        + (rrv == null ? "" : " (" + (rrv > 0 ? "+" : "") + rrv.toFixed(1) + "R)")
      ));
      selBar.appendChild(info);
      var rst = el("button", null, "\u00d7 Tampilkan semua");
      rst.type = "button";
      rst.addEventListener("click", function () {
        RW_TGL = "";
        botCard();
      });
      selBar.appendChild(rst);
      host.appendChild(selBar);
    }

    /* 5. Legenda */
    var leg = el("div", "kal-legend");
    var addLeg = function (cls, teks) {
      var s = el("span");
      s.appendChild(el("i", cls));
      s.appendChild(document.createTextNode(teks));
      leg.appendChild(s);
    };
    addLeg("lg-p", "Profit (" + nHariPos + " hari)");
    addLeg("lg-n", "Minus (" + nHariNeg + " hari)");
    addLeg("lg-t", "Hari ini (WIB)");
    leg.appendChild(el("span", "kal-legend-tip", "Klik tanggal untuk filter tabel riwayat di bawah"));
    host.appendChild(leg);
    if (!adakah) {
      host.appendChild(el("p", "kal-kosong",
        "Belum ada trade yang ditutup di bulan ini \u2014 kalender terisi otomatis begitu posisi ditutup."));
    }
  }

  /* 4 Des 2026 (Upgrade #4) — LIVE RUST TELEMETRY PILL BAR di atas Command Deck. */
  function renderRustBar(R) {
    var host = $("#bot-rust-bar");
    if (!host) return;
    host.innerHTML = "";
    if (!R) {
      host.hidden = true;
      return;
    }
    host.hidden = false;
    var ok = !!R.hidup;
    var mkPill = function (label, cls, tip) {
      var s = el("span", "rt-pill " + (cls || ""), label);
      if (tip) s.title = tip;
      return s;
    };
    var lead = el("span", "rt-lead " + (ok ? "on" : "off"));
    lead.appendChild(el("i", "rt-dot"));
    lead.appendChild(el("b", null, "\ud83e\udd80 RUST " + (R.versi || "v0.3") + (ok ? " LIVE" : " OFFLINE")));
    host.appendChild(lead);

    var grp = el("div", "rt-pills");
    grp.appendChild(mkPill(
      "1s Trail " + (R.trail_1s ? "ON" : "OFF"),
      R.trail_1s ? "pos" : "mut",
      "Trailing SL & BEP via WebSocket !markPrice@arr@1s (" + (R.mark1s == null ? "\u2014" : R.mark1s.toLocaleString("id-ID") + " tick") + ")"
    ));
    var bgCls = R.bracket_ok ? "pos" : "warn";
    var bgTxt = "Bracket 10s \u00b7 " + (R.bracket_ok ? "BERSIH" : R.bracket_temuan + " temuan")
      + (R.bracket_auto_heal ? " (auto-heal)" : "");
    grp.appendChild(mkPill(bgTxt, bgCls, "Penjaga SL/TP anti-close_bursa tiap 10 detik"));
    var frStr = R.frames == null ? "" : (R.frames >= 1e6 ? (R.frames / 1e6).toFixed(2) + "M" : R.frames >= 1e3 ? Math.round(R.frames / 1e3) + "k" : String(R.frames));
    grp.appendChild(mkPill(
      "WS " + (R.streams || 162) + " stream" + (frStr ? " \u00b7 " + frStr + " fr" : ""),
      "info",
      "Unified DoH WebSocket /market/stream · likuidasi live: " + (R.liqs == null ? 0 : R.liqs)
    ));
    if (R.weight_pct != null) {
      var wCls = R.weight_pct < 40 ? "pos" : R.weight_pct < 70 ? "warn" : "neg";
      grp.appendChild(mkPill("Weight " + (+R.weight_pct).toFixed(1) + "%", wCls,
        "Binance REST weight: " + (R.weight || 0) + " / 2400"));
    }
    if (R.rust_tm) {
      grp.appendChild(mkPill("TM qkuk-rs", "gold", "Rust Monte Carlo Time Machine v3.1 (76\u00d7 vs NumPy)"));
    }
    host.appendChild(grp);

    var upS = num(R.uptime_s);
    var upTxt = upS == null ? "\u2014"
      : upS >= 3600 ? Math.floor(upS / 3600) + "j " + Math.floor((upS % 3600) / 60) + "m"
      : Math.floor(upS / 60) + "m";
    var right = el("span", "rt-up", "uptime " + upTxt + " \u00b7 reconn " + (R.reconn || 0));
    host.appendChild(right);
  }

  /* 5 Des 2026 (permintaan user) — Daftar ringkas Posisi Terbuka + tombol Bagikan
     (menghasilkan kartu Futures Qkuk Terminal siap unduh PNG / kirim ke teman) + drawer Detail 1-klik. */
  var _POS_OPEN_IDS = {};
  function renderOpenPositionCards(host, list, rustInfo) {
    if (!host) return;
    host.innerHTML = "";
    host.className = "pos-list";
    var rows = list || [];
    if (!rows.length) {
      var emp = el("div", "pos-empty");
      emp.appendChild(el("b", null, "Tidak ada posisi terbuka"));
      emp.appendChild(el("span", null, "Mesin Rust 10-engine WS & 1s Trail Guard siap mengeksekusi kandidat yang lolos harness."));
      host.appendChild(emp);
      return;
    }
    rows.forEach(function (r) {
      var sym = String(r.sym || "\u2014");
      var key = sym + "|" + (r.id || r.kanal || "");
      var dir = String(r.dir || "short").toLowerCase();
      var isLong = dir === "long";
      var entry = num(r.entry), sl = num(r.sl_kini) != null ? num(r.sl_kini) : num(r.sl);
      var sl0 = num(r.sl), tp = num(r.tp), mark = num(r.mark);
      var upnl = num(r.upnl_usd), upct = num(r.upnl_pct), riskUsd = num(r.risiko_usd);
      var rLive = (riskUsd && upnl != null) ? (upnl / riskUsd) : null;
      var clsState = (rLive != null && rLive <= -0.5) ? "is-rugi"
        : (upnl != null && upnl > 0) ? "is-pos" : (upnl != null && upnl < 0) ? "is-neg" : "is-flat";
      var ks = (r.kanal_ikut && r.kanal_ikut.length) ? r.kanal_ikut : [r.kanal];
      var kTxt = ks.map(function (k) { return String(k || "").toUpperCase(); }).join("+");

      var rowEl = el("div", "pos-row " + clsState);
      var bar = el("div", "pos-row-bar");

      /* ── Kiri: Pair + Arah + Engine + Lev + Umur ── */
      var left = el("div", "pos-row-left");
      left.appendChild(el("b", "pos-sym", sym));
      left.appendChild(el("span", "pos-dir " + (isLong ? "pos" : "neg"),
        (isLong ? "\u25b2 LONG" : "\u25bc SHORT")));
      left.appendChild(el("span", "pos-tag", kTxt));
      if (r.leverage != null) left.appendChild(el("span", "pos-tag gold", Math.round(r.leverage) + "x"));
      var mUmur = num(r.umur_menit);
      if (mUmur != null) {
        left.appendChild(el("span", "pos-tag dim",
          mUmur < 90 ? Math.round(mUmur) + " mnt" : (mUmur / 60).toFixed(1) + " jam"));
      }
      if (r.trail_aktif || (rustInfo && rustInfo.trail_1s)) {
        left.appendChild(el("span", "pos-tag trail",
          r.trail_aktif ? "\ud83e\udd80 TRAIL" : "\ud83e\udd80 1s GUARD"));
      }
      if (r.runner_mode) {
        var rTag = el("span", "pos-tag trail", "\ud83d\ude80 RUNNER 72j");
        if (r.runner_htf && r.runner_htf.length) rTag.title = "Konfluensi HTF 48j: " + r.runner_htf.join(", ").toUpperCase();
        left.appendChild(rTag);
      }
      if (r.bounce) left.appendChild(el("span", "pos-tag warn", "BOUNCE"));
      bar.appendChild(left);

      /* ── Tengah: Harga Masuk -> Terakhir, SL & TP ringkas ── */
      var mid = el("div", "pos-row-mid");
      var spEnt = el("span");
      spEnt.innerHTML = "Masuk <b>" + fp(entry) + "</b> \u2192 Mark <b>" + fp(mark) + "</b>";
      mid.appendChild(spEnt);
      var spLvl = el("span");
      spLvl.textContent = "SL " + fp(sl) + " \u00b7 " + (r.runner_mode ? "TP 1H<EMA50 (72j)" : ("TP " + fp(tp)));
      mid.appendChild(spLvl);
      bar.appendChild(mid);

      /* ── Kanan: PnL + Bagikan + Detail ── */
      var right = el("div", "pos-row-right");
      var pnlWrap = el("div", "pos-pnl-vals");
      var pnlU = el("b", "pos-usd " + (upnl == null ? "dim" : upnl < 0 ? "neg" : "pos"),
        upnl == null ? "\u2014" : (upnl < 0 ? "\u2212$" : "+$") + Math.abs(upnl).toFixed(2));
      pnlWrap.appendChild(pnlU);
      var subP = [];
      if (upct != null) subP.push((upct < 0 ? "" : "+") + upct.toFixed(2) + "%");
      if (rLive != null) subP.push((rLive > 0 ? "+" : "") + rLive.toFixed(2) + "R");
      pnlWrap.appendChild(el("span", "pos-pct " + (upnl == null ? "dim" : upnl < 0 ? "neg" : "pos"),
        subP.join(" \u00b7 ") || "\u2014"));
      right.appendChild(pnlWrap);

      var btnShare = el("button", "pos-share-btn", "\ud83d\udce4 Bagikan");
      btnShare.type = "button";
      btnShare.title = "Buat & download kartu profit Futures Qkuk Terminal";
      btnShare.addEventListener("click", function (ev) {
        ev.stopPropagation();
        if (!window.QKUK_SHARE) return;
        window.QKUK_SHARE.open({
          sym: sym,
          dir: dir,
          entry: entry,
          last: mark,
          sl: sl,
          tp: tp,
          leverage: num(r.leverage) || 10,
          baseLeverage: num(r.leverage) || 10,
          roiPct: upct,
          pnlR: rLive,
          pnlUsd: upnl,
          kanal: kTxt,
          status: r.trail_aktif ? "OPEN \u00b7 TRAIL AKTIF" : "OPEN POSISI",
          waktu: r.waktu || "",
          kind: "open"
        });
      });
      right.appendChild(btnShare);

      var btn = el("button", "pos-btn", _POS_OPEN_IDS[key] ? "Tutup \u25b4" : "Detail \u25be");
      btn.type = "button";
      btn.setAttribute("aria-expanded", _POS_OPEN_IDS[key] ? "true" : "false");
      right.appendChild(btn);
      bar.appendChild(right);
      rowEl.appendChild(bar);

      /* ── Drawer Detail 1-Klik ── */
      var drawer = el("div", "pos-drawer");
      drawer.hidden = !_POS_OPEN_IDS[key];
      var addCell = function (l, v, cls, tip) {
        var d = el("div", "pos-dc");
        d.appendChild(el("span", null, l));
        var b = el("b", cls || "", v == null || v === "" ? "\u2014" : String(v));
        if (tip) b.title = tip;
        d.appendChild(b);
        drawer.appendChild(d);
      };
      var fUsd = function (v) { var n = num(v); return n == null ? "\u2014" : "$" + n.toFixed(2); };
      addCell("Margin $", fUsd(r.margin_usd));
      addCell("Risiko $ (1R)", fUsd(r.risiko_usd), "neg");
      addCell("Target TP $", fUsd(r.tp_usd), "pos");
      addCell("Skor & TF", (r.skor == null ? "\u2014" : Math.round(r.skor)) + " \u00b7 " + (r.tf_analisa || "\u2014") + "/" + (r.tf_entry || "\u2014"));
      var fAg = num(r.faktor_agent);
      addCell("Ukuran Agent", fAg == null ? "100%" : Math.round(fAg * 100) + "%");
      var ag = r.agent || {};
      addCell("Putusan Agent", ag.aksi ? (ag.aksi + (ag.yakin != null ? " " + Math.round(ag.yakin) : "")) : "\u2014",
        String(ag.aksi || "").toLowerCase() === "setuju" ? "pos" : String(ag.aksi || "").toLowerCase() === "tolak" ? "neg" : "warn",
        ag.alasan || "");
      var pu = r.putusan || {};
      addCell("Kelola Posisi", pu.aksi || "tahan", "gold", pu.alasan || "");
      addCell("SL Awal / Likuidasi", (sl0 ? fp(sl0) : "\u2014") + (r.liq_jarak_pct != null ? " \u00b7 liq " + (+r.liq_jarak_pct).toFixed(1) + "%" : ""));
      if (pu.alasan) {
        var note = el("div", "pos-note", "Catatan kelola: " + pu.alasan);
        drawer.appendChild(note);
      }
      rowEl.appendChild(drawer);

      btn.addEventListener("click", function () {
        var open = drawer.hidden;
        drawer.hidden = !open;
        _POS_OPEN_IDS[key] = open;
        btn.textContent = open ? "Tutup \u25b4" : "Detail \u25be";
        btn.setAttribute("aria-expanded", open ? "true" : "false");
      });

      host.appendChild(rowEl);
    });
  }

  function botCard() {
    var openHost = $("#bot-open"), accHost = $("#bot-acc"), sum = $("#bot-sum");
    if (!openHost) return;
    if (sum) sum.innerHTML = "";
    /* 12 Nov — data.json sesekali terbit tanpa blok `bot` (mis. siklus bursa
       gagal). Jangan kosongkan kartu: pakai salinan terakhir yang sudah tampil
       sampai server mengirim blok baru. */
    var B = DATA.bot || BOT_LAST;
    if (B) BOT_LAST = B;
    if (B) botNotifBaru(B);
    var hON = $("#bot-open-n");
    if (!B) {
      harnessTop(null);
      if (hON) hON.textContent = "—";
      table(openHost, [], [], "Bot auto-trade belum menjalankan siklus — jalankan: python3 zenbnb/autotrade/run.py once");
      if (accHost) accHost.innerHTML = "";
      botEquity([]);
      renderPnlWallet(null);
      botKalender(null);
      equityLiveChart(null, null, null);
      botStatDb(null);
      walDb(DATA.wal || null);
      reversalDb(DATA.reversal || null);
      return;
    }
    var _modeBadge = $("#bot-mode-badge"), _modeDesc = $("#bot-mode-desc");
    var _mStr = String(B.mode || "live").toLowerCase();
    if (_modeBadge) {
      _modeBadge.textContent = _mStr === "live" ? "LIVE MAINNET" : _mStr.toUpperCase();
      _modeBadge.className = "mode-badge " + (_mStr === "live" ? "live" : "demo");
    }
    if (_modeDesc) {
      _modeDesc.textContent = (_mStr === "live" ? "akun LIVE Binance" : "akun " + _mStr + " Binance")
        + " · " + (B.margin || "CROSSED")
        + " · leverage maksimum tiap pair"
        + (B.margin_min_usd && B.margin_max_usd ? " · margin " + B.margin_min_usd + "–" + B.margin_max_usd + " USDT/posisi" : "")
        + " · maks " + (B.maks_posisi || "—") + " posisi";
    }
    renderRustBar(DATA && DATA.rust_daemon);
    renderPnlWallet(B);
    equityLiveChart(B.equity_hist, (B.equity_live && B.equity_live.modal != null) ? B.equity_live.modal : B.modal, B.tutup_titik);
    if (window.QKUK3D && typeof window.QKUK3D.update === "function") {
      try { window.QKUK3D.update(B, DATA); } catch (_e3d) {}
    }
    botStatDb(B.stat_db);
    walDb(DATA.wal || null);
    reversalDb(DATA.reversal || null);
    if (sum) {
      var chip = function (l, v, cls) {
        var s = el("span", "bc-chip " + (cls || ""));
        s.appendChild(el("b", null, l));
        s.appendChild(el("span", null, v));
        return s;
      };
      var A = B.akurasi || {}, posOpen = (B.terbuka || []).length;
      sum.appendChild(chip("mode", B.mode || "—", B.mode === "dry_run" ? "warn" : "pos"));
      sum.appendChild(chip("modal", fdu(B.modal)));
      /* 17 Nov (permintaan user) — EQUITY LIVE: modal + hasil terealisasi +
         PnL mengambang. Begitu ada close minus, angka total dan chip ini
         langsung merah tanpa menunggu rekap harian. */
      var EL = B.equity_live;
      if (EL && EL.sekarang != null) {
        var dEL = EL.delta == null ? 0 : EL.delta;
        var tEL = dEL > 0 ? "+" : dEL < 0 ? "−" : "";
        var cEL = chip("equity",
          "$" + (+EL.sekarang).toFixed(2) + " · " + tEL + "$" + Math.abs(dEL).toFixed(2)
          + (EL.delta_pct == null ? "" : " (" + tEL + Math.abs(EL.delta_pct).toFixed(2) + "%)"),
          dEL < 0 ? "neg" : dEL > 0 ? "pos" : "mut");
        cEL.title = "modal $" + (+EL.modal).toFixed(2)
          + " · terealisasi " + ((EL.realisasi || 0) < 0 ? "−$" : "+$")
          + Math.abs(EL.realisasi || 0).toFixed(2)
          + " (" + (EL.realisasi_n || 0) + " trade tertutup)"
          + (EL.mengambang == null ? "" : " · mengambang "
             + (EL.mengambang < 0 ? "−$" : "+$") + Math.abs(EL.mengambang).toFixed(2));
        sum.appendChild(cEL);
      }
      var DB = B.dompet_binance;
      if (DB && DB.usdt != null) {
        var cDB = chip("dompet Binance",
          "$" + (+DB.usdt).toFixed(2) + (DB.tersedia != null ? " · sedia $" + (+DB.tersedia).toFixed(2) : ""),
          "pos");
        cDB.title = "Saldo nyata Binance Futures Mainnet (read-only)"
          + (DB.margin_terpakai != null ? " · margin terpakai $" + (+DB.margin_terpakai).toFixed(2) : "")
          + (DB.margin_ratio_pct != null ? " · margin ratio " + (+DB.margin_ratio_pct).toFixed(2) + "%" : "");
        sum.appendChild(cDB);
      }
      sum.appendChild(chip("leverage", "maks. tiap pair"));
      sum.appendChild(chip("margin", B.margin || "—"));
      sum.appendChild(chip("posisi", posOpen + "/" + (B.maks_posisi || "—"), posOpen ? "pos" : "mut"));
      var RC = B.risiko_crossed;
      if (RC && RC.notional_usd != null) {
        var rcCls = RC.status === "bahaya" ? "neg" : RC.status === "waspada" ? "warn" : (RC.notional_usd > 0 ? "pos" : "mut");
        var cRC = chip("notional CROSSED",
          "$" + (+RC.notional_usd).toFixed(0) + " · " + (+RC.efektif_x).toFixed(1) + "× eq",
          rcCls);
        cRC.title = "Total notional terbuka $" + (+RC.notional_usd).toFixed(2)
          + " · margin awal ≈$" + (+RC.margin_usd || 0).toFixed(2)
          + " · acuan equity $" + (+RC.eq_acuan || 30).toFixed(2)
          + " · status: " + String(RC.status || "aman").toUpperCase();
        sum.appendChild(cRC);
      }
      /* 12 Nov — total untung/rugi posisi yang MASIH jalan (belum terealisasi). */
      var UP = B.upnl || {};
      if (UP.usd != null) {
        sum.appendChild(chip("PnL mengambang",
          (UP.usd < 0 ? "−$" : "+$") + Math.abs(UP.usd).toFixed(2)
          + (UP.pct == null ? "" : " · " + (UP.pct < 0 ? "" : "+") + UP.pct.toFixed(2) + "%"),
          UP.usd < 0 ? "neg" : "pos"));
      }
      /* 12 Nov — ringkasan HARI INI: trade, W/L, R, dan dolarnya. */
      var H = B.harian || {};
      sum.appendChild(chip("hari ini", H.n
        ? (H.m + "W / " + H.l + "L · " + (H.r > 0 ? "+" : "") + H.r + "R · "
           + (H.usd > 0 ? "+" : H.usd < 0 ? "−" : "") + "$" + Math.abs(H.usd || 0).toFixed(2))
        : "belum ada trade", H.n ? (H.r >= 0 ? "pos" : "neg") : "mut"));
      /* 12 Nov (permintaan user) — ringkasan putusan agent HARI INI: berapa
         sinyal disetujui, dikecilkan, ditolak. Dihitung dari baris `buka`
         journal (keputusan saat sinyal masuk), jadi hari berjalan tetap
         terlihat walau belum ada trade yang tertutup. */
      var AH = B.agent_hari || {};
      if (AH.n) {
        var cA = chip("agent hari ini",
          "setuju " + (AH.setuju || 0) + " · tolak " + (AH.tolak || 0),
          (AH.setuju || 0) > (AH.tolak || 0) ? "pos" : (AH.tolak || 0) > (AH.setuju || 0) ? "neg" : "mut");
        cA.title = AH.n + " sinyal hari ini — setuju " + (AH.setuju || 0)
          + ", kecilkan " + (AH.kecilkan || 0) + ", tolak " + (AH.tolak || 0)
          + (AH.tanpa ? ", tanpa agent " + AH.tanpa : "")
          + ". Mode bayangan: agent hanya mencatat, eksekusi tetap jalan.";
        sum.appendChild(cA);
      } else {
        sum.appendChild(chip("agent hari ini", "belum ada sinyal", "mut"));
      }
      /* 12 Nov (permintaan user) — status AGENT & 9ROUTER apa adanya: hidup atau
         mati, model yang dipakai, dan putusan agent terakhir. Dibaca server saat
         penerbitan (proses nyata + /v1/models), jadi bukan tebakan halaman. */
      var AI = B.ai || {}, ag = AI.agent || {}, ll = AI.llm || {}, tx = AI.terakhir || {};
      var HS = AI.harness || {}, SK = AI.siklus || {};
      harnessTop(HS, SK, ag);;
      /* 12 Nov — indikator HARNESS: proses hidup DAN siklusnya baru berputar.
         Proses yang hidup tapi siklus >12 mnt dianggap macet (warn), bukan OK. */
      if (HS.status) {
        var cH = chip("harness",
          (HS.hidup ? "\u2713 " : HS.status === "macet" ? "\u26a0 " : "\u2717 ")
          + harnessLabel(HS, SK),
          HS.hidup ? "pos" : HS.status === "macet" ? "warn" : "neg");
        cH.title = "Agent harness (autotrade watch): " + (HS.status || "?")
          + (ag.pid ? " \u00b7 PID " + ag.pid : "")
          + (ag.umur ? " \u00b7 umur proses " + ag.umur : "")
          + "\nSiklus terakhir: " + (SK.t || "belum ada")
          + (SK.umur_menit == null ? "" : " (" + SK.umur_menit + " mnt lalu)")
          + (SK.kandidat == null ? "" : "\nKandidat dinilai: " + SK.kandidat)
          + (SK.sumber ? " \u00b7 agent: " + SK.sumber : "")
          + "\n\u226412 mnt = hidup; >12 mnt = macet.";
        sum.appendChild(cH);
      }
      if (ag.hidup != null || ll.hidup != null) {
        var nHidup = (ag.hidup ? 1 : 0) + (ll.hidup ? 1 : 0);
        var modelSingkat = String(ll.model || "").split("/").pop();
        var cAI = chip("agent & 9router",
          (ag.hidup ? "agent \u2713" : "agent \u2717") + " \u00b7 " +
          (ll.hidup ? "9router \u2713 " + (ll.n_model || 0) + " model" : "9router \u2717"),
          nHidup === 2 ? "pos" : nHidup ? "warn" : "neg");
        cAI.title = "agent AI (autotrade watch): " + (ag.hidup ? "hidup" : "MATI")
          + (ag.umur ? " \u00b7 umur proses " + ag.umur : "")
          + "\n9router " + (ll.url || "") + ": " + (ll.hidup ? "hidup" : "MATI")
          + " \u00b7 " + (ll.n_model || 0) + " model tersedia"
          + (ll.model ? "\nmodel dipakai: " + ll.model + (ll.model_ada === false ? " (TIDAK ada di daftar!)" : "") : "")
          + "\nposisi terbuka " + ((AI.posisi || {}).n || 0)
          + " \u00b7 dinilai agent " + ((AI.posisi || {}).dinilai || 0)
          + " \u00b7 ditahan lewat TP " + ((AI.posisi || {}).ditahan || 0);
        sum.appendChild(cAI);
        if (modelSingkat) sum.appendChild(chip("model LLM", modelSingkat, ll.hidup ? "mut" : "neg"));
        if (tx.aksi) {
          var lblAksi = String(tx.aksi).toLowerCase() === "tutup" ? "tutup"
            : String(tx.aksi).toLowerCase() === "tahan" ? "tahan" : tx.aksi;
          var cT = chip("putusan agent terakhir",
            lblAksi + (tx.sym ? " " + String(tx.sym).replace("USDT", "") : "")
            + (tx.keyakinan == null ? "" : " \u00b7 yakin " + tx.keyakinan),
            lblAksi === "tutup" ? "neg" : "pos");
          cT.title = (tx.waktu || "") + (tx.kanal ? " \u00b7 " + String(tx.kanal).toUpperCase() : "")
            + (tx.jenis ? " \u00b7 " + tx.jenis : "") + "\n" + (tx.alasan || "");
          sum.appendChild(cT);
        } else {
          sum.appendChild(chip("putusan agent terakhir", "belum ada", "mut"));
        }
      }
      sum.appendChild(chip("WR live bot", A.n ? (A.m + "W / " + A.l + "L \u00b7 " + A.wr + "%") : "belum ada",
        A.n ? (A.wr >= 50 ? "pos" : "neg") : "mut"));
      sum.appendChild(chip("total R", (A.r == null ? "—" : (A.r > 0 ? "+" : "") + A.r),
        (A.r || 0) >= 0 ? "pos" : "neg"));
      if (B.ts) sum.appendChild(chip("update", B.ts, "mut"));
      /* 12 Nov — siklus terbit gagal baca bursa: kartu menampilkan salinan
         terakhir yang sah (ditandai server), bukan posisi live. */
      if (B.basi) sum.appendChild(chip("data basi", "salinan terakhir", "warn"));
    }
    /* 18 Nov (permintaan user) — judul kecil tabel posisi terbuka: jumlah posisi
       hidup + total PnL mengambang, jadi tak perlu menjumlah baris manual. */
    if (hON) {
      var OPn = B.terbuka || [], UPn = 0;
      OPn.forEach(function (r) { UPn += num(r.upnl_usd) || 0; });
      hON.textContent = OPn.length
        ? OPn.length + " posisi \u00b7 " + (UPn < 0 ? "\u2212$" : "+$") + Math.abs(UPn).toFixed(2)
        : "tidak ada posisi";
      hON.style.color = OPn.length && UPn < 0 ? "var(--dn)" : OPn.length ? "var(--up)" : "";
    }
    /* 4 Des (Upgrade #1) — Live Position Cards dengan Price Ruler SL—Entry—Mark—TP */
    renderOpenPositionCards(openHost, B.terbuka || [], DATA && DATA.rust_daemon);

    botEquity(B.equity || []);
    /* 12 Nov — kurva kedua: kumulatif R per trade (dari blok riset). */
    botEquity((((B.riset || {}).equity_r) || []).map(function (r) {
      return { t: String(r.t || "").slice(5, 10), kum: r.kum_r, usd: r.r, n: 1 };
    }), { host: "#bot-eqr", val: "#bot-eqr-val", unit: "R", gid: "boteqr" });

    /* 2 Des (permintaan user) — kalender profit harian, di atas riwayat
       supaya performa per hari langsung terlihat. */
    botKalender(B);

    /* 12 Nov (permintaan user) — RIWAYAT TRADE TERTUTUP: "sedang open, sudah
       close, take profit, atau rugi" kelihatan per trade. Status dikirim
       server (TP / SL / CLOSE) supaya tak ditebak dari warna. */
    var wrapRW = $("#bot-riwayat");
    if (wrapRW) {
      wrapRW.innerHTML = "";
      var RW_ALL = B.riwayat || [];
      var nPosAll = 0, nNegAll = 0, totR = 0, totU = 0;
      RW_ALL.forEach(function (r) {
        var rv = num(r.r) || 0, uv = num(r.usd) || 0;
        totR += rv; totU += uv;
        if (rv > 0) nPosAll++; else if (rv < 0) nNegAll++;
      });
      var RW = RW_ALL.filter(function (r) {
        if (RW_FILTER === "pos" && !((num(r.r) || 0) > 0)) return false;
        if (RW_FILTER === "neg" && !((num(r.r) || 0) < 0)) return false;
        if (RW_Q && String(r.sym || "").toUpperCase().indexOf(RW_Q) === -1) return false;
        if (RW_TGL) {
          var tIso = String(r.t_wib || r.t || "").slice(0, 10);
          if (tIso !== RW_TGL) return false;
        }
        return true;
      });
      var hR = el("div", "bot-eq-h");
      hR.appendChild(el("span", null, "riwayat trade tertutup \u00b7 terbaru di atas"));
      hR.appendChild(el("b", null, RW_ALL.length
        ? RW_ALL.length + " trade \u00b7 " + (totR > 0 ? "+" : "") + totR.toFixed(2) + "R \u00b7 "
          + (totU < 0 ? "\u2212" : "+") + "$" + Math.abs(totU).toFixed(2)
        : "belum ada trade tertutup"));
      wrapRW.appendChild(hR);

      /* Filter bar interaktif: Semua / Profit / Minus + cari pair + tanggal dari kalender */
      var tools = el("div", "rw-tools");
      var pills = el("div", "rw-pills");
      [
        ["all", "Semua (" + RW_ALL.length + ")", ""],
        ["pos", "Profit (" + nPosAll + ")", "p-pos"],
        ["neg", "Minus (" + nNegAll + ")", "p-neg"]
      ].forEach(function (item) {
        var b = el("button", "rw-pill " + item[2] + (RW_FILTER === item[0] ? " on" : ""), item[1]);
        b.type = "button";
        b.addEventListener("click", function () { RW_FILTER = item[0]; botCard(); });
        pills.appendChild(b);
      });
      tools.appendChild(pills);
      var qIn = el("input", "rw-search");
      qIn.type = "search";
      qIn.placeholder = "cari pair\u2026 (ORDI, BTC)";
      qIn.value = RW_Q;
      qIn.setAttribute("aria-label", "Cari riwayat berdasarkan pair");
      qIn.addEventListener("input", function () {
        RW_Q = this.value.trim().toUpperCase();
        botCard();
        var nextIn = $("#bot-riwayat .rw-search");
        if (nextIn) { nextIn.focus(); try { nextIn.setSelectionRange(nextIn.value.length, nextIn.value.length); } catch (_e) {} }
      });
      tools.appendChild(qIn);
      if (RW_TGL) {
        var dtTag = el("button", "rw-date-tag", "Tanggal: " + RW_TGL + " \u00d7");
        dtTag.type = "button";
        dtTag.title = "Klik untuk hapus filter tanggal";
        dtTag.addEventListener("click", function () { RW_TGL = ""; botCard(); });
        tools.appendChild(dtTag);
      }
      wrapRW.appendChild(tools);

      var boxRW = el("div", "tw");
      wrapRW.appendChild(boxRW);
      var dur = function (m) {
        var n = num(m);
        if (n == null) return txt(null);
        return txt(n < 90 ? Math.round(n) + " mnt" : (n / 60).toFixed(1) + " jam", "n dim");
      };
      var uang = function (v) {
        var n = num(v);
        return txt(n == null ? null : (n < 0 ? "\u2212$" + Math.abs(n).toFixed(2) : "+$" + n.toFixed(2)),
                   "n " + (n == null ? "" : n < 0 ? "neg" : "pos"));
      };
      table(boxRW, [
        { h: "waktu", c: function (r) { return txt(r.waktu || r.t, "dim"); } },
        { h: "engine", c: function (r) {
            var ks = (r.kanal_ikut && r.kanal_ikut.length) ? r.kanal_ikut : [r.kanal];
            return txt(ks.map(function (k) { return String(k || "").toUpperCase(); }).join(" + "), "st");
          } },
        { h: "pair", c: function (r) { return txt(r.sym); } },
        { h: "side", c: function (r) { return side(r.dir); } },
        { h: "entry", n: true, c: function (r) { return txt(fp(r.entry), "n"); } },
        { h: "keluar", n: true, c: function (r) { return txt(r.exit == null ? null : fp(r.exit), "n"); } },
        { h: "hasil", c: function (r) { return pill(r.status || "\u2014", r.status_kelas || "mut"); } },
        { h: "R", n: true, c: function (r) {
            var v = num(r.r);
            return txt(v == null ? null : (v > 0 ? "+" : "") + v.toFixed(2), "n " + (v == null ? "" : v < 0 ? "neg" : "pos"));
          } },
        { h: "$", n: true, c: function (r) { return uang(r.usd); } },
        { h: "durasi", n: true, c: function (r) { return dur(r.umur_menit); } },
        { h: "sebab", c: function (r) {
            if (!r.alasan) return txt("\u2014", "dim");
            var s = String(r.alasan);
            var t = txt(s.length > 42 ? s.slice(0, 42) + "\u2026" : s, "dim");
            t.title = s + (r.runner_mode ? "\n\ud83d\ude80 RUNNER 72j" + (r.runner_htf && r.runner_htf.length ? " (" + r.runner_htf.join(", ").toUpperCase() + ")" : "") : "")
              + (r.r_tp != null ? "\nR saat TP tersentuh " + (+r.r_tp).toFixed(2) : "")
              + (r.tp_sentuh ? "\nTP pernah tersentuh \u2014 posisi ditahan" : "");
            return t;
          } },
        { h: "bagikan", c: function (r) {
            var td = el("td", "st");
            var b = el("button", "sig-share-btn", "\ud83d\udce4");
            b.type = "button";
            b.title = "Bagikan kartu profit/trade Qkuk Terminal";
            b.addEventListener("click", function (ev) {
              ev.stopPropagation();
              if (!window.QKUK_SHARE) return;
              var ks = (r.kanal_ikut && r.kanal_ikut.length) ? r.kanal_ikut : [r.kanal];
              var kTxt = ks.map(function (k) { return String(k || "").toUpperCase(); }).join("+");
              var stLbl = String(r.status || "CLOSED").toUpperCase();
              window.QKUK_SHARE.open({
                sym: r.sym,
                dir: r.dir,
                entry: num(r.entry),
                exit: num(r.exit),
                leverage: num(r.leverage) || (DATA && DATA.bot && num(DATA.bot.leverage)) || 10,
                pnlR: num(r.r),
                pnlUsd: num(r.usd),
                kanal: kTxt,
                status: stLbl,
                waktu: (r.waktu || r.t || "") + " WIB",
                kind: "closed"
              });
            });
            td.appendChild(b);
            return td;
          } }
      ], RW, RW_ALL.length
        ? "Tidak ada trade yang cocok dengan filter aktif."
        : "Belum ada trade yang ditutup \u2014 begitu posisi selesai, riwayat & hasil profit/minus langsung muncul di sini.");
      Array.prototype.forEach.call(boxRW.querySelectorAll("tbody tr"), function (tr, i) {
        var r = RW[i];
        if (!r) return;
        var rv = num(r.r);
        if (rv != null) tr.classList.add(rv > 0 ? "rw-pos" : rv < 0 ? "rw-neg" : "rw-flat");
      });

      /* 18 Nov (permintaan user) — HASIL PER KOIN (dolar): setelah trade
         ditutup, kelihatan tiap koin membawa berapa dolar (+/−), berapa kali
         trade, WR, dan total R. Sumber: bot.hasil_koin (server). */
      var HK_SEMUA = B.hasil_koin || [];
      var HK = hkData(B);
      if (HK_SEMUA.length) {
        var totD = 0;
        HK.forEach(function (r) { totD += num(r.usd) || 0; });
        var hK = el("div", "bot-eq-h");
        hK.appendChild(el("span", null, "hasil per koin setelah ditutup · terbesar di atas"));
        /* 18 Nov (permintaan user) — filter periode sama seperti tabel sinyal. */
        var selK = el("select");
        [ ["7", "7 hari"], ["30", "30 hari"], ["all", "semua"] ].forEach(function (o) {
          var op = el("option", null, o[1]);
          op.value = o[0];
          if (HK_PERIODE === o[0]) op.selected = true;
          selK.appendChild(op);
        });
        selK.setAttribute("aria-label", "periode hasil per koin");
        selK.addEventListener("change", function () { HK_PERIODE = this.value; botCard(); });
        hK.appendChild(selK);
        hK.appendChild(el("b", null, HK.length + " koin · "
          + (totD < 0 ? "−" : "+") + "$" + Math.abs(totD).toFixed(2)));
        wrapRW.appendChild(hK);
        var boxK = el("div", "tw");
        wrapRW.appendChild(boxK);
        table(boxK, [
          { h: "pair", c: function (r) { return txt(r.sym); } },
          { h: "trade", n: true, c: function (r) { return txt(r.n, "n"); } },
          { h: "W/L", n: true, c: function (r) {
              return txt((r.w || 0) + "/" + (r.l || 0), "n dim");
            } },
          { h: "WR", n: true, c: function (r) {
              return txt(r.wr == null ? null : r.wr + "%", "n");
            } },
          { h: "ΣR", n: true, c: function (r) {
              var v = num(r.r);
              return txt(v == null ? null : (v > 0 ? "+" : "") + v.toFixed(2),
                         "n " + (v == null ? "" : v < 0 ? "neg" : "pos"));
            } },
          { h: "$", n: true, c: function (r) {
              var v = num(r.usd);
              return txt(v == null ? null : (v < 0 ? "−$" + Math.abs(v).toFixed(2) : "+$" + v.toFixed(2)),
                         "n " + (v == null ? "" : v < 0 ? "neg" : "pos"));
            } },
          { h: "$/trade", n: true, c: function (r) {
              var v = num(r.usd_rata);
              return txt(v == null ? null : (v < 0 ? "−$" + Math.abs(v).toFixed(2) : "+$" + v.toFixed(2)),
                         "n " + (v == null ? "" : v < 0 ? "neg" : "pos"));
            } },
          { h: "terakhir", c: function (r) {
              return txt(r.terakhir ? String(r.terakhir).slice(5, 16).replace("T", " ") : null, "dim");
            } }
        ], HK, "Belum ada koin dengan trade tertutup pada periode ini.");
      }
    }

    /* ── 12 Nov — PANEL RISET PERFORMA ──────────────────────────────────────
       R bersih (fee+funding+slippage), drawdown, streak, sebaran per jam &
       simbol, guard engine, dan keputusan agent. Semua angka dari server. */
    var RS = B.riset || {};
    var wrapRisk = $("#bot-risiko");
    if (wrapRisk) {
      wrapRisk.innerHTML = "";
      if (RS.n) {
        var hK = el("div", "bot-eq-h");
        hK.appendChild(el("span", null, "risiko & biaya nyata"));
        hK.appendChild(el("b", null, RS.n + " trade tertutup"));
        wrapRisk.appendChild(hK);
        var cs = el("div", "bc-sum");
        var chip2 = function (l, v, cls) {
          var s = el("span", "bc-chip " + (cls || "mut"));
          s.appendChild(el("b", null, l));
          s.appendChild(el("span", null, v));
          return s;
        };
        var sg = function (v, d, suf) {
          if (v == null) return "—";
          return (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(d == null ? 2 : d) + (suf || "");
        };
        var clsOf = function (v) { return v == null ? "mut" : v > 0 ? "pos" : v < 0 ? "neg" : "mut"; };
        cs.appendChild(chip2("R bersih", sg(RS.tot_net) + "R", clsOf(RS.tot_net)));
        cs.appendChild(chip2("EV bersih", sg(RS.ev_net, 3) + "R", clsOf(RS.ev_net)));
        cs.appendChild(chip2("$ bersih", (RS.usd_net == null ? "—" : (RS.usd_net < 0 ? "−$" : "+$") + Math.abs(RS.usd_net).toFixed(2)), clsOf(RS.usd_net)));
        cs.appendChild(chip2("DD maks", sg(RS.dd_r) + "R" + (RS.dd_usd == null ? "" : " · " + sg(RS.dd_usd) + "$"), "neg"));
        cs.appendChild(chip2("streak", RS.streak == null ? "—" : (RS.streak > 0 ? RS.streak + " menang" : RS.streak < 0 ? Math.abs(RS.streak) + " kalah" : "flat"), clsOf(RS.streak)));
        cs.appendChild(chip2("rekor streak", (RS.streak_win_maks || 0) + "W / " + (RS.streak_loss_maks || 0) + "L"));
        var BI = RS.biaya || {};
        cs.appendChild(chip2("fee+funding", (BI.total_usd == null ? "—" : (BI.total_usd < 0 ? "−$" : "+$") + Math.abs(BI.total_usd).toFixed(2)), clsOf(BI.total_usd)));
        cs.appendChild(chip2("slippage", BI.slip_bps_avg == null ? "—" : sg(BI.slip_bps_avg) + " bps", clsOf(BI.slip_bps_avg)));
        var MM = RS.mae_mfe || {};
        if (MM.n) {
          cs.appendChild(chip2("MAE rata²", sg(MM.mae_avg) + "R", "neg"));
          cs.appendChild(chip2("MFE rata²", sg(MM.mfe_avg) + "R", "pos"));
        }
        var G = B.guard || {};
        var matiG = Object.keys(G).filter(function (k) { return G[k].mati; });
        cs.appendChild(chip2("guard engine", matiG.length ? "mati: " + matiG.join(", ") : "semua aktif", matiG.length ? "warn" : "pos"));
        wrapRisk.appendChild(cs);
      }
    }

    /* ── 14 Nov — PAPAN STRATEGI ───────────────────────────────────────────
       Permintaan user: "profile strategi tampilkan di website" + harness boleh
       menambah strategi sendiri. Dua tabel: (1) irisan journal yang sudah
       cukup sampel, (2) aturan yang DISUSUN otomatis oleh strategi.py —
       aktif / calon, lengkap dengan n, sesi independen, EV bersih, dan
       keyakinan bootstrap. Semua angka dari server (journal), bukan tafsiran. */
    var wrapPS = $("#bot-strategi");
    if (wrapPS) {
      wrapPS.innerHTML = "";
      var PS = B.papan || {}, SB = B.strategi || {};
      if (PS.n_trade || (SB.aktif || []).length || (SB.kombo || []).length) {
        var hPS = el("div", "bot-eq-h");
        hPS.appendChild(el("span", null, "papan strategi \u00b7 mana yang benar-benar menghasilkan (EV bersih)"));
        hPS.appendChild(el("b", null, (PS.n_trade || SB.n_trade || 0) + " trade \u00b7 "
          + ((SB.aktif || []).length + " aturan aktif")
          + (PS.momentum_tercatat ? " \u00b7 " + PS.momentum_tercatat + " punya momentum BTC" : "")));
        wrapPS.appendChild(hPS);
        var evT = function (r) {
          var v = num(r.ev_net);
          return txt(v == null ? null : (v > 0 ? "+" : "") + v.toFixed(3) + "R",
                     "n " + (v == null ? "" : v > 0 ? "pos" : v < 0 ? "neg" : "dim"));
        };
        var pctC = function (v, d) {
          return txt(v == null ? null : v.toFixed(d == null ? 1 : d) + "%", "n dim");
        };
        /* (1) irisan journal — termasuk yang terburuk supaya tidak menipu */
        var rowsPS = (PS.teratas || []).concat(PS.terbawah || []);
        if (rowsPS.length) {
          wrapPS.appendChild(el("div", "pn-h lv-sub",
            "irisan journal \u00b7 " + (PS.n_min || 6) + " trade minimal \u00b7 teratas & terburuk"));
          var boxPS = el("div", "tw");
          wrapPS.appendChild(boxPS);
          table(boxPS, [
            { h: "engine", c: function (r) { return txt(String(r.kanal || "").toUpperCase(), "st"); } },
            { h: "irisan", c: function (r) { return txt(r.jenis || "\u2014", "dim"); } },
            { h: "nilai", c: function (r) { return txt(r.nilai == null ? "\u2014" : r.nilai); } },
            { h: "n", n: true, c: function (r) { return txt(r.n, "n"); } },
            { h: "WR", n: true, c: function (r) { return pctC(r.wr); } },
            { h: "EV net", n: true, c: evT },
            { h: "total R", n: true, c: function (r) {
                var v = num(r.total_r);
                return txt(v == null ? null : (v > 0 ? "+" : "") + v.toFixed(2),
                           "n " + (v == null ? "" : v < 0 ? "neg" : "pos"));
              } }
          ], rowsPS, "Belum ada irisan dengan sampel cukup.");
        }
        /* (2) aturan temuan harness sendiri */
        var rowsSB = [];
        (SB.aktif || []).forEach(function (x) { rowsSB.push({ a: x, st: "aktif", cls: "pos" }); });
        (SB.calon || []).forEach(function (x) { rowsSB.push({ a: x, st: "calon", cls: "mut" }); });
        (SB.gugur || []).forEach(function (x) { rowsSB.push({ a: x, st: "gugur", cls: "neg" }); });
        if (rowsSB.length) {
          wrapPS.appendChild(el("div", "pn-h lv-sub",
            "aturan yang disusun harness sendiri \u00b7 satu sesi = tanggal WIB \u00d7 arah \u00b7 "
            + (SB.diuji ? SB.diuji + " kombinasi diuji" : "") ));
          var boxSB = el("div", "tw");
          wrapPS.appendChild(boxSB);
          table(boxSB, [
            { h: "aturan", c: function (r) { return txt(r.a.aturan, "st"); } },
            { h: "status", c: function (r) { return pill(r.st, r.cls); } },
            { h: "n", n: true, c: function (r) { return txt(r.a.n, "n"); } },
            { h: "sesi", n: true, c: function (r) { return txt(r.a.n_sesi, "n dim"); } },
            { h: "WR", n: true, c: function (r) { return pctC(r.a.wr); } },
            { h: "EV net", n: true, c: function (r) { return evT(r.a); } },
            { h: "total R", n: true, c: function (r) {
                var v = num(r.a.total_r);
                return txt(v == null ? null : (v > 0 ? "+" : "") + v.toFixed(2),
                           "n " + (v == null ? "" : v < 0 ? "neg" : "pos"));
              } },
            { h: "yakin", n: true, c: function (r) {
                var v = num(r.a.yakin);
                return txt(v == null ? null : Math.round(v * 100) + "%", "n dim");
              } }
          ], rowsSB, "Harness belum menemukan aturan \u2014 butuh journal lebih banyak.");
          wrapPS.appendChild(el("p", "cap", SB.catatan || ""));
        }
        /* (3) KOMBINASI CIRI (14 Nov) — "engulfing 1h + di atas EMA9 + FVG"
           diuji sebagai satu aturan, bukan ciri tunggal. Karena itu tabelnya
           dipisah: `kombo` menyimpan daftar ciri + arah, sedangkan tabel di
           atas hanya memuat aturan berbasis kanal/skor/jam. */
        var rowsK = SB.kombo || [];
        wrapPS.appendChild(el("div", "pn-h lv-sub",
          "kombinasi ciri \u00b7 FVG / order block / pola candle / EMA / RSI"
          + (SB.diuji ? " \u00b7 " + SB.diuji + " kombinasi diuji" : "")));
        /* 19 Nov — BUG RENDER MATI: dashboard_data.py kini mengirim `kombo`
           sebagai objek datar ({dir, kombo, n, …}), sedangkan tabel di sini
           masih membaca `r.a.status`. TypeError di tengah botCard membuat
           SELURUH render setelahnya batal (bubbles & antrean ikut kosong)
           dan errornya tertelan .catch() pada load(). Terima dua bentuk. */
        if (rowsK.length) {
          var boxK = el("div", "tw");
          wrapPS.appendChild(boxK);
          table(boxK, [
            { h: "status", c: function (r) {
                var a = (r && r.a) || r || {};
                return pill(a.status === "aktif" ? "aktif" : "calon",
                            a.status === "aktif" ? "pos" : "mut");
              } },
            { h: "arah", c: function (r) { return txt(((r && r.a) || r || {}).dir || "\u2014", "dim"); } },
            { h: "kombinasi ciri", c: function (r) {
                var a = (r && r.a) || r || {};
                return txt((a.kombo || []).join(" + "), "st");
              } },
            { h: "n", n: true, c: function (r) { return txt(((r && r.a) || r || {}).n, "n"); } },
            { h: "sesi", n: true, c: function (r) { return txt(((r && r.a) || r || {}).n_sesi, "n dim"); } },
            { h: "WR", n: true, c: function (r) { return pctC(((r && r.a) || r || {}).wr); } },
            { h: "EV net", n: true, c: function (r) { return evT((r && r.a) || r || {}); } },
            { h: "total R", n: true, c: function (r) {
                var v = num(((r && r.a) || r || {}).total_r);
                return txt(v == null ? null : (v > 0 ? "+" : "") + v.toFixed(2),
                           "n " + (v == null ? "" : v < 0 ? "neg" : "pos"));
              } },
            { h: "yakin", n: true, c: function (r) {
                var v = num(((r && r.a) || r || {}).yakin);
                return txt(v == null ? null : Math.round(v * 100) + "%", "n dim");
              } }
          ], rowsK, "Belum ada kombinasi ciri dengan sampel cukup.");
          wrapPS.appendChild(el("p", "cap",
            "kombinasi = 2\u20133 ciri yang muncul bersamaan saat entry, satu arah. "
            + "status aktif butuh n\u2265" + ((SB.ambang || {}).n_min || 8)
            + ", sesi\u2265" + ((SB.ambang || {}).sesi_min || 3)
            + ", EV>+" + ((SB.ambang || {}).ev_min || 0.05) + "R."));
        } else {
          var nf = num(SB.fitur_tercatat);
          wrapPS.appendChild(el("p", "cap",
            "belum ada kombinasi \u2014 fitur chart (FVG/OB/pola candle/EMA/RSI) baru tercatat di "
            + (nf == null ? 0 : nf) + " dari " + (SB.n_trade || 0)
            + " trade. Trade lama tidak menyimpan snapshot ini, jadi pembuktiannya "
            + "menunggu trade baru sesudah 14 Nov."));
        }
      }
    }

    /* per jam WIB */
    var hostJam = $("#bot-jam");
    if (hostJam) {
      hostJam.innerHTML = "";
      var JM = RS.per_jam || [];
      if (JM.length) {
        var hJ = el("div", "bot-eq-h");
        hJ.appendChild(el("span", null, "performa per jam WIB"));
        hJ.appendChild(el("b", null, JM.length + " jam aktif"));
        hostJam.appendChild(hJ);
        var boxJ = el("div", "tw");
        hostJam.appendChild(boxJ);
        table(boxJ, [
          { h: "jam", c: function (r) { return txt(('0' + r.jam).slice(-2) + ":00", "dim"); } },
          { h: "n", n: true, c: function (r) { return txt(r.n, "n"); } },
          { h: "W/L", n: true, c: function (r) { return txt(r.m + "/" + r.l, "n"); } },
          { h: "WR", n: true, c: function (r) { return txt(r.wr == null ? null : r.wr.toFixed(1) + "%", "n"); } },
          { h: "R", n: true, c: function (r) { return txt((r.r > 0 ? "+" : "") + r.r.toFixed(2), "n " + (r.r < 0 ? "neg" : "pos")); } },
          { h: "$", n: true, c: function (r) { return txt((r.usd < 0 ? "−$" : "+$") + Math.abs(r.usd).toFixed(2), "n " + (r.usd < 0 ? "neg" : "pos")); } }
        ], JM, "—");
      }
    }

    /* per simbol */
    var hostSim = $("#bot-sim");
    if (hostSim) {
      hostSim.innerHTML = "";
      var SM = RS.per_sim || [];
      if (SM.length) {
        var hS = el("div", "bot-eq-h");
        hS.appendChild(el("span", null, "performa per simbol"));
        hS.appendChild(el("b", null, SM.length + " simbol"));
        hostSim.appendChild(hS);
        var boxS = el("div", "tw");
        hostSim.appendChild(boxS);
        table(boxS, [
          { h: "pair", c: function (r) { return txt(r.sym); } },
          { h: "n", n: true, c: function (r) { return txt(r.n, "n"); } },
          { h: "W/L", n: true, c: function (r) { return txt(r.m + "/" + r.l, "n"); } },
          { h: "R", n: true, c: function (r) { return txt((r.r > 0 ? "+" : "") + r.r.toFixed(2), "n " + (r.r < 0 ? "neg" : "pos")); } },
          { h: "$", n: true, c: function (r) { return txt((r.usd < 0 ? "−$" : "+$") + Math.abs(r.usd).toFixed(2), "n " + (r.usd < 0 ? "neg" : "pos")); } }
        ], SM, "—");
      }
    }

    /* keputusan agent */
    var wrapAg = $("#bot-agent");
    if (wrapAg) {
      wrapAg.innerHTML = "";
      var AG = B.agent || {};
      var agKeys = Object.keys(AG);
      /* 12 Nov — nilai VETO ditaruh di judul, bukan di tabel: yang dicari user
         bukan jumlah baris, tapi "agent menyelamatkan atau membuang R?". */
      var V = B.agent_veto || {};
      if (agKeys.length || V.n_tolak != null) {
        var hA2 = el("div", "bot-eq-h");
        hA2.appendChild(el("span", null, "agent (bayangan) · nilai veto vs akurasi"));
        var nTolak = num(V.n_tolak) || 0;
        var nilai = num(V.r_net_dihindari) || 0;
        hA2.appendChild(el("b", "n " + (nilai > 0 ? "pos" : nilai < 0 ? "neg" : "mut"),
          nTolak ? ("veto " + (nilai > 0 ? "+" : "") + nilai.toFixed(2) + "R · " + nTolak + " penolakan")
                 : (agKeys.length + " jenis putusan")));
        wrapAg.appendChild(hA2);
        /* vonis: <5 penolakan = sampel terlalu tipis untuk menaikkan otoritas */
        var vonis, clsV;
        if (nTolak < 5) { vonis = "sampel " + nTolak + "/5 penolakan — otoritas tetap bayangan"; clsV = "mut"; }
        else if (nilai >= 0.5) { vonis = "agent menyelamatkan " + nilai.toFixed(2) + "R — layak naik ke mode penuh"; clsV = "pos"; }
        else if (nilai <= -0.5) { vonis = "agent membuang " + Math.abs(nilai).toFixed(2) + "R — jangan naikkan otoritas"; clsV = "neg"; }
        else { vonis = "netral (" + (nilai > 0 ? "+" : "") + nilai.toFixed(2) + "R) — tetap bayangan"; clsV = "mut"; }
        var vn = el("div", "cap"); vn.appendChild(el("span", "n " + clsV, vonis));
        wrapAg.appendChild(vn);
        var boxAg = el("div", "tw");
        wrapAg.appendChild(boxAg);
        table(boxAg, [
          { h: "aksi", c: function (r) { return pill(r.aksi, r.ev > 0 ? "pos" : r.ev < 0 ? "neg" : "mut"); } },
          { h: "n", n: true, c: function (r) { return txt(r.n, "n"); } },
          { h: "WR", n: true, c: function (r) { return txt(r.wr == null ? null : r.wr.toFixed(1) + "%", "n"); } },
          { h: "totR", n: true, c: function (r) { return txt((r.r > 0 ? "+" : "") + r.r.toFixed(2), "n " + (r.r < 0 ? "neg" : "pos")); } },
          { h: "EV", n: true, c: function (r) { return txt(r.ev == null ? null : (r.ev > 0 ? "+" : "") + r.ev.toFixed(3), "n " + (r.ev < 0 ? "neg" : "pos")); } }
        ], agKeys.map(function (k) { return AG[k]; }), "—");
      }
    }

    /* 14 Nov (permintaan user) — LOG AGENT: panel bayangan 5 analis + cara
       berpikir agent. Tujuannya audit, bukan promosi: setiap kandidat
       memperlihatkan suara tiap analis, debat bull/bear, putusan LLM, dan apa
       yang benar-benar dilakukan bot. Angka dari state/agent_panel.json. */
    /* 14 Nov — PENJAGA SITUS: apakah data yang tampil benar-benar versi live
       terbaru? Status dari state/penjaga_situs.json (daemon terpisah, tetap
       jalan walau bot trading berhenti). */
    var wrapSt = $("#bot-situs");
    if (wrapSt) {
      wrapSt.innerHTML = "";
      var ST = B.situs || {};
      if (!ST.cek_terakhir) {
        var hSt0 = el("div", "bot-eq-h");
        hSt0.appendChild(el("span", null, "penjaga situs"));
        hSt0.appendChild(el("b", "n mut", "belum pernah jalan"));
        wrapSt.appendChild(hSt0);
      } else {
        var hSt = el("div", "bot-eq-h");
        hSt.appendChild(el("span", null, "penjaga situs · data live vs data terbit"));
        var cocok = !!ST.live_cocok;
        var umur = num(ST.umur_terbit_menit);
        var basi = umur != null && umur > 30;
        var clsSt = cocok ? (basi ? "mut" : "pos") : (ST.deploy_tertunda ? "mut" : "neg");
        var isiSt = cocok ? (basi ? "cocok · terbit " + umur + " mnt lalu" : "cocok · terbit " + (umur == null ? "—" : umur) + " mnt lalu")
                         : (ST.deploy_tertunda ? "deploy GitHub tertunda" : "BEDA — live " + (ST.live_dibuat || "?") + " / terbit " + (ST.lokal_dibuat || "?"));
        hSt.appendChild(el("b", "n " + clsSt, isiSt));
        wrapSt.appendChild(hSt);
        var capSt = el("div", "cap");
        capSt.appendChild(el("span", null,
          "cek terakhir " + String(ST.cek_terakhir || "").replace("T", " ").slice(0, 16)
          + " · aksi " + (ST.aksi || "—")
          + (ST.beda ? " · " + ST.beda : "")));
        wrapSt.appendChild(capSt);
      }
    }

    var wrapPn = $("#bot-panel");
    if (wrapPn) {
      wrapPn.innerHTML = "";
      var PNJ = B.panel || {};
      var SIK = (PNJ.siklus || [])[0];
      var hPn = el("div", "bot-eq-h");
      hPn.appendChild(el("span", null, "panel analis · 7 suara deterministik (0 token) — trader LLM memutuskan, BTC monitor memberi konteks"));
      hPn.appendChild(el("b", "n mut", SIK ? (SIK.n + " kandidat · " + String(SIK.ts || "").replace("T", " ").slice(0, 16)) : "belum ada siklus"));
      var lnkPn = el("a", "mut", "riwayat debat →");
      lnkPn.href = "panel.html";
      lnkPn.style.marginLeft = "10px";
      hPn.appendChild(lnkPn);
      wrapPn.appendChild(hPn);
      if (!SIK) {
        wrapPn.appendChild(el("div", "empty", "Panel belum mencatat siklus. Akan terisi pada siklus watch berikutnya yang punya kandidat."));
      } else {
        var kapPn = el("div", "cap");
        kapPn.appendChild(el("span", null,
          "T teknis · µ microstructure · R regime · M memori · F fade · S struktur · P PD-zone (Fib 0/0.5/1 P/D · EQL/EQH) — hijau searah sinyal, merah melawan, abu netral. "
          + "Agent = putusan LLM; Nyata = yang benar-benar dilakukan bot. "
          + (SIK.sumber ? "Sumber LLM: " + SIK.sumber + ". " : "")
          + (SIK.catatan ? "Catatan: " + SIK.catatan : "")));
        wrapPn.appendChild(kapPn);
        var NV = B.panel_nilai || {};
        if (NV.vonis) {
          var nv = el("div", "cap");
          var clsNv = NV.cukup ? (NV.r_dihindari <= -0.5 ? "pos" : NV.r_dihindari >= 0.5 ? "neg" : "mut") : "mut";
          nv.appendChild(el("span", "v " + clsNv, "nilai veto: " + NV.vonis
            + (NV.n_tereksekusi != null ? " (" + NV.n_tereksekusi + " trade cocok)" : "")));
          wrapPn.appendChild(nv);
        }
        if (SIK.pelajaran) {
          var pelPn = el("div", "cap");
          pelPn.appendChild(el("span", null, "pelajaran agent: " + SIK.pelajaran));
          wrapPn.appendChild(pelPn);
        }
        var rowsPn = (SIK.kandidat || []).map(function (r) { return r; });
        if (rowsPn.length) {
          var boxPn = el("div", "tw");
          wrapPn.appendChild(boxPn);
          table(boxPn, [
            { h: "kandidat", c: function (r) {
                var td = el("td");
                td.appendChild(el("b", null, r.sym || "—"));
                td.appendChild(el("span", "mut", " " + (r.kanal || "") + " · " + (r.dir || "") + " · skor " + (r.skor == null ? "—" : r.skor)));
                return td;
              } },
            { h: "7 analis", c: function (r) {
                var td = el("td");
                var singkat = { technical: "T", microstructure: "µ", regime: "R", memory: "M", fade: "F", structure: "S", pd_zone: "P" };
                var klaim = (r.panel && r.panel.klaim) || [];
                klaim.forEach(function (c) {
                  var cls = "mut";
                  if (c.dukung && c.dukung === r.dir) cls = "pos";
                  else if (c.dukung && c.dukung !== r.dir) cls = "neg";
                  var ch = el("span", "bc-chip " + cls, (singkat[c.analis] || "?") + (c.dukung ? " " + (c.dukung === r.dir ? "✓" : "✗") : " ·"));
                  ch.style.marginRight = "3px";
                  ch.title = (c.analis || "") + " · keyakinan " + (c.yakin == null ? "—" : c.yakin) + " · " + (c.ringkas || "");
                  td.appendChild(ch);
                });
                if (!klaim.length) td.appendChild(el("span", "mut", "tak tersedia"));
                return td;
              } },
            { h: "debat", n: true, c: function (r) {
                var d = (r.panel && r.panel.debat) || {};
                var td = el("td");
                td.appendChild(el("span", "n", d.keyakinan == null ? "—" : d.keyakinan));
                var s = (r.panel && r.panel.suara) || {};
                var bc = el("span", "mut", " " + (s.setuju || 0) + "✓/" + (s.tolak || 0) + "✗");
                bc.title = (d.bull || []).join(" | ") + ((d.bear || []).length ? " || lawan: " + (d.bear || []).join(" | ") : "");
                td.appendChild(bc);
                var bl = (d.bull || [])[0], br = (d.bear || [])[0];
                if (bl || br) {
                  var kap = el("div", "cap");
                  if (bl) { var sb = el("span", "v pos", "▲ " + String(bl).slice(0, 70)); sb.title = bl; kap.appendChild(sb); }
                  if (br) { var sr = el("span", "v neg", (bl ? "  " : "") + "▼ " + String(br).slice(0, 70)); sr.title = br; kap.appendChild(sr); }
                  td.appendChild(kap);
                }
                return td;
              } },
            { h: "agent", c: function (r) {
                var a = r.llm || {};
                var td = el("td");
                if (!a.aksi) { td.appendChild(el("span", "mut", "—")); return td; }
                td.appendChild(el("span", "bc-chip " + (a.aksi === "setuju" ? "pos" : a.aksi === "tolak" ? "neg" : "mut"), a.aksi + (a.keyakinan != null ? " " + a.keyakinan : "")));
                if (a.alasan) { var sp = el("span", "mut", " " + a.alasan.slice(0, 70)); sp.title = a.alasan; td.appendChild(sp); }
                return td;
              } },
            { h: "nyata", c: function (r) {
                var n = r.nyata || {};
                var td = el("td");
                var cls = n.aksi === "eksekusi" ? "pos" : (n.aksi === "ditolak" || n.aksi === "diblokir risiko") ? "neg" : "mut";
                var sp = el("span", "bc-chip " + cls, n.aksi || "—");
                if (n.alasan) sp.title = n.alasan;
                td.appendChild(sp);
                return td;
              } }
          ], rowsPn, "—");
        } else {
          wrapPn.appendChild(el("div", "empty", "siklus terakhir tidak punya kandidat"));
        }
      }
    }

    /* 14 Nov — penalaran Manajer Posisi (LLM) untuk posisi terbuka: tahan /
       tutup / geser SL, beserta alasannya. Dari state/agent_pos.json. */
    var wrapAp = $("#bot-agent-pos");
    if (wrapAp) {
      wrapAp.innerHTML = "";
      var APJ = B.agent_pos || {};
      var APS = (APJ.siklus || [])[0];
      var hAp = el("div", "bot-eq-h");
      hAp.appendChild(el("span", null, "manajer posisi · penalaran tahan / tutup / geser SL"));
      hAp.appendChild(el("b", "n mut", APS ? (APS.n + " posisi dinilai · " + String(APS.ts || "").replace("T", " ").slice(0, 16)) : "belum ada"));
      wrapAp.appendChild(hAp);
      if (!APS) {
        wrapAp.appendChild(el("div", "empty", "Belum ada siklus penilaian posisi."));
      } else {
        if (APS.catatan) { var capAp = el("div", "cap"); capAp.appendChild(el("span", null, "catatan: " + APS.catatan)); wrapAp.appendChild(capAp); }
        if ((APS.putusan || []).length) {
          var boxAp = el("div", "tw");
          wrapAp.appendChild(boxAp);
          table(boxAp, [
            { h: "posisi", c: function (r) { return txt((r.sym || "—") + " · " + (r.kanal || "") + " · " + (r.dir || "")); } },
            { h: "aksi", c: function (r) { return pill(r.aksi || "—", r.aksi === "tutup" ? "neg" : r.aksi === "tahan" ? "pos" : "mut"); } },
            { h: "yakin", n: true, c: function (r) { return txt(r.keyakinan, "n"); } },
            { h: "alasan", c: function (r) { var td = txt(r.alasan || "—"); td.title = r.alasan || ""; return td; } }
          ], APS.putusan, "—");
        } else {
          wrapAp.appendChild(el("div", "empty", "Agent tidak mengubah posisi pada siklus ini."));
        }
      }
    }

    /* BUKTI historis — angka mentah yang dipakai agent untuk memutuskan.
       12 Nov: tabel ini sengaja terbuka untuk umum; kalau bot salah, user bisa
       melihat irisan mana yang menyesatkan. `cukup` = n ≥ 8. */
    var wrapBk = $("#bot-bukti");
    if (wrapBk) {
      wrapBk.innerHTML = "";
      var BK = B.bukti || {};
      var TOT = BK.total || {};
      var hB = el("div", "bot-eq-h");
      hB.appendChild(el("span", null, "bukti historis · EV bersih per irisan (fee & funding sudah dipotong)"));
      hB.appendChild(el("b", null, TOT.n ? (TOT.n + " trade · WR " + TOT.wr + "% · EV " + sgn(TOT.ev_net, 2) + "R") : "belum ada trade"));
      wrapBk.appendChild(hB);
      var kolomBk = [
        { h: "irisan", c: function (r) { return txt(r.label); } },
        { h: "n", n: true, c: function (r) { return txt(r.n, "n"); } },
        { h: "WR", n: true, c: function (r) { return txt(r.wr == null ? null : r.wr.toFixed(1) + "%", "n"); } },
        { h: "EV bersih", n: true, c: function (r) { return txt(sgn(r.ev, 3), "n " + (r.ev < 0 ? "neg" : "pos")); } },
        { h: "data", c: function (r) { return pill(r.cukup ? "cukup" : "tipis", r.cukup ? "pos" : "mut"); } }
      ];
      function bkRows(arr, field, prefix) {
        return (arr || []).map(function (r) {
          return { label: prefix + " " + r[field], n: r.n, wr: num(r.wr), ev: num(r.ev_net), cukup: !!r.cukup };
        });
      }
      var barisBk = bkRows(BK.per_kanal, "kanal", "kanal")
        .concat(bkRows(BK.per_skor, "bucket", "skor"));
      if (barisBk.length) {
        var boxBk = el("div", "tw");
        wrapBk.appendChild(boxBk);
        table(boxBk, kolomBk, barisBk, "—");
      } else {
        wrapBk.appendChild(el("div", "empty", "belum ada irisan dengan sampel"));
      }
    }

    /* 12 Nov — KOREKSI: kelemahan tiap engine + saran, dihitung dari journal
       yang sama dengan tabel bukti. Sengaja apa adanya (teks monospace) supaya
       angka & vonis bisa dibandingkan baris per baris; bukan ringkasan model. */
    var wrapKor = $("#bot-koreksi");
    if (wrapKor) {
      wrapKor.innerHTML = "";
      var KR = String(B.koreksi || "").trim();
      if (KR) {
        var hK = el("div", "bot-eq-h");
        hK.appendChild(el("span", null, "koreksi engine · kelemahan & saran (diperbarui tiap hari)"));
        hK.appendChild(el("b", null, "deterministik, 0 token"));
        wrapKor.appendChild(hK);
        wrapKor.appendChild(el("pre", "bot-koreksi", KR));
      }
    }

    /* 22 Nov (permintaan user) — kinerja trade tertutup per SESI trading.
       Sesi memakai jam UTC (Asia/London/NY), bukan WIB. */
    var wrapSesi = $("#bot-sesi");
    if (wrapSesi) {
      wrapSesi.innerHTML = "";
      var SK = B.sesi_kinerja || {};
      var hS = el("div", "bot-eq-h");
      hS.appendChild(el("span", null, "kinerja per sesi trading · "
        + (SK.jendela_hari || 14) + " hari terakhir, jam UTC"));
      hS.appendChild(el("b", null, SK.n
        ? (SK.n + " trade · total " + sgn(SK.total_r, 2) + "R")
        : "belum ada trade"));
      wrapSesi.appendChild(hS);
      var barisSesi = (SK.baris || []).map(function (g) {
        return { label: (g.label || g.sesi) + (g.sesi === (B.sesi || {}).sesi ? " ◀ sekarang" : ""),
                 n: g.n, menang: g.menang, kalah: g.kalah,
                 wr: g.wr, ev: g.ev, r: g.r };
      });
      if (barisSesi.length) {
        var boxSesi = el("div", "tw");
        wrapSesi.appendChild(boxSesi);
        table(boxSesi, [
          { h: "sesi", c: function (r) { return txt(r.label); } },
          { h: "n", n: true, c: function (r) { return txt(r.n, "n"); } },
          { h: "W/L", n: true, c: function (r) { return txt(r.menang + "/" + r.kalah, "n"); } },
          { h: "WR", n: true, c: function (r) { return txt(r.wr == null ? null : r.wr.toFixed(1) + "%", "n"); } },
          { h: "EV", n: true, c: function (r) { return txt(sgn(r.ev, 3), "n " + (r.ev < 0 ? "neg" : "pos")); } },
          { h: "total R", n: true, c: function (r) { return txt(sgn(r.r, 2), "n " + (r.r < 0 ? "neg" : "pos")); } }
        ], barisSesi, "—");
        wrapSesi.appendChild(el("div", "cap", "Sesi UTC: Asia 00–07 · Asia+London 07–09 · London 09–12 · London+New York 12–16 · New York 16–21 · setelah NY 21–24. Trade lama dihitung ulang dari jamnya."));
      } else {
        wrapSesi.appendChild(el("div", "empty", "belum ada trade tertutup dalam " + (SK.jendela_hari || 14) + " hari"));
      }
    }

    /* log kejadian (pengganti notifikasi grup — sinyal tetap privat) */
    var wrapLog = $("#bot-log");
    if (wrapLog) {
      wrapLog.innerHTML = "";
      var LG = B.log || [];
      /* 12 Nov — jam log dulu ditampilkan mentah dari ISO UTC (08:35),
         padahal laptop & seluruh panel memakai WIB. Konversi +7 jam di sini. */
      var jamLog = function (iso) {
        var d = new Date(iso);
        if (isNaN(d.getTime())) return String(iso || "").replace("T", " ").slice(0, 16);
        d = new Date(d.getTime() + 7 * 3600e3);
        return d.getUTCFullYear() + "-" + ("0" + (d.getUTCMonth() + 1)).slice(-2) + "-"
          + ("0" + d.getUTCDate()).slice(-2) + " " + ("0" + d.getUTCHours()).slice(-2)
          + ":" + ("0" + d.getUTCMinutes()).slice(-2) + " WIB";
      };
      if (LG.length) {
        var hL = el("div", "bot-eq-h");
        hL.appendChild(el("span", null, "kejadian terakhir · di halaman ini saja, tidak dikirim ke WhatsApp"));
        hL.appendChild(sesiBadge(B.sesi));
        wrapLog.appendChild(hL);
        var ul = el("div", "bot-log gulir");
        LG.forEach(function (e) {
          var cls = e.jenis === "tutup" ? ((e.hasil === "tp" || (e.r || 0) > 0) ? "pos" : "neg")
                  : e.jenis === "guard" || e.jenis === "tolak" ? "warn" : "mut";
          var ic = e.jenis === "buka" ? "▲" : e.jenis === "tutup" ? "■" : e.jenis === "guard" ? "⛔" : "✋";
          var txt_ = (e.jenis === "buka" ? "BUKA " : e.jenis === "tutup" ? "TUTUP " : e.jenis === "guard" ? "GUARD " : "TOLAK ")
            + (e.sym || "") + (e.kanal ? " · " + String(e.kanal).toUpperCase() : "")
            + (e.jenis === "tutup" && e.r != null ? " · " + (e.r > 0 ? "+" : "") + (+e.r).toFixed(2) + "R" : "")
            + (e.alasan ? " — " + e.alasan : "");
          var row = el("div", "bot-logi " + cls);
          row.appendChild(el("span", "bi", ic));
          row.appendChild(el("span", "bt", txt_));
          row.appendChild(sesiTag(e.sesi));
          row.appendChild(el("span", "bs", jamLog(e.t)));
          ul.appendChild(row);
        });
        wrapLog.appendChild(ul);
      }
    }

    var PE = B.per_engine || {}, barisAcc = [];
    Object.keys(PE).forEach(function (k) {
      var s = PE[k] || {};
      barisAcc.push({ kanal: k, n: s.n || 0, m: s.m || 0, l: s.l || 0,
                      wr: s.wr, ev: s.ev, r: s.r, usd: s.usd, open: s.terbuka || 0 });
    });
    agentFeed(B);
    botPertahanan(B.pertahanan);
    botRegime(B.pertahanan);
    botSkill(B.skill);
    botLaporanTahan(B.laporan_tahan);
    function _r13SyncBridge(Bobj) {
      var bridge = $("#bot-sync-bridge");
      if (!bridge) return;
      var um = (Bobj && Bobj.usdtd_macro) || {};
      var pw = (Bobj && Bobj.pump_watch) || {};
      var sw = (Bobj && Bobj.smc_sweep) || {};
      var curMode = (window.QKUK_BOT_BUS && window.QKUK_BOT_BUS.mode) || "live";
      bridge.setAttribute("data-bot-mode", curMode);
      ["bot-radar", "bot-antrean", "bot-pump-antrean"].forEach(function (id) {
        var node = document.getElementById(id);
        if (node) node.setAttribute("data-bot-mode", curMode);
      });
      bridge.innerHTML = "";
      var top = el("div", "r13-bridge-top");
      var flow = el("div", "r13-bridge-flow");
      ["Tata Surya 14", "Radar", "Antrian", "Jalur 2 Pump"].forEach(function (nm, idx) {
        flow.appendChild(el("span", "r13-node", nm));
        if (idx < 3) {
          var wire = el("span", "r13-wire");
          wire.setAttribute("aria-hidden", "true");
          wire.appendChild(el("i", "r13-packet"));
          flow.appendChild(wire);
        }
      });
      top.appendChild(flow);
      var badges = el("div", "r13-bridge-badges");
      var uBias = String(um.macro_bias || "NEUTRAL");
      var uCls = uBias === "SHORT_MARKET" ? "neg" : uBias === "LONG_MARKET" ? "pos" : "warn";
      badges.appendChild(el("span", "r13-badge " + uCls,
        "USDT.D " + (um.usdt_dom != null ? Number(um.usdt_dom).toFixed(2) + "%" : "—") + " · " + uBias.replace("_MARKET", "")));
      badges.appendChild(el("span", "r13-badge", "Pump2 " + ((pw.items || []).length)));
      badges.appendChild(el("span", "r13-badge", "SMC-7 " + (sw.qualified_n || 0)));
      top.appendChild(badges);
      bridge.appendChild(top);
      var modes = el("div", "r13-mode-strip");
      modes.setAttribute("role", "group");
      modes.setAttribute("aria-label", "Mode sinkron Tata Surya 14, Radar, dan Antrean");
      [
        ["live", "● LIVE"],
        ["analisa", "⚡ Scan"],
        ["eksekusi", "🚀 Eksekusi"],
        ["tolak", "🛡️ Tolak"],
        ["antre", "⏳ Antre"],
        ["reclaim", "💧 SMC·OB"],
        ["hold", "🟢 Hold"]
      ].forEach(function (pair) {
        var btn = el("button", "r13-mode-btn m-" + pair[0] + (curMode === pair[0] ? " on" : ""), pair[1]);
        btn.type = "button";
        btn.setAttribute("data-r13-mode", pair[0]);
        btn.setAttribute("aria-pressed", curMode === pair[0] ? "true" : "false");
        btn.onclick = function () {
          if (window.QKUK_BOT_BUS) window.QKUK_BOT_BUS.setMode(pair[0], "bridge");
        };
        modes.appendChild(btn);
      });
      bridge.appendChild(modes);
    }
    if (window.QKUK_BOT_BUS && !window.__r13BusWired) {
      window.__r13BusWired = true;
      window.QKUK_BOT_BUS.subscribe(function (ev) {
        if (ev.type === "mode") {
          var m = ev.mode || "live";
          ["bot-sync-bridge", "bot-radar", "bot-antrean", "bot-pump-antrean"].forEach(function (id) {
            var node = document.getElementById(id);
            if (node) node.setAttribute("data-bot-mode", m);
          });
          Array.prototype.forEach.call(document.querySelectorAll(".r13-mode-btn,.r14-qbtn"), function (b) {
            var attr = b.getAttribute("data-r13-mode") || b.getAttribute("data-r14-mode");
            var on = attr === m;
            b.classList.toggle("on", on);
            if (b.hasAttribute("data-r13-mode")) b.setAttribute("aria-pressed", on ? "true" : "false");
          });
          var lbl = {analisa:"SCAN",burst:"BURST",eksekusi:"EXEC",tolak:"VETO",antre:"ANTRE",pump2:"PUMP2",reclaim:"SMC·OB",hold:"HOLD"}[m];
          var kEl = document.querySelector("#bot-radar .r5-kind");
          if (kEl && lbl) kEl.textContent = lbl;
          var sb = document.querySelector("#bot-radar .r14-stage-bar");
          if (sb) {
            var sMap = {live:0,analisa:1,burst:1,reclaim:1,pump2:1,antre:2,hold:2,eksekusi:3,tolak:3};
            var sI = sMap[m] != null ? sMap[m] : 0;
            sb.setAttribute("data-stage", String(sI));
            Array.prototype.forEach.call(sb.querySelectorAll(".r14-stage"), function (st, idx) {
              st.classList.toggle("on", idx === sI);
              st.classList.toggle("pass", idx < sI);
              if (idx === 3) st.textContent = m === "tolak" ? "4. TOLAK" : "4. EKSEKUSI";
            });
          }
        }
      });
    }
    _r13SyncBridge(B);
    botRadar(B);
    botDampak(B);
    botPerbandingan(B);
    botGerbang(B);
    botAgentStatus(B);
    botRelay(B);
    botAntrean(B.antrean, B);
    botPumpAntrean(B.pump_watch, B);
    botRebound(B.rebound_sinyal);
    if (accHost) table(accHost, [
      { h: "engine", c: function (r) { return txt(String(r.kanal).toUpperCase(), "st"); } },
      { h: "trade", n: true, c: function (r) { return txt(r.n, "n"); } },
      { h: "TP (win)", n: true, c: function (r) { return txt(r.m, "n"); } },
      { h: "lose", n: true, c: function (r) { return txt(r.l, "n"); } },
      { h: "winrate", n: true, c: function (r) { return txt(r.wr == null ? null : r.wr + "%", "n"); } },
      { h: "EV (R)", n: true, c: function (r) { return txt(r.ev == null ? null : r.ev, "n"); } },
      { h: "total R", n: true, c: function (r) { return txt(r.r == null ? null : (r.r > 0 ? "+" : "") + r.r, "n"); } },
      { h: "total $", n: true, c: function (r) {
          var v = num(r.usd);
          return txt(v == null ? null : (v < 0 ? "\u2212$" + Math.abs(v).toFixed(2) : "+$" + v.toFixed(2)),
                     "n " + (v == null ? "" : v < 0 ? "neg" : "pos"));
        } },
      { h: "terbuka", n: true, c: function (r) { return txt(r.open, "n dim"); } }
    ], barisAcc, "Belum ada trade bot yang tertutup — akurasi muncul setelah TP/SL pertama.");
    _balanceBotGrids();
  }

  /* 4 Des 2026 — Penyeimbang simetri grid 2-kolom: jika jumlah kartu aktif
     (non-kosong & tidak hidden) ganjil, kartu terakhir otomatis melebar 100%
     agar tidak pernah ada ruang kosong sebelah kanan. */
  function _balanceBotGrids() {
    [".bot-ops-grid", ".bot-ana-grid"].forEach(function (sel) {
      var grid = $(sel);
      if (!grid) return;
      var vis = [];
      Array.prototype.forEach.call(grid.children, function (ch) {
        ch.classList.remove("is-span-full");
        if (ch.hidden || ch.classList.contains("bot-ops-wide")) return;
        if (ch.innerHTML.trim().length > 0) vis.push(ch);
      });
      if (vis.length % 2 === 1) {
        vis[vis.length - 1].classList.add("is-span-full");
      }
    });
  }

  /* 15 Nov (permintaan user) — jumlah agent + log komunikasi terstruktur.
     Sumber: bot.agent_roles + bot.panel.siklus + bot.btc_agent. Ini BUKAN
     chat bebas: tiap baris adalah Claim/debat/putusan yang benar-benar
     dipakai harness, jadi bisa diaudit tanpa menebak. */
  function agentFeed(B) {
    var host = $("#bot-agents");
    if (!host) return;
    host.innerHTML = "";
    var roles = B.agent_roles || [];
    var panel = B.panel || {};
    var cycles = panel.siklus || [];
    var latest = cycles[0] || {};
    var btc = B.btc_agent || {};
    var aktif = {};
    (latest.kandidat || []).forEach(function (k) {
      ((k.panel || {}).klaim || []).forEach(function (c) { if (c.analis) aktif[c.analis] = 1; });
      if ((k.panel || {}).orderflow) aktif.orderflow = 1;
      if ((k.llm || {}).aksi) aktif.trader = 1;
    });
    if (btc.ringkas || btc.arah) aktif.btc_agent = 1;
    var nAktif = Object.keys(aktif).length;
    var h = el("div", "bot-eq-h");
    h.appendChild(el("span", null, "agent · " + (roles.length || 7) + " peran · panel dan eksekusi"));
    h.appendChild(el("b", "n mut", nAktif ? (nAktif + " aktif · siklus " + String(latest.ts || "").replace("T", " ").slice(5, 16)) : "belum ada siklus"));
    var lnk = el("a", "mut", "riwayat lengkap →");
    lnk.href = "panel.html";
    lnk.style.marginLeft = "10px";
    h.appendChild(lnk);
    h.appendChild(sesiBadge(B.sesi || (B.agent_log || {}).sesi_sekarang));
    host.appendChild(h);
    var ket = el("div", "cap");
    ket.appendChild(el("span", null, "Log komunikasi terstruktur: klaim analis → debat bull/bear → putusan trader → aksi nyata. "
      + "Bukan chat bebas; setiap baris berasal dari state/agent_panel.json."));
    host.appendChild(ket);
    if (roles.length) {
      var chips = el("div", "bc-sum");
      roles.forEach(function (r) {
        var on = !!aktif[r.id];
        var c = el("span", "bc-chip " + (on ? "pos" : "mut"), (r.nama || r.id) + (on ? " ✓" : " ·"));
        c.title = (r.jenis || "agent") + " — " + (r.ringkas || "");
        chips.appendChild(c);
      });
      host.appendChild(chips);
    }
    /* 21 Nov (pertanyaan user ETH/UNI) — log 24 jam datar dari dashboard:
       satu baris = satu tahap (klaim/debat/putusan/aksi), lengkap dengan
       tanggal. Versi lama memotong 4 siklus & 18 baris lalu hanya menampilkan
       jam tanpa tanggal, sehingga baris long dari hari lain bisa terbaca
       seolah keputusan siklus yang sama dengan short. */
    var AL = B.agent_log || {};
    var logRows = AL.baris || [];
    if (logRows.length) {
      var capAl = el("div", "cap");
      capAl.appendChild(el("span", null,
        "log 24 jam · " + AL.n + " baris (ditampilkan " + logRows.length + ", bisa digulir) · "
        + (AL.basi ? "arsip terakhir " + String(AL.ts_acuan || "").replace("T", " ").slice(0, 16) + " — bot belum mencatat siklus baru"
                   : "terbaru di atas")));
      host.appendChild(capAl);
      var capT = el("div", "cap");
      capT.appendChild(el("span", null,
        "T = arah kandidat engine, bukan opini terpisah (2.159 klaim diperiksa: 0 berbeda arah). "
        + "Kalau ETH/UNI terbaca long lalu short, itu kandidat berbeda di siklus berbeda — bukan sinyal yang berbalik dalam satu keputusan."));
      host.appendChild(capT);
      var ulAl = el("div", "bot-log gulir");
      logRows.forEach(function (r) {
        var arah = String(r.arah || "");
        var cls = (arah === "tolak" || arah === "lawan" || arah === "ditolak") ? "neg"
                : (arah === "setuju" || arah === "dukung" || arah === "long" || arah === "short"
                   || arah === "eksekusi") ? "pos" : "mut";
        var row = el("div", "bot-logi " + cls);
        row.appendChild(el("span", "bi", String(r.tahap || "?").slice(0, 1).toUpperCase()));
        var msg = "[" + String(r.tahap || "?") + " · " + String(r.dari || "?")
          + (r.sym ? " · " + r.sym : "") + (r.kanal ? " " + r.kanal : "")
          + (r.dir ? "/" + r.dir : "") + "] " + String(r.pesan || "");
        var bt = el("span", "bt", msg);
        bt.title = msg;
        row.appendChild(bt);
        row.appendChild(sesiTag(r.sesi || sesiDariWaktu(r.t)));
        row.appendChild(el("span", "bs", jamAl(r.t)));
        ulAl.appendChild(row);
      });
      host.appendChild(ulAl);
      if (btc.ringkas || btc.peringatan) {
        var capB = el("div", "cap");
        capB.appendChild(el("span", "mut", "BTC monitor " + jamAl(btc.ts) + " · "
          + (btc.peringatan || btc.ringkas || "")));
        host.appendChild(capB);
      }
      return;
    }
    var rows = [];
    cycles.slice(0, 4).forEach(function (sik) {
      (sik.kandidat || []).forEach(function (k) {
        var pn = k.panel || {};
        (pn.klaim || []).forEach(function (c) {
          rows.push({ t: sik.ts, dari: c.analis || "analis", sym: k.sym, kanal: k.kanal,
            arah: c.dukung || c.arah || "netral", yakin: c.yakin,
            pesan: c.ringkas || "(tanpa ringkasan)" });
        });
        ((pn.debat || {}).bull || []).forEach(function (m) {
          rows.push({ t: sik.ts, dari: "bull", sym: k.sym, kanal: k.kanal, arah: "dukung", pesan: m });
        });
        ((pn.debat || {}).bear || []).forEach(function (m) {
          rows.push({ t: sik.ts, dari: "bear", sym: k.sym, kanal: k.kanal, arah: "lawan", pesan: m });
        });
        if ((k.llm || {}).alasan) {
          rows.push({ t: sik.ts, dari: "trader", sym: k.sym, kanal: k.kanal,
            arah: (k.llm || {}).aksi || "putusan", yakin: (k.llm || {}).keyakinan,
            pesan: (k.llm || {}).alasan });
        }
        var ny = k.nyata || {};
        if (ny.aksi) {
          rows.push({ t: sik.ts, dari: "harness", sym: k.sym, kanal: k.kanal,
            arah: ny.aksi, pesan: ny.alasan || ("aksi nyata: " + ny.aksi) });
        }
      });
    });
    if (btc.ringkas || btc.peringatan) {
      rows.unshift({ t: btc.ts, dari: "btc_agent", sym: "BTCUSDT", kanal: "15m/30m/1h/4h",
        arah: btc.arah || "netral", pesan: btc.peringatan || btc.ringkas || "" });
    }
    if (!rows.length) {
      host.appendChild(el("div", "empty", "Belum ada komunikasi agent pada siklus terakhir."));
      return;
    }
    var capL = el("div", "cap");
    capL.appendChild(el("span", null, "log cadangan · " + rows.length + " baris dari 4 siklus terakhir (bisa digulir)"
      + (B.agent_log ? " — log 24 jam tidak tersedia" : "") + " · tanggal lengkap"));
    host.appendChild(capL);
    var ul = el("div", "bot-log gulir");
    rows.forEach(function (r) {
      var cls = (r.arah === "tolak" || r.arah === "lawan") ? "neg" :
                (r.arah === "setuju" || r.arah === "dukung" || r.arah === "long" || r.arah === "eksekusi") ? "pos" : "mut";
      var row = el("div", "bot-logi " + cls);
      row.appendChild(el("span", "bi", String(r.dari || "?").slice(0, 1).toUpperCase()));
      var msg = "[" + String(r.dari || "?") + (r.sym ? " · " + r.sym : "") + "] " + String(r.pesan || "");
      var bt2 = el("span", "bt", msg);
      bt2.title = msg;
      row.appendChild(bt2);
      row.appendChild(sesiTag(r.sesi || sesiDariWaktu(r.t)));
      row.appendChild(el("span", "bs", jamAl(r.t)));
      ul.appendChild(row);
    });
    host.appendChild(ul);
  }

  /* 21 Nov (permintaan user) — zona sesi trading. Pembalikan arah sering jatuh
     di pergantian sesi, jadi tiap signal/penolakan membawa label sesinya. */
  var SESI_NAMA = {"asia": "ASIA", "london": "LDN", "newyork": "NY",
                   "asia+london": "ASIA+LDN", "london+newyork": "LDN+NY",
                   "late": "LATE", "tak_tahu": "?"};
  function sesiTag(kode) {
    if (!kode) return document.createDocumentFragment();
    var t = el("span", "ss", SESI_NAMA[kode] || String(kode).toUpperCase());
    t.title = "sesi trading (UTC): " + (SESI_NAMA[kode] || kode);
    return t;
  }
  /* 22 Nov — baris log cadangan belum membawa field `sesi`; hitung dari jam
     UTC-nya supaya SETIAP baris kedua log tetap punya tag zona. */
  function sesiDariWaktu(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return null;
    var h = d.getUTCHours() + d.getUTCMinutes() / 60;
    if (h < 7) return "asia";
    if (h < 9) return "asia+london";
    if (h < 12) return "london";
    if (h < 16) return "london+newyork";
    if (h < 21) return "newyork";
    return "late";
  }
  function sesiBadge(s) {
    s = s || {};
    var b = el("b", "ss ss-live", "sesi " + (SESI_NAMA[s.sesi] || "?") + " · "
      + (s.label || "tak terbaca"));
    b.title = "Zona sesi trading dari jam UTC. Asia 00-07 · London 07-16 · "
      + "New York 12-21 · tumpang tindih London+NY 12-16 UTC.";
    b.style.marginLeft = "8px";
    return b;
  }

  /* 21 Nov — semua log memakai tanggal + jam WIB lengkap (bukan slice jam saja),
     supaya baris dari hari berbeda tidak terbaca sebagai satu siklus. */
  function jamAl(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso || "").replace("T", " ").slice(0, 16);
    var f = function (n) { return ("0" + n).slice(-2); };
    return f(d.getDate()) + "/" + f(d.getMonth() + 1) + " " + f(d.getHours()) + ":" + f(d.getMinutes());
  }

  /* ── watchlist accuracy: skor mekanis 1R:1R atas SEMUA reclaim terdeteksi ── */
  function akurasi() {
    var host = $("#ak-grid"); if (!host) return;
    host.innerHTML = "";
    ord().forEach(function (tf) {
      var L = DATA.live[tf], P = L.pantau_akurasi;
      var c = el("div", "ch");
      var h = el("div", "ch-h");
      h.appendChild(el("span", "ch-n", L.nama));
      h.appendChild(el("span", "ch-tf", tf.toUpperCase()));
      c.appendChild(h);
      var w = el("div", "ch-sep");
      w.appendChild(el("div", "ch-sep-l", "every reclaim · 1R:1R"));
      var r = el("div", "rows");
      function row(l, v, cls) {
        var x = el("div", "row");
        x.appendChild(el("span", "l", l));
        x.appendChild(el("span", "d"));
        x.appendChild(el("span", "v " + (cls || ""), v));
        r.appendChild(x);
      }
      if (P && P.n) {
        row("scored", String(P.n));
        row("win rate", P.wr === null ? "—" : P.wr.toFixed(1) + "%",
            P.wr === null ? "mut" : (P.wr >= 50 ? "pos" : "neg"));
        row("EV / entry", sgn(P.evR, 3) + "R", P.evR > 0 ? "pos" : "neg");
        row("net R", sgn(P.totR, 1), P.totR > 0 ? "pos" : "neg");
        row("W · L · timeout", (P.menang || 0) + " · " + (P.kalah || 0) + " · " + (P.sisa || 0), "mut");
      } else {
        row("scored", "0", "mut"); row("win rate", "—", "mut");
        row("EV / entry", "—", "mut"); row("net R", "—", "mut");
        row("W · L · timeout", "— · — · —", "mut");
      }
      w.appendChild(r); c.appendChild(w);
      host.appendChild(c);
    });
  }

  /* ── pilihan user (18 Sep): hasil centang kolom `picked` di CSV engine ──
     Bukan backtest: WR dari resolver 1R:1R (watchlist) / pnl_r resolved
     (sinyal). Populasi kecil — itu justru intinya, ini SARINGANMU.
     v2: streak & max drawdown = ukuran risiko; flip = arah yang kamu ambil
     berbeda dari engine (R dihitung dari arahmu); catatan = alasannya. */
  function kamu() {
    var host = $("#kamu-grid"); if (!host) return;
    host.innerHTML = "";
    ord().forEach(function (tf) {
      var L = DATA.live[tf], P = L.pilih;
      var c = el("div", "ch");
      var h = el("div", "ch-h");
      h.appendChild(el("span", "ch-n", L.nama));
      h.appendChild(el("span", "ch-tf", tf.toUpperCase()));
      c.appendChild(h);
      var rows = el("div", "rows");
      function row(l, v, cls) {
        var x = el("div", "row");
        x.appendChild(el("span", "l", l));
        x.appendChild(el("span", "d"));
        x.appendChild(el("span", "v " + (cls || ""), v));
        rows.appendChild(x);
      }
      if (P && (P.sig.n || P.pt.n)) {
        ["sig", "pt"].forEach(function (jenis) {
          var S = P[jenis];
          var flip = P[jenis + "_flip"] || 0;
          var lab = jenis === "sig" ? "picked sinyal" : "picked watchlist";
          if (!S.n) { row(lab, "belum ada", "mut"); return; }
          row(lab, String(S.n) + (S.tutup ? " · " + S.tutup + " closed" : " · pending")
            + (flip ? " · ⇄ " + flip + " flip" : ""), "");
          row(lab + " WR (live)", S.wr === null ? "belum ada yang tutup"
            : S.wr.toFixed(1) + "%", S.wr === null ? "mut" : (S.wr >= 50 ? "pos" : "neg"));
          row(lab + " net R", S.totR === null ? "—" : sgn(S.totR, 2),
            S.totR === null ? "mut" : (S.totR > 0 ? "pos" : S.totR < 0 ? "neg" : "mut"));
          if (S.maxdd != null) row(lab + " max drawdown", sgn(S.maxdd, 2) + "R",
            S.maxdd < 0 ? "neg" : "mut");
          if (S.streak) row(lab + " streak",
            Math.abs(S.streak) + "x " + (S.streak > 0 ? "win" : "loss"),
            S.streak > 0 ? "pos" : "neg");
          if (S.pf != null) row(lab + " profit factor", String(S.pf), "mut");
        });
      } else {
        row("picked sinyal", "belum ada centang", "mut");
        row("picked watchlist", "belum ada centang", "mut");
        row("cara menceklis", "lihat catatan di bawah", "mut");
      }
      c.appendChild(rows);
      host.appendChild(c);
    });
    /* daftar catatan: ALASAN di balik tiap pilihan — dari kolom note CSV.
       Lama-lama ini jadi data: alasan mana yang winrate-nya paling tinggi. */
    var cat = [];
    ord().forEach(function (tf) {
      /* ⚠️ jalan pintas `(x || []).forEach` SALAH: || mengikat lebih longgar
         dari akses-anggota, jadi yang di-forEach array kosong literal —
         catatan tidak pernah tampil. Ambil referensinya dulu. */
      var cc = (DATA.live[tf].pilih || {}).catatan;
      if (cc) cat = cat.concat(cc);
    });
    if (cat.length) {
      var w = el("div", "pick-notes");
      w.appendChild(el("div", "pn-h", "catatan pilihan"));
      cat.sort(function (a, b) { return (b.ts || "").localeCompare(a.ts || ""); });
      cat.slice(0, 12).forEach(function (x) {
        var r = el("div", "pn-r");
        r.appendChild(el("span", "pn-tf", x.tf.toUpperCase()));
        r.appendChild(el("b", null, x.sym.replace(/USDT$/, "")));
        if (x.side) r.appendChild(el("span", "pn-side " + x.side,
          "⇄ " + x.side.toUpperCase()));
        var n2 = el("span", "pn-note", x.note);
        r.appendChild(n2);
        w.appendChild(r);
      });
      host.appendChild(w);
    }
  }

  /* ── charts ── */
  var NS = "http://www.w3.org/2000/svg";
  function mk(t, a) { var n = document.createElementNS(NS, t); for (var k in a) n.setAttribute(k, a[k]); return n; }
  function path(p) {
    if (p.length < 2) return p.length ? "M" + p[0][0] + "," + p[0][1] : "";
    var n = p.length, d = [], m = [], i;
    for (i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / ((p[i + 1][0] - p[i][0]) || 1));
    m.push(d[0]);
    for (i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2);
    m.push(d[n - 2]);
    var s = "M" + p[0][0] + "," + p[0][1];
    for (i = 0; i < n - 1; i++) {
      var dx = (p[i + 1][0] - p[i][0]) / 3;
      s += "C" + (p[i][0] + dx) + "," + (p[i][1] + m[i] * dx) + " "
         + (p[i + 1][0] - dx) + "," + (p[i + 1][1] - m[i + 1] * dx) + " "
         + p[i + 1][0] + "," + p[i + 1][1];
    }
    return s;
  }
  function draw(svg, ser, o) {
    svg.innerHTML = "";
    var W = 620, H = 190, P = { t: 12, r: 34, b: 22, l: 40 };
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.setAttribute("preserveAspectRatio", "none");
    var all = []; ser.forEach(function (s) { s.pts.forEach(function (q) { all.push(q[1]); }); });
    if (!all.length) return;
    var lo = Math.min.apply(null, all), hi = Math.max.apply(null, all);
    var pd = (hi - lo) * .12 || 1; lo -= pd; hi += pd;
    var rg = (hi - lo) || 1, xr = (o.xhi - o.xlo) || 1;
    var X = function (x) { return P.l + (x - o.xlo) / xr * (W - P.l - P.r); };
    var Y = function (y) { return P.t + (1 - (y - lo) / rg) * (H - P.t - P.b); };
    var defs = mk("defs"); svg.appendChild(defs);
    for (var g = 0; g <= 3; g++) {
      var yy = P.t + g / 3 * (H - P.t - P.b);
      svg.appendChild(mk("line", { x1: P.l, x2: W - P.r, y1: yy, y2: yy, "class": "g" }));
      var lb = mk("text", { x: P.l - 6, y: yy + 3, "text-anchor": "end" });
      lb.textContent = o.fy(hi - g / 3 * rg); svg.appendChild(lb);
    }
    if (lo < 0 && hi > 0) svg.appendChild(mk("line", { x1: P.l, x2: W - P.r, y1: Y(0), y2: Y(0), "class": "z" }));
    (o.xt || []).forEach(function (t) {
      var tx = mk("text", { x: X(t.x), y: H - 7, "text-anchor": "middle" });
      tx.textContent = t.label; svg.appendChild(tx);
    });
    ser.forEach(function (s, si) {
      if (s.pts.length < 2) return;
      var lp = s.pts.map(function (q) { return [X(q[0]), Y(q[1])]; });
      var dLine = path(lp);
      var dArea = dLine + "L" + lp[lp.length - 1][0] + "," + Y(Math.max(lo, 0)) + "L" + lp[0][0] + "," + Y(Math.max(lo, 0)) + "Z";
      /* area gradien lembut di bawah kurva — penguat arah, bukan hiasan */
      var gid = "eqg" + si;
      var g = mk("linearGradient", { id: gid, x1: 0, y1: 0, x2: 0, y2: 1 });
      g.appendChild(mk("stop", { offset: "0%", "stop-color": s.color, "stop-opacity": .16 }));
      g.appendChild(mk("stop", { offset: "100%", "stop-color": s.color, "stop-opacity": 0 }));
      defs.appendChild(g);
      svg.appendChild(mk("path", { d: dArea, fill: "url(#" + gid + ")", stroke: "none" }));
      svg.appendChild(mk("path", { d: dLine, fill: "none", stroke: s.color, "stroke-width": 5,
        "stroke-opacity": .14, "stroke-linecap": "round", "stroke-linejoin": "round" }));
      svg.appendChild(mk("path", { d: dLine, fill: "none", stroke: s.color, "stroke-width": 1.8,
        "stroke-linecap": "round", "stroke-linejoin": "round" }));
      /* marker ujung: nilai terakhir dgn glow — posisi akhir tiap kanal */
      var last = lp[lp.length - 1];
      var lv = s.pts[s.pts.length - 1][1];
      svg.appendChild(mk("circle", { cx: last[0], cy: last[1], r: 3.2, fill: s.color }));
      svg.appendChild(mk("circle", { cx: last[0], cy: last[1], r: 6.5, fill: s.color,
        "fill-opacity": .22 }));
      var lb2 = mk("text", { x: last[0] + 8, y: last[1] + 3, "class": "eq-end",
        "fill": s.color });
      lb2.textContent = (lv > 0 ? "+" : "") + Math.round(lv) + "%";
      svg.appendChild(lb2);
    });
  }
  function legend(host, ser) {
    host.innerHTML = "";
    ser.forEach(function (s) {
      var d = el("span"); var i = el("i"); i.style.background = s.color;
      d.appendChild(i); d.appendChild(document.createTextNode(s.name)); host.appendChild(d);
    });
  }
  /* ── charts (23 Sep: SEMUA LIVE dari resolve admin, bukan backtest) ──
     ① eq : kurva kumulatif hasil live (%) per kanal, urut waktu sinyal
     ② hr : winrate per jam WIB — lollipop per jam (bukan garis: user
            makin bingung dgn 3 garis bersilangan)
     Sumber sama dengan heat table & kartu live resolve: picks admin. */
  /* 20 Okt — BASTION 4H = order block 4h tier premium. */
  var HR_NAME = { "recovery": "Long Recovery", "csrs": "Macro CS-RS", "rcl4h": "Reclaim 4h", "apex4h": "Apex 4h", "ob": "Engine OB", "30m": "Reversal 30m", "2h": "Harvest 2h", "4h": "Swing 4h", "ob4h": "Bastion 4h", "ob1d": "OB 1 hari", "ob2h": "Scalp 2h", "tile": "Tile 30m", "wlign": "Watcher Ign", "smc4h": "SMC 4h", "combo": "Kombo Shadow", "amd": "Engine AMD", "oiflush": "OI Flush 1h", "pump_a1": "Jalur 2 Pump", "smc_sweep": "SMC Sweep+OB", "wyckoff_reclaim": "Wyckoff+Reclaim 4h" };
  /* 25 Sep — tinggi ter-akhir tiap batang histogram (urut h×kanal), buat
     tween antar segaran: batang MELUNCUR dari tinggi lama ke baru, persis
     histogram divergen di tab Whale. Bentuk array mengikuti urutan render. */
  var HR_RAW = null;
  /* 6 Okt — kanal chart by-hour/kurva live = ord() (kanal aktif di
     DATA.live), bukan ["1h","30m"] hardcoded: sejak swap DART→shadow &
     HARVEST naik, key DATA.live hanya 2h/4h/ob/ob4h, jadi chart lama
     selalu kosong. Init per[h] dinamis ikut daftar kanal itu. */
  function liveHourAgg() {
    var tfs = ord(), per = {}, h;
    for (h = 0; h < 24; h++) { per[h] = {}; tfs.forEach(function (t) { per[h][t] = [0, 0, 0]; }); }
    tfs.forEach(function (tf) {
      ["pantau", "sinyal"].forEach(function (jenis) {
        liveRows(tf, jenis).forEach(function (r) {
          var p = r.apick; if (!p) return;
          if (p.win !== 0 && p.win !== 1) return;   // terbuka: tidak dinilai
          var m = /(\d{2}):(\d{2})\s*$/.exec(String(r.ts || ""));
          if (!m) return;
          var hh = parseInt(m[1], 10); if (!(hh >= 0 && hh < 24)) return;
          var pct = hasPct(p.pct) ? p.pct      /* 13 Okt: untung/rugi nett — tanpa balik tanda short */
                    : (p.win === 1 ? 1 : -1);        // fallback 1R (juga saat pct null)
          var c = per[hh][tf]; c[0]++; c[1] += p.win; c[2] += pct;
        });
      });
    });
    return per;
  }
  function eqLiveSeries() {
    return ord().map(function (tf) {
      var rows = [];
      Object.keys(PICKS).forEach(function (k) {
        var kp = kpOf(k); if (kp.tf !== tf) return;   // 16 Okt: kunci 5-bagian juga
        var p = PICKS[k]; if (!p) return;
        if (p.win !== 0 && p.win !== 1) return;
        if (!eqPickFilter(p)) return;       // 11 Okt — filter admin/periode
        var pct = hasPct(p.pct) ? p.pct   /* 13 Okt: untung/rugi nett — tanpa balik tanda short */
                  : (p.win === 1 ? 1 : -1);
        rows.push({ ts: kp.ts || "", pct: pct });
      });
      rows.sort(function (a, b) { return a.ts < b.ts ? -1 : a.ts > b.ts ? 1 : 0; });
      var pts = [], cum = 0;
      rows.forEach(function (r, i) {
        cum += r.pct;
        pts.push([rows.length > 1 ? i / (rows.length - 1) : 0, cum, r.ts]);
      });
      return { name: HR_NAME[tf], color: COLOR[tf], pts: pts };
    });
  }
  function svgEmpty(svg, msg) {
    svg.innerHTML = "";
    svg.setAttribute("viewBox", "0 0 620 190");
    var t = mk("text", { x: 310, y: 95, "text-anchor": "middle", "class": "hr-none-t" });
    t.textContent = msg; svg.appendChild(t);
  }
  /* 11 Okt — filter admin & periode untuk kurva live (#eq) — permintaan
     user: "winrate berdasarkan admin agar kita tahu performa setiap orang,
     ada filter mingguan atau bulanan". Pilihan disimpan di localStorage.
     "all" = gabungan dua admin (perilaku lama). Jam-harian/heatmap TIDAK
     kena filter ini — koin menang dari admin siapa pun tetap masuk jam
     yang sama (syarat eksplisit user). */
  var EQ_FILTER = { who: "all", per: "all" };        // who: all|Qkuk|Gerry · per: all|week|month
  try {
    var _eqf = JSON.parse(localStorage.getItem("qkuk_eq_filter") || "null");
    if (_eqf && typeof _eqf === "object") {
      if (["all", "Qkuk", "Gerry"].indexOf(_eqf.who) >= 0) EQ_FILTER.who = _eqf.who;
      if (["all", "week", "month"].indexOf(_eqf.per) >= 0) EQ_FILTER.per = _eqf.per;
    }
  } catch (e) {}
  function eqPickFilter(p) {
    if (EQ_FILTER.who !== "all" && p.by !== EQ_FILTER.who) return false;
    if (EQ_FILTER.per === "all") return true;
    var d = dowParseTs(p.ts || "");
    if (!d) return false;
    if (EQ_FILTER.per === "week") return weekIndex(d) === weekIndex(new Date());
    return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) === wibDate(new Date().toISOString()).slice(0, 7);
  }
  /* tombol filter admin/periode di header kartu #eq — 11 Okt */
  function eqFilterBar() {
    var lg = document.getElementById("eq-lg"); if (!lg) return;
    lg.innerHTML = "";
    function btn(def, lab) {
      var b = el("button", "hh-tg" + (EQ_FILTER.who === def[0] || EQ_FILTER.per === def[0] ? " on" : ""), lab);
      b.type = "button";
      b.addEventListener("click", function () {
        EQ_FILTER[def[2]] = def[0];
        try { localStorage.setItem("qkuk_eq_filter", JSON.stringify(EQ_FILTER)); } catch (e) {}
        charts();
      });
      return b;
    }
    var wrap = el("span", "eq-filt");
    [["all|semua admin|who"], ["Qkuk|Qkuk|who"], ["Gerry|Gerry|who"],
     ["all|semua waktu|per"], ["week|minggu ini|per"], ["month|bulan ini|per"]]
      .forEach(function (s) {
        var pp = s[0].split("|");
        wrap.appendChild(btn([pp[0], pp[1], pp[2]], pp[1]));
      });
    lg.appendChild(wrap);
  }
  function charts() {
    eqFilterBar();
    var eq = eqLiveSeries().filter(function (s) { return s.pts.length; });
    if (eq.some(function (s) { return s.pts.length >= 2; })) {
      var base = eq.reduce(function (a, b) { return b.pts.length > a.pts.length ? b : a; });
      var xt = [0, .5, 1].map(function (f) {
        var q = base.pts[Math.round(f * (base.pts.length - 1))];
        return { x: f, label: (q && q[2] ? q[2].slice(5, 10) : "") };
      });
      draw($("#eq"), eq, { xlo: 0, xhi: 1, xt: xt, fy: function (y) { return (y > 0 ? "+" : "") + Math.round(y) + "%"; } });
      legend($("#eq-lg"), eq);
    } else svgEmpty($("#eq"), "belum ada resolve live — tandai win/loss lewat tombol ambil, kurva terisi otomatis");
    hrChart();
  }
  /* ② Win rate by WIB hour — LOLLIPOP per jam (ganti garis, permintaan
     user 23 Sep: garis 3 kanal justru membingungkan). Satu kolom per jam,
     tiga batang kanal berdampingan dari garis 50%: naik = menang,
     turun = kalah, tinggi = winrate. Sumbu jujur 0–100%. */
  function hrChart() {
    var svg = $("#hr"); if (!svg) return;
    var per = liveHourAgg();
    var ser = ord().map(function (tf) {
      var pts = [];
      for (var h = 0; h < 24; h++) {
        var c = per[h][tf];
        if (c[0] > 0) pts.push([h, c[1] / c[0] * 100, c]);
      }
      return { name: HR_NAME[tf], color: COLOR[tf], pts: pts, tf: tf };
    });
    legend($("#hr-lg"), ser);
    if (!ser.some(function (s) { return s.pts.length; })) {
      svgEmpty(svg, "belum ada resolve live — grafik & heat table terisi otomatis setelah win/loss diisi");
      return;
    }
    drawLiveHr(svg, ser, per);
  }
  function tipRow(color, name, wr, w, n) {
    var row = el("div", "hr-tr");
    var dot = el("i", "lg-dot");
    /* CSP: properti individual, bukan cssText */
    dot.style.background = color; dot.style.width = "8px"; dot.style.height = "8px";
    dot.style.borderRadius = "2px"; dot.style.display = "inline-block";
    row.appendChild(dot);
    row.appendChild(el("span", "hr-tn", name));
    row.appendChild(el("span", "hr-tv " + (wr >= 50 ? "pos" : "neg"), wr.toFixed(0) + "%"));
    row.appendChild(el("span", "hr-tm", w + "W/" + (n - w) + "L"));
    return row;
  }
  function drawLiveHr(svg, ser, per) {
    svg.innerHTML = "";
    /* 25 Sep v2 — SKALA PER SISI (permintaan user: winrate kalah dulu selalu
       pendek karena mayoritas resolve menang, sehingga histogram tak terlihat
       divergen). Kini tiap sisi diskalakan SENDIRI: batang kalah terparah
       setinggi batang menang terbaik — bentuk divergennya jelas. Konsekuensi:
       sumbu % 0–100 ditarik (tidak lagi sesuai geometri); diganti label
       MENANG / KALAH + garis putus 50%, angka eksak tetap di hover. */
    var W = 620, H = 190, P = { t: 14, r: 14, b: 26, l: 14 };
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.setAttribute("preserveAspectRatio", "none");
    var iw = (W - P.l - P.r) / 24;
    var X = function (h) { return P.l + h * iw; };
    var Y = function (v) { return P.t + (1 - v / 100) * (H - P.t - P.b); };
    var defs = mk("defs");
    ser.forEach(function (s, i) {
      var g = mk("linearGradient", { id: "hrg" + i, x1: 0, y1: 0, x2: 0, y2: 1 });
      g.appendChild(mk("stop", { offset: "0%", "stop-color": s.color, "stop-opacity": .95 }));
      g.appendChild(mk("stop", { offset: "100%", "stop-color": s.color, "stop-opacity": .55 }));
      defs.appendChild(g);
    });
    svg.appendChild(defs);
    /* garis nol (50%) — pengganti sumbu % (skala per sisi); label MENANG/KALAH
       menyusul di lapisan teratas (setelah batang) supaya tak tertutup */
    var y50 = Y(50);
    svg.appendChild(mk("line", { x1: P.l, x2: W - P.r, y1: y50, y2: y50, "class": "z" }));
    for (var h2 = 0; h2 < 24; h2 += 3) {
      var tx = mk("text", { x: X(h2) + iw / 2, y: H - 8, "text-anchor": "middle" });
      tx.textContent = (h2 < 10 ? "0" : "") + h2; svg.appendChild(tx);
    }
    var ax = mk("text", { x: W - P.r, y: H - 8, "text-anchor": "end", "class": "hr-wib" });
    ax.textContent = "WIB"; svg.appendChild(ax);
    /* HISTOGRAM DIVERGEN (25 Sep, gaya tab Whale v3): batang tumbuh dari
       garis 50% — naik = menang (gradient kanal), turun = kalah (merah);
       tinggi = jarak winrate dari 50% (floor 6px biar 50% eksak tetap
       terlihat). Antar redraw batang MELUNCUR halus dgn stagger kiri→kanan
       (luncur 650ms + delay 18ms per kolom jam, dua rAF utk posisi awal,
       tween dari tinggi lama via HR_RAW). Batang ekstrem — dominasi jauh
       dari 50% DAN sampel cukup (≥3) — berdenyut oranye (class hot).
       Hormati prefers-reduced-motion (CSS mematikan transisi/animasi). */
    var bw = iw / 3.4, gap = 1.5;
    var RM = false;
    try { RM = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
    var lama = HR_RAW, tinggiBaru = [];
    /* SKALA PER SISI: setengah plot utk menang, setengah utk kalah.
       Terparah tiap sisi = penuh setengah plot; sisanya proporsional —
       jam kalah 33% kini tampak setinggi jam menang 67%. */
    var upMax = 1, dnMax = 1;
    ser.forEach(function (s) {
      s.pts.forEach(function (p) {
        var d = Math.abs(p[1] - 50);
        if (p[1] >= 50) { if (d > upMax) upMax = d; }
        else if (d > dnMax) dnMax = d;
      });
    });
    var plotHalf = (H - P.t - P.b) / 2;               // px per sisi penuh
    for (var h3 = 0; h3 < 24; h3++) {
      var x0 = X(h3) + (iw - bw * 3 - gap * 2) / 2;
      ser.forEach(function (s, i) {
        for (var q = 0; q < s.pts.length; q++) {
          if (s.pts[q][0] !== h3) continue;
          var c = s.pts[q][2], wr = s.pts[q][1];
          var up = wr >= 50;
          var bh = Math.max(6, Math.abs(wr - 50) / (up ? upMax : dnMax) * plotHalf);
          var by = up ? y50 - bh : y50;
          var bx = x0 + i * (bw + gap);
          var grp = mk("g", { "class": "hr-bar" + (Math.abs(wr - 50) >= 20 && c[0] >= 3 ? " hot" : "")
            + (up ? " w" : " l") });
          var tv = mk("title");
          tv.textContent = s.name + " @ " + ("0" + h3).slice(-2) + ".00 — WR "
            + wr.toFixed(0) + "% (" + c[1] + "W/" + (c[0] - c[1]) + "L)";
          grp.appendChild(tv);
          var rc = mk("rect", { x: bx.toFixed(1), y: by.toFixed(1),
            width: bw.toFixed(1), height: bh.toFixed(1), rx: 1.5,
            fill: "url(#hrg" + i + ")",
            stroke: up ? s.color : "rgba(232,135,124,.9)",
            "stroke-opacity": up ? .55 : .9, "stroke-width": .8 });
          tinggiBaru.push({ k: h3 + "|" + s.tf, bh: bh, by: by });
          var awal = null;
          if (!RM && lama && lama.length) {
            for (var z = 0; z < lama.length; z++) {
              if (lama[z] && lama[z].k === h3 + "|" + s.tf) { awal = lama[z]; break; }
            }
          }
          /* catatan: walau data sama, mulai dari tinggi lama — transisi ke
             nilai sama tak terlihat, JANGAN di-nol-kan lagi supaya batang
             tidak tumbuh ulang tiap poll 60 dtk. */
          if (!RM) {
            if (awal) {                                        // mulai dr tinggi lama
              rc.setAttribute("y", awal.by.toFixed(1));
              rc.setAttribute("height", awal.bh.toFixed(1));
            } else {                                           // tumbuh dr garis 50%
              rc.setAttribute("y", y50.toFixed(1));
              rc.setAttribute("height", "0");
            }
            rc.style.transitionDelay = (h3 * 18) + "ms";       // stagger per JAM
          }
          grp.appendChild(rc);
          svg.appendChild(grp);
          if (!RM) {
            (function (r, ty, th) {                            // dua rAF: pastikan posisi awal ter-render
              requestAnimationFrame(function () {
                requestAnimationFrame(function () {
                  r.setAttribute("y", ty.toFixed(1));
                  r.setAttribute("height", th.toFixed(1));
                });
              });
            })(rc, by, bh);
          }
          break;
        }
      });
    }
    HR_RAW = tinggiBaru;
    /* label MENANG/KALAH paling atas (di atas batang) — halo gelap via CSS paint-order */
    var lbU = mk("text", { x: P.l + 4, y: P.t + 9, "class": "hr-lab up" });
    lbU.textContent = "MENANG"; svg.appendChild(lbU);
    var lbD = mk("text", { x: P.l + 4, y: H - P.b - 5, "class": "hr-lab dn" });
    lbD.textContent = "KALAH"; svg.appendChild(lbD);
    /* crosshair + tooltip per jam — hover di mana pun menampilkan semua kanal */
    var card = svg.parentNode;
    /* redraw (picks berubah): buang tooltip & crosshair lama supaya tak menumpuk */
    Array.prototype.forEach.call(card.querySelectorAll(":scope > .hr-tip"), function (n) { n.remove(); });
    var xh = mk("line", { x1: 0, x2: 0, y1: P.t, y2: H - P.b, "class": "hr-x" });
    xh.style.display = "none"; svg.appendChild(xh);
    var tip = el("div", "hr-tip"); tip.style.display = "none"; card.appendChild(tip);
    var ov = mk("rect", { x: P.l, y: P.t, width: W - P.l - P.r, height: H - P.t - P.b, fill: "transparent" });
    ov.addEventListener("mousemove", function (ev) {
      /* jam dari rect overlay sendiri — svg.ch berpadding 16px, jadi rect svg
         mencakup padding; rect overlay persis area plot (viewBox x=P.l..W-P.r). */
      var ob = ov.getBoundingClientRect();
      var hq = Math.round((ev.clientX - ob.left) / (ob.width || 1) * 23);
      hq = Math.max(0, Math.min(23, hq));
      xh.setAttribute("x1", X(hq)); xh.setAttribute("x2", X(hq));
      xh.style.display = "";
      tip.innerHTML = "";
      var jt = el("b"); jt.textContent = ("0" + hq).slice(-2) + ".00 WIB"; tip.appendChild(jt);
      var totN = 0, totW = 0;
      ser.forEach(function (s) { totN += per[hq][s.tf][0]; totW += per[hq][s.tf][1]; });
      ser.forEach(function (s) {
        for (var q = 0; q < s.pts.length; q++) {
          if (s.pts[q][0] !== hq) continue;
          var c = s.pts[q][2];
          tip.appendChild(tipRow(s.color, s.name, c[1] / c[0] * 100, c[1], c[0]));
          break;
        }
      });
      if (totN) tip.appendChild(tipRow("transparent", "Total", totW / totN * 100, totW, totN));
      tip.style.display = "block";
      var cr = card.getBoundingClientRect();
      var lx = ev.clientX - cr.left + 14;
      if (lx > cr.width * .55) lx = ev.clientX - cr.left - tip.offsetWidth - 14;
      tip.style.left = Math.max(4, lx) + "px";
      var ty = ev.clientY - cr.top - 10;
      if (ty < 4) ty = 4;
      tip.style.top = ty + "px";
    });
    ov.addEventListener("mouseleave", function () {
      xh.style.display = "none"; tip.style.display = "none";
    });
    svg.appendChild(ov);
  }

  /* ekspos state untuk konsol (debug & verifikasi; tidak dipakai logika internal) */
  window.DBG = { get DATA() { return DATA; }, get PICKS() { return PICKS; }, get PLOG() { return PLOG; },
    get gaugeStatus() { return hitungStatus; } };   // v33: uji klasifikasi 6 status dr konsol
  /* ── bubbles: gelembung FISIK koin hasil deteksi engine ──
     BUKAN pasar crypto seluruhnya — hanya koin yang tercatat di engine.
     Fisika ala bubblescrypto: tiap gelembung melayang (gaya acak lembut),
     bertumbukan elastis dgn sesamanya, memantul di dinding kanvas, dan
     BISA DIGESER dgn tekan-tahan (mouse & sentuh). Isi gelembung =
     perubahan harga 24 jam LIVE dari Binance fapi (CORS terbuka), bukan
     angka R. Warna: hijau naik, merah turun, kuning = tak ada data 24 jam.
     Aura api: koin yang memang ada di catatan engine hari ini. */
  /* 8 Okt (permintaan user): bubbles kembali — isi = daftar sinyal.
     Watchlist juga masuk daftar signal, jadi bubbles wajib mengikutinya.
     Tab mode dihapus; bMode "semua" = sinyal + watchlist. */
  var bMode = "semua", bTf = null;
  var BB = {
    up: { glow: "rgba(45,212,167,.34)", edge: "rgba(110,231,183,.82)",
          fill: "rgba(16,84,62,.62)", core: "rgba(7,22,17,.88)",
          line: "110,231,183", txt: "#B8F8DF" },
    dn: { glow: "rgba(232,135,124,.32)", edge: "rgba(232,135,124,.82)",
          fill: "rgba(96,34,30,.62)", core: "rgba(24,10,10,.88)",
          line: "232,135,124", txt: "#FAD0C9" },
    id: { glow: "rgba(216,200,154,.28)", edge: "rgba(216,200,154,.76)",
          fill: "rgba(74,64,40,.56)", core: "rgba(18,16,11,.88)",
          line: "216,200,154", txt: "#EDE2C2" }
  };
  var bbBodies = [];          // badan fisik: {el, inner, x, y, vx, vy, r, drag, sym, res, f1, f2, p1, p2, top}
  var bbRipples = [];         // gelombang tumbukan/interaksi pada canvas #bb-bg
  var bbStars = [];           // partikel halus latar panggung
  var bbPtr = { x: -9999, y: -9999, on: false };
  var bbReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function bbSpawnRipple(x, y, rgb, maxR) {
    if (bbReduced || bbRipples.length > 26) return;
    bbRipples.push({ x: x, y: y, r: 8, maxR: maxR || 72, rgb: rgb || "110,231,183", a: 0.48 });
  }
  function bbPaintOrb(body, C, dia, topOrb) {
    var box = body.inner || body.el;
    box.style.background = "radial-gradient(circle at 30% 26%, rgba(255,255,255,.18) 0%, "
      + C.fill + " 44%, " + C.core + " 100%)";
    box.style.border = "1.5px solid " + C.edge;
    box.style.boxShadow = "0 6px " + Math.round(dia * .34) + "px rgba(0,0,0,.45)"
      + ", 0 0 " + Math.round(dia * .28) + "px " + C.glow
      + ", inset 0 0 " + Math.round(dia * .22) + "px rgba(255,255,255,.07)";
    box.style.color = C.txt;
    body.el.style.setProperty("--bb-rim", C.edge);
    var orb = body.el.querySelector(".bb-orbit");
    if (topOrb && !orb) {
      orb = el("span", "bb-orbit");
      orb.style.animationDuration = (11 + (Math.abs(body.p1 || 0) * 6 % 8)).toFixed(1) + "s";
      body.el.appendChild(orb);
    } else if (!topOrb && orb && orb.parentNode) {
      orb.parentNode.removeChild(orb);
    }
  }
  /* ── koin yang diambil admin (live picks): bintang + garis emas di bubble ── */
  var bbPicked = {};
  function bbPickedSync() {
    /* tanda bubble hanya untuk pick HARI INI (WIB) — pick hari-hari
       sebelumnya tidak lagi ditandai di kanvas. Nilai = arah pilihan admin
       (p.side) supaya bubble menampilkan label koreksi long/short. */
    bbPicked = {};
    /* 11 Okt — reset MINGGUAN (permintaan user): tanda bubble hidup satu
       minggu, bukan hari ini saja — ada sinyal yang betul-betul perlu
       ditunggu sampai minggu berikutnya. Minggu pakai konvensi Senin-awal
       (fungsinya sudah ada). */
    var wk = weekIndex(new Date());
    Object.keys(PICKS).forEach(function (k) {
      var p = PICKS[k];
      if (!p || !p.taken) return;
      var tglSig = (k.split("|")[2] || "").slice(0, 10);
      if (!tglSig) return;
      var d = new Date(tglSig + "T00:00:00");
      if (isNaN(d.getTime()) || weekIndex(d) !== wk) return;   // minggu lain → tak ditandai
      var sym = (k.split("|")[3] || "").toUpperCase();
      if (!sym) return;
      /* nilai = {side, by, status} — label koreksi + nama admin yang
         mengambil + status (Menunggu / Ambil Posisi / Take Profit). */
      var side = (p.side === "long" || p.side === "short") ? p.side : false;
      var val = { side: side, by: (p.by === "Gerry" ? "Gerry" : "Qkuk"),
                  status: p.status || "menunggu" };
      /* 12 Okt — prioritas-6: dua admin bisa memilih SIMBOL YANG SAMA.
         Masih ditandai — tapi konflik disimpan juga, bubble menampilkan
         KEDUANYA dgn badge ⚔ (bukan diam-diam menimpa). */
      var lama = bbPicked[sym];
      if (!lama) { bbPicked[sym] = val; bbPicked[sym].satu = [val]; }
      else {
        var dup = (lama.satu || []).some(function (x) { return x.by === val.by && x.side === val.side; });
        if (!dup) {
          (lama.satu = lama.satu || []).push(val);
          lama.konflik = lama.satu.some(function (x) { return x.side !== lama.satu[0].side; });
          if (!lama.side && val.side) lama.side = val.side;
          if (val.by === "Gerry") lama.by = "Gerry";
        }
      }
    });
  }
  function bbPickedMark() {
    var plot = $("#bb-plot"); if (!plot) return;
    Array.prototype.forEach.call(plot.children, function (b) {
      var sym = b.dataset && b.dataset.sym; if (!sym) return;
      var box = b.querySelector(".bb-in") || b;
      var pk = bbPicked[sym], on = !!pk;
      b.classList.toggle("gerry-side", on && pk.by === "Gerry");
      b.classList.toggle("picked", on);
      var st = box.querySelector(".bbstar");
      if (on && !st) box.appendChild(el("span", "bbstar", "\u2605"));
      else if (!on && st && st.parentNode) st.parentNode.removeChild(st);
      var side = on && pk && pk.side ? pk.side : null;
      var fx = box.querySelector(".bbfix");
      if (side) {
        if (!fx) { fx = el("u", "bbfix " + side, side); fx.dataset.side = side; box.appendChild(fx); }
        else if (fx.dataset.side !== side) {
          fx.className = "bbfix " + side; fx.textContent = side; fx.dataset.side = side;
        }
      } else if (fx && fx.parentNode) fx.parentNode.removeChild(fx);
      var adminEl = box.querySelector(".bbadmin");
      if (on && pk) {
        var STT = { menunggu: "Menunggu", entry: "Ambil Posisi", tp: "Take Profit" };
        var txt = (pk.by || "Qkuk") + (pk.side ? " · " + pk.side : "") + " · " + (STT[pk.status] || "Menunggu");
        if ((pk.satu || []).length > 1) {
          txt = "\u2694 " + (pk.satu || []).map(function (x) {
            return (x.by || "?") + (x.side ? " " + x.side : "");
          }).join(" \u2694 ") + " \u00b7 " + (STT[pk.status] || "Menunggu");
          b.classList.add("duel");
        } else b.classList.remove("duel");
        if (!adminEl) { adminEl = el("b", "bbadmin", txt); box.appendChild(adminEl); }
        else if (adminEl.textContent !== txt) adminEl.textContent = txt;
      } else if (adminEl && adminEl.parentNode) adminEl.parentNode.removeChild(adminEl);
      if (on) {
        if (!box.dataset.ob) { box.dataset.ob = box.style.border || ""; box.dataset.os = box.style.boxShadow || ""; }
        var dia = b.offsetWidth || 44;
        box.style.border = "2px solid #ffd54f";
        box.style.boxShadow = "0 0 " + Math.round(dia * .45) + "px rgba(255,213,84,.42)"
          + ", inset 0 0 " + Math.round(dia * .22) + "px rgba(255,255,255,.08)";
      } else if (box.dataset.ob) {
        box.style.border = box.dataset.ob; box.style.boxShadow = box.dataset.os;
      }
    });
  }
  var bbRaf = null, bb24 = null, bbPx = null, bb24Ts = 0, bb24Fail = false;
  var bb24Src = -1, bbSrcName = ["Binance futures", "Binance spot", "CoinGecko", "CoinPaprika"];
  /* 15 Okt (permintaan user) — bubbles = SINYAL SEMUA ENGINE, SEMINGGU
     TERAKHIR (bukan per-tab engine). Update langsung tiap render (sidik
     jari); sinyal baru dapat animasi ring "ping" saat muncul. */
  function bubbleSig() {
    var rows = bubbleData(bMode) || [];
    return rows.map(function (d) { return d.jenis + "|" + d.tf + "|" + d.sym + "@" + d.ts; }).sort().join(",");
  }
  var bbSig = null;
  function bubbleData(mode, tf) {
    /* batas = 7 hari lalu (tanggal WIB) */
    var n = new Date(Date.now() + (7 * 60 + new Date().getTimezoneOffset()) * 60000);
    n.setDate(n.getDate() - 7);
    var p = n.getFullYear() + "-" + ("0" + (n.getMonth() + 1)).slice(-2) + "-" + ("0" + n.getDate()).slice(-2);
    /* 23 Okt (permintaan user): tab "SEMUA" = SINYAL ENTRY HARI INI saja —
       persis set baris tab SEMUA di Signals, bukan gabungan seminggu.
       Tab per-engine tetap: sinyal + watchlist seminggu terakhir. */
    var hariIni = wibDate(new Date().toISOString());
    var out = [];
    ord().forEach(function (t) {
      /* 15 Okt v2 — filter per-tab: "all" = semua engine,
         tab lain = satu engine saja (permintaan user). */
      if (tf && tf !== "all" && t !== tf) return;
      var L = (DATA.live || {})[t];
      if (!L) return;
      var srcs = [];
      if (tf === "all") srcs.push(["sig", L.sinyal]);           // SEMUA = sinyal hari ini saja
      else {
        if (mode !== "watch" && mode !== "pantau") srcs.push(["sig", L.sinyal]);
        if (mode !== "sig" && mode !== "sinyal") srcs.push(["watch", L.pantau]);
      }
      srcs.forEach(function (pair) {
        var jenis = pair[0], src = pair[1];
        if (!src) return;
        src.forEach(function (r) {
          var ts = r.ts || "";
          if (tf === "all") { if (ts.slice(0, 10) !== hariIni) return; }   // hari ini saja
          else if (ts.slice(0, 10) < p) return;        // seminggu terakhir saja
          var watch = jenis === "watch";
          out.push({ sym: r.sym, dir: r.dir,
            e: watch ? r.lv : r.e, s: watch ? null : r.s, t: watch ? null : r.t,
            ts: ts, st: watch ? (r.h || "watch") : r.st,
            r: watch ? num(r.r) : r.pnl, slp: watch ? null : num(r.slp),
            tf: t, egn: (L.nama || t).replace(/^[^\w]+/, ""), jenis: jenis });
        });
      });
    });
    var seen = {};
    out.forEach(function (d) { seen[d.sym] = (seen[d.sym] || 0) + 1; });
    out.forEach(function (d) { d.n = seen[d.sym]; });
    out.sort(function (a, b) { return (b.ts || "").localeCompare(a.ts || ""); });
    return out;
  }
  /* 24 jam dari Binance fapi — sudah dicek CORS-nya terbuka (*). Cache
     60 detik: 455 ticker per request, jangan dipanggil tiap render. */
  function bbTicker(sym) {
    if (bb24 && bb24[sym] !== undefined) return bb24[sym];
    return null;
  }
  /* ── cache %24j di localStorage (permintaan 19 Sep): saat reload, chip &
     ukuran langsung tampil dari data terakhir sebelum fetch selesai. */
  var BB_CACHE_KEY = "qkuk_bb24_v1";
  function bbCacheSave() {
    try {
      var s = {};
      for (var k in bb24) if (Object.prototype.hasOwnProperty.call(bb24, k)) s[k] = bb24[k];
      localStorage.setItem(BB_CACHE_KEY, JSON.stringify({ t: Date.now(), src: bb24Src, m: s }));
    } catch (e) {}
  }
  function bbCacheLoad() {
    try {
      var j = JSON.parse(localStorage.getItem(BB_CACHE_KEY) || "null");
      if (!j || !j.m) return false;
      var age = Date.now() - (j.t || 0);
      if (age > 24 * 3600e3) return false;        // lebih dari sehari → buang
      bb24 = j.m; bb24Ts = 0;                     // t=0 → fetch segar tetap jalan
      bb24Src = (typeof j.src === "number" && j.src >= 0) ? j.src : -1;
      var h = $("#bubbles .hint");
      if (h && bb24Src >= 0) h.textContent = "coins from signal + watchlist — % change is live 24h via "
        + bbSrcName[bb24Src] + " (cache)";
      return true;
    } catch (e) { return false; }
  }
  /* ── fallback %24j (permintaan 19 Sep): kalau fapi.binance.com diblokir
     jaringan, coba Binance spot, lalu CoinGecko — persen tetap tampil.
     Semua gagal → bb24Fail, ukuran bubble fallback ke jumlah engine. */
  function bbFetch(url, ms) {                 // fetch dgn batas waktu 6 dtk —
    var ctl = new AbortController();          // host diblokir tidak boleh menggantung
    var t = setTimeout(function () { ctl.abort(); }, ms || 6000);
    return fetch(url, { signal: ctl.signal }).finally(function () { clearTimeout(t); });
  }
  function bbFromBinance(host, path) {
    return bbFetch("https://" + host + path)
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) {
        var m = {}, px = {};
        j.forEach(function (t) {
          m[t.symbol] = parseFloat(t.priceChangePercent);
          px[t.symbol] = parseFloat(t.lastPrice);
        });
        return { m: m, px: px };
      });
  }
  function bbFromPaprika() {                  // sumber ke-4: jarang diblokir ISP
    return bbFetch("https://api.coinpaprika.com/v1/tickers?limit=500")
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) {
        var m = {}, px = {};
        (j || []).forEach(function (c) {
          var u = c.quotes && c.quotes.USD;
          if (!u) return;
          var s = (c.symbol || "").toUpperCase() + "USDT";
          m[s] = parseFloat(u.percent_change_24h);
          px[s] = parseFloat(u.price);
        });
        return { m: m, px: px };
      });
  }
  function bbFromGecko() {                    // 2 halaman x 250 koin teratas
    var get = function (pg) {
      return bbFetch("https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd"
        + "&order=market_cap_desc&per_page=250&page=" + pg + "&price_change_percentage=24h")
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
    };
    return Promise.all([get(1), get(2)]).then(function (ps) {
      var m = {}, px = {};
      ps.forEach(function (arr) { (arr || []).forEach(function (c) {
        var s = (c.symbol || "").toUpperCase() + "USDT";
        m[s] = parseFloat(c.price_change_percentage_24h);
        px[s] = parseFloat(c.current_price);
      }); });
      return { m: m, px: px };
    });
  }
  function bbLoad24(cb) {
    if (_MODE_CUR === "creator") { cb(); return; }
    if (Date.now() - bb24Ts < 60000) { btcUpd(); cb(); return; }
    var chain = [
      function () { return bbFromBinance("fapi.binance.com", "/fapi/v1/ticker/24hr"); },
      function () { return bbFromBinance("api.binance.com", "/api/v3/ticker/24hr"); },
      bbFromGecko,
      bbFromPaprika
    ];
    var i = 0;
    (function next() {
      if (i >= chain.length) { bb24Fail = true; bb24Ts = Date.now(); btcUpd(); cb(); return; }
      var step = i++;
      chain[step]()
        .then(function (d) {
          if (!d || !Object.keys(d.m).length) throw new Error("kosong");
          bb24 = d.m; bbPx = d.px; bb24Ts = Date.now(); bb24Fail = false; bb24Src = step;
          bbCacheSave();
          var h = $("#bubbles .hint");                      // transparansi sumber
          if (h) h.textContent = "coins from signal + watchlist — % change is live 24h via "
            + bbSrcName[step];
          btcUpd(); bbChips(); cb();
        })
        .catch(next);
    })();
  }
  /* BTC live di top bar — satu request ticker yang sama dengan bubbles,
     jadi nol request tambahan. Gagal fetch → tampil "—". */
  function btcUpd() {
    var b = $("#btcpx"); if (!b) return;
    /* ⚠️ isFinite(null) = true — cek null dulu, bukan isFinite saja */
    var p = bbPx ? bbPx.BTCUSDT : null, c = bb24 ? bb24.BTCUSDT : null;
    if (p == null || !isFinite(p)) { b.textContent = "—"; b.style.color = ""; return; }
    var s = p >= 1000 ? Math.round(p).toLocaleString("en-US") : p.toFixed(2);
    b.textContent = "$" + s + (c != null && isFinite(c) ? " " + (c > 0 ? "+" : "") + c.toFixed(2) + "%" : "");
    b.style.color = c > 0 ? "var(--up)" : c < 0 ? "var(--dn)" : "";
  }
  function bubbleChg(d) {                     // %24j atau null kalau tak ada data
    var c = bbTicker(d.sym);
    return (c === null || !isFinite(c)) ? null : c;
  }
  function bubbleRes(d) {
    var c = bubbleChg(d);
    if (c === null) return bb24Fail ? "id" : "id";
    return c > 0 ? "up" : c < 0 ? "dn" : "id";
  }
  /* ── ukuran bubble dari %24j live (permintaan 19 Sep): naik/turun makin
     besar % makin besar bubble — avax +30% besar, -30% juga besar tapi merah.
     Skala akar-kuadrat biar perbedaannya terasa tapi 20 koin tetap muat. */
  var bbNMax = 1;                             // fallback skala lama saat Binance tak terjangkau
  var bbFit = 1;                              // skala agar semua bubble muat di panggung
  var bbCompact = false;                      // layar sempit: sembunyikan detail kecil
  /* 30 Nov — Panggung lebih luas (680px desktop): 7 tingkat diameter lapang & mudah dibaca */
  var BB_TIERS = [
    { m: 0,  dia: 42,  lab: "~0%" },
    { m: 1,  dia: 54,  lab: "±2%" },
    { m: 3,  dia: 68,  lab: "±5%" },
    { m: 7,  dia: 86,  lab: "±10%" },
    { m: 15, dia: 108, lab: "±20%" },
    { m: 25, dia: 134, lab: "±30%" },
    { m: 35, dia: 168, lab: "±40%+" }
  ];
  function bbTier(c) {
    var a = Math.abs(c), t = 0;
    for (var i = BB_TIERS.length - 1; i >= 0; i--) {
      if (a >= BB_TIERS[i].m) { t = i; break; }
    }
    return t;
  }
  function bbDia(d) {
    var c = bb24 ? bubbleChg(d) : null;
    if (c !== null) return BB_TIERS[bbTier(c)].dia;
    if (!bb24) {
      return 42 + Math.min(1, ((d.n || 1) - 1) / Math.max(1, bbNMax - 1)) * 38;
    }
    return BB_TIERS[0].dia;
  }
  function bbFitCalc(list, W, H) {
    var area = 0;
    list.forEach(function (d) { var dia = bbDia(d); area += Math.PI * dia * dia / 4; });
    var target = Math.max(0, (W - 28) * (H - 28)) * .56;
    return Math.max(.38, Math.min(1.08, Math.sqrt(target / Math.max(1, area))));
  }
  function bbApplyDia(body, dia) {
    body.r = dia / 2;
    body.el.style.width = body.el.style.height = dia.toFixed(1) + "px";
    var fs = dia > 84 ? 13 : dia > 60 ? 11.5 : dia > 46 ? 10 : 8.8;
    body.el.style.fontSize = fs + "px";
    body.el.classList.toggle("xs", dia < (bbCompact ? 42 : 30));
  }
  function bbStatUpdate() {
    var st = $("#bb-stat");
    if (!st) return;
    var up = 0, dn = 0, tot = bbBodies.length;
    bbBodies.forEach(function (b) {
      if (b.res === "up") up++;
      else if (b.res === "dn") dn++;
    });
    st.innerHTML = "";
    if (!tot) return;
    st.appendChild(el("span", "bs-up", up + " naik"));
    st.appendChild(el("span", "bs-sep", "·"));
    st.appendChild(el("span", "bs-dn", dn + " turun"));
    st.appendChild(el("span", "bs-sep", "·"));
    st.appendChild(el("span", null, tot + " koin"));
  }
  /* ── chip koin teraktif: 6 koin dengan |%24j| terbesar di kanal aktif,
     satu klik = sorot bubble-nya (klik lagi = lepas sorot). Digenerate
     ulang tiap data 24j segar, jadi selalu mengikuti kondisi pasar. */
  function bbChips() {
    var host = $("#b-chips");
    if (!host) return;
    /* koin yang dipilih user di CSV (kolom picked) — dapat badge bintang.
       15 Okt: bubbles gabungan semua engine → picked diambil dari SEMUA kanal. */
    var picked = {};
    ord().forEach(function (tf) {
      var L2 = (DATA && DATA.live && DATA.live[tf]) || {};
      (L2.sinyal || []).forEach(function (r) { if (r.pick) picked[r.sym] = true; });
      (L2.pantau || []).forEach(function (r) { if (r.pick) picked[r.sym] = true; });
    });
    var seen = {}, list = [];
    bbBodies.forEach(function (b) {
      if (seen[b.sym]) return; seen[b.sym] = 1;
      var c = bubbleChg({ sym: b.sym });
      if (c === null || !isFinite(c)) {
        /* picked tanpa data %24j tetap masuk (di urutan depan), tanpa persen */
        if (picked[b.sym]) list.push({ sym: b.sym, c: null, pick: true });
        return;
      }
      list.push({ sym: b.sym, c: c, pick: !!picked[b.sym] });
    });
    list.sort(function (a, b) {                 // picked user selalu tampil,
      return (b.pick ? 1 : 0) - (a.pick ? 1 : 0)
        || Math.abs(b.c == null ? -1 : b.c) - Math.abs(a.c == null ? -1 : a.c);
    });
    host.innerHTML = "";
    list.slice(0, 8).forEach(function (d) {
      var nm = d.sym.replace(/USDT$/, "");
      var pct = d.c == null ? "" : " " + (d.c > 0 ? "+" : "") + d.c.toFixed(1) + "%";
      var ch = el("button", "chip" + (d.pick ? " pick" : ""),
        (d.pick ? "★ " : "") + nm + pct);
      ch.style.color = d.c == null ? "var(--fg-2)" : d.c > 0 ? "var(--up)" : "var(--dn)";
      ch.title = "sorot bubble " + nm + (d.pick ? " — picked by you" : "");
      ch.addEventListener("click", function () {
        var box = $("#b-q");
        if (bq === nm) { bq = ""; if (box) box.value = ""; }
        else { bq = nm; if (box) box.value = bq; }
        bbSorot();
      });
      host.appendChild(ch);
    });
    if (!list.length) host.appendChild(el("span", "chip-empty", "menunggu data %24j…"));
  }
  /* ── sorot hasil pencarian bubble: yang cocok dapat ring berdenyut,
     sisanya diredupkan. Kosongkan kotak → semua normal lagi. */
  function bbSorot() {
    var q = (bq || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    var qBase = q.replace(/USDT$/, "") || q;
    var hits = 0;
    bbBodies.forEach(function (body) {
      var el = body.el;
      if (!q) { el.classList.remove("dim", "hit"); return; }
      var sym = (body.sym || "").toUpperCase();
      var nm = sym.replace(/USDT$/, "");
      var hit = nm === qBase || sym === q || nm.indexOf(qBase) === 0 || sym.indexOf(q) === 0;
      if (hit) hits++;
      el.classList.toggle("hit", hit);
      el.classList.toggle("dim", !hit);
    });
    var box = $("#b-q");
    if (box) box.title = !q ? "" : hits ? hits + " bubble cocok" : "Tidak ada bubble \"" + q + "\"";
    var stat = $("#b-found");
    if (!stat) return;
    stat.className = "bb-found";
    if (!q) { stat.textContent = ""; return; }
    stat.textContent = hits ? hits + " cocok" : "tidak ada";
    stat.classList.add(hits ? "ok" : "warn");
  }
  function bubbleAura(d) {                    // koin ada di catatan engine hari ini?
    var hariIni = (function () {
      var n = new Date(Date.now() + (7 * 60 + new Date().getTimezoneOffset()) * 60000);
      return n.getFullYear() + "-" + ("0" + (n.getMonth() + 1)).slice(-2) + "-" + ("0" + n.getDate()).slice(-2);
    })();
    return (d.ts || "").slice(0, 10) === hariIni;
  }
  function bbStop() { if (bbRaf) { cancelAnimationFrame(bbRaf); bbRaf = null; } }
  function bbDrawBg(W, H, nowSec) {
    var cv = $("#bb-bg");
    if (!cv) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var pw = Math.round(W * dpr), ph = Math.round(H * dpr);
    if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
    var ctx = cv.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    var cx = W / 2, cy = H / 2, maxRad = Math.min(W, H) * 0.46;

    /* 1. Concentric orbital guide rings + quiet crosshair */
    ctx.save();
    ctx.strokeStyle = "rgba(110,231,183,0.055)";
    ctx.lineWidth = 1;
    [0.34, 0.66, 0.98].forEach(function (k) {
      ctx.beginPath();
      ctx.arc(cx, cy, maxRad * k, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.strokeStyle = "rgba(110,231,183,0.035)";
    ctx.beginPath();
    ctx.moveTo(cx - maxRad * 1.05, cy); ctx.lineTo(cx + maxRad * 1.05, cy);
    ctx.moveTo(cx, cy - maxRad * 1.05); ctx.lineTo(cx, cy + maxRad * 1.05);
    ctx.stroke();

    /* 2. Gentle slow radar sweep wedge */
    if (!bbReduced) {
      var ang = (nowSec * 0.24) % (Math.PI * 2);
      var grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxRad * 1.05);
      grad.addColorStop(0, "rgba(110,231,183,0.00)");
      grad.addColorStop(0.7, "rgba(110,231,183,0.032)");
      grad.addColorStop(1, "rgba(110,231,183,0.00)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, maxRad * 1.05, ang, ang + 0.55);
      ctx.closePath();
      ctx.fill();
    }

    /* 3. Ambient deep-field micro particles */
    for (var s = 0; s < bbStars.length; s++) {
      var st = bbStars[s];
      var sx = ((st.x * W + (bbReduced ? 0 : nowSec * st.vx)) % W + W) % W;
      var sy = ((st.y * H + (bbReduced ? 0 : nowSec * st.vy)) % H + H) % H;
      var al = 0.08 + 0.09 * Math.sin(nowSec * st.tw + st.ph);
      ctx.fillStyle = "rgba(176,224,205," + al.toFixed(3) + ")";
      ctx.beginPath();
      ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
      ctx.fill();
    }

    /* 4. Live constellation filaments between nearby same-direction orbs */
    var maxLink = Math.min(185, Math.max(125, Math.min(W, H) * 0.28));
    for (var i = 0; i < bbBodies.length; i++) {
      var a = bbBodies[i], links = 0;
      if (a.el.classList.contains("dim")) continue;
      var rgbA = (BB[a.res] || BB.id).line;
      for (var j = i + 1; j < bbBodies.length && links < 2; j++) {
        var b2 = bbBodies[j];
        if (b2.res !== a.res || b2.el.classList.contains("dim")) continue;
        var dx = b2.x - a.x, dy = b2.y - a.y;
        var dist = Math.hypot(dx, dy);
        if (dist < maxLink && dist > (a.r + b2.r) * 0.85) {
          var alpha = (1 - dist / maxLink) * 0.22;
          ctx.strokeStyle = "rgba(" + rgbA + "," + alpha.toFixed(3) + ")";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b2.x, b2.y);
          ctx.stroke();
          links++;
        }
      }
    }

    /* 5. Collision & hover shockwave ripples */
    for (var r = bbRipples.length - 1; r >= 0; r--) {
      var rp = bbRipples[r];
      rp.r += 1.65;
      rp.a *= 0.945;
      if (rp.r >= rp.maxR || rp.a < 0.015) { bbRipples.splice(r, 1); continue; }
      ctx.strokeStyle = "rgba(" + rp.rgb + "," + rp.a.toFixed(3) + ")";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
  function bbTick(tsMs) {
    var plot = $("#bb-plot");
    if (!plot || !bbBodies.length) { bbRaf = null; return; }
    var W = plot.clientWidth, H = plot.clientHeight;
    var nowSec = (tsMs || performance.now()) * 0.001;
    var i, j, a, b2, dx, dy, dist, min, ov, nx, ny, imp;
    var cx = W / 2, cy = H / 2;
    var speedCap = bbReduced ? 0.22 : 0.72;

    for (i = 0; i < bbBodies.length; i++) {
      a = bbBodies[i];
      if (a.drag) continue;
      /* Organic harmonic buoyancy (silky wave motion instead of random jitter) */
      var drift = bbReduced ? 0.004 : 0.016;
      a.vx += Math.sin(nowSec * a.f1 + a.p1) * drift;
      a.vy += Math.cos(nowSec * a.f2 + a.p2) * drift;
      /* Subtle center gravity for top movers so leaders anchor the stage */
      if (a.top) {
        a.vx += (cx - a.x) * 0.000055;
        a.vy += (cy - a.y) * 0.000055;
      }
      /* Gentle interactive cursor wake field */
      if (bbPtr.on && !bbReduced) {
        var pdx = a.x - bbPtr.x, pdy = a.y - bbPtr.y;
        var pdist = Math.hypot(pdx, pdy) || 1;
        var prange = a.r + 74;
        if (pdist < prange && pdist > a.r * 0.75) {
          var push = (1 - pdist / prange) * 0.065;
          a.vx += (pdx / pdist) * push;
          a.vy += (pdy / pdist) * push;
        }
      }
      a.vx *= 0.986; a.vy *= 0.986;
      var sp = Math.hypot(a.vx, a.vy);
      if (sp > speedCap) { a.vx *= speedCap / sp; a.vy *= speedCap / sp; }
      /* Soft cushion near stage walls */
      if (a.x < W * .14) a.vx += (W * .14 - a.x) / W * .09;
      if (a.x > W * .86) a.vx -= (a.x - W * .86) / W * .09;
      if (a.y < H * .16) a.vy += (H * .16 - a.y) / H * .09;
      if (a.y > H * .84) a.vy -= (a.y - H * .84) / H * .09;
      a.x += a.vx; a.y += a.vy;
      if (a.x < a.r + 4) { a.x = a.r + 4; a.vx = Math.abs(a.vx) * .78; }
      if (a.x > W - a.r - 4) { a.x = W - a.r - 4; a.vx = -Math.abs(a.vx) * .78; }
      if (a.y < a.r + 4) { a.y = a.r + 4; a.vy = Math.abs(a.vy) * .78; }
      if (a.y > H - a.r - 4) { a.y = H - a.r - 4; a.vy = -Math.abs(a.vy) * .78; }
    }
    for (i = 0; i < bbBodies.length; i++) {
      for (j = i + 1; j < bbBodies.length; j++) {
        a = bbBodies[i]; b2 = bbBodies[j];
        dx = b2.x - a.x; dy = b2.y - a.y;
        dist = Math.hypot(dx, dy) || .01;
        min = a.r + b2.r + 4;  // 4px airy cushion between glass orbs
        if (dist < min) {
          nx = dx / dist; ny = dy / dist;
          ov = (min - dist) / 2;
          if (!a.drag) { a.x -= nx * ov; a.y -= ny * ov; }
          if (!b2.drag) { b2.x += nx * ov; b2.y += ny * ov; }
          imp = (a.vx - b2.vx) * nx + (a.vy - b2.vy) * ny;
          if (imp > 0) {
            var bounce = imp * 0.88;
            if (!a.drag) { a.vx -= bounce * nx; a.vy -= bounce * ny; }
            if (!b2.drag) { b2.vx += bounce * nx; b2.vy += bounce * ny; }
            if (imp > 0.34) {
              bbSpawnRipple(
                a.x + nx * a.r, a.y + ny * a.r,
                (BB[a.res] || BB.id).line,
                Math.min(72, (a.r + b2.r) * 0.72)
              );
            }
          }
        }
      }
    }
    for (i = 0; i < bbBodies.length; i++) {
      a = bbBodies[i];
      a.x = Math.max(a.r + 4, Math.min(W - a.r - 4, a.x));
      a.y = Math.max(a.r + 4, Math.min(H - a.r - 4, a.y));
      a.el.style.transform = "translate3d(" + (a.x - a.r).toFixed(1) + "px," + (a.y - a.r).toFixed(1) + "px,0)";
    }
    bbDrawBg(W, H, nowSec);
    bbRaf = requestAnimationFrame(bbTick);
  }
  function bubbleDraw() {
    var plot = $("#bb-plot"), tip = $("#bb-tip");
    if (!plot) return;
    bbStop(); bbBodies = []; bbRipples = [];
    plot.innerHTML = ""; tip.classList.remove("on");
    var tf = bTf && (bTf === "all" || DATA.live[bTf]) ? bTf : "all";
    bTf = tf;
    var rows = bubbleData(bMode, tf);
    bbSig = bubbleSig();
    var tabsEl = $("#b-tabs");
    if (tabsEl) {
      tabsEl.innerHTML = "";
      var mk = el("button", "tab" + (tf === "all" ? " on" : ""), "SEMUA");
      mk.setAttribute("role", "tab");
      mk.setAttribute("aria-selected", tf === "all" ? "true" : "false");
      mk.title = "Sinyal entry hari ini dari semua engine";
      mk.addEventListener("click", function () { bTf = "all"; bubbleDraw(); });
      tabsEl.appendChild(mk);
      ord().forEach(function (t) {
        var b = el("button", "tab" + (tf === t ? " on" : ""), TAB_NAME[t] || t.toUpperCase());
        b.setAttribute("role", "tab");
        b.setAttribute("aria-selected", tf === t ? "true" : "false");
        b.title = "Sinyal + watchlist seminggu terakhir";
        b.addEventListener("click", function () { bTf = t; bubbleDraw(); });
        tabsEl.appendChild(b);
      });
    }
    if (!rows.length) {
      plot.appendChild(el("div", "empty", tf === "all" ? "Belum ada sinyal entry hari ini di semua engine." : kosong(tf, "sinyal")));
      bbStatUpdate();
      return;
    }
    var nMax = Math.max.apply(null, rows.map(function (d) { return d.n || 1; }));
    bbNMax = nMax;
    var uniq = {};
    rows.forEach(function (d) {
      var u = uniq[d.sym];
      if (!u) { u = uniq[d.sym] = Object.assign({}, d); u.tries = 0; }
      else {
        u.n = Math.max(u.n || 1, d.n || 1);
        if ((d.ts || "") > (u.ts || "")) Object.assign(u, { ts: d.ts, dir: d.dir,
          lv: d.lv, h: d.h, r: d.r, e: d.e, s: d.s, t: d.t, st: d.st, slp: d.slp,
          jenis: d.jenis });
      }
    });
    var list = Object.keys(uniq).map(function (k) { return uniq[k]; });
    if (plot.clientWidth <= 700) {
      var needH = Math.round(Math.sqrt(list.length) * 76);
      plot.style.height = Math.max(540, Math.min(860, needH)) + "px";
    } else {
      plot.style.height = "";
    }
    var W = plot.clientWidth || 1080, H = plot.clientHeight || 680;
    bbCompact = W <= 700;
    bbFit = bbFitCalc(list, W, H);

    /* Background atmospheric radar/constellation canvas */
    var bgCv = document.createElement("canvas");
    bgCv.id = "bb-bg"; bgCv.setAttribute("aria-hidden", "true");
    plot.appendChild(bgCv);
    if (!bbStars.length) {
      for (var si = 0; si < 28; si++) {
        bbStars.push({
          x: (Math.sin(si * 78.233) * 43758.5453) % 1,
          y: (Math.sin(si * 12.9898) * 19341.123) % 1,
          r: 0.7 + (si % 3) * 0.45,
          vx: ((si % 5) - 2) * 1.4,
          vy: (((si + 2) % 5) - 2) * 1.1,
          tw: 0.6 + (si % 4) * 0.35,
          ph: si * 0.9
        });
      }
    }
    if (!plot.dataset.ptrBound) {
      plot.dataset.ptrBound = "1";
      plot.addEventListener("mousemove", function (ev) {
        var rc = plot.getBoundingClientRect();
        bbPtr.x = ev.clientX - rc.left; bbPtr.y = ev.clientY - rc.top; bbPtr.on = true;
      });
      plot.addEventListener("mouseleave", function () { bbPtr.on = false; });
    }
    var scBtn = $("#bb-scatter");
    if (scBtn && !scBtn.dataset.bound) {
      scBtn.dataset.bound = "1";
      scBtn.addEventListener("click", function () {
        var pl = $("#bb-plot");
        var cx0 = (pl ? pl.clientWidth : 900) / 2, cy0 = (pl ? pl.clientHeight : 680) / 2;
        bbSpawnRipple(cx0, cy0, "110,231,183", Math.min(cx0, cy0) * 0.95);
        bbBodies.forEach(function (b) {
          if (b.drag) return;
          var ang = Math.random() * Math.PI * 2;
          var mag = 1.6 + Math.random() * 1.8;
          b.vx = Math.cos(ang) * mag;
          b.vy = Math.sin(ang) * mag;
        });
      });
    }

    list.sort(function (a, b) {
      var ca = bb24 ? bubbleChg(a) : null, cb = bb24 ? bubbleChg(b) : null;
      return bbDia(b) - bbDia(a)
        || Math.abs(cb == null ? 0 : cb) - Math.abs(ca == null ? 0 : ca);
    });
    var placed = [];
    var cols = Math.max(1, Math.floor(W / 100)), rowsN = Math.max(1, Math.floor(H / 100));
    var cells = [];
    for (var ci = 0; ci < cols; ci++) for (var cj = 0; cj < rowsN; cj++)
      cells.push({ gx: (ci + .5) / cols, gy: (cj + .5) / rowsN });
    var ccx = W / 2, ccy = H / 2, keep = Math.min(W, H) * .18;
    var outer = cells.filter(function (c) { return Math.hypot(c.gx * W - ccx, c.gy * H - ccy) > keep; });
    var slots = outer.length >= Math.max(0, list.length - 3) ? outer : cells;
    var TOPN = Math.min(3, list.length);
    list.forEach(function (d, li) {
      var base = bbDia(d) * bbFit;
      var r = base / 2;
      var x, y;
      if (li < TOPN) {
        var ang = li * 2.39996 + .35, rad = li === 0 ? 0 : Math.min(W, H) * .11;
        x = ccx + Math.cos(ang) * rad;
        y = ccy + Math.sin(ang) * rad;
      } else {
        var c = slots[(li - TOPN) % slots.length];
        x = c.gx * W + (Math.random() - .5) * 32;
        y = c.gy * H + (Math.random() - .5) * 32;
      }
      x = Math.max(r + 6, Math.min(W - r - 6, x));
      y = Math.max(r + 6, Math.min(H - r - 6, y));
      var tries = 0, ok = false;
      while (tries++ < 48 && !ok) {
        ok = placed.every(function (p) { return Math.hypot(p.x - x, p.y - y) > (p.r + r + 5); });
        if (!ok) {
          x = r + 6 + Math.random() * Math.max(1, W - 2 * (r + 6));
          y = r + 6 + Math.random() * Math.max(1, H - 2 * (r + 6));
        }
      }
      placed.push({ x: x, y: y, r: r });
      d._x = x; d._y = y; d._r = r; d._dia = base; d._rank = li;
    });
    var tsTerbaru = rows.length ? rows[0].ts : "";
    list.forEach(function (d, idx) {
      var res = bubbleRes(d);
      var C = BB[res];
      var b = el("div", "bb" + (tsTerbaru && d.ts === tsTerbaru ? " baru" : ""));
      b.style.width = b.style.height = d._dia.toFixed(1) + "px";
      var fs = d._dia > 84 ? 13 : d._dia > 60 ? 11.5 : d._dia > 46 ? 10 : 8.8;
      b.style.fontSize = fs + "px";
      b.dataset.sym = d.sym;
      b.classList.toggle("xs", d._dia < (bbCompact ? 42 : 30));

      var inner = el("div", "bb-in");
      inner.style.animationDelay = Math.min(480, idx * 18) + "ms";
      var nm = d.sym.replace(/USDT$/, "");
      inner.appendChild(el("b", null, nm));
      var tag = el("em", "bb-tag");
      var edot = el("span", "bb-edot");
      edot.style.background = COLOR[d.tf] || "#6EE7B7";
      tag.appendChild(edot);
      tag.appendChild(document.createTextNode(d.tf.toUpperCase() + (d.jenis === "watch" ? " W" : "")));
      inner.appendChild(tag);
      var chg = bubbleChg(d);
      inner.appendChild(el("i", "bb-pct",
        chg === null ? "n/a" : (chg > 0 ? "+" : "") + chg.toFixed(2) + "%"));
      b.appendChild(inner);

      if (bubbleAura(d)) {
        var au = el("span", "aura");
        au.style.background = "radial-gradient(circle, " + C.glow + " 0%, transparent 72%)";
        au.style.animationDelay = (Math.random() * 1400).toFixed(0) + "ms";
        b.appendChild(au);
      }

      var isTop = d._rank < 3 || (chg !== null && Math.abs(chg) >= 7);
      var body = {
        el: b, inner: inner, x: d._x, y: d._y,
        vx: (Math.random() - .5) * .36, vy: (Math.random() - .5) * .36,
        r: d._r, drag: false, sym: d.sym, res: res, top: d._rank < 3,
        f1: 0.42 + (idx % 7) * 0.09, f2: 0.37 + ((idx + 3) % 7) * 0.08,
        p1: idx * 1.13, p2: idx * 0.79
      };
      bbPaintOrb(body, C, d._dia, isTop);
      plot.appendChild(b);
      bbBodies.push(body);

      function grab(ev) {
        body.drag = true; b.classList.add("drag");
        plot.classList.add("dragging");
        tip.classList.remove("on");
        bbSpawnRipple(body.x, body.y, (BB[body.res] || BB.id).line, body.r * 1.85);
        var pt = ev.touches ? ev.touches[0] : ev;
        var lx = pt.clientX, ly = pt.clientY, movedPx = 0;
        function move(e2) {
          var p2 = e2.touches ? e2.touches[0] : e2;
          var vx = (p2.clientX - lx), vy = (p2.clientY - ly);
          movedPx += Math.hypot(vx, vy);
          lx = p2.clientX; ly = p2.clientY;
          body.x = Math.max(body.r + 4, Math.min(plot.clientWidth - body.r - 4, body.x + vx));
          body.y = Math.max(body.r + 4, Math.min(plot.clientHeight - body.r - 4, body.y + vy));
          body.vx = Math.max(-2.6, Math.min(2.6, vx * .38));
          body.vy = Math.max(-2.6, Math.min(2.6, vy * .38));
          e2.preventDefault();
        }
        function up() {
          body.drag = false; b.classList.remove("drag");
          plot.classList.remove("dragging");
          window.removeEventListener("mousemove", move);
          window.removeEventListener("mouseup", up);
          window.removeEventListener("touchmove", move);
          window.removeEventListener("touchend", up);
          var tersorot = b.classList.contains("hit");
          if (movedPx < 6 || tersorot) {
            var w = null;
            try { w = window.open(tvUrl(d.sym, d.tf), "_blank", "noopener"); } catch (e) {}
            if (tersorot && w) {
              bq = ""; var bi = $("#b-q"); if (bi) bi.value = "";
              bbSorot();
            }
          }
        }
        window.addEventListener("mousemove", move);
        window.addEventListener("mouseup", up);
        window.addEventListener("touchmove", move, { passive: false });
        window.addEventListener("touchend", up);
        ev.preventDefault();
      }
      b.addEventListener("mousedown", grab);
      b.addEventListener("touchstart", grab, { passive: false });

      /* Tooltip detail engine (v2) */
      b.addEventListener("mouseenter", function () {
        if (body.drag) return;
        bbSpawnRipple(body.x, body.y, (BB[body.res] || BB.id).line, body.r * 1.65);
        tip.innerHTML = "";
        var hd = el("div", "hd");
        hd.appendChild(el("span", null, nm + " · " + ((d.egn || d.tf).toUpperCase())
          + (d.jenis === "watch" ? " · WL" : "")));
        if (d.dir) {
          var sd = String(d.dir).toLowerCase();
          hd.appendChild(el("span", "tside " + (sd === "long" ? "long" : "short"), sd.toUpperCase()));
        }
        tip.appendChild(hd);
        var t = el("div", "t");
        function rw(l, v2, cls) {
          t.appendChild(el("span", "l", l)); t.appendChild(el("span", "d"));
          t.appendChild(el("span", "v " + (cls || ""), v2));
        }
        var c24 = bubbleChg(d);
        rw("24h", c24 === null ? "no data" : (c24 > 0 ? "+" : "") + c24.toFixed(2) + "%",
           c24 === null ? "" : c24 > 0 ? "pos" : c24 < 0 ? "neg" : "");
        rw("time", d.ts || "—");
        rw("entry", fp(d.e)); rw("stop", fp(d.s)); rw("target", fp(d.t));
        rw("stop width", num(d.slp) === null ? "—" : num(d.slp).toFixed(2) + "%");
        var rr = (d.st === "fired") ? null : num(d.r);
        rw("result", rr === null ? "open" : sgn(rr, 2) + "R",
           rr === null ? "" : rr > 0 ? "pos" : "neg");
        rw("seen", String(d.n || 1) + "x · " + (d.tf || "").toUpperCase());
        tip.appendChild(t);
        tip.classList.add("on");
      });
      b.addEventListener("mousemove", function (ev) {
        if (body.drag) { tip.classList.remove("on"); return; }
        var rc = plot.getBoundingClientRect();
        var tx = ev.clientX - rc.left + 16, ty = ev.clientY - rc.top + 16;
        if (tx + 272 > rc.width) tx = ev.clientX - rc.left - 278;
        if (ty + 175 > rc.height) ty = Math.max(6, ty - 180);
        tip.style.left = tx.toFixed(0) + "px"; tip.style.top = ty.toFixed(0) + "px";
      });
      b.addEventListener("mouseleave", function () { tip.classList.remove("on"); });
    });
    bbStatUpdate();
    bbRaf = requestAnimationFrame(bbTick);
    bbChips();
    bbPickedMark();
    bbSorot();
    bbLoad24(function () {
      if (!DATA) return;
      bbFit = bbFitCalc(list, plot.clientWidth || W, plot.clientHeight || H);
      bbBodies.forEach(function (body) {
        var d2 = list.filter(function (q) { return q.sym === body.sym; })[0];
        if (!d2) return;
        var res = bubbleRes(d2), C = BB[res];
        body.res = res;
        var dia = bbDia(d2) * bbFit;
        bbApplyDia(body, dia);
        var chg = bubbleChg(d2);
        var isTop = body.top || (chg !== null && Math.abs(chg) >= 7);
        bbPaintOrb(body, C, dia, isTop);
        var iEl = body.el.querySelector("i.bb-pct");
        if (iEl && chg !== null)
          iEl.textContent = (chg > 0 ? "+" : "") + chg.toFixed(2) + "%";
      });
      bbStatUpdate();
      bbPickedMark();
    });
  }

  /* ── live chrome ── */
  /* 19 Nov (permintaan user) — "breaker aktif · sisa X mnt" di header.
     Sisa dihitung dari epoch `sampai`, bukan dari angka sisa saat build,
     jadi hitung mundurnya tidak basi walau data.json lama beberapa menit. */
  function jamWIB(epoch) {
    var d = new Date((epoch + 7 * 3600) * 1000);
    function p(n) { return (n < 10 ? "0" : "") + n; }
    return p(d.getUTCHours()) + ":" + p(d.getUTCMinutes());
  }
  function hdrBreaker() {
    var el = $("#brk-top"), tx = $("#brk-top-txt"), wsPill = $("#ws-local-pill");
    if (!el || !tx) return;
    var B = (typeof DATA === "object" && DATA && DATA.breaker) || {};
    var now = Date.now() / 1000;
    var sisa = B.sampai ? Math.max(0, B.sampai - now) : 0;
    var warm = B.warmup_sampai ? Math.max(0, B.warmup_sampai - now) : 0;
    if (!(sisa > 0) && !(warm > 0)) {
      el.hidden = true;
      if (wsPill) wsPill.hidden = true;
      return;
    }
    el.hidden = false;
    el.classList.toggle("on", sisa > 0);
    el.classList.toggle("warm", !(sisa > 0));
    if (wsPill) wsPill.hidden = false;
    if (sisa > 0) {
      var mnt = Math.ceil(sisa / 60);
      var dur = num(B.durasi_s) || Math.max(sisa, 6 * 3600);
      var pct = Math.max(6, Math.min(100, Math.round(100 * sisa / dur)));
      el.style.setProperty("--brk-pct", pct + "%");
      tx.textContent = "Breaker \u00b7 "
        + (mnt >= 90 ? (mnt / 60).toFixed(1) + "j" : mnt + "m")
        + " (pulih " + jamWIB(B.sampai) + " WIB)";
      el.title = "Circuit breaker Binance AKTIF — semua panggilan fapi ditahan."
        + "\nSisa " + Math.ceil(sisa) + " dtk (\u00b1" + mnt + " mnt)"
        + " sampai " + jamWIB(B.sampai) + " WIB."
        + "\nFeed candle Rust WebSocket lokal (qkuk_rust_live.sqlite) tetap berjalan 0-REST."
        + (warm > 0 ? "\nSesudahnya warmup " + Math.ceil(warm / 60) + " mnt." : "")
        + (B.consec ? "\n418 beruntun: " + B.consec : "");
    } else {
      var wDur = Math.max(warm, 900);
      el.style.setProperty("--brk-pct", Math.max(6, Math.min(100, Math.round(100 * warm / wDur))) + "%");
      tx.textContent = "Warmup \u00b7 sisa " + Math.ceil(warm / 60) + "m";
      el.title = "Breaker sudah lewat — masih warmup: jeda request diperlambat "
        + "dan endpoint per simbol dibatasi.";
    }
  }
  function clock() {
    var d = new Date(Date.now() + (7 * 60 + new Date().getTimezoneOffset()) * 60000);
    function p(n) { return (n < 10 ? "0" : "") + n; }
    $("#clock").textContent = p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds());
    $("#cd").textContent = LEFT + "s";
    if (--LEFT < 0) LEFT = 60;
    hdrBreaker();
    // 19 Nov — hitung mundur kartu radar ikut detik jam yang sama.
    if (typeof _rkTick === "function") _rkTick();
  }
  function stamp() {
    var s = DATA.dibuat || "";
    $("#stamp").textContent = s.replace(/^\d{2} \w{3} \d{4} · /, "");
    $("#foot").textContent = "engine data written " + s;
    /* ⚠️ Cara lama membandingkan jam WIB di string `dibuat` dgn jam WIB di
       komputer pembaca — kalau jam komputer salah zona (mis. mesin Windows
       dianggap WIB padahal bukan), data baru pun dilabel "stale". Sekarang
       umur file diukur dari header Date respons HTTP (jam server Pages,
       akurat): fallback ke jam-string hanya kalau header tak terbaca. */
    var age = stamp.ageMs != null ? stamp.ageMs / 60000 : null;
    if (age == null) {
      var m = /(\d{2}):(\d{2})\s*WIB/.exec(s);
      if (!m) return;
      var now = new Date(Date.now() + (7 * 60 + new Date().getTimezoneOffset()) * 60000);
      var mins = (now.getHours() * 60 + now.getMinutes()) - (+m[1] * 60 + +m[2]);
      if (mins < 0) mins += 1440;
      age = mins;
    }
    var stale = age > 180;
    $("#dot").classList.toggle("stale", stale);
    $("#state").textContent = stale ? "stale" : "live";
    /* 14 Okt (prioritas #3) — BANNER DATA BASI: statis di topbar bila data
       lebih tua dari 3 jam & belum ada banner. Hilang sendiri setelah poll
       mendapat data segar (stale → false). Tidak menutupi UI (posisi absolute). */
    var st = $("#stalebar");
    if (stale) {
      if (!st) {
        // inject topbar div — ada di index.html
        st = el("div", "stalebar"); st.id = "stalebar";
        var host_ = document.querySelector(".bar-in") || document.body;
        host_.parentNode.insertBefore(st, host_);
      }
      st.textContent = "⚠️ data basi · terakhir: " + (age >= 60 ? (age / 60).toFixed(1) + " jam" : Math.round(age) + " mnt")
                     + " lalu — bot mati? cek grup/mesin";
      st.title = "data.json tertulis " + (DATA.dibuat || "?") + " (umur dari header server)";
    } else if (st && st.parentNode) {
      st.parentNode.removeChild(st);
    }
  }
  /* 5 Okt — badge riset backtest (logs/bt_final_kanal.csv via data.json.bt).
     Data hilang → strip disembunyi.
     5 Okt — ⚡ SNIPER 1h DIHAPUS dari tampilan (mati permanen 3 Okt).
     5 Okt — sumber angka DIGANTI total: 18 bulan (Apr 2025–Sep 2026), TP 2R
     (bukan 1R seperti bt_bandeng_dart.csv lama), dan SETELAH gate arah rezim
     BTC dipasang. Karena itu tiap kartu kini menampilkan CI bootstrap + label
     "belum terbukti" bila rentang 95% memotong nol — menampilkan totalR
     positif tanpa itu akan terbaca seperti edge yang tak terbukti. */

  /* ══ 23 Okt — LEADERBOARD ADMIN (Qkuk vs Gerry, head-to-head) ════════
     Tabel per engine + TOTAL: trade, winrate, net R dari pick yang
     di-resolve admin (sinyal + watchlist digabung, sama dgn live score).
     Scope: semua bulan / bulan berjalan (tersimpan di localStorage). */
  var LB_PER = "all";
  try { LB_PER = localStorage.getItem("qkuk_lb_per") === "bln" ? "bln" : "all"; } catch (e) {}
  function lbScore(tf) {
    var bulan = wibDate(new Date().toISOString()).slice(0, 7);
    var out = {};
    ["Qkuk", "Gerry"].forEach(function (w) { out[w] = { n: 0, buka: 0, done: 0, win: 0, R: 0 }; });
    Object.keys(PICKS).forEach(function (k) {
      var kp = kpOf(k), p = PICKS[k];
      if (!p) return;
      if (tf !== "ALL" && kp.tf !== tf) return;
      if (LB_PER === "bln" && (kp.ts || "").slice(0, 7) !== bulan) return;
      var who = (p.by || kp.admin) === "Gerry" ? "Gerry" : "Qkuk";
      var e = out[who]; e.n++;
      if (p.win !== 1 && p.win !== 0) { e.buka++; return; }   // terbuka: dihitung, belum dinilai
      e.done++; if (p.win === 1) e.win++;
      e.R += hasPct(p.pct) ? p.pct : (p.win === 1 ? 1 : -1);
    });
    return out;
  }
  function leaderboard() {
    var host = $("#lb-table"); if (!host || !DATA) return;
    var bar = $("#lb-tabs");
    if (bar) {
      bar.innerHTML = "";
      [["all", "semua bulan"], ["bln", "bulan ini"]].forEach(function (o) {
        var b = el("button", "tab", o[1]);
        b.setAttribute("role", "tab");
        b.setAttribute("aria-selected", LB_PER === o[0] ? "true" : "false");
        b.addEventListener("click", function () {
          LB_PER = o[0];
          try { localStorage.setItem("qkuk_lb_per", LB_PER); } catch (e) {}
          leaderboard();
        });
        bar.appendChild(b);
      });
    }
    var rows = ord().map(function (tf) {
      var s = lbScore(tf);
      return { nm: TAB_NAME[tf] || tf.toUpperCase(), tf: tf, Q: s.Qkuk, G: s.Gerry };
    });
    var tot = lbScore("ALL");
    rows.push({ nm: "TOTAL", tf: "ALL", Q: tot.Qkuk, G: tot.Gerry, tot: true });
    function tradeTxt(e) {
      return e.n ? e.n + (e.buka ? " (" + e.buka + " buka)" : "") : "—";
    }
    function wrCell(e) {
      if (!e.done) return txt("—", "n");
      var wr = e.win / e.done * 100, td = el("td", "n");
      td.textContent = wr.toFixed(1) + "%";
      td.style.color = wr >= 50 ? "var(--up)" : "var(--dn)";
      return td;
    }
    function rCell(e) {
      var td = el("td", "n");
      if (!e.n) { td.textContent = "—"; return td; }
      td.textContent = sgn(e.R, 2);
      td.style.color = e.R > 0 ? "var(--up)" : e.R < 0 ? "var(--dn)" : "var(--fg-3)";
      return td;
    }
    table(host, [
      { h: "engine", c: function (r) {
          var td = el("td", "st", r.nm);
          td.style.color = r.tot ? "var(--fg)" : (COLOR[r.tf] || "var(--fg-2)");
          return td; } },
      { h: "Qkuk trade", n: true, c: function (r) { return txt(tradeTxt(r.Q), "n"); } },
      { h: "Qkuk WR", n: true, c: function (r) { return wrCell(r.Q); } },
      { h: "Qkuk net R", n: true, c: function (r) { return rCell(r.Q); } },
      { h: "Gerry trade", n: true, c: function (r) { return txt(tradeTxt(r.G), "n"); } },
      { h: "Gerry WR", n: true, c: function (r) { return wrCell(r.G); } },
      { h: "Gerry net R", n: true, c: function (r) { return rCell(r.G); } },
      { h: "unggul", c: function (r) {
          var td = el("td", "st");
          if (r.Q.done && r.G.done && r.Q.R !== r.G.R) {
            td.textContent = r.Q.R > r.G.R ? "Qkuk" : "Gerry";
            td.style.color = "var(--gold)";
            td.title = "net R tertinggi: Qkuk " + sgn(r.Q.R, 2) + " vs Gerry " + sgn(r.G.R, 2);
          } else { td.textContent = "—"; td.className = "st dim"; }
          return td; } }
    ], rows, "Belum ada pick admin yang bisa dibandingkan.");
  }

  /* ══ 23 Okt — SIMULASI WHAT-IF ════════════════════════════════════════
     "Kalau ambil SEMUA sinyal engine dengan risk tetap, equity sekarang
     seperti apa?" Sumber: hasil R sinyal closed pada jendela data.json
     (±100 sinyal terakhir per kanal) — bukan pick admin, bukan backtest
     penuh. Mode: flat (risk % dari equity awal) / compounding. */
  var WI = { tf: "all", risk: 1, comp: false };
  try {
    var _wi = JSON.parse(localStorage.getItem("qkuk_wi") || "null");
    if (_wi && typeof _wi === "object") {
      if (typeof _wi.tf === "string") WI.tf = _wi.tf;
      if ([0.5, 1, 2].indexOf(+_wi.risk) >= 0) WI.risk = +_wi.risk;
      if (typeof _wi.comp === "boolean") WI.comp = _wi.comp;
    }
  } catch (e) {}
  function wiSave() { try { localStorage.setItem("qkuk_wi", JSON.stringify(WI)); } catch (e) {} }
  function wiSeries() {
    var rows = [];
    (WI.tf === "all" ? ord() : [WI.tf]).forEach(function (tf) {
      ((DATA.live[tf] || {}).sinyal || []).forEach(function (r) {
        var pnl = num(r.pnl);
        if (pnl === null) return;                       // open: tidak dinilai
        rows.push({ ts: r.ts || "", R: pnl, sym: r.sym });
      });
    });
    rows.sort(function (a, b) { return (a.ts || "").localeCompare(b.ts || ""); });
    return rows;
  }
  function whatif() {
    var svg = $("#wi-svg"); if (!svg || !DATA) return;
    var ctl = $("#wi-ctl"); if (ctl) {
      ctl.innerHTML = "";
      var selT = el("select", "lg lg-sel"); selT.title = "pilih kanal";
      [["all", "semua kanal"]].concat(ord().map(function (tf) {
        return [tf, TAB_NAME[tf] || tf.toUpperCase()];
      })).forEach(function (o) {
        var op = el("option"); op.value = o[0]; op.textContent = o[1]; selT.appendChild(op);
      });
      if (!selT.querySelector('option[value="' + WI.tf + '"]')) WI.tf = "all";
      selT.value = WI.tf;
      selT.addEventListener("change", function () { WI.tf = this.value; wiSave(); whatif(); });
      ctl.appendChild(selT);
      var selR = el("select", "lg lg-sel"); selR.title = "risk per trade (% equity)";
      [[0.5, "risk 0.5%/trade"], [1, "risk 1%/trade"], [2, "risk 2%/trade"]].forEach(function (o) {
        var op = el("option"); op.value = o[0]; op.textContent = o[1]; selR.appendChild(op);
      });
      selR.value = WI.risk;
      selR.addEventListener("change", function () { WI.risk = +this.value; wiSave(); whatif(); });
      ctl.appendChild(selR);
      var bC = el("button", "hh-tg" + (WI.comp ? " on" : ""), WI.comp ? "compounding" : "flat");
      bC.type = "button";
      bC.title = "flat = risk % tetap dari equity awal · compounding = risk % dari equity berjalan";
      bC.addEventListener("click", function () { WI.comp = !WI.comp; wiSave(); whatif(); });
      ctl.appendChild(bC);
    }
    var st = $("#wi-stats"); if (st) st.innerHTML = "";
    var rows = wiSeries();
    if (rows.length < 2) {
      svgEmpty(svg, "belum cukup sinyal closed untuk disimulasikan");
      if (st) st.appendChild(el("div", "row mut", "butuh ≥2 sinyal closed di kanal terpilih"));
      return;
    }
    var eq = 100, peak = 100, dd = 0, pts = [];
    rows.forEach(function (r, i) {
      if (WI.comp) eq *= 1 + r.R * WI.risk / 100;
      else eq += r.R * WI.risk;
      if (eq > peak) peak = eq;
      var cur = eq / peak * 100 - 100;                  // drawdown % dari peak
      if (cur < dd) dd = cur;
      pts.push([rows.length > 1 ? i / (rows.length - 1) : 0, eq]);
    });
    var wins = rows.filter(function (r) { return r.R > 0; }).length;
    var totR = rows.reduce(function (a, r) { return a + r.R; }, 0);
    /* kurva equity — gaya sama dengan chart #eq */
    svg.innerHTML = "";
    var W = 620, H = 190, P = { t: 12, r: 46, b: 22, l: 46 };
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.setAttribute("preserveAspectRatio", "none");
    var lo = Math.min(100, Math.min.apply(null, pts.map(function (q) { return q[1]; })));
    var hi = Math.max(100, Math.max.apply(null, pts.map(function (q) { return q[1]; })));
    var pd = (hi - lo) * .12 || 4; lo -= pd; hi += pd;
    var rg = (hi - lo) || 1;
    var X = function (x) { return P.l + x * (W - P.l - P.r); };
    var Y = function (y) { return P.t + (1 - (y - lo) / rg) * (H - P.t - P.b); };
    for (var g = 0; g <= 3; g++) {
      var yy = P.t + g / 3 * (H - P.t - P.b);
      svg.appendChild(mk("line", { x1: P.l, x2: W - P.r, y1: yy, y2: yy, "class": "g" }));
      var lb = mk("text", { x: P.l - 6, y: yy + 3, "text-anchor": "end" });
      lb.textContent = (lo + g / 3 * rg).toFixed(0); svg.appendChild(lb);
    }
    svg.appendChild(mk("line", { x1: P.l, x2: W - P.r, y1: Y(100), y2: Y(100), "class": "z" }));
    var tx0 = mk("text", { x: X(0), y: H - 7, "text-anchor": "middle" });
    tx0.textContent = (rows[0].ts || "").slice(5, 10); svg.appendChild(tx0);
    var tx1 = mk("text", { x: X(1), y: H - 7, "text-anchor": "middle" });
    tx1.textContent = (rows[rows.length - 1].ts || "").slice(5, 10); svg.appendChild(tx1);
    var lp = pts.map(function (q) { return [X(q[0]), Y(q[1])]; });
    var col = eq >= 100 ? "var(--up)" : "var(--dn)";
    var dLine = "M" + lp.map(function (q) { return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join("L");
    var gid = "wig";
    var defs = mk("defs"), gg = mk("linearGradient", { id: gid, x1: 0, y1: 0, x2: 0, y2: 1 });
    gg.appendChild(mk("stop", { offset: "0%", "stop-color": col, "stop-opacity": .16 }));
    gg.appendChild(mk("stop", { offset: "100%", "stop-color": col, "stop-opacity": 0 }));
    defs.appendChild(gg); svg.appendChild(defs);
    svg.appendChild(mk("path", { d: dLine + "L" + lp[lp.length - 1][0] + "," + Y(100)
      + "L" + lp[0][0] + "," + Y(100) + "Z", fill: "url(#" + gid + ")", stroke: "none" }));
    svg.appendChild(mk("path", { d: dLine, fill: "none", stroke: col, "stroke-width": 1.8,
      "stroke-linecap": "round", "stroke-linejoin": "round" }));
    svg.appendChild(mk("circle", { cx: lp[lp.length - 1][0], cy: lp[lp.length - 1][1], r: 3.2, fill: col }));
    var lb2 = mk("text", { x: lp[lp.length - 1][0] + 8, y: lp[lp.length - 1][1] + 3, "class": "eq-end", fill: col });
    lb2.textContent = eq.toFixed(0); svg.appendChild(lb2);
    if (st) {
      function baris(l, v, cls) {
        var x = el("div", "row"); x.appendChild(el("span", "l", l)); x.appendChild(el("span", "d"));
        x.appendChild(el("span", "v " + (cls || ""), v)); st.appendChild(x);
      }
      baris("sinyal closed", rows.length + " (" + wins + "W/" + (rows.length - wins) + "L)");
      baris("winrate", (wins / rows.length * 100).toFixed(1) + "%", wins / rows.length >= .5 ? "pos" : "neg");
      baris("total hasil", sgn(totR, 2) + "R", totR > 0 ? "pos" : "neg");
      baris("equity akhir (mulai 100)", eq.toFixed(1), eq >= 100 ? "pos" : "neg");
      baris("max drawdown", dd.toFixed(1) + "%", "neg");
    }
  }

  /* ══ 23 Okt — MARKET CONTEXT ══════════════════════════════════════════
     Funding 8j + OI 24j + long/short (Binance futures, sudah di CSP) dan
     fear & greed (alternative.me — ditambahkan ke CSP). Segar tiap 5 mnt. */
  var MCTX_AMBER = "#E8B04B";
  function mctxTile(host, name) {
    var t = el("div", "mc-t");
    t.appendChild(el("span", "mc-n", name));
    var v = el("span", "mc-v", "…"); t.appendChild(v);
    var s = el("span", "mc-s", ""); t.appendChild(s);
    host.appendChild(t);
    return { v: v, s: s, t: t };
  }
  function mctxFunded(v) { var f = num(v); return f === null ? "—" : sgn(f * 100, 4) + "%"; }
  function mctxJ(path) {
    return fetch("https://fapi.binance.com" + path, { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : []; })
      .catch(function () { return []; });
  }
  function mctxOI(tile, sym) {
    mctxJ("/futures/data/openInterestHist?symbol=" + sym + "&period=1h&limit=25")
      .then(function (j) {
        if (!Array.isArray(j) || j.length < 2) { tile.v.textContent = "—"; return; }
        var last = +j[j.length - 1].sumOpenInterestValue || 0;
        var first = +j[0].sumOpenInterestValue || 0;
        tile.v.textContent = last >= 1e9 ? "$" + (last / 1e9).toFixed(2) + "B" : "$" + (last / 1e6).toFixed(0) + "M";
        var d = first ? (last - first) / first * 100 : 0;
        tile.s.textContent = sgn(d, 2) + "% 24j";
        tile.s.style.color = d > 0 ? "var(--up)" : d < 0 ? "var(--dn)" : "";
      });
  }
  function mctxLSR(tile, sym) {
    Promise.all([
      mctxJ("/futures/data/globalLongShortAccountRatio?symbol=" + sym + "&period=5m&limit=1"),
      mctxJ("/futures/data/topLongShortPositionRatio?symbol=" + sym + "&period=5m&limit=1")
    ]).then(function (rs) {
      var a = (rs[0] || [])[0], b = (rs[1] || [])[0];
      var lr = num(a && a.longShortRatio), pr = num(b && b.longShortRatio);
      if (lr === null && pr === null) { tile.v.textContent = "—"; return; }
      tile.v.textContent = lr !== null ? lr.toFixed(2) : "—";
      tile.s.textContent = pr !== null ? "top posisi " + pr.toFixed(2) : "";
      if (lr !== null) tile.v.style.color = lr >= 2 ? MCTX_AMBER : lr <= 1 ? "var(--up)" : "var(--fg-2)";
      tile.t.title = "akun long/short " + (a ? (+(a.longAccount || 0) * 100).toFixed(0) + "/"
          + (+(a.shortAccount || 0) * 100).toFixed(0) + "%"
        : "—") + " · rasio posisi top trader " + (pr !== null ? pr.toFixed(2) : "—");
    });
  }
  function mctx() {
    if (_MODE_CUR === "creator") return;
    var host = $("#mctx-grid"); if (!host) return;
    host.innerHTML = "";
    var tiles = {
      bf: mctxTile(host, "BTC funding 8j"),
      ef: mctxTile(host, "ETH funding 8j"),
      bo: mctxTile(host, "BTC open interest"),
      eo: mctxTile(host, "ETH open interest"),
      bl: mctxTile(host, "BTC long/short"),
      elv: mctxTile(host, "ETH long/short"),
      fg: mctxTile(host, "fear & greed")
    };
    var src = $("#mctx-src");
    mctxJ("/fapi/v1/premiumIndex").then(function (j) {
      (Array.isArray(j) ? j : []).forEach(function (x) {
        var f = num(x.lastFundingRate);
        if (x.symbol === "BTCUSDT" && f !== null) {
          tiles.bf.v.textContent = mctxFunded(f);
          tiles.bf.v.style.color = f >= 0 ? "var(--up)" : "var(--dn)";
          tiles.bf.t.title = "mark " + fp(+x.markPrice) + " · funding positif = long bayar short";
        }
        if (x.symbol === "ETHUSDT" && f !== null) {
          tiles.ef.v.textContent = mctxFunded(f);
          tiles.ef.v.style.color = f >= 0 ? "var(--up)" : "var(--dn)";
          tiles.ef.t.title = "mark " + fp(+x.markPrice) + " · funding positif = long bayar short";
        }
      });
      if (src) src.textContent = "funding · OI · long/short (Binance futures) · fear&greed (alternative.me) · "
        + wibStr(new Date().toISOString());
    });
    mctxOI(tiles.bo, "BTCUSDT");
    mctxOI(tiles.eo, "ETHUSDT");
    mctxLSR(tiles.bl, "BTCUSDT");
    mctxLSR(tiles.elv, "ETHUSDT");
    fetch("https://api.alternative.me/fng/?limit=2", { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        var d = j && j.data && j.data[0];
        if (!d) { tiles.fg.v.textContent = "—"; return; }
        var v = +d.value;
        tiles.fg.v.textContent = v + " · " + (d.value_classification || "");
        var y = j.data[1] ? +j.data[1].value : null;
        if (y !== null && isFinite(y)) {
          tiles.fg.s.textContent = sgn(v - y, 0) + " vs kemarin";
        }
        tiles.fg.v.style.color = v >= 76 ? MCTX_AMBER : v >= 56 ? "var(--up)"
          : v <= 24 ? MCTX_AMBER : v <= 44 ? "var(--dn)" : "var(--fg-2)";
      })
      .catch(function () { tiles.fg.v.textContent = "—"; });
  }

  /* 6 Okt malam — kartu riset terpisah dihapus (permintaan user: "jangan
     beda sendiri"): angkanya kini badge di strip backtest atas, detail
     risetnya di tooltip. */
  function render(first) {
    /* 30 Nov — Isolasi tiap modul render supaya bug data 1 panel (mis. botRadar
       tanpa spark) tak pernah memutus render Gauge, Bubbles, atau Signals. */
    function _safe(fn) { try { fn(); } catch (e) { console.error("render err:", e); } }
    _safe(stamp);
    if (_MODE_CUR === "creator" && isCreatorTabAllowed()) {
      _safe(function () { window.QKUK_CREATOR?.update(DATA); });
      _safe(scanNotif);
      return;
    }
    _safe(gauge); _safe(strip); _safe(bigcaps);
    _safe(botCard); _safe(function () { botDiag(DATA && DATA.diag); });
    _safe(applyPicks);
    _safe(whatif);
    _safe(scanNotif);
    if (!DATA || !DATA.live) return;
    _safe(function () {
      var _bsig = bubbleSig();
      if (first || !bbBodies.length || _bsig !== bbSig) bubbleDraw();
    });
    _safe(rerenderTables);
    if (_MODE_CUR === "bt_agent" && isBtAgentTabAllowed()) {
      _safe(function () { if (window.QKUK_BT_AGENT && window.QKUK_BT_AGENT.mount) window.QKUK_BT_AGENT.mount(DATA); });
    }
  }
  /* 8 Okt — render ulang tabel #s-table sesuai mode (sinyal / watchlist).
     Pemanggil lama "if (wTf) watch(wTf); if (sTf) signals(sTf);" memakai ini. */
  function rerenderTables() {
    var tf = sTf === "all" ? "all" : (sTf && DATA.live[sTf] ? sTf : ord()[0]);
    if (sMode === "watch" && tf !== "all") watch(tf); else signals(tf);
  }
  /* 27 Sep — baris kembar (sym+ts sama) dalam satu kanal dibuang saat data
     tiba: pickKey baris kembar identik sehingga satu pick admin "menimpa"
     baris kembarnya dan pick tampak ganda/hilang. Sumbernya CSV engine yang
     tertulis ulang; publish_site.py juga mendedup — ini jaring pengaman web. */
  function dedupRows() {
    if (!DATA || !DATA.live) return;
    ord().forEach(function (tf) {
      ["pantau", "sinyal"].forEach(function (jenis) {
        var arr = DATA.live[tf] && DATA.live[tf][jenis];
        if (!arr || !arr.length) return;
        var seen = {}, out = [];
        arr.forEach(function (r) {
          var k = (r.ts || "") + "|" + (r.sym || "");
          if (seen[k]) return;
          seen[k] = 1; out.push(r);
        });
        if (out.length !== arr.length) DATA.live[tf][jenis] = out;
      });
    });
  }
  function load(first) {
    fetch("data.json?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) {
        var d = r.headers.get("last-modified") || r.headers.get("date"); // umur file = kapan file terakhir ditulis (bukan jam cache CDN)
        if (d) { var t = Date.parse(d); if (isFinite(t)) stamp.ageMs = Date.now() - t; }
        if (!r.ok) throw new Error(r.status);
        return r.json();
      })
      .then(function (j) {
        // Penjaga anti-loop: hanya kalau penanaman versi BERHASIL, keduanya ada
        // dan berbeda, dan belum memuat ulang untuk versi itu barusan.
        if (_MODE_CUR !== "creator" && BUILD.indexOf("BUILD") === -1 && j.build && j.build !== BUILD) {
          var k = "rl:" + j.build, t = 0;
          try { t = +(sessionStorage.getItem(k) || 0); } catch (e) {}
          if (Date.now() - t > 30000) {
            try { sessionStorage.setItem(k, String(Date.now())); } catch (e) {}
            location.reload();
            return;
          }
        }
        /* ⚠️ JANGAN reset NOTE.seen di sini — kalau baseline di-reset tiap
           poll, baris baru selalu terserap diam-diam dan tidak pernah
           dibunyikan. Basis segar otomatis terbentuk saat halaman reload
           karena versi build berubah. */
        DATA = j; dedupRows(); LEFT = 60; render(first);
      })
      .catch(function () {
        if (!DATA) { $("#state").textContent = "no data"; $("#dot").classList.add("stale"); }
      });
  }
  /* 4 Des 2026 — TIGA TAB: "dashboard" | "bot & agent" | "riwayat" (data-mode="pnl").
     Sliding indicator + hash #bot / #riwayat + render ulang chart SVG saat tab riwayat dibuka. */
  var MODE_KEY = "qkuk_tab";
  var _MODE_VALID = { dash: 1, bot: 1, pnl: 1 };
  function isCreatorTabAllowed() {
    try {
      var aOk = (typeof SS !== "undefined" && SS) ? SS.get("qkuk_admin_ok") : sessionStorage.getItem("qkuk_admin_ok");
      var cOk = (typeof SS !== "undefined" && SS) ? SS.get("qkuk_creator_ok") : sessionStorage.getItem("qkuk_creator_ok");
      return aOk === "1" && cOk === "1";
    } catch (e) { return false; }
  }
  function isBtAgentTabAllowed() {
    try {
      var aOk = (typeof SS !== "undefined" && SS) ? SS.get("qkuk_admin_ok") : sessionStorage.getItem("qkuk_admin_ok");
      var who = (typeof SS !== "undefined" && SS) ? SS.get("qkuk_admin_who") : sessionStorage.getItem("qkuk_admin_who");
      var cOk = (typeof SS !== "undefined" && SS) ? SS.get("qkuk_creator_ok") : sessionStorage.getItem("qkuk_creator_ok");
      return aOk === "1" && (who === "Qkuk" || cOk === "1");
    } catch (e) { return false; }
  }
  function syncCreatorTab() {
    var b = $("#mt-creator-btn");
    var mdCreator = $("#md-creator-btn");
    var creatorAllowed = isCreatorTabAllowed();
    if (b) b.hidden = !creatorAllowed;
    if (mdCreator) mdCreator.hidden = !creatorAllowed;
    if (_MODE_CUR === "creator" && !creatorAllowed) {
      _MODE_CUR = "dash";
      modeTerapkan("dash");
    } else if (creatorAllowed && location.hash === "#creator" && SS && _MODE_CUR !== "creator") {
      _MODE_CUR = "creator";
      modeTerapkan("creator");
    }
    var btBtn = $("#mt-bt-agent-btn");
    if (btBtn) btBtn.hidden = !isBtAgentTabAllowed();
    var mdBt = $("#md-bt-agent-btn");
    if (mdBt) mdBt.hidden = !isBtAgentTabAllowed();
    if (_MODE_CUR === "bt_agent" && !isBtAgentTabAllowed()) {
      _MODE_CUR = "dash";
      modeTerapkan("dash");
    }
    requestAnimationFrame(_modeIndUpdate);
  }
  function syncCreatorBearer(akun, pass) {
    try {
      var h = window.location.hostname, pt = window.location.port;
      var sameOrigin = (h === "127.0.0.1" || h === "localhost") && pt === "8788";
      var bases = sameOrigin ? [window.location.origin] : ["http://127.0.0.1:8788", "http://localhost:8788"];
      function tryIdx(idx) {
        if (idx >= bases.length) return;
        fetch(bases[idx] + "/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: akun, password: pass })
        }).then(function (r) {
          return r.ok ? r.json() : null;
        }).then(function (j) {
          if (j && j.token) {
            sessionStorage.setItem("qkuk_creator_bearer", j.token);
            sessionStorage.setItem("qkuk_creator_api", bases[idx]);
            if (_MODE_CUR === "creator" && isCreatorTabAllowed()) window.QKUK_CREATOR?.mount(DATA);
          } else {
            tryIdx(idx + 1);
          }
        }).catch(function () { tryIdx(idx + 1); });
      }
      tryIdx(0);
    } catch (e) {}
  }
  function _modeIndUpdate() {
    var wrap = $("#mode-tabs"), ind = $("#mt-ind");
    if (!wrap || !ind) return;
    var active = wrap.querySelector(".mt.on");
    if (!active) return;
    ind.style.width = active.offsetWidth + "px";
    ind.style.transform = "translateX(" + (active.offsetLeft - 5) + "px)";
    wrap.classList.add("has-ind");
  }
  function modeTerapkan(m) {
    if (m === "creator") {
      if (!isCreatorTabAllowed()) m = "dash";
    } else if (m === "bt_agent") {
      if (!isBtAgentTabAllowed()) m = "dash";
    } else if (!_MODE_VALID[m]) {
      m = "dash";
    }
    Array.prototype.forEach.call(document.querySelectorAll(".wrap > section"), function (s) {
      var dt = s.getAttribute("data-tab") || "dash";
      s.hidden = dt !== m;
    });
    Array.prototype.forEach.call(document.querySelectorAll("#mode-tabs .mt"), function (b) {
      var on = b.getAttribute("data-mode") === m;
      b.classList.toggle("on", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    Array.prototype.forEach.call(document.querySelectorAll("#mob-dock .md-btn[data-mode]"), function (b) {
      var on = b.getAttribute("data-mode") === m;
      b.classList.toggle("on", on);
      if (on) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    });
    var mtDot = $("#mt-pnl-dot"), mdDot = $("#md-pnl-dot");
    if (mtDot && mdDot) mdDot.className = mtDot.className;
    document.body.classList.toggle("mode-bot", m === "bot");
    document.body.classList.toggle("mode-pnl", m === "pnl");
    var leavingCreator = document.body.classList.contains("mode-creator") && m !== "creator";
    document.body.classList.toggle("mode-creator", m === "creator");
    if (leavingCreator && DATA) { render(true); mctx(); }
    document.body.classList.toggle("mode-bt-agent", m === "bt_agent");
    requestAnimationFrame(_modeIndUpdate);
    if (m === "creator") {
      requestAnimationFrame(function () {
        if (_MODE_CUR === "creator" && isCreatorTabAllowed()) window.QKUK_CREATOR?.mount(DATA);
      });
    }
    if (m === "bt_agent") {
      requestAnimationFrame(function () {
        try { if (window.QKUK_BT_AGENT && window.QKUK_BT_AGENT.mount) window.QKUK_BT_AGENT.mount(DATA); } catch (_ebt) {}
      });
    }
    if (m === "bot") {
      /* Pastikan kanvas Command Deck 2D Retina & grid simetri terukur ulang setelah unhide */
      requestAnimationFrame(function () {
        if (window.QKUK3D && typeof window.QKUK3D.resize === "function") {
          try { window.QKUK3D.resize(); } catch (_e3r) {}
        }
        _balanceBotGrids();
      });
    }
    if (m === "pnl" && (DATA || BOT_LAST)) {
      /* Pastikan SVG equity & meter dompet tergambar penuh setelah unhide */
      requestAnimationFrame(function () {
        var B = (DATA && DATA.bot) || BOT_LAST;
        if (!B) return;
        renderPnlWallet(B);
        equityLiveChart(B.equity_hist, (B.equity_live && B.equity_live.modal != null) ? B.equity_live.modal : B.modal, B.tutup_titik);
        botEquity(B.equity || []);
        botEquity((((B.riset || {}).equity_r) || []).map(function (r) {
          return { t: String(r.t || "").slice(5, 10), kum: r.kum_r, usd: r.r, n: 1 };
        }), { host: "#bot-eqr", val: "#bot-eqr-val", unit: "R", gid: "boteqr" });
        KAL_ANIM_KEY = ""; KAL_DIR = ""; _KAL_LAST_TOT = null;
        botKalender(B);
      });
    }
    try { localStorage.setItem(MODE_KEY, m); } catch (e) { /* privat */ }
  }
  function modePilih(m, gulir) {
    modeTerapkan(m);
    if (gulir) window.scrollTo({ top: 0, behavior: "smooth" });
  }
  var _MODE_CUR = "dash";
  function _modeFromHash() {
    var h = String(location.hash || "").toLowerCase();
    if (h === "#creator" && isCreatorTabAllowed()) return "creator";
    if ((h === "#bt-agent" || h === "#backtest-agent" || h === "#tuning" || h.indexOf("#bt-agent-") === 0) && isBtAgentTabAllowed()) return "bt_agent";
    if (h === "#riwayat" || h === "#pnl" || h.indexOf("#pnl-") === 0
        || h === "#bot-kalender" || h === "#bot-riwayat" || h === "#bot-eqv"
        || h === "#bot-eq" || h === "#bot-eqr" || h === "#bot-risiko") return "pnl";
    if (h === "#bot" || h.indexOf("#bot-") === 0) return "bot";
    return null;
  }
  (function modeAwal() {
    syncCreatorTab();
    var m = "dash";
    try { m = localStorage.getItem(MODE_KEY) || "dash"; } catch (e) { m = "dash"; }
    var hm = _modeFromHash();
    if (hm) m = hm;
    if (m === "creator" && !isCreatorTabAllowed()) m = "dash";
    _MODE_CUR = m;
    modeTerapkan(m);
    window.addEventListener("resize", function () { requestAnimationFrame(_modeIndUpdate); });
    Array.prototype.forEach.call(document.querySelectorAll("#mode-tabs .mt, #mob-dock .md-btn[data-mode]"), function (b) {
      b.addEventListener("click", function () {
        var pilih = b.getAttribute("data-mode");
        _MODE_CUR = pilih;
        try {
          if (pilih === "bot") history.replaceState(null, "", "#bot");
          else if (pilih === "pnl") history.replaceState(null, "", "#riwayat");
          else if (pilih === "creator") history.replaceState(null, "", "#creator");
          else if (pilih === "bt_agent") history.replaceState(null, "", "#bt-agent");
          else history.replaceState(null, "", location.pathname + location.search);
        } catch (e) { /* file:// */ }
        modePilih(pilih, true);
      });
    });
    window.addEventListener("hashchange", function () {
      var hm2 = _modeFromHash();
      if (hm2) {
        var ganti = hm2 !== _MODE_CUR;
        _MODE_CUR = hm2;
        modePilih(hm2, ganti && (location.hash === "#bot" || location.hash === "#riwayat" || location.hash === "#pnl" || location.hash === "#bt-agent" || location.hash === "#backtest-agent" || location.hash === "#tuning"));
      } else if (!location.hash) {
        _MODE_CUR = "dash";
        modePilih("dash", true);
      }
    });
    /* tautan 🤖 di header + pil harness langsung membuka tab bot */
    ["#bot-link", "#harness-top"].forEach(function (sel) {
      var a = $(sel);
      if (!a) return;
      a.addEventListener("click", function (ev) {
        ev.preventDefault();
        _MODE_CUR = "bot";
        try { history.replaceState(null, "", "#bot"); } catch (e) { /* file:// */ }
        modePilih("bot", true);
      });
    });
    /* tautan lintas-tab di header Bot & Agent → buka tab Riwayat */
    var toPnl = $("#bot-to-pnl");
    if (toPnl) {
      toPnl.addEventListener("click", function (ev) {
        ev.preventDefault();
        _MODE_CUR = "pnl";
        try { history.replaceState(null, "", "#riwayat"); } catch (e) { /* file:// */ }
        modePilih("pnl", true);
      });
    }
  })();

  $("#s-q").addEventListener("input", function () {
    sQ = this.value.trim().toUpperCase(); rerenderTables();
  });
  /* 15 Okt (bug user: search bubbles tak ada response) — #b-q tidak punya
     listener sama sekali. Saat mengetik: sorot bubble yang cocok. Escape/klik
     X (type=search) membersihkan sorotan. */
  $("#b-q").addEventListener("input", function () {
    bq = this.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
    bbSorot();
  });
  $("#b-q").addEventListener("search", function () {
    if (!this.value) { bq = ""; bbSorot(); }
  });
  /* 18 Nov (permintaan user) — pulihkan filter tersimpan, lalu cerminkan ke
     select. Nilai yang tak dikenal (opsi dihapus) kembali ke opsi pertama. */
  function pasangFilter(sel, nilai) {
    var e = $(sel);
    if (!e) return nilai;
    e.value = nilai;
    return e.value;
  }
  bacaFilter();
  sSide = pasangFilter("#s-side", sSide);
  sPeriode = pasangFilter("#s-periode", sPeriode);
  sOnlyOpen = pasangFilter("#s-open", sOnlyOpen);
  $("#s-side").addEventListener("change", function () {
    sSide = this.value; simpanFilter(); rerenderTables();
  });
  $("#s-sort").addEventListener("change", function () {
    sSort = this.value; rerenderTables();
  });
  var sper = $("#s-periode");
  if (sper) sper.addEventListener("change", function () {
    sPeriode = this.value; simpanFilter(); rerenderTables();
  });
  var sop = $("#s-open");
  if (sop) sop.addEventListener("change", function () {
    sOnlyOpen = this.value; simpanFilter(); rerenderTables();
  });
  /* 24 Okt — urutan tabel Big caps top 50. */
  $("#bc-sort").addEventListener("change", function () {
    bSort = this.value; bigcaps();
  });

  function extractRecapTime(str) {
    var s = String(str || "").trim();
    var mIso = s.match(/^(\d{4}-\d{2}-\d{2})(?:[ T](\d{2}:\d{2}))?/);
    if (mIso) return { dayKey: mIso[1], timeShort: mIso[2] || "" };
    var monMap = { jan:"01", feb:"02", mar:"03", apr:"04", may:"05", jun:"06",
      jul:"07", aug:"08", sep:"09", oct:"10", nov:"11", dec:"12" };
    var mMon = s.match(/^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{2}:\d{2})/);
    if (mMon) {
      var yr = new Date(Date.now() + 7 * 3600000).getUTCFullYear();
      var mo = monMap[mMon[2].toLowerCase()] || "01";
      var dy = ("0" + mMon[1]).slice(-2);
      return { dayKey: yr + "-" + mo + "-" + dy, timeShort: mMon[3] };
    }
    var todayWib = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
    return { dayKey: todayWib, timeShort: "" };
  }

  function collectRecapItems(opts) {
    var botOnly = Boolean(opts && opts.botOnly);
    var out = [];
    var seen = {};
    var B = (DATA && DATA.bot) || BOT_LAST || {};
    var defLev = num(B.leverage) || 10;
    var todayWib = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);

    function addUnique(item) {
      var sym = String(item.sym || "").toUpperCase();
      if (!sym) return;
      var k = sym + "|" + String(item.dir || "").toLowerCase() + "|" + (item.dayKey || todayWib) + "|" + (item.kind || "")
        + (botOnly ? ("|" + (item.timeShort || "")) : "");
      if (seen[k]) return;
      seen[k] = true;
      out.push(item);
    }

    (B.terbuka || []).forEach(function (r) {
      var ks = (r.kanal_ikut && r.kanal_ikut.length) ? r.kanal_ikut : [r.kanal];
      var kt = extractRecapTime(r.dibuka || r.waktu);
      var ent = num(r.entry);
      var mark = (LPRICE[r.sym] && num(LPRICE[r.sym].p)) || num(r.mark);
      var riskUsd = num(r.risiko_usd), upnl = num(r.upnl_usd), upct = num(r.upnl_pct);
      if (mark != null && ent != null && ent > 0) {
        var sgn = String(r.dir || "").toLowerCase() === "long" ? 1 : -1;
        var lev = num(r.leverage) || defLev;
        upct = ((mark - ent) / ent) * sgn * lev * 100;
      }
      addUnique({
        sym: r.sym,
        dir: r.dir,
        entry: ent,
        tp: num(r.tp),
        sl: num(r.sl_kini) != null ? num(r.sl_kini) : num(r.sl),
        exit: null,
        r: (riskUsd && upnl != null) ? (upnl / riskUsd) : null,
        roiPct: upct,
        usd: upnl,
        kanal: ks.map(function (k) { return String(k || "").toUpperCase(); }).join("+"),
        status: r.trail_aktif ? "OPEN TRAIL" : "OPEN",
        outcome: "OPEN",
        kind: "open",
        source: "bot",
        dayKey: kt.dayKey || todayWib,
        timeShort: kt.timeShort
      });
    });

    (B.riwayat || []).forEach(function (r) {
      var ks = (r.kanal_ikut && r.kanal_ikut.length) ? r.kanal_ikut : [r.kanal];
      var kt = extractRecapTime(r.t_wib || r.t || r.waktu);
      var ent = num(r.entry), ex = num(r.exit), rv = num(r.r);
      var lev = num(r.leverage) || defLev;
      var roi = (ent != null && ent > 0 && ex != null && ex > 0)
        ? ((ex - ent) / ent) * (String(r.dir || "").toLowerCase() === "long" ? 1 : -1) * lev * 100
        : null;
      addUnique({
        sym: r.sym,
        dir: r.dir,
        entry: ent,
        tp: num(r.tp),
        sl: num(r.sl),
        exit: ex,
        r: rv,
        roiPct: roi,
        usd: num(r.usd),
        kanal: ks.map(function (k) { return String(k || "").toUpperCase(); }).join("+"),
        status: String(r.status || "CLOSED").toUpperCase(),
        outcome: (rv != null && rv > 0) ? "TP" : (rv != null && rv < 0) ? "SL" : "BEP",
        kind: "closed",
        source: "bot",
        dayKey: kt.dayKey,
        timeShort: kt.timeShort
      });
    });

    if (!botOnly && DATA && DATA.live) {
      Object.keys(DATA.live).forEach(function (tf) {
        var blk = DATA.live[tf];
        if (!blk || !Array.isArray(blk.sinyal)) return;
        var kLbl = String(blk.nama || tf).replace(/[^\x20-\x7E]/g, "").trim() || tf.toUpperCase();
        blk.sinyal.forEach(function (r) {
          var kt = extractRecapTime(r.ts_kirim || r.ts);
          var ent = num(r.e), tp = num(r.t), sl = num(r.s), pnl = num(r.pnl);
          var isOpen = r.st === "fired";
          var livePx = (LPRICE[r.sym] && num(LPRICE[r.sym].p)) || null;
          var roi = null;
          var sgn = String(r.dir || "").toLowerCase() === "long" ? 1 : -1;
          if (isOpen && livePx != null && ent != null && ent > 0) {
            roi = ((livePx - ent) / ent) * sgn * defLev * 100;
          } else if (!isOpen && pnl != null && ent != null && ent > 0) {
            var exPx = pnl > 0 ? tp : (pnl < 0 ? sl : ent);
            if (exPx != null) roi = ((exPx - ent) / ent) * sgn * defLev * 100;
          }
          addUnique({
            sym: r.sym,
            dir: r.dir,
            entry: ent,
            tp: tp,
            sl: sl,
            exit: !isOpen ? (pnl != null && pnl > 0 ? tp : pnl != null && pnl < 0 ? sl : null) : null,
            r: pnl,
            roiPct: roi,
            kanal: kLbl,
            status: isOpen ? "SINYAL AKTIF" : (pnl != null && pnl > 0 ? "WIN TP" : pnl != null && pnl < 0 ? "LOSS SL" : "CLOSED"),
            outcome: isOpen ? "OPEN" : (pnl != null && pnl > 0 ? "TP" : pnl != null && pnl < 0 ? "SL" : "CLOSED"),
            kind: isOpen ? "open" : "closed",
            source: "signal",
            dayKey: kt.dayKey,
            timeShort: kt.timeShort
          });
        });
      });
    }

    out.sort(function (a, b) {
      if ((a.dayKey || "") !== (b.dayKey || "")) return (b.dayKey || "").localeCompare(a.dayKey || "");
      if (a.kind !== b.kind) return a.kind === "open" ? -1 : 1;
      return String(b.timeShort || "").localeCompare(String(a.timeShort || ""));
    });
    return out;
  }

  ["#s-recap-btn", "#bot-recap-btn"].forEach(function (sel) {
    var btn = $(sel);
    if (!btn) return;
    btn.addEventListener("click", function () {
      if (!window.QKUK_SHARE || !window.QKUK_SHARE.openRecap) return;
      var botOnly = sel === "#bot-recap-btn";
      var items = collectRecapItems({ botOnly: botOnly });
      var todayWib = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
      var hasToday = items.some(function (x) { return !x.dayKey || x.dayKey === todayWib; });
      window.QKUK_SHARE.openRecap(items, {
        aspect: "stories",
        filter: hasToday ? "today" : (items.some(function (x) { return x.kind === "open"; }) ? "open" : "yesterday"),
        date: todayWib,
        botOnly: botOnly,
        title: botOnly ? "REKAP EKSEKUSI AGENT HARNESS" : ""
      });
    });
  });

  /* ── notifikasi watchlist / sinyal baru ──
     Toast kanan-atas + bunyi via Web Audio (tanpa file audio — CSP
     situs hanya mengizinkan 'self'). Klik badan toast = buka chart
     TradingView koin itu; tombol × = tutup notifikasi saja.
     Pembandingnya KUNCI (timestamp WIB + simbol + timeframe): timestamp
     tidak berubah saat resolver mengisi hasil, jadi baris yang sama tidak
     dibunyikan dua kali. Muatan pertama = baseline, tidak di-toast.

     23 Sep — 20 JENIS SUARA: pengguna bebas memilih karakter notifikasi
     (ding, bell, chip, pulse, digital, radar, drop, coin, chime, dst.)
     lewat panel ⚙ di samping tombol 🔔. Semuanya disintesis Web Audio
     realtime — tanpa file, tetap lolos CSP. Pilihan + volume tersimpan
     di localStorage per perangkat. Volume default jauh lebih keras dari
     versi lama (dulu puncak gain implisit ~0.09). */
  var NOTE = { seen: null, n: 0 };
  var MUTE = false;
  try { MUTE = localStorage.getItem("qkuk_mute") === "1"; } catch (e) {}

  /* ══ 20 JENIS SUARA NOTIFIKASI (Web Audio, tanpa file) ══════════════
     Setiap jenis = { id, label, wave: bentuk gelombang, seq: nada }.
     Nada: [mulai(detik), frekuensi-Hz, panjang(detik), volume-relatif,
            efek-opsional] — "glide" = frekuensi meluncur turun ke 55%
            di akhir nada (efek drop), "rise" = meluncur naik 2×. */
  var SOUNDS = [
    { id: "ding",    label: "Ding klasik",      wave: "sine",     seq: [[0, 880, .30, 1], [.09, 1318.5, .30, .8]] },
    { id: "bell",    label: "Bell lembut",      wave: "sine",     seq: [[0, 1046.5, .55, .9], [.02, 1568, .5, .4], [.02, 2093, .4, .25]] },
    { id: "chime",   label: "Chime cerah",      wave: "sine",     seq: [[0, 783.99, .22, .9], [.11, 1046.5, .22, .9], [.22, 1318.5, .34, .9]] },
    { id: "chip",    label: "Chip ceria",       wave: "square",   seq: [[0, 987.77, .09, .45], [.10, 1318.5, .16, .45]] },
    { id: "pulse",   label: "Pulse ganda",      wave: "triangle", seq: [[0, 587.33, .10, .9], [.13, 587.33, .10, .9]] },
    { id: "digital", label: "Digital LED",      wave: "square",   seq: [[0, 1174.66, .07, .4], [.09, 1174.66, .07, .4], [.18, 1567.98, .13, .4]] },
    { id: "swoosh",  label: "Swoosh naik",      wave: "sine",     seq: [[0, 392, .30, 1, "rise"], [.08, 587.33, .26, .7]] },
    { id: "radar",   label: "Radar ping",       wave: "sine",     seq: [[0, 1244.51, .42, .9]] },
    { id: "drop",    label: "Drop bas",         wave: "sine",     seq: [[0, 329.63, .38, 1, "glide"]] },
    { id: "coin",    label: "Koin (game)",      wave: "square",   seq: [[0, 987.77, .08, .5], [.09, 1318.5, .30, .5]] },
    { id: "harp",    label: "Harp arpeggio",    wave: "triangle", seq: [[0, 523.25, .2, .8], [.08, 659.25, .2, .8], [.16, 783.99, .3, .8], [.24, 1046.5, .36, .7]] },
    { id: "fanfare", label: "Fanfare naik",     wave: "triangle", seq: [[0, 523.25, .13, .9], [.14, 659.25, .13, .9], [.28, 783.99, .32, 1]] },
    { id: "alert",   label: "Alert tegas",      wave: "square",   seq: [[0, 880, .12, .5], [.16, 880, .12, .5], [.32, 880, .2, .5]] },
    { id: "buzz",    label: "Buzz pendek",      wave: "sawtooth", seq: [[0, 220, .20, .35]] },
    { id: "spark",   label: "Spark kilat",      wave: "sawtooth", seq: [[0, 1567.98, .06, .3], [.07, 2093, .14, .3]] },
    { id: "marimba", label: "Marimba hangat",   wave: "sine",     seq: [[0, 523.25, .16, 1], [.10, 783.99, .16, .9], [.20, 1046.5, .30, .9]] },
    { id: "crystal", label: "Crystal berkilau", wave: "sine",     seq: [[0, 1318.51, .3, .55], [.06, 1760, .3, .4], [.12, 2637, .44, .3]] },
    { id: "beacon",  label: "Beacon kapal",     wave: "triangle", seq: [[0, 622.25, .30, .9], [.34, 622.25, .30, .7]] },
    { id: "rocket",  label: "Rocket launch",    wave: "sawtooth", seq: [[0, 261.63, .45, .4, "rise"], [.10, 523.25, .4, .3]] },
    { id: "startup", label: "Startup terminal", wave: "triangle", seq: [[0, 392, .14, .8], [.15, 523.25, .14, .8], [.30, 659.25, .14, .8], [.45, 783.99, .42, .9]] },
    /* 15 Okt — 10 jenis baru (permintaan user): 20 → 30 pilihan */
    { id: "siren",   label: "Siren dua nada",   wave: "triangle", seq: [[0, 660, .14, .8], [.15, 880, .14, .8], [.30, 660, .14, .8], [.45, 880, .30, .8]] },
    { id: "horn",    label: "Klakson kapal",    wave: "sawtooth", seq: [[0, 440, .35, .55], [.02, 554.37, .35, .4], [.42, 440, .45, .5], [.44, 554.37, .45, .35]] },
    { id: "glass",   label: "Pecahan kaca",     wave: "sine",     seq: [[0, 1567.98, .12, .5], [.06, 2093, .12, .4], [.12, 2637.02, .16, .35], [.20, 3135.96, .30, .3]] },
    { id: "uke",     label: "Ukulele senang",   wave: "triangle", seq: [[0, 659.25, .10, .9], [.08, 880, .10, .9], [.16, 1318.51, .26, .8]] },
    { id: "phone",   label: "Telepon lama",     wave: "square",   seq: [[0, 1046.5, .06, .35], [.09, 1046.5, .06, .35], [.18, 1046.5, .06, .35], [.27, 1046.5, .06, .35]] },
    { id: "kasir",   label: "Kasir cha-ching", wave: "sine",     seq: [[0, 1318.51, .10, .9], [.10, 1760, .10, .9], [.20, 2637.02, .40, .8]] },
    { id: "genta",   label: "Genta kuil",      wave: "sine",     seq: [[0, 392, .60, .9], [.01, 587.33, .55, .45], [.02, 783.99, .50, .3]] },
    { id: "kick",    label: "Kick drum",       wave: "sine",     seq: [[0, 150, .16, 1, "glide"], [.10, 90, .18, .8, "glide"]] },
    { id: "morse",   label: "Kode morse",      wave: "square",   seq: [[0, 880, .07, .4], [.12, 880, .07, .4], [.24, 880, .22, .4]] },
    { id: "bintang", label: "Bintang jember",  wave: "sine",     seq: [[0, 523.25, .11, .9], [.12, 659.25, .11, .9], [.24, 783.99, .11, .9], [.36, 1046.5, .11, .9], [.48, 1318.51, .40, 1]] }
  ];
  var VOL = 0.8;                       // volume master 0–1
  try { var _v = parseFloat(localStorage.getItem("qkuk_vol")); if (!isNaN(_v) && _v >= 0 && _v <= 1) VOL = _v; } catch (e) {}
  var SIDX = 0;                        // indeks jenis suara terpilih
  try {
    var _s = localStorage.getItem("qkuk_sound"), _i = -1;
    for (var _k = 0; _k < SOUNDS.length; _k++) if (SOUNDS[_k].id === _s) { _i = _k; break; }
    if (_i >= 0) SIDX = _i;
  } catch (e) {}

  function unlockAudio() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC && !ding.ctx) ding.ctx = new AC();
      if (ding.ctx && ding.ctx.state === "suspended") ding.ctx.resume();
    } catch (e) {}
    document.removeEventListener("pointerdown", unlockAudio);
    document.removeEventListener("keydown", unlockAudio);
  }
  document.addEventListener("pointerdown", unlockAudio);
  document.addEventListener("keydown", unlockAudio);

  /* mesin sintesis: mainkan rangkaian nada `snd` pada konteks `ctx` */
  function playSeq(ctx, snd) {
    var t0 = ctx.currentTime, g = ctx.createGain();
    var last = snd.seq[snd.seq.length - 1];
    var tot = last[0] + last[2] + .25;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(Math.max(.0002, .5 * VOL), t0 + .012);  // dulu puncak .09 — kini ±5× lebih keras
    g.gain.exponentialRampToValueAtTime(.0001, t0 + tot);
    g.connect(ctx.destination);
    snd.seq.forEach(function (nd) {
      var st = t0 + nd[0], f = nd[1], du = nd[2], rv = nd[3] || 1;
      var o = ctx.createOscillator(), og = ctx.createGain();
      o.type = snd.wave;
      o.frequency.setValueAtTime(f, st);
      if (nd[4] === "glide") o.frequency.exponentialRampToValueAtTime(Math.max(30, f * .55), st + du);
      if (nd[4] === "rise")  o.frequency.exponentialRampToValueAtTime(f * 2, st + du);
      og.gain.setValueAtTime(rv, st);
      o.connect(og); og.connect(g);
      o.start(st); o.stop(st + du + .02);
    });
  }
  function ding() {
    if (MUTE) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!ding.ctx) ding.ctx = new AC();
      if (ding.ctx.state === "suspended") { ding.ctx.resume(); return; }
      playSeq(ding.ctx, SOUNDS[SIDX]);
    } catch (e) {}
  }

  /* ══ PANEL PEMILIH SUARA (⚙ di header, samping 🔔) ══════════════════ */
  function sndIcon() {
    var m = $("#mute");
    if (!m) return;
    m.classList.toggle("is-muted", !!MUTE);
    m.innerHTML = MUTE
      ? '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>'
      : '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';
    m.setAttribute("aria-pressed", MUTE ? "true" : "false");
    m.title = (MUTE ? "Suara notifikasi: MATI — klik untuk nyalakan"
      : "Suara notifikasi: NYALA — klik untuk mati")
      + " · jenis: " + SOUNDS[SIDX].label
      + (NOTE.n ? " · " + NOTE.n + " notifikasi sesi ini" : "");
  }
  function buildSoundPanel() {
    if (document.getElementById("snd-ov")) return;
    var ov = el("div", "snd-ov"); ov.id = "snd-ov";
    var bx = el("div", "snd-box");
    var hd = el("div", "snd-hd");
    hd.appendChild(el("b", "", "Suara notifikasi"));
    var xc = el("button", "snd-x"); xc.type = "button"; xc.textContent = "×";
    xc.setAttribute("aria-label", "Tutup pengaturan suara");
    hd.appendChild(xc);
    bx.appendChild(hd);
    bx.appendChild(el("p", "snd-sub", "Berbunyi HANYA saat BOT auto-trade membuka posisi — "
      + "sinyal per engine tetap muncul di tabel tanpa suara. 30 jenis, contoh diputar saat dipilih."));
    var grid = el("div", "snd-grid");
    SOUNDS.forEach(function (s, i) {
      var b = el("button", "snd-opt" + (i === SIDX ? " on" : "")); b.type = "button";
      b.setAttribute("data-i", i);
      b.textContent = s.label;
      grid.appendChild(b);
    });
    bx.appendChild(grid);
    var vr = el("div", "snd-vrow");
    vr.appendChild(el("span", "snd-vlab", "Volume"));
    var sl = el("input", "snd-vol"); sl.type = "range"; sl.min = "0"; sl.max = "100";
    sl.id = "snd-vol"; sl.setAttribute("aria-label", "Volume notifikasi");
    sl.value = Math.round(VOL * 100);
    var vv = el("span", "snd-vval", sl.value + "%");
    vr.appendChild(sl); vr.appendChild(vv);
    bx.appendChild(vr);
    /* baris notifikasi desktop — izin Notification API diminta dari klik user */
    var dr = el("div", "snd-vrow");
    dr.appendChild(el("span", "snd-vlab", "Desktop"));
    var db = el("button", "snd-dbtn"); db.type = "button";
    function paintDesk() {
      if (!("Notification" in window)) {
        db.textContent = "Tidak didukung browser ini"; db.disabled = true;
        db.classList.remove("on"); return;
      }
      var p = Notification.permission;
      if (p === "denied") {
        db.textContent = "Diblokir — izinkan lewat ikon gembok di address bar";
        db.disabled = true; db.classList.remove("on"); return;
      }
      db.disabled = false;
      db.classList.toggle("on", DESK && p === "granted");
      db.textContent = p === "granted"
        ? (DESK ? "AKTIF — klik untuk mati" : "MATI — klik untuk nyalakan")
        : "Izinkan notifikasi desktop";
    }
    db.addEventListener("click", function () {
      if (!("Notification" in window) || Notification.permission === "denied") return;
      if (Notification.permission !== "granted") {
        var called = false;
        var done = function (np) {
          if (called) return; called = true;
          if (np === "granted") {
            DESK = true;
            try { localStorage.setItem("qkuk_desk", "1"); } catch (e) {}
            try {   // bukti izin langsung terlihat
              var t = new Notification("Qkuk Terminal",
                { body: "Notifikasi desktop aktif — akan muncul saat tab tidak aktif.", icon: QKUK_ICON });
              setTimeout(function () { try { t.close(); } catch (e) {} }, 4500);
            } catch (e) {}
          }
          paintDesk();
        };
        var rp = Notification.requestPermission(done);
        if (rp && rp.then) rp.then(done);
        return;
      }
      DESK = !DESK;
      try { localStorage.setItem("qkuk_desk", DESK ? "1" : "0"); } catch (e) {}
      paintDesk();
    });
    paintDesk();
    dr.appendChild(db);
    bx.appendChild(dr);
    /* 13 Nov — suara bot (TTS macOS). Halaman lokal karena `say`/`afplay`
       berjalan di Mac ini; situs publik tidak bisa menulis setelan ke mesin. */
    var tr = el("div", "snd-vrow");
    tr.appendChild(el("span", "snd-vlab", "Bot TTS"));
    var tb = el("button", "snd-dbtn", "🎙 Atur suara bot"); tb.type = "button";
    tb.title = "Buka halaman lokal untuk mendengar suara pria/wanita & atur volume";
    tb.addEventListener("click", function () {
      window.open("http://localhost:8767", "qkuk_tts", "noopener");
    });
    tr.appendChild(tb);
    bx.appendChild(tr);
    /* 15 Okt (bug blank): kotak panel pernah HILANG baris `ov.appendChild(bx)`
       — overlay muncul sebagai layar gelap kosong. Kini kotak dipasang
       sebelum overlay di-append ke body. */
    ov.appendChild(bx);
    document.body.appendChild(ov);
    function close() {
      ov.classList.add("out");
      setTimeout(function () { if (ov.parentNode) ov.parentNode.removeChild(ov); }, 200);
    }
    xc.addEventListener("click", close);
    ov.addEventListener("click", function (ev) { if (ev.target === ov) close(); });
    document.addEventListener("keydown", function esch(ev) {
      if (ev.key === "Escape" && ov.parentNode) { close(); document.removeEventListener("keydown", esch); }
    });
    grid.addEventListener("click", function (ev) {
      var b = ev.target.closest(".snd-opt"); if (!b) return;
      SIDX = parseInt(b.getAttribute("data-i"), 10) || 0;
      try { localStorage.setItem("qkuk_sound", SOUNDS[SIDX].id); } catch (e) {}
      grid.querySelectorAll(".snd-opt").forEach(function (x) { x.classList.remove("on"); });
      b.classList.add("on");
      sndIcon();
      ding();                                  // dengarkan contohnya langsung
    });
    sl.addEventListener("input", function () {
      VOL = parseInt(sl.value, 10) / 100;
      vv.textContent = sl.value + "%";
      try { localStorage.setItem("qkuk_vol", String(sl.value)); } catch (e) {}
    });
    sl.addEventListener("change", function () { ding(); });   // contoh volume baru
  }
  var sbtn = $("#sndset");
  if (sbtn) sbtn.addEventListener("click", buildSoundPanel);

  /* ══ NOTIFIKASI DESKTOP (Notification API) — saat tab TIDAK aktif ════
     Toast cuma terlihat kalau tab terminal sedang dibuka; begitu user
     pindah tab, notifikasi native OS yang mengambil alih: klik = fokuskan
     terminal + buka chart TradingView koin itu. Izin diminta lewat panel
     ⚙ (harus dari klik user — kebijakan browser). Preferensi tersimpan
     di localStorage perangkat; tanpa izin, perilaku lama tetap jalan. */
  var QKUK_ICON = "data:image/svg+xml," + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
    '<rect width="64" height="64" rx="14" fill="#0D1411"/>' +
    '<text x="32" y="44" font-family="monospace" font-size="32" font-weight="bold" fill="#D8C89A" text-anchor="middle">Q</text></svg>');
  var DESK = false;
  try { DESK = localStorage.getItem("qkuk_desk") === "1"; } catch (e) {}
  function deskReady() {
    return ("Notification" in window) && Notification.permission === "granted" && DESK;
  }
  /* 20 Okt — NOTIFIKASI PER ENGINE: BRICK/HARVEST/SWING/BASTION 4H.
     Default SEMUA ON; preferensi di localStorage "qkuk_nkanal" (JSON tf→0/1).
     Judul notifikasi memakai emoji engine = beda visual di lock screen. */
  var NN_ENG = { "csrs": "🚀 MACRO CS-RS", "rcl4h": "🧲 RECLAIM 4H", "apex4h": "⚡ APEX 4H", "ob": "🧱 BRICK", "2h": "🩸 HARVEST", "ob4h": "🏰 BASTION 4H", "ob1d": "🏛️ OB 1D", "ob2h": "⭐ SCALP 2H" };
  var NNOTE = {};
  try { NNOTE = JSON.parse(localStorage.getItem("qkuk_nkanal") || "{}") || {}; } catch (e) {}
  function nn(tf) { return NNOTE[tf] !== 0; }   // default ON dgn nn(tf)
  function deskNotify(kind, sym, tf, ts, dir) {
    if (!deskReady() || !document.hidden) return;   // tab aktif = toast cukup
    if (!nn(tf)) return;                            // 14 Okt: filter per engine
    notifKirim(kind, sym, tf, ts, dir);
  }
  /* 14 Okt — pengirim notifikasi dipisah dari deskNotify supaya tombol
     🧪 TEST bisa menembakkan notifikasi contoh kapan pun. */
  function notifKirim(kind, sym, tf, ts, dir) {
    var eng = NN_ENG[tf] || ("ENGINE " + (tf || "").toUpperCase());
    var judul = eng + " — SINYAL " + sym;
    var body = (dir === "long" || dir === "short" ? dir.toUpperCase() + " · " : "")
              + (tf || "").toUpperCase() + (ts ? " · " + ts : "")
              + " · klik untuk buka TradingView";
    notifikasiKirim(judul, { body: body, tag: "test-" + Date.now(), icon: QKUK_ICON,
                              badge: QKUK_ICON, renotify: true,
                              data: { url: tvUrl(sym, tf) } });
  }
  function notifikasiKirim(judul, opsi) {
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.controller) {
        navigator.serviceWorker.getRegistration().then(function (reg) {
          if (reg && reg.showNotification) reg.showNotification(judul, opsi);
          else baruNotif();
        }).catch(function () { baruNotif(); });
      } else baruNotif();
      function baruNotif() {
        var n = new Notification(judul, opsi);
        var u = opsi && opsi.data && opsi.data.url;
        n.onclick = function () {
          try { window.focus(); if (u) window.open(u, "_blank", "noopener"); } catch (e) {}
        };
        setTimeout(function () { try { n.close(); } catch (e) {} }, 9000);
      }
    } catch (e) {}
  }
  /* 14 Okt — tombol 🧪 TEST: menembakkan notifikasi contoh (HARVEST /
     BTCUSDT⚡TEST) SEKARANG juga, tanpa menunggu sinyal asli & tanpa
     syarat document.hidden — verifikasi langsung rantai PWA di
     perangkat (khusus iPhone: wajib via home screen, iOS 16.4+). */
  var TESTTF = "2h";
  function testNotify(tf) {
    if (!("Notification" in window)) { alert("Browser ini tidak punya Notification API."); return; }
    if (Notification.permission !== "granted") {
      Notification.requestPermission().then(function (s) {
        if (s === "granted") testNotify(tf);
        else alert("Izin notifikasi belum diberikan — ketuk 🔔 dulu.");
      });
      return;
    }
    TESTTF = tf || TESTTF;
    notifKirim("sinyal", "BTCUSDT\u26a1TEST", TESTTF, "sekarang", "long");
  }
  /* 13 Okt — PWA: daftarkan service worker + tombol langganan notifikasi watchlist.
     Beban zero-server: tanpa backend push, notifikasi dihosting dgn SW saat
     halaman (statusnya) terbuka di belakang.
    Admin dgn watchlist yang sering; user biasa aman (tidak apa intip). */
  function pwaInit(tbtnBar) {
    try {
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.register("sw.js").catch(function () {});
      }
    } catch (e) {}
    /* 14 Okt (permintaan user — iPhone): NOTIFIKASI WEB-PUSH DI iOS hanya
       jalan di PWA yang sudah ditambahkan ke Home Screen (Safari 16.4+).
       Safari tab biasa = tidak ada notifikasi, itu batasan Apple. Deteksi:
       iPhone && bukan standalone → banner sekali sehari mengajak install. */
    try {
      var iOS    = /iphone|ipad|ipod/i.test(navigator.userAgent);
      var alone  = window.navigator.standalone === true
                || window.matchMedia("(display-mode: standalone)").matches;
      if (iOS && !alone && !("Notification" in window && Notification.permission === "denied")) {
        var KEY = "qkuk_ios_hint";
        var last = 0;
        try { last = +(localStorage.getItem(KEY) || 0); } catch (e) {}
        if (Date.now() - last > 86400000) {
          setTimeout(function () {
            try { localStorage.setItem(KEY, String(Date.now())); } catch (e) {}
            toast("ios-hint", "iOS", "", "", "");
          }, 2500);
        }
      }
    } catch (e) {}
    try {
      var bar = document.querySelector(".bar-tools") || document.querySelector(".bar-in");
      if (!bar || document.getElementById("qk-notif-btn")) return;
      var b = el("button", "adm-gear ic-btn", ""); b.id = "qk-notif-btn"; b.type = "button";
      b.setAttribute("aria-label", "Notifikasi PWA");
      b.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>';
      b.title = "Aktifkan notifikasi watchlist/sinyal di latar (PWA)";
      function segar() {
        var st = Notification && Notification.permission;
        b.style.opacity = st === "granted" ? "1" : "0.55";
      }
      b.addEventListener("click", function () {
        if (!("Notification" in window)) { alert("Browser tidak mendukung Notification."); return; }
        if (Notification.permission === "denied") { b.title = "Notifikasi diblokir — buka izin situs di pengaturan browser"; return; }
        if (Notification.permission === "granted") {
          /* 15 Okt (keluhan user: bell terasa blank) — saat sudah granted,
             klik bell dulu secangkir bukti notifikasi, bukan jadi tidak beraksi. */
          notifikasiKirim("Qkuk Terminal",
            { body: "Izin notifikasi SUDAH aktif. Coba tombol Tes Notifikasi untuk cek lock screen.",
              icon: QKUK_ICON, badge: QKUK_ICON, tag: "bell-ok-" + Date.now() });
          return;
        }
        Notification.requestPermission().then(function (s) { segar(); });
      });
      bar.appendChild(b); segar();
      /* 14 Okt — tombol test notifikasi: menembakkan notifikasi contoh sekarang
         juga (HARVEST/BTCUSDT⚡TEST) — verifikasi langsung rantai PWA di
         perangkat tanpa menunggu sinyal asli. Di iOS wajib via home screen. */
      var tb = el("button", "adm-gear ic-btn", ""); tb.id = "qk-test-btn"; tb.type = "button";
      tb.setAttribute("aria-label", "Tes notifikasi perangkat");
      tb.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2v7.31L4.6 18.6A2 2 0 0 0 6.32 21.5h11.36a2 2 0 0 0 1.72-2.9L14 9.31V2"/><path d="M8.5 2h7"/><path d="M7 16h10"/></svg>';
      tb.title = "Tes notifikasi di perangkat ini (HARVEST/BTCUSDT contoh)";
      tb.addEventListener("click", function () { testNotify("2h"); });
      bar.appendChild(tb);
    } catch (e) {}
  }
  /* ═══════════════════════════════════════════════════════════════════
     20 Sep — LIVE PICKS ADMIN: ambil koin + koreksi + resolve manual
     ════════════════════════════════════════════════════════════════════
     Admin menandai koin yang benar-benar diambil di tabel Watchlist /
     Signals, mengoreksi arah (harusnya long/short), mengisi hasil naik/
     turun berapa %, dan menandai win/loss. Tersimpan ke picks.json di
     repo Pages lewat GitHub Contents API — token PAT disimpan LOKAL di
     browser admin (localStorage), tidak pernah dikirim ke mana pun
     selain api.github.com. Semua pengunjung mewarisi hasilnya, dan
     section "Picked by you" menampilkan WINRATE LIVE dari resolve ini
     — bukan backtest. */
  var TXTDB_ID = "qkuk-53bc732eb802f8c087142876"; // penyimpanan cloud live picks (textdb.dev)
  var PICKS = {};
  /* 11 Okt — DUA ADMIN (permintaan user): Qkuk + Admin2 (Gerry). Username
     disimpan DENGAN BESAR-KECIL persis apa adanya, tapi pencocokan login
     TIDAK PEDULI besar-kecil (jaga-jaga ketik "admin2"). Di kode hanya
     SHA-256 dari "username:password" — tidak ada kredensial mentah. Nama
     panggung ("Qkuk"/"Gerry") dipakai sbg penanda di pick, bubbles,
     live score & kotak analisis — KONSTAN, tidak boleh diganti. */
  /* 19 Nov — admin Qkuk sempat tidak bisa login: hash di cloud (hasil
     "ganti password") menang atas hash bawaan, dan password lamanya tak bisa
     dibaca kembali (hash satu arah). Sekarang SEMUA hash yang sah diterima:
     hash cloud, hash per-akun, dan hash bawaan di kode ini — jadi password
     lama tetap berlaku dan password tetap yang baru juga bisa dipakai.
     Password bawaan baru disimpan sebagai PBKDF2-SHA256 (600k iterasi),
     bukan teks. */
  var ADMINS = {
    "admin":  { who: "Qkuk",  hash: "pbkdf2$600000$6f14ea982b16087b6d83d6ef098020e0$7fa1fad14fa9d599d61ae06265a8d9d7c13067236637f4dc1ef65d6438e91751" },
    "Qkuk":   { who: "Qkuk",  creator: true, hash: "pbkdf2$600000$fa68b3ecd77df34cee89a2a5b8506773$43b792f25d89bf2c383ccd064ff3f758f0afdba0e7d4248fb19c6a3107026879" },
    "Admin2": { who: "Gerry", hash: "b12039778e31e421be674d6b5f02b126b95f5fcd7fd506b142a56062bbf3e313" }
  };
  /* 26 Sep — CHECKLIST ALASAN AMBIL POSISI: setiap pick bisa dicatat alasannya
     (struktur/setup yang bikin admin ambil posisi) beserta TIMEFRAME masing2
     alasan. Label KONSTAN — jangan diubah, dipakai sbg kunci agregasi kotak
     analisis winrate & popup detail. Pick lama tanpa "alasan" tetap tampil
     normal (semua pembacaan undefined-safe). */
  /* limit upload gambar per pick (kvota user) — di-crop di sisi server cloud */
  var IMG_MAX = 4;
  var ALASAN = ["BOS", "EMA20-atas", "EMA20-bawah", "EMA200-atas", "EMA200-bawah",
                 "MSS", "FVG", "IFVG", "INDUCEMENT", "MACD", "OB", "Buyer", "Seller",
                 "SuperTrend-Buy", "SuperTrend-Sell"];
  var ALASAN_NAMA = { "EMA20-atas": "EMA20 di atas", "EMA20-bawah": "EMA20 di bawah",
                       "EMA200-atas": "EMA200 di atas", "EMA200-bawah": "EMA200 di bawah",
                       "INDUCEMENT": "Inducement", "MACD": "MACD", "OB": "OB (Order Block)", "BOS": "BOS",
                       "MSS": "MSS", "FVG": "FVG", "IFVG": "IFVG",
                       "Buyer": "List Buyer",
                       "Seller": "List Seller",
                       "SuperTrend-Buy": "SuperTrend Buy", "SuperTrend-Sell": "SuperTrend Sell" };
  /* 16 Okt (permintaan user): timeframe 2h masuk daftar lagi (kanal 2h hidup
     balik s/d klasemen fair-share) + alasan List Buyer/Seller baru. */
  var TF_OPTS = ["1m", "5m", "15m", "30m", "1h", "2h", "4h", "1D"];  /* 2 Okt dulu 2h/4h dibgt; kini 2h kembali, 4h ikut utk alasan swing */
  function alasanNama(a) { return ALASAN_NAMA[a] || a; }
  /* 27 Sep — SATU alasan bisa dipilih di BANYAK timeframe (mis. MSS 1h + MSS 30m
     + MSS 5m dalam satu pick). Format baru: p.alasan = [{a:"MSS",tf:"1h"}, …].
     Format lama {label: tf} (26 Sep) tetap terbaca lewat alasanPairs. */
  function alasanPairs(p) {
    if (!p || !p.alasan) return [];
    var out = [], seen = {};
    if (Array.isArray(p.alasan)) {
      p.alasan.forEach(function (x) {
        if (x && x.a && x.tf && !seen[x.a + "|" + x.tf]) {
          seen[x.a + "|" + x.tf] = 1; out.push({ a: x.a, tf: x.tf });
        }
      });
    } else {
      Object.keys(p.alasan).forEach(function (a) {
        if (p.alasan[a] && !seen[a + "|" + p.alasan[a]]) {
          seen[a + "|" + p.alasan[a]] = 1; out.push({ a: a, tf: p.alasan[a] });
        }
      });
    }
    return out;
  }
  function alasanList(p) {   // daftar "ALASAN tf" — pemakai lama tetap jalan
    return alasanPairs(p).map(function (x) { return x.a + " " + x.tf; });
  }
  function alasanStr(p) { return alasanList(p).join(", "); }
  var AUTH = { user: "admin", hash: ADMINS["admin"].hash };
  function sha256hex(s) {
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))
      .then(function (buf) {
        return Array.prototype.map.call(new Uint8Array(buf), function (b) {
          return ("0" + b.toString(16)).slice(-2);
        }).join("");
      });
  }
  /* 14 Nov — hash password naik dari SHA-256 tanpa salt ke PBKDF2-SHA256
     (600.000 iterasi, salt acak 16 byte). Format tersimpan:
       pbkdf2$<iterasi>$<salt-hex>$<hash-hex>
     Hash lama (SHA-256 hex) tetap bisa dipakai login, lalu OTOMATIS
     dinaikkan ke PBKDF2 saat login berhasil — tidak ada admin yang terkunci.
     Batasnya jujur: verifikasi masih di browser, jadi ini memperlambat
     brute-force offline, bukan menggantikan autentikasi server. */
  var PBKDF2_ITER = 600000;
  function hexDari(buf) {
    return Array.prototype.map.call(new Uint8Array(buf), function (b) {
      return ("0" + b.toString(16)).slice(-2);
    }).join("");
  }
  function bufDariHex(h) {
    var n = String(h || "").length / 2, u = new Uint8Array(n);
    for (var i = 0; i < n; i++) u[i] = parseInt(String(h).substr(i * 2, 2), 16);
    return u;
  }
  function samaHex(a, b) {
    if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
    var d = 0;
    for (var i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return d === 0;
  }
  function pbkdf2hex(acct, pass, saltHex, iter) {
    var enc = new TextEncoder().encode(acct + ":" + pass);
    return crypto.subtle.importKey("raw", enc, { name: "PBKDF2" }, false, ["deriveBits"])
      .then(function (k) {
        return crypto.subtle.deriveBits(
          { name: "PBKDF2", salt: bufDariHex(saltHex), iterations: iter, hash: "SHA-256" },
          k, 256);
      })
      .then(hexDari);
  }
  function hashPassword(acct, pass) {
    var salt = crypto.getRandomValues(new Uint8Array(16));
    var sh = hexDari(salt.buffer);
    return pbkdf2hex(acct, pass, sh, PBKDF2_ITER).then(function (h) {
      return "pbkdf2$" + PBKDF2_ITER + "$" + sh + "$" + h;
    });
  }
  function cekPassword(acct, pass, stored) {
    stored = String(stored || "");
    var m = /^pbkdf2\$(\d+)\$([0-9a-f]+)\$([0-9a-f]+)$/.exec(stored);
    if (m) {
      return pbkdf2hex(acct, pass, m[2], parseInt(m[1], 10))
        .then(function (h) { return samaHex(h, m[3]); });
    }
    return sha256hex(acct + ":" + pass).then(function (h) { return samaHex(h, stored); });
  }
  function cekAkun(u, p) {
    var keys = Object.keys(ADMINS), i = 0;
    function next() {
      if (i >= keys.length) return Promise.resolve(null);
      var k = keys[i++];
      if (k.toLowerCase() !== String(u || "").toLowerCase()) return next();
      var list = $hashList(k), j = 0;
      function coba() {
        if (j >= list.length) return next();
        return cekPassword(k, p, list[j++]).then(function (ok) { return ok ? k : coba(); });
      }
      return coba();
    }
    return next();
  }
  function naikkanHash(acct, pass) {
    if (/^pbkdf2\$/.test(String($hashOke(acct) || ""))) return Promise.resolve(false);
    return hashPassword(acct, pass).then(function (h) {
      AUTH_HASHES[acct] = h;
      if (acct === AUTH.user) AUTHCLOUD = h;
      return true;
    });
  }
  /* 21 Sep — penyimpanan sesi tahan-banting: kalau sessionStorage diblokir
     (WebView in-app, mode privat ketat, cookie pihak-ketiga off), login tetap
     TERSIMPAN di memori — menu edit admin tidak hilang lagi di device itu. */
  var SS = (function () {
    var mem = {};
    function ok() { try { var k = "__qk"; sessionStorage.setItem(k, "1"); sessionStorage.removeItem(k); return true; } catch (e) { return false; } }
    var good = ok();
    return {
      get: function (k) { if (good) { try { return sessionStorage.getItem(k); } catch (e) {} } return mem.hasOwnProperty(k) ? mem[k] : null; },
      set: function (k, v) { mem[k] = v; if (good) { try { sessionStorage.setItem(k, v); } catch (e) {} } },
      del: function (k) { delete mem[k]; if (good) { try { sessionStorage.removeItem(k); } catch (e) {} } }
    };
  })();
  function isLogged() { return SS.get("qkuk_admin_ok") === "1"; }
  function isAdmin() { return isLogged(); }
  /* 11 Okt — identitas admin aktif ("Qkuk" / "Gerry"). Disimpan di
     sessionStorage saat login; gagal ? fallback Qkuk (sesi lama sebelum
     fitur ini). Pick menyimpan nama ini sbg `by`, jadi live score,
     bubbles & riwayat tahu TANGAN SIAPA. */
  function meAdmin() {
    var a = SS.get("qkuk_admin_who");
    return a === "Qkuk" || a === "Gerry" ? a : "Qkuk";
  }
  function restoreWho() { if (!SS.get("qkuk_admin_who")) SS.set("qkuk_admin_who", "Qkuk"); }
  restoreWho();
  var PLOG = [];          // riwayat semua aksi admin (ambil/koreksi/hapus)
  /* 16 Okt — kunci pick punya DUA bentuk (bukti live score tak pernah
     menghitung pick Gerry: parser lama melirik [2] sbg ts, padahal di
     kunci 5-bagian [2] = jenis):
       4-bagian: '2h|sig|2026-10-09 13:00|OPGUSDT'        → [tf, jenis, ts, sym]
       5-bagian: 'Gerry|ob|sig|2026-10-08 15:04|JTOUSDT'  → [admin, tf, jenis, ts, sym]
     Satu pintu kpOf() dipakai SEMUA parser — admin lamanya tak lagi lenyap
     dr klasemen/riwayat/kurva. */
  function kpOf(k) {
    var kp = String(k || "").split("|");
    var five = kp.length >= 5;
    return { admin: five ? (kp[0] || null) : null,
             tf: five ? (kp[1] || "") : (kp[0] || ""),
             jenis: five ? (kp[2] || "") : (kp[1] || ""),
             ts: five ? (kp[3] || "") : (kp[2] || ""),
             sym: five ? (kp[4] || "") : (kp[3] || "") };
  }
  var AUTHCLOUD = null;   // hash password Qkuk hasil "ganti password" (dari cloud)
  var AUTH_HASHES = {};   // 11 Okt — hash per-akun dari cloud {"admin":…, "Admin2":…} (hasil ganti password)
  /* hash efektif akun k: hasil "ganti password" di cloud (jika ada),
     kalau tidak pakai bawaan di kode. */
  /* 11 Nov — BUG LOGIN ADMIN: sesudah "ganti password", hash baru hanya
     tersimpan di cloud sebagai `auth.hash` (AUTHCLOUD) + `hashes`. Kalau
     `hashes` hilang (pernah tertimpa klien lain), AUTH_HASHES kosong dan
     login tetap membandingkan dgn hash BAWAAN di kode → password baru selalu
     ditolak, isAdmin() selalu false, semua tombol "ambil"/koreksi di Signals
     lenyap. Kini hash cloud ikut dihormati utk akun utama. */
  function $hashOke(k) {
    if (AUTH_HASHES[k]) return AUTH_HASHES[k];
    if (k === AUTH.user && AUTHCLOUD) return AUTHCLOUD;
    return ADMINS[k].hash;
  }
  /* 19 Nov — daftar hash yang DITERIMA untuk satu akun (cloud, per-akun,
     bawaan kode). Dulu hanya satu yang dipakai, jadi begitu cloud menyimpan
     hash lain, password lama langsung ditolak tanpa jalan pulih. */
  function $hashList(k) {
    var out = [];
    function add(h) { if (h && typeof h === "string" && out.indexOf(h) === -1) out.push(h); }
    add(AUTH_HASHES[k]);
    if (k === AUTH.user) add(AUTHCLOUD);
    if (ADMINS[k]) add(ADMINS[k].hash);
    return out;
  }
  function curHash() { return AUTHCLOUD || AUTH.hash; }
  function wibStr(iso) {
    if (!iso) return "—";
    var d = new Date(new Date(iso).getTime() + 7 * 3600e3);
    var B = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];
    return ("0" + d.getUTCDate()).slice(-2) + " " + B[d.getUTCMonth()] + " "
      + ("0" + d.getUTCHours()).slice(-2) + ":" + ("0" + d.getUTCMinutes()).slice(-2) + " WIB";
  }
  function wibDate(iso) {
    var d = new Date(new Date(iso).getTime() + 7 * 3600e3);
    return d.getUTCFullYear() + "-" + ("0" + (d.getUTCMonth() + 1)).slice(-2) + "-" + ("0" + d.getUTCDate()).slice(-2);
  }
  function plogAdd(act, key, p, r) {
    var kp = kpOf(key);                        // 16 Okt: kunci 5-bagian ikut benar
    PLOG.unshift({ t: new Date().toISOString(), act: act,
      sym: (r && r.sym) || kp.sym || "", tf: kp.tf || "", jenis: kp.jenis || "",
      dir0: (r && r.dir) || null, side: p ? (p.side || null) : null,
      pct: hasPct(p && p.pct) ? p.pct : null, win: p ? p.win : null,
      who: act && p && p.by ? p.by : meAdmin(),
      pickKey: key || null,
      imgN: p && Array.isArray(p.imgs) ? p.imgs.length : 0,
      note: p && p.note ? p.note : null });
    if (PLOG.length > 2000) PLOG.length = 2000;   // dulu 200 — riwayat harian cepat terpotong
  }
  /* 13 Okt — LIGHTBOX GAMBAR: klik gambar di popup detail / live pick
     = tampil SUPER JELAS menutupi layar (resolusi penuh, format apa pun
     data-URL/browser bisa baca). Dulu window.open(dataURL) diblokir
     Chrome → tab blank; kini modal di halaman yang sama. Tombol "buka
     tab" memakai blob URL yang diizinkan browser. */
  function lightboxImg(src) {
    var lb = el("div", "lbx");
    var bar = el("div", "lbx-bar");
    var bOpen = el("button", "hh-fchip lbx-open", "⤢ buka tab baru (ukuran penuh)"); bOpen.type = "button";
    var bX = el("button", "lbx-x", "×"); bX.type = "button";
    bar.appendChild(bOpen); bar.appendChild(bX);
    var im = document.createElement("img"); im.src = src; im.alt = "gambar chart";
    lb.appendChild(bar); lb.appendChild(im);
    lb.appendChild(el("div", "lbx-cap", "klik area gelap untuk menutup · scroll/geser untuk melihat detail"));
    function tutup() { if (lb.parentNode) lb.parentNode.removeChild(lb); }
    function bukaTab() {
      try {
        var pcs = String(src).split(","), mime = (/:(.*?);/.exec(pcs[0]) || [, "image/png"])[1];
        var bin = atob(pcs[1] || ""), n = bin.length, arr = new Uint8Array(n);
        while (n--) arr[n] = bin.charCodeAt(n);
        window.open(URL.createObjectURL(new Blob([arr], { type: mime || "image/png" })), "_blank");
      } catch (e2) { try { window.open(src, "_blank"); } catch (e3) {} }
    }
    bOpen.addEventListener("click", bukaTab);
    bX.addEventListener("click", tutup);
    lb.addEventListener("click", function (ev) {
      if (ev.target === lb || ev.target === im) tutup();
    });
    document.body.appendChild(lb);
    return lb;
  }
  /* popup DETAIL ALASAN — baca-saja, terlihat admin & pengunjung.
     27 Sep desain baru: pill arah/hasil + chip alasan×TF (satu alasan bisa
     punya beberapa chip TF). */
  function openAlasan(tf, jenis, r, p) {
    try {
    var box = el("div", "alview2");
    box.appendChild(admHead("Detail ambil posisi", (r.sym || "").replace(/USDT$/, "") + " · "
      + tf.toUpperCase() + " · " + (jenis === "sig" ? "sinyal" : jenis === "watch" ? "watchlist" : jenis)));
    var side = p.side || p.dir0 || r.dir || "—";
    var meta = el("div", "almeta2");
    meta.appendChild(el("span", "alpill " + (side === "long" ? "up" : "dn"),
      (side === "long" ? "▲ " : "▼ ") + side.toUpperCase()));
    meta.appendChild(el("span", "alpill " + (p.win === 1 ? "win" : p.win === 0 ? "loss" : "open"),
      p.win === 1 ? "WIN" : p.win === 0 ? "LOSS" : "OPEN"));
    /* 11 Okt — status pick dgn nama admin di popup dua-duanya */
    var STT = { menunggu: "MENUNGGU", entry: "AMBIL POSISI", tp: "TAKE PROFIT" };
    meta.appendChild(el("span", "alpill stat",
      (STT[p.status] || "MENUNGGU") + " · oleh " + (p.by || "admin")));
    /* fix 27 Sep: pct pick open = null → sebelumnya crash toFixed di sini */
    if (hasPct(p.pct))
      meta.appendChild(el("span", "alpct2 " + (p.pct > 0 ? "pos" : p.pct < 0 ? "neg" : "mut"),
        sgn(p.pct, 1) + "%"));
    meta.appendChild(el("span", "alwhen", wibStr(p.ts)));
    box.appendChild(meta);
    var pairs = alasanPairs(p);
    box.appendChild(el("div", "al-sect", "alasan mengambil posisi"));
    if (!pairs.length) {
      box.appendChild(el("div", "al-none", "belum ada alasan tercatat — pick lama sebelum fitur checklist"));
    } else {
      var chips = el("div", "al-chips");
      pairs.forEach(function (x) {
        var c = el("span", "al-chip");
        c.appendChild(el("b", null, alasanNama(x.a)));
        c.appendChild(el("i", "al-chip-tf", x.tf));
        chips.appendChild(c);
      });
      box.appendChild(chips);
    }
    if (p.note) box.appendChild(el("div", "alnote", p.note));
    /* 11 Okt — inducement + gambar: alasan lengkap kenapa posisi diambil */
    if (p.inducement) {
      box.appendChild(el("div", "al-sect", "inducement"));
      box.appendChild(el("div", "alnote", p.inducement));
    }
    var IMGList = (p.imgs || []).filter(function (d) { return typeof d === "string" && d.indexOf("data:image") === 0; });
    if (IMGList.length) {
      box.appendChild(el("div", "al-sect", "gambar chart saat ambil posisi"));
      var g = el("div", "pimg-grid view");
      IMGList.forEach(function (d) {
        var it = el("div", "pimg-it");
        var im = document.createElement("img"); im.src = d; im.alt = "gambar chart";
        im.addEventListener("click", function () { lightboxImg(d); });
        im.title = "klik untuk perbesar (tampil full layar)";
        it.appendChild(im); g.appendChild(it);
      });
      box.appendChild(g);
    }
    box.appendChild(el("div", "alfoot", "dicatat " + (p.by || "admin") + " · " + wibDate(p.ts)));
    admShow(box);
    } catch (err) { admFallback(err); }
  }
  /* 26 Sep — KOTAK ANALISIS: kombinasi alasan+TF dgn winrate live TERBAIK.
     Hitung dari picks resolved (win 1/0) via liveRows, per-alasan & per-pasangan
     (dua alasan pada pick yg sama). n minimal (MIN_AL_N) utk hindari derau;
     kalau belum ada yg lolos ambang, tampilkan "menunggu data" + tips.
     Dipanggil dari applyPicks → ikut segar tiap picks cloud berubah. */
  var MIN_AL_N = 3;
  /* ring glow singkat saat komposisi #1 BERUBAH (nama/winrate/jumlah pick):
     kotak analisis menyala mint 3.2 dtk supaya admin langsung sadar komposisi
     terbaik sudah lain sebelum ambil posisi. Render pertama & render ulang
     biasa (data sama) TIDAK menyala. */
  var AN_LAST_TOP = "";
  function anGlow(host) {
    host.classList.remove("an-glow");
    void host.offsetWidth;   // paksa reflow — animasi bisa diputar ulang
    host.classList.add("an-glow");
    clearTimeout(anGlow._t);
    anGlow._t = setTimeout(function () { host.classList.remove("an-glow"); }, 3200);
  }
  var AN_LAST_POS = {};
  function comboStats() {
    var c = {};
    function add(nama, win) {
      var e = c[nama];
      if (!e) { e = c[nama] = { n: 0, w: 0 }; }
      e.n++; if (win === 1) e.w++;
    }
    ord().forEach(function (tf) {
      ["pantau", "sinyal"].forEach(function (jenis) {
        liveRows(tf, jenis).forEach(function (r) {
          var p = r.apick; if (!p || (p.win !== 1 && p.win !== 0)) return;
          var L = alasanList(p);   // ["MSS 1h", "MSS 30m", …] — dari alasanPairs
          if (!L.length) return;
          L.forEach(function (x) { add(x, p.win); });
          for (var i = 0; i < L.length; i++)
            for (var j = i + 1; j < L.length; j++) add(L[i] + " + " + L[j], p.win);
        });
      });
    });
    return Object.keys(c).map(function (k) {
      var e = c[k]; return { nama: k, n: e.n, wr: e.w / e.n * 100 };
    });
  }
  function kotakAnalisis() {
    var host = document.getElementById("analisa-box");
    if (!host) return;
    host.innerHTML = "";
    var stats = comboStats().filter(function (s) { return s.n >= MIN_AL_N; });
    var chips = el("div", "an-chips");
    if (!stats.length) {
      chips.appendChild(el("span", "an-empty",
        "belum ada kombinasi alasan dgn cukup data (min " + MIN_AL_N
        + " pick resolved per kombinasi) — centang alasan & TF saat menekan \"ambil\", lalu resolve win/loss-nya"));
      host.appendChild(chips);
      if (AN_LAST_TOP) anGlow(host);   // #1 hilang semua — tetap layak disorot
      AN_LAST_TOP = ""; AN_LAST_POS = {};
      return;
    }
    stats.sort(function (a, b) { return (b.wr - a.wr) || (b.n - a.n); });
    var top = stats.slice(0, 3);
    var kTop = top[0].nama + "|" + top[0].wr.toFixed(0) + "|" + top[0].n;
    if (AN_LAST_TOP && AN_LAST_TOP !== kTop) anGlow(host);   // komposisi #1 berubah
    AN_LAST_TOP = kTop;
    top.forEach(function (s, i) {
      var chip = el("div", "an-chip" + (i === 0 ? " best" : ""));
      /* 15 Okt — chip #2/#3 dgn ring redup saat posisinya berubah antar render
         (nama yang tadinya #2 naik ke #1 dsb). Pembanding: posisi nama di top
         sebelumnya; pemain baru di #2/#3 juga berkedip redup karena merebut
         kursi pemain lama. Data render ulang tanpa perubahan = tidak menyala. */
      if (i > 0) {
        var posLama = AN_LAST_POS[s.nama];
        var pindah = posLama !== undefined && posLama !== i;
        /* pemain baru di #2/#3: berkedip redup bila slot itu sebelumnya diisi
           nama lain (merebut kursi pemain lama). Render pertama = tenang. */
        if (posLama === undefined) {
          var lama = null;
          for (var k3 in AN_LAST_POS) {
            if (AN_LAST_POS[k3] !== i) continue;
            lama = k3; break;
          }
          if (lama !== null) pindah = true;
        }
        if (pindah) {
          chip.classList.add("an-swap");
          setTimeout(function (c) {
            return function () { c.classList.remove("an-swap"); };
          }(chip), 2600);
        }
      }
      chip.title = "Klik untuk lihat " + s.n + " pick yang membentuk winrate " + s.nama;
      chip.addEventListener("click", function () { openKombo(s.nama); });   // drill-down pembentuk winrate
      chip.appendChild(el("span", "an-rank", i === 0 ? "#1" : "#" + (i + 1)));
      chip.appendChild(el("b", "an-nama", s.nama));
      chip.appendChild(el("span", "an-wr " + (s.wr >= 50 ? "pos" : "neg"), s.wr.toFixed(0) + "%"));
      chip.appendChild(el("span", "an-n", s.n + " pick"));
      chips.appendChild(chip);
    });
    AN_LAST_POS = {};   // rekam posisi top render ini — pembanding render berikutnya
    top.forEach(function (s, i) { AN_LAST_POS[s.nama] = i; });
    host.appendChild(chips);
    /* 11 Okt — TEKNIK-vs-TEKNIK Qkuk vs Gerry (permintaan user): winrate
       per alasan/teknik DIPECAH per admin; teknik dgn sampel cukup kedua
       sisi dinyatakan TEGAS siapa yang lebih akurat. Menang siapa-siapa
       yang pick sesuai teknik itu — kotak akurasi kolektif tidak berubah. */
    var teknik = {}, order = [];
    ord().forEach(function (tf) {
      ["pantau", "sinyal"].forEach(function (jenis) {
        liveRows(tf, jenis).forEach(function (r) {
          var p = r.apick; if (!p || (p.win !== 1 && p.win !== 0)) return;
          alasanList(p).forEach(function (x) {
            var e = teknik[x] || (teknik[x] = { Qkuk: [0, 0], Gerry: [0, 0] });
            var who = p.by === "Gerry" ? "Gerry" : "Qkuk";   // pick lama tanpa "by" = Qkuk
            e[who][0]++; if (p.win === 1) e[who][1]++;
            if (order.indexOf(x) < 0) order.push(x);
          });
        });
      });
    });
    var duo = order.filter(function (t) { return teknik[t].Qkuk[0] >= 2 && teknik[t].Gerry[0] >= 2; });
    if (duo.length) {
      var w2 = el("div", "an-duel");
      w2.appendChild(el("div", "an-duel-h", "teknik-vs-teknik \u2014 Qkuk vs Gerry (live resolve, min 2 pick per sisi)"));
      var tb = el("table", "an-t");
      var th = el("tr");
      ["teknik", "Qkuk wr", "Gerry wr", "lebih akurat"].forEach(function (x) { th.appendChild(el("th", null, x)); });
      var thead = el("thead"); thead.appendChild(th); tb.appendChild(thead);
      var tby = el("tbody");
      duo.sort(function (a, b) {
        var qa = teknik[a].Qkuk[1] / teknik[a].Qkuk[0], ga = teknik[a].Gerry[1] / teknik[a].Gerry[0];
        var qb = teknik[b].Qkuk[1] / teknik[b].Qkuk[0], gb = teknik[b].Gerry[1] / teknik[b].Gerry[0];
        return (qb - gb) - (qa - ga);
      }).forEach(function (t) {
        var e = teknik[t], tr = el("tr");
        tr.appendChild(el("td", null, alasanNama(t)));
        [[e.Qkuk, "qkuk"], [e.Gerry, "gerry"]].forEach(function (c) {
          var wr = c[0][1] / c[0][0] * 100;
          var tdW = el("td", "an-c " + (wr >= 50 ? "pos" : "neg"),
            wr.toFixed(0) + "% (" + c[0][1] + "W/" + (c[0][0] - c[0][1]) + "L)");
          tr.appendChild(tdW);
        });
        var qwr = e.Qkuk[1] / e.Qkuk[0] * 100, gwr = e.Gerry[1] / e.Gerry[0] * 100;
        var verdict = qwr === gwr ? "IMBANG"
          : qwr > gwr ? "QKUK ✓" : "GERRY ✓";
        tr.appendChild(el("td", "an-v " + (qwr === gwr ? "mut" : qwr > gwr ? "qq" : "gg"), verdict));
        tby.appendChild(tr);
      });
      tb.appendChild(tby); w2.appendChild(tb);
      w2.appendChild(el("div", "an-tip",
        "angka = winrate live masing-masing admin pada pick yang memakai teknik itu. "
        + "Kolom kanan menyatakan tegas siapa yang lebih akurat saat ini — berubah otomatis tiap resolve baru."));
      host.appendChild(w2);
    }
    var tip = el("div", "an-tip");
    tip.appendChild(el("b", null, "sebelum ambil posisi, ceklis: "));
    tip.appendChild(el("span", null,
      top[0].nama + " — komposisi dgn winrate live tertinggi saat ini ("
      + top[0].wr.toFixed(0) + "% dari " + top[0].n + " pick resolved). "
      + "Pastikan alasan & timeframe-nya tercentang di popup ambil; winrate ini berubah otomatis saat resolve admin diperbarui. "
      + "Klik chip kombinasi untuk melihat daftar pick pembentuknya."));
    host.appendChild(tip);
  }
  /* 16 Okt — DRILL-DOWN KOMBINASI: klik chip di kotak analisis membuka popup
     daftar pick yang membentuk winrate kombinasi itu. Sumber = PICKS (sama
     dgn sumber comboStats: hanya pick resolved win 1/0), dipasangkan lewat
     alasanList penuh — kombinasi "MSS 1h + FVG 15m" hanya menghitung pick
     yang memakai SEMUA pasangan itu. Klik baris → popup detail ambil posisi
     yang sudah ada (openAlasan), konsisten dgn alur di watchlist. */
  function openKombo(nama) {
    try {
      /* nama = pasangan-pasangan "ALASAN tf" dijool " + " — diurai balik dgn
         pemisahan di spasi TERAKHIR (nama alasan tak punya spasi: BOS, MSS,
         EMA20-atas, SuperTrend-Buy, …). */
      var pairs = nama.split(" + ").map(function (x) {
        var i = x.lastIndexOf(" ");
        return { a: x.slice(0, i), tf: x.slice(i + 1) };
      });
      /* sumber = liveRows per engine — SAMA dgn comboStats, supaya isi popup
         kongruen dgn angka pada chip. Jangan iterasi mentah PICKS: baris dgn
         kunci non-standar bisa masuk dan membuat jumlahnya beda. */
      var rows = [];
      ord().forEach(function (tf) {
        ["pantau", "sinyal"].forEach(function (jenis) {
          var rseg = jenis === "pantau" ? "watch" : "sig";   // utk label popup (watchlist/sinyal)
          liveRows(tf, jenis).forEach(function (r) {
            var p = r.apick; if (!p || (p.win !== 1 && p.win !== 0)) return;
            var have = {};
            alasanList(p).forEach(function (a) { have[a] = 1; });
            for (var i = 0; i < pairs.length; i++) if (!have[pairs[i].a + " " + pairs[i].tf]) return;
            rows.push({ tf: tf, rseg: rseg, sym: r.sym || "", p: p });
          });
        });
      });
      var W = rows.filter(function (r) { return r.p.win === 1; }).length;
      var box = el("div", "alview2");
      box.appendChild(admHead("Pick pembentuk kombinasi", nama));
      if (!rows.length) {
        box.appendChild(el("div", "alnote", "belum ada pick resolved yang memakai kombinasi ini."));
      } else {
        var wr = W / rows.length * 100;   // pasti kongruen dgn chip — sumber sama
        var meta = el("div", "almeta2");
        meta.appendChild(el("span", "alpill " + (wr >= 50 ? "up" : "dn"),
          wr.toFixed(0) + "% winrate · " + W + "W/" + (rows.length - W) + "L"));
        meta.appendChild(el("span", "alwhen", rows.length + " pick"));
        box.appendChild(meta);
        box.appendChild(el("div", "al-sect", "klik baris untuk detail ambil posisi"));
        var list = el("div", "ko-rows");
        rows.sort(function (a, b) { return ((b.p.ts || "").localeCompare(a.p.ts || "")); });
        rows.forEach(function (r) {
          var side = (r.p.side || r.p.dir0 || "").toLowerCase();
          var row = el("div", "ko-row");
          row.title = "detail ambil posisi " + (r.sym || "").replace(/USDT$/, "");
          row.appendChild(el("span", "ko-time", wibStr(r.p.ts)));
          row.appendChild(el("b", "ko-sym", (r.sym || "\u2014").replace(/USDT$/, "")));
          if (side)
            row.appendChild(el("span", "alpill " + (side === "long" ? "up" : "dn"), (side === "long" ? "\u25b2 " : "\u25bc ") + side.toUpperCase()));
          row.appendChild(el("span", "alpill " + (r.p.win === 1 ? "win" : "loss"), r.p.win === 1 ? "WIN" : "LOSS"));
          if (hasPct(r.p.pct))
            row.appendChild(el("b", "ko-pct " + (r.p.pct > 0 ? "pos" : r.p.pct < 0 ? "neg" : "mut"), sgn(r.p.pct, 1) + "%"));
          row.appendChild(el("span", "ko-by", "oleh " + (r.p.by || "admin") + " \u00b7 " + r.tf.toUpperCase()));
          row.addEventListener("click", function () {
            openAlasan(r.tf, r.rseg, { sym: r.sym, dir: side || null, ts: r.p.ts }, r.p);
          });
          list.appendChild(row);
        });
        box.appendChild(list);
      }
      admShow(box);
    } catch (err) { admFallback(err); }
  }
  function pickKey(tf, jenis, r) { return tf + "|" + jenis + "|" + (r.ts || "") + "|" + (r.sym || ""); }
  /* ── 11 Okt — LIVE SCORE / KLASMEN ADMIN (permintaan user, paling atas) ──
     Winrate per admin (Qkuk vs Gerry) dari resolve live, PERIODE BULAN
     BERJALAN — otomatis reset tiap akhir bulan karena agregasi difilter
     ke bulan ini, bukan dihapus dari sumber. Kolom: jumlah trade (tertutup),
     win, lose, winrate, net R (hasil % + fallback ±1R saat pct kosong).
     Barisan atas = total dua admin. */
  /* 16 Okt (permintaan user: "kemarin Gerry sudah isi namun tidak masuk
     live score") — klasemen kini MENGHITUNG pick yang admin ambil walau
     belum resolve: tampil sbg "terbuka". WR & net R TETAP hanya dari
     pick resolve (win 0/1) — sama dgn blok digest live_stats.py. */
  function bulanScoreRows(bln) {
    var out = { Qkuk: { ambil: 0, buka: 0, selesai: 0, win: 0, R: 0 },
                Gerry: { ambil: 0, buka: 0, selesai: 0, win: 0, R: 0 } };
    Object.keys(PICKS).forEach(function (k) {
      var p = PICKS[k];
      if (!p) return;
      if (kpOf(k).ts.slice(0, 7) !== bln) return;
      var who = (p.by || kpOf(k).admin) === "Gerry" ? "Gerry" : "Qkuk";
      var e = out[who]; e.ambil++;
      if (p.win !== 1 && p.win !== 0) { e.buka++; return; }   // terbuka: dihitung, belum dinilai
      e.selesai++; if (p.win === 1) e.win++;
      var pct = hasPct(p.pct) ? p.pct             /* 13 Okt: untung/rugi nett, tanpa flip short */
                : (p.win === 1 ? 1 : -1);                        // fallback ±1R
      e.R += pct;
    });
    return out;
  }
  var LSV_BULAN = null;   // null = bulan berjalan
  function lamaScoreRows() {
    var d = new Date(); d.setMonth(d.getMonth() - 1);
    return bulanScoreRows(d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2));
  }
  function tblLine(w, e) {
    return "<b>" + w + "</b> " + e.ambil + " trade" + (e.buka ? " (terbuka " + e.buka + ")" : "") + " · "
         + e.win + "W/" + (e.selesai - e.win) + "L · WR "
         + (e.selesai ? (e.win / e.selesai * 100).toFixed(0) + "%" : "—")
         + " · " + sgn(e.R, 2) + "R";
  }
  function liveScore(bln) {
    var host = document.getElementById("livescore");
    if (!host) {
      host = el("div", "card ls-card"); host.id = "livescore";
    }
    host.innerHTML = "";
    if (bln === undefined) bln = LSV_BULAN;
    var bulanSekarang = wibDate(new Date().toISOString()).slice(0, 7);
    if (!bln) bln = bulanSekarang;
    var h = el("div", "card-h");
    h.appendChild(el("h3", null, "Live score admin \u2014 klasemen bulan (reset otomatis tiap akhir bulan)"));
    /* 13 Okt — dropdown bulan (permintaan user): performa per bulan bisa
       ditinjau kapan pun — total trade/WR/net R dihitung ulang untuk bulan
       yang dipilih, DATA TIDAK PERNAH DIHAPUS. Amunisi = union bulan yang
       punya pick resolved. */
    var bulans = {};
    Object.keys(PICKS).forEach(function (k) {
      var p = PICKS[k];
      if (!p || (p.win !== 1 && p.win !== 0)) return;
      var b = kpOf(k).ts.slice(0, 7);             // 16 Okt: kunci 5-bagian ikut
      if (/^\d{4}-\d{2}$/.test(b)) bulans[b] = 1;
    });
    var ops = Object.keys(bulans).sort().reverse();
    if (ops.indexOf(bulanSekarang) < 0) ops.unshift(bulanSekarang);
    var sel = el("select", "lg lg-sel"); sel.title = "pilih bulan klasemen";
    ops.forEach(function (b) {
      var op = el("option"); op.value = b; op.textContent = b; sel.appendChild(op);
    });
    sel.value = bln; if (sel.value !== bln) sel.value = bulanSekarang;
    sel.addEventListener("change", function () { LSV_BULAN = sel.value; liveScoreMount(); });
    h.appendChild(sel);
    host.appendChild(h);
    var d = bulanScoreRows(bln);
    var tot = { ambil: 0, buka: 0, selesai: 0, win: 0, R: 0 };
    ["Qkuk", "Gerry"].forEach(function (w) {
      ["ambil", "buka", "selesai", "win", "R"].forEach(function (f) { tot[f] += d[w][f]; });
    });
    var rows = el("div", "rows");
    function baris(l, v, cls, sub) {
      var x = el("div", "row");
      x.appendChild(el("span", "l", l)); x.appendChild(el("span", "d"));
      var vs = el("span", "v " + (cls || ""), v);
      if (sub) vs.title = sub;
      x.appendChild(vs); rows.appendChild(x);
    }
    if (!tot.ambil) {
      baris("total", "belum ada trade bulan ini", "mut");
      baris("Qkuk · Gerry", "0 · 0", "mut");
    } else {
      if (tot.buka) {
        baris("total trade", tot.ambil + " (terbuka " + tot.buka + ") · win " + tot.win
              + " · lose " + (tot.selesai - tot.win), "");
      } else {
        baris("total trade", tot.ambil + " · win " + tot.win + " · lose " + (tot.selesai - tot.win), "");
      }
      if (tot.selesai) {
        var wr = tot.win / tot.selesai * 100;
        baris("total winrate", wr.toFixed(1) + "%", wr >= 50 ? "pos" : "neg");
      } else { baris("total winrate", "—", "mut"); }
      baris("total net R", sgn(tot.R, 2) + "R", tot.R > 0 ? "pos" : tot.R < 0 ? "neg" : "mut");
    }
    host.appendChild(rows);
    var grid = el("div", "ls-grid");
    ["Qkuk", "Gerry"].forEach(function (w) {
      var e = d[w], c = el("div", "ch ls-kartu " + (w === "Gerry" ? "gerry" : "qkuk"));
      var hh = el("div", "ch-h");
      hh.appendChild(el("span", "ch-n", w));
      hh.appendChild(el("span", "ch-tf", w === "Gerry" ? "Admin2" : "Admin"));
      c.appendChild(hh);
      var rw = el("div", "rows");
      function rr(a, b, cls) { var x2 = el("div", "row"); x2.appendChild(el("span", "l", a));
        x2.appendChild(el("span", "d")); x2.appendChild(el("span", "v " + (cls || ""), b)); rw.appendChild(x2); }
      if (!e.ambil) {
        rr("trade bulan ini", "belum ada", "mut");
      } else {
        /* 16 Okt — pick yang baru diambil & belum resolve TETAP tampil
           (dulu lenyap → user tahu "sudah isi" tapi live score kosong). */
        rr("jumlah trade", e.ambil + (e.buka ? " (terbuka " + e.buka + ")" : ""));
        rr("win · lose", e.win + " · " + (e.selesai - e.win), "mut");
        if (e.selesai) {
          var wrw = e.win / e.selesai * 100;
          rr("winrate", wrw.toFixed(1) + "%", wrw >= 50 ? "pos" : "neg");
        }
        rr("net R", sgn(e.R, 2) + "R", e.R > 0 ? "pos" : e.R < 0 ? "neg" : "mut");
      }
      c.appendChild(rw); grid.appendChild(c);
    });
    host.appendChild(grid);
    /* 12 Okt — prioritas-4: baris arsip bulan lalu (per admin + total) */
    var lam = (bln !== bulanSekarang)
      ? { Qkuk: { ambil:0, buka:0, selesai:0, win:0, R:0 }, Gerry: { ambil:0, buka:0, selesai:0, win:0, R:0 } }
      : lamaScoreRows();
    if (lam.Qkuk.ambil || lam.Gerry.ambil) {
      var barL = el("div", "ls-lama");
      function selL(w, e) { return tblLine(w, e); }
      barL.appendChild(el("span", "ls-lama-judul", "bulan lalu:"));
      barL.appendChild(el("span", null, tblLine("total", {
        ambil: lam.Qkuk.ambil + lam.Gerry.ambil, buka: lam.Qkuk.buka + lam.Gerry.buka,
        selesai: lam.Qkuk.selesai + lam.Gerry.selesai,
        win: lam.Qkuk.win + lam.Gerry.win, R: lam.Qkuk.R + lam.Gerry.R })));
      barL.appendChild(el("span", null, tblLine("Qkuk", lam.Qkuk)));
      barL.appendChild(el("span", null, tblLine("Gerry", lam.Gerry)));
      host.appendChild(barL);
    }
    host.appendChild(el("div", "cap",
      "WR & net R dari resolve admin (open dihitung terbuka, belum dinilai)."));
    return host;
  }
  function liveScoreMount() {
    var card = liveScore();
    var wrap = document.querySelector(".wrap");
    if (!wrap) return;
    if (card.parentNode !== wrap) wrap.insertBefore(card, wrap.firstChild);   // PALING ATAS
  }
  /* 23 Sep — SUMBER BARIS LIVE: jendela DATA.live + pick tersimpan.
     Baris engine tua tergeser rotasi CSV sehingga tak lagi muncul di
     data.json — dulu agregat winrate hanya menghitung baris jendela,
     jadi resolve berhari-hari lalu "hilang". Kini setiap pick yang
     tersimpan di cloud tetap dihitung walau barisnya sudah keluar
     jendela (metadata minimal direkonstruksi dari kunci pick). */
  function liveRows(tf, jenis) {
    var out = ((DATA.live[tf] || {})[jenis] || []).slice();   // salinan — JANGAN ubah DATA
    /* segmen kunci pick: "pantau"→"watch", "sinyal"→"sig" (pickKey lama) */
    var seg = jenis === "pantau" ? "watch" : jenis === "sinyal" ? "sig" : jenis;
    Object.keys(PICKS).forEach(function (k) {
      var kp = k.split("|");
      var kp = kpOf(k);
      if (kp.tf !== tf || kp.jenis !== seg) return;
      var p = PICKS[k]; if (!p) return;
      for (var i = 0; i < out.length; i++) {
        if (out[i].ts === kp.ts && out[i].sym === kp.sym) return;   // sudah ada di jendela
      }
      out.push({ ts: kp.ts || "", sym: kp.sym || "", dir: p.side || p.dir0 || null, apick: p });
    });
    return out;
  }
  function b64(s) { return btoa(unescape(encodeURIComponent(s))); }
  function loadPicks() {
    /* dua sumber digabung: picks.json di repo + cloud (mode login). Cloud menang. */
    var got = 0, done = false, repo = {}, repoLog = [], cloud = {}, cloudLog = [];
    function tick() {
      if (done) return;
      if (++got < 2) return;
      done = true;
      PICKS = Object.assign({}, repo, cloud);
      /* 2 Okt — RESET ANALISA (permintaan user): hanya pick bertanggal >=
         2 Okt 2026 WIB yang dipakai. Pick lama tidak dihapus dari sumber —
         cuma dibuang di sini, jadi SEMUA statistik (kanal, heatmap jam,
         equity, riwayat) otomatis mulai dari nol tanpa sentuhan lain. */
      (function () {
        var RST = "2026-10-02";
        function _wibd(t) {
          var d = new Date(t);
          if (isNaN(d)) return "";
          return new Date(d.getTime() + 7 * 3600000).toISOString().slice(0, 10);
        }
        Object.keys(PICKS).forEach(function (k) {
          var p = PICKS[k];
          if (!p || _wibd(p.ts) < RST) delete PICKS[k];
        });
      })();
      PLOG = cloudLog.length ? cloudLog : repoLog;
      /* 12 Okt — prioritas-3: SNAPSHOT LOKAL PICKS. Cloud textdb.dev satu
         payload; kalau salah hapus/timpa, tidak ada undo. Setiap muatan
         cloud yang berbeda dri sebelumnya disimpan ke localStorage (versi
         terakhir + versi harian) — recovery bencana, bukan sinkronisasi:
         admin bisa mengekspor kembali dari konsol. ≤ ~200 KB supaya tenang. */
      (function () {
        try {
          var blob = JSON.stringify({ picks: PICKS, log: PLOG });
          if (blob.length > 600000) return;   // jangan tumbuh tak terkendali
          var lama = localStorage.getItem("qkuk_snap_last") || "";
          if (blob !== lama) {
            localStorage.setItem("qkuk_snap_last", blob);
            localStorage.setItem("qkuk_snap_" + wibDate(new Date().toISOString()), blob);
          }
          var KUNCI = [];
          for (var i = 0; i < 14; i++) {
            var d = new Date(Date.now() - i * 864e5);
            KUNCI.push("qkuk_snap_" + d.getFullYear() + "-" + ("0" + (d.getMonth()+1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2));
          }
          Object.keys(localStorage).forEach(function (k) {
            if (k.indexOf("qkuk_snap_") === 0 && KUNCI.indexOf(k) < 0 && k !== "qkuk_snap_last") localStorage.removeItem(k);
          });
        } catch (e) {}
      })();
      /* riwayat kosong padahal ada pick? (mis. log tertimpa) — rekonstruksi
         dari pick itu sendiri supaya tabel riwayat tidak pernah blank */
      if (!PLOG.length && Object.keys(PICKS).length) {
        PLOG = Object.keys(PICKS).map(function (k) {
          var kp = kpOf(k), p = PICKS[k] || {};   // 16 Okt: kunci 5-bagian ikut
          return { t: p.ts || kp.ts || "", act: "ambil", sym: kp.sym || "", tf: kp.tf || "",
            jenis: kp.jenis || "", dir0: null, side: p.side || null,
            pct: (typeof p.pct === "number") ? p.pct : null,
            win: (p.win === 0 || p.win === 1) ? p.win : null, note: p.note || null };
        }).sort(function (a, b) { return (b.t || "").localeCompare(a.t || ""); });
      }
      applyPicks();
    }
    /* 21 Sep — timeout 8 dtk: kalau satu sumber menggantung (jaringan yang
       memblokir textdb.dev/picks.json), jangan biarkan tombol admin tidak
       pernah terpasang — pakai apa yang sudah ada. */
    setTimeout(function () { tick(); tick(); }, 8000);
    fetch("picks.json?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : {}; })
      .then(function (j) { repo = (j && j.picks) || {}; repoLog = (j && j.log) || []; tick(); })
      .catch(function () { tick(); });
    fetch("https://textdb.dev/api/data/" + TXTDB_ID + "?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { return r.ok ? r.text() : ""; })
      .then(function (t) {
        var j = null; try { j = JSON.parse(t); } catch (e) {}
        if (j && typeof j.value === "string") { try { j = JSON.parse(j.value); } catch (e) {} }
        var picksMasuk = (j && j.picks) || {}, logMasuk = (j && j.log) || [];
        if (j && j.auth && j.auth.hash) AUTHCLOUD = j.auth.hash;
        if (j && j.hashes && typeof j.hashes === "object") AUTH_HASHES = j.hashes;  // 11 Okt — hash per-akun
        /* 14 Nov — FAIL-CLOSED: payload dengan tanda tangan yang TIDAK cocok
           tidak lagi cuma diberi peringatan; isinya DIBUANG dan pick repo
           dipakai. Payload tanpa tanda tangan (format lama) tetap diterima
           agar data lama tidak hilang. Ini bukan gembok kriptografis —
           kunci tanda tangan masih publik — tapi mencegah tulisan asing
           yang tidak mengikuti skema langsung tampil sebagai pick admin. */
        sigSah(j).then(function (sah) {
          if (sah === false) {
            cloud = {}; cloudLog = [];
            var ada = document.getElementById("qk-err");
            if (ada) {
              ada.textContent = "\u26a0 picks cloud DITOLAK: tanda tangan tidak cocok (" + (j.sigBy || "?") + "). Yang ditampilkan hanya pick resmi dari repo.";
              ada.style.display = "block";
            }
          } else {
            cloud = picksMasuk; cloudLog = logMasuk;
          }
          tick();
        }).catch(function () { cloud = {}; cloudLog = []; tick(); });
      })
      .catch(function () { tick(); });
  }
  function applyPicks() {
    if (_MODE_CUR === "creator") return;
    if (!DATA || !DATA.live) return;
    ord().forEach(function (tf) {
      (DATA.live[tf].pantau || []).forEach(function (r) {
        r.apick = PICKS[pickKey(tf, "watch", r)] || null;
      });
      (DATA.live[tf].sinyal || []).forEach(function (r) {
        r.apick = PICKS[pickKey(tf, "sig", r)] || null;
      });
    });
    rerenderTables(); liveStats();
    bbPickedSync(); bbPickedMark();   // bintang & garis emas bubble ikut picks terbaru
    /* 22 Nov (permintaan user) — bagian live score/pick admin sudah dihapus
       dari situs (kotak analisis, grafik live resolve, leaderboard, riwayat
       koreksi). Tinggal tabel & simulasi what-if yang bersumber dari engine. */
    whatif();
  }
  /* simpan picks — hanya lewat cloud (textdb.dev); wajib login admin.
     Jalur GitHub dihapus (token repot & rawan salah scope). */
  /* 12 Okt — prioritas-1b: SATU BERSIH-BERSIH gambar pick lama. Pick yang
     sudah resolved (win/loss) DAN lebih tua dari 21 hari tidak butuh
     gambarnya lagi di cloud — popup detail tetap menarik catatannya.
     Dipanggil saat setiap SAVE, cuma aktif setelah login admin. */
  function cairicitGambar() {
    if (!isLogged()) return 0;
    var batas = Date.now() - 60 * 864e5, pgalak = 0;   // 13 Okt: 21 hr → 60 hr (gambar bulan berjalan + bulan lalu tetap tampil)
    Object.keys(PICKS).forEach(function (k) {
      var p = PICKS[k];
      if (!p || !Array.isArray(p.imgs) || !p.imgs.length) return;
      if ((p.win !== 0 && p.win !== 1) || !p.ts || (new Date(p.ts).getTime() || 0) > batas) return;
      p.imgs = []; pgalak++;
    });
    return pgalak;
  }
  /* 12 Okt — prioritas-2: TAMBAHAN tanda tangan ringan. textdb.dev tidak
     bisa di-autentikasi, tapi payload kini membawa sig = SHA-256 dari
     "qkuk-tulisan|<pick key terakhir>|<jumlah pick>|<timestamp hari WIB>"
     plus identitas admin pembuatnya. Kode tidak bisa mencegah penulisan
     asing (limit textdb), TAPI browser pembaca bisa MENGALERT isi yang
     tanda tangannya tak cocok (dipaksa ditulis dari luar) — tamu tak
     teralert bila sudah terbiasa. Ini pengaman ringan, bukan gembok. */
  /* 14 Nov — tanda tangan v2: isi picks+log, BUKAN tanggal. Tanda tangan lama
     memakai tanggal WIB sehingga otomatis "tidak cocok" sehari kemudian —
     verifikasi jadi tidak berguna. v2 stabil lintas hari; payload lama tetap
     diperiksa dengan mencari tanggal tulisnya (0..400 hari ke belakang). */
  function stableStr(o) {
    if (o === null || typeof o !== "object") return JSON.stringify(o);
    if (Array.isArray(o)) return "[" + o.map(stableStr).join(",") + "]";
    return "{" + Object.keys(o).sort().map(function (k) {
      return JSON.stringify(k) + ":" + stableStr(o[k]);
    }).join(",") + "}";
  }
  function sigMateri(picks, log, by) {
    return sha256hex("qkuk-tulisan2|" + by + "|" + stableStr(picks || {}) + "|" + stableStr(log || []));
  }
  function sigAdmin() {
    return sigMateri(PICKS, PLOG, meAdmin()).then(function (h) { return "v2:" + h; });
  }
  function sigSah(j) {
    if (!j || !j.sig) return Promise.resolve(null);       // belum ditandatangani
    var sig = String(j.sig), by = j.sigBy || "Qkuk";
    if (sig.indexOf("v2:") === 0) {
      return sigMateri(j.picks || {}, j.log || [], by)
        .then(function (h) { return samaHex("v2:" + h, sig); });
    }
    var keys = Object.keys(j.picks || {}).sort();
    var akhir = keys.length ? keys[keys.length - 1] : "-";
    var hari = [];
    for (var i = 0; i < 400; i++)
      hari.push(wibDate(new Date(Date.now() - i * 864e5).toISOString()));
    return Promise.all(hari.map(function (d) {
      return sha256hex("qkuk-tulisan|" + akhir + "|" + keys.length + "|" + d + "|" + by);
    })).then(function (hs) {
      for (var k = 0; k < hs.length; k++) if (samaHex(hs[k], sig)) return true;
      return false;
    });
  }
  function cloudWrite() {
    cairicitGambar();
    /* 14 Nov — tanda tangan dihitung dari payload GABUNGAN yang benar-benar
       ditulis (picks2/plog2), bukan PICKS lokal. Kalau menandatangani PICKS
       lokal saja, setiap save yang menggabungkan pick admin lain akan gagal
       verifikasi saat dibaca (fail-closed → pick baru ikut ditolak). */
    {
      /* 13 Okt — LINDUNGI DATA (akar masalah "kemarin ngisi malah ilang"):
         textdb.dev = satu slot last-write-wins — klien dgn salinan lama yang
         menyimpan menimpa SELURUH payload. Sekarang SEBELUM menulis: ambil
         payload yang ada, GABUNGKAN (pick key sama → versi baru menang;
         log digabung, duplikat dibuang, urut terbaru), baru tulis.
         Pick/log dari admin lain tidak pernah musnah lagi. */
      return fetch("https://textdb.dev/api/data/" + TXTDB_ID + "?t=" + Date.now(), { cache: "no-store" })
        .then(function (r) { return r.ok ? r.text() : ""; })
        .catch(function () { return ""; })
        .then(function (t) {
          var lamas = null, kosong = !t || !String(t).trim();
          try {
            var env = JSON.parse(t);
            var j = typeof (env && env.value) === "string" ? JSON.parse(env.value) : null;
            if (j && j.picks && typeof j.picks === "object") lamas = j;
          } catch (e) {}
          /* 11 Nov — GEMBOK ANTI-TIMPANG: dulu, bila baca cloud gagal/timeout,
             `lamas` null → tulisan baru = PICKS lokal saja, dan `hashes`/`auth`
             ditulis ulang dari cache kosong → hash password per-akun MUSNAH
             (itu sebabnya cloud sekarang `hashes: null`). Kalau payload ada
             tapi tak terbaca, BATALKAN penyimpanan: lebih baik gagal terang-
             terangan daripada menghapus data admin lain. */
          if (!kosong && !lamas)
            throw new Error("cloud tidak terbaca — penyimpanan dibatalkan agar data lama tidak tertimpa");
          var picks2 = Object.assign({}, (lamas && lamas.picks) || {}, PICKS);
          var kd = function (e) { return (e.t || "") + "|" + (e.act || "") + "|" + (e.jenis || "") + "|" + (e.sym || "") + "|" + (e.win == null ? "" : e.win); };
          var kunci = {}, plog2 = [];
          PLOG.forEach(function (e) { var k2 = kd(e); if (!kunci[k2]) { kunci[k2] = 1; plog2.push(e); } });
          ((lamas && Array.isArray(lamas.log)) ? lamas.log : []).forEach(function (e) {
            var k2 = kd(e); if (!kunci[k2]) { kunci[k2] = 1; plog2.push(e); }
          });
          plog2.sort(function (a, b) { return String(b.t || "").localeCompare(String(a.t || "")); });
          var hashes2 = Object.assign({}, (lamas && lamas.hashes) || {}, AUTH_HASHES || {});
          return sigMateri(picks2, plog2, meAdmin()).then(function (sig) {
            return fetch("https://textdb.dev/api/data/" + TXTDB_ID, {
              method: "POST", headers: { "Content-Type": "text/plain" },
              body: JSON.stringify({ __id: TXTDB_ID, value: JSON.stringify({
                picks: picks2, log: plog2,
                auth: (AUTHCLOUD || AUTH_HASHES[AUTH.user]) ? { user: AUTH.user, hash: AUTHCLOUD || AUTH_HASHES[AUTH.user] } : (lamas && lamas.auth) || null,
                hashes: Object.keys(hashes2).length ? hashes2 : null,
                sig: "v2:" + sig, sigBy: meAdmin() }) })
            }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); });
          });
        });
    }
  }
  function savePicks(st, done) {
    if (!isLogged()) { openAdmin(); return; }
    st.textContent = "menyimpan…";
    cloudWrite()
      .then(function () {
        st.textContent = "tersimpan ✓ (live seketika)";
        if (done) done();
      })
      .catch(function (e) {
        /* 27 Sep — pesan jelas: kenapa gagal, pick BELUM tersimpan, dan
           tombol COBA LAGI dgn satu klik (dulu cuma teks, admin harus
           buka-tutup popup utk mengulang). */
        var m = (e && e.message) || String(e);
        var net = m.indexOf("Failed to fetch") >= 0 || m.indexOf("NetworkError") >= 0;
        st.innerHTML = "";
        var sp = el("span", "sv-msg " + (net ? "warn" : "neg"),
          net ? "gagal: jaringan memblokir textdb.dev (VPN/DNS/ISP?) — pick BELUM tersimpan."
              : "gagal: server textdb.dev bermasalah (" + m + ") — pick BELUM tersimpan.");
        var b = el("button", "sv-retry", "coba lagi");
        b.type = "button";
        b.addEventListener("click", function () { savePicks(st, done); });
        st.appendChild(sp); st.appendChild(b);
      });
  }
  /* 21 Sep — jaring pengaman modal: kalau ada error apa pun saat membangun
     form edit, JANGAN diam-diam blank — tampilkan modal darurat bergaya
     inline (bebas CSS eksternal) yang memuat pesan errornya. */
  function admFallback(err) {
    try { if (window.console) console.error("openResolve:", err); } catch (e) {}
    var m = document.getElementById("adm-modal");
    if (!m) {
      m = document.createElement("div"); m.id = "adm-modal";
      document.body.appendChild(m);
    }
    m.style.cssText = "position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(4,7,6,.8);display:flex;"
      + "align-items:center;justify-content:center;z-index:9999;padding:16px";
    var b = document.createElement("div");
    b.style.cssText = "background:#101614;border:1px solid #2a3532;border-radius:10px;"
      + "padding:18px;width:min(430px,94vw);color:#e8efe9;font:12.5px/1.6 monospace";
    b.innerHTML = "<b>Form edit gagal dibuka.</b><br><br>Pesan error "
      + "(kirim ini bila masih bermasalah):<br><code style='color:#ffb4ab;word-break:break-all'></code>"
      + "<br><button type='button' style='margin-top:12px;padding:8px 14px;border-radius:6px;"
      + "border:1px solid #2a3532;background:#18201c;color:#e8efe9;cursor:pointer'>tutup</button>";
    b.querySelector("code").textContent = String((err && (err.stack || err.message)) || err).slice(0, 400);
    b.querySelector("button").onclick = function () { m.style.display = "none"; };
    m.innerHTML = ""; m.appendChild(b);
  }
  function admShow(inner) {
    var m = document.getElementById("adm-modal");
    if (!m) {
      m = el("div", "adm-modal"); m.id = "adm-modal";
      m.appendChild(el("div", "adm-box"));
      document.body.appendChild(m);
      m.addEventListener("click", function (ev) {
        if (ev.target === m) { m.classList.remove("in"); m.style.display = "none"; }
      });
    }
    var box = m.querySelector(".adm-box");
    if (!box) { box = el("div", "adm-box"); m.appendChild(box); }
    box.innerHTML = "";
    box.appendChild(inner);
    m.classList.add("in");
    m.style.display = "flex";
  }
  function admClose() { var m = document.getElementById("adm-modal");
    if (m) { m.classList.remove("in"); m.style.display = "none"; } }
  function admHead(title, sub) {
    var h = el("div", "adm-h");
    h.appendChild(el("b", null, title));
    if (sub) h.appendChild(el("span", "adm-sub", sub));
    var x = el("button", "adm-x", "\u00d7"); x.type = "button";
    x.addEventListener("click", admClose); h.appendChild(x);
    return h;
  }
  function openResolve(tf, jenis, r, p) {
    if (!isAdmin()) { openAdmin(); return; }
    try {
    var key = pickKey(tf, jenis, r), box = el("div");
    box.appendChild(admHead("Live pick \u2014 " + (r.sym || "").replace(/USDT$/, ""),
      tf.toUpperCase() + " \u00b7 " + jenis + " \u00b7 " + (r.ts || "")));
    var sideSel = el("select", "adm-in");
    [["", "arah: ikut engine (" + r.dir + ")"], ["long", "koreksi: LONG"], ["short", "koreksi: SHORT"]]
      .forEach(function (o) { var op = el("option", null, o[1]); op.value = o[0]; sideSel.appendChild(op); });
    if (p && p.side) sideSel.value = p.side;
    var pctIn = el("input", "adm-in"); pctIn.type = "number"; pctIn.step = "0.01";
    pctIn.placeholder = "hasil: untung/rugi berapa % (mis. 8 = untung, -2.4 = rugi)";
    if (p && hasPct(p.pct)) pctIn.value = p.pct;
    var winSel = el("select", "adm-in");
    [["", "hasil: masih open / belum ditentukan"], ["win", "hasil: WIN"], ["loss", "hasil: LOSS"]]
      .forEach(function (o) { var op = el("option", null, o[1]); op.value = o[0]; winSel.appendChild(op); });
    if (p && p.win === 1) winSel.value = "win"; else if (p && p.win === 0) winSel.value = "loss";
    /* 13 Okt — HASIL & % KONSISTEN: admin mengisi untung/rugi %, win/loss
       mengikuti otomatis (POSITIF = PROFIT, NEGATIF = LOSS — tanpa dibalik
       untuk short; dulu dibalik → “WR 100% tapi net R minus”). */
    function sinkronWin() {
      var pv = parseFloat(pctIn.value);
      if (isNaN(pv)) return;
      if (pv > 0) winSel.value = "win";
      else if (pv < 0) winSel.value = "loss";
      if (winSel.parentNode) {
        var hint = winSel.parentNode.querySelector(".sv-msg.winhint");
        if (!hint) {
          hint = el("span", "sv-msg winhint");
          winSel.parentNode.insertBefore(hint, winSel.nextSibling);
        }
        hint.textContent = "hasil win/loss mengikuti % × arah — pilih manual di dropdown bila memang beda maksud";
      }
    }
    pctIn.addEventListener("input", sinkronWin);
    var noteIn = el("input", "adm-in"); noteIn.type = "text";
    noteIn.placeholder = "catatan (alasan koreksi, dll)";
    if (p && p.note) noteIn.value = p.note;
    /* 11 Okt — STATUS PICK (permintaan user): menunggu / ambil posisi /
       take profit. Pick lama tanpa status = "menunggu" default tampilan,
       tak apa: pembacaan undefined-safe. */
    var stSel = el("select", "adm-in");
    [["menunggu", "status: MENUNGGU (menunggu konfirmasi / belum entry)"],
     ["entry", "status: AMBIL POSISI (posisi sudah dibuka)"],
     ["tp", "status: TAKE PROFIT (target tercapai / posisi ditutup)"]]
      .forEach(function (o) { var op = el("option", null, o[1]); op.value = o[0]; stSel.appendChild(op); });
    stSel.value = p && p.status ? p.status : "menunggu";
    /* 11 Okt — INDUCEMENT: teks setup inducement terpisah dari checklist
       alasan (user minta field khusus di Live Pick). */
    var inducIn = el("input", "adm-in"); inducIn.type = "text";
    inducIn.placeholder = "inducement (z yang tersapu / level likuiditas…, kosong bila tidak ada)";
    if (p && p.inducement) inducIn.value = p.inducement;
    /* 11 Okt — UPLOAD GAMBAR maks 4 (kvota user). Gambar kini "difor-entity"
       ke data URL — sekaligus gambar berpindah bersama pick ke cloud, dan
       riwayat koreksi tetap bisa membukanya berbulan-bulan kemudian. */
    var imgWrap = el("div", "al-wrap");
    imgWrap.appendChild(el("div", "al-hdr", "gambar chart (maks " + IMG_MAX + ") — lihat riwayat koreksi: kenapa posisi diambil"));
    var imgs = [];
    ((p && p.imgs) || []).forEach(function (d) { if (typeof d === "string" && imgs.length < IMG_MAX) imgs.push(d); });
    var imgGrid = el("div", "pimg-grid");
    function renderImgs() {
      imgGrid.innerHTML = "";
      imgs.forEach(function (d, i) {
        var it = el("div", "pimg-it");
        var im = document.createElement("img"); im.src = d; im.alt = "pick " + (i + 1);
        im.title = "klik perbesar (full layar)";
        im.style.cursor = "zoom-in";
        im.addEventListener("click", function () { lightboxImg(d); });
        it.appendChild(im);
        var x = el("button", "pimg-x", "\u00d7"); x.type = "button";
        x.title = "buang gambar ini";
        x.addEventListener("click", function () { imgs.splice(i, 1); renderImgs(); });
        it.appendChild(x);
        imgGrid.appendChild(it);
      });
      up.style.display = imgs.length >= IMG_MAX ? "none" : "";
    }
    var up = el("input", "adm-in pimg-in"); up.type = "file";
    up.accept = "image/*"; up.multiple = false;
    /* 12 Okt — KOMPRES OTOMATIS (prioritas-1): screenshot chart mentah bisa
       2-4 MB; 4 gambar = ~13 MB per pick, dan SEMUA pengunjung mengunduh
       picks cloud tiap 60 detik. Kini setiap gambar dilewatkan canvas:
       sisi terpanjang dipangkas ke 800px, hasil diekspor JPEG q0.62 →
       umumnya 100-250 KB per gambar — ~10× lebih kecil tanpa
       kehilangan keterbacaan chart). PNG dgn transparansi tetap jadi JPEG
       (latar hitam) — chart TradingView tidak punya transparansi, aman. */
    function kompresGambar(file, cb) {
      var rd = new FileReader();
      rd.onload = function () {
        var im = new Image();
        im.onload = function () {
          try {
            var MAXS = 800, w = im.naturalWidth, h = im.naturalHeight;
            var sk = Math.min(1, MAXS / Math.max(w, h));
            var cv = document.createElement("canvas");
            cv.width = Math.max(1, Math.round(w * sk));
            cv.height = Math.max(1, Math.round(h * sk));
            var cx = cv.getContext("2d");
            cx.fillStyle = "#000"; cx.fillRect(0, 0, cv.width, cv.height);
            cx.drawImage(im, 0, 0, cv.width, cv.height);
            cb(cv.toDataURL("image/jpeg", 0.62));
          } catch (err) { cb(null, "gambar gagal diproses: " + (err.message || err)); }
        };
        im.onerror = function () { cb(null, "bukan gambar yang bisa dibaca browser."); };
        im.src = String(rd.result || "");
      };
      rd.onerror = function () { cb(null, "file gagal dibaca."); };
      rd.readAsDataURL(file);
    }
    up.addEventListener("change", function () {
      var f = up.files && up.files[0]; up.value = "";
      if (!f) return;
      if (imgs.length >= IMG_MAX) { alert("maksimal " + IMG_MAX + " gambar per pick."); return; }
      if (f.size > 25 * 1024 * 1024) { alert("file terlalu besar (" + (f.size / 1048576).toFixed(1) + " MB) — bukan screenshot chart."); return; }
      var st0 = el("span", "sv-msg warn", "mengompres…");
      imgWrap.appendChild(st0);
      kompresGambar(f, function (d, err) {
        if (st0.parentNode) st0.parentNode.removeChild(st0);
        if (err) { alert(err); return; }
        if (!d) return;
        imgs.push(d); renderImgs();
      });
    });
    renderImgs(); imgWrap.appendChild(up); imgWrap.appendChild(imgGrid);
    /* 27 Sep — checklist v2: SATU alasan bisa dipilih di BANYAK timeframe
       (mis. MSS 1h + MSS 30m + MSS 5m). TF kini chip multi-pilih per alasan;
       tersimpan sbg array [{a, tf}, …]. Prefill dari pick lama tetap jalan. */
    var alWrap = el("div", "al-wrap");
    alWrap.appendChild(el("div", "al-hdr",
      "alasan mengambil posisi — centang, lalu klik timeframe (boleh lebih dari satu)"));
    var alState = {};
    alasanPairs(p).forEach(function (x) {
      (alState[x.a] = alState[x.a] || []).push(x.tf);
    });
    ALASAN.forEach(function (a) {
      var line = el("div", "al-line");
      var cb = el("input", "al-cb"); cb.type = "checkbox"; cb.value = a;
      cb.id = "al-" + a; cb.checked = !!alState[a];
      var lb = el("label", "al-lb", alasanNama(a)); lb.htmlFor = cb.id;
      var tfs = el("div", "al-tfs");
      var def = a.indexOf("Super") === 0 || a.indexOf("EMA") === 0 ? "1h" : "15m";
      TF_OPTS.forEach(function (t) {
        var ch = el("button", "al-tfchip" + (t === def ? " on" : ""), t);
        ch.type = "button"; ch.dataset.tf = t;
        ch.addEventListener("click", function () { ch.classList.toggle("on"); });
        tfs.appendChild(ch);
      });
      if (alState[a])   // prefill: hanya TF yang tersimpan yang ON
        tfs.querySelectorAll(".al-tfchip").forEach(function (ch) {
          ch.classList.toggle("on", alState[a].indexOf(ch.dataset.tf) >= 0);
        });
      function sync() { tfs.style.display = cb.checked ? "" : "none"; }
      cb.addEventListener("change", sync); sync();
      line.appendChild(cb); line.appendChild(lb); line.appendChild(tfs);
      alWrap.appendChild(line);
    });
    var st = el("div", "adm-status");
    var row = el("div", "adm-row");
    var save = el("button", "adm-save", p ? "update pick" : "ambil & simpan"); save.type = "button";
    var cancel = el("button", "adm-cancel", "batal"); cancel.type = "button";
    row.appendChild(save); row.appendChild(cancel);
    if (p) { var del = el("button", "adm-del", "hapus pick"); del.type = "button";
      row.insertBefore(del, cancel);
      del.addEventListener("click", function () {
        delete PICKS[key]; plogAdd("hapus", key, p, r);
        savePicks(st, function () { applyPicks(); admClose(); });
      });
    }
    box.appendChild(sideSel); box.appendChild(pctIn); box.appendChild(winSel);
    box.appendChild(stSel); box.appendChild(inducIn);
    box.appendChild(noteIn); box.appendChild(alWrap); box.appendChild(imgWrap);
    box.appendChild(row); box.appendChild(st);
    admShow(box);
    save.addEventListener("click", function () {
      var al = [];   // [{a, tf}, …] — satu alasan boleh banyak TF
      alWrap.querySelectorAll(".al-line").forEach(function (line) {
        var cb = line.querySelector("input.al-cb");
        if (!cb || !cb.checked) return;
        line.querySelectorAll(".al-tfchip.on").forEach(function (ch) {
          al.push({ a: cb.value, tf: ch.dataset.tf });
        });
      });        PICKS[key] = { taken: 1, side: sideSel.value || null,
        /* 15 Okt (arah "?") — pilihan "ikut engine" kini ikut merekam
           arah engine saat itu di dir0, biar riwayat tak perlu bertanda tanya. */
        dir0: (!sideSel.value && r && r.dir) ? r.dir : null,
        pct: pctIn.value === "" ? null : parseFloat(pctIn.value),
        win: winSel.value === "win" ? 1 : winSel.value === "loss" ? 0 : null,
        status: stSel.value || "menunggu",
        inducement: inducIn.value || null,
        note: noteIn.value || null, alasan: al, imgs: imgs.slice(0, IMG_MAX),
        ts: new Date().toISOString(), by: meAdmin() };
      plogAdd(p ? "koreksi" : "ambil", key, PICKS[key], r);
      savePicks(st, function () { applyPicks(); admClose(); });
    });
    cancel.addEventListener("click", admClose);
    } catch (err) { admFallback(err); }
  }
  function openAdmin() {
    var box = el("div");
    box.appendChild(admHead("Login admin"));
    function reapply() { rerenderTables(); liveStats(); syncCreatorTab(); }
    if (isLogged()) {
      box.appendChild(el("div", "adm-desc", "Login sebagai " + meAdmin() + " ✓ — tombol \"ambil\" aktif di semua tabel dan kamu bisa mengoreksi pick kapan pun. Pick yang kamu buat tertanda " + meAdmin() + "."));
      var row0 = el("div", "adm-row");
      var ganti = el("button", "adm-save", "ganti password"); ganti.type = "button";
      var out = el("button", "adm-del", "keluar"); out.type = "button";
      row0.appendChild(ganti); row0.appendChild(out); box.appendChild(row0);
      admShow(box);
      ganti.addEventListener("click", openChgPass);
      out.addEventListener("click", function () {
        admClose(); gateLogout();
      });
      return;
    }
    box.appendChild(el("div", "adm-desc", "Hanya admin yang bisa mengedit live picks — pengunjung lain hanya melihat hasilnya."));
    var uIn = el("input", "adm-in"); uIn.type = "text"; uIn.placeholder = "username";
    uIn.autocomplete = "username";
    var pIn = el("input", "adm-in"); pIn.type = "password"; pIn.placeholder = "password";
    pIn.autocomplete = "current-password";
    var st = el("div", "adm-status");
    var row = el("div", "adm-row");
    var btn = el("button", "adm-save", "masuk"); btn.type = "button";
    row.appendChild(btn);
    box.appendChild(uIn); box.appendChild(pIn); box.appendChild(row); box.appendChild(st);
    admShow(box);
    function tryLogin() {
      var u = (uIn.value || "").trim(), p = pIn.value || "";
      cekAkun(u, p)
        .then(function (akun) {
          /* 11 Okt — dua admin. Pencocokan username tak peduli besar-kecil;
             identitas (Qkuk/Gerry) dikunci di sessionStorage untuk penandaan. */
          if (!akun) { st.textContent = "username / password salah"; return; }
          var hit = ADMINS[akun].who;
          SS.set("qkuk_admin_ok", "1");
          SS.set("qkuk_admin_who", hit);
          if (ADMINS[akun].creator) {
            SS.set("qkuk_creator_ok", "1");
            syncCreatorBearer(akun, p);
          } else SS.del("qkuk_creator_ok");
          syncCreatorTab();
          st.textContent = "selamat datang, " + hit + " ✓";
          setTimeout(function () { admClose(); reapply(); }, 450);
          /* 23 Sep — pegas penyelamat: hasilkan ulang picks.json repo dari
             cloud (sumber sebenarnya) setiap admin login. Sekarang sekaligus
             menyimpan hash PBKDF2 bila akun masih memakai hash lama. */
          naikkanHash(akun, p).then(function () {
            if (Object.keys(PICKS).length) {
              cloudWrite().then(function () { try { console.info("picks.json disinkronkan dari cloud ✓"); } catch (e) {} })
                          .catch(function () {});
            }
          }).catch(function () {});
        })
        .catch(function () { st.textContent = "gagal memverifikasi login"; });
    }
    btn.addEventListener("click", tryLogin);
    pIn.addEventListener("keydown", function (ev) { if (ev.key === "Enter") tryLogin(); });
    uIn.addEventListener("keydown", function (ev) { if (ev.key === "Enter") pIn.focus(); });
  }
  function openChgPass() {
    var box = el("div");
    box.appendChild(admHead("Ganti password admin (" + meAdmin() + ")"));
    box.appendChild(el("div", "adm-desc",
      "Password baru disimpan sebagai hash PBKDF2-SHA256 (600.000 iterasi + salt acak) di cloud — berlaku untuk semua perangkat, tanpa edit kode. Minimal 6 karakter. Yang diganti = password " + meAdmin() + " saja; akun admin lain tidak terpengaruh."));
    var oIn = el("input", "adm-in"); oIn.type = "password"; oIn.placeholder = "password lama";
    var nIn = el("input", "adm-in"); nIn.type = "password"; nIn.placeholder = "password baru";
    var rIn = el("input", "adm-in"); rIn.type = "password"; rIn.placeholder = "ulangi password baru";
    var st = el("div", "adm-status");
    var row = el("div", "adm-row");
    var ok = el("button", "adm-save", "simpan password"); ok.type = "button";
    var cc = el("button", "adm-cancel", "batal"); cc.type = "button";
    row.appendChild(ok); row.appendChild(cc);
    box.appendChild(oIn); box.appendChild(nIn); box.appendChild(rIn); box.appendChild(row); box.appendChild(st);
    admShow(box);
    ok.addEventListener("click", function () {
      /* 11 Okt — ganti password kini PER ADMIN: hash lama dicek terhadap
         akun yang sedang login (meAdmin), bukan selalu "admin". Gerry
         (Admin2) mengganti password Admin2 — Qkuk tidak terpengaruh. */
      var acct = null, baseHash = null;
      Object.keys(ADMINS).forEach(function (k) {
        if (ADMINS[k].who === meAdmin()) { acct = k; baseHash = $hashOke(k); }
      });
      if (!acct) { st.textContent = "akun tidak dikenali"; return; }
      var o = oIn.value || "", n = nIn.value || "", r2 = rIn.value || "";
      if (n.length < 6) { st.textContent = "password baru minimal 6 karakter"; return; }
      if (n !== r2) { st.textContent = "ulangan password baru tidak sama"; return; }
      st.textContent = "memverifikasi…";
      cekPassword(acct, o, baseHash)
        .then(function (ok) {
          if (!ok) { st.textContent = "password lama salah"; return; }
          return hashPassword(acct, n);
        })
        .then(function (h2) {
          if (!h2) return;
          /* 11 Okt — hash per-akun di cloud: {"admin": …, "Admin2": …}.
             AUTHCLOUD (hash Qkuk) dipertahankan agar kompatibel dgn kode lama. */
          AUTH_HASHES[acct] = h2;
          if (acct === AUTH.user) AUTHCLOUD = h2;
          plogAdd("password", "", null, null);
          return cloudWrite().then(function () {
            st.textContent = "password " + meAdmin() + " diganti ✓ — aktif utk semua perangkat";
            setTimeout(admClose, 1000);
          });
        })
        .catch(function (e) { st.textContent = "gagal: " + (e.message || e); });
    });
    cc.addEventListener("click", admClose);
  }
  /* sel kolom "live" di tabel: tombol ambil (admin) / badge hasil (semua) */
  function pickCell(r, tf, jenis) {
    var td = el("td", "st apick");
    var p = r.apick;
    if (p) {
      var ku = pickKey(tf, jenis, r);
      td.dataset.tf = tf; td.dataset.jenis = jenis; td.dataset.key = ku;
    }
    if (!p) {
      if (isAdmin()) {
        var b = el("button", "apbtn", "ambil"); b.type = "button";
        b.addEventListener("click", function (ev) { ev.stopPropagation(); openResolve(tf, jenis, r, null); });
        td.appendChild(b);
      } else { td.textContent = "\u2014"; td.classList.add("dim"); }
      return td;
    }
    var side = p.side || p.dir0 || r.dir;
    var b2 = el("button", "apbadge " + (p.win === 1 ? "apwin" : p.win === 0 ? "aploss" : "apopen"));
    b2.type = "button";
    b2.textContent = (side === "long" ? "\u25b2" : "\u25bc")
      + (p.side && p.side !== r.dir ? "\u21c4" : "")
      + (p.win === 1 ? " W" : p.win === 0 ? " L" : " \u00b7")
      + (hasPct(p.pct) ? " " + sgn(p.pct, 1) + "%" : "");
    b2.title = (isAdmin() ? "klik untuk koreksi" : "live pick") + " \u2014 ambil " + side
      + (p.side && p.side !== r.dir ? " (arah dikoreksi dari " + r.dir + ")" : "")
      + (hasPct(p.pct) ? ", hasil " + sgn(p.pct, 1) + "%" : "")
      + (p.note ? " \u2014 " + p.note : "");
    if (isAdmin()) b2.addEventListener("click", function (ev) { ev.stopPropagation(); openResolve(tf, jenis, r, p); });
    /* 26 Sep — tombol "detail": popup alasan ambil posisi, TERLIHAT semua
       orang (admin & pengunjung) — klik badge tetap koreksi utk admin. */
    var d = el("button", "apdetail", "detail"); d.type = "button";
    d.title = "lihat detail alasan ambil posisi";
    d.addEventListener("click", function (ev) {
      ev.stopPropagation();
      openAlasan(tf, jenis, r, p);
    });
    td.appendChild(b2); td.appendChild(d);
    /* 12 Okt — TOMBOL CEPAT STATUS (prioritas-5): ⏳ menunggu · ▶ ambil
       posisi · TP take profit — klik LANGSUNG mengubah p.status & memperbarui
       bubbles/live score tanpa membuka popup. Pick yang sudah TP juga
       mengingatkan mengisi win/loss bila belum (klik kanan = popup). */
    if (isAdmin()) {
      var qst = p.status || "menunggu";
      var qw = el("span", "qst-row");
      if (qst === "menunggu")
        qw.appendChild(chipStatus("\u25b6", "entry", "klik ubah status: AMBIL POSISI"));
      if (qst === "entry")
        qw.appendChild(chipStatus("TP", "tp", "klik ubah status: TAKE PROFIT"));
      if (qst === "tp" && p.win !== 1 && p.win !== 0)
        qw.appendChild(chipStatus("win/loss?", "fix", "pick TP tapi win/loss belum diisi — klik untuk buka popup resolve"));
      td.appendChild(qw);
    }
    return td;
  }
  /* chip quick-status dibuat helper — dipakai pickCell di semua tabel */
  function chipStatus(teks, mode, judul) {
    var b = el("button", "qst-chip qst-" + mode, teks);
    b.type = "button"; b.title = judul;
    b.dataset.mode = mode;
    return b;
  }
  /* 12 Okt — aksi chip quick-status: pasang sekali di root, delegasi klik.
     data-tf/-jenis/-ts/-sym dibawa elemen td (lihat pickCell). */
  document.addEventListener("click", function (ev) {
    var t = ev.target instanceof Element && ev.target.closest(".qst-chip");
    if (!t) return;
    var td = t.closest("td");
    if (!td || !td.dataset.tf) return;
    var data = { tf: td.dataset.tf, jenis: td.dataset.jenis, key: td.dataset.key };
    var p = PICKS[data.key];
    if (!p) return;
    var mode = t.dataset.mode;
    if (mode === "fix") { openResolve(data.tf, data.jenis, { ts: (data.key.split("|")[2] || ""), sym: (data.key.split("|")[3] || ""), dir: p.side }, p); return; }
    var baru = mode === "entry" ? "entry" : "tp";
    p.status = baru;
    plogAdd(baru === "tp" ? "takeprofit" : "ambilposisi", data.key, p, null);
    var st = el("div", "adm-status");
    savePicks(st, function () {
      applyPicks();
      if (st.parentNode) st.parentNode.removeChild(st);
    });
    document.body.appendChild(st);
  });
  /* kartu winrate LIVE dari resolve admin — per engine, di section Picked by you */
  function liveStats() {
    var kamu = document.getElementById("kamu");
    if (!kamu) return;
    var host = document.getElementById("live-grid");
    if (!host) {
      host = el("div", "ak-grid"); host.id = "live-grid";
      var grid = document.getElementById("kamu-grid");
      if (grid && grid.parentNode === kamu) kamu.insertBefore(host, grid.nextSibling);
      else kamu.appendChild(host);
    }
    /* judul DI LUAR grid — kalau di dalam, ia makan kolom pertama dan kartu
       ketiga (swing) terdorong ke baris dua (kotak tidak sejajar) */
    var head = document.getElementById("live-grid-head");
    if (!head) {
      head = el("div", "pn-h lv-sub"); head.id = "live-grid-head";
      kamu.insertBefore(head, host);
    } else if (head.nextSibling !== host) kamu.insertBefore(head, host);
    head.textContent = "live resolve \u2014 pilihan admin (bukan backtest)";
    host.innerHTML = "";
    ord().forEach(function (tf) {
      var n = 0, w = 0, l = 0, open = 0, tot = 0;
      ["pantau", "sinyal"].forEach(function (jenis) {
        liveRows(tf, jenis).forEach(function (r) {
          var p = r.apick; if (!p) return;
          n++;
          if (p.win === 1) w++; else if (p.win === 0) l++; else open++;
          if (hasPct(p.pct)) tot += p.pct;   /* 13 Okt: % = untung/rugi nett — tanpa balik tanda short */
        });
      });
      var c = el("div", "ch"); var hh = el("div", "ch-h");
      hh.appendChild(el("span", "ch-n", "live " + (DATA.live[tf].nama || tf).toLowerCase()));
      hh.appendChild(el("span", "ch-tf", tf.toUpperCase()));
      c.appendChild(hh);
      var rows = el("div", "rows");
      function row(a, b, cls) { var x2 = el("div", "row"); x2.appendChild(el("span", "l", a));
        x2.appendChild(el("span", "d")); x2.appendChild(el("span", "v " + (cls || ""), b)); rows.appendChild(x2); }
      if (!n) {
        row("live picks", "belum ada", "mut");
        row("cara", "klik \"ambil\" di tabel", "mut");
      } else {
        var res = w + l, wr = res ? w / res * 100 : null;
        row("live picks", String(n));
        row("win rate", wr === null ? "\u2014" : wr.toFixed(1) + "%",
          wr === null ? "mut" : (wr >= 50 ? "pos" : "neg"));
        row("total hasil", sgn(tot, 1) + "%", tot > 0 ? "pos" : tot < 0 ? "neg" : "mut");
        row("avg / pick", sgn(tot / n, 2) + "%", tot / n > 0 ? "pos" : tot / n < 0 ? "neg" : "mut");
        row("W \u00b7 L \u00b7 open", w + " \u00b7 " + l + " \u00b7 " + open, "mut");
      }
      var E2 = DATA.live[tf] || {};
      var btN = E2.tutup || 0;
      var btWr = btN ? (E2.menang || 0) / btN * 100 : null;
      var bh = el("div", "row bt-h"); bh.appendChild(el("span", "l", "— vs backtest engine —"));
      rows.appendChild(bh);
      row("backtest win rate", btWr === null ? "—" : btWr.toFixed(1) + "% (" + btN + " tutup)",
        btWr === null ? "mut" : btWr >= 50 ? "pos" : "neg");
      row("backtest hasil", sgn(E2.totR, 2) + "R", E2.totR > 0 ? "pos" : E2.totR < 0 ? "neg" : "mut");
      c.appendChild(rows); host.appendChild(c);
    });
    plogRender();
    hourHeat();
    dayWinrate();
  }
  /* ── WINRATE HARIAN Senin–Minggu (23 Sep) ─────────────────────────
     Winrate per hari dari LIVE resolve admin (pantau+sinyal, 3 kanal).
     Hari diambil dari tanggal firing sinyal (r.ts, sudah WIB). Filter
     periode: minggu ini / bulan ini / minggu lalu / bulan lalu / semua.
     Penanda ✦ = hari terbaik periode terpilih. Minggu pakai konvensi
     bursa: Senin = awal minggu. */
  var DOW = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  var DOW_S = ["MIN", "SEN", "SEL", "RAB", "KAM", "JUM", "SAB"];
  function dowParseTs(ts) {
    var m = /^(\d{4})-(\d{2})-(\d{2})[ T]/.exec(String(ts || ""));
    if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
    var d = new Date(String(ts || ""));
    return isNaN(d.getTime()) ? null : new Date(d.getTime() + 7 * 3600e3);
  }
  function weekIndex(d) {          // nomor minggu sejak epoch — Senin awal minggu
    var t = Math.floor((d - new Date(1970, 0, 5)) / 6048e5);   // 5 Jan 1970 = Senin
    return t;
  }
  function dayKey(d) {
    return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
  }
  function kelasWr(wr, has) {      // sama dengan kelas() heat table, tapi top-level
    if (!has) return "hh-none";
    var a = Math.min(.75, .1 + Math.abs(wr - 50) / 66).toFixed(2);
    return (wr >= 50 ? "hh-w" : "hh-l") + a;
  }
  function dayWinrate() {
    var kamu = document.getElementById("kamu");
    if (!kamu) return;
    var host = document.getElementById("daywr");
    if (!host) {
      host = el("div", "plog-wrap"); host.id = "daywr";
      var hh = document.getElementById("hheat");
      if (hh && hh.parentNode === kamu) kamu.insertBefore(host, hh.nextSibling);
      else kamu.appendChild(host);
    }
    var MODE = "week";             // week | lastweek | month | lastmonth | all
    try { if (localStorage.getItem("qkuk_daywr")) MODE = localStorage.getItem("qkuk_daywr"); } catch (e) {}
    var now = new Date();
    function inMode(d) {
      if (MODE === "all") return true;
      if (MODE === "week") return weekIndex(d) === weekIndex(now);
      if (MODE === "lastweek") return weekIndex(d) === weekIndex(now) - 1;
      var tm = now.getMonth() - (MODE === "lastmonth" ? 1 : 0), ty = now.getFullYear();
      if (tm < 0) { tm += 12; ty -= 1; }            // rollover Desember → Januari tahun lalu
      return d.getFullYear() === ty && d.getMonth() === tm;
    }
    var per = {}, k;
    [0,1,2,3,4,5,6].forEach(function (i) { per[i] = [0, 0, 0]; });
    var bestKey = null, bestWr = -1, tot = 0;
    ord().forEach(function (tf) {
      ["pantau", "sinyal"].forEach(function (jenis) {
        liveRows(tf, jenis).forEach(function (r) {
          var p = r.apick; if (!p) return;
          if (p.win !== 0 && p.win !== 1) return;
          var d = dowParseTs(r.ts); if (!d) return;
          if (!inMode(d)) return;
          var i = d.getDay();
          var pct = hasPct(p.pct) ? p.pct   /* 13 Okt: untung/rugi nett — tanpa balik tanda short */
                    : (p.win === 1 ? 1 : -1);
          var c = per[i]; c[0]++; c[1] += p.win; c[2] += pct;
        });
      });
    });
    for (k = 0; k < 7; k++) {
      tot += per[k][0];
      if (per[k][0] >= 2) { var wr = per[k][1] / per[k][0]; if (wr > bestWr) { bestWr = wr; bestKey = k; } }
    }
    host.innerHTML = "";
    host.appendChild(el("div", "pn-h lv-sub", "winrate harian \u2014 hari terbaik Senin–Minggu (live resolve)"));
    (function () {
      var tg = el("div", "hh-toggle");
      function btn(id, lab) {
        var b = el("button", "hh-tg" + (MODE === id ? " on" : ""), lab);
        b.type = "button";
        b.addEventListener("click", function () {
          try { localStorage.setItem("qkuk_daywr", id); } catch (e) {}
          dayWinrate();                              // render ulang periode baru
        });
        return b;
      }
      ["week|minggu ini", "lastweek|minggu lalu", "month|bulan ini", "lastmonth|bulan lalu", "all|semua"].forEach(function (s) {
        var pp = s.split("|"); tg.appendChild(btn(pp[0], pp[1]));
        });
      host.appendChild(tg);
    })();
    if (!tot) {
      host.appendChild(el("div", "plog-empty",
        MODE === "all" ? "belum ada resolve — isi win/loss lewat tombol ambil, tabel terisi otomatis"
                       : "belum ada resolve pada periode ini — coba periode lain"));
      return;
    }
    var wrap = el("div", "plog-scroll");
    var tab = el("table", "hh-t daywr-t");
    var thead = el("thead"), trh = el("tr");
    ["hari", "picks", "winrate", "total %", "bar"].forEach(function (x) { trh.appendChild(el("th", null, x)); });
    thead.appendChild(trh); tab.appendChild(thead);
    var tby = el("tbody");
    [1,2,3,4,5,6,0].forEach(function (i) {              // Senin dulu, Minggu terakhir
      var c = per[i], has = c[0] > 0, tr = el("tr");
      var isToday = (MODE === "week" || MODE === "month") && now.getDay() === i;
      if (isToday) tr.className = "hh-active";
      tr.appendChild(el("td", "hh-jam", DOW[i] + (isToday ? " · hari ini" : "")));
      tr.appendChild(el("td", null, has ? String(c[0]) : "—"));
      var tdW = el("td", "hh-c");
      if (has) {
        var wr = c[1] / c[0] * 100;
        tdW.className = "hh-c " + kelasWr(wr, true);
        tdW.style.setProperty("--a", Math.min(.75, .1 + Math.abs(wr - 50) / 66).toFixed(2));
        tdW.appendChild(el("span", "hh-wr " + (wr >= 50 ? "pos" : "neg"), wr.toFixed(0) + "%"));
        tdW.appendChild(el("span", "hh-sub", c[1] + "W/" + (c[0] - c[1]) + "L"));
        if (bestKey === i) tdW.appendChild(el("span", "hh-star", "\u2726"));
        tdW.title = DOW[i] + " — " + c[0] + " pick, menang " + c[1] + " (" + wr.toFixed(1) + "%), total " + sgn(c[2], 1) + "%";
      } else {
        tdW.className = "hh-c hh-none"; tdW.title = "belum ada resolve di hari ini";
      }
      tr.appendChild(tdW);
      var tdP = el("td", "");
      if (has) {
        var sp = el("span", c[2] > 0 ? "pos" : c[2] < 0 ? "neg" : "mut", sgn(c[2], 1) + "%");
        tdP.appendChild(sp);
      } else { tdP.textContent = "—"; tdP.className = "mut"; }
      tr.appendChild(tdP);
      /* kolom bar mini proporsional winrate — posisi 50% ditandai ticks */
      var tdB = el("td", "daywr-bar");
      if (has) {
        var wr2 = c[1] / c[0];
        var bx = el("div", "daywr-bx");
        var f = el("div", "daywr-f " + (wr2 >= .5 ? "up" : "dn"));
        f.style.width = Math.max(6, Math.round(wr2 * 100)) + "%";
        bx.appendChild(f);
        bx.appendChild(el("i", "daywr-mid"));
        tdB.appendChild(bx);
        tdB.title = "winrate " + (wr2 * 100).toFixed(0) + "% — garis tengah = 50%";
      }
      tr.appendChild(tdB);
      tby.appendChild(tr);
    });
    tab.appendChild(tby); wrap.appendChild(tab); host.appendChild(wrap);
    host.appendChild(el("div", "pn-h lv-sub" + " daywr-note", "✦ = hari terbaik periode (min. 2 pick) · bar = winrate vs garis 50% · sumber: live resolve admin, bukan backtest"));
  }
  /* ── HEAT TABLE jam terbaik (22 Sep) ──────────────────────────────
     24 jam WIB × 3 kanal + kolom TOTAL. Sel = winrate dari LIVE resolve
     admin (picks, watch+sig); intensitas warna = kekuatan jam: hijau makin
     pekat makin bagus, merah makin pekat makin buruk, abu = belum ada data.
     Sel terbaik per kolom diberi bintang ✦. Waktu sinyal = r.ts (firing),
     bukan jam pick. Diarahkan render() agar table header sticky bekerja. */
  function hourHeat() {
    var kamu = document.getElementById("kamu");
    if (!kamu) return;
    var host = document.getElementById("hheat");
    if (!host) {
      host = el("div", "plog-wrap"); host.id = "hheat";
      var lg = document.getElementById("plog");
      if (lg && lg.parentNode === kamu) kamu.insertBefore(host, lg.nextSibling);
      else kamu.appendChild(host);
    }
    var TFH = [["csrs", "MACRO CS-RS"], ["rcl4h", "RECLAIM 4H"], ["apex4h", "APEX 4H"], ["ob", "BRICK"], ["2h", "HARVEST"], ["ob4h", "BASTION 4H"], ["ob2h", "SCALP 2H"]];
    var per = {}, j;                       // per[jam][tf] = [n, w, sum%]
    if (typeof HH_FILTER === "undefined") window.HH_FILTER = null;   // jam terpilih (klik sel)
    for (j = 0; j < 24; j++) { per[j] = {}; TFH.forEach(function (t) { per[j][t[0]] = [0, 0, 0]; }); }
    ord().forEach(function (tf) {
      (DATA.live[tf] || {}).pantau || [];
      ["pantau", "sinyal"].forEach(function (jenis) {
        liveRows(tf, jenis).forEach(function (r) {
          var p = r.apick; if (!p) return;
          if (p.win !== 0 && p.win !== 1) return;   // terbuka: tidak dinilai
          var m = /(\d{2}):(\d{2})\s*$/.exec(String(r.ts || ""));   // ts = "YYYY-MM-DD HH:MM"
          if (!m) return;
          var h = parseInt(m[1], 10); if (!(h >= 0 && h < 24)) return;
          var pct = hasPct(p.pct) ? p.pct    /* 13 Okt: untung/rugi nett — tanpa balik tanda short */
                    : (p.win === 1 ? 1 : -1);        // fallback 1R
          var c = per[h][tf]; if (!c) return; c[0]++; c[1] += p.win; c[2] += pct;
        });
      });
    });
    var TOT = 0; for (j = 0; j < 24; j++) TFH.forEach(function (t) { TOT += per[j][t[0]][0]; });
    /* 23 Sep — toggle pewarnaan: "wr" = winrate (default), "pct" = total % hasil.
       Tersimpan di localStorage supaya pilihan pembaca diingat antar kunjungan. */
    var HH_MODE = "wr";
    try { HH_MODE = localStorage.getItem("qkuk_hh_mode") === "pct" ? "pct" : "wr"; } catch (e) {}
    host.innerHTML = "";
    host.appendChild(el("div", "pn-h lv-sub", "jam terbaik \u2014 heat table (live resolve, 24 jam WIB)"));
    (function () {
      var tg = el("div", "hh-toggle");
      function btn(id, lab) {
        var b = el("button", "hh-tg" + (HH_MODE === id ? " on" : ""), lab);
        b.type = "button";
        b.addEventListener("click", function () {
          HH_MODE = id;
          try { localStorage.setItem("qkuk_hh_mode", id); } catch (e) {}
          tg.querySelectorAll(".hh-tg").forEach(function (x) { x.classList.remove("on"); });
          b.classList.add("on");
          hourHeat();                              // render ulang dgn metode baru
        });
        return b;
      }
      tg.appendChild(btn("wr", "winrate"));
      tg.appendChild(btn("pct", "total %"));
      /* 14 Okt (prioritas #5) — MODE "hari": 7 kolom Senin-Minggu, look jam × hari. */
      tg.appendChild(btn("hari", "× hari"));
      host.appendChild(tg);
    })();
    /* 14 Okt — mode 'hari': tabel 7 hari (Senin awal minggu, konvensi bursa)
       × 4 engine dari sumber pick yang sama — jawab cepat "Senin pagi selalu jelek?" */
    if (HH_MODE === "hari") {
      var PERH = {};     // per[hari_i][tf] = [n, w, sum%]
      var HMUL = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
      var setb = {};     // set(hari_i, tf) → [n,w,pct]
      for (var di = 0; di < 7; di++) { setb[di] = {}; TFH.forEach(function (t) { setb[di][t[0]] = [0, 0, 0]; }); }
      ord().forEach(function (tf) {
        ["pantau", "sinyal"].forEach(function (jenis) {
          liveRows(tf, jenis).forEach(function (r) {
            var p = r.apick; if (!p) return;
            if (p.win !== 0 && p.win !== 1) return;
            var dd = dowParseTs(r.ts); if (!dd) return;
            var wi = (dd.getDay() + 6) % 7;                // Senin=0 … Minggu=6
            var pct = hasPct(p.pct) ? p.pct : (p.win === 1 ? 1 : -1);
            var cc = setb[wi][tf]; cc[0]++; cc[1] += p.win; cc[2] += pct;
          });
        });
      });
      var w2 = el("div", "plog-scroll"), t2 = el("table", "hh-t");
      var th2 = el("thead"), trh2 = el("tr");
      trh2.appendChild(el("th", "hh-jam", "hari"));
      TFH.map(function (t) { return t[1]; }).concat(["TOTAL"]).forEach(function (x) { trh2.appendChild(el("th", null, x)); });
      trh2.appendChild.apply(trh2.children || trh2.children, []);
      th2.appendChild(trh2); t2.appendChild(th2);
      var tb2 = el("tbody");
      var hTOT = 0;
      for (var dI = 0; dI < 7; dI++) {
        TFH.forEach(function (t) { hTOT += setb[dI][t[0]][0]; });
      }
      if (!hTOT) {
        host.appendChild(el("div", "plog-empty", "belum ada resolve — mode × hari terisi otomatis"));
        return;
      }
      for (var di2 = 0; di2 < 7; di2++) {
        var trr = el("tr");
        if (di2 === ((new Date().getDay() + 6) % 7)) trr.classList.add("hh-today");
        trr.appendChild(el("td", "hh-jam", HMUL[di2]));
        var tt2 = [0, 0, 0];
        TFH.forEach(function (t) {
          var c = setb[di2][t[0]]; tt2[0] += c[0]; tt2[1] += c[1]; tt2[2] += c[2];
        });
        var bestH2 = tt2[0] ? Math.max.apply(null, TFH.map(function (t) {
          var c = setb[di2][t[0]]; return c[0] ? c[1] / c[0] : -1;
        })) : 0;
        TFH.forEach(function (t) {
          var c = setb[di2][t[0]], td = el("td", "hh-c");
          if (c[0]) {
            var wr = c[1] / c[0] * 100;
            td.className = "hh-c " + kelas(wr, true);
            td.appendChild(el("span", "hh-wr " + (wr >= 50 ? "pos" : "neg"), wr.toFixed(0) + "%"));
            td.appendChild(el("span", "hh-sub", c[0] + " picks · " + sgn(c[2], 1) + "%"));
            if (c[0] && c[1] / c[0] === bestH2) td.appendChild(el("span", "hh-star", "\u2726"));
            td.title = t[1] + " @ " + HMUL[di2] + " \u2014 " + c[0] + " pick, menang " + c[1]+ " (" + wr.toFixed(1) + "), total " + sgn(c[2], 1) + "%";
          } else { td.classList.add("hh-none"); td.title = "belum ada resolve di hari ini"; }
          trr.appendChild(td);
        });
        var tdT2 = el("td", "hh-c");
        if (tt2[0]) {
          var wrT2 = tt2[1] / tt2[0] * 100;
          tdT2.className = "hh-c " + kelas(wrT2, true);
          tdT2.appendChild(el("span", "hh-wr " + (wrT2 >= 50 ? "pos" : "neg"), wrT2.toFixed(0) + "%"));
          tdT2.appendChild(el("span", "hh-sub", tt2[0] + " picks · " + sgn(tt2[2], 1) + "%"));
          tdT2.title = HMUL[di2] + " total \u2014 " + tt2[0] + " pick, menang " + tt2[1] + " (" + wrT2.toFixed(1) + "), total " + sgn(tt2[2], 1) + "%";
        } else { tdT2.classList.add("hh-none"); }
        trr.appendChild(tdT2);
        tb2.appendChild(trr);
      }
      t2.appendChild(tb2); w2.appendChild(t2);
      host.appendChild(w2);
      host.appendChild(el("div", "pn-h lv-sub", "hari terbaik — baris hari ini di-highlight"));
      return;                                            // selesai 7-hari
    }
    if (!TOT) {
      host.appendChild(el("div", "plog-empty", "belum ada resolve — isi win/loss lewat tombol ambil, heat table terisi otomatis"));
      return;
    }
    var wrap = el("div", "plog-scroll");
    var tab = el("table", "hh-t");
    var thead = el("thead"), trh = el("tr");
    trh.appendChild(el("th", "hh-jam", "jam"));
    TFH.map(function (t) { return t[1]; }).concat(["TOTAL"]).forEach(function (x) { trh.appendChild(el("th", null, x)); });
    thead.appendChild(trh); tab.appendChild(thead);
    var tby = el("tbody");
    /* warna sel: mode "wr" → intensitas dari jarak winrate ke 50%;
       mode "pct" → skala total % (netral di 0, pekat penuh di ±20%). */
    function kelas(wr, has) {
      if (!has) return "hh-none";
      var a = Math.min(.75, .1 + Math.abs(wr - 50) / 66).toFixed(2);
      return (wr >= 50 ? "hh-w" : "hh-l") + a;
    }
    function cell(tf, best, hour) {
      var c = per[j][tf], has = c[0] > 0;
      var td = el("td", "hh-c");
      if (has) {
        var wr = c[1] / c[0] * 100;
        if (HH_MODE === "pct") {
          var p = c[2], st = Math.ceil(Math.min(1, Math.abs(p) / 20) * 7);
          td.className = "hh-c " + (p >= 0 ? "hh-w" : "hh-l") + st;
        } else {
          td.className = "hh-c " + kelas(wr, has);
        }
        td.appendChild(el("span", "hh-wr " + (wr >= 50 ? "pos" : "neg"), wr.toFixed(0) + "%"));
        td.appendChild(el("span", "hh-sub", c[0] + " picks · " + sgn(c[2], 1) + "%"));
        if (best) td.appendChild(el("span", "hh-star", "\u2726"));
        td.title = tf.toUpperCase() + " @ " + ("0" + j).slice(-2) + ".00 WIB \u2014 " +
          c[0] + " pick, menang " + c[1] + " (" + wr.toFixed(1) + "%), total " + sgn(c[2], 1) + "%";
      } else {
        td.classList.add("hh-none");
        td.title = "belum ada resolve di jam ini";
      }
      /* 23 Sep — klik sel = saring riwayat koreksi ke pick jam ini
         (klik sel jam yang sama lagi = hapus filter) */
      td.style.cursor = "pointer";
      /* 23 Sep — jam disimpan di atribut sel & dibaca saat klik (this.dataset.j),
         imun terhadap closure var j yang sudah mencapai 24 saat klik terjadi */
      td.dataset.j = hour;
      td.addEventListener("click", function () {
        var h = parseInt(this.dataset.j, 10);
        HH_FILTER = (HH_FILTER === h) ? null : h;
        plogRender();
        var tb = host.querySelector("tbody");
        if (tb) {
          tb.querySelectorAll("tr").forEach(function (x) {
            x.classList.toggle("hh-sel", parseInt(x.getAttribute("data-j"), 10) === HH_FILTER);
          });
        }
      });
      return td;
    }
    for (j = 0; j < 24; j++) {
      var tr = el("tr");
      tr.dataset.j = j;
      if (HH_FILTER === j) tr.classList.add("hh-sel");   // filter bertahan saat re-render (toggle mode)
      if (j >= 9 && j <= 21) tr.classList.add("hh-active");   // 23 Sep: jam trading aktif 09–21
      tr.appendChild(el("td", "hh-jam", ("0" + j).slice(-2) + ".00"));
      var tt = [0, 0, 0];
      TFH.forEach(function (t) {
        var c = per[j][t[0]]; tt[0] += c[0]; tt[1] += c[1]; tt[2] += c[2];
      });
      var totHas = tt[0] > 0;
      var best3 = totHas ? Math.max.apply(null, TFH.map(function (t) {
        var c = per[j][t[0]]; return c[0] ? c[1] / c[0] : -1;
      })) : 0;
      TFH.forEach(function (t) {
        var c = per[j][t[0]];
        tr.appendChild(cell.call(null, t[0], c[0] > 0 && c[1] / c[0] === best3, j));
      });
      var tdT = el("td", "hh-c");
      tdT.dataset.j = j; tdT.style.cursor = "pointer";
      tdT.addEventListener("click", function () {
        var h = parseInt(this.dataset.j, 10);
        HH_FILTER = (HH_FILTER === h) ? null : h;
        plogRender();
        var tb = host.querySelector("tbody");
        if (tb) {
          tb.querySelectorAll("tr").forEach(function (x) {
            x.classList.toggle("hh-sel", parseInt(x.getAttribute("data-j"), 10) === HH_FILTER);
          });
        }
      });
      if (totHas) {
        var wrT = tt[1] / tt[0] * 100;
        if (HH_MODE === "pct") {
          var pT = tt[2];
          tdT.className = "hh-c " + (pT >= 0 ? "hh-w" : "hh-l") + Math.ceil(Math.min(1, Math.abs(pT) / 20) * 7);
        } else {
          tdT.className = "hh-c " + kelas(wrT, true);
        }
        tdT.appendChild(el("span", "hh-wr " + (wrT >= 50 ? "pos" : "neg"), wrT.toFixed(0) + "%"));
        tdT.appendChild(el("span", "hh-sub", tt[0] + " picks"));
      } else tdT.classList.add("hh-none");
      tr.appendChild(tdT);
      tby.appendChild(tr);
    }
    tab.appendChild(tby); wrap.appendChild(tab); host.appendChild(wrap);
    host.appendChild(el("div", "plog-empty hh-cap",
      (HH_MODE === "pct"
        ? "mode total %: hijau = hasil positif, merah = negatif · makin pekat makin besar · skala ±20% penuh"
        : "hijau = di atas 50%, merah = di bawah · makin pekat makin kuat") +
      " · baris teduh = jam trading aktif 09–21 · ✦ = jam terbaik baris itu · klik sel = riwayat koreksi jam itu"));
  }
  /* tabel riwayat semua aksi admin — ambil/koreksi/hapus/password, terbaru dulu,
     waktu ditampilkan WIB. Sumbernya log di cloud (PLOG), bukan backtest. */
  function plogRender() {
    /* Stage 1 (R1): #kor-bx (> Riwayat koreksi admin) disabled on > Signals / dashboard view */
    var existingKor = document.getElementById("kor-bx");
    if (existingKor && existingKor.parentNode) existingKor.parentNode.removeChild(existingKor);
    return;
    /* 11 Okt — DIPINDAH ke bawah section Signals (permintaan user).
       Ada kolom BARU "admin" (Qkuk/Gerry) & baris bisa diklik → popup
       alasan detail (checklist teknik + inducement + gambar yang diambil). */
    var hostBox = document.getElementById("kor-bx");
    if (!hostBox) {
      hostBox = el("section", ""); hostBox.id = "kor-bx";
      var sh = el("div", "sec-h");
      var h2 = el("h2"); h2.innerHTML = "<i>&gt;</i> Riwayat koreksi admin";
      sh.appendChild(h2);
      sh.appendChild(el("span", "hint", "di bawah Signals — klik baris untuk detail alasan + gambar"));
      hostBox.appendChild(sh);
      var sig = document.getElementById("signals");
      /* 1 Nov — #bigcaps (Big caps top 50) menempati tepat di bawah tabel
         Signals; riwayat koreksi bergeser ke bawahnya, bukan menengah.
         Jangkar = saudara BERIKUTNYA dari #bigcaps (insertBefore menaruh
         hostBox SEBELUM jangkar — dulu keliru pakai #bigcaps langsung,
         kor-bx menenggelami bigcaps ke bawah riwayat koreksi). */
      /* 12 Nov — analitik bot kini tepat di bawah big caps, jadi jangkar
         riwayat koreksi = SESUDAH #bot-analitik (bukan sesudah bigcaps). */
      var bcAfterSig = document.getElementById("bot-analitik")
                       || document.getElementById("bigcaps");
      var jangkarKor = (bcAfterSig && bcAfterSig.nextSibling)
                     || (sig && sig.nextSibling);
      if (sig && sig.parentNode) sig.parentNode.insertBefore(hostBox, jangkarKor);
      else (document.querySelector(".wrap") || document.body).appendChild(hostBox);
    }
    var host = document.getElementById("plog");
    if (!host) { host = el("div", "plog-wrap"); host.id = "plog"; hostBox.appendChild(host); }
    hostBox.style.display = "";   // selalu terlihat walau kosong
    host.innerHTML = "";
    var pHead = el("div", "pn-h lv-sub", "riwayat koreksi admin — ambil / koreksi / hapus, waktu WIB");
    /* 23 Sep — filter jam aktif dari klik sel heat table */
    var fJam = (typeof HH_FILTER !== "undefined") ? HH_FILTER : null;
    if (fJam !== null && fJam !== undefined) {
      var chip = el("button", "hh-fchip",
        "menampilkan jam " + ("0" + fJam).slice(-2) + ".00 WIB — klik untuk tampilkan semua");
      chip.type = "button";
      chip.title = "hapus filter jam";
      chip.addEventListener("click", function () {
        window.HH_FILTER = null;
        var tb = document.querySelector("#hheat tbody");
        if (tb) tb.querySelectorAll("tr.hh-sel").forEach(function (x) { x.classList.remove("hh-sel"); });
        plogRender();
      });
      pHead.appendChild(chip);
    }
    host.appendChild(pHead);
    /* 13 Okt — FILTER BULAN (permintaan user): riwayat & akurasi bertahan
       sebulan penuh + bisa ditinjau balik bulan lalu. PL_BULAN: null =
       bulan berjalan, "all" = semua bulan, atau "YYYY-MM". */
    var blnSekarang = wibDate(new Date().toISOString()).slice(0, 7);
    function wibBulan(t) {
      var st = String(t || "");
      var naive = /^(\d{4})-(\d{2})-(\d{2})[ T]/.exec(st);
      if (naive) return naive[1] + "-" + naive[2];   // string tanpa zona = sudah WIB
      var d = new Date(st);
      if (isNaN(d.getTime())) return "";
      var d2 = new Date(d.getTime() + 7 * 3600e3);
      return d2.getUTCFullYear() + "-" + ("0" + (d2.getUTCMonth() + 1)).slice(-2);
    }
    var PL_BULAN = (typeof window.PL_BULAN === "string") ? window.PL_BULAN : null;
    var bulanOps = [];
    PLOG.forEach(function (e2) { var b2 = wibBulan(e2.t); if (b2 && bulanOps.indexOf(b2) < 0) bulanOps.push(b2); });
    bulanOps.sort().reverse();
    if (bulanOps.indexOf(blnSekarang) < 0) bulanOps.unshift(blnSekarang);
    var selBln = el("select", "hh-fchip plog-bln");
    selBln.title = "pilih bulan riwayat, akurasi & unduhan CSV";
    [[blnSekarang, "bulan ini " + blnSekarang]].concat(bulanOps.filter(function (b) { return b !== blnSekarang; }).map(function (b) { return [b, b]; })).concat([["all", "semua bulan"]]).forEach(function (o) {
      var op = el("option"); op.value = o[0]; op.textContent = o[1]; selBln.appendChild(op);
    });
    selBln.value = PL_BULAN === "all" ? "all" : (PL_BULAN || blnSekarang);
    if (bulanOps.indexOf(selBln.value) < 0 && selBln.value !== "all") selBln.value = blnSekarang;
    selBln.addEventListener("change", function () { window.PL_BULAN = selBln.value; plogRender(); });
    pHead.appendChild(selBln);
    /* 13 Okt — RINGKASAN AKURASI PER ENGINE bulan terpilih: live resolve
       admin (bukan backtest), pemisahan per kanal engine × jenis. */
    (function () {
      var bln = PL_BULAN === "all" ? null : (/^\d{4}-\d{2}$/.test(PL_BULAN || "") ? PL_BULAN : blnSekarang);
      var tep = {}, urut = [];
      Object.keys(PICKS).forEach(function (k) {
        var p = PICKS[k];
        if (!p || (p.win !== 1 && p.win !== 0)) return;
        var kp = kpOf(k);
        if (bln && (kp.ts || "").slice(0, 7) !== bln) return;
        var con = hasPct(p.pct) ? p.pct : (p.win === 1 ? 1 : -1);   // 13 Okt: % = untung/rugi nett, tanpa balik tanda short
        var nm = ((kp.tf || "?") + "").toUpperCase() + " · " + (kp.jenis === "watch" ? "watchlist" : kp.jenis === "sig" ? "sinyal" : (kp.jenis || "?"));
        var e = tep[nm] || (tep[nm] = [0, 0, 0]);
        if (urut.indexOf(nm) < 0) urut.push(nm);
        e[0]++; if (p.win === 1) e[1]++; e[2] += con;
      });
      if (!urut.length) return;
      var wrapA = el("div", "plog-akk");
      wrapA.appendChild(el("div", "pn-h lv-sub", "akurasi live resolve per engine — " + (bln ? "bulan " + bln : "semua bulan") + " (bukan backtest)"));
      var tbA = el("table", "plog-t");
      var trh2 = el("tr");
      ["engine", "trade", "win · lose", "winrate", "net R"].forEach(function (x) { trh2.appendChild(el("th", null, x)); });
      var thA = el("thead"); thA.appendChild(trh2); tbA.appendChild(thA);
      var tbyA = el("tbody");
      urut.sort(function (a, b) { return tep[b][0] - tep[a][0]; }).forEach(function (nm) {
        var e = tep[nm], wr = e[1] / e[0] * 100, tr2 = el("tr");
        function td2(v, c) { tr2.appendChild(el("td", c || "", v)); }
        td2(nm); td2(String(e[0]), "mut"); td2(e[1] + " · " + (e[0] - e[1]), "mut");
        td2(wr.toFixed(1) + "%", wr >= 50 ? "pos" : "neg");
        td2(sgn(e[2], 2) + "R", e[2] > 0 ? "pos" : e[2] < 0 ? "neg" : "mut");
        tbyA.appendChild(tr2);
      });
      tbA.appendChild(tbyA); wrapA.appendChild(tbA); host.appendChild(wrapA);
    })();
    renderRekapBulan(host);
    /* entri riwayat difilter ke jam terpilih. Jam dibaca tahan-banting:
       "YYYY-MM-DD HH:MM" tanpa zona = sudah WIB; ISO berzona (hasil
       toISOString) digeser +7 jam ke WIB. Regex lama menuntut string
       berakhir HH:MM — selalu gagal pada t ISO dari plogAdd → filter kosong. */
    var daftar = PLOG;
    if (PL_BULAN !== "all") {
      var blnF = /^\d{4}-\d{2}$/.test(PL_BULAN || "") ? PL_BULAN : blnSekarang;
      daftar = daftar.filter(function (e) { return wibBulan(e.t) === blnF; });
    }
    if (fJam !== null && fJam !== undefined) {
      daftar = PLOG.filter(function (e) {
        var st = String(e.t || "");
        var naive = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})$/.exec(st);
        if (naive) return parseInt(naive[4], 10) === fJam;
        var d = new Date(st);
        if (isNaN(d.getTime())) return false;
        return new Date(d.getTime() + 7 * 3600e3).getUTCHours() === fJam;
      });
    }
    /* 13 Okt — TOMBOL UNDUH CSV: ikut filter bulan & jam aktif. Versi
       "CSV + foto" memasukkan gambar pick sebagai data-URI — rekapan
       analisis bisa dibuka lagi di Excel/analytic beserta bukti chart. */
    (function () {
      function csv(v) { v = String(v == null ? "" : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
      function unduh(dgnFoto) {
        var baris = [["waktu_iso", "waktu_wib", "bulan_wib", "koin", "tf", "jenis", "admin", "aksi", "arah", "arah_engine", "hasil_pct", "win", "status_pick", "img_n", "pick_key", "catatan"]];
        if (dgnFoto) baris[0].push("foto_1", "foto_2", "foto_3", "foto_4");
        daftar.forEach(function (e) {
          var p = e.pickKey ? PICKS[e.pickKey] : null;
          var gmb = (p && Array.isArray(p.imgs)) ? p.imgs.filter(function (d2) { return typeof d2 === "string" && d2.indexOf("data:image") === 0; }) : [];
          var rek = [
            e.t || "", wibStr(e.t), wibBulan(e.t),
            (e.sym || "").replace(/USDT$/, ""), (e.tf || "").toUpperCase(),
            e.jenis || "", e.who || "Qkuk", e.act || "",
            e.side || "", e.dir0 || "",
            hasPct(e.pct) ? String(e.pct) : "",
            e.win === 1 ? "win" : e.win === 0 ? "loss" : (e.act === "hapus" || e.act === "password") ? "" : "open",
            p ? (p.status || "menunggu") : "",
            e.imgN != null ? String(e.imgN) : "",
            e.pickKey || "", e.note || ""
          ];
          if (dgnFoto) { for (var i2 = 0; i2 < 4; i2++) rek.push(gmb[i2] || ""); }
          baris.push(rek);
        });
        var isi = baris.map(function (r) { return r.map(csv).join(","); }).join("\n");
        var a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob(["\ufeff" + isi], { type: "text/csv;charset=utf-8" }));
        a.download = (dgnFoto ? "plog_qkuk_foto_" : "plog_qkuk_") + wibDate(new Date().toISOString()).replace(/-/g, "") + ".csv";
        document.body.appendChild(a); a.click(); a.remove();
      }
      var bEx = el("button", "hh-fchip", "\u2b07 unduh CSV"); bEx.type = "button";
      bEx.title = "unduh riwayat — mengikuti filter bulan & jam aktif";
      bEx.addEventListener("click", function () { unduh(false); });
      var bEx2 = el("button", "hh-fchip", "\u2b07 CSV + foto"); bEx2.type = "button";
      bEx2.title = "unduh riwayat + gambar pick sebagai data-URI (file besar, kolom foto_1..4)";
      bEx2.addEventListener("click", function () { unduh(true); });
      pHead.appendChild(bEx); pHead.appendChild(bEx2);
    })();
    if (!daftar.length) {
      host.appendChild(el("div", "plog-empty",
        !PLOG.length
          ? "belum ada koreksi — setiap ambil, koreksi, atau hapus pick tercatat di sini dengan waktu WIB-nya"
          : "tidak ada koreksi di jam " + ("0" + fJam).slice(-2) + ".00 WIB"));
      return;
    }
    var sc = el("div", "plog-scroll"), tb = el("table", "plog-t");
    var trh = el("tr");
    ["waktu", "koin", "engine", "jenis", "admin", "aksi", "arah", "hasil", "status", "catatan"]
      .forEach(function (x) { trh.appendChild(el("th", null, x)); });
    var thead = el("thead"); thead.appendChild(trh); tb.appendChild(thead);
    var tbody = el("tbody");
    daftar.slice(0, 50).forEach(function (e) {
      var tr = el("tr");
      var klik = e && (e.pickKey || null);   // rincian popup dgn gambar — hanya bila kunci pick ketahuan
      function td(v, cls) { tr.appendChild(el("td", cls || "", v)); }
      td(wibStr(e.t), "mut");
      td((e.sym || "").replace(/USDT$/, "") || "—");
      td((e.tf || "").toUpperCase() || "—", "mut");
      td(e.jenis === "sig" ? "sinyal" : e.jenis === "watch" ? "watchlist" : (e.jenis || "—"), "mut");
      /* kolom admin — Qkuk/Gerry dgn warna masing-masing; entri lama tanpa
         penanda ditampilkan netral (Qkuk) supaya riwayat tak terlihat kosong */
      td(e.who || "Qkuk", e.who === "Gerry" ? "who-g" : "who-q");
      td(e.act === "hapus" ? "hapus" : e.act === "koreksi" ? "koreksi" : e.act === "password" ? "password" : "ambil",
        e.act === "hapus" ? "neg" : e.act === "koreksi" ? "warn" : "mut");
      td(e.act === "hapus" ? "—"
        : e.side ? e.side + (e.dir0 && e.side !== e.dir0 ? " ← " + e.dir0 : "")
        : (e.dir0 || "—"));
      td(hasPct(e.pct) ? sgn(e.pct, 1) + "%" : "—",
        !hasPct(e.pct) ? "mut" : e.pct > 0 ? "pos" : e.pct < 0 ? "neg" : "mut");
      td(e.act === "hapus" || e.act === "password" ? "—"
        : e.win === 1 ? "WIN" : e.win === 0 ? "LOSS" : "open",
        e.win === 1 ? "pos" : e.win === 0 ? "neg" : "mut");
      td(e.note || "—", "mut");
      if (klik) {
        tr.style.cursor = "pointer";
        tr.title = "klik — lihat alasan lengkap: teknik, inducement & gambar chart"
          + (e.imgN > 0 ? " (" + e.imgN + " gambar)" : "");
        tr.addEventListener("click", function () { plogDetail(e); });
      }
      tbody.appendChild(tr);
    });
    tb.appendChild(tbody); sc.appendChild(tb); host.appendChild(sc);
    if (!PLOG.some(function (x) { return x.pickKey; }))
      host.appendChild(el("div", "plog-empty",
        "pick baru menyimpan kunci — barisnya diklik untuk detail; pick lama hanya catatan singkat."));
  }
  /* popup detail dari CLICK riwayat: pakai pick tersimpan (PICKS) supaya
     gambar & alasan selalu segar dari data paling terkini, bukan snapshot
     log yang basi. */
  function plogDetail(e) {
    if (!e || !e.pickKey) return;
    var kp = kpOf(e.pickKey), p = PICKS[e.pickKey];
    var r = { ts: kp.ts || "", sym: kp.sym || "", dir: (p && (p.side || p.dir0)) || e.side || null };
    try { openAlasan(kp.tf, kp.jenis, r, p || {}); }
    catch (err) { admFallback(err); }
  }
  /* 13 Okt — REKAP ANTAR-BULAN (permintaan user): grafik batang akumulasi
     SEMUA bulan dari live resolve admin — tinggi = net R bulan
     (hijau positif / merah negatif, skala bulan terbesar), label WR &
     jumlah trade. TIDAK terpengaruh filter bulan di atasnya: ini gambaran
     akumulasi penuh bulan demi bulan. Formula = untung/rugi nett
     (positif = untung), sama dgn klasemen & ringkasan di atasnya. */
  function renderRekapBulan(host) {
    var bulan = {};
    Object.keys(PICKS).forEach(function (k) {
      var p = PICKS[k];
      if (!p || (p.win !== 1 && p.win !== 0)) return;
      var b = (k.split("|")[2] || "").slice(0, 7);
      if (!/^\d{4}-\d{2}$/.test(b)) return;
      var e = bulan[b] || (bulan[b] = [0, 0, 0]);
      var v = hasPct(p.pct) ? p.pct : (p.win === 1 ? 1 : -1);
      e[0]++; if (p.win === 1) e[1]++; e[2] += v;
    });
    var keys = Object.keys(bulan).sort();
    if (!keys.length) return;
    var maxV = 1;
    keys.forEach(function (b) { maxV = Math.max(maxV, Math.abs(bulan[b][2])); });
    var wrap = el("div", "rk-wrap");
    wrap.appendChild(el("div", "pn-h lv-sub",
      "rekap antar-bulan — akumulasi live resolve semua bulan (bukan backtest) · tinggi = net R, label = WR · trade"));
    var grid = el("div", "rk-bar");
    keys.forEach(function (b) {
      var e = bulan[b], v = e[2], wr = e[0] ? e[1] / e[0] * 100 : 0;
      var col = el("div", "rk-col " + (v >= 0 ? "pos" : "neg"));
      col.appendChild(el("span", "rk-v", sgn(v, 1) + "R"));
      var track = el("div", "rk-track");
      var bat = el("div", "rk-bat");
      bat.style.height = Math.max(3, Math.round(Math.abs(v) / maxV * 100)) + "%";
      track.appendChild(bat); col.appendChild(track);
      col.appendChild(el("span", "rk-wr", wr.toFixed(0) + "% · " + e[0]));
      col.appendChild(el("span", "rk-b", b));
      grid.appendChild(col);
    });
    wrap.appendChild(grid);
    host.appendChild(wrap);
  }
  function adminInit() {
    try { localStorage.removeItem("qkuk_admin_token"); localStorage.removeItem("qkuk_admin_pass"); } catch (e) {} // bersihkan sisa mode lama
    var bar = document.querySelector(".bar-tools") || document.querySelector(".bar-in");
    if (bar && !document.getElementById("adm-gear")) {
      var g = el("button", "adm-gear ic-btn", ""); g.id = "adm-gear"; g.type = "button";
      g.setAttribute("aria-label", "Admin live picks");
      g.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>';
      g.title = "Admin \u2014 live picks (login & koreksi)";
      g.addEventListener("click", openAdmin);
      bar.appendChild(g);
    }
    /* tombol keluar di header — hapus sesi & kembali ke gerbang login */
    if (bar && !document.getElementById("gate-out")) {
      var lo = el("button", "adm-gear ic-btn gate-out", ""); lo.id = "gate-out"; lo.type = "button";
      lo.setAttribute("aria-label", "Keluar atau ganti akun");
      lo.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><line x1="12" y1="2" x2="12" y2="12"/></svg>';
      lo.title = "keluar — ganti akun";
      lo.addEventListener("click", gateLogout);
      bar.appendChild(lo);
    }
    loadPicks();
  }
  function gateLogout() {
    try {
      SS.del("qkuk_admin_ok"); SS.del("qkuk_admin_who"); SS.del("qkuk_user_ok"); SS.del("qkuk_creator_ok");
      sessionStorage.removeItem("qkuk_creator_bearer");
      sessionStorage.removeItem("qkuk_creator_api");
    } catch (e) {}
    location.reload();                       // gerbang menyambut lagi dengan animasinya
  }

  var mbtn = $("#mute");
  if (mbtn) mbtn.addEventListener("click", function () {
    MUTE = !MUTE;
    try { localStorage.setItem("qkuk_mute", MUTE ? "1" : "0"); } catch (e) {}
    sndIcon();
    if (!MUTE) ding();                          // umpan balik: bunyi contoh
  });
  sndIcon();
  function toast(kind, sym, tf, ts, dir) {
    var host = $("#toasts"); if (!host) return;
    /* 14 Okt — toast petunjuk iOS: cara nyalakan notifikasi di iPhone. */
    if (kind === "ios-hint") {
      var tI = el("div", "toast t-wat t-hint");
      var bI = el("div", "tbody");
      bI.appendChild(el("span", "tkind", "📱 NOTIFIKASI DI iPHONE"));
      bI.appendChild(el("span", "tsub", "Safari biasa tidak bisa — buka menu Share → 'Add to Home Screen', lalu buka lewat ikon QKUK. Notifikasi lalu tampil di lock screen (iOS 16.4+)."));
      var xI = el("button", "tx"); xI.type = "button"; xI.textContent = "×";
      tI.appendChild(bI); tI.appendChild(xI);
      host.appendChild(tI);
      requestAnimationFrame(function () { requestAnimationFrame(function () { tI.classList.add("in"); }); });
      xI.addEventListener("click", function () { if (tI.parentNode) tI.parentNode.removeChild(tI); });
      setTimeout(function () { if (tI.parentNode) { tI.classList.remove("in"); setTimeout(function () { if (tI.parentNode) tI.parentNode.removeChild(tI); }, 320); } }, 14000);
      return;
    }
    var t = el("div", "toast " + ((kind === "sinyal" || kind === "bot") ? "t-sig" : "t-wat"));
    var b = el("div", "tbody");
    b.appendChild(el("span", "tkind", kind === "sinyal" ? "SINYAL BARU"
      : kind === "bot" ? "🤖 BOT BUKA POSISI" : "WATCHLIST BARU"));
    var row = el("div", "trow");
    row.appendChild(el("b", "", sym));
    var dTxt = dir === "long" ? "long" : dir === "short" ? "short" : "—";
    row.appendChild(el("span", "tdir " + dTxt, dTxt));
    row.appendChild(el("span", "ttf", (tf || "").toUpperCase()));
    b.appendChild(row);
    b.appendChild(el("span", "tsub", ts || ""));
    var x = el("button", "tx"); x.type = "button";
    x.setAttribute("aria-label", "Tutup notifikasi"); x.textContent = "×";
    t.appendChild(b); t.appendChild(x);
    host.appendChild(t);
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { t.classList.add("in"); });
    });
    var gone = false;
    function close() {
      if (gone) return; gone = true;
      t.classList.remove("in"); t.classList.add("out");
      setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 320);
    }
    t.addEventListener("click", function (ev) {  // klik badan = TradingView
      if (ev.target === x) return;
      try { window.open(tvUrl(sym, tf), "_blank", "noopener"); } catch (e) {}
      close();
    });
    x.addEventListener("click", function (ev) {
      ev.stopPropagation();                     // × = tutup saja, TIDAK buka TradingView
      close();
    });
  }
  function scanNotif() {
    if (!DATA || !DATA.live) return;
    var items = [];
    ord().forEach(function (tf) {
      var L = DATA.live[tf] || {};    /* ⚠️ 5 Okt (keputusan user): yang berbunyi HANYA SINYAL. Watchlist
       sengaja dibiarkan diam — ia jauh lebih sering (diuji: 5 baris baru
       per 21 mnt di kanal 30m) dan berbunyi nonstop kalau ikut. Watchlist
       tetap masuk TABEL seperti biasa — yang diam hanya suaranya.

     6 Okt sore: DART 15m sempat dibalik (watchlist bunyi, sinyal diam) —
     6 Okt malam DART dimatikan total, digantikan kanal "ob" —
     sejak 8 Okt kembali bernama 🧱 BRICK (rebrand ENGINE OB dibatalkan).
     Aturan 5 Okt berlaku lagi ke SEMUA kanal: sinyal-saja. */
      (L.sinyal || []).forEach(function (r) {
        if (r && r.sym) items.push({ k: "sinyal", key: r.ts + "|" + r.sym + "|" + tf, tf: tf, sym: r.sym, dir: r.dir, ts: r.ts });
      });
    });
    if (NOTE.seen == null) {                    // muatan pertama = baseline, tanpa banjir toast
      NOTE.seen = {}; items.forEach(function (it) { NOTE.seen[it.key] = 1; });
      return;
    }
    var fresh = items.filter(function (it) { return !NOTE.seen[it.key]; });
    items.forEach(function (it) { NOTE.seen[it.key] = 1; });
    /* 12 Nov (permintaan user) — SEMUA notifikasi sinyal di situs DIMATIKAN.
       Yang boleh berbunyi hanya "bot buka posisi" (lihat botNotifBaru), supaya
       user bisa ikut open manual. Sinyal tetap muncul di tabel seperti biasa. */
    fresh.forEach(function (it) {
      if (!NOTIF_SINYAL_ON) return;
      toast(it.k, it.sym, it.tf, it.ts, it.dir);
      deskNotify(it.k, it.sym, it.tf, it.ts, it.dir);   // native OS saat tab tidak aktif
      NOTE.n++;
    });
    if (fresh.length && NOTIF_SINYAL_ON) { ding(); sndIcon(); }
  }
  /* ── 20 Sep: tata letak dipindah ke sini (runtime) ──
     Keluhan "masih sama kaya sebelumnya" terbukti dari cache HTML: GitHub Pages
     menyajikan index.html dengan cache 10 menit, dan beberapa jalur jaringan
     menggantungkannya lebih lama lagi — app.js selalu segar (ada ?v=), index.html
     tidak. Solusinya: urutan section TIDAK lagi dipercaya ke HTML. app.js yang
     memindahkan section ke urutan final saat halaman dibuka, jadi walau HTML
     cache-nya lama, tampilan tetap benar:
     1 gauge arah  2 bubbles  3 kotak analisis  4 watchlist  5 signals
     6 picked by you  7 cumulative R + winrate by hour
     8 winrate watchlist accuracy  9 kartu ringkasan kanal
     ⚠️ 30 Sep — #analisa WAJIB ada di daftar ini. Kotak analisis ditambahkan
     di HTML di antara bubbles dan watchlist, tapi karena ia tidak tercantum
     di sini, appendChild section lain melemparnya ke PALING ATAS wrap —
     persis keluhan "kotak analisis kembali ke atas, harusnya di bawah
     bubbles". #footer ikut dicantumkan supaya tidak nyangkut di tengah
     halaman saat section di atasnya dipindah.
     Section yang tidak tercantum tidak cuma tertinggal di tempat
     lama: begitu section lain di bawahnya dipindah dengan appendChild, ia
     tertinggal di ATAS. Dua strip riset ada di paling atas wrap, jadi
     dicantumkan paling depan agar posisinya pasti.
     12 Nov (permintaan user) — urutan final: gauge + nuansa dulu, bubbles,
     lalu bot auto-trade, signals, big caps, dan kotak analisis. #bot WAJIB
     ada di daftar ini: sebelumnya ia tidak tercantum dan justru nyangkut di
     PALING ATAS wrap, sementara section lain di-append setelahnya. */
  (function reOrder() {
    /* 11 Okt — #kor-bx (riwayat koreksi) dipindah ke bawah #signals
       1 Nov — #bigcaps (Big caps top 50) tepat di bawah #signals: section
       baru WAJIB dicantumkan di sini, kalau tidak ia tertinggal di ATAS wrap. */
    var ids  = ["dir", "mctx", "bubbles", "bot", "signals", "bigcaps",
                "bot-analitik", "analisa", "watch", "kamu", "charts",
                "leaderboard", "whatif", "akurasi", "strip", "footer"];
    var host = document.querySelector(".wrap") || document.body;
    ids.forEach(function (id) {
      var s = document.getElementById(id);
      if (s) host.appendChild(s);          // appendChild = pindah, bukan duplikat
    });
    var ak = document.querySelector("#akurasi h2");
    if (ak) ak.innerHTML = "<i>&gt;</i> Winrate watchlist accuracy";
  })();

  /* ── GERBANG LOGIN PRIVAT (v25) ────────────────────────────────────────
     Seluruh terminal berada di balik gerbang: admin (kredensial lama) dan
     user biasa. Password diverifikasi SHA-256, sesi hidup sampai tab ditutup.
     Login sukses → animasi penautan blok blockchain → dashboard. */
  var USER_AUTH = { user: "user", hash: "7d1e87fd6803a1d1ae6069ecd635c81960d5af1629a1a0fc85912685f8f25196" };
  function gateInit() {
    var gate = document.getElementById("gate");
    if (!gate) return;
    var ok = SS.get("qkuk_admin_ok") === "1" || SS.get("qkuk_user_ok") === "1";
    var gate = document.getElementById("gate");
    if (!gate) return;
    var ok = SS.get("qkuk_admin_ok") === "1" || SS.get("qkuk_user_ok") === "1";
    if (ok) {                                   // pengunjung balik — langsung masuk, tanpa gerbang
      document.documentElement.classList.add("authed");
      if (gate.parentNode) gate.parentNode.removeChild(gate);
      return;
    }
    var uIn = gate.querySelector("#gate-user"), pIn = gate.querySelector("#gate-pass"),
        btn = gate.querySelector("#gate-btn"), err = gate.querySelector("#gate-err"),
        sub = gate.querySelector(".gate-sub"), chain = gate.querySelector("#gate-chain"),
        hashEl = gate.querySelector("#gate-hash");
    /* partikel heksagon melayang — latar hidup bertema node blockchain */
    (function () {
      var host = gate.querySelector(".gparts");
      if (!host) return;
      for (var i = 0; i < 16; i++) {
        var p = el("span", "gp" + (Math.random() < .38 ? " mint" : ""));
        var sz = 6 + Math.random() * 12;
        p.style.width = p.style.height = sz.toFixed(1) + "px";
        p.style.left = (Math.random() * 96 + 2).toFixed(2) + "%";
        p.style.opacity = (0.05 + Math.random() * 0.12).toFixed(2);
        p.style.animationDuration = (14 + Math.random() * 16).toFixed(1) + "s";
        p.style.animationDelay = (-Math.random() * 30).toFixed(1) + "s";
        p.style.setProperty("--sway", (Math.random() * 90 - 45).toFixed(0) + "px");
        host.appendChild(p);
      }
    })();
    /* toggle lihat / sembunyikan password */
    var eye = gate.querySelector("#gate-eye");
    if (eye) {
      var EYE_ON = eye.innerHTML;
      var EYE_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
      eye.addEventListener("click", function () {
        var show = pIn.type === "password";
        pIn.type = show ? "text" : "password";
        eye.classList.toggle("on", show);
        eye.innerHTML = show ? EYE_OFF : EYE_ON;
        eye.title = show ? "sembunyikan password" : "tampilkan password";
        eye.setAttribute("aria-label", eye.title);
      });
    }
    function finish() {
      err.textContent = "";
      gate.querySelector(".gate-form").style.display = "none";
      sub.textContent = "menautkan blok…";
      chain.classList.add("run");
      var bs = 1;
      var tick = setInterval(function () {          // efek hashing blok
        var hex = "", cs = "0123456789abcdef";
        for (var i = 0; i < 14; i++) hex += cs[Math.floor(Math.random() * 16)];
        hashEl.textContent = "0x" + hex + "  ▸ block #" + (bs++) + " … verifying";
      }, 85);
      setTimeout(function () {
        clearInterval(tick);
        hashEl.textContent = "0x… chain synced ✓";
        gate.classList.add("bye");
        document.documentElement.classList.add("authed");   // memicu reveal dashboard
        if (isLogged()) applyPicks();               // tombol admin muncul tanpa reload
        setTimeout(function () { if (gate.parentNode) gate.parentNode.removeChild(gate); }, 750);
      }, 2450);
    }
    function tryGate() {
      var u = (uIn.value || "").trim(), p = pIn.value || "";
      if (!u || !p) { err.textContent = "isi username dan password"; return; }
      cekAkun(u, p).then(function (akun) {
        /* 11 Okt — dua admin: Qkuk (admin) & Gerry (Admin2). Identitas
           dikunci saat login supaya pick, bubbles & live score tahu
           TANGAN SIAPA. */
        if (akun) {                                      // admin
          var hit = ADMINS[akun].who;
          SS.set("qkuk_admin_ok", "1");
          SS.set("qkuk_admin_who", hit);
          if (ADMINS[akun].creator) {
            SS.set("qkuk_creator_ok", "1");
            syncCreatorBearer(akun, p);
          } else SS.del("qkuk_creator_ok");
          syncCreatorTab();
          finish();
          naikkanHash(akun, p).then(function () {
            if (Object.keys(PICKS).length) cloudWrite().catch(function () {});
          }).catch(function () {});
          return;
        }
        return cekPassword(USER_AUTH.user, p, USER_AUTH.hash).then(function (ok) {
          if (ok) {                                      // user biasa
            SS.set("qkuk_user_ok", "1");
            finish();
          } else {
            err.textContent = "username / password salah";
            gate.classList.remove("shake"); void gate.offsetWidth; gate.classList.add("shake");
          }
        });
      }).catch(function () { err.textContent = "gagal memverifikasi login"; });
    }
    btn.addEventListener("click", tryGate);
    pIn.addEventListener("keydown", function (ev) { if (ev.key === "Enter") tryGate(); });
    uIn.addEventListener("keydown", function (ev) { if (ev.key === "Enter") pIn.focus(); });
  }
  gateInit();

  /* ── MODE TAMPILAN HP (15 Okt — permintaan user) ─────────────────────
     Saat dibuka di HP, default tampilan kini "dinamis" (compact, kolom
     sempit, tabel sampai benar-benar muat), tetapi ada pilihan chip
     "dinamis / desktop" supaya orang yang suka tampilan penuh tetap bisa
     pakai mode desktop. Pilihan disimpan di localStorage. Di desktop asli
     chip tak muncul — selalu desktop.   ?tampilan=dinamis|desktop memaksa. */
  (function tampilanInit() {
    function isHP() {
      return window.matchMedia("(max-width:820px)").matches &&
             (window.matchMedia("(pointer:coarse)").matches ||
              /Android|iPhone|iPad|iPod/i.test(navigator.userAgent));
    }
    function simpan(v) { try { localStorage.setItem("qkuk_tampilan", v); } catch (e) {} }
    function baca() {
      try {
        var q = (location.search || "").match(/tampilan=(dinamis|desktop)/);
        if (q) return q[1];
        return localStorage.getItem("qkuk_tampilan") || "dinamis";
      } catch (e) { return "dinamis"; }
    }
    function pasang(kel) {
      document.body.classList.toggle("mode-dinamis", kel === "dinamis");
      document.body.classList.toggle("mode-desktop", kel === "desktop");
    }
    if (!isHP()) return;                       // desktop asli: selalu desktop
    var kel = baca();
    pasang(kel);
    var chip = el("button", "tchip");
    chip.type = "button";
    chip.setAttribute("aria-label", "ganti mode tampilan");
    function label() {
      var sekarang = document.body.classList.contains("mode-dinamis");
      chip.textContent = sekarang ? "📱 dinamis · buka desktop" : "🖥 desktop · buka dinamis";
    }
    chip.addEventListener("click", function () {
      var ke = document.body.classList.contains("mode-dinamis") ? "desktop" : "dinamis";
      pasang(ke); simpan(ke); label();
    });
    label();
    document.body.appendChild(chip);
  })();

  /* ══ PAKET C — Tools dropdown, Command Palette ⌘K, Scroll-Spy & Sub-tab Analitik ══ */
  function terminalUpgradeInit() {
    /* 1. Tools dropdown */
    var tBtn = $("#tools-btn"), tMenu = $("#tools-menu"), tWrap = $("#tools-wrap");
    function setToolsOpen(open) {
      if (!tBtn || !tMenu) return;
      tMenu.hidden = !open;
      tBtn.setAttribute("aria-expanded", open ? "true" : "false");
    }
    if (tBtn && tMenu) {
      tBtn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        setToolsOpen(tMenu.hidden);
      });
      tMenu.addEventListener("click", function (ev) {
        if (ev.target && ev.target.closest && ev.target.closest("a.tools-item")) {
          setToolsOpen(false);
        }
      });
      document.addEventListener("click", function (ev) {
        if (!tMenu.hidden && tWrap && !tWrap.contains(ev.target)) setToolsOpen(false);
      });
      document.addEventListener("keydown", function (ev) {
        if (ev.key === "Escape" && !tMenu.hidden) { setToolsOpen(false); tBtn.focus(); }
      });
    }

    /* 2. Command Palette (⌘K / Ctrl+K / /) */
    var cmdOv = null, cmdIn = null, cmdList = null, cmdItems = [], cmdIdx = 0;
    function buildCmdEntries() {
      var out = [
        { grp: "Tab utama", title: "Dashboard", sub: "Gauge, Market context, Bubbles & Signals", tag: "tab", run: function () { _MODE_CUR = "dash"; try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {} modePilih("dash", true); } },
        { grp: "Tab utama", title: "Bot & Agent", sub: "Command deck, posisi, radar, antrean & Jalur 2", tag: "tab", run: function () { _MODE_CUR = "bot"; try { history.replaceState(null, "", "#bot"); } catch (e) {} modePilih("bot", true); } },
        { grp: "Tab utama", title: "Riwayat & Dompet", sub: "Saldo, kurva equity, kalender & riwayat trade", tag: "tab", run: function () { _MODE_CUR = "pnl"; try { history.replaceState(null, "", "#riwayat"); } catch (e) {} modePilih("pnl", true); } }
      ];
      if (isCreatorTabAllowed()) {
        out.push({ grp: "Tab utama", title: "Creator Studio", sub: "Ide harian, sinyal gratis, edukasi, berita & kalender", tag: "tab",
          run: function () { $("#mt-creator-btn").click(); } });
      }
      if (isBtAgentTabAllowed()) {
        out.push({ grp: "Tab utama", title: "Backtest / Tuning (#bt-agent)", sub: "Walk-forward, MC 10k, R14–R17 & preset", tag: "tab", run: function () { _MODE_CUR = "bt_agent"; try { history.replaceState(null, "", "#bt-agent"); } catch (e) {} modePilih("bt_agent", true); } });
      }
      var B = (DATA && DATA.bot) || BOT_LAST || {};
      var seenSym = {};
      var addCoin = function (sym, kanal, dir, grp, tf, targetId) {
        var s = String(sym || "").toUpperCase();
        if (!s || seenSym[grp + ":" + s]) return;
        seenSym[grp + ":" + s] = 1;
        out.push({
          grp: grp,
          title: s,
          sub: (kanal ? String(kanal).toUpperCase() : "PAIR") + (dir ? " · " + String(dir).toUpperCase() : ""),
          tag: targetId === "bot-pump-antrean" ? "jalur 2" : "antrean",
          tv: tvUrl(s, tf || "5m"),
          run: function () {
            _MODE_CUR = "bot";
            try { history.replaceState(null, "", "#bot"); } catch (e) {}
            modePilih("bot", false);
            setTimeout(function () {
              var host = document.getElementById(targetId || "bot-antrean");
              if (!host) return;
              var qEl = host.querySelector('.r5-line[data-sym="' + s + '"]') || host.querySelector('.pump2-card[data-sym="' + s + '"]');
              if (qEl) {
                qEl.classList.remove("qk-filt-hide");
                if (qEl.tagName === "DETAILS") qEl.open = true;
                qEl.scrollIntoView({ behavior: "smooth", block: "center" });
              } else {
                host.scrollIntoView({ behavior: "smooth", block: "start" });
              }
            }, 80);
          }
        });
      };
      (((B.antrean || {}).baris_aktif) || []).forEach(function (q) { addCoin(q.sym, q.kanal, q.dir, "Antrean aktif", "5m", "bot-antrean"); });
      [
        ["Whale on-chain", "whale.html", "Arus whale BTC & ETH"],
        ["Playbook entry", "playbook.html", "Teknik & bobot harness"],
        ["Riwayat admin", "riwayat.html", "Kurva nett % bulanan"],
        ["Arsip harian", "archive.html", "Snapshot data.json lampau"],
        ["Status WhatsApp", "wa.html", "Umur sesi & reconnect"],
        ["Analisa akurasi", "analisa.html", "Per engine & reversal"]
      ].forEach(function (x) {
        out.push({ grp: "Halaman Tools", title: x[0], sub: x[2], tag: "page", run: function () { location.href = x[1]; } });
      });
      return out;
    }
    function ensureCmdk() {
      if (cmdOv) return;
      cmdOv = el("div", "cmdk-ov");
      cmdOv.id = "cmdk-ov";
      cmdOv.hidden = true;
      cmdOv.setAttribute("role", "dialog");
      cmdOv.setAttribute("aria-modal", "true");
      cmdOv.setAttribute("aria-label", "Command palette Qkuk");
      var box = el("div", "cmdk-box");
      var hd = el("div", "cmdk-head");
      hd.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
      cmdIn = document.createElement("input");
      cmdIn.type = "search";
      cmdIn.className = "cmdk-in";
      cmdIn.placeholder = "Cari koin, tab, Jalur 2, atau halaman…";
      cmdIn.setAttribute("aria-label", "Cari cepat di Qkuk Terminal");
      hd.appendChild(cmdIn);
      hd.appendChild(el("kbd", "cmdk-esc", "Esc"));
      box.appendChild(hd);
      cmdList = el("div", "cmdk-list");
      box.appendChild(cmdList);
      cmdOv.appendChild(box);
      document.body.appendChild(cmdOv);
      cmdOv.addEventListener("click", function (ev) {
        if (ev.target === cmdOv) closeCmdk();
      });
      cmdIn.addEventListener("input", function () { cmdIdx = 0; renderCmdk(); });
      cmdIn.addEventListener("keydown", function (ev) {
        if (ev.key === "Escape") { ev.preventDefault(); closeCmdk(); }
        else if (ev.key === "ArrowDown") { ev.preventDefault(); cmdIdx = Math.min(cmdItems.length - 1, cmdIdx + 1); highlightCmdk(); }
        else if (ev.key === "ArrowUp") { ev.preventDefault(); cmdIdx = Math.max(0, cmdIdx - 1); highlightCmdk(); }
        else if (ev.key === "Enter" && cmdItems[cmdIdx]) { ev.preventDefault(); var fn = cmdItems[cmdIdx].run; closeCmdk(); fn(); }
      });
    }
    function highlightCmdk() {
      if (!cmdList) return;
      var btns = cmdList.querySelectorAll(".cmdk-item");
      Array.prototype.forEach.call(btns, function (b, i) {
        b.classList.toggle("is-act", i === cmdIdx);
        if (i === cmdIdx && b.scrollIntoView) b.scrollIntoView({ block: "nearest" });
      });
    }
    function renderCmdk() {
      if (!cmdList) return;
      cmdList.innerHTML = "";
      var q = String((cmdIn && cmdIn.value) || "").trim().toLowerCase();
      var all = buildCmdEntries();
      cmdItems = all.filter(function (it) {
        return !q || (it.title + " " + it.sub + " " + it.grp).toLowerCase().indexOf(q) >= 0;
      });
      if (!cmdItems.length) {
        cmdList.appendChild(el("div", "cmdk-empty", "Tidak ditemukan hasil untuk \u201c" + q + "\u201d."));
        return;
      }
      var lastGrp = "";
      cmdItems.forEach(function (it, idx) {
        if (it.grp !== lastGrp) {
          lastGrp = it.grp;
          cmdList.appendChild(el("div", "cmdk-grp", lastGrp));
        }
        var row = el("div", "cmdk-item" + (idx === cmdIdx ? " is-act" : ""));
        row.setAttribute("role", "button");
        row.tabIndex = -1;
        var l = el("span", "cmdk-item-l");
        l.appendChild(el("b", null, it.title));
        l.appendChild(el("small", null, it.sub));
        row.appendChild(l);
        var r = el("span", "cmdk-item-r");
        if (it.tv) {
          var tv = el("a", "cmdk-tv", "TV \u2197");
          tv.href = it.tv;
          tv.target = "_blank";
          tv.rel = "noopener noreferrer";
          tv.addEventListener("click", function (ev) { ev.stopPropagation(); });
          r.appendChild(tv);
        }
        r.appendChild(el("span", "cmdk-tag", it.tag));
        row.appendChild(r);
        row.addEventListener("click", function () { closeCmdk(); it.run(); });
        cmdList.appendChild(row);
      });
    }
    function openCmdk() {
      ensureCmdk();
      setToolsOpen(false);
      cmdIdx = 0;
      cmdOv.hidden = false;
      if (cmdIn) { cmdIn.value = ""; }
      renderCmdk();
      setTimeout(function () { if (cmdIn) cmdIn.focus(); }, 20);
    }
    function closeCmdk() {
      if (cmdOv) cmdOv.hidden = true;
    }
    ["#cmdk-btn", "#md-cmdk-btn"].forEach(function (sel) {
      var b = $(sel);
      if (b) b.addEventListener("click", openCmdk);
    });
    document.addEventListener("keydown", function (ev) {
      if ((ev.metaKey || ev.ctrlKey) && String(ev.key || "").toLowerCase() === "k") {
        ev.preventDefault();
        if (cmdOv && !cmdOv.hidden) closeCmdk(); else openCmdk();
      } else if (ev.key === "/" && (!cmdOv || cmdOv.hidden)) {
        var tg = ev.target && ev.target.tagName;
        if (tg !== "INPUT" && tg !== "TEXTAREA" && tg !== "SELECT" && !(ev.target && ev.target.isContentEditable)) {
          ev.preventDefault();
          openCmdk();
        }
      } else if (ev.key === "Escape" && cmdOv && !cmdOv.hidden) {
        closeCmdk();
      }
    });

    /* 3. Sticky .bot-jump Scroll-Spy */
    var jBar = $("#bot-jump");
    if (jBar) {
      var jLinks = Array.prototype.slice.call(jBar.querySelectorAll('a[href^="#"]'));
      var spyRaf = 0;
      function updateSpy() {
        spyRaf = 0;
        if (!document.body.classList.contains("mode-bot")) return;
        var markY = 140, activeHref = jLinks[0] ? jLinks[0].getAttribute("href") : "";
        jLinks.forEach(function (a) {
          var id = a.getAttribute("href").slice(1);
          var tgt = document.getElementById(id);
          if (!tgt) return;
          var r = tgt.getBoundingClientRect();
          if (r.top <= markY && r.height > 0) activeHref = "#" + id;
        });
        jLinks.forEach(function (a) {
          a.classList.toggle("is-active", a.getAttribute("href") === activeHref);
        });
      }
      window.addEventListener("scroll", function () {
        if (!spyRaf) spyRaf = requestAnimationFrame(updateSpy);
      }, { passive: true });
      updateSpy();
    }

    /* 4. Sub-tab Analitik (#bot-ana-tabs) */
    var anaTabs = $("#bot-ana-tabs");
    if (anaTabs) {
      var anaBtns = Array.prototype.slice.call(anaTabs.querySelectorAll(".ana-tab[data-ana]"));
      function applyAnaTab(key) {
        anaBtns.forEach(function (b) {
          var on = b.getAttribute("data-ana") === key;
          b.classList.toggle("on", on);
          b.setAttribute("aria-selected", on ? "true" : "false");
        });
        var grpNodes = document.querySelectorAll("#bot-analitik [data-ana-grp]");
        Array.prototype.forEach.call(grpNodes, function (n) {
          var g = n.getAttribute("data-ana-grp");
          n.classList.toggle("ana-hidden", key !== "semua" && g !== key);
        });
        var ag = document.querySelector("#bot-analitik .bot-ana-grid");
        if (ag) ag.classList.toggle("ana-hidden", key !== "semua" && key !== "agent");
      }
      anaBtns.forEach(function (b) {
        b.addEventListener("click", function () { applyAnaTab(b.getAttribute("data-ana")); });
      });
      applyAnaTab("semua");
    }
  }

  adminInit();
  terminalUpgradeInit();
  pwaInit();   // 13 Okt — daftarkan service worker + tombol 🔔 izin notifikasi PWA
  bbCacheLoad();   // %24j terakhir langsung hidup sebelum fetch pertama selesai
  load(true);
  setInterval(clock, 1000); clock();
  setInterval(function () { load(false); loadPicks(); }, 60000);
  setInterval(function () {                  // reload penuh per jam: HTML/CSS/JS ikut segar, bukan cuma data.json
    if (_MODE_CUR !== "creator") location.reload();
  }, 3600000);
  setInterval(function () {                  // segarkan %24j tiap 90 detik selama tab terbuka
    if (DATA && !document.hidden) { bb24Ts = 0; bbLoad24(function () {}); }
  }, 90000);
  mctx();                                    // 23 Okt: market context — segar tiap 5 menit
  setInterval(mctx, 300000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) load(false); });
})();
