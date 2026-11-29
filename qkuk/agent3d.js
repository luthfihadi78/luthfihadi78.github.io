/* QKUK Terminal — Full Three.js 3D Visualization Suite
   5 fitur real-time berbasis data.json (dengan fallback 2D & hemat GPU):
     1. NEURAL  — 12-Agent Neural Stage + telemetri paket + laser koin fokus
     2. DEBAT   — 3D Live Debate Arena (Bull vs Bear clash → prisma Trader)
     3. EQUITY  — 3D Interactive Equity Terrain / Ribbon + burst TP/SL
     4. SHIELD  — 3D Position Shield (terowongan SL / Entry / TP + trail)
     5. WEATHER — 3D Regime Atmospheric Field (shader GLSL latar belakang)
     +  GALAXY  — 3D Altcoin Galaxy (toggle di seksi #bubbles, klik → TV) */
(function () {
  "use strict";

  var AGENTS = [
    { id: "technical",      nama: "TECHNICAL",  ring: 0, slot: 0, peran: "skor QKUK & lantai arah" },
    { id: "microstructure", nama: "MICRO",      ring: 0, slot: 1, peran: "footprint / CVD / OI" },
    { id: "regime",         nama: "REGIME",     ring: 0, slot: 2, peran: "skor regime 0–100" },
    { id: "memory",         nama: "MEMORY",     ring: 0, slot: 3, peran: "histori trade serupa" },
    { id: "fade",           nama: "FADE",       ring: 0, slot: 4, peran: "deteksi crowding" },
    { id: "structure",      nama: "STRUCTURE",  ring: 0, slot: 5, peran: "OB / FVG / iFVG / S-R" },
    { id: "trader",         nama: "ENTRY AI",   ring: 1, slot: 0, peran: "setuju / tolak / tunggu" },
    { id: "posisi_ai",      nama: "POSISI AI",  ring: 1, slot: 1, peran: "trail / SL / tahan" },
    { id: "btc_agent",      nama: "BTC MON",    ring: 1, slot: 2, peran: "bias BTC 5m–4h" },
    { id: "timemachine",    nama: "TM v3",      ring: 1, slot: 3, peran: "replay 5m + biaya 0,20%" },
    { id: "riset",          nama: "RISET",      ring: 1, slot: 4, peran: "audit harian & OOS 30%" },
    { id: "broker",         nama: "BROKER",     ring: 1, slot: 5, peran: "eksekusi Binance CROSSED" }
  ];

  var VIEW_TABS = [
    { id: "neural", lbl: "Neural 12",   hint: "Pergerakan 12 agent & aliran paket data" },
    { id: "debat",  lbl: "Debat Arena", hint: "Benturan Bull vs Bear → prisma Trader" },
    { id: "equity", lbl: "Equity 3D",   hint: "Pita 3D kurva equity + burst TP/SL" },
    { id: "shield", lbl: "Shield SL/TP", hint: "Terowongan 3D posisi SL / Entry / TP" }
  ];

  var PAL = {
    bg: 0x070b09,
    mint: 0x6ee7b7,
    up: 0x2dd4a7,
    dn: 0xe8877c,
    gold: 0xd8c89a,
    white: 0xeef4f1,
    idle: 0x3b5248,
    line: 0x1e332a
  };

  var REDUCED = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  function el(tag, cls, txt) {
    var d = document.createElement(tag);
    if (cls) d.className = cls;
    if (txt != null) d.textContent = txt;
    return d;
  }

  function statusHex(st) {
    if (st === "up") return PAL.up;
    if (st === "dn") return PAL.dn;
    if (st === "warn") return PAL.gold;
    if (st === "active") return PAL.mint;
    return PAL.idle;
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

  /* ═══════════════════════════════════════════════════════════════════════════
     1. AMBIENT 3D REGIME WEATHER (Feature #5 — GPU Shader Background)
     ═══════════════════════════════════════════════════════════════════════════ */
  var W = {
    inited: false,
    enabled: !REDUCED,
    renderer: null,
    scene: null,
    camera: null,
    shaderMat: null,
    particles: null,
    vel: null,
    raf: 0,
    last: 0,
    t: 0,
    regimeSkor: 50,
    regimeMode: 0 /* -1 RISK_OFF, 0 NEUTRAL, 1 RISK_ON */
  };

  function initWeather() {
    if (W.inited || !window.THREE) return;
    W.inited = true;
    var T = window.THREE;
    var cv = document.getElementById("bg-regime-3d");
    if (!cv) {
      cv = el("canvas", "bg-regime-3d");
      cv.id = "bg-regime-3d";
      cv.setAttribute("aria-hidden", "true");
      document.body.insertBefore(cv, document.body.firstChild);
    }
    try {
      W.renderer = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: false, powerPreference: "low-power" });
    } catch (e) {
      cv.style.display = "none";
      return;
    }
    W.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    W.scene = new T.Scene();
    W.camera = new T.PerspectiveCamera(50, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 60);
    W.camera.position.set(0, 0, 12);

    /* Lightweight procedural GLSL atmospheric fog + flowing horizon field */
    W.shaderMat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uMode: { value: 0.0 },
        uColA: { value: new T.Color(PAL.mint) },
        uColB: { value: new T.Color(PAL.bg) }
      },
      vertexShader: [
        "varying vec2 vUv;",
        "void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }"
      ].join("\n"),
      fragmentShader: [
        "uniform float uTime;",
        "uniform float uMode;",
        "uniform vec3 uColA;",
        "uniform vec3 uColB;",
        "varying vec2 vUv;",
        "void main(){",
        "  vec2 uv = vUv;",
        "  float dir = uMode < -0.2 ? 1.0 : (uMode > 0.2 ? -1.0 : 0.25);",
        "  float wave1 = sin(uv.x * 7.0 + uTime * 0.45) * 0.5 + 0.5;",
        "  float wave2 = cos((uv.y * 5.0 + uTime * 0.35 * dir) + uv.x * 2.5) * 0.5 + 0.5;",
        "  float glow = smoothstep(0.15, 0.95, wave1 * wave2) * (1.0 - abs(uv.x - 0.5) * 1.4);",
        "  float horizon = exp(-abs(uv.y - 0.18) * 4.5) * 0.22;",
        "  float alpha = clamp(glow * 0.08 + horizon * 0.35, 0.0, 0.18);",
        "  gl_FragColor = vec4(mix(uColB, uColA, 0.85), alpha);",
        "}"
      ].join("\n")
    });
    var bgPlane = new T.Mesh(new T.PlaneGeometry(36, 22), W.shaderMat);
    bgPlane.position.z = -6;
    W.scene.add(bgPlane);

    /* Atmospheric regime particles */
    var n = 120;
    var pos = new Float32Array(n * 3);
    W.vel = new Float32Array(n);
    for (var i = 0; i < n; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 24;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 14;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 8 - 2;
      W.vel[i] = 0.4 + Math.random() * 0.9;
    }
    var pGeo = new T.BufferGeometry();
    pGeo.setAttribute("position", new T.BufferAttribute(pos, 3));
    W.particles = new T.Points(pGeo, new T.PointsMaterial({
      color: PAL.mint, size: 0.08, transparent: true, opacity: 0.32
    }));
    W.scene.add(W.particles);

    function resizeW() {
      if (!W.renderer) return;
      W.renderer.setSize(window.innerWidth, window.innerHeight, false);
      W.camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
      W.camera.updateProjectionMatrix();
    }
    resizeW();
    window.addEventListener("resize", resizeW);
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden && W.enabled && !W.raf) { W.last = 0; W.raf = requestAnimationFrame(loopWeather); }
    });
    if (W.enabled) W.raf = requestAnimationFrame(loopWeather);
  }

  function updateWeatherState(skor, label) {
    if (!W.inited) initWeather();
    W.regimeSkor = Number(skor);
    var lb = String(label || "").toUpperCase();
    W.regimeMode = (lb.indexOf("OFF") >= 0 || lb === "PANIK" || skor < 40) ? -1
      : (lb.indexOf("ON") >= 0 || skor >= 65) ? 1 : 0;
    if (W.shaderMat && W.particles) {
      var col = W.regimeMode < 0 ? PAL.dn : W.regimeMode > 0 ? PAL.up : PAL.gold;
      W.shaderMat.uniforms.uColA.value.setHex(col);
      W.shaderMat.uniforms.uMode.value = W.regimeMode;
      W.particles.material.color.setHex(col);
    }
  }

  function setWeatherEnabled(on) {
    W.enabled = !!on;
    var cv = document.getElementById("bg-regime-3d");
    if (cv) cv.style.opacity = W.enabled ? "0.75" : "0";
    if (W.enabled && W.renderer && !W.raf) {
      W.last = 0;
      W.raf = requestAnimationFrame(loopWeather);
    }
  }

  function loopWeather(now) {
    if (!W.enabled || document.hidden || !W.renderer) { W.raf = 0; return; }
    if (W.last && now - W.last < 32) { W.raf = requestAnimationFrame(loopWeather); return; }
    var dt = W.last ? Math.min(0.06, (now - W.last) / 1000) : 0.033;
    W.last = now;
    W.t += dt;
    W.shaderMat.uniforms.uTime.value = W.t;
    var arr = W.particles.geometry.attributes.position.array;
    var vyDir = W.regimeMode < 0 ? -1.4 : W.regimeMode > 0 ? 0.95 : 0.15;
    for (var i = 0; i < W.vel.length; i++) {
      var idx = i * 3;
      arr[idx + 1] += vyDir * W.vel[i] * dt;
      arr[idx] += Math.sin(W.t * 0.4 + i) * 0.08 * dt;
      if (arr[idx + 1] > 7.2) arr[idx + 1] = -7.2;
      if (arr[idx + 1] < -7.2) arr[idx + 1] = 7.2;
    }
    W.particles.geometry.attributes.position.needsUpdate = true;
    W.renderer.render(W.scene, W.camera);
    W.raf = requestAnimationFrame(loopWeather);
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     2. UNIFIED 4-MODE 3D COMMAND DECK (#bot-agent-3d)
     ═══════════════════════════════════════════════════════════════════════════ */
  var S = {
    inited: false,
    mode3d: false,
    view: "neural",
    host: null,
    stage: null,
    canvas: null,
    lblWrap: null,
    foot: null,
    badge: null,
    subBar: null,
    selectedAgent: null,
    selectedShieldIdx: 0,
    autoOrbit: true,
    paused: REDUCED,
    visible: true,
    raf: 0,
    lastT: 0,
    clock: 0,
    theta: 0.45,
    phi: 1.06,
    targetTheta: 0.45,
    targetPhi: 1.06,
    radius: 12.2,
    dragging: false,
    dragX: 0,
    dragY: 0,
    pointerNdc: { x: 0, y: 0, inside: false },
    state: {
      mode: "live",
      margin: "CROSSED",
      leverage: 50,
      equity: 30,
      modal: 30,
      delta: 0,
      dompetUsdt: null,
      notionalUsd: 0,
      efektifX: 0,
      regimeLabel: "NEUTRAL",
      regimeSkor: 50,
      focusSym: "",
      focusTahap: "idle",
      focusAktif: false,
      focusNote: "menunggu siklus agent…",
      openCount: 0,
      queueCount: 0,
      agentStatus: {},
      agentDetail: {},
      coins: [],
      debate: { sym: "—", bullScore: 1, bearScore: 1, bullClaims: [], bearClaims: [], verdict: "TUNGGU", yakin: 0, note: "" },
      eqPoints: [],
      eqTrades: [],
      shields: []
    },
    renderer: null,
    scene: null,
    camera: null,
    raycaster: null,
    groups: {},
    /* neural handles */
    coreWire: null,
    coreSolid: null,
    gyroA: null,
    gyroB: null,
    radarArm: null,
    agentMeshes: {},
    agentCurves: {},
    agentLines: {},
    packets: [],
    coinGroup: null,
    coinNodes: [],
    laserLine: null,
    laserMat: null,
    ambientStars: null,
    /* debate handles */
    debBullPillar: null,
    debBearPillar: null,
    debPrism: null,
    debCage: null,
    debRing: null,
    debSparks: [],
    debLabelEls: {},
    /* equity 3d handles */
    eqGroup: null,
    eqHoverMesh: null,
    eqHoverOrb: null,
    eqBursts: [],
    eqLabelEls: [],
    /* shield 3d handles */
    shGroup: null,
    shPriceOrb: null,
    shOrbRing: null,
    shSlPlane: null,
    shTpPlane: null,
    shEntryPlane: null,
    shTrailBeam: null,
    shLabelEls: {},
    /* neural labels */
    agentLabelEls: {},
    coinLabelEls: [],
    ctx2d: null
  };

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
    updateWeatherState(st.regimeSkor, st.regimeLabel);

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

    /* Build Live Debate Arena payload from latest candidate / agent_log */
    var debK = kands[0] || null;
    if (st.focusSym && kands.length) {
      kands.forEach(function (k) { if (String(k.sym || "").toUpperCase() === st.focusSym) debK = k; });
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
        var txt = (c.analis || "analis") + ": " + String(c.ringkas || c.pesan || ar).slice(0, 48);
        var isBull = ar === "long" || ar === "naik" || (ar === "dukung" && dirK === "long") || (ar === "lawan" && dirK === "short");
        var isBear = ar === "short" || ar === "turun" || (ar === "dukung" && dirK === "short") || (ar === "lawan" && dirK === "long");
        if (isBull) { bullScore += w; bullClaims.push(txt); }
        else if (isBear) { bearScore += w; bearClaims.push(txt); }
      });
      var llm = debK.llm || {};
      var aksi = String(llm.aksi || "").toLowerCase();
      debVerdict = aksi === "setuju" || aksi === "kecilkan" ? "SETUJU"
        : aksi === "tolak" ? "TOLAK" : "TUNGGU";
      debYakin = Number(llm.keyakinan || 0);
      debNote = llm.alasan || debK.alasan || "";
    } else {
      /* Fallback to BTC agent + regime + queue count so arena always reflects real market */
      var btc = B.btc_agent || {};
      var bTxt = String(btc.arah || btc.ringkas || "").toLowerCase();
      if (bTxt.indexOf("bear") >= 0 || bTxt.indexOf("turun") >= 0) {
        bearScore += 2.2; bearClaims.push("BTC MON: " + (btc.ringkas || "bearish").slice(0, 46));
      } else if (bTxt.indexOf("bull") >= 0 || bTxt.indexOf("naik") >= 0) {
        bullScore += 2.2; bullClaims.push("BTC MON: " + (btc.ringkas || "bullish").slice(0, 46));
      }
      if (st.regimeSkor < 45) {
        bearScore += 1.8; bearClaims.push("REGIME: " + st.regimeLabel + " " + st.regimeSkor + "/100");
      } else if (st.regimeSkor > 58) {
        bullScore += 1.8; bullClaims.push("REGIME: " + st.regimeLabel + " " + st.regimeSkor + "/100");
      } else {
        bullScore += 1.0; bearScore += 1.0;
      }
      debNote = "Regime " + st.regimeLabel + " (" + st.regimeSkor + "/100) · " + (btc.ringkas || "menunggu debat kandidat berikutnya");
    }
    st.debate = {
      sym: debSym,
      bullScore: Math.max(0.4, bullScore),
      bearScore: Math.max(0.4, bearScore),
      bullClaims: bullClaims,
      bearClaims: bearClaims,
      verdict: debVerdict,
      yakin: debYakin,
      note: String(debNote).slice(0, 120)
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
        det = st.regimeLabel + " (" + st.regimeSkor + "/100)";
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

    /* Coins for Neural ring */
    var coins = [], seen = {};
    open.forEach(function (p) {
      var sym = String(p.sym || "").toUpperCase();
      if (!sym || seen[sym]) return;
      seen[sym] = 1;
      coins.push({ sym: sym.replace("USDT", ""), full: sym, kind: "open", dir: String(p.dir || "").toLowerCase(), pnl: p.upnl_usd != null ? Number(p.upnl_usd) : null });
    });
    if (st.focusSym && !seen[st.focusSym]) {
      seen[st.focusSym] = 1;
      coins.push({ sym: st.focusSym.replace("USDT", ""), full: st.focusSym, kind: "focus", dir: String(F.dir || "").toLowerCase(), pnl: null });
    }
    queue.forEach(function (q) {
      if (coins.length >= 6) return;
      var sym = String(q.sym || "").toUpperCase();
      if (!sym || seen[sym]) return;
      seen[sym] = 1;
      coins.push({ sym: sym.replace("USDT", ""), full: sym, kind: "queue", dir: String(q.dir || "").toLowerCase(), pnl: null });
    });
    st.coins = coins.slice(0, 6);

    /* Equity 3D terrain points & trade markers */
    st.eqPoints = ((B.equity_hist || {}).titik || []).slice(-120);
    st.eqTrades = (B.tutup_titik || []).slice(-30);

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
          live: true, kanal: String(p.kanal || "").toUpperCase()
        });
      }
    });
    if (!shields.length) {
      queue.slice(0, 4).forEach(function (q) {
        var en = Number(q.entry), sl = Number(q.sl), tp = Number(q.tp);
        var px = Number((q.candle && q.candle.harga != null) ? q.candle.harga : q.entry);
        if (isFinite(en) && isFinite(sl) && isFinite(tp) && en > 0) {
          shields.push({
            sym: String(q.sym || "").replace("USDT", ""),
            dir: String(q.dir || "long").toLowerCase(),
            entry: en, sl: sl, slAwal: sl, tp: tp, price: isFinite(px) ? px : en,
            trail: false, upnl: null, rNow: null,
            live: false, kanal: String(q.kanal || "").toUpperCase()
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
        st.focusNote = "memantau " + st.queueCount + " kandidat antrean · regime " + st.regimeLabel + " (" + st.regimeSkor + "/100)";
      } else {
        st.focusNote = "siaga penuh (" + st.mode.toUpperCase() + " · " + st.margin + ") · regime " + st.regimeLabel + " (" + st.regimeSkor + "/100)";
      }
    }
  }

  function setView(v) {
    S.view = v;
    Object.keys(S.groups).forEach(function (k) {
      if (S.groups[k]) S.groups[k].visible = (k === v);
    });
    if (S.host) {
      Array.prototype.forEach.call(S.host.querySelectorAll(".a3d-tab"), function (b) {
        var on = b.getAttribute("data-v") === v;
        b.className = "a3d-tab" + (on ? " on" : "");
        b.setAttribute("aria-selected", on ? "true" : "false");
      });
    }
    /* Show only labels belonging to active view */
    if (S.lblWrap) {
      Array.prototype.forEach.call(S.lblWrap.children, function (c) {
        var gv = c.getAttribute("data-view") || "neural";
        c.style.display = (gv === v) ? "" : "none";
      });
    }
    /* Tune default camera framing per 3D view */
    if (v === "neural") { S.targetTheta = 0.45; S.targetPhi = 1.06; S.radius = 12.2; }
    else if (v === "debat") { S.targetTheta = Math.PI * 0.5; S.targetPhi = 1.24; S.radius = 11.4; }
    else if (v === "equity") { S.targetTheta = 0.72; S.targetPhi = 1.04; S.radius = 12.0; }
    else if (v === "shield") { S.targetTheta = 0.62; S.targetPhi = 1.22; S.radius = 10.2; }
    refreshSubBar();
    refreshFooter();
    if (S.paused && S.mode3d) stepThree(0.016);
  }

  function buildDOM(host) {
    host.innerHTML = "";
    S.host = host;

    var head = el("div", "bot-eq-h a3d-head");
    var left = el("span", "a3d-title");
    left.appendChild(el("i", "a3d-dot"));
    left.appendChild(document.createTextNode("3D Command Deck · Three.js Live"));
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

    var bWeather = el("button", "a3d-btn" + (W.enabled ? " on" : ""), "atmosfer");
    bWeather.type = "button";
    bWeather.title = "Hidupkan/matikan latar shader GLSL Regime Weather";
    bWeather.setAttribute("aria-pressed", W.enabled ? "true" : "false");
    bWeather.addEventListener("click", function () {
      setWeatherEnabled(!W.enabled);
      bWeather.className = "a3d-btn" + (W.enabled ? " on" : "");
      bWeather.setAttribute("aria-pressed", W.enabled ? "true" : "false");
    });

    var bOrbit = el("button", "a3d-btn on", "orbit");
    bOrbit.type = "button";
    bOrbit.setAttribute("aria-pressed", "true");
    bOrbit.addEventListener("click", function () {
      S.autoOrbit = !S.autoOrbit;
      bOrbit.className = "a3d-btn" + (S.autoOrbit ? " on" : "");
      bOrbit.setAttribute("aria-pressed", S.autoOrbit ? "true" : "false");
    });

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
      setView(S.view);
    });

    right.appendChild(bWeather);
    right.appendChild(bOrbit);
    right.appendChild(bPause);
    right.appendChild(bReset);
    head.appendChild(right);
    host.appendChild(head);

    var stage = el("div", "a3d-stage");
    stage.setAttribute("role", "img");
    stage.setAttribute("aria-label", "Visualisasi 3D Three.js interaktif untuk agent harness, debat, equity, dan shield SL/TP");
    var canvas = el("canvas", "a3d-canvas");
    stage.appendChild(canvas);
    var lblWrap = el("div", "a3d-labels");
    lblWrap.setAttribute("aria-hidden", "true");
    stage.appendChild(lblWrap);

    var hudTL = el("div", "a3d-hud tl", "LIVE · DRAG UNTUK PUTAR 3D");
    hudTL.id = "a3d-hud-tl";
    stage.appendChild(hudTL);

    var hudBR = el("div", "a3d-hud br", "—");
    hudBR.id = "a3d-hud-br";
    stage.appendChild(hudBR);

    host.appendChild(stage);
    S.stage = stage;
    S.canvas = canvas;
    S.lblWrap = lblWrap;

    S.subBar = el("div", "a3d-chips");
    host.appendChild(S.subBar);

    S.foot = el("div", "a3d-foot", "memuat telemetri 3D…");
    host.appendChild(S.foot);

    /* Pointer orbit + hover raycast tracking */
    stage.addEventListener("pointerdown", function (e) {
      S.dragging = true;
      S.dragX = e.clientX;
      S.dragY = e.clientY;
      try { stage.setPointerCapture(e.pointerId); } catch (_) {}
    });
    stage.addEventListener("pointermove", function (e) {
      var rect = stage.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        S.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        S.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        S.pointerNdc.inside = true;
      }
      if (!S.dragging) return;
      var dx = e.clientX - S.dragX;
      var dy = e.clientY - S.dragY;
      S.dragX = e.clientX;
      S.dragY = e.clientY;
      S.targetTheta -= dx * 0.008;
      S.targetPhi = Math.max(0.42, Math.min(1.42, S.targetPhi - dy * 0.006));
    });
    function endDrag() { S.dragging = false; }
    stage.addEventListener("pointerup", endDrag);
    stage.addEventListener("pointercancel", endDrag);
    stage.addEventListener("pointerleave", function () { S.pointerNdc.inside = false; S.dragging = false; });
  }

  function makeLbl(view, cls, txt) {
    var lb = el("div", "a3d-lbl " + (cls || ""), txt);
    lb.setAttribute("data-view", view);
    lb.style.display = (S.view === view) ? "" : "none";
    S.lblWrap.appendChild(lb);
    return lb;
  }

  function initThree() {
    var T = window.THREE;
    if (!T || !S.canvas || !S.stage) return false;
    var renderer;
    try {
      renderer = new T.WebGLRenderer({ canvas: S.canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch (e) {
      return false;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    var w = S.stage.clientWidth || 720, h = S.stage.clientHeight || 350;
    renderer.setSize(w, h, false);

    var scene = new T.Scene();
    var camera = new T.PerspectiveCamera(42, w / h, 0.1, 100);
    S.renderer = renderer;
    S.scene = scene;
    S.camera = camera;
    S.raycaster = new T.Raycaster();

    scene.add(new T.AmbientLight(0xb2dfcd, 0.78));
    var l1 = new T.PointLight(PAL.mint, 2.1, 26); l1.position.set(0, 5, 5); scene.add(l1);
    var l2 = new T.PointLight(PAL.gold, 1.0, 24); l2.position.set(-6, -2, -5); scene.add(l2);
    var l3 = new T.PointLight(PAL.dn, 0.7, 22); l3.position.set(6, 1, -4); scene.add(l3);

    /* Ambient floating dust stars shared across all 4 views */
    var starPos = new Float32Array(110 * 3);
    for (var s = 0; s < 110; s++) {
      var sr = 4.0 + Math.random() * 8.0, sa = Math.random() * Math.PI * 2;
      starPos[s * 3] = Math.cos(sa) * sr;
      starPos[s * 3 + 1] = (Math.random() - 0.5) * 5.2;
      starPos[s * 3 + 2] = Math.sin(sa) * sr;
    }
    var starGeo = new T.BufferGeometry();
    starGeo.setAttribute("position", new T.BufferAttribute(starPos, 3));
    S.ambientStars = new T.Points(starGeo, new T.PointsMaterial({ color: PAL.mint, size: 0.06, transparent: true, opacity: 0.3 }));
    scene.add(S.ambientStars);

    /* Create 4 view groups */
    VIEW_TABS.forEach(function (vt) {
      var g = new T.Group();
      g.visible = (vt.id === S.view);
      scene.add(g);
      S.groups[vt.id] = g;
    });

    buildNeuralScene(T, S.groups.neural);
    buildDebateScene(T, S.groups.debat);
    buildEquityScene(T, S.groups.equity);
    buildShieldScene(T, S.groups.shield);

    return true;
  }

  /* ── VIEW 1: NEURAL 12-AGENT STAGE ── */
  function buildNeuralScene(T, g) {
    [2.05, 3.35, 5.15, 6.45].forEach(function (r, idx) {
      var pts = [];
      for (var i = 0; i <= 72; i++) {
        var a = (i / 72) * Math.PI * 2;
        pts.push(new T.Vector3(Math.cos(a) * r, -1.15, Math.sin(a) * r));
      }
      g.add(new T.Line(new T.BufferGeometry().setFromPoints(pts),
        new T.LineBasicMaterial({ color: idx === 0 ? PAL.mint : PAL.line, transparent: true, opacity: idx === 0 ? 0.35 : 0.45 })));
    });
    var armGeo = new T.BufferGeometry().setFromPoints([new T.Vector3(0, -1.12, 0), new T.Vector3(6.45, -1.12, 0)]);
    S.radarArm = new T.Line(armGeo, new T.LineBasicMaterial({ color: PAL.mint, transparent: true, opacity: 0.45 }));
    g.add(S.radarArm);

    S.coreWire = new T.Mesh(new T.IcosahedronGeometry(1.16, 1),
      new T.MeshBasicMaterial({ color: PAL.mint, wireframe: true, transparent: true, opacity: 0.58 }));
    S.coreSolid = new T.Mesh(new T.IcosahedronGeometry(0.68, 0),
      new T.MeshStandardMaterial({ color: PAL.up, emissive: PAL.up, emissiveIntensity: 0.55, roughness: 0.25, metalness: 0.65, transparent: true, opacity: 0.9 }));
    S.gyroA = new T.Mesh(new T.TorusGeometry(1.52, 0.022, 8, 64),
      new T.MeshBasicMaterial({ color: PAL.mint, transparent: true, opacity: 0.42 }));
    S.gyroA.rotation.x = Math.PI * 0.34;
    S.gyroB = new T.Mesh(new T.TorusGeometry(1.76, 0.018, 8, 64),
      new T.MeshBasicMaterial({ color: PAL.gold, transparent: true, opacity: 0.28 }));
    S.gyroB.rotation.x = -Math.PI * 0.28; S.gyroB.rotation.y = Math.PI * 0.25;
    g.add(S.coreWire, S.coreSolid, S.gyroA, S.gyroB);

    var geoIn = new T.OctahedronGeometry(0.28, 0), geoOut = new T.DodecahedronGeometry(0.32, 0);
    var haloGeo = new T.RingGeometry(0.38, 0.44, 24);
    AGENTS.forEach(function (ag) {
      var isOut = ag.ring === 1;
      var r = isOut ? 5.15 : 3.25;
      var ang = (ag.slot / 6) * Math.PI * 2 + (isOut ? Math.PI / 6 : 0);
      var pos = new T.Vector3(Math.cos(ang) * r, isOut ? -0.25 : 0.62, Math.sin(ang) * r);
      var mesh = new T.Mesh(isOut ? geoOut : geoIn, new T.MeshStandardMaterial({
        color: PAL.mint, emissive: PAL.mint, emissiveIntensity: 0.45, roughness: 0.3, metalness: 0.55
      }));
      mesh.position.copy(pos);
      var halo = new T.Mesh(haloGeo, new T.MeshBasicMaterial({ color: PAL.mint, side: T.DoubleSide, transparent: true, opacity: 0.35 }));
      halo.rotation.x = Math.PI / 2;
      mesh.add(halo);
      mesh.userData = { ag: ag, basePos: pos.clone(), phase: ang, halo: halo };
      g.add(mesh);
      S.agentMeshes[ag.id] = mesh;

      var mid = pos.clone().multiplyScalar(0.52); mid.y += isOut ? 0.95 : 0.72;
      var curve = new T.QuadraticBezierCurve3(pos.clone(), mid, new T.Vector3(0, 0.05, 0));
      var line = new T.Line(new T.BufferGeometry().setFromPoints(curve.getPoints(22)),
        new T.LineBasicMaterial({ color: PAL.mint, transparent: true, opacity: 0.24 }));
      g.add(line);
      S.agentCurves[ag.id] = curve;
      S.agentLines[ag.id] = line;
      S.agentLabelEls[ag.id] = makeLbl("neural", "", ag.nama);
    });

    var pktGeo = new T.SphereGeometry(0.085, 8, 8);
    for (var p = 0; p < 30; p++) {
      var ag0 = AGENTS[p % AGENTS.length];
      var pm = new T.Mesh(pktGeo, new T.MeshBasicMaterial({ color: PAL.mint, transparent: true, opacity: 0.9 }));
      g.add(pm);
      S.packets.push({ mesh: pm, agId: ag0.id, t: p / 30, speed: 0.22 + (p % 5) * 0.06, dir: (ag0.id === "broker" || ag0.id === "posisi_ai") ? -1 : 1 });
    }

    S.coinGroup = new T.Group();
    g.add(S.coinGroup);
    S.laserMat = new T.LineBasicMaterial({ color: PAL.gold, transparent: true, opacity: 0.0 });
    S.laserLine = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]), S.laserMat);
    g.add(S.laserLine);
  }

  /* ── VIEW 2: 3D LIVE DEBATE ARENA (Feature #1 — Bull vs Bear Clash) ── */
  function buildDebateScene(T, g) {
    /* Arena floor ring */
    var fPts = [];
    for (var i = 0; i <= 64; i++) {
      var a = (i / 64) * Math.PI * 2;
      fPts.push(new T.Vector3(Math.cos(a) * 5.2, -1.7, Math.sin(a) * 5.2));
    }
    g.add(new T.Line(new T.BufferGeometry().setFromPoints(fPts),
      new T.LineBasicMaterial({ color: PAL.line, transparent: true, opacity: 0.55 })));

    /* Left BULL Pillar (Emerald) */
    S.debBullPillar = new T.Mesh(
      new T.CylinderGeometry(0.55, 0.85, 2.8, 6),
      new T.MeshStandardMaterial({ color: PAL.up, emissive: PAL.up, emissiveIntensity: 0.5, roughness: 0.25, metalness: 0.6, transparent: true, opacity: 0.88 })
    );
    S.debBullPillar.position.set(-4.1, -0.3, 0);
    g.add(S.debBullPillar);

    /* Right BEAR Pillar (Coral Red) */
    S.debBearPillar = new T.Mesh(
      new T.CylinderGeometry(0.55, 0.85, 2.8, 6),
      new T.MeshStandardMaterial({ color: PAL.dn, emissive: PAL.dn, emissiveIntensity: 0.5, roughness: 0.25, metalness: 0.6, transparent: true, opacity: 0.88 })
    );
    S.debBearPillar.position.set(4.1, -0.3, 0);
    g.add(S.debBearPillar);

    /* Center Suspended TRADER Prism + Wireframe Cage + Energy Clash Ring */
    S.debPrism = new T.Mesh(
      new T.OctahedronGeometry(1.25, 0),
      new T.MeshStandardMaterial({ color: PAL.gold, emissive: PAL.gold, emissiveIntensity: 0.55, roughness: 0.2, metalness: 0.7, transparent: true, opacity: 0.92 })
    );
    S.debPrism.position.set(0, 0.35, 0);
    S.debCage = new T.Mesh(
      new T.OctahedronGeometry(1.62, 0),
      new T.MeshBasicMaterial({ color: PAL.mint, wireframe: true, transparent: true, opacity: 0.42 })
    );
    S.debCage.position.set(0, 0.35, 0);
    S.debRing = new T.Mesh(
      new T.TorusGeometry(1.95, 0.035, 10, 64),
      new T.MeshBasicMaterial({ color: PAL.gold, transparent: true, opacity: 0.5 })
    );
    S.debRing.position.set(0, 0.35, 0);
    S.debRing.rotation.x = Math.PI * 0.45;
    g.add(S.debPrism, S.debCage, S.debRing);

    /* Bull & Bear beam guide rails */
    var bLineL = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(-4.1, 0.5, 0), new T.Vector3(0, 0.35, 0)]),
      new T.LineBasicMaterial({ color: PAL.up, transparent: true, opacity: 0.42 }));
    var bLineR = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(4.1, 0.5, 0), new T.Vector3(0, 0.35, 0)]),
      new T.LineBasicMaterial({ color: PAL.dn, transparent: true, opacity: 0.42 }));
    g.add(bLineL, bLineR);

    /* Clash Spark Packets shooting from both pillars into Trader Prism */
    var sGeo = new T.SphereGeometry(0.11, 8, 8);
    for (var k = 0; k < 28; k++) {
      var side = k % 2 === 0 ? -1 : 1;
      var sm = new T.Mesh(sGeo, new T.MeshBasicMaterial({ color: side < 0 ? PAL.up : PAL.dn, transparent: true, opacity: 0.9 }));
      g.add(sm);
      S.debSparks.push({ mesh: sm, side: side, t: (k / 28), speed: 0.55 + (k % 4) * 0.16, yOff: ((k % 5) - 2) * 0.22, zOff: ((k % 3) - 1) * 0.24 });
    }

    S.debLabelEls.bull = makeLbl("debat", "pos", "BULL");
    S.debLabelEls.bear = makeLbl("debat", "neg", "BEAR");
    S.debLabelEls.trader = makeLbl("debat", "warn sel", "TRADER");
  }

  /* ── VIEW 3: 3D INTERACTIVE EQUITY TERRAIN / RIBBON (Feature #2) ── */
  function buildEquityScene(T, g) {
    /* $30 baseline grid plane */
    var grid = new T.GridHelper(11, 14, PAL.mint, PAL.line);
    grid.position.y = -1.2;
    grid.material.transparent = true;
    grid.material.opacity = 0.28;
    g.add(grid);

    S.eqGroup = new T.Group();
    g.add(S.eqGroup);

    S.eqHoverOrb = new T.Mesh(
      new T.SphereGeometry(0.16, 12, 12),
      new T.MeshBasicMaterial({ color: PAL.white, transparent: true, opacity: 0.0 })
    );
    g.add(S.eqHoverOrb);
  }

  function rebuildEquityTerrain() {
    if (!S.mode3d || !S.eqGroup || !window.THREE) return;
    var T = window.THREE;
    while (S.eqGroup.children.length) {
      var ch = S.eqGroup.children[0];
      S.eqGroup.remove(ch);
      if (ch.geometry) ch.geometry.dispose();
      if (ch.material) ch.material.dispose();
    }
    S.eqLabelEls.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
    S.eqLabelEls = [];
    S.eqBursts = [];
    S.eqHoverMesh = null;

    var st = S.state;
    var modal = st.modal || 30;
    var pts = (st.eqPoints || []).slice();
    /* Pad to >= 8 smooth points on fresh live start so 3D ribbon is immediately visible */
    if (pts.length < 2) {
      var baseVal = st.equity || modal;
      pts = [];
      for (var z = 0; z < 10; z++) {
        pts.push({ t: z === 9 ? "sekarang" : "awal", total: baseVal });
      }
    }
    var vals = pts.map(function (p) { return Number(p.total != null ? p.total : modal); });
    var minV = Math.min.apply(null, vals.concat([modal]));
    var maxV = Math.max.apply(null, vals.concat([modal]));
    var span = Math.max(2.0, maxV - minV);

    var n = pts.length;
    var W3 = 9.6, D3 = 1.4;
    var topVerts = [];
    var ribPos = [];
    var ribIdx = [];
    var yBase = -1.18;

    for (var i = 0; i < n; i++) {
      var u = n > 1 ? (i / (n - 1)) : 0.5;
      var x = (u - 0.5) * W3;
      var y = ((vals[i] - modal) / span) * 2.6 + 0.15;
      topVerts.push(new T.Vector3(x, y, 0));
      /* Front top, back top, front bottom for extruded 3D ribbon curtain */
      ribPos.push(x, y, D3 * 0.5);
      ribPos.push(x, y, -D3 * 0.5);
      ribPos.push(x, yBase, D3 * 0.5);
    }
    for (var j = 0; j < n - 1; j++) {
      var a = j * 3, b = (j + 1) * 3;
      /* Top deck */
      ribIdx.push(a, a + 1, b, a + 1, b + 1, b);
      /* Front luminous curtain */
      ribIdx.push(a, a + 2, b, a + 2, b + 2, b);
    }
    var isUp = vals[vals.length - 1] >= modal;
    var col = isUp ? PAL.up : PAL.dn;

    var rGeo = new T.BufferGeometry();
    rGeo.setAttribute("position", new T.Float32BufferAttribute(ribPos, 3));
    rGeo.setIndex(ribIdx);
    rGeo.computeVertexNormals();
    var rMesh = new T.Mesh(rGeo, new T.MeshStandardMaterial({
      color: col, emissive: col, emissiveIntensity: 0.35, roughness: 0.35, metalness: 0.4,
      side: T.DoubleSide, transparent: true, opacity: 0.48
    }));
    rMesh.userData = { pts: pts, vals: vals, modal: modal, span: span, W3: W3 };
    S.eqGroup.add(rMesh);
    S.eqHoverMesh = rMesh;

    /* Glowing ridge spline along top */
    var ridgeF = topVerts.map(function (v) { return new T.Vector3(v.x, v.y + 0.02, D3 * 0.5); });
    var ridgeB = topVerts.map(function (v) { return new T.Vector3(v.x, v.y + 0.02, -D3 * 0.5); });
    S.eqGroup.add(new T.Line(new T.BufferGeometry().setFromPoints(ridgeF), new T.LineBasicMaterial({ color: isUp ? PAL.mint : PAL.dn })));
    S.eqGroup.add(new T.Line(new T.BufferGeometry().setFromPoints(ridgeB), new T.LineBasicMaterial({ color: col, transparent: true, opacity: 0.55 })));

    /* Baseline horizontal marker line at modal ($30) */
    var yMod = 0.15;
    S.eqGroup.add(new T.Line(
      new T.BufferGeometry().setFromPoints([new T.Vector3(-W3 * 0.52, yMod, D3 * 0.55), new T.Vector3(W3 * 0.52, yMod, D3 * 0.55)]),
      new T.LineBasicMaterial({ color: PAL.gold, transparent: true, opacity: 0.65 })
    ));

    /* Live endpoint orb */
    var lastV = topVerts[topVerts.length - 1];
    var endOrb = new T.Mesh(new T.SphereGeometry(0.18, 12, 12),
      new T.MeshBasicMaterial({ color: isUp ? PAL.mint : PAL.dn }));
    endOrb.position.set(lastV.x, lastV.y, D3 * 0.5);
    S.eqGroup.add(endOrb);

    /* Closed trade burst beacons (+R green spark, -R red shockwave ring) */
    var trades = st.eqTrades || [];
    trades.slice(-10).forEach(function (tr, idx) {
      var uT = (idx + 1) / (Math.min(10, trades.length) + 1);
      var xT = (uT - 0.5) * W3;
      var isWin = Number(tr.r || 0) >= 0;
      var tCol = isWin ? PAL.up : PAL.dn;
      var ring = new T.Mesh(
        new T.RingGeometry(0.12, 0.2, 20),
        new T.MeshBasicMaterial({ color: tCol, side: T.DoubleSide, transparent: true, opacity: 0.85 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(xT, yMod + 0.1, 0);
      S.eqGroup.add(ring);
      S.eqBursts.push({ mesh: ring, phase: idx * 0.7, win: isWin, baseY: yMod + 0.1 });
    });

    var lbBase = makeLbl("equity", "warn", "MODAL $" + modal.toFixed(0));
    lbBase.userDataVec = new T.Vector3(-W3 * 0.5, yMod + 0.25, D3 * 0.55);
    var lbNow = makeLbl("equity", isUp ? "pos sel" : "neg sel", "$" + vals[vals.length - 1].toFixed(2));
    lbNow.userDataVec = new T.Vector3(lastV.x, lastV.y + 0.4, D3 * 0.5);
    S.eqLabelEls.push(lbBase, lbNow);
  }

  /* ── VIEW 4: 3D POSITION SHIELD (Feature #4 — Live SL / Entry / TP Tunnel) ── */
  function buildShieldScene(T, g) {
    S.shGroup = g;
    /* Vertical octagonal glass containment cage */
    var cage = new T.Mesh(
      new T.CylinderGeometry(2.35, 2.35, 5.2, 8, 4, true),
      new T.MeshBasicMaterial({ color: PAL.line, wireframe: true, transparent: true, opacity: 0.35 })
    );
    g.add(cage);

    /* Three glowing force-field planes: TP (+2.2), ENTRY (0.0), SL (-2.2) */
    var discGeo = new T.CircleGeometry(2.25, 32);
    S.shTpPlane = new T.Mesh(discGeo, new T.MeshBasicMaterial({ color: PAL.up, side: T.DoubleSide, transparent: true, opacity: 0.24 }));
    S.shTpPlane.rotation.x = Math.PI / 2; S.shTpPlane.position.y = 2.2;

    S.shEntryPlane = new T.Mesh(discGeo, new T.MeshBasicMaterial({ color: PAL.white, side: T.DoubleSide, transparent: true, opacity: 0.12 }));
    S.shEntryPlane.rotation.x = Math.PI / 2; S.shEntryPlane.position.y = 0.0;

    S.shSlPlane = new T.Mesh(discGeo, new T.MeshBasicMaterial({ color: PAL.dn, side: T.DoubleSide, transparent: true, opacity: 0.26 }));
    S.shSlPlane.rotation.x = Math.PI / 2; S.shSlPlane.position.y = -2.2;

    /* Crisp perimeter rings for each plane */
    function ringAt(y, col) {
      var r = new T.Mesh(new T.TorusGeometry(2.26, 0.028, 8, 48), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.78 }));
      r.rotation.x = Math.PI / 2; r.position.y = y;
      return r;
    }
    S.shTpPlane.userData.ring = ringAt(2.2, PAL.up);
    S.shEntryPlane.userData.ring = ringAt(0.0, PAL.white);
    S.shSlPlane.userData.ring = ringAt(-2.2, PAL.dn);
    g.add(S.shTpPlane, S.shEntryPlane, S.shSlPlane,
      S.shTpPlane.userData.ring, S.shEntryPlane.userData.ring, S.shSlPlane.userData.ring);

    /* Live Price Orb + Shield Orbit Ring */
    S.shPriceOrb = new T.Mesh(
      new T.SphereGeometry(0.36, 20, 20),
      new T.MeshStandardMaterial({ color: PAL.mint, emissive: PAL.mint, emissiveIntensity: 0.75, roughness: 0.2, metalness: 0.6 })
    );
    S.shOrbRing = new T.Mesh(
      new T.TorusGeometry(0.62, 0.025, 8, 36),
      new T.MeshBasicMaterial({ color: PAL.mint, transparent: true, opacity: 0.65 })
    );
    S.shPriceOrb.add(S.shOrbRing);
    g.add(S.shPriceOrb);

    S.shTrailBeam = new T.Line(
      new T.BufferGeometry().setFromPoints([new T.Vector3(0, 0, 0), new T.Vector3(0, 0, 0)]),
      new T.LineBasicMaterial({ color: PAL.mint, transparent: true, opacity: 0.65 })
    );
    g.add(S.shTrailBeam);

    S.shLabelEls.tp = makeLbl("shield", "pos", "TP");
    S.shLabelEls.entry = makeLbl("shield", "", "ENTRY");
    S.shLabelEls.sl = makeLbl("shield", "neg", "SL");
    S.shLabelEls.price = makeLbl("shield", "sel", "HARGA");
  }

  function rebuildCoinBeacons() {
    if (!S.mode3d || !S.coinGroup || !window.THREE) return;
    var T = window.THREE;
    while (S.coinGroup.children.length) {
      var ch = S.coinGroup.children[0];
      S.coinGroup.remove(ch);
      if (ch.geometry) ch.geometry.dispose();
      if (ch.material) ch.material.dispose();
    }
    S.coinLabelEls.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
    S.coinNodes = [];
    S.coinLabelEls = [];

    var coins = S.state.coins || [];
    if (!coins.length) return;
    var cGeo = new T.OctahedronGeometry(0.24, 0);
    coins.forEach(function (c, i) {
      var ang = (i / Math.max(coins.length, 1)) * Math.PI * 2 + 0.35;
      var col = c.kind === "open" ? (c.dir === "short" ? PAL.dn : PAL.up)
        : (c.kind === "focus" ? PAL.gold : PAL.mint);
      var m = new T.Mesh(cGeo, new T.MeshStandardMaterial({
        color: col, emissive: col, emissiveIntensity: c.kind === "queue" ? 0.35 : 0.75, roughness: 0.25, metalness: 0.5
      }));
      m.position.set(Math.cos(ang) * 6.45, 0.35 + (i % 2 ? 0.35 : -0.25), Math.sin(ang) * 6.45);
      m.userData = { coin: c, angle: ang };
      S.coinGroup.add(m);
      S.coinNodes.push(m);
      var tag = c.sym + (c.kind === "open" ? " ●" : c.kind === "focus" ? " ◎" : "");
      var lb = makeLbl("neural", "coin " + (c.kind === "open" ? (c.dir === "short" ? "neg" : "pos") : c.kind === "focus" ? "warn" : "mut"), tag);
      S.coinLabelEls.push(lb);
    });
  }

  function refreshSubBar() {
    if (!S.subBar) return;
    S.subBar.innerHTML = "";
    var st = S.state;
    if (S.view === "neural") {
      AGENTS.forEach(function (ag) {
        var b = el("button", "a3d-chip " + statusCss(st.agentStatus[ag.id] || "idle") + (S.selectedAgent === ag.id ? " sel" : ""), ag.nama);
        b.type = "button";
        b.title = st.agentDetail[ag.id] || ag.peran;
        b.addEventListener("click", function () {
          S.selectedAgent = (S.selectedAgent === ag.id) ? null : ag.id;
          refreshSubBar();
          applyAgentColors();
          refreshFooter();
        });
        S.subBar.appendChild(b);
      });
    } else if (S.view === "debat") {
      var d = st.debate;
      var b1 = el("span", "a3d-chip pos", "BULL · " + d.bullScore.toFixed(1) + " pts");
      var b2 = el("span", "a3d-chip neg", "BEAR · " + d.bearScore.toFixed(1) + " pts");
      var vCls = d.verdict === "SETUJU" ? "pos" : d.verdict === "TOLAK" ? "neg" : "warn";
      var b3 = el("span", "a3d-chip " + vCls + " sel", d.sym + " · VONIS " + d.verdict + (d.yakin ? " (" + d.yakin + "%)" : ""));
      S.subBar.appendChild(b1); S.subBar.appendChild(b2); S.subBar.appendChild(b3);
    } else if (S.view === "equity") {
      var sign = st.delta > 0 ? "+" : st.delta < 0 ? "−" : "";
      S.subBar.appendChild(el("span", "a3d-chip warn", "MODAL $" + st.modal.toFixed(2)));
      S.subBar.appendChild(el("span", "a3d-chip " + (st.delta < 0 ? "neg" : "pos"),
        "EQUITY $" + st.equity.toFixed(2) + " (" + sign + "$" + Math.abs(st.delta).toFixed(2) + ")"));
      if (st.dompetUsdt != null) {
        S.subBar.appendChild(el("span", "a3d-chip pos", "DOMPET BINANCE $" + st.dompetUsdt.toFixed(2)));
      }
      S.subBar.appendChild(el("span", "a3d-chip mut", "TITIK " + (st.eqPoints.length || 0) + " · BURST TRADE " + (st.eqTrades.length || 0)));
    } else if (S.view === "shield") {
      if (!st.shields.length) {
        S.subBar.appendChild(el("span", "a3d-chip mut", "0 posisi terbuka & belum ada kandidat bracket"));
      } else {
        st.shields.forEach(function (sh, idx) {
          var lbl = (sh.live ? "● " : "◎ ") + sh.sym + " " + sh.dir.toUpperCase();
          var b = el("button", "a3d-chip " + (sh.dir === "short" ? "neg" : "pos") + (idx === S.selectedShieldIdx ? " sel" : ""), lbl);
          b.type = "button";
          b.addEventListener("click", function () { S.selectedShieldIdx = idx; refreshSubBar(); refreshFooter(); });
          S.subBar.appendChild(b);
        });
      }
    }
  }

  function refreshFooter() {
    var st = S.state;
    if (S.badge) {
      var nOn = 0;
      AGENTS.forEach(function (ag) { if ((st.agentStatus[ag.id] || "idle") !== "idle") nOn++; });
      S.badge.textContent = st.mode.toUpperCase() + " · " + nOn + "/12 AKTIF";
      S.badge.className = "a3d-badge " + (st.mode === "live" ? "pos" : "warn");
    }
    var tl = document.getElementById("a3d-hud-tl");
    if (tl) {
      tl.textContent = st.mode.toUpperCase() + " · " + st.margin + " · x" + st.leverage
        + " · REGIME " + st.regimeLabel + " (" + st.regimeSkor + ")";
    }
    var br = document.getElementById("a3d-hud-br");
    if (br) {
      var sign = st.delta > 0 ? "+" : st.delta < 0 ? "−" : "";
      br.textContent = "EQ $" + st.equity.toFixed(2) + " (" + sign + "$" + Math.abs(st.delta).toFixed(2) + ")"
        + (st.dompetUsdt != null ? " · WALLET $" + st.dompetUsdt.toFixed(2) : "")
        + " · NOTIONAL $" + st.notionalUsd.toFixed(0) + " (" + st.efektifX.toFixed(1) + "×)";
    }
    if (!S.foot) return;
    if (S.view === "neural") {
      if (S.selectedAgent) {
        var found = AGENTS.filter(function (a) { return a.id === S.selectedAgent; })[0];
        S.foot.textContent = (found ? found.nama : S.selectedAgent) + " — " + (st.agentDetail[S.selectedAgent] || "aktif");
      } else {
        S.foot.textContent = st.focusNote || "agent harness aktif";
      }
    } else if (S.view === "debat") {
      var d = st.debate;
      S.foot.textContent = "Debat " + d.sym + " [" + d.verdict + "] — "
        + (d.note || (d.bullClaims[0] || d.bearClaims[0] || "menunggu klaim analis"));
    } else if (S.view === "equity") {
      S.foot.textContent = "Arahkan kursor ke pita 3D untuk inspeksi titik equity · Garis emas = modal awal $" + st.modal.toFixed(2);
    } else if (S.view === "shield") {
      var sh = st.shields[S.selectedShieldIdx];
      if (!sh) {
        S.foot.textContent = "Position Shield standby — otomatis aktif begitu posisi LIVE atau kandidat bracket tersedia.";
      } else {
        S.foot.textContent = (sh.live ? "POSISI LIVE " : "PRATINJAU KANDIDAT ") + sh.sym + " " + sh.dir.toUpperCase()
          + " (" + sh.kanal + ") · Entry " + fmtPx(sh.entry) + " · SL " + fmtPx(sh.sl) + (sh.trail ? " (TRAIL)" : "")
          + " · TP " + fmtPx(sh.tp) + " · Harga " + fmtPx(sh.price);
      }
    }
  }

  function applyAgentColors() {
    if (!S.mode3d) return;
    var st = S.state;
    var coreCol = st.regimeLabel.indexOf("OFF") >= 0 || st.regimeLabel === "PANIK" ? PAL.dn
      : st.regimeLabel.indexOf("ON") >= 0 ? PAL.up : PAL.mint;
    if (S.coreSolid) { S.coreSolid.material.color.setHex(coreCol); S.coreSolid.material.emissive.setHex(coreCol); }
    if (S.coreWire) { S.coreWire.material.color.setHex(st.mode === "live" ? PAL.mint : PAL.gold); }
    AGENTS.forEach(function (ag) {
      var mesh = S.agentMeshes[ag.id], line = S.agentLines[ag.id], lb = S.agentLabelEls[ag.id];
      var s = st.agentStatus[ag.id] || "idle", hex = statusHex(s), sel = S.selectedAgent === ag.id;
      if (mesh) {
        mesh.material.color.setHex(hex); mesh.material.emissive.setHex(hex);
        mesh.material.emissiveIntensity = sel ? 1.15 : (s === "idle" ? 0.12 : 0.58);
        if (mesh.userData.halo) { mesh.userData.halo.material.color.setHex(hex); mesh.userData.halo.material.opacity = sel ? 0.9 : (s === "idle" ? 0.12 : 0.4); }
      }
      if (line) { line.material.color.setHex(hex); line.material.opacity = sel ? 0.85 : (s === "idle" ? 0.08 : 0.28); }
      if (lb) lb.className = "a3d-lbl " + statusCss(s) + (sel ? " sel" : "");
    });
  }

  function projectLabel(vec3, elNode, w, h) {
    if (!elNode || !S.camera) return;
    var p = vec3.clone().project(S.camera);
    if (p.z > 1) { elNode.style.opacity = "0"; return; }
    var x = (p.x * 0.5 + 0.5) * w, y = (-p.y * 0.5 + 0.5) * h;
    elNode.style.transform = "translate3d(" + x.toFixed(1) + "px," + (y - 16).toFixed(1) + "px,0) translate(-50%,-50%)";
    elNode.style.opacity = p.z > 0.96 ? "0.28" : "0.94";
  }

  function stepThree(dt) {
    var T = window.THREE;
    var st = S.state;
    var w = S.stage.clientWidth || 720, h = S.stage.clientHeight || 350;
    var t = S.clock;
    var busy = st.focusAktif || st.openCount > 0;

    if (S.autoOrbit && !S.dragging) {
      S.targetTheta += dt * (S.view === "neural" ? (busy ? 0.16 : 0.09) : 0.05);
    }
    S.theta += (S.targetTheta - S.theta) * Math.min(1, dt * 6);
    S.phi += (S.targetPhi - S.phi) * Math.min(1, dt * 6);
    S.camera.position.set(
      S.radius * Math.sin(S.phi) * Math.cos(S.theta),
      S.radius * Math.cos(S.phi) + 0.45,
      S.radius * Math.sin(S.phi) * Math.sin(S.theta)
    );
    S.camera.lookAt(0, 0.1, 0);
    if (S.ambientStars) S.ambientStars.rotation.y = t * 0.025;

    if (S.view === "neural") {
      var pulse = 1.0 + Math.sin(t * (busy ? 3.2 : 1.7)) * 0.065;
      S.coreWire.rotation.y += dt * (busy ? 0.55 : 0.28);
      S.coreWire.rotation.x += dt * 0.16;
      S.coreSolid.rotation.y -= dt * 0.42;
      S.coreSolid.scale.setScalar(pulse);
      S.gyroA.rotation.z += dt * 0.52;
      S.gyroB.rotation.z -= dt * 0.36;
      S.radarArm.rotation.y = -t * (busy ? 0.85 : 0.45);

      AGENTS.forEach(function (ag) {
        var mesh = S.agentMeshes[ag.id];
        if (!mesh) return;
        var bp = mesh.userData.basePos;
        mesh.position.set(bp.x, bp.y + Math.sin(t * 1.6 + mesh.userData.phase) * 0.16, bp.z);
        mesh.rotation.y += dt * (S.selectedAgent === ag.id ? 2.2 : 0.75);
        mesh.scale.setScalar(S.selectedAgent === ag.id ? 1.38 : 1.0);
        projectLabel(mesh.position, S.agentLabelEls[ag.id], w, h);
      });

      S.packets.forEach(function (p) {
        var aSt = st.agentStatus[p.agId] || "idle";
        p.t = (p.t + dt * p.speed * (aSt === "idle" ? 0.35 : busy ? 1.45 : 0.95)) % 1;
        var cv = S.agentCurves[p.agId];
        if (cv) {
          p.mesh.position.copy(cv.getPoint(p.dir > 0 ? p.t : 1 - p.t));
          p.mesh.material.color.setHex(statusHex(aSt));
          p.mesh.material.opacity = aSt === "idle" ? 0.25 : Math.sin(p.t * Math.PI) * 0.95;
        }
      });

      var lockTarget = null;
      S.coinNodes.forEach(function (m, idx) {
        var a = m.userData.angle + t * 0.12;
        m.position.set(Math.cos(a) * 6.45, 0.25 + Math.sin(t * 2 + idx) * 0.18, Math.sin(a) * 6.45);
        m.rotation.y += dt * 1.4;
        projectLabel(m.position, S.coinLabelEls[idx], w, h);
        if (!lockTarget && (m.userData.coin.kind === "focus" || m.userData.coin.kind === "open")) lockTarget = m;
      });
      if (lockTarget && S.laserLine) {
        var arr = S.laserLine.geometry.attributes.position.array;
        arr[0] = 0; arr[1] = 0.08; arr[2] = 0;
        arr[3] = lockTarget.position.x; arr[4] = lockTarget.position.y; arr[5] = lockTarget.position.z;
        S.laserLine.geometry.attributes.position.needsUpdate = true;
        S.laserMat.color.setHex(lockTarget.userData.coin.kind === "open" ? PAL.up : PAL.gold);
        S.laserMat.opacity = 0.45 + Math.sin(t * 6) * 0.25;
      } else if (S.laserMat) S.laserMat.opacity = 0;

    } else if (S.view === "debat") {
      var d = st.debate;
      var tot = d.bullScore + d.bearScore;
      var tilt = ((d.bullScore - d.bearScore) / Math.max(tot, 0.1)) * 0.48;
      var vCol = d.verdict === "SETUJU" ? PAL.up : d.verdict === "TOLAK" ? PAL.dn : PAL.gold;
      S.debBullPillar.scale.y = 0.6 + (d.bullScore / tot) * 1.1;
      S.debBearPillar.scale.y = 0.6 + (d.bearScore / tot) * 1.1;
      S.debBullPillar.rotation.y += dt * 0.45;
      S.debBearPillar.rotation.y -= dt * 0.45;
      S.debPrism.rotation.z += (tilt - S.debPrism.rotation.z) * Math.min(1, dt * 4);
      S.debPrism.rotation.y += dt * 0.7;
      S.debPrism.material.color.setHex(vCol);
      S.debPrism.material.emissive.setHex(vCol);
      S.debCage.rotation.y -= dt * 0.4;
      S.debRing.rotation.z += dt * 1.1;
      S.debRing.material.color.setHex(vCol);
      S.debRing.scale.setScalar(1 + Math.sin(t * 3.5) * 0.05);

      S.debSparks.forEach(function (sp) {
        var strength = sp.side < 0 ? (d.bullScore / tot) : (d.bearScore / tot);
        sp.t = (sp.t + dt * sp.speed * (0.6 + strength * 1.1)) % 1;
        var x = sp.side * 4.1 * (1 - sp.t);
        var y = 0.4 + Math.sin(sp.t * Math.PI) * (0.55 + sp.yOff);
        var z = Math.sin(sp.t * Math.PI * 2 + sp.yOff) * sp.zOff;
        sp.mesh.position.set(x, y, z);
        sp.mesh.scale.setScalar(0.6 + strength * 0.8);
        sp.mesh.material.opacity = Math.sin(sp.t * Math.PI) * 0.95;
      });

      S.debLabelEls.bull.textContent = "BULL · " + d.bullScore.toFixed(1);
      S.debLabelEls.bear.textContent = "BEAR · " + d.bearScore.toFixed(1);
      S.debLabelEls.trader.textContent = d.sym + " · " + d.verdict;
      projectLabel(new T.Vector3(-4.1, 1.85, 0), S.debLabelEls.bull, w, h);
      projectLabel(new T.Vector3(4.1, 1.85, 0), S.debLabelEls.bear, w, h);
      projectLabel(new T.Vector3(0, 2.25, 0), S.debLabelEls.trader, w, h);

    } else if (S.view === "equity") {
      S.eqBursts.forEach(function (b) {
        var p = ((t * 0.8 + b.phase) % 1);
        b.mesh.scale.setScalar(0.6 + p * 2.4);
        b.mesh.position.y = b.win ? (b.baseY + p * 1.4) : b.baseY;
        b.mesh.material.opacity = (1 - p) * 0.85;
      });
      S.eqLabelEls.forEach(function (lb) {
        if (lb.userDataVec) projectLabel(lb.userDataVec, lb, w, h);
      });
      /* Interactive hover raycast onto 3D equity ribbon */
      if (S.pointerNdc.inside && S.eqHoverMesh && S.raycaster && !S.dragging) {
        S.raycaster.setFromCamera(S.pointerNdc, S.camera);
        var hits = S.raycaster.intersectObject(S.eqHoverMesh, false);
        if (hits.length) {
          var hp = hits[0].point;
          S.eqHoverOrb.position.copy(hp);
          S.eqHoverOrb.material.opacity = 0.95;
          var ud = S.eqHoverMesh.userData;
          var idx = Math.max(0, Math.min(ud.pts.length - 1, Math.round(((hp.x / ud.W3) + 0.5) * (ud.pts.length - 1))));
          var pt = ud.pts[idx];
          if (pt && S.foot) {
            var dv = Number(pt.total) - ud.modal;
            S.foot.textContent = "Titik " + (pt.t || "—") + " · Equity $" + Number(pt.total).toFixed(2)
              + " (" + (dv >= 0 ? "+" : "−") + "$" + Math.abs(dv).toFixed(2) + " dari modal $" + ud.modal.toFixed(0) + ")";
          }
        } else {
          S.eqHoverOrb.material.opacity = 0;
        }
      } else if (S.eqHoverOrb) {
        S.eqHoverOrb.material.opacity = 0;
      }

    } else if (S.view === "shield") {
      var sh = st.shields[S.selectedShieldIdx];
      var yOrb = 0, ySl = -2.2, slCol = PAL.dn, orbCol = PAL.mint;
      if (sh) {
        var isLong = sh.dir !== "short";
        var risk = Math.max(1e-9, Math.abs(sh.entry - sh.slAwal));
        var rew = Math.max(1e-9, Math.abs(sh.tp - sh.entry));
        var move = isLong ? (sh.price - sh.entry) : (sh.entry - sh.price);
        var frac = move >= 0 ? Math.min(1.05, move / rew) : Math.max(-1.05, move / risk);
        yOrb = frac * 2.2;
        var slMove = isLong ? (sh.sl - sh.entry) : (sh.entry - sh.sl);
        ySl = Math.max(-2.2, Math.min(1.8, (slMove >= 0 ? slMove / rew : slMove / risk) * 2.2));
        if (sh.trail || slMove >= 0) slCol = PAL.gold;
        orbCol = move >= 0 ? PAL.up : PAL.dn;

        S.shLabelEls.tp.textContent = "TP " + fmtPx(sh.tp);
        S.shLabelEls.entry.textContent = "ENTRY " + fmtPx(sh.entry);
        S.shLabelEls.sl.textContent = (sh.trail ? "TRAIL SL " : "SL ") + fmtPx(sh.sl);
        S.shLabelEls.price.textContent = sh.sym + " " + fmtPx(sh.price);
      } else {
        yOrb = Math.sin(t * 1.4) * 0.45;
        S.shLabelEls.tp.textContent = "TP TARGET";
        S.shLabelEls.entry.textContent = "ENTRY";
        S.shLabelEls.sl.textContent = "SL SHIELD";
        S.shLabelEls.price.textContent = "STANDBY";
      }
      S.shSlPlane.position.y += (ySl - S.shSlPlane.position.y) * Math.min(1, dt * 6);
      S.shSlPlane.userData.ring.position.y = S.shSlPlane.position.y;
      S.shSlPlane.material.color.setHex(slCol);
      S.shSlPlane.userData.ring.material.color.setHex(slCol);

      S.shPriceOrb.position.y += (yOrb - S.shPriceOrb.position.y) * Math.min(1, dt * 6);
      S.shPriceOrb.material.color.setHex(orbCol);
      S.shPriceOrb.material.emissive.setHex(orbCol);
      S.shPriceOrb.scale.setScalar(1 + Math.sin(t * 4) * 0.08);
      S.shOrbRing.rotation.x = t * 1.5;
      S.shOrbRing.rotation.y = t * 1.1;
      S.shOrbRing.material.color.setHex(orbCol);

      var tArr = S.shTrailBeam.geometry.attributes.position.array;
      tArr[0] = 0; tArr[1] = 0; tArr[2] = 0;
      tArr[3] = 0; tArr[4] = S.shPriceOrb.position.y; tArr[5] = 0;
      S.shTrailBeam.geometry.attributes.position.needsUpdate = true;
      S.shTrailBeam.material.color.setHex(orbCol);

      projectLabel(new T.Vector3(2.4, 2.2, 0), S.shLabelEls.tp, w, h);
      projectLabel(new T.Vector3(2.4, 0.0, 0), S.shLabelEls.entry, w, h);
      projectLabel(new T.Vector3(2.4, S.shSlPlane.position.y, 0), S.shLabelEls.sl, w, h);
      projectLabel(new T.Vector3(-1.35, S.shPriceOrb.position.y + 0.35, 0), S.shLabelEls.price, w, h);
    }

    S.renderer.render(S.scene, S.camera);
  }

  function resize() {
    if (!S.stage || !S.canvas) return;
    var w = S.stage.clientWidth, h = S.stage.clientHeight;
    if (!w || !h) return;
    if (S.mode3d && S.renderer && S.camera) {
      S.renderer.setSize(w, h, false);
      S.camera.aspect = w / h;
      S.camera.updateProjectionMatrix();
    } else if (S.ctx2d) {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      S.canvas.width = Math.round(w * dpr);
      S.canvas.height = Math.round(h * dpr);
      S.ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  function render2DFallback(t) {
    var ctx = S.ctx2d;
    if (!ctx || !S.stage) return;
    var w = S.stage.clientWidth || 640, h = S.stage.clientHeight || 300;
    var cx = w / 2, cy = h / 2;
    ctx.clearRect(0, 0, w, h);
    [52, 96, 138].forEach(function (r, i) {
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = i === 0 ? "rgba(110,231,183,.35)" : "rgba(42,59,51,.55)";
      ctx.stroke();
    });
    AGENTS.forEach(function (ag) {
      var r = ag.ring === 0 ? 96 : 138;
      var a = (ag.slot / 6) * Math.PI * 2 + t * (ag.ring === 0 ? 0.14 : -0.09);
      var x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.62;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y);
      ctx.strokeStyle = "rgba(110,231,183,.18)"; ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = "#6EE7B7"; ctx.fill();
    });
    ctx.beginPath(); ctx.arc(cx, cy, 16 + Math.sin(t * 2.5) * 2, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(45,212,167,.85)"; ctx.fill();
  }

  function loop(now) {
    if (S.paused || !S.visible || document.hidden) { S.raf = 0; return; }
    if (!S.lastT) S.lastT = now;
    var dt = Math.min(0.05, Math.max(0.001, (now - S.lastT) / 1000));
    S.lastT = now;
    S.clock += dt;
    if (S.mode3d) stepThree(dt); else render2DFallback(S.clock);
    S.raf = requestAnimationFrame(loop);
  }

  function ensureInit() {
    if (S.inited) return true;
    var host = document.getElementById("bot-agent-3d");
    if (!host) return false;
    initWeather();
    buildDOM(host);
    S.mode3d = initThree();
    if (!S.mode3d && S.canvas) S.ctx2d = S.canvas.getContext("2d");
    resize();
    if (window.ResizeObserver && S.stage) {
      new ResizeObserver(function () { resize(); }).observe(S.stage);
    } else {
      window.addEventListener("resize", resize);
    }
    if (window.IntersectionObserver && S.stage) {
      new IntersectionObserver(function (entries) {
        S.visible = !!(entries[0] && entries[0].isIntersecting);
        if (S.visible && !S.paused && !document.hidden && !S.raf) { resize(); S.lastT = 0; S.raf = requestAnimationFrame(loop); }
      }, { threshold: 0.05 }).observe(S.stage);
    }
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden && S.visible && !S.paused && !S.raf) { S.lastT = 0; S.raf = requestAnimationFrame(loop); }
    });
    S.inited = true;
    refreshSubBar();
    refreshFooter();
    if (!S.paused) S.raf = requestAnimationFrame(loop);
    else if (S.mode3d) stepThree(0.016);
    return true;
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     3. 3D ALTCOIN GALAXY (Feature #3 — Toggle inside #bubbles)
     ═══════════════════════════════════════════════════════════════════════════ */
  var G = {
    active: false,
    host: null,
    canvas: null,
    tip: null,
    renderer: null,
    scene: null,
    camera: null,
    raycaster: null,
    group: null,
    meshes: [],
    rings: [],
    raf: 0,
    last: 0,
    t: 0,
    theta: 0.4,
    phi: 1.15,
    tTheta: 0.4,
    tPhi: 1.15,
    dragging: false,
    dragMoved: false,
    dx: 0,
    dy: 0,
    ptr: { x: 0, y: 0, inside: false },
    hovered: null,
    items: [],
    query: ""
  };

  function galaxyEnsure() {
    if (G.renderer || !window.THREE) return !!G.renderer;
    G.host = document.getElementById("bb-galaxy");
    if (!G.host) return false;
    G.host.innerHTML = "";
    G.canvas = el("canvas", "a3d-canvas");
    G.host.appendChild(G.canvas);
    G.tip = el("div", "a3d-hud tl", "3D GALAXY · X=%24j · Y=skor · cincin emas=konsensus ≥2 · klik=TradingView");
    G.host.appendChild(G.tip);

    var T = window.THREE;
    try {
      G.renderer = new T.WebGLRenderer({ canvas: G.canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch (e) {
      G.tip.textContent = "WebGL tidak tersedia — gunakan tampilan 2D Bubbles";
      return false;
    }
    G.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    var w = G.host.clientWidth || 720, h = G.host.clientHeight || 420;
    G.renderer.setSize(w, h, false);
    G.scene = new T.Scene();
    G.camera = new T.PerspectiveCamera(45, w / h, 0.1, 120);
    G.raycaster = new T.Raycaster();
    G.scene.add(new T.AmbientLight(0xbce7d5, 0.85));
    var pl = new T.PointLight(PAL.mint, 1.8, 36); pl.position.set(0, 8, 10); G.scene.add(pl);

    /* Axis reference crosshairs */
    var axGeo = new T.BufferGeometry().setFromPoints([
      new T.Vector3(-8, 0, 0), new T.Vector3(8, 0, 0),
      new T.Vector3(0, -4.5, 0), new T.Vector3(0, 4.5, 0),
      new T.Vector3(0, 0, -6), new T.Vector3(0, 0, 6)
    ]);
    G.scene.add(new T.LineSegments(axGeo, new T.LineBasicMaterial({ color: PAL.line, transparent: true, opacity: 0.45 })));
    G.group = new T.Group();
    G.scene.add(G.group);

    G.host.addEventListener("pointerdown", function (e) {
      G.dragging = true; G.dragMoved = false; G.dx = e.clientX; G.dy = e.clientY;
      try { G.host.setPointerCapture(e.pointerId); } catch (_) {}
    });
    G.host.addEventListener("pointermove", function (e) {
      var r = G.host.getBoundingClientRect();
      if (r.width && r.height) {
        G.ptr.x = ((e.clientX - r.left) / r.width) * 2 - 1;
        G.ptr.y = -((e.clientY - r.top) / r.height) * 2 + 1;
        G.ptr.inside = true;
      }
      if (!G.dragging) return;
      var mx = e.clientX - G.dx, my = e.clientY - G.dy;
      if (Math.abs(mx) + Math.abs(my) > 3) G.dragMoved = true;
      G.dx = e.clientX; G.dy = e.clientY;
      G.tTheta -= mx * 0.008;
      G.tPhi = Math.max(0.35, Math.min(1.5, G.tPhi - my * 0.006));
    });
    G.host.addEventListener("pointerup", function () {
      var clicked = !G.dragMoved && G.hovered;
      G.dragging = false;
      if (clicked && clicked.userData && clicked.userData.item) {
        var sym = String(clicked.userData.item.sym || "").toUpperCase();
        if (sym) window.open("https://www.tradingview.com/chart/?symbol=BINANCE:" + encodeURIComponent(sym) + ".P", "_blank", "noopener");
      }
    });
    G.host.addEventListener("pointerleave", function () { G.ptr.inside = false; G.dragging = false; });

    if (window.ResizeObserver) {
      new ResizeObserver(function () {
        if (!G.renderer || !G.host || !G.active) return;
        var nw = G.host.clientWidth, nh = G.host.clientHeight;
        if (!nw || !nh) return;
        G.renderer.setSize(nw, nh, false);
        G.camera.aspect = nw / nh;
        G.camera.updateProjectionMatrix();
      }).observe(G.host);
    }
    return true;
  }

  function galaxyRebuild() {
    if (!G.renderer || !G.group || !window.THREE) return;
    var T = window.THREE;
    while (G.group.children.length) {
      var ch = G.group.children[0];
      G.group.remove(ch);
      if (ch.geometry) ch.geometry.dispose();
      if (ch.material) ch.material.dispose();
    }
    G.meshes = []; G.rings = [];
    var items = (G.items || []).slice(0, 120);
    var sGeo = new T.SphereGeometry(1, 14, 14);
    var rGeo = new T.TorusGeometry(1.45, 0.09, 8, 28);

    items.forEach(function (it, idx) {
      var chg = (it.chg != null && isFinite(it.chg)) ? Number(it.chg) : 0;
      var kons = Number(it.n || 1);
      var skor = Number(it.skor || 55);
      var x = Math.max(-7.5, Math.min(7.5, (chg / 15) * 6.0));
      var y = Math.max(-3.8, Math.min(3.8, ((skor - 55) / 45) * 3.2 + (kons - 1) * 0.55));
      var ang = idx * 2.39996;
      var z = Math.sin(ang) * (2.2 + Math.min(3.5, Math.abs(chg) * 0.18));
      var rad = 0.22 + Math.min(0.45, Math.sqrt(Math.abs(chg)) * 0.09) + (kons >= 2 ? 0.08 : 0);
      var col = it.chg == null ? PAL.idle : chg >= 0 ? PAL.up : PAL.dn;

      var m = new T.Mesh(sGeo, new T.MeshStandardMaterial({
        color: col, emissive: col, emissiveIntensity: kons >= 2 ? 0.55 : 0.3,
        roughness: 0.22, metalness: 0.45, transparent: true, opacity: 0.88
      }));
      m.position.set(x, y, z);
      m.scale.setScalar(rad);
      m.userData = { item: it, baseScale: rad, baseY: y, phase: idx * 0.45 };
      if (kons >= 2) {
        var ring = new T.Mesh(rGeo, new T.MeshBasicMaterial({ color: PAL.gold, transparent: true, opacity: 0.78 }));
        ring.rotation.x = Math.PI * 0.38;
        m.add(ring);
        G.rings.push(ring);
      }
      G.group.add(m);
      G.meshes.push(m);
    });
    galaxyApplySearch();
  }

  function galaxyApplySearch() {
    var q = String(G.query || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    G.meshes.forEach(function (m) {
      var sym = String((m.userData.item && m.userData.item.sym) || "").toUpperCase();
      var hit = !q || sym.indexOf(q) >= 0;
      m.material.opacity = hit ? 0.92 : 0.14;
      m.material.emissiveIntensity = (q && hit) ? 1.1 : ((m.userData.item.n || 1) >= 2 ? 0.55 : 0.3);
    });
  }

  function galaxyLoop(now) {
    if (!G.active || document.hidden || !G.renderer) { G.raf = 0; return; }
    if (!G.last) G.last = now;
    var dt = Math.min(0.05, Math.max(0.001, (now - G.last) / 1000));
    G.last = now;
    G.t += dt;
    if (!G.dragging) G.tTheta += dt * 0.11;
    G.theta += (G.tTheta - G.theta) * Math.min(1, dt * 6);
    G.phi += (G.tPhi - G.phi) * Math.min(1, dt * 6);
    G.camera.position.set(16 * Math.sin(G.phi) * Math.cos(G.theta), 16 * Math.cos(G.phi), 16 * Math.sin(G.phi) * Math.sin(G.theta));
    G.camera.lookAt(0, 0, 0);

    G.meshes.forEach(function (m) {
      m.position.y = m.userData.baseY + Math.sin(G.t * 1.4 + m.userData.phase) * 0.12;
      var sc = (G.hovered === m) ? m.userData.baseScale * 1.55 : m.userData.baseScale;
      m.scale.setScalar(sc);
    });
    G.rings.forEach(function (r) { r.rotation.z += dt * 0.9; });

    G.hovered = null;
    if (G.ptr.inside && !G.dragging && G.meshes.length) {
      G.raycaster.setFromCamera(G.ptr, G.camera);
      var hits = G.raycaster.intersectObjects(G.meshes, false);
      if (hits.length) {
        G.hovered = hits[0].object;
        var it = G.hovered.userData.item;
        var chgTxt = it.chg != null ? ((it.chg >= 0 ? "+" : "") + Number(it.chg).toFixed(2) + "%") : "—";
        G.tip.textContent = String(it.sym || "").replace("USDT", "") + " · " + chgTxt
          + " · " + (it.n || 1) + " engine" + (it.dir ? " · " + String(it.dir).toUpperCase() : "")
          + " · klik untuk TradingView";
        G.host.style.cursor = "pointer";
      } else {
        G.host.style.cursor = "grab";
      }
    }
    G.renderer.render(G.scene, G.camera);
    G.raf = requestAnimationFrame(galaxyLoop);
  }

  window.QKUK3D = {
    update: function (B, D) {
      if (!ensureInit()) return;
      parseLiveState(B, D);
      applyAgentColors();
      rebuildCoinBeacons();
      rebuildEquityTerrain();
      refreshSubBar();
      refreshFooter();
      resize();
      if (S.paused && S.mode3d) stepThree(0.016);
    },
    setView: setView,
    resize: resize,
    galaxy: {
      setActive: function (on) {
        G.active = !!on;
        var plot = document.getElementById("bb-plot");
        var gal = document.getElementById("bb-galaxy");
        if (plot) plot.hidden = G.active;
        if (gal) gal.hidden = !G.active;
        if (G.active && galaxyEnsure()) {
          galaxyRebuild();
          if (G.host && G.renderer) {
            var w = G.host.clientWidth || 720, h = G.host.clientHeight || 420;
            G.renderer.setSize(w, h, false);
            G.camera.aspect = w / h;
            G.camera.updateProjectionMatrix();
          }
          if (!G.raf) { G.last = 0; G.raf = requestAnimationFrame(galaxyLoop); }
        }
      },
      setData: function (items) {
        G.items = items || [];
        if (G.active && galaxyEnsure()) galaxyRebuild();
      },
      setQuery: function (q) {
        G.query = q || "";
        if (G.active) galaxyApplySearch();
      }
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { ensureInit(); });
  } else {
    ensureInit();
  }
})();
