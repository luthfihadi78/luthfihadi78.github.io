/* QKUK Terminal — Agent Command Deck (Pure High-DPI 2D Canvas Telemetry HUD)
   Zero Three.js / Zero WebGL / Zero external CDN — crisp Retina motion graphics:
     1. SOLAR  — Tata Surya 14 Agent (Kompleks: Sun Plasma, 14 Planet Unik, Bulan,
                 Cincin 2-Lapis, Sabuk Asteroid 120 Batu, Komet Ekor Ion & Pulsa Data)
     2. DEBAT  — Pertarungan Taktis Banteng (Bull) vs Beruang (Bear) → Vonis Trader
     3. SHIELD — Radar Harga Live, Force-Field TP, Horizon Entry & Perisai Trailing SL */
(function () {
  "use strict";

  /* 14 Planet Agent — 8 Planet Dalam (Analis Panel, termasuk PD Zone Fib 0/0.5/1 + EQL/EQH) + Sabuk Asteroid + 6 Planet Luar (Eksekusi) */
  var AGENTS = [
    /* Inner System — 8 Analyst Worlds */
    { id: "technical",      nama: "TECHNICAL",  orbit: 0,  rFrac: 0.195, speed: 0.43, phase: 0.3,  size:  6.2, kind: "mercury",  colA: "#A7F3D0", colB: "#2D5B4E", moons: 0, ring: null,      tilt:  0.04, peran: "skor QKUK & lantai arah" },
    { id: "microstructure", nama: "MICRO",      orbit: 1,  rFrac: 0.255, speed: 0.35, phase: 1.8,  size:  7.4, kind: "venus",    colA: "#6EE7B7", colB: "#195341", moons: 0, ring: null,      tilt: -0.03, peran: "footprint / CVD / OI" },
    { id: "structure",      nama: "STRUCTURE",  orbit: 2,  rFrac: 0.315, speed: 0.29, phase: 3.3,  size:  8.4, kind: "terra",    colA: "#34D399", colB: "#0E3F42", moons: 1, ring: null,      tilt:  0.02, peran: "OB / FVG / iFVG / S-R" },
    { id: "pd_zone",        nama: "PD ZONE",    orbit: 3,  rFrac: 0.375, speed: 0.25, phase: 4.8,  size:  8.6, kind: "crystal",  colA: "#E7D39F", colB: "#205B4B", moons: 1, ring: "halo",    tilt: -0.02, peran: "Fib 0/0.5/1 P/D · EQL & EQH" },
    { id: "regime",         nama: "REGIME",     orbit: 4,  rFrac: 0.435, speed: 0.21, phase: 0.7,  size:  7.8, kind: "mars",     colA: "#F29C8F", colB: "#682924", moons: 2, ring: null,      tilt: -0.04, peran: "skor regime 0–100" },
    { id: "memory",         nama: "MEMORY",     orbit: 5,  rFrac: 0.495, speed: 0.18, phase: 2.1,  size:  8.0, kind: "crystal",  colA: "#F5C45C", colB: "#5C4314", moons: 1, ring: "thin",    tilt:  0.03, peran: "histori trade serupa" },
    { id: "fade",           nama: "FADE",       orbit: 6,  rFrac: 0.555, speed: 0.155,phase: 3.8,  size:  7.2, kind: "volcanic", colA: "#E8877C", colB: "#3A1718", moons: 0, ring: null,      tilt: -0.02, peran: "deteksi crowding" },
    { id: "orderflow", nama: "FLOW 14", orbit: 7, rFrac: 0.585, speed: 0.145, phase: 0.9, size: 7.8, kind: "crystal", colA: "#65F5EA", colB: "#5444CD", moons: 1, ring: "halo", tilt: 0.08, peran: "Bayangan · AMDX / True Open / VWAP / CVD" },
    /* Outer System — 6 Giant Execution & System Worlds (beyond Main Asteroid Belt at rFrac ~0.61) */
    { id: "trader",         nama: "ENTRY AI",   orbit: 8,  rFrac: 0.675, speed: 0.135, phase: 4.2, size: 13.0, kind: "jupiter",  colA: "#6EE7B7", colB: "#134738", moons: 2, ring: null,      tilt:  0.03, peran: "setuju / tolak / tunggu" },
    { id: "posisi_ai",      nama: "POSISI AI",  orbit: 9,  rFrac: 0.745, speed: 0.112, phase: 1.1, size: 11.6, kind: "saturn",   colA: "#E7D39F", colB: "#5E4D27", moons: 1, ring: "saturn",  tilt: -0.03, peran: "trail / SL / tahan" },
    { id: "btc_agent",      nama: "BTC MON",    orbit: 10,  rFrac: 0.815, speed: 0.095, phase: 5.6, size: 11.2, kind: "gold",     colA: "#F5C45C", colB: "#6E4A11", moons: 1, ring: "halo",    tilt:  0.04, peran: "bias BTC 5m–4h" },
    { id: "timemachine",    nama: "TM v3",      orbit: 11, rFrac: 0.88,  speed: 0.080, phase: 2.4, size: 10.2, kind: "uranus",   colA: "#7CE8DC", colB: "#174E52", moons: 1, ring: "vertical",tilt: -0.02, peran: "replay 5m + biaya 0,20%" },
    { id: "riset",          nama: "RISET",      orbit: 12, rFrac: 0.94,  speed: 0.068, phase: 3.9, size:  9.8, kind: "neptune",  colA: "#5CC8B8", colB: "#103242", moons: 1, ring: null,      tilt:  0.02, peran: "audit harian & OOS 30%" },
    { id: "broker",         nama: "BROKER",     orbit: 13, rFrac: 1.00,  speed: 0.056, phase: 0.4, size: 11.0, kind: "station",  colA: "#2DD4A7", colB: "#0B3A2E", moons: 3, ring: "double",  tilt: -0.03, peran: "eksekusi Binance CROSSED" }
  ];

  /* Inter-planetary telemetry data links (live animated signal packets flying between orbiting planets) */
  var LINKS = [
    ["sun", "orderflow"], ["sun", "technical"], ["sun", "structure"], ["sun", "pd_zone"], ["sun", "regime"],
    ["sun", "trader"], ["sun", "btc_agent"], ["sun", "broker"],
    ["technical", "trader"], ["microstructure", "posisi_ai"],
    ["structure", "timemachine"], ["pd_zone", "trader"], ["pd_zone", "posisi_ai"],
    ["regime", "btc_agent"], ["memory", "riset"], ["fade", "trader"],
    ["btc_agent", "trader"], ["timemachine", "trader"],
    ["trader", "broker"], ["posisi_ai", "broker"]
  ];

  var VIEW_TABS = [
    { id: "solar",  lbl: "Tata Surya 14",      hint: "Sistem tata surya 14 planet agent (termasuk PD Zone Fib 0/0.5/1 P/D + EQL/EQH)" },
    { id: "debat",  lbl: "Banteng vs Beruang", hint: "Pertarungan taktis Banteng (Bull) vs Beruang (Bear)" },
    { id: "shield", lbl: "Shield SL / TP",     hint: "Radar harga live, Force-Field TP & Perisai Trailing SL" }
  ];

  var DECISION_MODES = [
    { id: "live",     cls: "m-live",     lbl: "● LIVE",       hint: "Ikuti tahap keputusan bot secara real-time (otomatis 5× paralel / 8× cluster burst)" },
    { id: "analisa",  cls: "m-analisa",  lbl: "⚡ Analisa 5×", hint: "Pratinjau animasi scan paralel 5 koin serentak (twin radar sweep + 5 probe koin)" },
    { id: "burst",    cls: "m-burst",    lbl: "☄️ Burst 8×",  hint: "Pratinjau animasi Cluster Quality Boost (8 koin serentak searah BTC + F-Pro)" },
    { id: "eksekusi", cls: "m-eksekusi", lbl: "🚀 Eksekusi",  hint: "Pratinjau animasi saat order dieksekusi (emerald warp conduit → BROKER)" },
    { id: "tolak",    cls: "m-tolak",    lbl: "🛡️ Tolak",     hint: "Pratinjau animasi saat sinyal ditolak/veto (perisai heksagonal merah + defleksi paket)" },
    { id: "antre",    cls: "m-antre",    lbl: "⏳ Antre 15m", hint: "Pratinjau animasi saat menunggu pullback Fib 0.5 15m (orbit parkir PD ZONE)" },
    { id: "reclaim",  cls: "m-reclaim",  lbl: "💧 SMC·OB",    hint: "Pratinjau Agent 14 MTF OB, 7-Tahap SMC Liquidity Sweep & USDT.D Inverse Macro" },
    { id: "pump2",    cls: "m-pump2",    lbl: "🔥 Jalur 2 Pump", hint: "Pantau koin pasca-pump keras durasi panjang di orbit luar menunggu market melemah" },
    { id: "hold",     cls: "m-hold",     lbl: "🟢 Hold",      hint: "Pratinjau animasi saat posisi LIVE dikawal POSISI AI + Exit Lock" }
  ];

  var ANALYST_IDS = ["technical", "microstructure", "structure", "pd_zone", "regime", "memory", "fade", "orderflow"];

  var C = {
    bg0:    "#050908",
    bg1:    "#0B1410",
    s1:     "#0D1713",
    line:   "#1B2B24",
    line2:  "#263D33",
    mint:   "#6EE7B7",
    cyan:   "#67E8F9",
    up:     "#2DD4A7",
    dn:     "#E8877C",
    red:    "#F07D72",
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

  function phaseColor(phase) {
    if (phase === "analisa") return C.cyan;
    if (phase === "burst") return "#FDE68A";
    if (phase === "eksekusi") return C.up;
    if (phase === "tolak") return C.red;
    if (phase === "antre") return C.amber;
    if (phase === "pump2") return "#FB923C";
    if (phase === "hold") return C.mint;
    return C.gold;
  }

  function phaseRgba(phase, a) {
    if (phase === "analisa") return "rgba(103,232,249," + a + ")";
    if (phase === "burst") return "rgba(253,230,138," + a + ")";
    if (phase === "eksekusi") return "rgba(45,212,167," + a + ")";
    if (phase === "tolak") return "rgba(240,125,114," + a + ")";
    if (phase === "antre") return "rgba(245,196,92," + a + ")";
    if (phase === "pump2") return "rgba(251,146,60," + a + ")";
    if (phase === "hold") return "rgba(110,231,183," + a + ")";
    return "rgba(216,200,154," + a + ")";
  }

  function phaseLabel(phase, workers) {
    if (phase === "burst") return "☄️ BURST " + (workers && workers > 1 ? workers + "×" : "8×");
    if (phase === "analisa") return workers && workers > 1 ? ("⚡ ANALISA " + workers + "×") : "⚡ ANALISA";
    if (phase === "eksekusi") return workers && workers > 1 ? ("🚀 EKSEKUSI " + workers + "×") : "🚀 EKSEKUSI";
    if (phase === "tolak") return "🛡️ DITOLAK";
    if (phase === "antre") return "⏳ ANTRE 15M";
    if (phase === "pump2") return "🔥 JALUR 2 PUMP";
    if (phase === "hold") return "🟢 HOLD · LOCK";
    return "◎ SIAGA";
  }

  function fmtPx(v) {
    var f = Number(v);
    if (!isFinite(f)) return "—";
    var a = Math.abs(f);
    return a >= 1000 ? f.toFixed(2) : a >= 1 ? f.toFixed(4) : a >= 0.01 ? f.toFixed(5) : f.toFixed(7);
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
    modeBar: null,
    modeTag: null,
    subBar: null,
    footer: null,
    w: 760,
    h: 540,
    dpr: 1,
    view: "solar",
    previewMode: "live",
    previewCoin: null,
    paused: REDUCED,
    visible: true,
    raf: 0,
    lastT: 0,
    t: 0,
    selectedAgent: null,
    hoveredAgent: null,
    selectedShieldIdx: 0,
    ptr: { x: -999, y: -999, inside: false },

    /* Animated cosmic & HUD particles */
    stars: [],
    meteors: [],
    asteroids: [],
    pulses: [],
    ripples: [],
    fxSparks: [],
    execSeq: null,
    pendingExec: null,
    seenOpenKeys: null,
    lastExecPreviewT: -99,
    coinHitboxes: [],
    dust: [],
    sparks: [],
    debClashRatio: 0.5,
    nodeCoords: {},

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
      liveDecision: {
        phase: "siaga",
        sym: "ETH",
        dir: "",
        reason: "Memantau sinyal 6 engine secara real-time",
        approvers: {},
        rejectors: {},
        live: true
      },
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

  function seedSpace() {
    /* 150 layered twinkling background stars (seeded deterministically for elegance) */
    S.stars = [];
    for (var i = 0; i < 150; i++) {
      var hero = i < 10;
      var tint = i % 7 === 0 ? "#A7F3D0" : (i % 11 === 0 ? "#F5C45C" : (i % 13 === 0 ? "#F6B7AE" : "#DCEBE4"));
      S.stars.push({
        x: Math.random(),
        y: Math.random(),
        r: hero ? (1.45 + Math.random() * 0.9) : (0.45 + Math.random() * 1.05),
        a: hero ? (0.65 + Math.random() * 0.35) : (0.18 + Math.random() * 0.52),
        spd: 0.7 + Math.random() * 2.4,
        ph: Math.random() * Math.PI * 2,
        hero: hero,
        col: tint
      });
    }

    /* 3 periodic diagonal shooting stars / meteors */
    S.meteors = [];
    for (var m = 0; m < 3; m++) {
      S.meteors.push({
        t0: m * 4.5 + Math.random() * 2,
        period: 11 + m * 3.7,
        sx: 0.12 + Math.random() * 0.72,
        sy: 0.04 + Math.random() * 0.28,
        dx: 0.18 + Math.random() * 0.12,
        dy: 0.10 + Math.random() * 0.09
      });
    }

    /* 125 individually orbiting rocky/ice micro-asteroids in Main Asteroid Belt */
    S.asteroids = [];
    for (var a = 0; a < 125; a++) {
      S.asteroids.push({
        ang: (a / 125) * Math.PI * 2 + (Math.random() - 0.5) * 0.25,
        rFrac: 0.585 + Math.random() * 0.056,
        spd: 0.095 + Math.random() * 0.048,
        size: 0.75 + Math.random() * 1.45,
        glint: a % 5 === 0,
        ph: Math.random() * Math.PI * 2,
        tiltY: (Math.random() - 0.5) * 0.03
      });
    }

    /* Inter-planetary data packets */
    S.pulses = [];
    for (var l = 0; l < LINKS.length; l++) {
      S.pulses.push({
        linkIdx: l,
        from: LINKS[l][0],
        to: LINKS[l][1],
        p: (l * 0.173) % 1,
        speed: 0.22 + (l % 4) * 0.06,
        dir: l % 3 === 0 ? -1 : 1
      });
    }

    /* Dust for Debat & Shield views */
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

    /* Sparks for Debat Arena */
    S.sparks = [];
    for (var k = 0; k < 42; k++) {
      S.sparks.push(makeSpark(0, 0, k % 2 === 0 ? 1 : -1));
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
    if (S.ripples.length > 24) S.ripples.shift();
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
    st.pumpWatch = B.pump_watch || { items: [], market_buruk: {} };

    /* Hanya picu animasi 4-ketukan eksekusi saat posisi BARU benar-benar terbuka (bukan Hold/Idle/load awal) */
    var nextOpenMap = {};
    var firstInit = S.seenOpenKeys === null;
    open.forEach(function (p) {
      var osym = String(p.sym || "").toUpperCase().replace("USDT", "");
      if (!osym) return;
      var odir = String(p.dir || "").toLowerCase();
      var okey = osym + "|" + odir + "|" + String(p.dibuka || p.waktu || "");
      nextOpenMap[okey] = 1;
      if (!firstInit && !S.seenOpenKeys[okey]) {
        triggerExecSequence(osym, odir);
      }
    });
    S.seenOpenKeys = nextOpenMap;

    /* Agent status & Debate extraction */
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

    /* Debate Arena payload */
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
      if (id === "orderflow") {
        var flow = ((debK || {}).panel || {}).orderflow;
        if (flow) {
          s = flow.status === "VALID BULLISH" ? "up" : flow.status === "VALID BEARISH" ? "dn" : "warn";
          det = debSym + " · " + flow.status + " · " + (flow.reason || "Bayangan");
        }
      } else if (activeAnalysts[id]) {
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

    /* Active coins dock */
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

    /* Shield SL/TP payloads */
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

    /* ── 30 Nov: Ekstrak Tahap Keputusan Live (Analisa / Eksekusi / Tolak / Antre / Hold) ── */
    var decPhase = "siaga";
    var decSym = st.focusSym ? st.focusSym.replace("USDT", "") : "";
    var decDir = String(F.dir || "").toLowerCase();
    var decReason = "";
    var approvers = {}, rejectors = {};

    /* Kumpulkan suara individual dari kandidat panel terbaru */
    if (debK) {
      var dDir = String(debK.dir || "").toLowerCase();
      ((debK.panel || {}).klaim || []).forEach(function (c) {
        var aid = c.analis;
        if (!aid) return;
        var sup = String(c.dukung || c.arah || "").toLowerCase();
        if (sup === dDir || sup === "dukung" || sup === "setuju") approvers[aid] = 1;
        else if ((dDir === "long" && sup === "short") || (dDir === "short" && sup === "long") || sup === "lawan" || sup === "tolak") rejectors[aid] = 1;
      });
    }

    var alBaris = ((B.agent_log || {}).baris) || [];
    var latestLog = alBaris[0] || null;
    var latestNyata = (debK && debK.nyata) ? String(debK.nyata.aksi || "").toLowerCase().trim() : "";
    var latestNyataJenis = (debK && debK.nyata) ? String(debK.nyata.jenis || "").toLowerCase().trim() : "";
    var latestLlmAksi = (debK && debK.llm) ? String(debK.llm.aksi || "").toLowerCase().trim() : "";
    /* 30 Nov (bugfix) — Hanya nyalakan mode EKSEKUSI bila benar-benar `buka` order,
       BUKAN saat `aksi === "tidak dieksekusi"` (yang dulu cocok dengan indexOf("eksekusi"))
       dan BUKAN saat `jenis === "bounce"` (penyesuaian TP ≤0.8R sebelum veto/broker). */
    var isRealExec = (latestNyataJenis === "buka") || (latestNyata === "eksekusi" && latestNyataJenis !== "bounce");

    if (st.focusAktif && st.focusTahap === "eksekusi") {
      decPhase = "eksekusi";
      decReason = st.focusNote || ("Menembak order LIVE " + (decSym || "SETUP") + " ke Binance CROSSED");
    } else if (st.focusAktif && (st.focusTahap === "analisa" || st.focusTahap === "menimbang" || st.focusTahap === "memutus" || st.focusTahap === "siklus")) {
      decPhase = "analisa";
      decSym = decSym || (debK ? String(debK.sym || "").replace("USDT", "") : "") || (coins[0] ? coins[0].sym : "ETH");
      decReason = st.focusNote || ("7 analis + Orderflow bayangan + ENTRY AI sedang memindai setup $" + decSym);
    } else if (isRealExec && debK) {
      decPhase = "eksekusi";
      decSym = String(debK.sym || "").replace("USDT", "") || decSym || "ETH";
      decDir = String(debK.dir || decDir || "").toLowerCase();
      decReason = (debK.nyata && debK.nyata.alasan) || (debK.llm && debK.llm.alasan) || ("Order $" + decSym + " dieksekusi ke BROKER");
    } else if ((latestNyataJenis === "tolak" || latestNyataJenis === "gate" || latestNyata.indexOf("tolak") >= 0 || latestNyata.indexOf("blokir") >= 0 || latestLlmAksi === "tolak") && debK) {
      decPhase = "tolak";
      decSym = String(debK.sym || "").replace("USDT", "") || decSym || "ETH";
      decDir = String(debK.dir || decDir || "").toLowerCase();
      decReason = (debK.nyata && debK.nyata.alasan) || (debK.llm && debK.llm.alasan) || ("Setup $" + decSym + " ditahan perisai veto");
      if (!Object.keys(rejectors).length) { rejectors.trader = 1; rejectors.pd_zone = 1; }
    } else if (st.openCount > 0) {
      var op0 = open[0] || {};
      decPhase = "hold";
      decSym = String(op0.sym || "").replace("USDT", "") || decSym || "ETH";
      decDir = String(op0.dir || "").toLowerCase();
      decReason = "POSISI AI & Exit Lock mengawal $" + decSym + " " + decDir.toUpperCase()
        + (op0.r_kini != null ? (" (" + (Number(op0.r_kini) >= 0 ? "+" : "") + Number(op0.r_kini).toFixed(2) + "R)") : "");
    } else if (st.queueCount > 0 || latestNyataJenis === "tunggu" || latestNyata === "ditunda") {
      var q0 = queue[0] || {};
      decPhase = "antre";
      decSym = String(q0.sym || (debK && debK.sym) || "").replace("USDT", "") || decSym || "ETH";
      decDir = String(q0.dir || (debK && debK.dir) || "").toLowerCase();
      decReason = String(q0.alasan || (debK && debK.nyata && debK.nyata.alasan) || ("Menunggu pullback 15m Fib 0.5 / retest pada $" + decSym)).slice(0, 96);
    } else if (latestLog && latestLog.sym) {
      var lTh = String(latestLog.tahap || "").toLowerCase().trim();
      decSym = String(latestLog.sym || "").replace("USDT", "") || "ETH";
      decPhase = lTh.indexOf("tolak") >= 0 ? "tolak" : (lTh === "eksekusi" || lTh === "buka") ? "eksekusi" : "analisa";
      decReason = String(latestLog.pesan || "").slice(0, 96);
    }
    if (!decSym) decSym = (coins[0] && coins[0].sym) ? coins[0].sym : "ETH";

    /* 30 Nov — Kumpulkan seluruh koin yang sedang di-scan SERENTAK (5× paralel / 8× Cluster Burst) */
    var rawSyms = Array.isArray(F.syms) ? F.syms : [];
    var decSyms = [], seenS = {};
    rawSyms.forEach(function (x) {
      var u = String(x || "").toUpperCase().replace("USDT", "");
      if (u && !seenS[u]) { seenS[u] = 1; decSyms.push(u); }
    });
    if (!decSyms.length && decSym) { decSyms.push(decSym); seenS[decSym] = 1; }
    /* Bila fokus.syms belum berisi >1 koin tapi ada kandidat aktif di antrean/panel, tampilkan saat analisa */
    if (decSyms.length <= 1 && (decPhase === "analisa" || decPhase === "antre") && queue.length > 1) {
      queue.slice(0, 5).forEach(function (q) {
        var u = String(q.sym || "").toUpperCase().replace("USDT", "");
        if (u && !seenS[u]) { seenS[u] = 1; decSyms.push(u); }
      });
    }
    var decWorkers = Number(F.workers || 0) || (decSyms.length > 1 ? Math.min(8, decSyms.length) : 1);
    var decCluster = !!F.cluster || (decSyms.length >= 6 && (decPhase === "analisa" || decPhase === "eksekusi"));
    if (decCluster && decPhase === "analisa") {
      decPhase = "burst";
      decWorkers = Math.max(decWorkers, Math.min(8, decSyms.length));
    }

    st.liveDecision = {
      phase: decPhase,
      sym: decSym,
      syms: decSyms.slice(0, 8),
      workers: decWorkers,
      cluster: decCluster,
      dir: decDir,
      reason: decReason || st.focusNote,
      approvers: approvers,
      rejectors: rejectors,
      live: true
    };
  }

  function buildSwarmList(leadSym, count) {
    var pool = [];
    var seen = {};
    function pushS(x) {
      var u = String(x || "").toUpperCase().replace("USDT", "");
      if (u && !seen[u]) { seen[u] = 1; pool.push(u); }
    }
    pushS(leadSym);
    ((S.state.liveDecision && S.state.liveDecision.syms) || []).forEach(pushS);
    (S.state.coins || []).forEach(function (c) { pushS(c.sym); });
    ["ETH", "FET", "ROBO", "APT", "DOGE", "HYPE", "SSV", "ARX", "LTC", "TIA"].forEach(pushS);
    return pool.slice(0, count);
  }

  function getEffectiveDecision() {
    var st = S.state;
    var base = st.liveDecision || { phase: "siaga", sym: "ETH", syms: ["ETH"], workers: 1, cluster: false, dir: "", reason: "", approvers: {}, rejectors: {}, live: true };
    var chosenSym = S.previewCoin || base.sym || "ETH";
    if (S.previewMode === "live") {
      if (S.previewCoin && S.previewCoin !== base.sym) {
        var reSyms = [S.previewCoin].concat((base.syms || []).filter(function (s) { return s !== S.previewCoin; })).slice(0, 8);
        return {
          phase: base.phase, sym: S.previewCoin, syms: reSyms,
          workers: base.workers || 1, cluster: !!base.cluster, dir: base.dir,
          reason: base.reason, approvers: base.approvers, rejectors: base.rejectors, live: true
        };
      }
      return base;
    }
    var m = S.previewMode;
    if (m === "analisa") {
      var s5 = buildSwarmList(chosenSym, 5);
      return {
        phase: "analisa", sym: s5[0], syms: s5, workers: 5, cluster: false, dir: "short", live: false,
        reason: "PRATINJAU 5× PARALEL · 7 analis + Orderflow bayangan + ENTRY AI memindai 5 koin serentak: " + s5.map(function (x) { return "$" + x; }).join(", "),
        approvers: { technical: 1, structure: 1, pd_zone: 1 },
        rejectors: {}
      };
    }
    if (m === "burst") {
      var s8 = buildSwarmList(chosenSym, 8);
      return {
        phase: "burst", sym: s8[0], syms: s8, workers: 8, cluster: true, dir: "short", live: false,
        reason: "PRATINJAU CLUSTER BOOST 8× · 8 koin serentak searah BTC + lolos F-Pro (batas rugi ≤$2/trade): " + s8.map(function (x) { return "$" + x; }).join(", "),
        approvers: { technical: 1, microstructure: 1, structure: 1, pd_zone: 1, regime: 1, memory: 1, btc_agent: 1, timemachine: 1, trader: 1, broker: 1 },
        rejectors: {}
      };
    }
    if (m === "eksekusi") {
      var s3 = buildSwarmList(chosenSym, 3);
      return {
        phase: "eksekusi", sym: chosenSym, syms: s3, workers: 3, cluster: false, dir: "short", live: false,
        reason: "PRATINJAU · Konsensus kuat → Warp Conduit menembak order serentak " + s3.map(function (x) { return "$" + x; }).join(", ") + " via ENTRY AI → BROKER",
        approvers: { technical: 1, microstructure: 1, structure: 1, pd_zone: 1, regime: 1, memory: 1, trader: 1, broker: 1 },
        rejectors: {}
      };
    }
    if (m === "tolak") {
      return {
        phase: "tolak", sym: chosenSym, syms: [chosenSym], workers: 1, cluster: false, dir: "long", live: false,
        reason: "PRATINJAU · VETO aktif (1h Premium + atap EQH) → perisai heksagonal menolak $" + chosenSym + ", BROKER standby",
        approvers: { technical: 1 },
        rejectors: { pd_zone: 1, regime: 1, fade: 1, trader: 1 }
      };
    }
    if (m === "antre") {
      return {
        phase: "antre", sym: chosenSym, syms: [chosenSym], workers: 1, cluster: false, dir: "short", live: false,
        reason: "PRATINJAU · Orbit parkir PD ZONE menunggu pullback 15m Fib 0.5 (maks 4 jam) untuk $" + chosenSym,
        approvers: { technical: 1, structure: 1 },
        rejectors: {}
      };
    }
    if (m === "reclaim") {
      var um = st.usdtdMacro || {};
      var uBias = String(um.macro_bias || "NEUTRAL");
      var rDir = uBias === "SHORT_MARKET" ? "short" : "long";
      return {
        phase: "reclaim", sym: chosenSym, syms: [chosenSym], workers: 1, cluster: false, dir: rDir, live: false,
        reason: "R13 SMC·OB · 7-Tahap BOS/MSS → Inducement → BSL/SSL → OB MTF → Sweep & Reclaim → Konfirmasi · USDT.D " + uBias + (um.usdt_dom ? (" (" + Number(um.usdt_dom).toFixed(2) + "%)") : ""),
        approvers: { orderflow: 1, structure: 1, pd_zone: 1, btc_agent: 1, trader: 1 },
        rejectors: {}
      };
    }
    if (m === "pump2") {
      var pwItems = ((st.pumpWatch && st.pumpWatch.items) || []);
      var pSyms = pwItems.length
        ? pwItems.slice(0, 6).map(function (x) { return String(x.sym || "").replace("USDT", ""); })
        : buildSwarmList(chosenSym, 4);
      var leadP = pSyms[0] || chosenSym;
      return {
        phase: "pump2", sym: leadP, syms: pSyms, workers: pSyms.length, cluster: false, dir: "short", live: false,
        reason: "JALUR 2 (A+B) · Memantau " + pSyms.length + " koin pasca-pump keras (4H Merah < EMA9 · A: ≥80%+BTC<E21 SL 6% TP 2R | B: ≥100% SL Peak TP 1.5R · noBE · Cap $5)",
        approvers: { fade: 1, regime: 1, trader: 1 },
        rejectors: {}
      };
    }
    return {
      phase: "hold", sym: chosenSym, syms: [chosenSym], workers: 1, cluster: false, dir: "short", live: false,
      reason: "PRATINJAU · POSISI AI + BROKER + PD ZONE mengawal posisi LIVE $" + chosenSym + " (Exit Lock +0.50R)",
      approvers: { posisi_ai: 1, broker: 1, pd_zone: 1 },
      rejectors: {}
    };
  }

  function planetRoleFor(id, dec, aSt) {
    var ph = dec.phase;
    if (id === "orderflow") return aSt === "idle" ? "idle" : "scan";
    var isAnalyst = ANALYST_IDS.indexOf(id) >= 0;
    if (ph === "burst") {
      if (id === "trader" || id === "broker") return "exec";
      if (isAnalyst || id === "btc_agent" || id === "timemachine") return "exec_ok";
      if (id === "posisi_ai") return "guard";
      return "scan";
    }
    if (ph === "analisa") {
      if (isAnalyst || id === "trader" || id === "btc_agent" || id === "timemachine") return "scan";
      if (id === "broker") return "standby";
      return "idle";
    }
    if (ph === "eksekusi") {
      if (id === "trader" || id === "broker") return "exec";
      if (dec.rejectors && dec.rejectors[id]) return "veto";
      if (id === "pd_zone" || id === "technical" || id === "structure" || (dec.approvers && dec.approvers[id])) return "exec_ok";
      if (id === "posisi_ai") return "guard";
      return "ok";
    }
    if (ph === "tolak") {
      if ((dec.rejectors && dec.rejectors[id]) || id === "trader" || (id === "pd_zone" && !dec.approvers.pd_zone)) return "veto";
      if (id === "broker") return "standby";
      if (dec.approvers && dec.approvers[id]) return "ok";
      return "idle";
    }
    if (ph === "antre") {
      if (id === "pd_zone" || id === "trader") return "queue";
      if (id === "structure" || id === "timemachine" || id === "btc_agent") return "scan";
      if (id === "broker") return "standby";
      return "idle";
    }
    if (ph === "pump2") {
      if (id === "fade" || id === "regime" || id === "trader") return "queue";
      if (id === "btc_agent" || id === "timemachine" || id === "broker") return "scan";
      return "idle";
    }
    if (ph === "hold") {
      if (id === "posisi_ai" || id === "broker") return "guard";
      if (id === "pd_zone" || id === "btc_agent") return "guard_sub";
      return aSt === "dn" ? "idle" : "ok";
    }
    return "idle";
  }

  function spawnFxSparks(x, y, col, n, vxBias, vyBias) {
    if (REDUCED || S.paused) return;
    for (var i = 0; i < n; i++) {
      if (S.fxSparks.length >= 64) S.fxSparks.shift();
      var ang = Math.random() * Math.PI * 2;
      var spd = 28 + Math.random() * 88;
      S.fxSparks.push({
        x: x, y: y,
        vx: Math.cos(ang) * spd + (vxBias || 0),
        vy: Math.sin(ang) * spd + (vyBias || 0),
        col: col,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.45,
        r: 1.2 + Math.random() * 1.9
      });
    }
  }

  function triggerExecSequence(sym, dir) {
    var cleanSym = String(sym || "").toUpperCase().replace("USDT", "") || "ETH";
    var dStr = String(dir || "").toLowerCase();
    var isShort = dStr === "short";
    S.pendingExec = {
      sym: cleanSym,
      dir: dStr,
      col: isShort ? C.red : C.up,
      glow: isShort ? "#FCA5A5" : "#6EE7B7",
      rgba: isShort ? "rgba(240,125,114," : "rgba(45,212,167,",
      dirTxt: dStr ? dStr.toUpperCase() : "EXEC"
    };
  }

  function activatePendingExec() {
    if (!S.pendingExec) return;
    var pe = S.pendingExec;
    S.pendingExec = null;
    S.execSeq = {
      sym: pe.sym,
      dir: pe.dir,
      col: pe.col,
      glow: pe.glow,
      rgba: pe.rgba,
      dirTxt: pe.dirTxt,
      life: 0,
      maxLife: 2.35
    };
  }

  function drawExecSequence(ctx, coords, cx, cy, w, h, dt) {
    var seq = S.execSeq;
    if (!seq) return;
    if (!S.paused) seq.life += dt;
    if (seq.life >= seq.maxLife) {
      S.execSeq = null;
      return;
    }

    var trader = coords.trader || coords.sun;
    var broker = coords.broker || trader;
    var posisi = coords.posisi_ai || broker;
    if (!broker || !trader) return;

    var l = seq.life;

    /* Beat 1 (0.00-0.42s): Sniper Lock-On Reticle at BROKER + ENTRY AI Reactor Charge */
    if (l <= 0.42) {
      var u1 = clamp(l / 0.36, 0, 1);
      var e1 = 1 - Math.pow(1 - u1, 3);
      var a1 = l < 0.06 ? (l / 0.06) : (l > 0.34 ? Math.max(0, (0.42 - l) / 0.08) : 1);
      var retR = lerp(36, 18, e1);
      var chR = lerp(34, 12, e1);

      ctx.save();
      ctx.globalAlpha = a1;
      ctx.translate(broker.x, broker.y);
      ctx.rotate(e1 * 0.42);
      ctx.strokeStyle = seq.col;
      ctx.lineWidth = 1.6;
      var arm = 6;
      for (var c = 0; c < 4; c++) {
        ctx.save();
        ctx.rotate((c * Math.PI) / 2);
        ctx.beginPath();
        ctx.moveTo(retR - arm, -retR);
        ctx.lineTo(retR, -retR);
        ctx.lineTo(retR, -retR + arm);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(retR + 2, 0);
        ctx.lineTo(retR - 4, 0);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = a1 * 0.9;
      ctx.beginPath();
      ctx.arc(trader.x, trader.y, chR, 0, Math.PI * 2);
      ctx.strokeStyle = seq.glow;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(trader.x, trader.y, 3 + e1 * 4, 0, Math.PI * 2);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
      ctx.restore();
    }

    /* Beat 2 (0.32-1.10s): Razor Railgun Beam + Twin Warp Portal + Single Sonar Ring */
    if (l >= 0.32 && l <= 1.10) {
      /* Razor beam (0.32-0.88s) */
      if (l <= 0.88) {
        var u2 = clamp((l - 0.32) / 0.56, 0, 1);
        var headF = clamp(u2 / 0.34, 0, 1);
        var tailF = u2 > 0.52 ? clamp((u2 - 0.52) / 0.48, 0, 1) : 0;
        var bx0 = lerp(trader.x, broker.x, tailF);
        var by0 = lerp(trader.y, broker.y, tailF);
        var bx1 = lerp(trader.x, broker.x, headF);
        var by1 = lerp(trader.y, broker.y, headF);
        var aBeam = u2 < 0.15 ? (u2 / 0.15) : (u2 > 0.72 ? Math.max(0, (1 - u2) / 0.28) : 1);

        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = aBeam;
        ctx.lineCap = "round";

        ctx.beginPath();
        ctx.moveTo(bx0, by0);
        ctx.lineTo(bx1, by1);
        ctx.strokeStyle = seq.rgba + "0.45)";
        ctx.lineWidth = 6.0;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(bx0, by0);
        ctx.lineTo(bx1, by1);
        ctx.strokeStyle = seq.col;
        ctx.lineWidth = 2.4;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(bx0, by0);
        ctx.lineTo(bx1, by1);
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.restore();
      }

      /* Counter-rotating Twin Warp Portal + Coin Capsule Jump (0.36-0.95s) */
      if (l >= 0.36 && l <= 0.95) {
        var up = clamp((l - 0.36) / 0.59, 0, 1);
        var openScale = Math.sin(up * Math.PI);
        var rOut = Math.max(2, 22 * openScale);
        var rIn = Math.max(1.5, 14.5 * openScale);

        ctx.save();
        ctx.globalAlpha = clamp(openScale * 1.25, 0, 1);
        ctx.translate(broker.x, broker.y);

        ctx.save();
        ctx.rotate(up * Math.PI * 2.2);
        ctx.strokeStyle = seq.glow;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, rOut, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.rotate(-up * Math.PI * 2.8);
        ctx.strokeStyle = seq.col;
        ctx.lineWidth = 1.2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, rIn, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        ctx.restore();

        /* Curved Coin Capsule Shot ENTRY AI -> BROKER (0.38-0.86s) */
        if (l >= 0.38 && l <= 0.86) {
          var uc = clamp((l - 0.38) / 0.48, 0, 1);
          var ec = 1 - Math.pow(1 - uc, 2.2);
          var midX = (trader.x + broker.x) * 0.5;
          var midY = Math.min(trader.y, broker.y) - 24;
          var cxP = (1 - ec) * (1 - ec) * trader.x + 2 * (1 - ec) * ec * midX + ec * ec * broker.x;
          var cyP = (1 - ec) * (1 - ec) * trader.y + 2 * (1 - ec) * ec * midY + ec * ec * broker.y;
          ctx.save();
          ctx.globalAlpha = uc < 0.82 ? 0.95 : Math.max(0, (1 - uc) / 0.18);
          drawPill(ctx, cxP, cyP, "$" + seq.sym, {
            align: "center", h: 17, padX: 7, font: "700 9px " + FONT_MONO,
            dot: seq.glow, bg: "rgba(5,12,10,0.95)", border: seq.col, color: "#FFFFFF"
          });
          ctx.restore();
        }
      }

      /* Single Smooth Sonar Wave (0.40-1.10s) */
      if (l >= 0.40 && l <= 1.10) {
        var us = clamp((l - 0.40) / 0.70, 0, 1);
        var srX = lerp(14, 60, 1 - Math.pow(1 - us, 2));
        ctx.save();
        ctx.globalAlpha = (1 - us) * 0.78;
        ctx.beginPath();
        ctx.ellipse(broker.x, broker.y, srX, srX * 0.72, 0, 0, Math.PI * 2);
        ctx.strokeStyle = seq.glow;
        ctx.lineWidth = 1.8 * (1 - us * 0.45);
        ctx.stroke();
        ctx.restore();
      }
    }

    /* Beat 3 (0.72-1.65s): Illuminated BROKER Orbit Circuit + Holographic Telemetry Stamp */
    if (l >= 0.72 && l <= 1.65) {
      var u3 = clamp((l - 0.72) / 0.93, 0, 1);
      var a3 = u3 < 0.16 ? (u3 / 0.16) : (u3 > 0.76 ? Math.max(0, (1 - u3) / 0.24) : 1);

      if (broker.rx && broker.ry) {
        var sweepAng0 = (broker.ang || 0) + u3 * Math.PI * 1.45;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(broker.tilt || 0);

        ctx.globalAlpha = 0.26 * a3;
        ctx.beginPath();
        ctx.ellipse(0, 0, broker.rx, broker.ry, 0, 0, Math.PI * 2);
        ctx.strokeStyle = seq.col;
        ctx.lineWidth = 2.0;
        ctx.stroke();

        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = 0.88 * a3;
        ctx.beginPath();
        ctx.ellipse(0, 0, broker.rx, broker.ry, 0, sweepAng0, sweepAng0 + 0.95);
        ctx.strokeStyle = seq.glow;
        ctx.lineWidth = 2.6;
        ctx.lineCap = "round";
        ctx.stroke();
        ctx.restore();
      }

      /* Holographic HUD Telemetry Stamp near BROKER */
      var stampTxt = "▶ EXEC $" + seq.sym + " " + seq.dirTxt + " · FILLED";
      ctx.font = "700 9.5px " + FONT_MONO;
      var tw3 = ctx.measureText(stampTxt).width;
      var boxW = Math.max(176, tw3 + 32);
      var boxH = 26;
      var bx3 = clamp(broker.x - boxW * 0.5, 16, w - boxW - 16);
      var by3 = clamp(broker.y - (broker.r || 11) - 44, 56, h - 84);
      var scanY = by3 + 2 + ((u3 * 2.2) % 1) * (boxH - 4);

      ctx.save();
      ctx.globalAlpha = a3;
      rrect(ctx, bx3, by3, boxW, boxH, 4);
      ctx.fillStyle = "rgba(5,12,10,0.92)";
      ctx.fill();
      ctx.strokeStyle = seq.rgba + "0.55)";
      ctx.lineWidth = 1;
      ctx.stroke();

      /* Corner bracket accents */
      ctx.strokeStyle = seq.glow;
      ctx.lineWidth = 1.5;
      var tk = 5;
      ctx.beginPath();
      ctx.moveTo(bx3, by3 + tk); ctx.lineTo(bx3, by3); ctx.lineTo(bx3 + tk, by3);
      ctx.moveTo(bx3 + boxW - tk, by3); ctx.lineTo(bx3 + boxW, by3); ctx.lineTo(bx3 + boxW, by3 + tk);
      ctx.moveTo(bx3, by3 + boxH - tk); ctx.lineTo(bx3, by3 + boxH); ctx.lineTo(bx3 + tk, by3 + boxH);
      ctx.moveTo(bx3 + boxW - tk, by3 + boxH); ctx.lineTo(bx3 + boxW, by3 + boxH); ctx.lineTo(bx3 + boxW, by3 + boxH - tk);
      ctx.stroke();

      /* Crisp scanline sweep */
      ctx.beginPath();
      ctx.moveTo(bx3 + 2, scanY);
      ctx.lineTo(bx3 + boxW - 2, scanY);
      ctx.strokeStyle = seq.rgba + "0.28)";
      ctx.lineWidth = 1;
      ctx.stroke();

      /* Status dot & monospace label */
      ctx.beginPath();
      ctx.arc(bx3 + 12, by3 + boxH * 0.5, 2.8, 0, Math.PI * 2);
      ctx.fillStyle = seq.col;
      ctx.fill();

      ctx.fillStyle = "#F3FAF7";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.font = "700 9.5px " + FONT_MONO;
      ctx.fillText(stampTxt, bx3 + 20, by3 + boxH * 0.5 + 0.5);
      ctx.restore();
    }

    /* Beat 4 (1.25-2.30s): Hex Shield Formation at BROKER -> Glide to POSISI AI (SL/TP LOCKED) */
    if (l >= 1.25 && l <= 2.30) {
      var u4 = clamp((l - 1.25) / 1.05, 0, 1);
      var a4 = u4 < 0.14 ? (u4 / 0.14) : (u4 > 0.78 ? Math.max(0, (1 - u4) / 0.22) : 1);
      var tMove = clamp((l - 1.38) / 0.58, 0, 1);
      var em = tMove < 0.5 ? (2 * tMove * tMove) : (1 - Math.pow(-2 * tMove + 2, 2) / 2);

      var arcX = (broker.x + posisi.x) * 0.5;
      var arcY = Math.min(broker.y, posisi.y) - 32;
      var hx = (1 - em) * (1 - em) * broker.x + 2 * (1 - em) * em * arcX + em * em * posisi.x;
      var hy = (1 - em) * (1 - em) * broker.y + 2 * (1 - em) * em * arcY + em * em * posisi.y;

      ctx.save();
      ctx.globalAlpha = a4;
      if (tMove > 0 && tMove < 1) {
        ctx.beginPath();
        ctx.moveTo(broker.x, broker.y);
        ctx.quadraticCurveTo(arcX, arcY, hx, hy);
        ctx.strokeStyle = seq.rgba + "0.45)";
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      var shRad = l < 1.38 ? lerp(6, 12.5, clamp((l - 1.25) / 0.13, 0, 1)) : 12.5;
      if (l < 2.02) {
        drawHexShield(ctx, hx, hy, shRad, em * Math.PI * 0.33, seq.glow, seq.rgba + "0.22)", 1.7);
      }

      if (l >= 1.94) {
        var lkU = clamp((l - 1.94) / 0.36, 0, 1);
        drawHexShield(
          ctx,
          posisi.x,
          posisi.y,
          (posisi.r || 11) + 8 + lkU * 3.5,
          lkU * 0.28,
          seq.glow,
          seq.rgba + (0.14 * (1 - lkU * 0.4)).toFixed(2) + ")",
          1.7
        );
        drawPill(
          ctx,
          clamp(posisi.x, 76, w - 76),
          clamp(posisi.y - (posisi.r || 11) - 22, 62, h - 62),
          "🛡️ SL/TP LOCKED",
          {
            align: "center", h: 18, padX: 7, font: "700 8.5px " + FONT_MONO,
            dot: seq.glow, bg: "rgba(5,12,10,0.94)", border: seq.col, color: "#E6FFF6"
          }
        );
      }
      ctx.restore();
    }
  }

  function setPreviewMode(m, fromBus) {
    S.previewMode = m || "live";
    if (S.modeBar) {
      Array.prototype.forEach.call(S.modeBar.querySelectorAll(".a3d-mode"), function (b) {
        var on = b.getAttribute("data-m") === S.previewMode;
        b.classList.toggle("on", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
    }
    S.fxSparks = [];
    if (S.previewMode === "eksekusi") {
      var lead = S.previewCoin || (S.state.liveDecision && S.state.liveDecision.sym) || "ETH";
      var ldir = (S.state.liveDecision && S.state.liveDecision.dir) || "short";
      S.lastExecPreviewT = S.t;
      triggerExecSequence(lead, ldir);
    } else {
      S.execSeq = null;
      S.pendingExec = null;
    }
    if (!fromBus && window.QKUK_BOT_BUS && window.QKUK_BOT_BUS.mode !== S.previewMode) {
      window.QKUK_BOT_BUS.setMode(S.previewMode, "agent3d");
    }
    refreshFooter();
    if (S.paused) renderFrame(0.016);
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     DOM & CONTROLS (NO FULLSCREEN BUTTON)
     ═══════════════════════════════════════════════════════════════════════════ */
  function setView(v) {
    if (v === "neural") v = "solar";
    if (v !== "solar" && v !== "debat" && v !== "shield") v = "solar";
    S.view = v;
    if (S.host) {
      Array.prototype.forEach.call(S.host.querySelectorAll(".a3d-tab"), function (b) {
        var on = b.getAttribute("data-v") === v;
        b.className = "a3d-tab" + (on ? " on" : "");
        b.setAttribute("aria-selected", on ? "true" : "false");
      });
    }
    if (S.modeBar) {
      S.modeBar.style.display = (v === "solar") ? "flex" : "none";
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
    S.badge = el("b", "a3d-badge pos", "LIVE · " + AGENTS.length + " PLANET");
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

    var bReset = el("button", "a3d-btn", "reset");
    bReset.type = "button";
    bReset.addEventListener("click", function () {
      S.selectedAgent = null;
      S.hoveredAgent = null;
      S.selectedShieldIdx = 0;
      S.previewCoin = null;
      setPreviewMode("live");
      refreshSubBar();
      refreshFooter();
      if (S.paused) renderFrame(0.016);
    });

    right.appendChild(bPause);
    right.appendChild(bReset);
    head.appendChild(right);
    host.appendChild(head);

    /* 30 Nov — Decision Stage Animation Bar (Live + Interactive Stage Previews) */
    var modeBar = el("div", "a3d-modes");
    modeBar.appendChild(el("span", "a3d-modes-lbl", "Tahap Agent:"));
    DECISION_MODES.forEach(function (dm) {
      var on = S.previewMode === dm.id;
      var mb = el("button", "a3d-mode " + dm.cls + (on ? " on" : ""), dm.lbl);
      mb.type = "button";
      mb.setAttribute("data-m", dm.id);
      mb.setAttribute("aria-pressed", on ? "true" : "false");
      mb.title = dm.hint;
      mb.addEventListener("click", function () { setPreviewMode(dm.id); });
      modeBar.appendChild(mb);
    });
    var modeTag = el("span", "a3d-mode-tag", "● LIVE");
    modeBar.appendChild(modeTag);
    modeBar.style.display = (S.view === "solar") ? "flex" : "none";
    host.appendChild(modeBar);
    S.modeBar = modeBar;
    S.modeTag = modeTag;

    var stage = el("div", "a3d-stage");
    stage.setAttribute("role", "img");
    stage.setAttribute("aria-label", "Visualisasi interaktif Tata Surya 14 Agent, Debat Banteng vs Beruang, dan Shield SL/TP");
    var canvas = el("canvas", "a3d-canvas");
    stage.appendChild(canvas);

    var hudTL = el("div", "a3d-hud tl", "TATA SURYA 14 · HOVER / KLIK PLANET AGENT");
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

    S.footer = el("div", "a3d-foot", "Memuat telemetri 14 planet agent harness…");
    host.appendChild(S.footer);

    bindPointer(stage);
  }

  function bindPointer(stage) {
    stage.addEventListener("pointermove", function (e) {
      var rect = stage.getBoundingClientRect();
      S.ptr.x = e.clientX - rect.left;
      S.ptr.y = e.clientY - rect.top;
      S.ptr.inside = true;
      if (S.view === "solar") {
        var hit = hitTestPlanet(S.ptr.x, S.ptr.y);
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
      if (S.view !== "solar") return;
      var rect = stage.getBoundingClientRect();
      var cxClick = e.clientX - rect.left;
      var cyClick = e.clientY - rect.top;
      /* Klik pill koin di dock bawah untuk memfokuskan animasi keputusan ke koin itu */
      for (var ci = 0; ci < (S.coinHitboxes || []).length; ci++) {
        var hb = S.coinHitboxes[ci];
        if (cxClick >= hb.x && cxClick <= hb.x + hb.w && cyClick >= hb.y && cyClick <= hb.y + hb.h) {
          S.previewCoin = (S.previewCoin === hb.sym) ? null : hb.sym;
          refreshFooter();
          if (S.paused) renderFrame(0.016);
          return;
        }
      }
      var hit = hitTestPlanet(cxClick, cyClick);
      S.selectedAgent = (S.selectedAgent === hit) ? null : hit;
      refreshSubBar();
      refreshFooter();
      if (S.paused) renderFrame(0.016);
    });
  }

  function hitTestPlanet(mx, my) {
    var best = null, bestD = 30;
    for (var i = 0; i < AGENTS.length; i++) {
      var id = AGENTS[i].id;
      var pt = S.nodeCoords[id];
      if (!pt) continue;
      var dx = mx - pt.x, dy = my - pt.y;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d < Math.max(22, (pt.r || 10) + 12) && d < bestD) {
        bestD = d;
        best = id;
      }
    }
    return best;
  }

  function refreshSubBar() {
    if (!S.subBar) return;
    S.subBar.innerHTML = "";
    var st = S.state;

    if (S.view === "solar") {
      AGENTS.forEach(function (ag) {
        var s = st.agentStatus[ag.id] || "idle";
        var sel = S.selectedAgent === ag.id;
        var b = el("button", "a3d-chip " + statusCss(s) + (sel ? " sel" : ""), ag.nama);
        b.type = "button";
        b.title = "Orbit #" + (ag.orbit + 1) + " · " + ag.nama + " — " + (st.agentDetail[ag.id] || ag.peran);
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
      S.badge.textContent = st.mode.toUpperCase() + " · " + activeN + "/" + AGENTS.length + " AKTIF";
      S.badge.className = "a3d-badge " + (st.mode === "live" ? "pos" : "warn");
    }
    if (S.hudBR) {
      var eqS = "EQ $" + st.equity.toFixed(2);
      var domS = st.dompetUsdt != null ? " · DOMPET $" + st.dompetUsdt.toFixed(2) : "";
      var xS = st.notionalUsd > 0 ? " · NOTIONAL $" + st.notionalUsd.toFixed(0) + " (" + st.efektifX.toFixed(1) + "×)" : "";
      S.hudBR.textContent = eqS + domS + xS + " · " + st.regimeLabel + " " + Math.round(st.regimeSkor) + "/100";
    }

    if (S.view === "solar") {
      var dec = getEffectiveDecision();
      var nSyms = (dec.syms && dec.syms.length) ? dec.syms.length : 1;
      var symSummary = nSyms > 1 ? ("$" + dec.sym + " +" + (nSyms - 1) + " KOIN") : ("$" + dec.sym);
      var lblNow = phaseLabel(dec.phase, dec.workers);
      if (S.modeTag) {
        S.modeTag.textContent = lblNow + " · " + symSummary
          + (dec.dir ? (" " + dec.dir.toUpperCase()) : "")
          + (dec.live ? "" : " (DEMO ANIMASI)");
        S.modeTag.style.color = phaseColor(dec.phase);
      }
      if (S.hudTL) {
        S.hudTL.textContent = "TATA SURYA " + AGENTS.length + " · KLIK PLANET / KOIN";
      }
      var focusId = S.hoveredAgent || S.selectedAgent;
      if (focusId) {
        var found = AGENTS.filter(function (a) { return a.id === focusId; })[0];
        if (found) {
          var roleNow = planetRoleFor(found.id, dec, st.agentStatus[found.id] || "idle");
          var roleTxt = roleNow === "scan" ? "MEMINDAI" : roleNow === "exec" ? "EKSEKUSI" : roleNow === "exec_ok" ? "SETUJU"
            : roleNow === "veto" ? "VETO / TOLAK" : roleNow === "queue" ? "ANTRE 15M" : roleNow === "guard" ? "KAWAL POSISI"
            : roleNow === "standby" ? "STANDBY" : "SIAGA";
          S.footer.textContent = "[ORBIT #" + (found.orbit + 1) + " · " + found.nama + " · " + roleTxt + "] "
            + (st.agentDetail[found.id] || found.peran)
            + " · peran: " + found.peran
            + (S.selectedAgent === focusId ? " · (terkunci — klik lagi untuk lepas)" : "");
          return;
        }
      }
      S.footer.textContent = "[" + lblNow + " · " + symSummary + "] "
        + (dec.reason || st.focusNote || ("Tata Surya " + AGENTS.length + " planet agent aktif (" + st.mode.toUpperCase() + ")"));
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
     VIEW 1: TATA SURYA 14 AGENT (Complex Deep-Space Orrery & Live Telemetry)
     ═══════════════════════════════════════════════════════════════════════════ */
  function drawCosmicBackdrop(ctx, w, h, t, regimeSkor) {
    /* Deep space obsidian-emerald radial base */
    var bg = ctx.createRadialGradient(w * 0.5, h * 0.48, 18, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
    bg.addColorStop(0, "rgba(18,36,29,0.52)");
    bg.addColorStop(0.45, "rgba(7,15,13,0.92)");
    bg.addColorStop(1, "#030706");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    /* Layered galactic nebula clouds (cohesive QKUK emerald, deep teal & warm solar dust) */
    var neb1 = ctx.createRadialGradient(w * 0.22, h * 0.28, 10, w * 0.22, h * 0.28, w * 0.36);
    neb1.addColorStop(0, "rgba(45,212,167,0.08)");
    neb1.addColorStop(0.55, "rgba(16,66,56,0.045)");
    neb1.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = neb1;
    ctx.fillRect(0, 0, w, h);

    var neb2 = ctx.createRadialGradient(w * 0.80, h * 0.68, 10, w * 0.80, h * 0.68, w * 0.38);
    neb2.addColorStop(0, regimeSkor < 42 ? "rgba(232,135,124,0.085)" : "rgba(245,196,92,0.075)");
    neb2.addColorStop(0.6, "rgba(44,32,20,0.035)");
    neb2.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = neb2;
    ctx.fillRect(0, 0, w, h);

    /* Subtle diagonal Milky Way stardust band */
    ctx.save();
    ctx.translate(w * 0.5, h * 0.48);
    ctx.rotate(-0.34);
    var mw = ctx.createLinearGradient(0, -h * 0.24, 0, h * 0.24);
    mw.addColorStop(0, "rgba(110,231,183,0)");
    mw.addColorStop(0.5, "rgba(110,231,183,0.032)");
    mw.addColorStop(1, "rgba(110,231,183,0)");
    ctx.fillStyle = mw;
    ctx.fillRect(-w * 0.8, -h * 0.24, w * 1.6, h * 0.48);
    ctx.restore();

    /* 150 twinkling stars + 4-point diffraction flares on hero stars */
    for (var i = 0; i < S.stars.length; i++) {
      var st = S.stars[i];
      var sx = st.x * w;
      var sy = st.y * h;
      var tw = 0.55 + 0.45 * Math.sin(t * st.spd + st.ph);
      var al = st.a * tw;
      ctx.globalAlpha = al;
      ctx.fillStyle = st.col;
      ctx.beginPath();
      ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
      ctx.fill();
      if (st.hero) {
        var fl = st.r * (3.2 + tw * 2.0);
        ctx.strokeStyle = st.col;
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(sx - fl, sy); ctx.lineTo(sx + fl, sy);
        ctx.moveTo(sx, sy - fl); ctx.lineTo(sx, sy + fl);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    /* Periodic diagonal shooting stars / meteors */
    for (var m = 0; m < S.meteors.length; m++) {
      var mt = S.meteors[m];
      var cyc = (t + mt.t0) % mt.period;
      if (cyc < 1.15) {
        var mp = cyc / 1.15;
        var mx = (mt.sx + mt.dx * mp) * w;
        var my = (mt.sy + mt.dy * mp) * h;
        var tx = (mt.sx + mt.dx * Math.max(0, mp - 0.24)) * w;
        var ty = (mt.sy + mt.dy * Math.max(0, mp - 0.24)) * h;
        var mAl = Math.sin(mp * Math.PI) * 0.85;
        var mg = ctx.createLinearGradient(tx, ty, mx, my);
        mg.addColorStop(0, "rgba(110,231,183,0)");
        mg.addColorStop(0.7, "rgba(167,243,208," + (mAl * 0.55).toFixed(2) + ")");
        mg.addColorStop(1, "rgba(255,255,255," + mAl.toFixed(2) + ")");
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(mx, my);
        ctx.strokeStyle = mg;
        ctx.lineWidth = 1.6;
        ctx.lineCap = "round";
        ctx.stroke();
      }
    }

    /* Corner astronomical framing ticks */
    var pad = 12, bl = 13;
    ctx.strokeStyle = "rgba(110,231,183,0.20)";
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(pad, pad + bl); ctx.lineTo(pad, pad); ctx.lineTo(pad + bl, pad);
    ctx.moveTo(w - pad - bl, pad); ctx.lineTo(w - pad, pad); ctx.lineTo(w - pad, pad + bl);
    ctx.moveTo(pad, h - pad - bl); ctx.lineTo(pad, h - pad); ctx.lineTo(pad + bl, h - pad);
    ctx.moveTo(w - pad - bl, h - pad); ctx.lineTo(w - pad, h - pad); ctx.lineTo(w - pad, h - pad - bl);
    ctx.stroke();
  }

  function orbitPoint(cx, cy, rx, ry, ang, tilt) {
    var ex = Math.cos(ang) * rx;
    var ey = Math.sin(ang) * ry;
    var ct = Math.cos(tilt), st = Math.sin(tilt);
    return {
      x: cx + ex * ct - ey * st,
      y: cy + ex * st + ey * ct,
      z: Math.sin(ang) /* -1 = far behind Sun, +1 = closest in front of Sun */
    };
  }

  function drawHexShield(ctx, x, y, r, rot, col, fillCol, lw) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    for (var s = 0; s < 6; s++) {
      var a = (s * Math.PI) / 3;
      var vx = Math.cos(a) * r;
      var vy = Math.sin(a) * r;
      if (s === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    if (fillCol) {
      ctx.fillStyle = fillCol;
      ctx.fill();
    }
    ctx.strokeStyle = col;
    ctx.lineWidth = lw || 1.6;
    ctx.stroke();
    /* Bright glowing hexagonal corner nodes */
    ctx.fillStyle = col;
    for (var k = 0; k < 6; k++) {
      var ka = (k * Math.PI) / 3;
      ctx.beginPath();
      ctx.arc(Math.cos(ka) * r, Math.sin(ka) * r, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSun(ctx, cx, cy, sunR, t, st, dec, maxRx, maxRy, sweepAng) {
    var ph = (dec && dec.phase) || "siaga";
    var isOff = st.regimeSkor < 42;
    var isOn = st.regimeSkor >= 60;
    var cHot = "#FFF9E6";
    var cMid = ph === "burst" ? "#FDE68A"
      : ph === "eksekusi" ? "#6EE7B7"
      : ph === "tolak" ? "#F59C8F"
      : ph === "analisa" ? "#67E8F9"
      : ph === "antre" ? "#F5C45C"
      : (isOn ? "#6EE7B7" : (isOff ? "#F5A06C" : "#F5C45C"));
    var cRim = ph === "burst" ? "#2DD4A7"
      : ph === "eksekusi" ? "#2DD4A7"
      : ph === "tolak" ? "#E86D5F"
      : ph === "analisa" ? "#22D3EE"
      : ph === "antre" ? "#D99B2B"
      : (isOn ? "#2DD4A7" : (isOff ? "#E86D5F" : "#D98A2B"));

    /* ANALISA (1×/5×) & BURST (8×): Multi-beam rotating radar sweep across 7 inner analyst orbits */
    if ((ph === "analisa" || ph === "burst") && maxRx && maxRy) {
      var nSymsS = (dec && dec.syms) ? dec.syms.length : 1;
      var nBeams = ph === "burst" ? 3 : (nSymsS >= 3 ? 2 : 1);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, maxRy / Math.max(1, maxRx));
      var radR = maxRx * (ph === "burst" ? 0.65 : 0.585);
      var coneW = ph === "burst" ? 0.52 : (nBeams > 1 ? 0.55 : 0.72);
      var steps = 9;
      for (var bm = 0; bm < nBeams; bm++) {
        var bAng = sweepAng + (bm * Math.PI * 2) / nBeams;
        for (var cs = 0; cs < steps; cs++) {
          var f0 = cs / steps;
          var f1 = (cs + 1) / steps;
          var aStart = bAng - coneW * (1 - f0);
          var aEnd = bAng - coneW * (1 - f1);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, radR, aStart, aEnd);
          ctx.closePath();
          ctx.fillStyle = ph === "burst"
            ? "rgba(253,230,138," + (f1 * 0.11).toFixed(3) + ")"
            : "rgba(103,232,249," + (f1 * 0.10).toFixed(3) + ")";
          ctx.fill();
        }
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(bAng) * radR, Math.sin(bAng) * radR);
        ctx.strokeStyle = ph === "burst" ? "rgba(110,231,183,0.72)" : "rgba(103,232,249,0.62)";
        ctx.lineWidth = ph === "burst" ? 1.8 : 1.5;
        ctx.stroke();
      }
      ctx.restore();
    }

    /* Phase-reactive expanding solar wind / supernova / warning shockwaves */
    var swCount = (ph === "eksekusi" || ph === "burst") ? 3 : 2;
    var swSpeed = (ph === "eksekusi" || ph === "burst") ? 0.58 : (ph === "analisa" ? 0.36 : 0.24);
    for (var sw = 0; sw < swCount; sw++) {
      var sp = (t * swSpeed + sw / swCount) % 1;
      var swMul = (ph === "eksekusi" || ph === "burst") ? 5.8 : 4.4;
      ctx.beginPath();
      ctx.ellipse(cx, cy, sunR * (1.2 + sp * swMul), sunR * (1.2 + sp * swMul) * 0.44, 0, 0, Math.PI * 2);
      ctx.strokeStyle = phaseRgba(ph, ((1 - sp) * ((ph === "eksekusi" || ph === "burst") ? 0.34 : 0.19)).toFixed(3));
      ctx.lineWidth = (ph === "eksekusi" || ph === "burst") ? 1.8 : 1.2;
      ctx.stroke();
    }

    /* Multi-layer volumetric solar corona */
    var corMul = ph === "eksekusi" ? 3.6 : 3.1;
    var cor = ctx.createRadialGradient(cx, cy, sunR * 0.5, cx, cy, sunR * corMul);
    cor.addColorStop(0, phaseRgba(ph, ph === "eksekusi" ? 0.52 : 0.42));
    cor.addColorStop(0.38, phaseRgba(ph, 0.16));
    cor.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = cor;
    ctx.beginPath();
    ctx.arc(cx, cy, sunR * corMul, 0, Math.PI * 2);
    ctx.fill();

    /* 6 Animated arching magnetic solar flares / prominences */
    ctx.save();
    ctx.translate(cx, cy);
    for (var f = 0; f < 6; f++) {
      var fa = f * (Math.PI / 3) + t * ((ph === "eksekusi" ? 0.36 : 0.18) + (f % 2) * 0.08);
      var fH = sunR * ((ph === "eksekusi" ? 0.38 : 0.28) + 0.18 * Math.sin(t * 2.1 + f * 1.7));
      var a1 = fa - 0.22, a2 = fa + 0.22;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a1) * sunR * 0.94, Math.sin(a1) * sunR * 0.94);
      ctx.quadraticCurveTo(
        Math.cos(fa) * (sunR + fH), Math.sin(fa) * (sunR + fH),
        Math.cos(a2) * sunR * 0.94, Math.sin(a2) * sunR * 0.94
      );
      ctx.strokeStyle = cMid;
      ctx.globalAlpha = 0.42 + 0.25 * Math.sin(t * 2.6 + f);
      ctx.lineWidth = ph === "eksekusi" ? 2.0 : 1.6;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    /* Precision rotating astrolabe collar outside corona */
    ctx.save();
    ctx.rotate(t * (ph === "analisa" ? 0.65 : 0.28));
    ctx.beginPath();
    ctx.arc(0, 0, sunR + 10, 0, Math.PI * 2);
    ctx.strokeStyle = phaseRgba(ph, 0.42);
    ctx.lineWidth = 1.1;
    ctx.setLineDash(ph === "tolak" ? [2, 4] : [4, 6]);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.rotate(-t * (ph === "eksekusi" ? 0.85 : 0.42));
    ctx.strokeStyle = cRim;
    ctx.lineWidth = 1.9;
    for (var s = 0; s < 3; s++) {
      var sa = s * (Math.PI * 2 / 3);
      ctx.beginPath();
      ctx.arc(0, 0, sunR + 5, sa, sa + 1.15);
      ctx.stroke();
    }
    ctx.restore();

    /* Main incandescent photosphere globe */
    var sg = ctx.createRadialGradient(-sunR * 0.2, -sunR * 0.2, sunR * 0.1, 0, 0, sunR);
    sg.addColorStop(0, cHot);
    sg.addColorStop(0.42, cMid);
    sg.addColorStop(0.84, cRim);
    sg.addColorStop(1, "rgba(30,18,10,0.92)");
    ctx.beginPath();
    ctx.arc(0, 0, sunR, 0, Math.PI * 2);
    ctx.fillStyle = sg;
    ctx.fill();

    /* Swirling internal plasma convection filaments */
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, sunR - 1, 0, Math.PI * 2);
    ctx.clip();
    ctx.rotate(t * (ph === "eksekusi" ? 0.68 : 0.32));
    ctx.strokeStyle = "rgba(255,250,230,0.34)";
    ctx.lineWidth = 1.4;
    for (var p = 0; p < 4; p++) {
      ctx.beginPath();
      ctx.arc(Math.cos(p * 1.6) * sunR * 0.35, Math.sin(p * 1.6) * sunR * 0.35, sunR * 0.42, p, p + 1.8);
      ctx.stroke();
    }
    ctx.restore();

    /* Crisp dark center HUD core lens inside Sun for legibility of Regime Score + Active Coin */
    ctx.beginPath();
    ctx.arc(0, 0, sunR * 0.68, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(7,12,10,0.86)";
    ctx.fill();
    ctx.strokeStyle = cMid;
    ctx.lineWidth = 1.15;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "700 " + Math.round(sunR * 0.46) + "px " + FONT_MONO;
    ctx.fillStyle = cHot;
    ctx.fillText(String(Math.round(st.regimeSkor)), 0, -2.5);
    ctx.font = "700 7.5px " + FONT_MONO;
    ctx.fillStyle = cMid;
    var nSwarmSun = (dec && dec.syms) ? dec.syms.length : 1;
    var sub = ph === "burst" ? ((dec.workers || 8) + "× BURST")
      : (nSwarmSun > 1 && ph === "analisa") ? ((dec.workers || nSwarmSun) + "× SCAN")
      : (dec && dec.sym) ? ("$" + dec.sym.slice(0, 6)) : st.regimeLabel.slice(0, 8);
    ctx.fillText(sub, 0, sunR * 0.34);

    ctx.restore();
  }

  function drawPlanetaryRingArc(ctx, x, y, r, kind, frontHalf, col) {
    ctx.save();
    ctx.translate(x, y);
    var rot = kind === "vertical" ? 1.24 : -0.34;
    ctx.rotate(rot);
    var startA = frontHalf ? 0 : Math.PI;
    var endA = frontHalf ? Math.PI : Math.PI * 2;

    if (kind === "saturn") {
      /* 3 multi-band concentric Cassini-style rings */
      var bands = [
        [r * 2.25, r * 0.68, "rgba(231,211,159,0.58)", 2.6],
        [r * 1.85, r * 0.56, "rgba(110,231,183,0.42)", 1.9],
        [r * 1.48, r * 0.44, "rgba(216,200,154,0.34)", 1.3]
      ];
      for (var b = 0; b < bands.length; b++) {
        ctx.beginPath();
        ctx.ellipse(0, 0, bands[b][0], bands[b][1], 0, startA, endA);
        ctx.strokeStyle = bands[b][2];
        ctx.lineWidth = bands[b][3];
        ctx.stroke();
      }
    } else if (kind === "vertical") {
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.92, r * 0.56, 0, startA, endA);
      ctx.strokeStyle = "rgba(124,232,220,0.52)";
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.56, r * 0.44, 0, startA, endA);
      ctx.strokeStyle = "rgba(167,243,208,0.32)";
      ctx.lineWidth = 1.1;
      ctx.stroke();
    } else if (kind === "double") {
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 2.05, r * 0.62, 0, startA, endA);
      ctx.strokeStyle = "rgba(45,212,167,0.55)";
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.60, r * 0.48, 0, startA, endA);
      ctx.strokeStyle = "rgba(238,244,241,0.36)";
      ctx.lineWidth = 1.1;
      ctx.stroke();
    } else if (kind === "halo" || kind === "thin") {
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.75, r * 0.50, 0, startA, endA);
      ctx.strokeStyle = col;
      ctx.globalAlpha = 0.48;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function drawComplexPlanet(ctx, item, cx, cy, t, spotlight, dec, sweepAng) {
    var ag = item.ag;
    var role = item.role || "idle";
    var jitterX = (role === "veto" && !S.paused && !REDUCED) ? Math.sin(t * 28 + ag.orbit * 1.7) * 1.15 : 0;
    var jitterY = (role === "veto" && !S.paused && !REDUCED) ? Math.cos(t * 24 + ag.orbit * 2.1) * 0.75 : 0;
    var x = item.x + jitterX, y = item.y + jitterY;
    var breathe = role === "exec" ? (1 + 0.09 * Math.sin(t * 6.5 + ag.orbit))
      : role === "scan" ? (1 + 0.045 * Math.sin(t * 4.2 + ag.orbit))
      : role === "queue" ? (1 + 0.05 * Math.sin(t * 2.2 + ag.orbit)) : 1.0;
    var r = item.r * breathe;

    var roleCol = role === "scan" ? C.cyan
      : (role === "exec" || role === "exec_ok") ? C.up
      : role === "veto" ? C.red
      : role === "queue" ? C.amber
      : (role === "guard" || role === "guard_sub") ? C.mint
      : role === "standby" ? C.idle
      : statusColor(item.st);
    var stCol = role !== "idle" && role !== "ok" ? roleCol : statusColor(item.st);
    var isSpot = spotlight === ag.id;
    var dimmed = (spotlight && !isSpot) || (role === "standby" && !isSpot);
    var depthAlpha = dimmed ? (role === "standby" ? 0.46 : 0.30) : lerp(0.78, 1.0, (item.z + 1) * 0.5);

    /* Radar sweep ping intensity when Sun radar cone crosses an analyzing planet */
    var scanPing = 0;
    if (role === "scan" && sweepAng != null) {
      var pAng = Math.atan2((y - cy) / 0.46, x - cx);
      var dA = Math.abs(Math.atan2(Math.sin(sweepAng - pAng), Math.cos(sweepAng - pAng)));
      if (dA < 0.45) scanPing = 1 - dA / 0.45;
    }

    ctx.save();
    ctx.globalAlpha = depthAlpha;

    /* 0. Role-specific background aura behind planet */
    if (role === "exec") {
      for (var ew = 0; ew < 2; ew++) {
        var ep = (t * 0.95 + ew * 0.5 + ag.orbit * 0.13) % 1;
        ctx.beginPath();
        ctx.arc(x, y, r + 3 + ep * 26, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(45,212,167," + ((1 - ep) * 0.68).toFixed(3) + ")";
        ctx.lineWidth = 2.0 * (1 - ep * 0.5);
        ctx.stroke();
      }
    } else if (role === "queue") {
      /* 3 breathing golden Fib 0 / 0.5 / 1 gravity rings */
      for (var qr = 0; qr < 3; qr++) {
        var qPulse = 0.5 + 0.5 * Math.sin(t * 2.4 - qr * 0.85);
        ctx.beginPath();
        ctx.ellipse(x, y, r * (1.85 + qr * 0.62), r * (1.85 + qr * 0.62) * 0.52, -0.18, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(245,196,92," + (0.16 + qPulse * 0.34).toFixed(3) + ")";
        ctx.lineWidth = qr === 1 ? 1.5 : 1.0;
        if (qr === 1) ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    } else if (role === "scan" && scanPing > 0.05) {
      ctx.beginPath();
      ctx.arc(x, y, r + 5 + (1 - scanPing) * 14, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(103,232,249," + (scanPing * 0.82).toFixed(3) + ")";
      ctx.lineWidth = 2.0;
      ctx.stroke();
    }

    /* 1. Back half of planetary rings (drawn BEHIND planet sphere) */
    if (ag.ring) {
      drawPlanetaryRingArc(ctx, x, y, r, ag.ring, false, stCol);
    }

    /* 2. Back moons (moons currently orbiting behind planet) */
    var moonList = [];
    for (var m = 0; m < ag.moons; m++) {
      var mAng = t * (1.55 + m * 0.72) * (ag.kind === "neptune" ? -1 : 1) + m * 2.1 + ag.orbit;
      var mRx = r * (1.65 + m * 0.55);
      var mRy = mRx * 0.46;
      var mx = x + Math.cos(mAng) * mRx;
      var my = y + Math.sin(mAng) * mRy;
      moonList.push({ x: mx, y: my, z: Math.sin(mAng), r: m === 0 ? 2.1 : 1.6, m: m });
    }
    for (var mb = 0; mb < moonList.length; mb++) {
      if (moonList[mb].z < 0) {
        ctx.beginPath();
        ctx.arc(moonList[mb].x, moonList[mb].y, moonList[mb].r, 0, Math.PI * 2);
        ctx.fillStyle = "#B8D0C6";
        ctx.fill();
      }
    }

    /* 3. Atmospheric Fresnel glow halo in live status color */
    var haloR = r * (isSpot ? 2.45 : 1.75);
    var hg = ctx.createRadialGradient(x, y, r * 0.65, x, y, haloR);
    hg.addColorStop(0, statusRgba(item.st, isSpot ? 0.48 : 0.28));
    hg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(x, y, haloR, 0, Math.PI * 2);
    ctx.fill();

    /* 4. Sun-directional lit planet sphere */
    var angToSun = Math.atan2(cy - y, cx - x);
    var lx = x + Math.cos(angToSun) * r * 0.36;
    var ly = y + Math.sin(angToSun) * r * 0.36;
    var pg = ctx.createRadialGradient(lx, ly, r * 0.12, x, y, r * 1.15);
    pg.addColorStop(0, "#FFFFFF");
    pg.addColorStop(0.24, ag.colA);
    pg.addColorStop(0.76, ag.colB);
    pg.addColorStop(1, "#040807");

    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = pg;
    ctx.fill();

    /* 5. Clipped planetary surface textures (bands, storm eye, continents, craters, fissures) */
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.clip();

    if (ag.kind === "jupiter" || ag.kind === "saturn" || ag.kind === "venus" || ag.kind === "neptune") {
      /* Atmospheric cloud bands + scrolling storm vortex */
      var nBands = ag.kind === "jupiter" ? 5 : 3;
      for (var b = 0; b < nBands; b++) {
        var by = y - r * 0.68 + (b / Math.max(1, nBands - 1)) * r * 1.36;
        ctx.beginPath();
        ctx.ellipse(x + Math.sin(t * 0.7 + b) * 2, by, r * 1.1, r * 0.16, 0, 0, Math.PI * 2);
        ctx.fillStyle = b % 2 === 0 ? "rgba(255,255,255,0.16)" : "rgba(4,12,9,0.22)";
        ctx.fill();
      }
      if (ag.kind === "jupiter") {
        /* Great swirling storm eye */
        var eyeX = x + Math.sin(t * 0.65) * r * 0.42;
        ctx.beginPath();
        ctx.ellipse(eyeX, y + r * 0.22, r * 0.28, r * 0.17, 0.15, 0, Math.PI * 2);
        ctx.fillStyle = C.amber;
        ctx.fill();
      }
    } else if (ag.kind === "terra") {
      /* Glowing emerald continent arcs */
      ctx.fillStyle = "rgba(167,243,208,0.34)";
      var rotX = ((t * 4) % (r * 2)) - r;
      ctx.beginPath();
      ctx.ellipse(x + rotX * 0.5, y - r * 0.18, r * 0.46, r * 0.26, 0.4, 0, Math.PI * 2);
      ctx.ellipse(x - rotX * 0.4, y + r * 0.30, r * 0.38, r * 0.20, -0.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (ag.kind === "mars") {
      /* Polar ice cap */
      ctx.beginPath();
      ctx.ellipse(x, y - r * 0.82, r * 0.48, r * 0.22, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(238,244,241,0.55)";
      ctx.fill();
    } else if (ag.kind === "volcanic") {
      /* Glowing magma fissures */
      ctx.strokeStyle = "rgba(245,196,92,0.55)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x - r * 0.6, y - r * 0.2);
      ctx.lineTo(x, y + r * 0.1);
      ctx.lineTo(x + r * 0.55, y - r * 0.35);
      ctx.stroke();
    } else if (ag.kind === "station" || ag.kind === "gold") {
      /* Equatorial telemetry meridian band */
      ctx.strokeStyle = "rgba(255,255,255,0.40)";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(x, y, r * 0.95, r * 0.30, 0.2, 0, Math.PI * 2);
      ctx.stroke();
    }

    /* Night-side crescent shadow opposite the Sun */
    var sxOff = x - Math.cos(angToSun) * r * 0.55;
    var syOff = y - Math.sin(angToSun) * r * 0.55;
    var shGrad = ctx.createRadialGradient(lx, ly, r * 0.45, sxOff, syOff, r * 1.15);
    shGrad.addColorStop(0, "rgba(0,0,0,0)");
    shGrad.addColorStop(0.68, "rgba(2,6,5,0.36)");
    shGrad.addColorStop(1, "rgba(2,5,4,0.78)");
    ctx.fillStyle = shGrad;
    ctx.fillRect(x - r - 1, y - r - 1, r * 2 + 2, r * 2 + 2);
    ctx.restore();

    /* Crisp atmospheric status rim */
    ctx.beginPath();
    ctx.arc(x, y, r + 0.5, 0, Math.PI * 2);
    ctx.strokeStyle = isSpot ? "#FFFFFF" : statusRgba(item.st, 0.65);
    ctx.lineWidth = isSpot ? 1.8 : 1.05;
    ctx.stroke();

    /* 6. Front half of planetary rings (drawn IN FRONT of planet sphere!) */
    if (ag.ring) {
      drawPlanetaryRingArc(ctx, x, y, r, ag.ring, true, stCol);
    }

    /* 7. Front moons (orbiting in front of planet) */
    for (var mf = 0; mf < moonList.length; mf++) {
      if (moonList[mf].z >= 0) {
        var mn = moonList[mf];
        ctx.beginPath();
        ctx.arc(mn.x, mn.y, mn.r + 1.6, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(110,231,183,0.22)";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(mn.x, mn.y, mn.r, 0, Math.PI * 2);
        ctx.fillStyle = "#EEF4F1";
        ctx.fill();
      }
    }

    /* 8. Role-specific kinetic foreground overlays (Hex Shield / Scanner Reticle / Guard Arcs / Exec Flare) */
    if (role === "veto") {
      var hPulse = 0.72 + 0.28 * Math.sin(t * 7.5 + ag.orbit);
      drawHexShield(ctx, x, y, r + 9.5, t * 0.65 + ag.orbit, "rgba(240,125,114," + hPulse.toFixed(2) + ")", "rgba(240,125,114,0.14)", 1.7);
      drawHexShield(ctx, x, y, r + 14.5, -t * 0.45, "rgba(240,125,114," + (hPulse * 0.42).toFixed(2) + ")", null, 0.9);
    } else if (role === "scan") {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * 1.9 + ag.orbit);
      var sr = r + 7.5;
      ctx.strokeStyle = scanPing > 0.2 ? "#FFFFFF" : "rgba(103,232,249,0.78)";
      ctx.lineWidth = scanPing > 0.2 ? 1.8 : 1.25;
      for (var sq = 0; sq < 3; sq++) {
        var sqa = sq * ((Math.PI * 2) / 3);
        ctx.beginPath();
        ctx.arc(0, 0, sr, sqa, sqa + 0.78);
        ctx.stroke();
      }
      ctx.rotate(-t * 3.1);
      ctx.strokeStyle = "rgba(110,231,183,0.45)";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(0, 0, sr + 4, 0, Math.PI * 0.55);
      ctx.arc(0, 0, sr + 4, Math.PI, Math.PI * 1.55);
      ctx.stroke();
      ctx.restore();
    } else if (role === "exec" || role === "exec_ok") {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * 2.4);
      var er = r + (role === "exec" ? 9.5 : 6.5);
      ctx.strokeStyle = role === "exec" ? "#A7F3D0" : "rgba(45,212,167,0.75)";
      ctx.lineWidth = role === "exec" ? 1.9 : 1.2;
      for (var eq = 0; eq < 4; eq++) {
        var eqa = eq * Math.PI * 0.5;
        ctx.beginPath();
        ctx.arc(0, 0, er, eqa - 0.36, eqa + 0.36);
        ctx.stroke();
      }
      ctx.restore();
    } else if (role === "guard" || role === "guard_sub") {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * 0.9 + ag.orbit);
      var gr = r + (role === "guard" ? 9 : 6.5);
      ctx.strokeStyle = role === "guard" ? "rgba(110,231,183,0.88)" : "rgba(216,200,154,0.65)";
      ctx.lineWidth = role === "guard" ? 2.1 : 1.3;
      ctx.beginPath();
      ctx.arc(0, 0, gr, -0.95, 0.95);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, gr, Math.PI - 0.95, Math.PI + 0.95);
      ctx.stroke();
      ctx.restore();
    } else if (role === "standby") {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, r + 6.5, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(156,176,166,0.38)";
      ctx.lineWidth = 1.0;
      ctx.setLineDash([3, 4]);
      ctx.stroke();
      ctx.restore();
    }

    /* Animated orbital targeting reticle when hovered or selected */
    if (isSpot) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * 1.4);
      var tr = r + 13;
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 1.5;
      for (var q = 0; q < 4; q++) {
        var qa = q * Math.PI * 0.5;
        ctx.beginPath();
        ctx.arc(0, 0, tr, qa - 0.32, qa + 0.32);
        ctx.stroke();
      }
      ctx.restore();
    }

    /* 9. Crisp compact planet label tag right beneath planet + micro decision glyph */
    var glyph = role === "scan" ? "◎"
      : role === "exec" ? "⚡"
      : role === "exec_ok" ? "✓"
      : role === "veto" ? "✕"
      : role === "queue" ? "◷"
      : (role === "guard" || role === "guard_sub") ? "◈" : "";
    var dispTxt = glyph ? (ag.nama + " " + glyph) : ag.nama;
    var lblY = y + r + (ag.ring === "vertical" ? 18 : 14);
    ctx.font = (isSpot || role === "exec" || role === "veto" ? "700 " : "600 ") + "9px " + FONT_MONO;
    var tw = ctx.measureText(dispTxt).width;
    var pw = tw + 14;
    rrect(ctx, x - pw * 0.5, lblY - 7.5, pw, 15, 7.5);
    ctx.fillStyle = isSpot ? "rgba(14,42,32,0.96)"
      : role === "veto" ? "rgba(44,14,14,0.92)"
      : role === "exec" ? "rgba(10,38,28,0.94)"
      : "rgba(5,10,8,0.84)";
    ctx.fill();
    ctx.strokeStyle = isSpot ? "#FFFFFF"
      : (role !== "idle" && role !== "ok" ? stCol : statusRgba(item.st, 0.36));
    ctx.lineWidth = isSpot || role === "exec" || role === "veto" ? 1.25 : 0.8;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x - pw * 0.5 + 6, lblY, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = stCol;
    ctx.fill();

    ctx.fillStyle = isSpot ? "#FFFFFF" : (role === "veto" ? "#FFD6D2" : (role === "exec" ? "#D1FAE5" : C.fg));
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(dispTxt, x - pw * 0.5 + 11, lblY + 0.4);

    ctx.restore();
  }

  function drawHalleyComet(ctx, cx, cy, maxRx, maxRy, t) {
    /* Long-period sweeping comet with dual tail pointing radially AWAY from Sun */
    var cAng = t * 0.145 + 1.2;
    var cRx = maxRx * 1.07;
    var cRy = maxRy * 0.72;
    var px = cx + Math.cos(cAng) * cRx * Math.cos(-0.28) - Math.sin(cAng) * cRy * Math.sin(-0.28);
    var py = cy + Math.cos(cAng) * cRx * Math.sin(-0.28) + Math.sin(cAng) * cRy * Math.cos(-0.28);

    /* Away-from-Sun radial vector */
    var awayAng = Math.atan2(py - cy, px - cx);
    var tailLen = 58 + 20 * Math.sin(t * 2.2);

    /* Curved golden dust tail */
    var dx1 = px + Math.cos(awayAng + 0.22) * tailLen * 0.82;
    var dy1 = py + Math.sin(awayAng + 0.22) * tailLen * 0.82;
    var gDust = ctx.createLinearGradient(px, py, dx1, dy1);
    gDust.addColorStop(0, "rgba(245,196,92,0.48)");
    gDust.addColorStop(1, "rgba(245,196,92,0)");
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(dx1 + Math.cos(awayAng + 1.5) * 6, dy1 + Math.sin(awayAng + 1.5) * 6);
    ctx.lineTo(dx1 - Math.cos(awayAng + 1.5) * 6, dy1 - Math.sin(awayAng + 1.5) * 6);
    ctx.closePath();
    ctx.fillStyle = gDust;
    ctx.fill();

    /* Sharp straight glowing mint ion tail */
    var ix1 = px + Math.cos(awayAng) * tailLen * 1.15;
    var iy1 = py + Math.sin(awayAng) * tailLen * 1.15;
    var gIon = ctx.createLinearGradient(px, py, ix1, iy1);
    gIon.addColorStop(0, "rgba(167,243,208,0.85)");
    gIon.addColorStop(0.45, "rgba(110,231,183,0.32)");
    gIon.addColorStop(1, "rgba(110,231,183,0)");
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(ix1, iy1);
    ctx.strokeStyle = gIon;
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.stroke();

    /* Bright icy coma & nucleus */
    var cg = ctx.createRadialGradient(px, py, 0.5, px, py, 10);
    cg.addColorStop(0, "#FFFFFF");
    cg.addColorStop(0.35, "rgba(167,243,208,0.85)");
    cg.addColorStop(1, "rgba(110,231,183,0)");
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(px, py, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawWarpConduit(ctx, nA, nB, col, glowCol, t, speed, reverse) {
    if (!nA || !nB) return;
    var mx = (nA.x + nB.x) * 0.5;
    var my = (nA.y + nB.y) * 0.5 - 20;
    /* Outer plasma glow */
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(nA.x, nA.y);
    ctx.quadraticCurveTo(mx, my, nB.x, nB.y);
    ctx.strokeStyle = glowCol;
    ctx.lineWidth = 6.5;
    ctx.lineCap = "round";
    ctx.stroke();
    /* Crisp inner core conduit */
    ctx.beginPath();
    ctx.moveTo(nA.x, nA.y);
    ctx.quadraticCurveTo(mx, my, nB.x, nB.y);
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.0;
    ctx.stroke();
    /* High-velocity energy bolts racing along conduit */
    for (var k = 0; k < 3; k++) {
      var u = (t * (speed || 1.1) + k / 3) % 1;
      if (reverse) u = 1 - u;
      var iu = 1 - u;
      var bx = iu * iu * nA.x + 2 * iu * u * mx + u * u * nB.x;
      var by = iu * iu * nA.y + 2 * iu * u * my + u * u * nB.y;
      ctx.beginPath();
      ctx.arc(bx, by, 4.4, 0, Math.PI * 2);
      ctx.fillStyle = glowCol;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSwarmProbes(ctx, coords, cx, cy, maxRx, maxRy, w, h, t, dec) {
    /* 30 Nov — Visualisasi multi-koin SERENTAK (5× paralel / 8× Cluster Burst):
       menampilkan seluruh koin yang sedang dipindai/dieksekusi bersamaan sebagai
       formasi probe yang mengorbit sabuk asteroid + laser langsung ke ENTRY AI / BROKER */
    var syms = (dec && Array.isArray(dec.syms) && dec.syms.length > 1) ? dec.syms : null;
    if (!syms) return false;
    var ph = dec.phase;
    var trader = coords.trader || coords.sun;
    var broker = coords.broker || trader;
    var pd = coords.pd_zone;
    var isBurst = ph === "burst";
    var isExec = ph === "eksekusi";
    var maxShow = w < 580 ? 4 : (isBurst ? 8 : 5);
    var list = syms.slice(0, maxShow);
    var ringRx = maxRx * (isExec ? 0.84 : 0.618);
    var ringRy = maxRy * (isExec ? 0.84 : 0.618);
    var col = isBurst ? "#FDE68A" : (isExec ? C.up : C.cyan);
    var colRgba = isBurst ? "rgba(253,230,138," : (isExec ? "rgba(45,212,167," : "rgba(103,232,249,");

    /* Glowing synchronized formation ring connecting all simultaneous coins */
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, ringRx, ringRy, 0, 0, Math.PI * 2);
    ctx.strokeStyle = colRgba + (isBurst ? "0.42)" : "0.26)");
    ctx.lineWidth = isBurst ? 1.8 : 1.15;
    ctx.setLineDash(isBurst ? [6, 4] : [3, 5]);
    ctx.lineDashOffset = -t * (isBurst ? 34 : 22);
    ctx.stroke();
    ctx.restore();

    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      var baseAng = (i / list.length) * Math.PI * 2 + t * (isBurst ? 0.42 : (isExec ? 0.52 : 0.28));
      var px = clamp(cx + Math.cos(baseAng) * ringRx, 44, w - 44);
      var py = clamp(cy + Math.sin(baseAng) * ringRy, 56, h - 62);
      var isLead = s === dec.sym;
      var targetPt = isExec ? broker : trader;

      /* Live converging laser tether from each parallel coin -> ENTRY AI / BROKER */
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.quadraticCurveTo((px + targetPt.x) * 0.5, (py + targetPt.y) * 0.5 - 12, targetPt.x, targetPt.y);
      ctx.strokeStyle = colRgba + (isLead ? "0.62)" : (isBurst ? "0.38)" : "0.28)"));
      ctx.lineWidth = isLead ? 1.5 : 1.0;
      ctx.setLineDash([4, 4]);
      ctx.lineDashOffset = -t * (isBurst ? 42 : 28);
      ctx.stroke();
      ctx.restore();

      /* Moving micro data bolt traveling from coin probe into target planet */
      var u = (t * (isBurst ? 1.25 : 0.85) + i * 0.19) % 1;
      var iu = 1 - u;
      var qx = (px + targetPt.x) * 0.5;
      var qy = (py + targetPt.y) * 0.5 - 12;
      var bx = iu * iu * px + 2 * iu * u * qx + u * u * targetPt.x;
      var by = iu * iu * py + 2 * iu * u * qy + u * u * targetPt.y;
      ctx.beginPath();
      ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();

      /* Link primary lead coin to PD ZONE too */
      if (isLead && pd) {
        ctx.beginPath();
        ctx.moveTo(pd.x, pd.y);
        ctx.lineTo(px, py);
        ctx.strokeStyle = colRgba + "0.34)";
        ctx.lineWidth = 1.0;
        ctx.stroke();
      }

      /* Crisp coin probe pill */
      var pIcon = isBurst ? "☄" : (isExec ? "🚀" : "⚡");
      drawPill(ctx, px, py, pIcon + " $" + s, {
        align: "center", h: isLead ? 19 : 16, padX: isLead ? 7 : 6,
        font: (isLead ? "700 9px " : "600 8.5px ") + FONT_MONO,
        dot: isBurst ? (i % 2 === 0 ? C.up : "#FDE68A") : col,
        bg: isBurst ? "rgba(18,26,14,0.95)" : (isExec ? "rgba(7,30,22,0.95)" : "rgba(6,22,28,0.92)"),
        border: colRgba + (isLead ? "0.90)" : "0.52)"),
        color: isBurst ? "#FEF3C7" : (isExec ? "#D1FAE5" : "#CFFAFE")
      });
    }
    return true;
  }

  function drawDecisionChoreography(ctx, coords, cx, cy, maxRx, maxRy, w, h, dt, t, dec) {
    var ph = dec.phase;
    var symTag = "$" + (dec.sym || "ETH");
    var trader = coords.trader;
    var broker = coords.broker;
    var pd = coords.pd_zone;
    var pos = coords.posisi_ai;
    var str = coords.structure;
    var tech = coords.technical;
    var btc = coords.btc_agent;

    /* 1. Phase-specific energy conduits & floating Target Coin Probe(s) */
    if (ph === "burst" && trader && broker) {
      /* CLUSTER QUALITY BOOST 8×: Multi-lane warp highway + synchronized 8-coin swarm! */
      if (pd) drawWarpConduit(ctx, pd, trader, "#FDE68A", "rgba(253,230,138,0.24)", t, 1.35, false);
      if (tech) drawWarpConduit(ctx, tech, trader, "#6EE7B7", "rgba(45,212,167,0.20)", t + 0.25, 1.25, false);
      if (str) drawWarpConduit(ctx, str, trader, "#67E8F9", "rgba(103,232,249,0.18)", t + 0.5, 1.20, false);
      if (btc) drawWarpConduit(ctx, btc, trader, "#F5C45C", "rgba(245,196,92,0.22)", t + 0.7, 1.30, false);
      drawWarpConduit(ctx, trader, broker, "#A7F3D0", "rgba(45,212,167,0.38)", t, 1.85, false);
      if (!S.paused && !REDUCED && Math.random() < dt * 9.0) {
        spawnFxSparks(broker.x, broker.y, Math.random() > 0.45 ? "#FDE68A" : "#6EE7B7", 3, 0, -12);
      }
      drawSwarmProbes(ctx, coords, cx, cy, maxRx, maxRy, w, h, t, dec);
    } else if (ph === "analisa" && trader) {
      /* Converging cyan scanning fibers from analysts into ENTRY AI */
      [tech, str, pd, btc, coords.regime].forEach(function (src) {
        if (!src) return;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(src.x, src.y);
        ctx.quadraticCurveTo((src.x + trader.x) * 0.5, (src.y + trader.y) * 0.5 - 16, trader.x, trader.y);
        ctx.strokeStyle = "rgba(103,232,249,0.34)";
        ctx.lineWidth = 1.25;
        ctx.setLineDash([4, 4]);
        ctx.lineDashOffset = -t * 28;
        ctx.stroke();
        ctx.restore();
      });
      /* Multi-coin parallel 5× swarm OR single coin probe */
      if (!drawSwarmProbes(ctx, coords, cx, cy, maxRx, maxRy, w, h, t, dec)) {
        var pAng = t * 1.45;
        var px = trader.x + Math.cos(pAng) * (trader.r + 30);
        var py = trader.y + Math.sin(pAng) * (trader.r + 17);
        if (pd) {
          ctx.beginPath();
          ctx.moveTo(pd.x, pd.y);
          ctx.lineTo(px, py);
          ctx.strokeStyle = "rgba(103,232,249,0.28)";
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        drawPill(ctx, clamp(px, 68, w - 68), clamp(py, 58, h - 62), "⚡ " + symTag + " · ANALISA", {
          align: "center", h: 19, padX: 8, font: "700 9.5px " + FONT_MONO,
          dot: C.cyan, bg: "rgba(6,22,28,0.94)", border: "rgba(103,232,249,0.75)", color: "#CFFAFE"
        });
      }
    } else if (ph === "eksekusi" && trader && broker) {
      /* Blazing emerald warp highway: PD ZONE + TECHNICAL → ENTRY AI → BROKER */
      if (pd) drawWarpConduit(ctx, pd, trader, "#6EE7B7", "rgba(45,212,167,0.22)", t, 1.15, false);
      if (tech) drawWarpConduit(ctx, tech, trader, "#A7F3D0", "rgba(45,212,167,0.18)", t + 0.3, 1.05, false);
      drawWarpConduit(ctx, trader, broker, "#A7F3D0", "rgba(45,212,167,0.34)", t, 1.65, false);
      /* Periodic radial emerald launch sparks from BROKER (disabled during clean 4-beat execution) */
      if (!S.execSeq && !S.paused && !REDUCED && Math.random() < dt * 7.5) {
        spawnFxSparks(broker.x, broker.y, Math.random() > 0.35 ? "#6EE7B7" : "#F5C45C", 3, 0, -14);
      }
      if (!drawSwarmProbes(ctx, coords, cx, cy, maxRx, maxRy, w, h, t, dec) && !S.execSeq) {
        var lx = clamp(broker.x + (broker.x > cx ? -42 : 42), 78, w - 78);
        var ly = clamp(broker.y - broker.r - 24, 58, h - 62);
        ctx.beginPath();
        ctx.moveTo(broker.x, broker.y);
        ctx.lineTo(lx, ly);
        ctx.strokeStyle = "rgba(45,212,167,0.65)";
        ctx.lineWidth = 1.6;
        ctx.stroke();
        drawPill(ctx, lx, ly, "🚀 " + symTag + " · EKSEKUSI", {
          align: "center", h: 20, padX: 9, font: "700 9.5px " + FONT_MONO,
          dot: C.up, bg: "rgba(7,30,22,0.96)", border: "rgba(45,212,167,0.88)", color: "#D1FAE5"
        });
      }
    } else if (ph === "tolak" && trader) {
      /* Blocked crimson barrier X between ENTRY AI and BROKER */
      if (broker) {
        var bx = (trader.x + broker.x) * 0.5;
        var by = (trader.y + broker.y) * 0.5 - 12;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(trader.x, trader.y);
        ctx.lineTo(bx, by);
        ctx.strokeStyle = "rgba(240,125,114,0.62)";
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
        /* Glowing crimson barrier cross */
        ctx.translate(bx, by);
        ctx.beginPath();
        ctx.arc(0, 0, 9, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(46,12,12,0.92)";
        ctx.fill();
        ctx.strokeStyle = C.red;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-4, -4); ctx.lineTo(4, 4);
        ctx.moveTo(4, -4); ctx.lineTo(-4, 4);
        ctx.strokeStyle = "#FFD6D2";
        ctx.lineWidth = 1.7;
        ctx.stroke();
        ctx.restore();
      }
      /* Ricocheting blocked coin tag beside ENTRY AI */
      var bounce = Math.abs(Math.sin(t * 3.4)) * 11;
      var rx = clamp(trader.x + (trader.x > cx ? -40 - bounce : 40 + bounce), 76, w - 76);
      var ry = clamp(trader.y - trader.r - 22, 58, h - 62);
      drawPill(ctx, rx, ry, "🛡️ " + symTag + " · DITOLAK", {
        align: "center", h: 20, padX: 9, font: "700 9.5px " + FONT_MONO,
        dot: C.red, bg: "rgba(42,12,12,0.95)", border: "rgba(240,125,114,0.85)", color: "#FFE4E1"
      });
    } else if (ph === "antre" && pd) {
      /* Golden Fib 0.5 tether between PD ZONE ↔ ENTRY AI + parking orbit satellite */
      if (trader) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(pd.x, pd.y);
        ctx.quadraticCurveTo((pd.x + trader.x) * 0.5, (pd.y + trader.y) * 0.5 - 18, trader.x, trader.y);
        ctx.strokeStyle = "rgba(245,196,92,0.58)";
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 5]);
        ctx.lineDashOffset = -t * 16;
        ctx.stroke();
        ctx.restore();
      }
      var qAng = t * 0.95;
      var qx = clamp(pd.x + Math.cos(qAng) * (pd.r + 34), 76, w - 76);
      var qy = clamp(pd.y + Math.sin(qAng) * (pd.r + 18), 58, h - 62);
      drawPill(ctx, qx, qy, "⏳ " + symTag + " · FIB 0.5", {
        align: "center", h: 19, padX: 8, font: "700 9.5px " + FONT_MONO,
        dot: C.amber, bg: "rgba(32,24,8,0.94)", border: "rgba(245,196,92,0.78)", color: "#FEF3C7"
      });
    } else if (ph === "hold" && pos && broker) {
      /* Emerald-gold protection bridge POSISI AI ↔ BROKER ↔ PD ZONE */
      drawWarpConduit(ctx, pos, broker, "#6EE7B7", "rgba(110,231,183,0.22)", t, 0.55, false);
      if (pd) drawWarpConduit(ctx, pd, pos, "#D8C89A", "rgba(216,200,154,0.14)", t + 0.5, 0.42, false);
      var gx = clamp((pos.x + broker.x) * 0.5, 76, w - 76);
      var gy = clamp((pos.y + broker.y) * 0.5 - 24, 58, h - 62);
      drawPill(ctx, gx, gy, "🟢 " + symTag + " · HOLD", {
        align: "center", h: 19, padX: 8, font: "700 9.5px " + FONT_MONO,
        dot: C.mint, bg: "rgba(7,26,20,0.95)", border: "rgba(110,231,183,0.72)", color: "#D1FAE5"
      });
    }

    /* 2. Update & draw crisp kinetic FX sparks (launch sparks / crimson deflection sparks) */
    for (var si = S.fxSparks.length - 1; si >= 0; si--) {
      var spk = S.fxSparks[si];
      if (!S.paused) {
        spk.life += dt;
        spk.x += spk.vx * dt;
        spk.y += spk.vy * dt;
        spk.vx *= 0.96;
        spk.vy *= 0.96;
      }
      if (spk.life >= spk.maxLife) { S.fxSparks.splice(si, 1); continue; }
      var al = 1 - spk.life / spk.maxLife;
      ctx.save();
      ctx.globalAlpha = al;
      ctx.beginPath();
      ctx.arc(spk.x, spk.y, spk.r * (0.5 + al * 0.7), 0, Math.PI * 2);
      ctx.fillStyle = spk.col;
      ctx.fill();
      ctx.restore();
    }
  }

  function drawPump2OuterRing(ctx, coords, cx, cy, maxRx, maxRy, w, h, t, st, dec, mobile) {
    /* 6 Des — Orbit terluar khusus Jalur 2 A1 (koin pasca-pump durasi panjang).
       Aktif tampil halus saat live jika ada koin yang dipantau, dan bercahaya penuh pada mode preview pump2. */
    var pw = st.pumpWatch || {};
    var isPumpMode = dec && dec.phase === "pump2";
    if (pw && pw.enabled === false && !isPumpMode) return;
    var items = Array.isArray(pw.items) ? pw.items.slice(0, mobile ? 4 : 7) : [];
    var mb = pw.market_buruk || {};
    if (!items.length && isPumpMode) {
      items = [
        { sym: "JELLYJELLYUSDT", pump72h_pct: 41.2, dd_peak_pct: -2.2, status: "SIAP_TUNGGU_MARKET" },
        { sym: "MERLUSDT", pump72h_pct: 35.4, dd_peak_pct: -8.1, status: "PANTAU_PUNCAK" }
      ];
    }
    if (!items.length && !isPumpMode) return;

    var rx = maxRx * 1.055;
    var ry = maxRy * 1.055;
    var ringAlpha = isPumpMode ? 0.56 : 0.22;

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.strokeStyle = mb.ok ? "rgba(239,68,68," + (ringAlpha + 0.12) + ")" : "rgba(251,146,60," + ringAlpha + ")";
    ctx.lineWidth = isPumpMode ? 1.8 : 1.1;
    ctx.setLineDash([7, 6]);
    ctx.lineDashOffset = -t * 14;
    ctx.stroke();
    ctx.restore();

    var fadePt = coords.fade || coords.sun;
    var traderPt = coords.trader || coords.sun;
    var nPass = mb.passed_count != null ? mb.passed_count : 0;
    var nTot = mb.total_gates != null ? mb.total_gates : 5;

    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var shortSym = String(it.sym || "").replace("USDT", "");
      var ang = (i / Math.max(1, items.length)) * Math.PI * 2 + t * 0.045 - 0.7;
      var px = clamp(cx + Math.cos(ang) * rx, 56, w - 56);
      var py = clamp(cy + Math.sin(ang) * ry, 54, h - 64);

      var stCode = String(it.status || "PANTAU_PUNCAK");
      var isReady = stCode.indexOf("SIAP_SHORT") === 0;
      var isWaitMkt = stCode === "SIAP_TUNGGU_MARKET";
      var pCol = isReady ? "#FCA5A5" : isWaitMkt ? "#FCD34D" : "#FDBA74";
      var pDot = isReady ? "#EF4444" : isWaitMkt ? "#F59E0B" : "#FB923C";
      var pBg = isReady ? "rgba(48,12,14,0.94)" : isWaitMkt ? "rgba(38,26,8,0.92)" : "rgba(28,16,8,0.90)";
      var pBr = isReady ? "rgba(239,68,68,0.85)" : isWaitMkt ? "rgba(245,158,11,0.65)" : "rgba(251,146,60,0.45)";

      if (isPumpMode || isReady || isWaitMkt) {
        var dst = isReady ? traderPt : fadePt;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(dst.x, dst.y);
        ctx.strokeStyle = isReady ? "rgba(239,68,68,0.48)" : "rgba(251,146,60," + (isPumpMode ? "0.34)" : "0.18)");
        ctx.lineWidth = isReady ? 1.4 : 0.9;
        ctx.setLineDash([3, 5]);
        ctx.lineDashOffset = -t * 18;
        ctx.stroke();
        ctx.restore();
      }

      var pPct = Math.round(Number(it.pump72h_pct || it.pump7d_pct || 0));
      var lbl = (isReady ? "🔥 " : isWaitMkt ? "⏳ " : "👁 ") + "$" + shortSym + " +" + pPct + "%";
      drawPill(ctx, px, py, lbl, {
        align: "center", h: 18, padX: 7,
        font: (isReady || isPumpMode ? "700 " : "600 ") + "8.8px " + FONT_MONO,
        dot: pDot, bg: pBg, border: pBr, color: pCol
      });
    }

    if (!mobile) {
      var badgeTxt = "🔥 JALUR 2 (A+B): " + items.length + " PUMP KOIN · " + (mb.btc_below_e21 ? "MODE A+B AKTIF" : "MODE B ≥100% AKTIF");
      drawPill(ctx, 18, h - 72, badgeTxt, {
        align: "left", h: 20, padX: 9, font: "700 9.5px " + FONT_MONO,
        dot: mb.ok ? "#EF4444" : "#FB923C",
        bg: "rgba(18,12,8,0.92)",
        border: mb.ok ? "rgba(239,68,68,0.65)" : "rgba(251,146,60,0.45)",
        color: mb.ok ? "#FCA5A5" : "#FDBA74"
      });
    }
  }

  function renderSolar(ctx, w, h, dt, t) {
    var st = S.state;
    var dec = getEffectiveDecision();
    var ph = dec.phase;
    var mobile = w < 580;
    var cx = w * 0.5;
    var cy = h * 0.485;
    var maxRx = Math.min(w * (mobile ? 0.44 : 0.455), 425);
    var tiltRatio = mobile ? 0.52 : 0.45;
    var maxRy = Math.min(h * 0.39, maxRx * tiltRatio);
    var sunR = mobile ? 23 : 30;
    var sweepAng = (t * 1.45) % (Math.PI * 2);

    drawCosmicBackdrop(ctx, w, h, t, st.regimeSkor);

    /* Subtle zone legend top-left / top-right (updated for 14 planets: 8 Analysts + 6 Execution) */
    ctx.font = "600 9px " + FONT_MONO;
    ctx.textBaseline = "middle";
    ctx.fillStyle = phaseRgba(ph, 0.58);
    ctx.textAlign = "left";
    ctx.fillText("ORBIT 1–8 · 8 PLANET ANALIS", 18, 44);
    ctx.textAlign = "right";
    ctx.fillText("SABUK ASTEROID · ORBIT 9–14 EKSEKUSI", w - 18, 44);

    /* Top-center compact Decision Stage Telemetry Pill (shows 5× / 8× simultaneous swarm count!) */
    if (!mobile) {
      var nSwarmB = (dec.syms && dec.syms.length) ? dec.syms.length : 1;
      var symB = nSwarmB > 1 ? (nSwarmB + " KOIN ($" + dec.sym + " +" + (nSwarmB - 1) + ")") : ("$" + dec.sym);
      var bannerTxt = phaseLabel(ph, dec.workers) + " · " + symB
        + (dec.dir ? (" " + dec.dir.toUpperCase()) : "")
        + (dec.live ? "" : " · PRATINJAU");
      drawPill(ctx, cx, 24, bannerTxt, {
        align: "center", h: 21, padX: 11, font: "700 10px " + FONT_MONO,
        dot: phaseColor(ph), bg: "rgba(5,12,10,0.90)",
        border: phaseRgba(ph, 0.62), color: phaseColor(ph)
      });
    }

    var spotlight = S.hoveredAgent || S.selectedAgent;
    var speedMult = ph === "burst" ? 1.85
      : ph === "eksekusi" ? 1.68
      : ph === "analisa" ? 1.38
      : ph === "tolak" ? 0.78
      : ph === "antre" ? 0.86
      : ph === "hold" ? 1.05
      : (st.focusAktif ? 1.22 : 1.0);

    /* 1. Draw all 13 tilted elliptical orbit tracks + Asteroid Belt subtle band */
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, maxRx * 0.613, maxRy * 0.613, 0, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(216,200,154,0.08)";
    ctx.lineWidth = Math.max(8, maxRy * 0.065);
    ctx.stroke();
    ctx.restore();

    var coords = { sun: { x: cx, y: cy, r: sunR, z: 0 } };
    var renderQueue = [];

    for (var i = 0; i < AGENTS.length; i++) {
      var ag = AGENTS[i];
      var rx = maxRx * ag.rFrac;
      var ry = maxRy * ag.rFrac;
      var isSpot = spotlight === ag.id;
      var aSt = st.agentStatus[ag.id] || "idle";
      var role = planetRoleFor(ag.id, dec, aSt);

      /* Elliptical orbit track colored subtly by role */
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ag.tilt);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      var orbStroke = isSpot
        ? statusRgba(aSt, 0.78)
        : (spotlight ? "rgba(110,231,183,0.06)"
          : role === "veto" ? "rgba(240,125,114,0.34)"
          : role === "exec" ? "rgba(45,212,167,0.42)"
          : role === "scan" ? "rgba(103,232,249,0.22)"
          : role === "queue" ? "rgba(245,196,92,0.34)"
          : role === "guard" ? "rgba(110,231,183,0.32)"
          : (i >= 8 ? "rgba(110,231,183,0.15)" : "rgba(110,231,183,0.11)"));
      ctx.strokeStyle = orbStroke;
      ctx.lineWidth = isSpot ? 1.8 : (role === "exec" || role === "veto" || role === "queue" ? 1.25 : 0.9);
      if (i === 6 || i === 12) ctx.setLineDash([4, 6]);
      ctx.stroke();
      ctx.restore();

      /* Compute live orbital angle & 2.5D depth-projected coordinates */
      var roleSpd = role === "exec" ? 1.25 : role === "veto" ? 0.72 : role === "standby" ? 0.65 : 1.0;
      var ang = ag.phase + t * ag.speed * speedMult * roleSpd;
      var pt = orbitPoint(cx, cy, rx, ry, ang, ag.tilt);
      var depthScale = lerp(0.84, 1.15, (pt.z + 1) * 0.5);
      var roleBoost = (role === "exec" || role === "veto" || role === "queue") ? 1.12 : 1.0;
      var rad = ag.size * (mobile ? 0.80 : 1.0) * depthScale * (isSpot ? 1.24 : roleBoost);

      /* Glowing fading orbital wake trail behind each planet */
      var trailSegs = role === "exec" ? 18 : 14;
      for (var ts = 0; ts < trailSegs; ts++) {
        var a0 = ang - (ts + 1) * 0.042;
        var a1 = ang - ts * 0.042;
        var p0 = orbitPoint(cx, cy, rx, ry, a0, ag.tilt);
        var p1 = orbitPoint(cx, cy, rx, ry, a1, ag.tilt);
        var frac = 1 - ts / trailSegs;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        var trCol = role === "scan" ? "rgba(103,232,249,"
          : (role === "exec" || role === "exec_ok") ? "rgba(45,212,167,"
          : role === "veto" ? "rgba(240,125,114,"
          : role === "queue" ? "rgba(245,196,92,"
          : role === "guard" ? "rgba(110,231,183,"
          : null;
        var trAlpha = (frac * (isSpot ? 0.78 : (spotlight ? 0.12 : (role === "exec" || role === "veto" ? 0.62 : 0.40)))).toFixed(3);
        ctx.strokeStyle = trCol ? (trCol + trAlpha + ")") : statusRgba(aSt, trAlpha);
        ctx.lineWidth = (0.8 + frac * (role === "exec" ? 2.6 : 1.9)) * depthScale;
        ctx.lineCap = "round";
        ctx.stroke();
      }

      var node = {
        kind: "planet", ag: ag, x: pt.x, y: pt.y, z: pt.z, r: rad,
        st: aSt, role: role, rx: rx, ry: ry, tilt: ag.tilt, ang: ang
      };
      coords[ag.id] = node;
      renderQueue.push(node);
    }
    S.nodeCoords = coords;

    /* 2. Add Main Asteroid Belt pebbles to depth queue */
    for (var ai = 0; ai < S.asteroids.length; ai++) {
      var ast = S.asteroids[ai];
      var aAng = ast.ang + t * ast.spd * (ph === "eksekusi" ? 1.35 : 1.0);
      var aPt = orbitPoint(cx, cy, maxRx * ast.rFrac, maxRy * ast.rFrac, aAng, ast.tiltY);
      renderQueue.push({
        kind: "asteroid",
        x: aPt.x,
        y: aPt.y,
        z: aPt.z,
        size: ast.size * lerp(0.75, 1.2, (aPt.z + 1) * 0.5),
        glint: ast.glint,
        ph: ast.ph
      });
    }

    /* 3. Add central Sun at z = 0 for authentic behind/in-front occlusion! */
    renderQueue.push({ kind: "sun", z: 0 });

    /* 4. Draw curved inter-planetary telemetry beams & phase-aware signal pulses */
    for (var li = 0; li < LINKS.length; li++) {
      var lk = LINKS[li];
      var nA = coords[lk[0]], nB = coords[lk[1]];
      if (!nA || !nB) continue;
      var rel = !spotlight || lk[0] === spotlight || lk[1] === spotlight;
      var mx = (nA.x + nB.x) * 0.5;
      var my = (nA.y + nB.y) * 0.5 - 18;
      var lkSt = lk[0] === "sun" ? (st.agentStatus[lk[1]] || "active") : (st.agentStatus[lk[0]] || "active");
      if (rel) {
        ctx.beginPath();
        ctx.moveTo(nA.x, nA.y);
        ctx.quadraticCurveTo(mx, my, nB.x, nB.y);
        var isVetoLink = ph === "tolak" && (lk[1] === "trader" || lk[1] === "broker");
        ctx.strokeStyle = isVetoLink
          ? "rgba(240,125,114,0.22)"
          : (ph === "analisa" ? "rgba(103,232,249,0.20)" : statusRgba(lkSt, spotlight ? 0.44 : 0.14));
        ctx.lineWidth = spotlight ? 1.4 : 0.85;
        ctx.setLineDash([3, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    /* Update & draw luminous telemetry pulses (with kinetic deflection bounce on TOLAK!) */
    var pulseTempo = ph === "burst" ? 2.55 : (ph === "eksekusi" ? 2.3 : (ph === "analisa" ? 1.55 : (ph === "tolak" ? 1.25 : 1.0)));
    for (var pi = 0; pi < S.pulses.length; pi++) {
      var pm = S.pulses[pi];
      var pA = coords[pm.from], pB = coords[pm.to];
      if (!pA || !pB) continue;
      var pRel = !spotlight || pm.from === spotlight || pm.to === spotlight;
      var isDeflected = ph === "tolak" && (pm.to === "trader" || pm.to === "broker");
      if (!S.paused) {
        pm.p += dt * pm.speed * speedMult * pulseTempo;
        if (pm.p >= 1) {
          pm.p -= 1;
          var dest = pm.dir > 0 ? pm.to : pm.from;
          if (pRel && dest !== "sun" && !isDeflected) {
            spawnRipple(dest, ph === "eksekusi" ? C.up : (ph === "analisa" ? C.cyan : statusColor(st.agentStatus[dest] || "active")));
          }
        }
      }
      if (!pRel) continue;
      var st0 = pm.dir > 0 ? pA : pB;
      var en0 = pm.dir > 0 ? pB : pA;
      var qx = (st0.x + en0.x) * 0.5;
      var qy = (st0.y + en0.y) * 0.5 - 18;

      var effP = pm.p;
      var deflectedNow = false;
      if (isDeflected) {
        /* Fly in up to 0.58 then hit red shield and ricochet backward! */
        if (pm.p <= 0.58) {
          effP = pm.p;
        } else {
          effP = Math.max(0.05, 0.58 - (pm.p - 0.58) * 1.15);
          deflectedNow = true;
          if (!S.paused && pm.p > 0.58 && pm.p < 0.63 && Math.random() < 0.35) {
            var itI = 1 - 0.58;
            var ix0 = itI * itI * st0.x + 2 * itI * 0.58 * qx + 0.58 * 0.58 * en0.x;
            var iy0 = itI * itI * st0.y + 2 * itI * 0.58 * qy + 0.58 * 0.58 * en0.y;
            spawnFxSparks(ix0, iy0, C.red, 3, (st0.x - en0.x) * 0.25, (st0.y - en0.y) * 0.25);
          }
        }
      }

      var it = 1 - effP;
      var hx = it * it * st0.x + 2 * it * effP * qx + effP * effP * en0.x;
      var hy = it * it * st0.y + 2 * it * effP * qy + effP * effP * en0.y;
      var pSt = pm.from === "sun" ? (st.agentStatus[pm.to] || "active") : (st.agentStatus[pm.from] || "active");
      var pGlow = deflectedNow ? "rgba(240,125,114,0.52)"
        : ph === "eksekusi" ? "rgba(45,212,167,0.45)"
        : ph === "analisa" ? "rgba(103,232,249,0.40)"
        : ph === "antre" ? "rgba(245,196,92,0.36)"
        : statusRgba(pSt, 0.28);

      ctx.beginPath();
      ctx.arc(hx, hy, deflectedNow ? 6.2 : 5.2, 0, Math.PI * 2);
      ctx.fillStyle = pGlow;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(hx, hy, deflectedNow ? 2.6 : 2.2, 0, Math.PI * 2);
      ctx.fillStyle = deflectedNow ? "#FFD6D2" : "#FFFFFF";
      ctx.fill();
    }

    /* 5. Painter's Algorithm Depth Sort: draw back asteroids & planets -> Sun -> front asteroids & planets */
    renderQueue.sort(function (a, b) { return a.z - b.z; });

    for (var qi = 0; qi < renderQueue.length; qi++) {
      var item = renderQueue[qi];
      if (item.kind === "sun") {
        drawSun(ctx, cx, cy, sunR, t, st, dec, maxRx, maxRy, sweepAng);
      } else if (item.kind === "asteroid") {
        var aAl = lerp(0.20, 0.72, (item.z + 1) * 0.5) * (spotlight ? 0.45 : 1.0);
        if (item.glint) aAl *= (0.65 + 0.35 * Math.sin(t * 4.2 + item.ph));
        ctx.fillStyle = item.glint
          ? "rgba(167,243,208," + aAl.toFixed(2) + ")"
          : "rgba(182,174,146," + aAl.toFixed(2) + ")";
        ctx.beginPath();
        ctx.arc(item.x, item.y, item.size, 0, Math.PI * 2);
        ctx.fill();
      } else {
        drawComplexPlanet(ctx, item, cx, cy, t, spotlight, dec, ph === "analisa" ? sweepAng : null);
      }
    }

    /* 6. Arrival sonar rings on destination planets */
    for (var ri = S.ripples.length - 1; ri >= 0; ri--) {
      var rp = S.ripples[ri];
      if (!S.paused) rp.p += dt * 1.4;
      if (rp.p >= 1) { S.ripples.splice(ri, 1); continue; }
      var rPt = coords[rp.id];
      if (!rPt) continue;
      ctx.beginPath();
      ctx.arc(rPt.x, rPt.y, (rPt.r || 9) + 3 + rp.p * 18, 0, Math.PI * 2);
      ctx.strokeStyle = rp.color;
      ctx.globalAlpha = (1 - rp.p) * 0.55;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    /* 6b. Decision Choreography Overlay (Swarm 5×/8× / Warp Conduit / Deflector X / Target Probe / Sparks) */
    drawDecisionChoreography(ctx, coords, cx, cy, maxRx, maxRy, w, h, dt, t, dec);

    /* 6b2. Clean 4-Beat Sequential Animation Strictly on EKSEKUSI */
    activatePendingExec();
    if (!S.paused && S.previewMode === "eksekusi" && !S.execSeq && (t - S.lastExecPreviewT >= 3.05)) {
      S.lastExecPreviewT = t;
      triggerExecSequence(dec.sym, dec.dir);
      activatePendingExec();
    }
    drawExecSequence(ctx, coords, cx, cy, w, h, dt);

    /* 6c. Jalur 2 Outer Volcanic-Amber Orbit ("Sabuk Pantau Pasca-Pump A1") */
    drawPump2OuterRing(ctx, coords, cx, cy, maxRx, maxRy, w, h, t, st, dec, mobile);

    /* 6d. R13 SMC·OB Liquidity Arc & USDT.D Macro Pill */
    if (dec && (dec.phase === "reclaim" || (st.usdtdMacro && st.usdtdMacro.macro_bias && st.usdtdMacro.macro_bias !== "NEUTRAL"))) {
      var uInfo = st.usdtdMacro || {};
      var uBias = String(uInfo.macro_bias || "NEUTRAL");
      var uColor = uBias === "SHORT_MARKET" ? "#F07D72" : uBias === "LONG_MARKET" ? "#2DD4A7" : "#67E8F9";
      if (dec.phase === "reclaim") {
        var arcNodes = ["orderflow", "structure", "pd_zone", "btc_agent", "trader"];
        ctx.save();
        for (var ai = 0; ai < arcNodes.length - 1; ai++) {
          var pA = coords[arcNodes[ai]];
          var pB = coords[arcNodes[ai + 1]];
          if (!pA || !pB) continue;
          ctx.beginPath();
          ctx.moveTo(pA.x, pA.y);
          ctx.quadraticCurveTo(cx, cy - 30 * Math.sin(t * 1.4 + ai), pB.x, pB.y);
          ctx.strokeStyle = uColor;
          ctx.globalAlpha = 0.55;
          ctx.lineWidth = 2.0;
          ctx.setLineDash([5, 5]);
          ctx.lineDashOffset = -t * 28;
          ctx.stroke();
        }
        ctx.restore();
      }
      if (!mobile && uInfo.usdt_dom != null) {
        drawPill(ctx, w - 18, h - 72,
          "💧 USDT.D " + Number(uInfo.usdt_dom).toFixed(2) + "% · " + uBias.replace("_MARKET", ""), {
          align: "right", h: 20, padX: 9, font: "700 9.5px " + FONT_MONO,
          dot: uColor, bg: "rgba(9,16,18,0.92)", border: uColor, color: uColor
        });
      }
    }

    /* 7. Sweeping long-period Halley telemetry comet */
    drawHalleyComet(ctx, cx, cy, maxRx, maxRy, t);

    /* 8. Bottom Active Live Coins / Parallel Batch Satellite Dock (clickable to focus any coin!) */
    var coins = (st.coins || []).slice();
    var swarmSet = {};
    (dec.syms || []).forEach(function (s) { swarmSet[s] = 1; });
    (dec.syms || []).forEach(function (s) {
      if (coins.length < 8 && !coins.some(function (c) { return c.sym === s; })) {
        coins.push({ sym: s, full: s + "USDT", kind: "focus", dir: dec.dir || "", pnl: null });
      }
    });
    if (!coins.some(function (c) { return c.sym === "ETH"; }) && coins.length < 6) {
      coins.push({ sym: "ETH", full: "ETHUSDT", kind: "focus", dir: "", pnl: null });
    }
    coins = coins.slice(0, mobile ? 5 : 8);
    S.coinHitboxes = [];
    if (coins.length) {
      var stripY = h - 36;
      var spacing = Math.min(110, (w - 36) / coins.length);
      var startX = cx - ((coins.length - 1) * spacing) * 0.5;
      var anchorPt = ph === "antre" ? (coords.pd_zone || coords.sun)
        : (ph === "analisa" || ph === "burst") ? (coords.trader || coords.sun)
        : (coords.broker || coords.sun);
      for (var k = 0; k < coins.length; k++) {
        var co = coins[k];
        var kx = startX + k * spacing;
        var isSelCoin = dec.sym === co.sym;
        var inSwarm = !!swarmSet[co.sym] && (dec.syms || []).length > 1;
        var kCol = (isSelCoin || inSwarm) ? phaseColor(ph)
          : co.kind === "open" ? (co.pnl != null && co.pnl < 0 ? C.dn : C.up)
          : (co.kind === "focus" ? C.amber : C.fg2);
        ctx.beginPath();
        ctx.moveTo(kx, stripY - 10);
        ctx.quadraticCurveTo(kx, stripY - 26, anchorPt.x, anchorPt.y);
        ctx.strokeStyle = isSelCoin ? phaseRgba(ph, 0.44)
          : inSwarm ? phaseRgba(ph, 0.24)
          : (co.kind === "open" ? "rgba(45,212,167,0.16)" : "rgba(216,200,154,0.09)");
        ctx.setLineDash([2, 4]);
        ctx.lineWidth = isSelCoin ? 1.35 : (inSwarm ? 1.05 : 0.9);
        ctx.stroke();
        ctx.setLineDash([]);

        var tag = co.sym + (co.kind === "open" ? " LIVE" : inSwarm ? (ph === "burst" ? " 8×" : " SCAN") : co.kind === "focus" ? " FOKUS" : " ANTRE");
        var box = drawPill(ctx, kx, stripY, tag, {
          align: "center", h: 19, padX: 7, font: (isSelCoin || inSwarm ? "700 " : "600 ") + "9px " + FONT_MONO,
          dot: kCol, bg: (isSelCoin || inSwarm) ? "rgba(10,24,19,0.96)" : "rgba(6,12,10,0.92)",
          border: isSelCoin ? phaseRgba(ph, 0.90) : inSwarm ? phaseRgba(ph, 0.56) : (co.kind === "open" ? "rgba(45,212,167,0.48)" : (co.kind === "focus" ? "rgba(245,196,92,0.52)" : "rgba(156,176,166,0.26)")),
          color: kCol
        });
        S.coinHitboxes.push({ x: box.x, y: box.y, w: box.w, h: box.h, sym: co.sym });
      }
    }

    /* 9. Floating Planetary Telemetry Dossier Card on Hover / Lock */
    if (spotlight && coords[spotlight] && coords[spotlight].ag) {
      var sp = coords[spotlight];
      var sAg = sp.ag;
      var sSt = st.agentStatus[spotlight] || "idle";
      var sDet = st.agentDetail[spotlight] || sAg.peran;
      var cardW = Math.min(266, w - 28);
      var cardH = 58;
      var cardX = clamp(sp.x - cardW * 0.5, 14, w - cardW - 14);
      var cardY = sp.y > h * 0.54 ? sp.y - cardH - (sp.r + 22) : sp.y + (sp.r + 26);
      cardY = clamp(cardY, 40, h - cardH - 46);

      rrect(ctx, cardX, cardY, cardW, cardH, 8);
      ctx.fillStyle = "rgba(6,13,10,0.96)";
      ctx.fill();
      ctx.strokeStyle = statusColor(sSt);
      ctx.lineWidth = 1.25;
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.font = "700 10.5px " + FONT_MONO;
      ctx.fillStyle = statusColor(sSt);
      ctx.fillText("ORBIT #" + (sAg.orbit + 1) + " · " + sAg.nama + " · " + sSt.toUpperCase(), cardX + 11, cardY + 19);

      ctx.font = "400 10px " + FONT_MONO;
      ctx.fillStyle = C.fg;
      var shortDet = sDet.length > 37 ? sDet.slice(0, 36) + "…" : sDet;
      ctx.fillText(shortDet, cardX + 11, cardY + 39);
    }
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     SHARED HUD BACKDROP (Debat & Shield)
     ═══════════════════════════════════════════════════════════════════════════ */
  function drawTelemetryBackdrop(ctx, w, h, t) {
    var bg = ctx.createRadialGradient(w * 0.5, h * 0.46, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    bg.addColorStop(0, "rgba(18,38,30,0.48)");
    bg.addColorStop(0.55, "rgba(8,15,12,0.92)");
    bg.addColorStop(1, "#050907");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    var step = w < 560 ? 32 : 38;
    ctx.strokeStyle = "rgba(110,231,183,0.045)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (var gx = step; gx < w; gx += step) { ctx.moveTo(gx + 0.5, 0); ctx.lineTo(gx + 0.5, h); }
    for (var gy = step; gy < h; gy += step) { ctx.moveTo(0, gy + 0.5); ctx.lineTo(w, gy + 0.5); }
    ctx.stroke();

    var m = 12, bl = 14;
    ctx.strokeStyle = "rgba(110,231,183,0.22)";
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(m, m + bl); ctx.lineTo(m, m); ctx.lineTo(m + bl, m);
    ctx.moveTo(w - m - bl, m); ctx.lineTo(w - m, m); ctx.lineTo(w - m, m + bl);
    ctx.moveTo(m, h - m - bl); ctx.lineTo(m, h - m); ctx.lineTo(m + bl, h - m);
    ctx.moveTo(w - m - bl, h - m); ctx.lineTo(w - m, h - m); ctx.lineTo(w - m, h - m - bl);
    ctx.stroke();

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
     VIEW 2: BANTENG VS BERUANG (Crisp Geometric Vector Clash HUD)
     ═══════════════════════════════════════════════════════════════════════════ */
  function drawVectorBull(ctx, x, y, sc, power, t) {
    ctx.save();
    ctx.translate(x, y);
    var lunge = Math.sin(t * 3.4) * (3 + power * 4);
    ctx.translate(lunge, Math.cos(t * 2.2) * 2.2);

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

    ctx.beginPath();
    ctx.arc(37, 21, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = C.mint;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(38, 36, 9, -0.4, Math.PI * 1.15);
    ctx.strokeStyle = C.amber;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.restore();
  }

  function drawVectorBear(ctx, x, y, sc, power, t) {
    ctx.save();
    ctx.translate(x, y);
    var lunge = -Math.sin(t * 3.4 + 0.6) * (3 + power * 4);
    ctx.translate(lunge, Math.cos(t * 2.2 + 1.1) * 2.2);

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

    ctx.beginPath();
    ctx.moveTo(42, 34);
    ctx.lineTo(38, -22);
    ctx.lineTo(14, -40);
    ctx.lineTo(-20, -34);
    ctx.lineTo(-42, -10);
    ctx.lineTo(-50, 8);
    ctx.lineTo(-34, 16);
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

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(clashX, 74);
    ctx.lineTo(clashX, h - 108);
    ctx.strokeStyle = "rgba(245,196,92,0.22)";
    ctx.setLineDash([4, 6]);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    var vCol = d.verdict === "SETUJU" ? C.up : (d.verdict === "TOLAK" ? C.dn : C.amber);
    var topY = 48;
    var bannerTxt = d.sym + "  ·  VONIS TRADER: " + d.verdict + (d.yakin ? "  (" + d.yakin + "%)" : "");
    drawPill(ctx, w * 0.5, topY, bannerTxt, {
      align: "center", h: 26, padX: 14,
      font: "700 " + (mobile ? "10px " : "11.5px ") + FONT_MONO,
      dot: vCol, bg: "rgba(7,13,10,0.94)", border: vCol, color: vCol
    });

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

    var beamStartL = bullX + fighterSc * 0.72;
    var beamStartR = bearX - fighterSc * 0.72;
    var bullThick = 6 + S.debClashRatio * 12;
    var bearThick = 6 + (1 - S.debClashRatio) * 12;

    ctx.save();
    ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(beamStartL, cy); ctx.lineTo(clashX, cy);
    ctx.strokeStyle = "rgba(45,212,167,0.28)"; ctx.lineWidth = bullThick * 2.1; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(beamStartL, cy); ctx.lineTo(clashX, cy);
    ctx.strokeStyle = C.up; ctx.lineWidth = bullThick * 0.72; ctx.stroke();

    ctx.beginPath(); ctx.moveTo(beamStartR, cy); ctx.lineTo(clashX, cy);
    ctx.strokeStyle = "rgba(232,135,124,0.28)"; ctx.lineWidth = bearThick * 2.1; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(beamStartR, cy); ctx.lineTo(clashX, cy);
    ctx.strokeStyle = C.dn; ctx.lineWidth = bearThick * 0.72; ctx.stroke();
    ctx.restore();

    drawLightning(ctx, beamStartL, cy, clashX, cy, 10, 9, "#A7F3D0", 1.8, t * 2.8);
    drawLightning(ctx, beamStartL, cy, clashX, cy, 8, 14, "rgba(110,231,183,0.55)", 1.0, -t * 3.6 + 2);
    drawLightning(ctx, beamStartR, cy, clashX, cy, 10, 9, "#FFC2BA", 1.8, t * 3.1 + 5);
    drawLightning(ctx, beamStartR, cy, clashX, cy, 8, 14, "rgba(232,135,124,0.55)", 1.0, -t * 3.4 + 9);

    drawVectorBull(ctx, bullX, cy, fighterSc, S.debClashRatio, t);
    drawVectorBear(ctx, bearX, cy, fighterSc, 1 - S.debClashRatio, t);

    ctx.font = "700 11px " + FONT_MONO;
    ctx.textAlign = "center";
    ctx.fillStyle = C.up;
    ctx.fillText("BANTENG · BULL", bullX, cy + fighterSc * 1.28);
    ctx.fillStyle = C.dn;
    ctx.fillText("BERUANG · BEAR", bearX, cy + fighterSc * 1.28);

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

    var panelH = 82;
    var panelY = h - panelH - 36;
    var gap = 14;
    var halfW = (w - 36 - gap) * 0.5;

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
    function normProgress(price) {
      var den = isLong ? (sh.tp - sh.sl) : (sh.sl - sh.tp);
      if (Math.abs(den) <= 1e-12) return 0.5;
      return isLong ? (price - sh.sl) / den : (sh.sl - price) / den;
    }

    var enN = clamp(normProgress(sh.entry), 0.14, 0.86);
    var pxN = clamp(normProgress(sh.price), -0.10, 1.10);
    var slAwalN = normProgress(sh.slAwal);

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
    function yForNorm(n) { return lerp(slY, tpY, n); }
    var enY = yForNorm(enN);
    var pxY = clamp(yForNorm(pxN), chY + 18, chY + chH - 18);

    ctx.save();
    rrect(ctx, chX + 1, chY + 1, chW - 2, chH - 2, 9);
    ctx.clip();

    var tpGrad = ctx.createLinearGradient(0, chY, 0, tpY + 16);
    tpGrad.addColorStop(0, "rgba(45,212,167,0.26)");
    tpGrad.addColorStop(0.75, "rgba(45,212,167,0.08)");
    tpGrad.addColorStop(1, "rgba(45,212,167,0)");
    ctx.fillStyle = tpGrad;
    ctx.fillRect(chX, chY, chW, (tpY - chY) + 16);

    ctx.strokeStyle = "rgba(110,231,183,0.28)";
    ctx.lineWidth = 1.3;
    var chevShift = (t * 16) % 24;
    for (var cx2 = chX + 28; cx2 < chX + chW - 140; cx2 += 56) {
      var cy2 = tpY - 12 - chevShift * 0.5;
      if (cy2 > chY + 10) {
        ctx.beginPath();
        ctx.moveTo(cx2 - 6, cy2 + 4); ctx.lineTo(cx2, cy2 - 2); ctx.lineTo(cx2 + 6, cy2 + 4);
        ctx.stroke();
      }
    }

    var slCol = sh.trail ? C.amber : C.dn;
    var slBg = ctx.createLinearGradient(0, slY - 10, 0, chY + chH);
    slBg.addColorStop(0, "rgba(0,0,0,0)");
    slBg.addColorStop(0.25, sh.trail ? "rgba(245,196,92,0.14)" : "rgba(232,135,124,0.16)");
    slBg.addColorStop(1, sh.trail ? "rgba(245,196,92,0.28)" : "rgba(232,135,124,0.30)");
    ctx.fillStyle = slBg;
    ctx.fillRect(chX, slY - 10, chW, (chY + chH) - slY + 10);

    ctx.strokeStyle = sh.trail ? "rgba(245,196,92,0.16)" : "rgba(232,135,124,0.15)";
    ctx.lineWidth = 1;
    var hatchOff = (t * 14) % 16;
    ctx.beginPath();
    for (var hx = chX - 40 + hatchOff; hx < chX + chW + 40; hx += 16) {
      ctx.moveTo(hx, slY);
      ctx.lineTo(hx - 24, chY + chH + 8);
    }
    ctx.stroke();

    var inProfit = pxN >= enN;
    ctx.fillStyle = inProfit ? "rgba(45,212,167,0.08)" : "rgba(232,135,124,0.08)";
    ctx.fillRect(chX, Math.min(enY, pxY), chW, Math.abs(pxY - enY));

    ctx.beginPath(); ctx.moveTo(chX, tpY); ctx.lineTo(chX + chW, tpY);
    ctx.strokeStyle = C.up; ctx.lineWidth = 2; ctx.stroke();

    ctx.beginPath(); ctx.moveTo(chX, enY); ctx.lineTo(chX + chW, enY);
    ctx.strokeStyle = "rgba(238,244,241,0.52)"; ctx.setLineDash([6, 5]); ctx.lineWidth = 1.25; ctx.stroke();
    ctx.setLineDash([]);

    if (sh.trail && Math.abs(sh.sl - sh.slAwal) > 1e-12) {
      var slOrigY = clamp(yForNorm(slAwalN), slY + 10, chY + chH - 12);
      ctx.beginPath(); ctx.moveTo(chX, slOrigY); ctx.lineTo(chX + chW, slOrigY);
      ctx.strokeStyle = "rgba(232,135,124,0.38)"; ctx.setLineDash([3, 5]); ctx.lineWidth = 1; ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.beginPath(); ctx.moveTo(chX, slY); ctx.lineTo(chX + chW, slY);
    ctx.strokeStyle = slCol; ctx.lineWidth = 2.2; ctx.stroke();

    var beaconX = chX + chW * (mobile ? 0.56 : 0.64);
    var tracePts = 46;
    var traceStartX = chX + 14;
    var traceCol = inProfit ? C.mint : C.dn;

    ctx.beginPath();
    for (var pi = 0; pi <= tracePts; pi++) {
      var f = pi / tracePts;
      var tx = lerp(traceStartX, beaconX, f);
      var baseY = lerp(enY, pxY, Math.pow(f, 0.72));
      var damp = Math.sin(f * Math.PI);
      var wave = (Math.sin(f * 13 - t * 2.6) * 5.2 + Math.cos(f * 23 - t * 1.9) * 2.6) * damp * (1 - f * 0.65);
      var ty = clamp(baseY + wave, chY + 14, chY + chH - 14);
      if (pi === 0) ctx.moveTo(tx, ty);
      else ctx.lineTo(tx, ty);
    }
    ctx.strokeStyle = traceCol; ctx.lineWidth = 2.2; ctx.lineJoin = "round"; ctx.stroke();

    ctx.lineTo(beaconX, enY);
    ctx.lineTo(traceStartX, enY);
    ctx.closePath();
    var trGrad = ctx.createLinearGradient(0, Math.min(pxY, enY), 0, Math.max(pxY, enY));
    trGrad.addColorStop(0, inProfit ? "rgba(45,212,167,0.18)" : "rgba(232,135,124,0.03)");
    trGrad.addColorStop(1, inProfit ? "rgba(45,212,167,0.02)" : "rgba(232,135,124,0.18)");
    ctx.fillStyle = trGrad;
    ctx.fill();

    ctx.beginPath(); ctx.moveTo(chX, pxY); ctx.lineTo(chX + chW, pxY);
    ctx.strokeStyle = inProfit ? "rgba(110,231,183,0.34)" : "rgba(232,135,124,0.34)";
    ctx.setLineDash([2, 4]); ctx.lineWidth = 1; ctx.stroke();
    ctx.setLineDash([]);

    var calX = beaconX - 32;
    var pctToTp = Math.abs(sh.tp - sh.price) / Math.max(1e-9, sh.price) * 100;
    var pctToSl = Math.abs(sh.price - sh.sl) / Math.max(1e-9, sh.price) * 100;

    if (pxY - tpY > 24) {
      ctx.strokeStyle = "rgba(45,212,167,0.52)"; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(calX, tpY + 4); ctx.lineTo(calX, pxY - 6);
      ctx.moveTo(calX - 4, tpY + 9); ctx.lineTo(calX, tpY + 4); ctx.lineTo(calX + 4, tpY + 9);
      ctx.stroke();
      ctx.font = "600 9.5px " + FONT_MONO; ctx.textAlign = "right"; ctx.fillStyle = C.up;
      ctx.fillText("ke TP " + pctToTp.toFixed(2) + "%", calX - 7, (tpY + pxY) * 0.5);
    }
    if (slY - pxY > 24) {
      ctx.strokeStyle = sh.trail ? "rgba(245,196,92,0.62)" : "rgba(232,135,124,0.52)"; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(calX, pxY + 6); ctx.lineTo(calX, slY - 4);
      ctx.moveTo(calX - 4, slY - 9); ctx.lineTo(calX, slY - 4); ctx.lineTo(calX + 4, slY - 9);
      ctx.stroke();
      ctx.font = "600 9.5px " + FONT_MONO; ctx.textAlign = "right"; ctx.fillStyle = slCol;
      ctx.fillText("jarak SL " + pctToSl.toFixed(2) + "%", calX - 7, (slY + pxY) * 0.5);
    }

    var bp = (t * 0.9) % 1;
    ctx.beginPath();
    ctx.arc(beaconX, pxY, 7 + bp * 20, 0, Math.PI * 2);
    ctx.strokeStyle = inProfit
      ? "rgba(110,231,183," + ((1 - bp) * 0.6).toFixed(2) + ")"
      : "rgba(232,135,124," + ((1 - bp) * 0.6).toFixed(2) + ")";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.beginPath(); ctx.arc(beaconX, pxY, 7, 0, Math.PI * 2);
    ctx.fillStyle = "#08120E"; ctx.fill();
    ctx.strokeStyle = traceCol; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(beaconX, pxY, 3.3, 0, Math.PI * 2);
    ctx.fillStyle = "#FFFFFF"; ctx.fill();

    ctx.restore();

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

    var liveLabel = "KINI " + fmtPx(sh.price) + (sh.rNow != null ? "  " + (sh.rNow >= 0 ? "+" : "") + sh.rNow.toFixed(2) + "R" : "");
    drawPill(ctx, beaconX + 14, clamp(pxY, tpY + 26, slY - 26), liveLabel, {
      align: "left", h: 22, padX: 9, font: "700 10px " + FONT_MONO,
      dot: traceCol, bg: "rgba(7,14,11,0.96)", border: traceCol, color: C.fg
    });

    drawPill(ctx, chX + 12, chY + 20, sh.sym + " · " + sh.dir.toUpperCase() + (sh.kanal ? " · " + sh.kanal : ""), {
      align: "left", h: 21, padX: 9, font: "700 10px " + FONT_MONO,
      dot: isLong ? C.up : C.dn, bg: "rgba(7,13,10,0.92)",
      border: isLong ? "rgba(45,212,167,0.45)" : "rgba(232,135,124,0.45)", color: C.fg
    });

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
        dot: sh.live ? C.up : C.amber, bg: "rgba(7,13,10,0.95)",
        border: sh.live ? C.up : C.amber, color: sh.live ? C.up : C.amber
      });

      iy += 28;
      ctx.font = "600 9.5px " + FONT_MONO; ctx.fillStyle = C.fg3;
      ctx.fillText("PROGRES SL → TP", pxBox + 14, iy);
      ctx.textAlign = "right"; ctx.fillStyle = inProfit ? C.up : C.dn;
      ctx.fillText(progPct + "%", pxBox + sideW - 14, iy);

      iy += 12;
      var pbW = sideW - 28;
      rrect(ctx, pxBox + 14, iy, pbW, 7, 3.5);
      ctx.fillStyle = "rgba(255,255,255,0.07)"; ctx.fill();
      rrect(ctx, pxBox + 14, iy, Math.max(4, pbW * clamp(pxN, 0, 1)), 7, 3.5);
      ctx.fillStyle = inProfit ? C.up : C.dn; ctx.fill();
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
        ctx.beginPath(); ctx.moveTo(pxBox + 14, iy - 10); ctx.lineTo(pxBox + sideW - 14, iy - 10); ctx.stroke();
        ctx.font = "500 9.5px " + FONT_MONO; ctx.textAlign = "left"; ctx.fillStyle = C.fg3;
        ctx.fillText(rows[r2][0], pxBox + 14, iy + 5);
        ctx.font = "700 10.5px " + FONT_MONO; ctx.textAlign = "right"; ctx.fillStyle = rows[r2][2];
        ctx.fillText(rows[r2][1], pxBox + sideW - 14, iy + 5);
        iy += 31;
      }
    } else {
      var stripY2 = chY + chH + 10;
      rrect(ctx, chX, stripY2, chW, 64, 8);
      ctx.fillStyle = "rgba(8,15,12,0.90)"; ctx.fill();
      ctx.strokeStyle = "rgba(110,231,183,0.22)"; ctx.stroke();
      ctx.font = "600 10px " + FONT_MONO; ctx.textAlign = "left"; ctx.fillStyle = C.fg;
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
    var h = Math.max(360, Math.round(S.stage.clientHeight || 540));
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
    if (S.view === "solar") renderSolar(ctx, S.w, S.h, dt, S.t);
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
    seedSpace();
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

  window.QKUK_BOT_BUS = window.QKUK_BOT_BUS || (function () {
    var listeners = [];
    var bus = {
      mode: "live",
      focusSym: null,
      focusDir: null,
      setMode: function (m, source) {
        bus.mode = m || "live";
        listeners.forEach(function (fn) {
          try { fn({ type: "mode", mode: bus.mode, source: source || "ui" }); } catch (e) {}
        });
      },
      focusCoin: function (sym, dir, source) {
        var clean = String(sym || "").toUpperCase().replace("USDT", "");
        bus.focusSym = clean || null;
        bus.focusDir = dir || null;
        listeners.forEach(function (fn) {
          try { fn({ type: "focus", sym: bus.focusSym, dir: bus.focusDir, source: source || "ui" }); } catch (e) {}
        });
      },
      subscribe: function (fn) {
        if (typeof fn === "function") listeners.push(fn);
      }
    };
    return bus;
  })();

  window.QKUK_BOT_BUS.subscribe(function (ev) {
    if (ev.source === "agent3d") return;
    if (ev.type === "mode") {
      setPreviewMode(ev.mode, true);
    } else if (ev.type === "focus" && ev.sym) {
      S.previewCoin = ev.sym;
      if (S.previewMode === "eksekusi") {
        triggerExecSequence(ev.sym, ev.dir || "short");
      }
      refreshFooter();
      if (S.paused) renderFrame(0.016);
    }
  });

  window.QKUK3D = {
    update: function (B) {
      if (!ensureInit()) return;
      parseLiveState(B);
      S.state.usdtdMacro = (B && B.usdtd_macro) || {};
      refreshSubBar();
      refreshFooter();
      resize();
      if (S.paused) renderFrame(0.016);
    },
    setView: setView,
    setPreviewMode: setPreviewMode,
    triggerExecSequence: triggerExecSequence,
    getExecSeqState: function () {
      return S.execSeq ? { sym: S.execSeq.sym, dir: S.execSeq.dir, life: S.execSeq.life } : null;
    },
    resize: resize,
    galaxy: { setActive: function () {}, setData: function () {}, setQuery: function () {} }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { ensureInit(); });
  } else {
    ensureInit();
  }
})();
