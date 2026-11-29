/* QKUK Terminal — Agent Command Deck (Pure High-DPI 2D Canvas Telemetry HUD)
   Zero Three.js / Zero WebGL / Zero external CDN — crisp Retina vector motion graphics:
     1. NEURAL — Jaringan Otak Korteks 12 Agent + Comet Signal Pulses + Interaksi Node
     2. DEBAT  — Pertarungan Taktis Banteng (Bull) vs Beruang (Bear) → Vonis Trader
     3. SHIELD — Radar Harga Live, Force-Field TP, Horizon Entry & Perisai Trailing SL */
(function () {
  "use strict";

  var AGENTS = [
    /* Hemisfer Kiri — 6 Panel Analis */
    { id: "technical",      nama: "TECHNICAL",  side: -1, idx: 0, peran: "skor QKUK & lantai arah" },
    { id: "microstructure", nama: "MICRO",      side: -1, idx: 1, peran: "footprint / CVD / OI" },
    { id: "structure",      nama: "STRUCTURE",  side: -1, idx: 2, peran: "OB / FVG / iFVG / S-R" },
    { id: "regime",         nama: "REGIME",     side: -1, idx: 3, peran: "skor regime 0–100" },
    { id: "memory",         nama: "MEMORY",     side: -1, idx: 4, peran: "histori trade serupa" },
    { id: "fade",           nama: "FADE",       side: -1, idx: 5, peran: "deteksi crowding" },
    /* Hemisfer Kanan — 6 Sistem Eksekusi & Risiko */
    { id: "trader",         nama: "ENTRY AI",   side:  1, idx: 0, peran: "setuju / tolak / tunggu" },
    { id: "posisi_ai",      nama: "POSISI AI",  side:  1, idx: 1, peran: "trail / SL / tahan" },
    { id: "btc_agent",      nama: "BTC MON",    side:  1, idx: 2, peran: "bias BTC 5m–4h" },
    { id: "timemachine",    nama: "TM v3",      side:  1, idx: 3, peran: "replay 5m + biaya 0,20%" },
    { id: "riset",          nama: "RISET",      side:  1, idx: 4, peran: "audit harian & OOS 30%" },
    { id: "broker",         nama: "BROKER",     side:  1, idx: 5, peran: "eksekusi Binance CROSSED" }
  ];

  /* Inter-hemispheric & intra-cortical neural pathways (agentId -> agentId or "core") */
  var LINKS = [
    /* Analysts -> Corpus Callosum Core */
    ["technical", "core"], ["microstructure", "core"], ["structure", "core"],
    ["regime", "core"], ["memory", "core"], ["fade", "core"],
    /* Core -> Execution Systems */
    ["core", "trader"], ["core", "posisi_ai"], ["core", "btc_agent"],
    ["core", "timemachine"], ["core", "riset"], ["core", "broker"],
    /* Direct Cross-Hemisphere Corpus Callosum Bridges */
    ["technical", "trader"], ["structure", "timemachine"], ["regime", "btc_agent"],
    ["memory", "riset"], ["microstructure", "posisi_ai"], ["fade", "trader"],
    /* Intra-Hemisphere Cortical Arcs */
    ["technical", "microstructure"], ["microstructure", "structure"],
    ["structure", "regime"], ["regime", "memory"], ["memory", "fade"],
    ["trader", "posisi_ai"], ["posisi_ai", "broker"], ["btc_agent", "trader"],
    ["timemachine", "trader"], ["riset", "trader"], ["trader", "broker"]
  ];

  var VIEW_TABS = [
    { id: "neural", lbl: "Otak Neural 12",    hint: "Jaringan korteks 12 agent saling berkomunikasi real-time" },
    { id: "debat",  lbl: "Banteng vs Beruang", hint: "Pertarungan taktis Banteng (Bull) vs Beruang (Bear)" },
    { id: "shield", lbl: "Shield SL / TP",    hint: "Radar harga live, Force-Field TP & Perisai Trailing SL" }
  ];

  var C = {
    bg0:    "#060B09",
    bg1:    "#0C1511",
    s1:     "#0D1713",
    line:   "#1B2B24",
    line2:  "#263D33",
    mint:   "#6EE7B7",
    up:     "#2DD4A7",
    upDeep: "#0E4A3A",
    dn:     "#E8877C",
    dnDeep: "#59231F",
    gold:   "#D8C89A",
    amber:  "#F5C45C",
    fg:     "#EEF4F1",
    fg2:    "#9CB0A6",
    fg3:    "#5C7369",
    idle:   "#476156"
  };

  var FONT_MONO = "'Geist Mono', ui-monospace, SFMono-Regular, Menlo, monospace";
  var REDUCED = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  function el(tag, cls, txt) {
    var d = document.createElement(tag);
    if (cls) d.className = cls;
    if (txt != null) d.textContent = txt;
    return d;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function statusColor(st) {
    if (st === "up") return C.up;
    if (st === "dn") return C.dn;
    if (st === "warn") return C.amber;
    if (st === "active") return C.mint;
    return C.idle;
  }

  function statusRgba(st, a) {
    if (st === "up") return "rgba(45,212,167," + a + ")";
    if (st === "dn") return "rgba(232,135,124," + a + ")";
    if (st === "warn") return "rgba(245,196,92," + a + ")";
    if (st === "active") return "rgba(110,231,183," + a + ")";
    return "rgba(92,115,105," + a + ")";
  }

  function statusCss(st) {
    if (st === "up" || st === "active") return "pos";
    if (st === "dn") return "neg";
    if (st === "warn") return "warn";
    return "mut";
  }

  function fmtPx(v) {
    var f = Number(v);
    if (!isFinite(f)) return "—";
    var a = Math.abs(f);
    return a >= 1000 ? f.toFixed(2) : a >= 1 ? f.toFixed(4) : a >= 0.01 ? f.toFixed(5) : f.toFixed(7);
  }

  function fmtPct(v) {
    var f = Number(v);
    if (!isFinite(f)) return "—";
    return (f >= 0 ? "+" : "") + f.toFixed(2) + "%";
  }

  function rrect(ctx, x, y, w, h, r) {
    var rr = Math.min(r || 0, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function drawPill(ctx, x, y, text, opts) {
    opts = opts || {};
    var padX = opts.padX != null ? opts.padX : 9;
    var h = opts.h || 20;
    var font = opts.font || ("600 10px " + FONT_MONO);
    ctx.font = font;
    var tw = ctx.measureText(text).width;
    var dotSpace = opts.dot ? 10 : 0;
    var w = tw + padX * 2 + dotSpace;
    var bx = opts.align === "center" ? x - w * 0.5 : (opts.align === "right" ? x - w : x);
    var by = y - h * 0.5;
    rrect(ctx, bx, by, w, h, opts.r != null ? opts.r : h * 0.5);
    ctx.fillStyle = opts.bg || "rgba(7,13,10,0.88)";
    ctx.fill();
    ctx.strokeStyle = opts.border || "rgba(110,231,183,0.32)";
    ctx.lineWidth = opts.lw || 1;
    ctx.stroke();

    var tx = bx + padX;
    if (opts.dot) {
      ctx.beginPath();
      ctx.arc(tx + 3, y, 2.8, 0, Math.PI * 2);
      ctx.fillStyle = opts.dot;
      ctx.fill();
      tx += 10;
    }
    ctx.fillStyle = opts.color || C.fg;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(text, tx, y + 0.5);
    return { x: bx, y: by, w: w, h: h };
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     STATE & TELEMETRY EXTRACTOR
     ═══════════════════════════════════════════════════════════════════════════ */
  var S = {
    inited: false,
    host: null,
    stage: null,
    canvas: null,
    ctx: null,
    hudTL: null,
    hudBR: null,
    badge: null,
    subBar: null,
    footer: null,
    w: 760,
    h: 520,
    dpr: 1,
    view: "neural",
    paused: REDUCED,
    expanded: false,
    visible: true,
    raf: 0,
    lastT: 0,
    t: 0,
    selectedAgent: null,
    hoveredAgent: null,
    selectedShieldIdx: 0,
    ptr: { x: -999, y: -999, inside: false },

    /* Animated particles / pulses */
    comets: [],
    ripples: [],
    dust: [],
    sparks: [],
    debClashRatio: 0.5,
    nodeCoords: {},
    priceHistory: {},

    /* Parsed live telemetry */
    state: {
      mode: "live",
      margin: "CROSSED",
      leverage: 50,
      modal: 30,
      equity: 30,
      delta: 0,
      dompetUsdt: null,
      notionalUsd: 0,
      efektifX: 0,
      regimeLabel: "NEUTRAL",
      regimeSkor: 50,
      focusSym: "",
      focusTahap: "idle",
      focusAktif: false,
      focusNote: "",
      openCount: 0,
      queueCount: 0,
      agentStatus: {},
      agentDetail: {},
      coins: [],
      debate: {
        sym: "BTC",
        bullScore: 1,
        bearScore: 1,
        bullClaims: [],
        bearClaims: [],
        verdict: "TUNGGU",
        yakin: 0,
        note: ""
      },
      shields: []
    }
  };

  function seedParticles() {
    S.comets = [];
    for (var i = 0; i < LINKS.length; i++) {
      var lk = LINKS[i];
      S.comets.push({
        linkIdx: i,
        from: lk[0],
        to: lk[1],
        p: (i * 0.137) % 1,
        speed: 0.24 + (i % 5) * 0.055,
        dir: (i % 3 === 0) ? -1 : 1
      });
    }
    S.dust = [];
    for (var j = 0; j < 44; j++) {
      S.dust.push({
        x: Math.random(),
        y: Math.random(),
        r: 0.7 + Math.random() * 1.4,
        vx: (Math.random() - 0.5) * 0.012,
        vy: -0.006 - Math.random() * 0.012,
        a: 0.12 + Math.random() * 0.28,
        ph: Math.random() * Math.PI * 2
      });
    }
    S.sparks = [];
    for (var k = 0; k < 42; k++) {
      S.sparks.push(makeSpark(0.5, 0.5, k % 2 === 0 ? 1 : -1));
    }
  }

  function makeSpark(nx, ny, side) {
    var ang = (Math.random() - 0.5) * Math.PI * 1.85;
    var spd = 45 + Math.random() * 155;
    return {
      x: nx, y: ny,
      vx: Math.cos(ang) * spd * (side > 0 ? 0.9 : -0.9) + (Math.random() - 0.5) * 80,
      vy: Math.sin(ang) * spd - 20,
      life: Math.random(),
      maxLife: 0.45 + Math.random() * 0.65,
      size: 1.1 + Math.random() * 2.1,
      isBull: side > 0
    };
  }

  function spawnRipple(id, color) {
    if (S.ripples.length > 26) S.ripples.shift();
    S.ripples.push({ id: id, color: color, p: 0 });
  }

  function parseLiveState(B) {
    var st = S.state;
    if (!B) return;
    st.mode = String(B.mode || "live").toLowerCase();
    st.margin = String(B.margin || "CROSSED").toUpperCase();
    st.leverage = B.leverage != null ? B.leverage : 50;
    var EL = B.equity_live || {};
    st.modal = B.modal != null ? Number(B.modal) : (EL.modal != null ? Number(EL.modal) : 30);
    st.equity = EL.sekarang != null ? Number(EL.sekarang) : st.modal;
    st.delta = EL.delta != null ? Number(EL.delta) : 0;
    st.dompetUsdt = (B.dompet_binance && B.dompet_binance.usdt != null) ? Number(B.dompet_binance.usdt) : null;
    var rc = B.risiko_crossed || {};
    st.notionalUsd = rc.notional_usd != null ? Number(rc.notional_usd) : 0;
    st.efektifX = rc.efektif_x != null ? Number(rc.efektif_x) : 0;

    var reg = ((B.pertahanan || {}).regime) || {};
    st.regimeLabel = String(reg.label || "NEUTRAL").toUpperCase();
    st.regimeSkor = reg.skor != null ? Number(reg.skor) : 50;

    var F = ((B.ai || {}).fokus) || {};
    st.focusSym = String(F.sym || "").toUpperCase();
    st.focusTahap = String(F.tahap || "idle").toLowerCase();
    st.focusAktif = !!(F.aktif && st.focusSym && st.focusTahap !== "istirahat");
    st.focusNote = F.catatan || "";

    var open = B.terbuka || [];
    var queue = ((B.antrean || {}).baris_aktif || (B.antrean || {}).baris || []);
    st.openCount = open.length;
    st.queueCount = queue.length;

    /* ── Agent status & Debate extraction ── */
    var aSt = {}, aDet = {};
    var cycles = ((B.panel || {}).siklus) || [];
    var latest = cycles[0] || {};
    var kands = latest.kandidat || [];
    var activeAnalysts = {};
    kands.forEach(function (k) {
      ((k.panel || {}).klaim || []).forEach(function (c) {
        if (c.analis) activeAnalysts[c.analis] = c;
      });
    });

    /* Build Live Debate Arena payload */
    var debK = kands[0] || null;
    if (st.focusSym && kands.length) {
      kands.forEach(function (k) {
        if (String(k.sym || "").toUpperCase() === st.focusSym) debK = k;
      });
    }
    var bullClaims = [], bearClaims = [];
    var bullScore = 0, bearScore = 0;
    var debSym = debK ? String(debK.sym || "").replace("USDT", "") : (st.focusSym.replace("USDT", "") || "BTC");
    var debVerdict = "TUNGGU", debYakin = 0, debNote = "";

    if (debK) {
      var dirK = String(debK.dir || "").toLowerCase();
      ((debK.panel || {}).klaim || []).forEach(function (c) {
        var ar = String(c.arah || "").toLowerCase();
        var w = Math.max(0.5, Number(c.keyakinan || c.skor || 60) / 50);
        var txt = String(c.analis || "analis").toUpperCase() + ": " + String(c.ringkas || c.pesan || ar).slice(0, 44);
        var isBull = ar === "long" || ar === "naik" || (ar === "dukung" && dirK === "long") || (ar === "lawan" && dirK === "short");
        var isBear = ar === "short" || ar === "turun" || (ar === "dukung" && dirK === "short") || (ar === "lawan" && dirK === "long");
        if (isBull) { bullScore += w; bullClaims.push(txt); }
        else if (isBear) { bearScore += w; bearClaims.push(txt); }
      });
      var llm = debK.llm || {};
      var aksi = String(llm.aksi || "").toLowerCase();
      debVerdict = (aksi === "setuju" || aksi === "kecilkan") ? "SETUJU"
        : aksi === "tolak" ? "TOLAK" : "TUNGGU";
      debYakin = Number(llm.keyakinan || 0);
      debNote = llm.alasan || debK.alasan || "";
    }
    if (!bullClaims.length && !bearClaims.length) {
      var btc = B.btc_agent || {};
      var bTxt = String(btc.arah || btc.ringkas || "").toLowerCase();
      if (bTxt.indexOf("bear") >= 0 || bTxt.indexOf("turun") >= 0) {
        bearScore += 2.2;
        bearClaims.push("BTC MON: " + String(btc.ringkas || "struktur bearish").slice(0, 42));
      } else if (bTxt.indexOf("bull") >= 0 || bTxt.indexOf("naik") >= 0) {
        bullScore += 2.2;
        bullClaims.push("BTC MON: " + String(btc.ringkas || "struktur bullish").slice(0, 42));
      }
      if (st.regimeSkor < 45) {
        bearScore += 1.9;
        bearClaims.push("REGIME: " + st.regimeLabel + " (" + Math.round(st.regimeSkor) + "/100)");
      } else if (st.regimeSkor > 58) {
        bullScore += 1.9;
        bullClaims.push("REGIME: " + st.regimeLabel + " (" + Math.round(st.regimeSkor) + "/100)");
      } else {
        bullScore += 1.1; bearScore += 1.1;
        bullClaims.push("REGIME: seimbang (" + Math.round(st.regimeSkor) + "/100)");
        bearClaims.push("REGIME: waspada volatilitas");
      }
      if (!bullClaims.length) bullClaims.push("MENUNGGU: konfirmasi reclaim / breakout");
      if (!bearClaims.length) bearClaims.push("MENUNGGU: tekanan supply / breakdown");
      if (!debNote) {
        debNote = "Regime " + st.regimeLabel + " (" + Math.round(st.regimeSkor) + "/100) · " + (btc.ringkas || "menunggu debat kandidat berikutnya");
      }
    }
    st.debate = {
      sym: debSym,
      bullScore: Math.max(0.4, bullScore),
      bearScore: Math.max(0.4, bearScore),
      bullClaims: bullClaims.slice(0, 3),
      bearClaims: bearClaims.slice(0, 3),
      verdict: debVerdict,
      yakin: debYakin,
      note: String(debNote).slice(0, 128)
    };

    /* Per-agent statuses */
    AGENTS.forEach(function (ag) {
      var id = ag.id, s = "idle", det = ag.peran;
      if (activeAnalysts[id]) {
        var cl = activeAnalysts[id];
        var ar = String(cl.arah || "").toLowerCase();
        s = (ar === "long" || ar === "dukung" || ar === "setuju") ? "up"
          : (ar === "short" || ar === "lawan" || ar === "tolak") ? "dn" : "active";
        det = cl.ringkas || cl.pesan || ag.peran;
      } else if (id === "regime") {
        s = st.regimeLabel.indexOf("OFF") >= 0 || st.regimeLabel === "PANIK" ? "dn"
          : st.regimeLabel.indexOf("ON") >= 0 ? "up" : "warn";
        det = st.regimeLabel + " (" + Math.round(st.regimeSkor) + "/100)";
      } else if (id === "btc_agent") {
        var btc2 = B.btc_agent || {};
        var bT2 = String(btc2.arah || btc2.ringkas || "").toLowerCase();
        if (bT2) {
          s = bT2.indexOf("bull") >= 0 || bT2.indexOf("naik") >= 0 ? "up"
            : bT2.indexOf("bear") >= 0 || bT2.indexOf("turun") >= 0 ? "dn" : "warn";
          det = btc2.ringkas || btc2.peringatan || ag.peran;
        }
      } else if (id === "trader") {
        var ah = B.agent_hari || {};
        s = st.focusAktif ? "active" : (ah.n ? "warn" : "active");
        det = st.focusAktif ? "menilai " + st.focusSym.replace("USDT", "") + " (" + st.focusTahap + ")"
          : (ah.n ? "hari ini: setuju " + (ah.setuju || 0) + " · tolak " + (ah.tolak || 0) : "siaga penuh (" + st.mode.toUpperCase() + ")");
      } else if (id === "posisi_ai") {
        s = st.openCount > 0 ? "up" : "idle";
        det = st.openCount > 0 ? "mengawal " + st.openCount + " posisi LIVE" : "standby (0 posisi terbuka)";
      } else if (id === "timemachine") {
        var tm = ((B.pertahanan || {}).timemachine) || {};
        s = tm.n ? "active" : "warn";
        det = tm.n ? "TM v3 aktif · " + tm.n + " evaluasi" : "TM v3 siap (biaya 0,20% RT)";
      } else if (id === "riset") {
        var ev = B.evaluasi || {};
        s = ev.tanggal ? "active" : "idle";
        det = ev.tanggal ? "review " + ev.tanggal + " · OOS 30%" : "audit harian 00:00 WIB";
      } else if (id === "broker") {
        s = st.mode === "live" ? "up" : "warn";
        det = st.mode.toUpperCase() + " · " + st.margin + " · x" + st.leverage + " · " + st.openCount + "/" + (B.maks_posisi || 20);
      } else if (st.focusAktif || st.queueCount > 0) {
        s = "active";
      }
      aSt[id] = s;
      aDet[id] = String(det).slice(0, 96);
    });
    st.agentStatus = aSt;
    st.agentDetail = aDet;

    /* Active coins strip for Neural Cortex */
    var coins = [], seen = {};
    open.forEach(function (p) {
      var sym = String(p.sym || "").toUpperCase();
      if (!sym || seen[sym]) return;
      seen[sym] = 1;
      coins.push({
        sym: sym.replace("USDT", ""),
        full: sym,
        kind: "open",
        dir: String(p.dir || "").toLowerCase(),
        pnl: p.upnl_usd != null ? Number(p.upnl_usd) : null
      });
    });
    if (st.focusSym && !seen[st.focusSym]) {
      seen[st.focusSym] = 1;
      coins.push({
        sym: st.focusSym.replace("USDT", ""),
        full: st.focusSym,
        kind: "focus",
        dir: String(F.dir || "").toLowerCase(),
        pnl: null
      });
    }
    queue.forEach(function (q) {
      if (coins.length >= 6) return;
      var sym = String(q.sym || "").toUpperCase();
      if (!sym || seen[sym]) return;
      seen[sym] = 1;
      coins.push({
        sym: sym.replace("USDT", ""),
        full: sym,
        kind: "queue",
        dir: String(q.dir || "").toLowerCase(),
        pnl: null
      });
    });
    st.coins = coins.slice(0, 6);

    /* Position Shield payloads (open live positions first, fallback to queued preview) */
    var shields = [];
    open.forEach(function (p) {
      var en = Number(p.entry), sl = Number(p.sl_kini || p.sl), tp = Number(p.tp);
      var px = Number(p.harga_kini != null ? p.harga_kini : p.entry);
      if (isFinite(en) && isFinite(sl) && isFinite(tp) && en > 0) {
        shields.push({
          sym: String(p.sym || "").replace("USDT", ""),
          dir: String(p.dir || "long").toLowerCase(),
          entry: en, sl: sl, slAwal: Number(p.sl || sl), tp: tp, price: isFinite(px) ? px : en,
          trail: !!p.trail_aktif,
          upnl: p.upnl_usd != null ? Number(p.upnl_usd) : null,
          rNow: p.r_kini != null ? Number(p.r_kini) : null,
          live: true,
          kanal: String(p.kanal || "").toUpperCase()
        });
      }
    });
    if (!shields.length) {
      queue.slice(0, 5).forEach(function (q) {
        var en = Number(q.entry), sl = Number(q.sl), tp = Number(q.tp);
        var px = Number((q.candle && q.candle.harga != null) ? q.candle.harga : q.entry);
        if (isFinite(en) && isFinite(sl) && isFinite(tp) && en > 0) {
          shields.push({
            sym: String(q.sym || "").replace("USDT", ""),
            dir: String(q.dir || "long").toLowerCase(),
            entry: en, sl: sl, slAwal: sl, tp: tp, price: isFinite(px) ? px : en,
            trail: false, upnl: null, rNow: null,
            live: false,
            kanal: String(q.kanal || "").toUpperCase()
          });
        }
      });
    }
    st.shields = shields;
    if (S.selectedShieldIdx >= shields.length) S.selectedShieldIdx = 0;

    if (!st.focusNote) {
      var al = ((B.agent_log || {}).baris) || [];
      if (al.length) {
        var r0 = al[0];
        st.focusNote = "[" + (r0.tahap || "siklus") + " · " + (r0.dari || "agent")
          + (r0.sym ? " · " + r0.sym : "") + "] " + String(r0.pesan || "").slice(0, 110);
      } else if (st.openCount > 0) {
        st.focusNote = "mengawal " + st.openCount + " posisi LIVE (" + st.margin + " · x" + st.leverage + ")";
      } else if (st.queueCount > 0) {
        st.focusNote = "memantau " + st.queueCount + " kandidat antrean · regime " + st.regimeLabel + " (" + Math.round(st.regimeSkor) + "/100)";
      } else {
        st.focusNote = "siaga penuh (" + st.mode.toUpperCase() + " · " + st.margin + ") · regime " + st.regimeLabel + " (" + Math.round(st.regimeSkor) + "/100)";
      }
    }
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     DOM & CONTROLS
     ═══════════════════════════════════════════════════════════════════════════ */
  function setView(v) {
    if (v !== "neural" && v !== "debat" && v !== "shield") v = "neural";
    S.view = v;
    if (S.host) {
      Array.prototype.forEach.call(S.host.querySelectorAll(".a3d-tab"), function (b) {
        var on = b.getAttribute("data-v") === v;
        b.className = "a3d-tab" + (on ? " on" : "");
        b.setAttribute("aria-selected", on ? "true" : "false");
      });
    }
    refreshSubBar();
    refreshFooter();
    if (S.paused) renderFrame(0.016);
  }

  function buildDOM(host) {
    host.innerHTML = "";
    S.host = host;

    var head = el("div", "bot-eq-h a3d-head");
    var left = el("span", "a3d-title");
    left.appendChild(el("i", "a3d-dot"));
    left.appendChild(document.createTextNode("Agent Command Deck · Live Telemetry"));
    head.appendChild(left);

    var tabs = el("div", "a3d-tabs");
    tabs.setAttribute("role", "tablist");
    VIEW_TABS.forEach(function (vt) {
      var b = el("button", "a3d-tab" + (S.view === vt.id ? " on" : ""), vt.lbl);
      b.type = "button";
      b.setAttribute("role", "tab");
      b.setAttribute("data-v", vt.id);
      b.setAttribute("aria-selected", S.view === vt.id ? "true" : "false");
      b.title = vt.hint;
      b.addEventListener("click", function () { setView(vt.id); });
      tabs.appendChild(b);
    });
    head.appendChild(tabs);

    var right = el("div", "a3d-ctrl");
    S.badge = el("b", "a3d-badge pos", "LIVE · 12 AGENT");
    right.appendChild(S.badge);

    var bPause = el("button", "a3d-btn" + (S.paused ? " on" : ""), S.paused ? "jalan" : "jeda");
    bPause.type = "button";
    bPause.setAttribute("aria-pressed", S.paused ? "true" : "false");
    bPause.addEventListener("click", function () {
      S.paused = !S.paused;
      bPause.textContent = S.paused ? "jalan" : "jeda";
      bPause.className = "a3d-btn" + (S.paused ? " on" : "");
      bPause.setAttribute("aria-pressed", S.paused ? "true" : "false");
      if (!S.paused && !S.raf) { S.lastT = 0; S.raf = requestAnimationFrame(loop); }
    });

    var bExpand = el("button", "a3d-btn", "layar penuh");
    bExpand.type = "button";
    bExpand.title = "Perbesar / kembalikan ukuran Command Deck";
    bExpand.setAttribute("aria-pressed", "false");
    bExpand.addEventListener("click", function () {
      S.expanded = !S.expanded;
      host.classList.toggle("expanded", S.expanded);
      bExpand.className = "a3d-btn" + (S.expanded ? " on" : "");
      bExpand.textContent = S.expanded ? "kecilkan" : "layar penuh";
      bExpand.setAttribute("aria-pressed", S.expanded ? "true" : "false");
      setTimeout(resize, 40);
    });

    var bReset = el("button", "a3d-btn", "reset");
    bReset.type = "button";
    bReset.addEventListener("click", function () {
      S.selectedAgent = null;
      S.hoveredAgent = null;
      S.selectedShieldIdx = 0;
      refreshSubBar();
      refreshFooter();
      if (S.paused) renderFrame(0.016);
    });

    right.appendChild(bPause);
    right.appendChild(bExpand);
    right.appendChild(bReset);
    head.appendChild(right);
    host.appendChild(head);

    var stage = el("div", "a3d-stage");
    stage.setAttribute("role", "img");
    stage.setAttribute("aria-label", "Visualisasi interaktif 2D Retina Command Deck untuk Otak Neural 12 Agent, Debat Banteng vs Beruang, dan Shield SL/TP");
    var canvas = el("canvas", "a3d-canvas");
    stage.appendChild(canvas);

    var hudTL = el("div", "a3d-hud tl", "LIVE · HOVER / KLIK NODE AGENT");
    hudTL.id = "a3d-hud-tl";
    stage.appendChild(hudTL);

    var hudBR = el("div", "a3d-hud br", "—");
    hudBR.id = "a3d-hud-br";
    stage.appendChild(hudBR);

    host.appendChild(stage);
    S.stage = stage;
    S.canvas = canvas;
    S.ctx = canvas.getContext("2d");
    S.hudTL = hudTL;
    S.hudBR = hudBR;

    S.subBar = el("div", "a3d-chips");
    host.appendChild(S.subBar);

    S.footer = el("div", "a3d-foot", "Memuat telemetri 12 agent harness…");
    host.appendChild(S.footer);

    bindPointer(stage);
  }

  function bindPointer(stage) {
    stage.addEventListener("pointermove", function (e) {
      var rect = stage.getBoundingClientRect();
      S.ptr.x = e.clientX - rect.left;
      S.ptr.y = e.clientY - rect.top;
      S.ptr.inside = true;
      if (S.view === "neural") {
        var hit = hitTestAgent(S.ptr.x, S.ptr.y);
        if (hit !== S.hoveredAgent) {
          S.hoveredAgent = hit;
          stage.style.cursor = hit ? "pointer" : "crosshair";
          refreshFooter();
          if (S.paused) renderFrame(0.016);
        }
      } else {
        stage.style.cursor = "crosshair";
      }
    });
    stage.addEventListener("pointerleave", function () {
      S.ptr.inside = false;
      S.hoveredAgent = null;
      stage.style.cursor = "crosshair";
      refreshFooter();
      if (S.paused) renderFrame(0.016);
    });
    stage.addEventListener("click", function (e) {
      if (S.view !== "neural") return;
      var rect = stage.getBoundingClientRect();
      var hit = hitTestAgent(e.clientX - rect.left, e.clientY - rect.top);
      S.selectedAgent = (S.selectedAgent === hit) ? null : hit;
      refreshSubBar();
      refreshFooter();
      if (S.paused) renderFrame(0.016);
    });
  }

  function hitTestAgent(mx, my) {
    var best = null, bestD = 34;
    for (var i = 0; i < AGENTS.length; i++) {
      var id = AGENTS[i].id;
      var pt = S.nodeCoords[id];
      if (!pt) continue;
      var dx = mx - pt.x, dy = my - pt.y;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d < bestD) { bestD = d; best = id; }
    }
    return best;
  }

  function refreshSubBar() {
    if (!S.subBar) return;
    S.subBar.innerHTML = "";
    var st = S.state;

    if (S.view === "neural") {
      AGENTS.forEach(function (ag) {
        var s = st.agentStatus[ag.id] || "idle";
        var sel = S.selectedAgent === ag.id;
        var b = el("button", "a3d-chip " + statusCss(s) + (sel ? " sel" : ""), ag.nama);
        b.type = "button";
        b.title = ag.nama + " — " + (st.agentDetail[ag.id] || ag.peran);
        b.addEventListener("click", function () {
          S.selectedAgent = (S.selectedAgent === ag.id) ? null : ag.id;
          refreshSubBar();
          refreshFooter();
          if (S.paused) renderFrame(0.016);
        });
        S.subBar.appendChild(b);
      });
    } else if (S.view === "debat") {
      var d = st.debate;
      var tot = d.bullScore + d.bearScore;
      var bPct = Math.round((d.bullScore / Math.max(0.01, tot)) * 100);
      var rPct = 100 - bPct;
      S.subBar.appendChild(el("span", "a3d-chip pos", "BANTENG (BULL) " + bPct + "% · skor " + d.bullScore.toFixed(1)));
      S.subBar.appendChild(el("span", "a3d-chip neg", "BERUANG (BEAR) " + rPct + "% · skor " + d.bearScore.toFixed(1)));
      var vCls = d.verdict === "SETUJU" ? "pos" : d.verdict === "TOLAK" ? "neg" : "warn";
      S.subBar.appendChild(el("span", "a3d-chip " + vCls, d.sym + " · VONIS " + d.verdict + (d.yakin ? " (" + d.yakin + "%)" : "")));
    } else if (S.view === "shield") {
      if (!st.shields.length) {
        S.subBar.appendChild(el("span", "a3d-chip mut", "0 posisi terbuka · menunggu sinyal aktif"));
      } else {
        st.shields.forEach(function (sh, idx) {
          var cls = sh.live ? (sh.trail ? "warn" : (sh.dir === "long" ? "pos" : "neg")) : "mut";
          var lbl = sh.sym + " " + sh.dir.toUpperCase() + (sh.live ? " · LIVE" : " · ANTRE") + (sh.trail ? " ★TRAIL" : "");
          var b = el("button", "a3d-chip " + cls + (S.selectedShieldIdx === idx ? " sel" : ""), lbl);
          b.type = "button";
          b.addEventListener("click", function () {
            S.selectedShieldIdx = idx;
            refreshSubBar();
            refreshFooter();
            if (S.paused) renderFrame(0.016);
          });
          S.subBar.appendChild(b);
        });
      }
    }
  }

  function refreshFooter() {
    if (!S.footer) return;
    var st = S.state;
    var activeN = 0;
    AGENTS.forEach(function (ag) {
      if ((st.agentStatus[ag.id] || "idle") !== "idle") activeN++;
    });

    if (S.badge) {
      S.badge.textContent = st.mode.toUpperCase() + " · " + activeN + "/12 AKTIF";
      S.badge.className = "a3d-badge " + (st.mode === "live" ? "pos" : "warn");
    }
    if (S.hudBR) {
      var eqS = "EQ $" + st.equity.toFixed(2);
      var domS = st.dompetUsdt != null ? " · DOMPET $" + st.dompetUsdt.toFixed(2) : "";
      var xS = st.notionalUsd > 0 ? " · NOTIONAL $" + st.notionalUsd.toFixed(0) + " (" + st.efektifX.toFixed(1) + "×)" : "";
      S.hudBR.textContent = eqS + domS + xS + " · " + st.regimeLabel + " " + Math.round(st.regimeSkor) + "/100";
    }

    if (S.view === "neural") {
      if (S.hudTL) S.hudTL.textContent = "OTAK NEURAL 12 · KLIK / HOVER NODE UNTUK INSPEKSI JALUR";
      var focusId = S.hoveredAgent || S.selectedAgent;
      if (focusId) {
        var found = AGENTS.filter(function (a) { return a.id === focusId; })[0];
        if (found) {
          S.footer.textContent = "[" + found.nama + "] " + (st.agentDetail[found.id] || found.peran)
            + " · peran: " + found.peran + (S.selectedAgent === focusId ? " · (terkunci — klik lagi untuk lepas)" : "");
          return;
        }
      }
      S.footer.textContent = st.focusNote || ("Jaringan 12 agent siaga penuh (" + st.mode.toUpperCase() + " · " + st.margin + ")");
    } else if (S.view === "debat") {
      var d = st.debate;
      if (S.hudTL) S.hudTL.textContent = "ARENA DEBAT · " + d.sym + " · BANTENG VS BERUANG";
      S.footer.textContent = "[" + d.sym + " · VONIS " + d.verdict + "] " + (d.note || "Menimbang klaim kubu Bull dan Bear secara real-time.");
    } else if (S.view === "shield") {
      var sh = st.shields[S.selectedShieldIdx];
      if (S.hudTL) S.hudTL.textContent = sh ? ("SHIELD SL/TP · " + sh.sym + " " + sh.dir.toUpperCase() + (sh.live ? " (LIVE)" : " (PRATINJAU)")) : "SHIELD SL/TP · SIAGA";
      if (sh) {
        S.footer.textContent = "[" + sh.sym + " " + sh.dir.toUpperCase() + " · " + (sh.kanal || "ENGINE") + "] "
          + "Entry " + fmtPx(sh.entry) + " · Kini " + fmtPx(sh.price) + " · SL " + fmtPx(sh.sl) + " · TP " + fmtPx(sh.tp)
          + (sh.trail ? " · TRAILING SL AKTIF" : "")
          + (sh.upnl != null ? (" · uPnL " + (sh.upnl >= 0 ? "+$" : "-$") + Math.abs(sh.upnl).toFixed(2)) : "");
      } else {
        S.footer.textContent = "Belum ada posisi terbuka atau kandidat dengan level SL/TP — Shield akan aktif otomatis begitu sinyal masuk.";
      }
    }
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     SHARED BACKDROP HELPERS
     ═══════════════════════════════════════════════════════════════════════════ */
  function drawTelemetryBackdrop(ctx, w, h, t, accentRgba) {
    /* Deep radial obsidian base */
    var bg = ctx.createRadialGradient(w * 0.5, h * 0.46, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    bg.addColorStop(0, "rgba(18,38,30,0.48)");
    bg.addColorStop(0.55, "rgba(8,15,12,0.92)");
    bg.addColorStop(1, "#050907");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    /* Crisp technical dot-grid */
    var step = w < 560 ? 32 : 38;
    ctx.strokeStyle = accentRgba || "rgba(110,231,183,0.045)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (var gx = step; gx < w; gx += step) {
      ctx.moveTo(gx + 0.5, 0);
      ctx.lineTo(gx + 0.5, h);
    }
    for (var gy = step; gy < h; gy += step) {
      ctx.moveTo(0, gy + 0.5);
      ctx.lineTo(w, gy + 0.5);
    }
    ctx.stroke();

    /* Corner tactical framing brackets */
    var m = 12, bl = 14;
    ctx.strokeStyle = "rgba(110,231,183,0.22)";
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(m, m + bl); ctx.lineTo(m, m); ctx.lineTo(m + bl, m);
    ctx.moveTo(w - m - bl, m); ctx.lineTo(w - m, m); ctx.lineTo(w - m, m + bl);
    ctx.moveTo(m, h - m - bl); ctx.lineTo(m, h - m); ctx.lineTo(m + bl, h - m);
    ctx.moveTo(w - m - bl, h - m); ctx.lineTo(w - m, h - m); ctx.lineTo(w - m, h - m - bl);
    ctx.stroke();

    /* Subtle ambient synapse dust */
    for (var i = 0; i < S.dust.length; i++) {
      var p = S.dust[i];
      var px = ((p.x + t * p.vx) % 1 + 1) % 1 * w;
      var py = ((p.y + t * p.vy) % 1 + 1) % 1 * h;
      var al = p.a * (0.65 + 0.35 * Math.sin(t * 1.8 + p.ph));
      ctx.beginPath();
      ctx.arc(px, py, p.r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(110,231,183," + al.toFixed(3) + ")";
      ctx.fill();
    }
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     VIEW 1: OTAK NEURAL 12 (Sleek Anatomical Cortex + Comet Signal Pulses)
     ═══════════════════════════════════════════════════════════════════════════ */
  function drawBrainHemisphere(ctx, cx, cy, rx, ry, sign) {
    /* Smooth anatomical top-down cortical silhouette (left: sign=-1, right: sign=1) */
    var s = sign;
    ctx.beginPath();
    ctx.moveTo(cx + s * rx * 0.04, cy - ry * 0.88);
    /* Frontal lobe curve */
    ctx.bezierCurveTo(
      cx + s * rx * 0.48, cy - ry * 0.96,
      cx + s * rx * 0.92, cy - ry * 0.66,
      cx + s * rx * 0.96, cy - ry * 0.24
    );
    /* Temporal bulge */
    ctx.bezierCurveTo(
      cx + s * rx * 1.05, cy + ry * 0.06,
      cx + s * rx * 0.98, cy + ry * 0.46,
      cx + s * rx * 0.78, cy + ry * 0.74
    );
    /* Occipital lobe curving back into longitudinal fissure */
    ctx.bezierCurveTo(
      cx + s * rx * 0.55, cy + ry * 0.96,
      cx + s * rx * 0.16, cy + ry * 0.94,
      cx + s * rx * 0.04, cy + ry * 0.78
    );
    /* Inner fissure curve */
    ctx.bezierCurveTo(
      cx + s * rx * 0.02, cy + ry * 0.25,
      cx + s * rx * 0.02, cy - ry * 0.25,
      cx + s * rx * 0.04, cy - ry * 0.88
    );
    ctx.closePath();

    var grad = ctx.createRadialGradient(cx + s * rx * 0.42, cy, rx * 0.1, cx + s * rx * 0.42, cy, rx * 1.05);
    grad.addColorStop(0, s < 0 ? "rgba(45,212,167,0.10)" : "rgba(110,231,183,0.08)");
    grad.addColorStop(0.65, "rgba(18,44,35,0.16)");
    grad.addColorStop(1, "rgba(110,231,183,0.02)");
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = "rgba(110,231,183,0.34)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    /* Delicate inner cortical gyri / sulci circuit lines */
    ctx.save();
    ctx.strokeStyle = "rgba(110,231,183,0.13)";
    ctx.lineWidth = 1;
    var folds = [
      [[0.16, -0.68], [0.56, -0.72], [0.76, -0.44]],
      [[0.22, -0.42], [0.64, -0.34], [0.84, -0.06]],
      [[0.24, -0.10], [0.68, -0.04], [0.85,  0.26]],
      [[0.22,  0.22], [0.64,  0.30], [0.74,  0.56]],
      [[0.18,  0.54], [0.48,  0.66], [0.60,  0.78]]
    ];
    for (var f = 0; f < folds.length; f++) {
      var p = folds[f];
      ctx.beginPath();
      ctx.moveTo(cx + s * rx * p[0][0], cy + ry * p[0][1]);
      ctx.quadraticCurveTo(
        cx + s * rx * p[1][0], cy + ry * p[1][1],
        cx + s * rx * p[2][0], cy + ry * p[2][1]
      );
      ctx.stroke();
    }
    ctx.restore();
  }

  function quadPt(p0, cp, p1, t) {
    var it = 1 - t;
    return {
      x: it * it * p0.x + 2 * it * t * cp.x + t * t * p1.x,
      y: it * it * p0.y + 2 * it * t * cp.y + t * t * p1.y
    };
  }

  function controlPointForLink(a, b, cx, cy, idx) {
    var mx = (a.x + b.x) * 0.5;
    var my = (a.y + b.y) * 0.5;
    /* Curve gently away or toward center for organic neural fibers */
    var dx = b.x - a.x, dy = b.y - a.y;
    var bend = ((idx % 2 === 0) ? 1 : -1) * 0.16;
    return {
      x: lerp(mx, cx, 0.14) - dy * bend,
      y: lerp(my, cy, 0.14) + dx * bend
    };
  }

  function renderNeural(ctx, w, h, dt, t) {
    var st = S.state;
    var mobile = w < 580;
    var cx = w * 0.5;
    var cy = h * 0.475;
    var rx = Math.min(w * (mobile ? 0.36 : 0.33), 265);
    var ry = Math.min(h * 0.385, 225);

    drawTelemetryBackdrop(ctx, w, h, t);

    /* Rotating radar sweep behind cortex */
    ctx.save();
    ctx.translate(cx, cy);
    var sweepAng = (t * 0.55) % (Math.PI * 2);
    var sweepR = Math.max(rx, ry) * 1.15;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, sweepR, sweepAng - 0.55, sweepAng);
    ctx.closePath();
    var swGrad = ctx.createRadialGradient(0, 0, 14, 0, 0, sweepR);
    swGrad.addColorStop(0, "rgba(110,231,183,0.12)");
    swGrad.addColorStop(0.7, "rgba(45,212,167,0.035)");
    swGrad.addColorStop(1, "rgba(45,212,167,0)");
    ctx.fillStyle = swGrad;
    ctx.fill();
    ctx.restore();

    /* Hemisphere headers */
    ctx.font = "600 9.5px " + FONT_MONO;
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(110,231,183,0.58)";
    ctx.textAlign = "left";
    ctx.fillText("HEMISFER KIRI · 6 ANALIS PANEL", Math.max(18, cx - rx * 1.22), Math.max(46, cy - ry * 1.03));
    ctx.textAlign = "right";
    ctx.fillText("HEMISFER KANAN · 6 SISTEM EKSEKUSI", Math.min(w - 18, cx + rx * 1.22), Math.max(46, cy - ry * 1.03));

    /* Draw anatomical Left & Right Brain Hemispheres */
    drawBrainHemisphere(ctx, cx, cy, rx, ry, -1);
    drawBrainHemisphere(ctx, cx, cy, rx, ry, 1);

    /* Subtle corpus callosum bridge ellipse */
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * 0.24, ry * 0.30, 0, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(110,231,183,0.16)";
    ctx.setLineDash([3, 5]);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    /* Compute 12 well-spaced node coordinates inside/along both hemispheres */
    var coords = { core: { x: cx, y: cy } };
    var yFracs = [-0.71, -0.43, -0.14, 0.14, 0.43, 0.71];
    var xArc   = [ 0.56,  0.76,  0.84, 0.84, 0.74, 0.52];
    for (var i = 0; i < AGENTS.length; i++) {
      var ag = AGENTS[i];
      var nx = cx + ag.side * rx * xArc[ag.idx];
      var ny = cy + ry * yFracs[ag.idx];
      coords[ag.id] = { x: nx, y: ny, ag: ag };
    }
    S.nodeCoords = coords;

    var spotlight = S.hoveredAgent || S.selectedAgent;

    /* Draw curved Bézier neural pathways */
    for (var li = 0; li < LINKS.length; li++) {
      var lk = LINKS[li];
      var pA = coords[lk[0]], pB = coords[lk[1]];
      if (!pA || !pB) continue;
      var cp = controlPointForLink(pA, pB, cx, cy, li);
      var related = !spotlight || lk[0] === spotlight || lk[1] === spotlight;
      var stFrom = lk[0] === "core" ? (st.agentStatus[lk[1]] || "active") : (st.agentStatus[lk[0]] || "idle");
      ctx.beginPath();
      ctx.moveTo(pA.x, pA.y);
      ctx.quadraticCurveTo(cp.x, cp.y, pB.x, pB.y);
      ctx.strokeStyle = related
        ? statusRgba(stFrom, spotlight ? 0.55 : 0.24)
        : "rgba(92,115,105,0.07)";
      ctx.lineWidth = (spotlight && related) ? 1.8 : 1.05;
      ctx.stroke();
    }

    /* Update & draw animated comet-tail signal pulses along axons */
    for (var ci = 0; ci < S.comets.length; ci++) {
      var cm = S.comets[ci];
      var cA = coords[cm.from], cB = coords[cm.to];
      if (!cA || !cB) continue;
      var isRel = !spotlight || cm.from === spotlight || cm.to === spotlight;
      if (!S.paused) {
        var boost = st.focusAktif ? 1.45 : 1.0;
        cm.p += dt * cm.speed * boost;
        if (cm.p >= 1) {
          cm.p -= 1;
          var destId = cm.dir > 0 ? cm.to : cm.from;
          var srcSt = cm.from === "core" ? (st.agentStatus[cm.to] || "active") : (st.agentStatus[cm.from] || "active");
          if (isRel) spawnRipple(destId, statusColor(srcSt));
        }
      }
      if (!isRel) continue;
      var cCP = controlPointForLink(cA, cB, cx, cy, cm.linkIdx);
      var pStart = cm.dir > 0 ? cA : cB;
      var pEnd = cm.dir > 0 ? cB : cA;
      var cSt = cm.from === "core" ? (st.agentStatus[cm.to] || "active") : (st.agentStatus[cm.from] || "active");
      var trailSteps = 8;
      for (var ts = trailSteps; ts >= 1; ts--) {
        var tp0 = clamp(cm.p - ts * 0.022, 0, 1);
        var tp1 = clamp(cm.p - (ts - 1) * 0.022, 0, 1);
        var q0 = quadPt(pStart, cCP, pEnd, tp0);
        var q1 = quadPt(pStart, cCP, pEnd, tp1);
        var frac = 1 - ts / (trailSteps + 1);
        ctx.beginPath();
        ctx.moveTo(q0.x, q0.y);
        ctx.lineTo(q1.x, q1.y);
        ctx.strokeStyle = statusRgba(cSt, (frac * 0.85).toFixed(3));
        ctx.lineWidth = 1.2 + frac * 2.2;
        ctx.lineCap = "round";
        ctx.stroke();
      }
      var head = quadPt(pStart, cCP, pEnd, cm.p);
      ctx.beginPath();
      ctx.arc(head.x, head.y, 2.7, 0, Math.PI * 2);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(head.x, head.y, 6.2, 0, Math.PI * 2);
      ctx.fillStyle = statusRgba(cSt, 0.30);
      ctx.fill();
    }

    /* Sonar arrival ripples on nodes */
    for (var ri = S.ripples.length - 1; ri >= 0; ri--) {
      var rp = S.ripples[ri];
      if (!S.paused) rp.p += dt * 1.45;
      if (rp.p >= 1) { S.ripples.splice(ri, 1); continue; }
      var ptR = coords[rp.id];
      if (!ptR) continue;
      ctx.beginPath();
      ctx.arc(ptR.x, ptR.y, 9 + rp.p * 22, 0, Math.PI * 2);
      ctx.strokeStyle = rp.color;
      ctx.globalAlpha = (1 - rp.p) * 0.55;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    /* Center HARNESS CORE — Precision Rotating HUD Reticle */
    var coreR = mobile ? 40 : 48;
    var regCol = st.regimeSkor >= 60 ? C.up : (st.regimeSkor < 42 ? C.dn : C.amber);
    ctx.save();
    ctx.translate(cx, cy);

    /* Outer glow */
    var cg = ctx.createRadialGradient(0, 0, 8, 0, 0, coreR * 1.65);
    cg.addColorStop(0, "rgba(110,231,183,0.22)");
    cg.addColorStop(0.55, "rgba(14,42,32,0.16)");
    cg.addColorStop(1, "rgba(6,11,9,0)");
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(0, 0, coreR * 1.65, 0, Math.PI * 2);
    ctx.fill();

    /* Outer rotating dashed reticle */
    ctx.save();
    ctx.rotate(t * 0.35);
    ctx.beginPath();
    ctx.arc(0, 0, coreR + 8, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(110,231,183,0.35)";
    ctx.lineWidth = 1.2;
    ctx.setLineDash([6, 6]);
    ctx.stroke();
    ctx.restore();

    /* Counter-rotating segmented telemetry arcs */
    ctx.save();
    ctx.rotate(-t * 0.52);
    ctx.strokeStyle = regCol;
    ctx.lineWidth = 2.4;
    for (var sIdx = 0; sIdx < 3; sIdx++) {
      var sa = sIdx * (Math.PI * 2 / 3);
      ctx.beginPath();
      ctx.arc(0, 0, coreR, sa, sa + 1.15);
      ctx.stroke();
    }
    ctx.restore();

    /* Core dark disc */
    ctx.beginPath();
    ctx.arc(0, 0, coreR - 5, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(7,13,10,0.95)";
    ctx.fill();
    ctx.strokeStyle = "rgba(110,231,183,0.32)";
    ctx.lineWidth = 1;
    ctx.stroke();

    /* Core center telemetry readout */
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "600 8.5px " + FONT_MONO;
    ctx.fillStyle = C.fg3;
    ctx.fillText("HARNESS CORE", 0, -18);

    ctx.font = "700 " + (mobile ? "17px " : "20px ") + FONT_MONO;
    ctx.fillStyle = regCol;
    ctx.fillText(String(Math.round(st.regimeSkor)), 0, -1);

    ctx.font = "600 8.5px " + FONT_MONO;
    ctx.fillStyle = C.fg2;
    var coreSub = st.focusAktif ? st.focusSym.replace("USDT", "") : st.regimeLabel;
    ctx.fillText(coreSub.slice(0, 10), 0, 16);
    ctx.restore();

    /* Draw 12 Agent Cortical Nodes + Crisp Non-Overlapping Pills */
    for (var ni = 0; ni < AGENTS.length; ni++) {
      var a = AGENTS[ni];
      var pt = coords[a.id];
      var aSt = st.agentStatus[a.id] || "idle";
      var col = statusColor(aSt);
      var isSpot = spotlight === a.id;
      var dimmed = spotlight && !isSpot;
      var pulse = 1 + 0.14 * Math.sin(t * 3.1 + ni * 0.7);

      ctx.save();
      ctx.globalAlpha = dimmed ? 0.34 : 1.0;

      /* Outer glow halo */
      var ng = ctx.createRadialGradient(pt.x, pt.y, 2, pt.x, pt.y, isSpot ? 26 : 18);
      ng.addColorStop(0, statusRgba(aSt, isSpot ? 0.45 : 0.28));
      ng.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = ng;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, isSpot ? 26 : 18, 0, Math.PI * 2);
      ctx.fill();

      /* Rotating node outer socket */
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate((a.side > 0 ? 1 : -1) * t * (isSpot ? 1.8 : 0.7) + ni);
      ctx.beginPath();
      ctx.arc(0, 0, isSpot ? 12.5 : 9.5, 0, Math.PI * 2);
      ctx.strokeStyle = col;
      ctx.lineWidth = isSpot ? 1.8 : 1.2;
      ctx.setLineDash(aSt === "idle" ? [2, 4] : [5, 3]);
      ctx.stroke();
      ctx.restore();

      /* Dark socket fill + bright synapse core */
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 6.2, 0, Math.PI * 2);
      ctx.fillStyle = "#08110D";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, (isSpot ? 4.4 : 3.4) * (aSt !== "idle" ? pulse : 1), 0, Math.PI * 2);
      ctx.fillStyle = isSpot ? "#FFFFFF" : col;
      ctx.fill();

      /* Crisp outward pill label (never overlaps brain pathways!) */
      var lblOff = mobile ? 14 : 18;
      var lx = a.side < 0 ? pt.x - lblOff : pt.x + lblOff;
      var lAlign = a.side < 0 ? "right" : "left";
      if (mobile) {
        lx = a.side < 0 ? Math.max(8, pt.x - 10) : Math.min(w - 8, pt.x + 10);
      }
      drawPill(ctx, lx, pt.y, a.nama, {
        align: lAlign,
        h: mobile ? 18 : 20,
        padX: mobile ? 6 : 8,
        font: (isSpot ? "700 " : "600 ") + (mobile ? "9px " : "10px ") + FONT_MONO,
        dot: col,
        bg: isSpot ? "rgba(18,46,35,0.96)" : "rgba(7,12,10,0.88)",
        border: isSpot ? C.mint : statusRgba(aSt, 0.42),
        color: isSpot ? C.fg : (aSt === "idle" ? C.fg2 : C.fg)
      });
      ctx.restore();
    }

    /* Bottom Active Coins Strip (live positions / focus / queue) */
    var coins = st.coins || [];
    if (coins.length) {
      var stripY = h - 38;
      var spacing = Math.min(118, (w - 40) / coins.length);
      var startX = cx - ((coins.length - 1) * spacing) * 0.5;
      var brokerPt = coords.broker || coords.core;
      for (var k = 0; k < coins.length; k++) {
        var co = coins[k];
        var kx = startX + k * spacing;
        var kCol = co.kind === "open" ? (co.pnl != null && co.pnl < 0 ? C.dn : C.up)
          : (co.kind === "focus" ? C.amber : C.fg2);
        /* Faint upward telemetry line to broker/core */
        ctx.beginPath();
        ctx.moveTo(kx, stripY - 11);
        ctx.quadraticCurveTo(kx, stripY - 32, brokerPt.x, brokerPt.y + 12);
        ctx.strokeStyle = co.kind === "open" ? "rgba(45,212,167,0.18)" : "rgba(216,200,154,0.11)";
        ctx.setLineDash([2, 4]);
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.setLineDash([]);

        var tag = co.sym + (co.kind === "open" ? " LIVE" : co.kind === "focus" ? " FOKUS" : " ANTRE");
        drawPill(ctx, kx, stripY, tag, {
          align: "center",
          h: 20,
          padX: 8,
          font: "600 9.5px " + FONT_MONO,
          dot: kCol,
          bg: "rgba(8,14,11,0.92)",
          border: co.kind === "open" ? "rgba(45,212,167,0.48)" : (co.kind === "focus" ? "rgba(245,196,92,0.52)" : "rgba(156,176,166,0.28)"),
          color: kCol
        });
      }
    }

    /* Floating telemetry inspector card on hover/selection */
    if (spotlight && coords[spotlight]) {
      var sp = coords[spotlight];
      var sAg = sp.ag;
      var sSt = st.agentStatus[spotlight] || "idle";
      var sDet = st.agentDetail[spotlight] || sAg.peran;
      var cardW = Math.min(260, w - 28);
      var cardH = 56;
      var cardX = clamp(sp.x - cardW * 0.5, 14, w - cardW - 14);
      var cardY = sp.y > h * 0.52 ? sp.y - cardH - 22 : sp.y + 22;
      rrect(ctx, cardX, cardY, cardW, cardH, 8);
      ctx.fillStyle = "rgba(7,14,11,0.95)";
      ctx.fill();
      ctx.strokeStyle = statusColor(sSt);
      ctx.lineWidth = 1.25;
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.font = "700 10.5px " + FONT_MONO;
      ctx.fillStyle = statusColor(sSt);
      ctx.fillText(sAg.nama + " · " + sSt.toUpperCase(), cardX + 11, cardY + 18);

      ctx.font = "400 10px " + FONT_MONO;
      ctx.fillStyle = C.fg;
      var shortDet = sDet.length > 36 ? sDet.slice(0, 35) + "…" : sDet;
      ctx.fillText(shortDet, cardX + 11, cardY + 37);
    }
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     VIEW 2: BANTENG VS BERUANG (Crisp Geometric Vector Clash HUD)
     ═══════════════════════════════════════════════════════════════════════════ */
  function drawVectorBull(ctx, x, y, sc, power, t) {
    /* Hand-crafted geometric angular Bull Head emblem facing RIGHT (+X) */
    ctx.save();
    ctx.translate(x, y);
    var lunge = Math.sin(t * 3.4) * (3 + power * 4);
    ctx.translate(lunge, Math.cos(t * 2.2) * 2.2);

    /* Rotating emerald tactical HUD ring behind emblem */
    ctx.save();
    ctx.rotate(t * 0.45);
    ctx.beginPath();
    ctx.arc(0, 0, sc * 1.18, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(45,212,167,0.34)";
    ctx.lineWidth = 1.6;
    ctx.setLineDash([12, 8]);
    ctx.stroke();
    ctx.restore();

    ctx.beginPath();
    ctx.arc(0, 0, sc * 1.02, 0, Math.PI * 2);
    var halo = ctx.createRadialGradient(0, 0, sc * 0.15, 0, 0, sc * 1.15);
    halo.addColorStop(0, "rgba(45,212,167," + (0.18 + power * 0.16).toFixed(2) + ")");
    halo.addColorStop(1, "rgba(45,212,167,0)");
    ctx.fillStyle = halo;
    ctx.fill();

    ctx.scale(sc / 64, sc / 64);

    /* Sweeping fierce horns (metallic emerald-mint) */
    ctx.beginPath();
    ctx.moveTo(-20, -24);
    ctx.bezierCurveTo(-48, -42, -52, -74, -22, -78);
    ctx.bezierCurveTo(-36, -62, -26, -42, -2, -34);
    ctx.closePath();
    ctx.fillStyle = "#165C48";
    ctx.fill();
    ctx.strokeStyle = C.mint;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(8, -32);
    ctx.bezierCurveTo(38, -46, 56, -72, 34, -82);
    ctx.bezierCurveTo(36, -60, 22, -46, 22, -26);
    ctx.closePath();
    ctx.fillStyle = "#1D785E";
    ctx.fill();
    ctx.strokeStyle = "#A7F3D0";
    ctx.lineWidth = 2.2;
    ctx.stroke();

    /* Muscular neck & angular armored head */
    ctx.beginPath();
    ctx.moveTo(-42, 32);
    ctx.lineTo(-36, -12);
    ctx.lineTo(-16, -34);
    ctx.lineTo(20, -32);
    ctx.lineTo(42, -8);
    ctx.lineTo(48, 22);
    ctx.lineTo(30, 38);
    ctx.lineTo(-10, 42);
    ctx.closePath();
    var hGrad = ctx.createLinearGradient(-38, -32, 46, 38);
    hGrad.addColorStop(0, "#0A271F");
    hGrad.addColorStop(0.55, "#114436");
    hGrad.addColorStop(1, "#1C6E57");
    ctx.fillStyle = hGrad;
    ctx.fill();
    ctx.strokeStyle = C.up;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    /* Faceted geometric brow armor plate */
    ctx.beginPath();
    ctx.moveTo(-12, -26);
    ctx.lineTo(20, -24);
    ctx.lineTo(34, -4);
    ctx.lineTo(10, 2);
    ctx.lineTo(-16, -8);
    ctx.closePath();
    ctx.fillStyle = "rgba(110,231,183,0.16)";
    ctx.fill();
    ctx.strokeStyle = "rgba(110,231,183,0.65)";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    /* Fierce glowing emerald eye */
    ctx.beginPath();
    ctx.moveTo(10, -8);
    ctx.lineTo(28, -11);
    ctx.lineTo(24, -1);
    ctx.lineTo(12, -2);
    ctx.closePath();
    ctx.fillStyle = "#A7F3D0";
    ctx.shadowColor = C.mint;
    ctx.shadowBlur = 12;
    ctx.fill();
    ctx.shadowBlur = 0;

    /* Snout & golden nose ring */
    ctx.beginPath();
    ctx.moveTo(32, 10);
    ctx.lineTo(46, 20);
    ctx.lineTo(34, 34);
    ctx.lineTo(20, 26);
    ctx.closePath();
    ctx.fillStyle = "#0A2019";
    ctx.fill();
    ctx.strokeStyle = C.mint;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    /* Nostril */
    ctx.beginPath();
    ctx.arc(37, 21, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = C.mint;
    ctx.fill();

    /* Golden nose ring */
    ctx.beginPath();
    ctx.arc(38, 36, 9, -0.4, Math.PI * 1.15);
    ctx.strokeStyle = C.amber;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.restore();
  }

  function drawVectorBear(ctx, x, y, sc, power, t) {
    /* Hand-crafted geometric angular Grizzly Bear Head emblem facing LEFT (-X) */
    ctx.save();
    ctx.translate(x, y);
    var lunge = -Math.sin(t * 3.4 + 0.6) * (3 + power * 4);
    ctx.translate(lunge, Math.cos(t * 2.2 + 1.1) * 2.2);

    /* Counter-rotating coral-crimson HUD ring behind emblem */
    ctx.save();
    ctx.rotate(-t * 0.45);
    ctx.beginPath();
    ctx.arc(0, 0, sc * 1.18, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(232,135,124,0.36)";
    ctx.lineWidth = 1.6;
    ctx.setLineDash([12, 8]);
    ctx.stroke();
    ctx.restore();

    ctx.beginPath();
    ctx.arc(0, 0, sc * 1.02, 0, Math.PI * 2);
    var halo = ctx.createRadialGradient(0, 0, sc * 0.15, 0, 0, sc * 1.15);
    halo.addColorStop(0, "rgba(232,135,124," + (0.18 + power * 0.18).toFixed(2) + ")");
    halo.addColorStop(1, "rgba(232,135,124,0)");
    ctx.fillStyle = halo;
    ctx.fill();

    ctx.scale(sc / 64, sc / 64);

    /* Three diagonal glowing claw slash streaks behind bear */
    ctx.save();
    ctx.strokeStyle = "rgba(232,135,124,0.35)";
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    for (var cs = -1; cs <= 1; cs++) {
      ctx.beginPath();
      ctx.moveTo(22 + cs * 10, -56);
      ctx.lineTo(54 + cs * 10, 44);
      ctx.stroke();
    }
    ctx.restore();

    /* Rounded angular grizzly ears */
    ctx.beginPath();
    ctx.arc(-8, -42, 13, Math.PI * 0.75, Math.PI * 2.1);
    ctx.fillStyle = "#4A1C19";
    ctx.fill();
    ctx.strokeStyle = C.dn;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(24, -36, 14, Math.PI * 0.85, Math.PI * 2.2);
    ctx.fillStyle = "#3E1614";
    ctx.fill();
    ctx.strokeStyle = C.dn;
    ctx.lineWidth = 2;
    ctx.stroke();

    /* Massive grizzly skull & roaring jaw silhouette */
    ctx.beginPath();
    ctx.moveTo(42, 34);
    ctx.lineTo(38, -22);
    ctx.lineTo(14, -40);
    ctx.lineTo(-20, -34);
    ctx.lineTo(-42, -10);
    ctx.lineTo(-50, 8);
    ctx.lineTo(-34, 16);
    /* Roaring open mouth notch */
    ctx.lineTo(-22, 16);
    ctx.lineTo(-38, 30);
    ctx.lineTo(-16, 40);
    ctx.lineTo(24, 42);
    ctx.closePath();
    var bGrad = ctx.createLinearGradient(42, -36, -48, 38);
    bGrad.addColorStop(0, "#2A100F");
    bGrad.addColorStop(0.55, "#4E1D1A");
    bGrad.addColorStop(1, "#7A2D28");
    ctx.fillStyle = bGrad;
    ctx.fill();
    ctx.strokeStyle = C.dn;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    /* Armored brow ridge */
    ctx.beginPath();
    ctx.moveTo(16, -26);
    ctx.lineTo(-18, -24);
    ctx.lineTo(-32, -6);
    ctx.lineTo(-8, 0);
    ctx.lineTo(18, -8);
    ctx.closePath();
    ctx.fillStyle = "rgba(232,135,124,0.16)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,180,172,0.55)";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    /* Intense glowing crimson-coral eye */
    ctx.beginPath();
    ctx.moveTo(-10, -9);
    ctx.lineTo(-27, -12);
    ctx.lineTo(-24, -2);
    ctx.lineTo(-12, -3);
    ctx.closePath();
    ctx.fillStyle = "#FFC2BA";
    ctx.shadowColor = C.dn;
    ctx.shadowBlur = 12;
    ctx.fill();
    ctx.shadowBlur = 0;

    /* Sharp white fangs */
    ctx.fillStyle = "#EEF4F1";
    ctx.beginPath();
    ctx.moveTo(-36, 14); ctx.lineTo(-31, 24); ctx.lineTo(-27, 15); ctx.closePath();
    ctx.moveTo(-34, 29); ctx.lineTo(-28, 22); ctx.lineTo(-24, 31); ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawLightning(ctx, x1, y1, x2, y2, segs, amp, color, lw, seed) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    for (var i = 1; i < segs; i++) {
      var f = i / segs;
      var nx = lerp(x1, x2, f);
      var ny = lerp(y1, y2, f) + Math.sin(seed * 17.3 + i * 4.7) * amp * (1 - Math.abs(f - 0.5) * 1.4);
      ctx.lineTo(nx, ny);
    }
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.restore();
  }

  function renderDebat(ctx, w, h, dt, t) {
    var st = S.state;
    var d = st.debate;
    var mobile = w < 560;
    var total = d.bullScore + d.bearScore;
    var targetRatio = clamp(d.bullScore / Math.max(0.01, total), 0.27, 0.73);
    if (!S.paused) {
      S.debClashRatio = lerp(S.debClashRatio, targetRatio, clamp(dt * 4.5, 0.02, 0.25));
    } else {
      S.debClashRatio = targetRatio;
    }

    drawTelemetryBackdrop(ctx, w, h, t);

    var clashX = w * S.debClashRatio;
    var cy = h * 0.455;
    var bullX = w * (mobile ? 0.18 : 0.19);
    var bearX = w * (mobile ? 0.82 : 0.81);
    var fighterSc = mobile ? Math.min(w * 0.13, 46) : Math.min(w * 0.088, 66);

    /* Split territorial ambient energy wash */
    var leftWash = ctx.createLinearGradient(0, cy, clashX, cy);
    leftWash.addColorStop(0, "rgba(45,212,167,0.16)");
    leftWash.addColorStop(1, "rgba(45,212,167,0.01)");
    ctx.fillStyle = leftWash;
    ctx.fillRect(0, 0, clashX, h);

    var rightWash = ctx.createLinearGradient(w, cy, clashX, cy);
    rightWash.addColorStop(0, "rgba(232,135,124,0.16)");
    rightWash.addColorStop(1, "rgba(232,135,124,0.01)");
    ctx.fillStyle = rightWash;
    ctx.fillRect(clashX, 0, w - clashX, h);

    /* Dynamic vertical tug-of-war clash meridian */
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(clashX, 74);
    ctx.lineTo(clashX, h - 108);
    ctx.strokeStyle = "rgba(245,196,92,0.22)";
    ctx.setLineDash([4, 6]);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    /* ── TOP CENTER: Verdict Banner & Dominance Power Bar ── */
    var vCol = d.verdict === "SETUJU" ? C.up : (d.verdict === "TOLAK" ? C.dn : C.amber);
    var topY = 48;
    var bannerTxt = d.sym + "  ·  VONIS TRADER: " + d.verdict + (d.yakin ? "  (" + d.yakin + "%)" : "");
    drawPill(ctx, w * 0.5, topY, bannerTxt, {
      align: "center",
      h: 26,
      padX: 14,
      font: "700 " + (mobile ? "10px " : "11.5px ") + FONT_MONO,
      dot: vCol,
      bg: "rgba(7,13,10,0.94)",
      border: vCol,
      color: vCol
    });

    /* Tug-of-war power gauge bar */
    var barW = Math.min(w - 48, 420);
    var barX = (w - barW) * 0.5;
    var barY = topY + 24;
    var bullPct = Math.round((d.bullScore / Math.max(0.01, total)) * 100);
    var bearPct = 100 - bullPct;
    var splitW = barW * S.debClashRatio;

    rrect(ctx, barX, barY, barW, 8, 4);
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.fill();

    ctx.save();
    rrect(ctx, barX, barY, barW, 8, 4);
    ctx.clip();
    var bGrad = ctx.createLinearGradient(barX, barY, barX + splitW, barY);
    bGrad.addColorStop(0, "#158062");
    bGrad.addColorStop(1, C.mint);
    ctx.fillStyle = bGrad;
    ctx.fillRect(barX, barY, splitW, 8);

    var rGrad = ctx.createLinearGradient(barX + splitW, barY, barX + barW, barY);
    rGrad.addColorStop(0, C.dn);
    rGrad.addColorStop(1, "#9B3831");
    ctx.fillStyle = rGrad;
    ctx.fillRect(barX + splitW, barY, barW - splitW, 8);
    ctx.restore();

    /* Bright divider notch on power bar */
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(barX + splitW - 1.5, barY - 2, 3, 12);

    ctx.font = "700 10px " + FONT_MONO;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillStyle = C.up;
    ctx.fillText("BULL " + bullPct + "%", barX, barY + 18);
    ctx.textAlign = "right";
    ctx.fillStyle = C.dn;
    ctx.fillText("BEAR " + bearPct + "%", barX + barW, barY + 18);

    /* ── COLLIDING PLASMA BEAMS (Bull -> Clash <- Bear) ── */
    var beamStartL = bullX + fighterSc * 0.72;
    var beamStartR = bearX - fighterSc * 0.72;
    var bullThick = 6 + S.debClashRatio * 12;
    var bearThick = 6 + (1 - S.debClashRatio) * 12;

    /* Outer glow beams */
    ctx.save();
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(beamStartL, cy);
    ctx.lineTo(clashX, cy);
    ctx.strokeStyle = "rgba(45,212,167,0.28)";
    ctx.lineWidth = bullThick * 2.1;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(beamStartL, cy);
    ctx.lineTo(clashX, cy);
    ctx.strokeStyle = C.up;
    ctx.lineWidth = bullThick * 0.72;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(beamStartR, cy);
    ctx.lineTo(clashX, cy);
    ctx.strokeStyle = "rgba(232,135,124,0.28)";
    ctx.lineWidth = bearThick * 2.1;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(beamStartR, cy);
    ctx.lineTo(clashX, cy);
    ctx.strokeStyle = C.dn;
    ctx.lineWidth = bearThick * 0.72;
    ctx.stroke();
    ctx.restore();

    /* Jagged electric plasma filaments inside beams */
    drawLightning(ctx, beamStartL, cy, clashX, cy, 10, 9, "#A7F3D0", 1.8, t * 2.8);
    drawLightning(ctx, beamStartL, cy, clashX, cy, 8, 14, "rgba(110,231,183,0.55)", 1.0, -t * 3.6 + 2);
    drawLightning(ctx, beamStartR, cy, clashX, cy, 10, 9, "#FFC2BA", 1.8, t * 3.1 + 5);
    drawLightning(ctx, beamStartR, cy, clashX, cy, 8, 14, "rgba(232,135,124,0.55)", 1.0, -t * 3.4 + 9);

    /* Draw Geometric Vector Fighters */
    drawVectorBull(ctx, bullX, cy, fighterSc, S.debClashRatio, t);
    drawVectorBear(ctx, bearX, cy, fighterSc, 1 - S.debClashRatio, t);

    /* Fighter subtitles */
    ctx.font = "700 11px " + FONT_MONO;
    ctx.textAlign = "center";
    ctx.fillStyle = C.up;
    ctx.fillText("BANTENG · BULL", bullX, cy + fighterSc * 1.28);
    ctx.fillStyle = C.dn;
    ctx.fillText("BERUANG · BEAR", bearX, cy + fighterSc * 1.28);

    /* ── CENTER CLASH SINGULARITY & SHOCKWAVE RINGS ── */
    for (var sr = 0; sr < 3; sr++) {
      var sp = (t * 0.85 + sr * 0.333) % 1;
      ctx.beginPath();
      ctx.arc(clashX, cy, 10 + sp * 54, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(245,196,92," + ((1 - sp) * 0.45).toFixed(3) + ")";
      ctx.lineWidth = 2 * (1 - sp);
      ctx.stroke();
    }

    var cg = ctx.createRadialGradient(clashX, cy, 2, clashX, cy, 42);
    cg.addColorStop(0, "rgba(255,255,255,0.95)");
    cg.addColorStop(0.28, "rgba(245,196,92,0.72)");
    cg.addColorStop(0.65, "rgba(110,231,183,0.18)");
    cg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(clashX, cy, 42, 0, Math.PI * 2);
    ctx.fill();

    /* Radial lightning sparks bursting from impact */
    for (var si = 0; si < S.sparks.length; si++) {
      var pk = S.sparks[si];
      if (!S.paused) {
        pk.life += dt;
        if (pk.life >= pk.maxLife) {
          S.sparks[si] = makeSpark(0, 0, si % 2 === 0 ? 1 : -1);
          S.sparks[si].life = 0;
          pk = S.sparks[si];
        } else {
          pk.x += pk.vx * dt;
          pk.y += pk.vy * dt;
          pk.vy += 90 * dt;
        }
      }
      var al = clamp(1 - pk.life / pk.maxLife, 0, 1);
      ctx.beginPath();
      ctx.arc(clashX + pk.x, cy + pk.y, pk.size * al, 0, Math.PI * 2);
      ctx.fillStyle = pk.isBull
        ? "rgba(110,231,183," + al.toFixed(2) + ")"
        : "rgba(232,135,124," + al.toFixed(2) + ")";
      ctx.fill();
    }

    /* ── BOTTOM SPLIT: Live Evidence Claims Panels (Zero Overlap!) ── */
    var panelH = 82;
    var panelY = h - panelH - 36;
    var gap = 14;
    var halfW = (w - 36 - gap) * 0.5;

    /* Left Bull Claims Box */
    rrect(ctx, 18, panelY, halfW, panelH, 8);
    ctx.fillStyle = "rgba(8,20,16,0.88)";
    ctx.fill();
    ctx.strokeStyle = "rgba(45,212,167,0.34)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.font = "700 9.5px " + FONT_MONO;
    ctx.textAlign = "left";
    ctx.fillStyle = C.up;
    ctx.fillText("ARGUMEN BULL · SKOR " + d.bullScore.toFixed(1), 28, panelY + 15);
    ctx.font = "400 10px " + FONT_MONO;
    ctx.fillStyle = C.fg2;
    var maxCh = Math.max(18, Math.floor((halfW - 24) / 6.3));
    for (var bc = 0; bc < d.bullClaims.length; bc++) {
      var bt = "• " + d.bullClaims[bc];
      if (bt.length > maxCh) bt = bt.slice(0, maxCh - 1) + "…";
      ctx.fillText(bt, 28, panelY + 34 + bc * 16);
    }

    /* Right Bear Claims Box */
    var rxBox = 18 + halfW + gap;
    rrect(ctx, rxBox, panelY, halfW, panelH, 8);
    ctx.fillStyle = "rgba(24,11,11,0.88)";
    ctx.fill();
    ctx.strokeStyle = "rgba(232,135,124,0.34)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.font = "700 9.5px " + FONT_MONO;
    ctx.textAlign = "left";
    ctx.fillStyle = C.dn;
    ctx.fillText("ARGUMEN BEAR · SKOR " + d.bearScore.toFixed(1), rxBox + 10, panelY + 15);
    ctx.font = "400 10px " + FONT_MONO;
    ctx.fillStyle = C.fg2;
    for (var rc2 = 0; rc2 < d.bearClaims.length; rc2++) {
      var rt = "• " + d.bearClaims[rc2];
      if (rt.length > maxCh) rt = rt.slice(0, maxCh - 1) + "…";
      ctx.fillText(rt, rxBox + 10, panelY + 34 + rc2 * 16);
    }
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     VIEW 3: SHIELD SL / TP (Tactical Live Price Ladder, Oscilloscope & Force-Field)
     ═══════════════════════════════════════════════════════════════════════════ */
  function renderShield(ctx, w, h, dt, t) {
    var st = S.state;
    var sh = st.shields[S.selectedShieldIdx] || null;
    var mobile = w < 620;

    drawTelemetryBackdrop(ctx, w, h, t);

    if (!sh) {
      /* Crisp standby radar screen when 0 open & 0 queue */
      var cx = w * 0.5, cy = h * 0.48;
      ctx.save();
      ctx.translate(cx, cy);
      for (var r = 1; r <= 3; r++) {
        ctx.beginPath();
        ctx.arc(0, 0, r * 44, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(110,231,183," + (0.28 - r * 0.06).toFixed(2) + ")";
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
      ctx.rotate(t * 0.8);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 132, -0.5, 0);
      ctx.closePath();
      ctx.fillStyle = "rgba(110,231,183,0.14)";
      ctx.fill();
      ctx.restore();

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "700 14px " + FONT_MONO;
      ctx.fillStyle = C.mint;
      ctx.fillText("SHIELD SL / TP SIAGA", cx, cy - 8);
      ctx.font = "400 11px " + FONT_MONO;
      ctx.fillStyle = C.fg2;
      ctx.fillText("Menunggu posisi LIVE terbuka atau kandidat sinyal aktif", cx, cy + 16);
      return;
    }

    var isLong = sh.dir === "long";
    /* Normalize vertical scale so TP is ALWAYS at TOP and SL is ALWAYS at BOTTOM (intuitive risk-reward progress) */
    var totalSpan = Math.abs(sh.tp - sh.sl);
    if (totalSpan <= 1e-12) totalSpan = Math.max(1e-6, sh.entry * 0.02);

    function normProgress(price) {
      /* 0.0 = SL barrier (bottom), 1.0 = TP barrier (top) */
      return isLong ? (price - sh.sl) / (sh.tp - sh.sl) : (sh.sl - price) / (sh.sl - sh.tp);
    }

    var enN = clamp(normProgress(sh.entry), 0.14, 0.86);
    var pxN = clamp(normProgress(sh.price), -0.10, 1.10);
    var slAwalN = normProgress(sh.slAwal);

    /* Chamber layout */
    var sideW = mobile ? 0 : Math.min(238, w * 0.30);
    var chX = 18;
    var chY = 44;
    var chW = w - 36 - (sideW ? sideW + 14 : 0);
    var chH = h - (mobile ? 154 : 84);

    rrect(ctx, chX, chY, chW, chH, 10);
    ctx.fillStyle = "rgba(7,13,10,0.78)";
    ctx.fill();
    ctx.strokeStyle = "rgba(110,231,183,0.22)";
    ctx.lineWidth = 1;
    ctx.stroke();

    var tpY = chY + chH * 0.16;
    var slY = chY + chH * 0.84;
    function yForNorm(n) {
      return lerp(slY, tpY, n);
    }
    var enY = yForNorm(enN);
    var pxY = clamp(yForNorm(pxN), chY + 18, chY + chH - 18);

    ctx.save();
    rrect(ctx, chX + 1, chY + 1, chW - 2, chH - 2, 9);
    ctx.clip();

    /* ── TOP ZONE: TP TARGET EMERALD FORCE-FIELD ── */
    var tpGrad = ctx.createLinearGradient(0, chY, 0, tpY + 16);
    tpGrad.addColorStop(0, "rgba(45,212,167,0.26)");
    tpGrad.addColorStop(0.75, "rgba(45,212,167,0.08)");
    tpGrad.addColorStop(1, "rgba(45,212,167,0)");
    ctx.fillStyle = tpGrad;
    ctx.fillRect(chX, chY, chW, (tpY - chY) + 16);

    /* Animated upward chevrons inside TP zone */
    ctx.strokeStyle = "rgba(110,231,183,0.28)";
    ctx.lineWidth = 1.3;
    var chevShift = (t * 16) % 24;
    for (var cx2 = chX + 28; cx2 < chX + chW - 140; cx2 += 56) {
      var cy2 = tpY - 12 - chevShift * 0.5;
      if (cy2 > chY + 10) {
        ctx.beginPath();
        ctx.moveTo(cx2 - 6, cy2 + 4);
        ctx.lineTo(cx2, cy2 - 2);
        ctx.lineTo(cx2 + 6, cy2 + 4);
        ctx.stroke();
      }
    }

    /* ── BOTTOM ZONE: SL SHIELD / TRAILING SL ARMORED BARRIER ── */
    var slCol = sh.trail ? C.amber : C.dn;
    var slBg = ctx.createLinearGradient(0, slY - 10, 0, chY + chH);
    slBg.addColorStop(0, "rgba(0,0,0,0)");
    slBg.addColorStop(0.25, sh.trail ? "rgba(245,196,92,0.14)" : "rgba(232,135,124,0.16)");
    slBg.addColorStop(1, sh.trail ? "rgba(245,196,92,0.28)" : "rgba(232,135,124,0.30)");
    ctx.fillStyle = slBg;
    ctx.fillRect(chX, slY - 10, chW, (chY + chH) - slY + 10);

    /* Tactical diagonal armored hatching below SL barrier */
    ctx.strokeStyle = sh.trail ? "rgba(245,196,92,0.16)" : "rgba(232,135,124,0.15)";
    ctx.lineWidth = 1;
    var hatchOff = (t * 14) % 16;
    ctx.beginPath();
    for (var hx = chX - 40 + hatchOff; hx < chX + chW + 40; hx += 16) {
      ctx.moveTo(hx, slY);
      ctx.lineTo(hx - 24, chY + chH + 8);
    }
    ctx.stroke();

    /* Subtle profit/loss tinted band between ENTRY and LIVE PRICE */
    var inProfit = pxN >= enN;
    ctx.fillStyle = inProfit ? "rgba(45,212,167,0.08)" : "rgba(232,135,124,0.08)";
    ctx.fillRect(chX, Math.min(enY, pxY), chW, Math.abs(pxY - enY));

    /* TP barrier laser line */
    ctx.beginPath();
    ctx.moveTo(chX, tpY);
    ctx.lineTo(chX + chW, tpY);
    ctx.strokeStyle = C.up;
    ctx.lineWidth = 2;
    ctx.stroke();

    /* ENTRY dashed horizon */
    ctx.beginPath();
    ctx.moveTo(chX, enY);
    ctx.lineTo(chX + chW, enY);
    ctx.strokeStyle = "rgba(238,244,241,0.52)";
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 1.25;
    ctx.stroke();
    ctx.setLineDash([]);

    /* Optional Ghost SL Awal line if Trailing Stop moved */
    if (sh.trail && Math.abs(sh.sl - sh.slAwal) > 1e-12) {
      var slOrigY = clamp(yForNorm(slAwalN), slY + 10, chY + chH - 12);
      ctx.beginPath();
      ctx.moveTo(chX, slOrigY);
      ctx.lineTo(chX + chW, slOrigY);
      ctx.strokeStyle = "rgba(232,135,124,0.38)";
      ctx.setLineDash([3, 5]);
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.setLineDash([]);
    }

    /* SL Shield barrier line */
    ctx.beginPath();
    ctx.moveTo(chX, slY);
    ctx.lineTo(chX + chW, slY);
    ctx.strokeStyle = slCol;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    /* ── LIVE OSCILLOSCOPE PRICE TRACE ── */
    var beaconX = chX + chW * (mobile ? 0.56 : 0.64);
    var tracePts = 46;
    var traceStartX = chX + 14;
    var traceCol = inProfit ? C.mint : C.dn;

    ctx.beginPath();
    for (var pi = 0; pi <= tracePts; pi++) {
      var f = pi / tracePts;
      var tx = lerp(traceStartX, beaconX, f);
      /* Converges gracefully from entry zone toward exact real live price at beaconX */
      var baseY = lerp(enY, pxY, Math.pow(f, 0.72));
      var damp = Math.sin(f * Math.PI);
      var wave = (Math.sin(f * 13 - t * 2.6) * 5.2 + Math.cos(f * 23 - t * 1.9) * 2.6) * damp * (1 - f * 0.65);
      var ty = clamp(baseY + wave, chY + 14, chY + chH - 14);
      if (pi === 0) ctx.moveTo(tx, ty);
      else ctx.lineTo(tx, ty);
    }
    ctx.strokeStyle = traceCol;
    ctx.lineWidth = 2.2;
    ctx.lineJoin = "round";
    ctx.stroke();

    /* Soft gradient area under price trace down to entry line */
    ctx.lineTo(beaconX, enY);
    ctx.lineTo(traceStartX, enY);
    ctx.closePath();
    var trGrad = ctx.createLinearGradient(0, Math.min(pxY, enY), 0, Math.max(pxY, enY));
    trGrad.addColorStop(0, inProfit ? "rgba(45,212,167,0.18)" : "rgba(232,135,124,0.03)");
    trGrad.addColorStop(1, inProfit ? "rgba(45,212,167,0.02)" : "rgba(232,135,124,0.18)");
    ctx.fillStyle = trGrad;
    ctx.fill();

    /* Horizontal live price hairline */
    ctx.beginPath();
    ctx.moveTo(chX, pxY);
    ctx.lineTo(chX + chW, pxY);
    ctx.strokeStyle = inProfit ? "rgba(110,231,183,0.34)" : "rgba(232,135,124,0.34)";
    ctx.setLineDash([2, 4]);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.setLineDash([]);

    /* Vertical distance calipers (Live Price <-> TP and Live Price <-> SL) */
    var calX = beaconX - 32;
    var pctToTp = Math.abs(sh.tp - sh.price) / Math.max(1e-9, sh.price) * 100;
    var pctToSl = Math.abs(sh.price - sh.sl) / Math.max(1e-9, sh.price) * 100;

    if (pxY - tpY > 24) {
      ctx.strokeStyle = "rgba(45,212,167,0.52)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(calX, tpY + 4); ctx.lineTo(calX, pxY - 6);
      ctx.moveTo(calX - 4, tpY + 9); ctx.lineTo(calX, tpY + 4); ctx.lineTo(calX + 4, tpY + 9);
      ctx.stroke();
      ctx.font = "600 9.5px " + FONT_MONO;
      ctx.textAlign = "right";
      ctx.fillStyle = C.up;
      ctx.fillText("ke TP " + pctToTp.toFixed(2) + "%", calX - 7, (tpY + pxY) * 0.5);
    }
    if (slY - pxY > 24) {
      ctx.strokeStyle = sh.trail ? "rgba(245,196,92,0.62)" : "rgba(232,135,124,0.52)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(calX, pxY + 6); ctx.lineTo(calX, slY - 4);
      ctx.moveTo(calX - 4, slY - 9); ctx.lineTo(calX, slY - 4); ctx.lineTo(calX + 4, slY - 9);
      ctx.stroke();
      ctx.font = "600 9.5px " + FONT_MONO;
      ctx.textAlign = "right";
      ctx.fillStyle = slCol;
      ctx.fillText("jarak SL " + pctToSl.toFixed(2) + "%", calX - 7, (slY + pxY) * 0.5);
    }

    /* Pulsing LIVE PRICE BEACON */
    var bp = (t * 0.9) % 1;
    ctx.beginPath();
    ctx.arc(beaconX, pxY, 7 + bp * 20, 0, Math.PI * 2);
    ctx.strokeStyle = inProfit
      ? "rgba(110,231,183," + ((1 - bp) * 0.6).toFixed(2) + ")"
      : "rgba(232,135,124," + ((1 - bp) * 0.6).toFixed(2) + ")";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(beaconX, pxY, 7, 0, Math.PI * 2);
    ctx.fillStyle = "#08120E";
    ctx.fill();
    ctx.strokeStyle = traceCol;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(beaconX, pxY, 3.3, 0, Math.PI * 2);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();

    ctx.restore(); /* end chamber clip */

    /* Right-side crisp level price tags on chamber */
    var tagX = chX + chW - 10;
    var tpPctFromEn = Math.abs(sh.tp - sh.entry) / Math.max(1e-9, sh.entry) * 100;
    var slPctFromEn = Math.abs(sh.entry - sh.sl) / Math.max(1e-9, sh.entry) * 100;

    drawPill(ctx, tagX, tpY, "TP  " + fmtPx(sh.tp) + "  (+" + tpPctFromEn.toFixed(1) + "%)", {
      align: "right", h: 21, padX: 9, font: "700 10px " + FONT_MONO,
      dot: C.up, bg: "rgba(7,22,17,0.95)", border: C.up, color: C.up
    });
    drawPill(ctx, tagX, enY, "ENTRY  " + fmtPx(sh.entry), {
      align: "right", h: 20, padX: 8, font: "600 9.5px " + FONT_MONO,
      bg: "rgba(12,18,15,0.92)", border: "rgba(238,244,241,0.38)", color: C.fg
    });
    drawPill(ctx, tagX, slY, (sh.trail ? "TRAIL SL  " : "SL  ") + fmtPx(sh.sl) + "  (-" + slPctFromEn.toFixed(1) + "%)", {
      align: "right", h: 21, padX: 9, font: "700 10px " + FONT_MONO,
      dot: slCol, bg: sh.trail ? "rgba(26,22,10,0.95)" : "rgba(28,11,11,0.95)", border: slCol, color: slCol
    });

    /* Live price pill right beside beacon */
    var liveLabel = "KINI " + fmtPx(sh.price) + (sh.rNow != null ? "  " + (sh.rNow >= 0 ? "+" : "") + sh.rNow.toFixed(2) + "R" : "");
    drawPill(ctx, beaconX + 14, clamp(pxY, tpY + 26, slY - 26), liveLabel, {
      align: "left", h: 22, padX: 9, font: "700 10px " + FONT_MONO,
      dot: traceCol, bg: "rgba(7,14,11,0.96)", border: traceCol, color: C.fg
    });

    /* Left-top chamber tag */
    drawPill(ctx, chX + 12, chY + 20, sh.sym + " · " + sh.dir.toUpperCase() + (sh.kanal ? " · " + sh.kanal : ""), {
      align: "left", h: 21, padX: 9, font: "700 10px " + FONT_MONO,
      dot: isLong ? C.up : C.dn,
      bg: "rgba(7,13,10,0.92)",
      border: isLong ? "rgba(45,212,167,0.45)" : "rgba(232,135,124,0.45)",
      color: C.fg
    });

    /* ── TELEMETRY INSTRUMENTATION PANEL (Right on Desktop / Bottom on Mobile) ── */
    var riskDist = Math.abs(sh.entry - sh.sl);
    var rewDist = Math.abs(sh.tp - sh.entry);
    var rr = riskDist > 1e-12 ? (rewDist / riskDist) : 0;
    var progPct = Math.round(clamp(pxN, 0, 1) * 100);

    if (!mobile) {
      var pxBox = chX + chW + 14;
      rrect(ctx, pxBox, chY, sideW, chH, 10);
      ctx.fillStyle = "rgba(8,15,12,0.88)";
      ctx.fill();
      ctx.strokeStyle = "rgba(110,231,183,0.22)";
      ctx.lineWidth = 1;
      ctx.stroke();

      var iy = chY + 24;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.font = "700 15px " + FONT_MONO;
      ctx.fillStyle = C.fg;
      ctx.fillText(sh.sym + "USDT", pxBox + 14, iy);

      drawPill(ctx, pxBox + sideW - 12, iy, sh.live ? "LIVE" : "ANTRE", {
        align: "right", h: 19, padX: 7, font: "700 9px " + FONT_MONO,
        dot: sh.live ? C.up : C.amber,
        bg: "rgba(7,13,10,0.95)",
        border: sh.live ? C.up : C.amber,
        color: sh.live ? C.up : C.amber
      });

      iy += 28;
      /* Progress bar SL -> TP */
      ctx.font = "600 9.5px " + FONT_MONO;
      ctx.fillStyle = C.fg3;
      ctx.fillText("PROGRES SL → TP", pxBox + 14, iy);
      ctx.textAlign = "right";
      ctx.fillStyle = inProfit ? C.up : C.dn;
      ctx.fillText(progPct + "%", pxBox + sideW - 14, iy);

      iy += 12;
      var pbW = sideW - 28;
      rrect(ctx, pxBox + 14, iy, pbW, 7, 3.5);
      ctx.fillStyle = "rgba(255,255,255,0.07)";
      ctx.fill();
      rrect(ctx, pxBox + 14, iy, Math.max(4, pbW * clamp(pxN, 0, 1)), 7, 3.5);
      ctx.fillStyle = inProfit ? C.up : C.dn;
      ctx.fill();
      /* Entry tick on progress bar */
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(pxBox + 14 + pbW * enN - 1, iy - 2, 2, 11);

      var rows = [
        ["ARAH",        sh.dir.toUpperCase(), isLong ? C.up : C.dn],
        ["ENGINE",      sh.kanal || "AUTO",   C.fg],
        ["R:R RATIO",   rr > 0 ? ("1 : " + rr.toFixed(2)) : "—", C.mint],
        ["JARAK KE TP", "+" + pctToTp.toFixed(2) + "%", C.up],
        ["BUFFER SL",   "-" + pctToSl.toFixed(2) + "%", slCol],
        ["TRAILING SL", sh.trail ? "AKTIF · KUNCI" : "SIAGA", sh.trail ? C.amber : C.fg2],
        ["LIVE uPnL",   sh.upnl != null ? ((sh.upnl >= 0 ? "+$" : "-$") + Math.abs(sh.upnl).toFixed(2)) : "PRATINJAU",
                        sh.upnl != null ? (sh.upnl >= 0 ? C.up : C.dn) : C.fg2]
      ];
      iy += 28;
      for (var r2 = 0; r2 < rows.length; r2++) {
        ctx.strokeStyle = "rgba(110,231,183,0.10)";
        ctx.beginPath();
        ctx.moveTo(pxBox + 14, iy - 10);
        ctx.lineTo(pxBox + sideW - 14, iy - 10);
        ctx.stroke();

        ctx.font = "500 9.5px " + FONT_MONO;
        ctx.textAlign = "left";
        ctx.fillStyle = C.fg3;
        ctx.fillText(rows[r2][0], pxBox + 14, iy + 5);

        ctx.font = "700 10.5px " + FONT_MONO;
        ctx.textAlign = "right";
        ctx.fillStyle = rows[r2][2];
        ctx.fillText(rows[r2][1], pxBox + sideW - 14, iy + 5);
        iy += 31;
      }
    } else {
      /* Compact bottom instrumentation strip on mobile */
      var stripY2 = chY + chH + 10;
      rrect(ctx, chX, stripY2, chW, 64, 8);
      ctx.fillStyle = "rgba(8,15,12,0.90)";
      ctx.fill();
      ctx.strokeStyle = "rgba(110,231,183,0.22)";
      ctx.stroke();
      ctx.font = "600 10px " + FONT_MONO;
      ctx.textAlign = "left";
      ctx.fillStyle = C.fg;
      ctx.fillText(sh.sym + " " + sh.dir.toUpperCase() + " · R:R 1:" + rr.toFixed(2) + " · PROGRES " + progPct + "%", chX + 12, stripY2 + 22);
      ctx.fillStyle = slCol;
      ctx.fillText("TP +" + pctToTp.toFixed(2) + "% · SL -" + pctToSl.toFixed(2) + "% · " + (sh.trail ? "TRAIL AKTIF" : "TRAIL SIAGA"), chX + 12, stripY2 + 44);
    }
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     RENDER LOOP & LIFECYCLE
     ═══════════════════════════════════════════════════════════════════════════ */
  function resize() {
    if (!S.stage || !S.canvas || !S.ctx) return;
    var w = Math.max(280, Math.round(S.stage.clientWidth || 720));
    var h = Math.max(360, Math.round(S.stage.clientHeight || 520));
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (S.w !== w || S.h !== h || S.dpr !== dpr) {
      S.w = w;
      S.h = h;
      S.dpr = dpr;
      S.canvas.width = Math.round(w * dpr);
      S.canvas.height = Math.round(h * dpr);
      S.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    if (S.paused) renderFrame(0.016);
  }

  function renderFrame(dt) {
    if (!S.ctx) return;
    var ctx = S.ctx;
    ctx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
    if (S.view === "neural") renderNeural(ctx, S.w, S.h, dt, S.t);
    else if (S.view === "debat") renderDebat(ctx, S.w, S.h, dt, S.t);
    else renderShield(ctx, S.w, S.h, dt, S.t);
  }

  function loop(now) {
    if (S.paused || !S.visible || document.hidden) { S.raf = 0; return; }
    var dt = S.lastT ? Math.min(0.05, (now - S.lastT) / 1000) : 0.016;
    S.lastT = now;
    S.t += dt;
    renderFrame(dt);
    S.raf = requestAnimationFrame(loop);
  }

  function ensureInit() {
    var host = document.getElementById("bot-agent-3d");
    if (!host) return false;
    if (S.inited && S.host === host) return true;
    S.inited = true;
    seedParticles();
    buildDOM(host);
    resize();

    if (window.ResizeObserver) {
      new ResizeObserver(function () { resize(); }).observe(S.stage);
    } else {
      window.addEventListener("resize", resize);
    }
    if (window.IntersectionObserver) {
      new IntersectionObserver(function (ents) {
        S.visible = !!(ents[0] && ents[0].isIntersecting);
        if (S.visible && !S.paused && !S.raf) { S.lastT = 0; S.raf = requestAnimationFrame(loop); }
      }, { threshold: 0.05 }).observe(S.stage);
    }
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden && S.visible && !S.paused && !S.raf) {
        S.lastT = 0;
        S.raf = requestAnimationFrame(loop);
      }
    });

    renderFrame(0.016);
    if (!S.paused && !S.raf) {
      S.lastT = 0;
      S.raf = requestAnimationFrame(loop);
    }
    return true;
  }

  window.QKUK3D = {
    update: function (B) {
      if (!ensureInit()) return;
      parseLiveState(B);
      refreshSubBar();
      refreshFooter();
      resize();
      if (S.paused) renderFrame(0.016);
    },
    setView: setView,
    resize: resize,
    /* Harmless compatibility no-op (3D Galaxy removed from #bubbles) */
    galaxy: { setActive: function () {}, setData: function () {}, setQuery: function () {} }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { ensureInit(); });
  } else {
    ensureInit();
  }
})();
