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
    { id: "neural", lbl: "Otak Neural 12", hint: "Jaringan otak 3D 12 agent saling berkomunikasi" },
    { id: "debat",  lbl: "Banteng vs Beruang", hint: "Pertarungan 3D Banteng (Bull) vs Beruang (Bear)" },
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
    theta: 0.58,
    phi: 1.12,
    targetTheta: 0.58,
    targetPhi: 1.12,
    radius: 9.8,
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
    /* neural brain handles */
    brainShellL: null,
    brainShellR: null,
    brainStem: null,
    brainFilaments: null,
    brainNodesPts: null,
    coreWire: null,
    coreSolid: null,
    gyroA: null,
    gyroB: null,
    radarArm: null,
    agentMeshes: {},
    agentCurves: {},
    agentLines: {},
    agentFlashes: {},
    synapses: [],
    packets: [],
    coinGroup: null,
    coinNodes: [],
    laserLine: null,
    laserMat: null,
    ambientStars: null,
    /* debate bull-vs-bear handles */
    debBull: null,
    debBear: null,
    debClashCore: null,
    debShockRings: [],
    debRing: null,
    debSparks: [],
    debLabelEls: {},
    expanded: false,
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
    /* Tune default camera framing per 3D view (closer, cinematic fill) */
    if (v === "neural") { S.targetTheta = 0.58; S.targetPhi = 1.12; S.radius = 9.8; }
    else if (v === "debat") { S.targetTheta = Math.PI * 0.5; S.targetPhi = 1.28; S.radius = 9.6; }
    else if (v === "equity") { S.targetTheta = 0.72; S.targetPhi = 1.04; S.radius = 11.0; }
    else if (v === "shield") { S.targetTheta = 0.62; S.targetPhi = 1.22; S.radius = 9.4; }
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

    var bExpand = el("button", "a3d-btn", "layar penuh");
    bExpand.type = "button";
    bExpand.title = "Perbesar / kembalikan ukuran panggung 3D";
    bExpand.setAttribute("aria-pressed", "false");
    bExpand.addEventListener("click", function () {
      S.expanded = !S.expanded;
      host.classList.toggle("expanded", S.expanded);
      bExpand.className = "a3d-btn" + (S.expanded ? " on" : "");
      bExpand.textContent = S.expanded ? "kecilkan" : "layar penuh";
      bExpand.setAttribute("aria-pressed", S.expanded ? "true" : "false");
      setTimeout(resize, 40);
    });

    right.appendChild(bWeather);
    right.appendChild(bOrbit);
    right.appendChild(bPause);
    right.appendChild(bExpand);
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
    var w = S.stage.clientWidth || 880, h = S.stage.clientHeight || 560;
    renderer.setSize(w, h, false);

    var scene = new T.Scene();
    var camera = new T.PerspectiveCamera(44, w / h, 0.1, 100);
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

  /* ── VIEW 1: 3D COMMUNICATING NEURAL BRAIN NETWORK (12 AGENT CORTEX) ── */
  function _brainPoint(nx, ny, nz, hemi) {
    /* Deform unit sphere point into realistic cerebral hemisphere lobe */
    var x = Math.abs(nx);
    /* Flatten medial fissure side, round outer temporal/parietal side */
    var bx = hemi * (0.22 + x * 2.75 * (1.0 - 0.14 * ny * ny));
    /* Elongate frontal (+Z) to occipital (-Z) with gentle temporal fullness */
    var bz = nz * 3.85 * (1.0 - 0.12 * Math.max(0, -ny));
    /* Arched crown on top, flattened/indented underside */
    var by = ny * 2.35 + 0.35 - 0.25 * (nz * nz * 0.25);
    if (ny < 0) {
      by *= 0.72;
      /* Temporal lobe bulge */
      if (nz > -0.35 && nz < 0.55) {
        bx += hemi * 0.32 * (1.0 - Math.abs(nz - 0.1));
        by -= 0.18;
      }
    }
    /* Subtle cortical gyri fold ripples */
    var fold = Math.sin(bz * 2.8 + by * 2.2) * Math.cos(bx * 2.4 - bz * 1.9) * 0.11;
    return [bx + hemi * fold, by + fold * 0.7, bz + fold * 0.6];
  }

  function _makeHemisphere(T, hemi, col) {
    var geo = new T.IcosahedronGeometry(1.0, 3);
    var pos = geo.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var p = _brainPoint(pos.getX(i), pos.getY(i), pos.getZ(i), hemi);
      pos.setXYZ(i, p[0], p[1], p[2]);
    }
    geo.computeVertexNormals();
    var grp = new T.Group();
    grp.add(new T.Mesh(geo, new T.MeshStandardMaterial({
      color: col, emissive: col, emissiveIntensity: 0.16,
      roughness: 0.45, metalness: 0.35, transparent: true, opacity: 0.14, side: T.DoubleSide
    })));
    grp.add(new T.Mesh(geo, new T.MeshBasicMaterial({
      color: col, wireframe: true, transparent: true, opacity: 0.22
    })));
    return grp;
  }

  function buildNeuralScene(T, g) {
    /* Subtle holo base ring under brain */
    [3.8, 6.5].forEach(function (r, idx) {
      var pts = [];
      for (var i = 0; i <= 72; i++) {
        var a = (i / 72) * Math.PI * 2;
        pts.push(new T.Vector3(Math.cos(a) * r, -2.65, Math.sin(a) * r));
      }
      g.add(new T.Line(new T.BufferGeometry().setFromPoints(pts),
        new T.LineBasicMaterial({ color: idx === 0 ? PAL.mint : PAL.line, transparent: true, opacity: idx === 0 ? 0.26 : 0.35 })));
    });
    S.radarArm = new T.Line(
      new T.BufferGeometry().setFromPoints([new T.Vector3(0, -2.62, 0), new T.Vector3(6.5, -2.62, 0)]),
      new T.LineBasicMaterial({ color: PAL.mint, transparent: true, opacity: 0.32 })
    );
    g.add(S.radarArm);

    /* Left Hemisphere (Analytical Cortex) & Right Hemisphere (Action Cortex) */
    S.brainShellL = _makeHemisphere(T, -1, PAL.mint);
    S.brainShellR = _makeHemisphere(T, 1, PAL.up);
    g.add(S.brainShellL, S.brainShellR);

    /* Central Thalamus / Harness Core + Brainstem */
    S.coreWire = new T.Mesh(new T.IcosahedronGeometry(0.95, 1),
      new T.MeshBasicMaterial({ color: PAL.mint, wireframe: true, transparent: true, opacity: 0.55 }));
    S.coreWire.position.set(0, 0.15, 0);
    S.coreSolid = new T.Mesh(new T.IcosahedronGeometry(0.58, 0),
      new T.MeshStandardMaterial({ color: PAL.up, emissive: PAL.up, emissiveIntensity: 0.72, roughness: 0.2, metalness: 0.65, transparent: true, opacity: 0.92 }));
    S.coreSolid.position.set(0, 0.15, 0);
    S.brainStem = new T.Mesh(
      new T.CylinderGeometry(0.42, 0.62, 1.85, 8, 1, true),
      new T.MeshBasicMaterial({ color: PAL.mint, wireframe: true, transparent: true, opacity: 0.28 })
    );
    S.brainStem.position.set(0, -1.55, -0.55);
    S.brainStem.rotation.x = 0.22;
    S.gyroA = new T.Mesh(new T.TorusGeometry(1.25, 0.022, 8, 48),
      new T.MeshBasicMaterial({ color: PAL.mint, transparent: true, opacity: 0.36 }));
    S.gyroA.position.set(0, 0.15, 0); S.gyroA.rotation.x = Math.PI * 0.34;
    S.gyroB = new T.Mesh(new T.TorusGeometry(1.48, 0.018, 8, 48),
      new T.MeshBasicMaterial({ color: PAL.gold, transparent: true, opacity: 0.25 }));
    S.gyroB.position.set(0, 0.15, 0); S.gyroB.rotation.x = -Math.PI * 0.28;
    g.add(S.coreWire, S.coreSolid, S.brainStem, S.gyroA, S.gyroB);

    /* 220 Cortical Micro-Neurons + White-Matter Filament Web */
    var cortexPts = [];
    var nCortex = 220;
    var cPos = new Float32Array(nCortex * 3);
    for (var c = 0; c < nCortex; c++) {
      var hemi = c % 2 === 0 ? -1 : 1;
      var u1 = ((c * 0.6180339887) % 1) * 2 - 1;
      var phiC = c * 2.3999632;
      var radS = Math.sqrt(Math.max(0, 1 - u1 * u1));
      var nx = Math.abs(Math.cos(phiC) * radS);
      var ny = u1;
      var nz = Math.sin(phiC) * radS;
      var bp = _brainPoint(nx, ny, nz, hemi);
      cPos[c * 3] = bp[0]; cPos[c * 3 + 1] = bp[1]; cPos[c * 3 + 2] = bp[2];
      cortexPts.push(new T.Vector3(bp[0], bp[1], bp[2]));
    }
    var cGeo = new T.BufferGeometry();
    cGeo.setAttribute("position", new T.BufferAttribute(cPos, 3));
    S.brainNodesPts = new T.Points(cGeo, new T.PointsMaterial({
      color: PAL.mint, size: 0.11, transparent: true, opacity: 0.65
    }));
    g.add(S.brainNodesPts);

    /* Connect nearby cortical neurons with fine glowing dendrite filaments */
    var filVerts = [];
    for (var fi = 0; fi < cortexPts.length; fi++) {
      var links = 0;
      for (var fj = fi + 1; fj < cortexPts.length && links < 2; fj++) {
        var dist = cortexPts[fi].distanceTo(cortexPts[fj]);
        if (dist > 0.45 && dist < 1.38) {
          filVerts.push(cortexPts[fi].x, cortexPts[fi].y, cortexPts[fi].z,
            cortexPts[fj].x, cortexPts[fj].y, cortexPts[fj].z);
          links++;
        }
      }
    }
    var filGeo = new T.BufferGeometry();
    filGeo.setAttribute("position", new T.Float32BufferAttribute(filVerts, 3));
    S.brainFilaments = new T.LineSegments(filGeo, new T.LineBasicMaterial({
      color: PAL.mint, transparent: true, opacity: 0.16
    }));
    g.add(S.brainFilaments);

    /* 12 Major Agent Cortex Hubs placed anatomically across Left & Right Hemispheres */
    var BRAIN_COORDS = {
      /* Left Hemisphere — 6 Panel Analysts */
      technical:      [-1.95,  1.25,  2.55],
      microstructure: [-2.85,  0.22,  1.45],
      structure:      [-2.15,  2.05,  0.15],
      regime:         [-2.95,  0.35, -0.65],
      memory:         [-2.35, -0.22, -2.35],
      fade:           [-1.55,  1.45, -2.55],
      /* Right Hemisphere — 6 Execution & System Agents */
      trader:         [ 1.95,  1.35,  2.60],
      broker:         [ 2.85,  0.22,  1.50],
      posisi_ai:      [ 2.15,  2.05,  0.15],
      btc_agent:      [ 2.95,  0.35, -0.65],
      timemachine:    [ 2.35, -0.22, -2.35],
      riset:          [ 1.55,  1.45, -2.55]
    };

    var somaGeo = new T.IcosahedronGeometry(0.38, 1);
    var haloGeo = new T.TorusGeometry(0.56, 0.025, 8, 28);
    AGENTS.forEach(function (ag, idx) {
      var co = BRAIN_COORDS[ag.id] || [0, 0, 0];
      var pos = new T.Vector3(co[0], co[1], co[2]);
      var mesh = new T.Mesh(somaGeo, new T.MeshStandardMaterial({
        color: PAL.mint, emissive: PAL.mint, emissiveIntensity: 0.65, roughness: 0.22, metalness: 0.55
      }));
      mesh.position.copy(pos);
      var halo = new T.Mesh(haloGeo, new T.MeshBasicMaterial({ color: PAL.mint, transparent: true, opacity: 0.45 }));
      halo.rotation.x = Math.PI * 0.42;
      mesh.add(halo);
      mesh.userData = { ag: ag, basePos: pos.clone(), phase: idx * 0.7, halo: halo };
      g.add(mesh);
      S.agentMeshes[ag.id] = mesh;
      S.agentFlashes[ag.id] = 0;

      /* Direct conduit to central thalamus core */
      var midC = pos.clone().multiplyScalar(0.5); midC.y += 0.35;
      var cCore = new T.QuadraticBezierCurve3(pos.clone(), midC, new T.Vector3(0, 0.15, 0));
      var lCore = new T.Line(new T.BufferGeometry().setFromPoints(cCore.getPoints(18)),
        new T.LineBasicMaterial({ color: PAL.mint, transparent: true, opacity: 0.22 }));
      g.add(lCore);
      S.agentCurves[ag.id] = cCore;
      S.agentLines[ag.id] = lCore;
      S.agentLabelEls[ag.id] = makeLbl("neural", "", ag.nama);
    });

    /* 22 Cross-Agent Synaptic Highways (Left ↔ Right Corpus Callosum + Intra-Lobe) */
    var LINKS = [
      ["technical", "trader"], ["structure", "trader"], ["microstructure", "trader"],
      ["regime", "trader"], ["memory", "trader"], ["fade", "trader"],
      ["technical", "structure"], ["microstructure", "structure"], ["regime", "btc_agent"],
      ["btc_agent", "trader"], ["btc_agent", "posisi_ai"], ["timemachine", "trader"],
      ["timemachine", "posisi_ai"], ["fade", "timemachine"], ["memory", "riset"],
      ["riset", "memory"], ["riset", "trader"], ["trader", "broker"],
      ["trader", "posisi_ai"], ["posisi_ai", "broker"], ["structure", "posisi_ai"],
      ["broker", "riset"]
    ];
    S.synapses = [];
    LINKS.forEach(function (pair) {
      var mA = S.agentMeshes[pair[0]], mB = S.agentMeshes[pair[1]];
      if (!mA || !mB) return;
      var pA = mA.userData.basePos, pB = mB.userData.basePos;
      var mid = pA.clone().add(pB).multiplyScalar(0.5);
      /* Arch across corpus callosum when crossing hemispheres */
      var cross = (pA.x * pB.x) < 0;
      mid.y += cross ? 0.95 : 0.42;
      if (cross) mid.multiplyScalar(0.75);
      var curve = new T.QuadraticBezierCurve3(pA.clone(), mid, pB.clone());
      var line = new T.Line(
        new T.BufferGeometry().setFromPoints(curve.getPoints(24)),
        new T.LineBasicMaterial({ color: cross ? PAL.mint : PAL.up, transparent: true, opacity: cross ? 0.3 : 0.22 })
      );
      g.add(line);
      S.synapses.push({ from: pair[0], to: pair[1], curve: curve, line: line, cross: cross });
    });

    /* 58 Glowing Action-Potential Synaptic Impulses racing between agents */
    var pktGeo = new T.SphereGeometry(0.095, 8, 8);
    S.packets = [];
    for (var p = 0; p < 58; p++) {
      var syn = S.synapses[p % S.synapses.length];
      var pm = new T.Mesh(pktGeo, new T.MeshBasicMaterial({ color: PAL.mint, transparent: true, opacity: 0.95 }));
      g.add(pm);
      S.packets.push({
        mesh: pm,
        syn: syn,
        agId: syn.from,
        toId: syn.to,
        t: (p / 58),
        speed: 0.28 + (p % 6) * 0.075
      });
    }

    S.coinGroup = new T.Group();
    g.add(S.coinGroup);
    S.laserMat = new T.LineBasicMaterial({ color: PAL.gold, transparent: true, opacity: 0.0 });
    S.laserLine = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]), S.laserMat);
    g.add(S.laserLine);
  }

  /* ── VIEW 2: 3D LOW-POLY BULL vs BEAR BATTLE ARENA (Banteng vs Beruang) ── */
  function _makeBull3D(T) {
    var root = new T.Group();
    var bodyMat = new T.MeshStandardMaterial({
      color: 0x16a37a, emissive: 0x10b981, emissiveIntensity: 0.35,
      roughness: 0.32, metalness: 0.55, flatShading: true
    });
    var armorMat = new T.MeshStandardMaterial({
      color: PAL.up, emissive: PAL.mint, emissiveIntensity: 0.55,
      roughness: 0.22, metalness: 0.72, flatShading: true
    });
    var hornMat = new T.MeshStandardMaterial({
      color: 0xf5e6c8, emissive: PAL.gold, emissiveIntensity: 0.5,
      roughness: 0.2, metalness: 0.75, flatShading: true
    });
    var eyeMat = new T.MeshBasicMaterial({ color: PAL.mint });

    /* Muscular Barrel Torso + Fighting Shoulder Hump (facing +X) */
    var chest = new T.Mesh(new T.DodecahedronGeometry(1.18, 0), bodyMat);
    chest.scale.set(1.22, 1.08, 0.92);
    chest.position.set(0.35, 1.48, 0);
    var hump = new T.Mesh(new T.OctahedronGeometry(0.88, 0), armorMat);
    hump.scale.set(1.05, 0.95, 0.78);
    hump.position.set(0.65, 2.25, 0);
    var hips = new T.Mesh(new T.DodecahedronGeometry(0.95, 0), bodyMat);
    hips.scale.set(1.15, 0.92, 0.85);
    hips.position.set(-0.95, 1.38, 0);
    /* Glowing emerald wireframe rib-armor */
    var ribWire = new T.Mesh(new T.DodecahedronGeometry(1.22, 0),
      new T.MeshBasicMaterial({ color: PAL.mint, wireframe: true, transparent: true, opacity: 0.28 }));
    ribWire.scale.set(1.24, 1.1, 0.94); ribWire.position.copy(chest.position);
    root.add(chest, hump, hips, ribWire);

    /* 4 Articulated Legs with Hooves */
    function makeLeg(x, z, front) {
      var lg = new T.Group();
      lg.position.set(x, 1.15, z);
      var upper = new T.Mesh(new T.BoxGeometry(0.42, 0.85, 0.42), bodyMat);
      upper.position.y = -0.35;
      var lower = new T.Mesh(new T.CylinderGeometry(0.16, 0.2, 0.72, 6), armorMat);
      lower.position.set(front ? 0.08 : -0.08, -0.92, 0);
      var hoof = new T.Mesh(new T.CylinderGeometry(0.22, 0.26, 0.22, 6), hornMat);
      hoof.position.set(front ? 0.1 : -0.08, -1.28, 0);
      lg.add(upper, lower, hoof);
      root.add(lg);
      return lg;
    }
    var legFL = makeLeg(0.92, 0.56, true);
    var legFR = makeLeg(0.92, -0.56, true);
    var legBL = makeLeg(-1.25, 0.52, false);
    var legBR = makeLeg(-1.25, -0.52, false);

    /* Whipping Tail */
    var tail = new T.Group();
    tail.position.set(-1.85, 1.55, 0);
    var tStem = new T.Mesh(new T.CylinderGeometry(0.06, 0.1, 1.15, 5), bodyMat);
    tStem.position.set(-0.38, -0.35, 0); tStem.rotation.z = -0.7;
    var tTuft = new T.Mesh(new T.ConeGeometry(0.16, 0.42, 5), armorMat);
    tTuft.position.set(-0.78, -0.78, 0); tTuft.rotation.z = -0.9;
    tail.add(tStem, tTuft);
    root.add(tail);

    /* Articulated Charging Bull Head + Curved Sweeping Horns */
    var head = new T.Group();
    head.position.set(1.48, 1.72, 0);
    var neck = new T.Mesh(new T.CylinderGeometry(0.56, 0.82, 0.78, 6), bodyMat);
    neck.rotation.z = -1.2; neck.position.set(-0.18, 0.05, 0);
    var skull = new T.Mesh(new T.BoxGeometry(0.95, 0.82, 0.86), armorMat);
    skull.position.set(0.32, -0.08, 0); skull.rotation.z = -0.25;
    var snout = new T.Mesh(new T.BoxGeometry(0.58, 0.52, 0.62), bodyMat);
    snout.position.set(0.82, -0.26, 0); snout.rotation.z = -0.2;
    /* Golden Bull Nose Ring */
    var noseRing = new T.Mesh(new T.TorusGeometry(0.18, 0.045, 8, 18), hornMat);
    noseRing.position.set(1.08, -0.44, 0); noseRing.rotation.y = Math.PI / 2;
    /* Blazing Emerald Eyes */
    var eyeL = new T.Mesh(new T.BoxGeometry(0.16, 0.1, 0.12), eyeMat);
    eyeL.position.set(0.58, 0.12, 0.42);
    var eyeR = eyeL.clone(); eyeR.position.z = -0.42;
    /* Ears */
    var earL = new T.Mesh(new T.ConeGeometry(0.14, 0.38, 4), bodyMat);
    earL.position.set(0.1, 0.22, 0.56); earL.rotation.x = 1.25;
    var earR = earL.clone(); earR.position.z = -0.56; earR.rotation.x = -1.25;
    head.add(neck, skull, snout, noseRing, eyeL, eyeR, earL, earR);

    /* Massive Sweeping Forward-Curved Horns (Left & Right) */
    [-1, 1].forEach(function (side) {
      var hGrp = new T.Group();
      hGrp.position.set(0.28, 0.36, side * 0.42);
      var seg1 = new T.Mesh(new T.CylinderGeometry(0.11, 0.17, 0.68, 6), hornMat);
      seg1.position.set(0.12, 0.12, side * 0.28);
      seg1.rotation.x = side * 1.12; seg1.rotation.z = -0.32;
      var seg2 = new T.Mesh(new T.CylinderGeometry(0.075, 0.115, 0.72, 6), hornMat);
      seg2.position.set(0.55, 0.36, side * 0.52);
      seg2.rotation.z = -1.05; seg2.rotation.y = -side * 0.25;
      var tip = new T.Mesh(new T.ConeGeometry(0.08, 0.68, 6), hornMat);
      tip.position.set(0.98, 0.72, side * 0.46);
      tip.rotation.z = -0.55; tip.rotation.x = -side * 0.22;
      hGrp.add(seg1, seg2, tip);
      head.add(hGrp);
    });
    root.add(head);

    root.userData = { head: head, legFL: legFL, legFR: legFR, legBL: legBL, legBR: legBR, tail: tail, bodyMat: bodyMat, armorMat: armorMat };
    return root;
  }

  function _makeBear3D(T) {
    var root = new T.Group();
    var furMat = new T.MeshStandardMaterial({
      color: 0xb84640, emissive: 0xe85a50, emissiveIntensity: 0.32,
      roughness: 0.4, metalness: 0.45, flatShading: true
    });
    var armorMat = new T.MeshStandardMaterial({
      color: PAL.dn, emissive: 0xff6d5e, emissiveIntensity: 0.52,
      roughness: 0.25, metalness: 0.68, flatShading: true
    });
    var clawMat = new T.MeshStandardMaterial({
      color: 0xf7ece0, emissive: PAL.gold, emissiveIntensity: 0.45,
      roughness: 0.18, metalness: 0.8, flatShading: true
    });
    var eyeMat = new T.MeshBasicMaterial({ color: 0xff8a7a });

    /* Towering Rearing Grizzly Torso (facing -X toward Bull) */
    var torsoGrp = new T.Group();
    torsoGrp.position.set(0, 1.15, 0);

    var belly = new T.Mesh(new T.DodecahedronGeometry(1.32, 0), furMat);
    belly.scale.set(0.98, 1.32, 1.12);
    belly.position.set(0.18, 0.72, 0);
    belly.rotation.z = 0.28;
    var shoulders = new T.Mesh(new T.DodecahedronGeometry(1.12, 0), armorMat);
    shoulders.scale.set(0.95, 0.92, 1.24);
    shoulders.position.set(-0.22, 1.72, 0);
    var wire = new T.Mesh(new T.DodecahedronGeometry(1.36, 0),
      new T.MeshBasicMaterial({ color: PAL.dn, wireframe: true, transparent: true, opacity: 0.25 }));
    wire.scale.copy(belly.scale); wire.position.copy(belly.position); wire.rotation.copy(belly.rotation);
    /* Stubby bear tail */
    var stub = new T.Mesh(new T.DodecahedronGeometry(0.32, 0), furMat);
    stub.position.set(1.25, 0.05, 0);
    torsoGrp.add(belly, shoulders, wire, stub);

    /* Roaring Grizzly Head + Rounded Bear Ears */
    var head = new T.Group();
    head.position.set(-0.55, 2.58, 0);
    var cranium = new T.Mesh(new T.DodecahedronGeometry(0.76, 0), armorMat);
    cranium.scale.set(1.05, 0.96, 1.02);
    var snout = new T.Mesh(new T.BoxGeometry(0.68, 0.44, 0.56), furMat);
    snout.position.set(-0.68, -0.14, 0);
    var jaw = new T.Mesh(new T.BoxGeometry(0.54, 0.22, 0.44), furMat);
    jaw.position.set(-0.62, -0.44, 0); jaw.rotation.z = 0.28;
    var nose = new T.Mesh(new T.OctahedronGeometry(0.14, 0), clawMat);
    nose.position.set(-1.02, -0.02, 0);
    /* Distinct Rounded Bear Ears */
    var earL = new T.Mesh(new T.DodecahedronGeometry(0.24, 0), armorMat);
    earL.position.set(0.08, 0.62, 0.52);
    var earR = earL.clone(); earR.position.z = -0.52;
    /* Blazing Crimson Eyes */
    var eyeL = new T.Mesh(new T.BoxGeometry(0.14, 0.1, 0.12), eyeMat);
    eyeL.position.set(-0.52, 0.14, 0.36);
    var eyeR = eyeL.clone(); eyeR.position.z = -0.36;
    head.add(cranium, snout, jaw, nose, earL, earR, eyeL, eyeR);
    torsoGrp.add(head);

    /* 2 Massive Raised Slashing Forearms with 3 Razor Claws each */
    function makeArm(side) {
      var arm = new T.Group();
      arm.position.set(-0.42, 1.85, side * 1.08);
      var upper = new T.Mesh(new T.CylinderGeometry(0.32, 0.38, 1.15, 6), furMat);
      upper.position.set(-0.42, -0.25, side * 0.15);
      upper.rotation.z = -0.85;
      var paw = new T.Mesh(new T.BoxGeometry(0.52, 0.42, 0.54), armorMat);
      paw.position.set(-0.98, -0.58, side * 0.22);
      paw.rotation.z = -0.45;
      /* 3 gleaming slashing claws */
      for (var c = -1; c <= 1; c++) {
        var cl = new T.Mesh(new T.ConeGeometry(0.075, 0.52, 5), clawMat);
        cl.position.set(-1.28, -0.72, side * 0.22 + c * 0.16);
        cl.rotation.z = 1.25;
        arm.add(cl);
      }
      arm.add(upper, paw);
      torsoGrp.add(arm);
      return arm;
    }
    var armL = makeArm(1);
    var armR = makeArm(-1);
    root.add(torsoGrp);

    /* Heavy Planted Hind Legs */
    [-1, 1].forEach(function (side) {
      var hLeg = new T.Mesh(new T.CylinderGeometry(0.42, 0.36, 1.25, 6), furMat);
      hLeg.position.set(0.35, 0.58, side * 0.68);
      var foot = new T.Mesh(new T.BoxGeometry(0.75, 0.26, 0.52), armorMat);
      foot.position.set(0.15, 0.12, side * 0.68);
      root.add(hLeg, foot);
    });

    root.userData = { torso: torsoGrp, head: head, jaw: jaw, armL: armL, armR: armR, furMat: furMat, armorMat: armorMat };
    return root;
  }

  function buildDebateScene(T, g) {
    /* Octagonal Coliseum Battle Floor (Emerald West vs Coral East) */
    [3.2, 5.4, 6.6].forEach(function (r, idx) {
      var pts = [];
      for (var i = 0; i <= 64; i++) {
        var a = (i / 64) * Math.PI * 2;
        pts.push(new T.Vector3(Math.cos(a) * r, -1.7, Math.sin(a) * r));
      }
      g.add(new T.Line(new T.BufferGeometry().setFromPoints(pts),
        new T.LineBasicMaterial({ color: idx === 0 ? PAL.gold : PAL.line, transparent: true, opacity: idx === 0 ? 0.55 : 0.42 })));
    });
    /* Split battlefield center line */
    g.add(new T.Line(
      new T.BufferGeometry().setFromPoints([new T.Vector3(0, -1.68, -6.2), new T.Vector3(0, -1.68, 6.2)]),
      new T.LineBasicMaterial({ color: PAL.gold, transparent: true, opacity: 0.45 })
    ));

    /* Sculpted 3D Cyber-BULL (Left) vs Sculpted 3D Cyber-BEAR (Right) */
    S.debBull = _makeBull3D(T);
    S.debBull.position.set(-2.95, -1.68, 0);
    g.add(S.debBull);

    S.debBear = _makeBear3D(T);
    S.debBear.position.set(2.95, -1.68, 0);
    g.add(S.debBear);

    /* Central Clash Impact Core + Expanding Shockwave Rings */
    S.debClashCore = new T.Mesh(
      new T.IcosahedronGeometry(0.45, 1),
      new T.MeshBasicMaterial({ color: PAL.gold, transparent: true, opacity: 0.72, wireframe: true })
    );
    S.debClashCore.position.set(0, 0.25, 0);
    g.add(S.debClashCore);

    S.debShockRings = [];
    for (var sr = 0; sr < 3; sr++) {
      var ring = new T.Mesh(
        new T.TorusGeometry(0.55, 0.032, 8, 36),
        new T.MeshBasicMaterial({ color: sr === 0 ? PAL.gold : (sr === 1 ? PAL.up : PAL.dn), transparent: true, opacity: 0.7 })
      );
      ring.rotation.y = Math.PI / 2;
      ring.position.set(0, 0.25, 0);
      g.add(ring);
      S.debShockRings.push({ mesh: ring, phase: sr / 3 });
    }

    /* Overhead Holographic Trader Verdict Ring */
    S.debRing = new T.Mesh(
      new T.TorusGeometry(1.15, 0.025, 8, 48),
      new T.MeshBasicMaterial({ color: PAL.gold, transparent: true, opacity: 0.48 })
    );
    S.debRing.position.set(0, 3.05, 0);
    S.debRing.rotation.x = Math.PI * 0.46;
    g.add(S.debRing);

    /* 44 Colliding Battle Sparks erupting radially from the Bull vs Bear clash */
    var sGeo = new T.SphereGeometry(0.085, 6, 6);
    S.debSparks = [];
    for (var k = 0; k < 44; k++) {
      var side = k % 2 === 0 ? -1 : 1;
      var sm = new T.Mesh(sGeo, new T.MeshBasicMaterial({ color: side < 0 ? PAL.up : PAL.dn, transparent: true, opacity: 0.9 }));
      g.add(sm);
      var angS = (k * 2.39996);
      S.debSparks.push({
        mesh: sm, side: side, t: (k / 44),
        speed: 0.75 + (k % 5) * 0.18,
        vx: Math.cos(angS) * (1.2 + (k % 3) * 0.5),
        vy: 0.4 + Math.abs(Math.sin(angS)) * 2.1,
        vz: Math.sin(angS) * 1.9
      });
    }

    S.debLabelEls.bull = makeLbl("debat", "pos", "BANTENG (BULL)");
    S.debLabelEls.bear = makeLbl("debat", "neg", "BERUANG (BEAR)");
    S.debLabelEls.trader = makeLbl("debat", "warn sel", "VONIS");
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
      var pulse = 1.0 + Math.sin(t * (busy ? 3.2 : 1.7)) * 0.08;
      S.coreWire.rotation.y += dt * (busy ? 0.55 : 0.28);
      S.coreSolid.rotation.y -= dt * 0.42;
      S.coreSolid.scale.setScalar(pulse);
      S.gyroA.rotation.z += dt * 0.52;
      S.gyroB.rotation.z -= dt * 0.36;
      S.radarArm.rotation.y = -t * (busy ? 0.75 : 0.4);
      if (S.brainFilaments) {
        S.brainFilaments.material.opacity = 0.14 + Math.sin(t * 2.2) * 0.06;
      }

      /* Decay synaptic reception flashes & animate 12 brain hubs */
      AGENTS.forEach(function (ag) {
        var mesh = S.agentMeshes[ag.id];
        if (!mesh) return;
        var fl = Math.max(0, (S.agentFlashes[ag.id] || 0) - dt * 2.4);
        S.agentFlashes[ag.id] = fl;
        var bp = mesh.userData.basePos;
        mesh.position.set(bp.x, bp.y + Math.sin(t * 1.4 + mesh.userData.phase) * 0.08, bp.z);
        mesh.rotation.y += dt * (S.selectedAgent === ag.id ? 2.2 : 0.7 + fl * 1.6);
        var baseSc = S.selectedAgent === ag.id ? 1.42 : 1.0;
        mesh.scale.setScalar(baseSc + fl * 0.34);
        var sSt = st.agentStatus[ag.id] || "idle";
        mesh.material.emissiveIntensity = (S.selectedAgent === ag.id ? 1.15 : (sSt === "idle" ? 0.18 : 0.55)) + fl * 0.85;
        if (mesh.userData.halo) {
          mesh.userData.halo.rotation.z += dt * (0.9 + fl * 2.5);
          mesh.userData.halo.scale.setScalar(1.0 + fl * 0.45);
        }
        projectLabel(mesh.position, S.agentLabelEls[ag.id], w, h);
      });

      /* Fire 58 electrical action-potential impulses across cross-agent synapses */
      S.packets.forEach(function (p) {
        var aSt = st.agentStatus[p.agId] || "idle";
        var prevT = p.t;
        p.t = (p.t + dt * p.speed * (aSt === "idle" ? 0.45 : busy ? 1.5 : 1.05));
        if (p.t >= 1) {
          p.t -= 1;
          /* Trigger synaptic flash on receiving agent hub */
          if (p.toId) S.agentFlashes[p.toId] = Math.min(1.0, (S.agentFlashes[p.toId] || 0) + 0.75);
        } else if (prevT < 0.05 && p.agId) {
          S.agentFlashes[p.agId] = Math.max(S.agentFlashes[p.agId] || 0, 0.35);
        }
        if (p.syn && p.syn.curve) {
          p.mesh.position.copy(p.syn.curve.getPoint(p.t));
          p.mesh.material.color.setHex(statusHex(aSt));
          p.mesh.material.opacity = aSt === "idle" ? 0.32 : Math.sin(p.t * Math.PI) * 0.98;
          p.mesh.scale.setScalar(0.8 + Math.sin(p.t * Math.PI) * 0.55);
        }
      });

      /* Pulse synaptic highway brightness on selected agent */
      S.synapses.forEach(function (syn) {
        var hl = S.selectedAgent && (syn.from === S.selectedAgent || syn.to === S.selectedAgent);
        syn.line.material.opacity = hl ? 0.85 : (syn.cross ? 0.28 : 0.18);
      });

      var lockTarget = null;
      S.coinNodes.forEach(function (m, idx) {
        var a = m.userData.angle + t * 0.12;
        m.position.set(Math.cos(a) * 6.45, -0.35 + Math.sin(t * 2 + idx) * 0.18, Math.sin(a) * 6.45);
        m.rotation.y += dt * 1.4;
        projectLabel(m.position, S.coinLabelEls[idx], w, h);
        if (!lockTarget && (m.userData.coin.kind === "focus" || m.userData.coin.kind === "open")) lockTarget = m;
      });
      if (lockTarget && S.laserLine) {
        var arr = S.laserLine.geometry.attributes.position.array;
        arr[0] = 0; arr[1] = 0.15; arr[2] = 0;
        arr[3] = lockTarget.position.x; arr[4] = lockTarget.position.y; arr[5] = lockTarget.position.z;
        S.laserLine.geometry.attributes.position.needsUpdate = true;
        S.laserMat.color.setHex(lockTarget.userData.coin.kind === "open" ? PAL.up : PAL.gold);
        S.laserMat.opacity = 0.45 + Math.sin(t * 6) * 0.25;
      } else if (S.laserMat) S.laserMat.opacity = 0;

    } else if (S.view === "debat") {
      var d = st.debate;
      var tot = d.bullScore + d.bearScore;
      var bullRatio = d.bullScore / Math.max(tot, 0.1);
      var bearRatio = d.bearScore / Math.max(tot, 0.1);
      var pushX = (bullRatio - bearRatio) * 1.15; /* winning beast pushes across arena */
      var vCol = d.verdict === "SETUJU" ? PAL.up : d.verdict === "TOLAK" ? PAL.dn : PAL.gold;

      /* Periodic combat lunge wave (sync impact when strike > 0.7) */
      var strike = Math.pow(Math.max(0, Math.sin(t * 2.5)), 2);
      var lunge = strike * 0.52;

      /* Animate Cyber-BULL (charging forward, horn thrust, pawing hooves, tail whip) */
      if (S.debBull) {
        var bu = S.debBull.userData;
        var bullBaseX = -2.85 + pushX + lunge * (0.75 + bullRatio * 0.6);
        S.debBull.position.x += (bullBaseX - S.debBull.position.x) * Math.min(1, dt * 8);
        S.debBull.position.y = -1.68 + Math.abs(Math.sin(t * 5.0)) * 0.08 * strike;
        S.debBull.scale.setScalar(0.95 + bullRatio * 0.26);
        /* Lower head to charge, then upward horn gore thrust on strike! */
        bu.head.rotation.z = -0.28 + strike * 0.58;
        bu.head.rotation.y = Math.sin(t * 2.5) * 0.12;
        bu.legFL.rotation.z = Math.sin(t * 5.0) * 0.32;
        bu.legFR.rotation.z = -Math.sin(t * 5.0) * 0.28;
        bu.legBL.rotation.z = -Math.sin(t * 5.0) * 0.2;
        bu.legBR.rotation.z = Math.sin(t * 5.0) * 0.2;
        bu.tail.rotation.y = Math.sin(t * 7.5) * 0.55;
        bu.armorMat.emissiveIntensity = 0.35 + bullRatio * 0.65 + strike * 0.4;
      }

      /* Animate Cyber-BEAR (rearing high, roaring jaw, crushing alternating claw swipes) */
      if (S.debBear) {
        var br = S.debBear.userData;
        var bearBaseX = 2.85 + pushX - lunge * (0.75 + bearRatio * 0.6);
        S.debBear.position.x += (bearBaseX - S.debBear.position.x) * Math.min(1, dt * 8);
        S.debBear.scale.setScalar(0.95 + bearRatio * 0.26);
        br.torso.rotation.z = 0.06 + strike * 0.22;
        br.head.rotation.z = 0.12 - strike * 0.26;
        br.jaw.rotation.z = 0.18 + Math.abs(Math.sin(t * 3.8)) * 0.32;
        /* Alternating overhead bear claw swipes! */
        br.armL.rotation.z = -0.35 + Math.sin(t * 2.5) * 0.85;
        br.armR.rotation.z = -0.35 + Math.sin(t * 2.5 + 1.1) * 0.85;
        br.armL.rotation.x = Math.cos(t * 2.5) * 0.22;
        br.armR.rotation.x = -Math.cos(t * 2.5 + 1.1) * 0.22;
        br.armorMat.emissiveIntensity = 0.35 + bearRatio * 0.65 + strike * 0.4;
      }

      /* Clash Impact Core & Shockwave Rings at battle midpoint */
      var clashX = pushX;
      if (S.debClashCore) {
        S.debClashCore.position.set(clashX, 0.35, 0);
        S.debClashCore.rotation.x += dt * 2.8;
        S.debClashCore.rotation.y += dt * 3.2;
        S.debClashCore.scale.setScalar(0.45 + strike * 1.15);
        S.debClashCore.material.color.setHex(vCol);
        S.debClashCore.material.opacity = 0.35 + strike * 0.6;
      }
      S.debShockRings.forEach(function (sr) {
        var ph = (t * 1.35 + sr.phase) % 1;
        sr.mesh.position.set(clashX, 0.35, 0);
        sr.mesh.scale.setScalar(0.4 + ph * 3.6);
        sr.mesh.material.opacity = (1 - ph) * (0.35 + strike * 0.55);
      });
      if (S.debRing) {
        S.debRing.position.x = clashX;
        S.debRing.rotation.z += dt * 1.1;
        S.debRing.material.color.setHex(vCol);
      }

      /* Sparks bursting outward from the Bull-Horn vs Bear-Claw impact */
      S.debSparks.forEach(function (sp) {
        sp.t = (sp.t + dt * sp.speed * (0.8 + strike * 0.9)) % 1;
        var p = sp.t;
        sp.mesh.position.set(
          clashX + sp.vx * p * 2.2,
          0.35 + sp.vy * p - 1.6 * p * p,
          sp.vz * p * 1.6
        );
        sp.mesh.scale.setScalar((1 - p) * 1.25);
        sp.mesh.material.opacity = (1 - p) * 0.95;
      });

      S.debLabelEls.bull.textContent = "BANTENG (BULL) · " + d.bullScore.toFixed(1);
      S.debLabelEls.bear.textContent = "BERUANG (BEAR) · " + d.bearScore.toFixed(1);
      S.debLabelEls.trader.textContent = d.sym + " · VONIS " + d.verdict;
      projectLabel(new T.Vector3(S.debBull.position.x, 1.85, 0), S.debLabelEls.bull, w, h);
      projectLabel(new T.Vector3(S.debBear.position.x, 2.55, 0), S.debLabelEls.bear, w, h);
      projectLabel(new T.Vector3(clashX, 3.35, 0), S.debLabelEls.trader, w, h);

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
