/* QKUK Terminal — 3D Live Agent Neural Stage (Three.js + graceful 2D fallback)
   Visualisasi real-time pergerakan 12 agent harness, paket telemetri data,
   radar koin fokus/posisi terbuka, dan detak regime — 100% dari data.json. */
(function () {
  "use strict";

  var AGENTS = [
    /* Inner ring: 6 Panel Analysts */
    { id: "technical",      nama: "TECHNICAL",  ring: 0, slot: 0, peran: "skor QKUK & lantai arah" },
    { id: "microstructure", nama: "MICRO",      ring: 0, slot: 1, peran: "footprint / CVD / OI" },
    { id: "regime",         nama: "REGIME",     ring: 0, slot: 2, peran: "skor regime 0–100" },
    { id: "memory",         nama: "MEMORY",     ring: 0, slot: 3, peran: "histori trade serupa" },
    { id: "fade",           nama: "FADE",       ring: 0, slot: 4, peran: "deteksi crowding" },
    { id: "structure",      nama: "STRUCTURE",  ring: 0, slot: 5, peran: "OB / FVG / iFVG / S-R" },
    /* Outer ring: 6 System & Execution Agents */
    { id: "trader",         nama: "ENTRY AI",   ring: 1, slot: 0, peran: "setuju / tolak / tunggu" },
    { id: "posisi_ai",      nama: "POSISI AI",  ring: 1, slot: 1, peran: "trail / SL / tahan" },
    { id: "btc_agent",      nama: "BTC MON",    ring: 1, slot: 2, peran: "bias BTC 5m–4h" },
    { id: "timemachine",    nama: "TM v3",      ring: 1, slot: 3, peran: "replay 5m + biaya 0,20%" },
    { id: "riset",          nama: "RISET",      ring: 1, slot: 4, peran: "audit harian & OOS 30%" },
    { id: "broker",         nama: "BROKER",     ring: 1, slot: 5, peran: "eksekusi Binance CROSSED" }
  ];

  var PAL = {
    bg: 0x070b09,
    mint: 0x6ee7b7,
    up: 0x2dd4a7,
    dn: 0xe8877c,
    gold: 0xd8c89a,
    idle: 0x3b5248,
    line: 0x1e332a
  };

  var REDUCED = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  var S = {
    inited: false,
    mode3d: false,
    host: null,
    stage: null,
    canvas: null,
    lblWrap: null,
    foot: null,
    badge: null,
    chipsWrap: null,
    selectedId: null,
    autoOrbit: true,
    paused: REDUCED,
    visible: true,
    raf: 0,
    lastT: 0,
    clock: 0,
    /* camera spherical */
    theta: 0.45,
    phi: 1.06,
    targetTheta: 0.45,
    targetPhi: 1.06,
    radius: 12.2,
    dragging: false,
    dragX: 0,
    dragY: 0,
    /* live state derived from data.json */
    state: {
      mode: "live",
      margin: "CROSSED",
      leverage: 50,
      equity: 30,
      delta: 0,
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
      coins: []
    },
    /* Three.js handles */
    renderer: null,
    scene: null,
    camera: null,
    coreGroup: null,
    coreWire: null,
    coreSolid: null,
    gyroA: null,
    gyroB: null,
    radarArm: null,
    agentMeshes: {},
    agentCurves: {},
    agentLines: {},
    agentLabelEls: {},
    packets: [],
    coinGroup: null,
    coinNodes: [],
    coinLabelEls: [],
    laserLine: null,
    laserMat: null,
    ambientParticles: null,
    ctx2d: null
  };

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

  function parseLiveState(B, D) {
    var st = S.state;
    if (!B) return;
    st.mode = String(B.mode || "live").toLowerCase();
    st.margin = String(B.margin || "CROSSED").toUpperCase();
    st.leverage = B.leverage != null ? B.leverage : 50;
    var EL = B.equity_live || {};
    st.equity = EL.sekarang != null ? Number(EL.sekarang) : (B.modal != null ? Number(B.modal) : 30);
    st.delta = EL.delta != null ? Number(EL.delta) : 0;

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

    /* Per-agent status & real-time detail */
    var aSt = {}, aDet = {};
    var cycles = ((B.panel || {}).siklus) || [];
    var latest = cycles[0] || {};
    var kands = latest.kandidat || [];
    var activeAnalysts = {};
    kands.forEach(function (k) {
      ((k.panel || {}).klaim || []).forEach(function (c) {
        if (c.analis) {
          activeAnalysts[c.analis] = c;
        }
      });
    });

    AGENTS.forEach(function (ag) {
      var id = ag.id;
      var s = "idle";
      var det = ag.peran;
      if (activeAnalysts[id]) {
        var cl = activeAnalysts[id];
        var ar = String(cl.arah || "").toLowerCase();
        s = (ar === "long" || ar === "dukung" || ar === "setuju") ? "up"
          : (ar === "short" || ar === "lawan" || ar === "tolak") ? "dn" : "active";
        det = (cl.ringkas || cl.pesan || ag.peran);
      } else if (id === "regime") {
        s = st.regimeLabel.indexOf("OFF") >= 0 || st.regimeLabel === "PANIK" ? "dn"
          : st.regimeLabel.indexOf("ON") >= 0 ? "up" : "warn";
        det = st.regimeLabel + " (" + st.regimeSkor + "/100)";
      } else if (id === "btc_agent") {
        var btc = B.btc_agent || {};
        var bTxt = String(btc.arah || btc.ringkas || "").toLowerCase();
        if (bTxt) {
          s = bTxt.indexOf("bull") >= 0 || bTxt.indexOf("naik") >= 0 ? "up"
            : bTxt.indexOf("bear") >= 0 || bTxt.indexOf("turun") >= 0 ? "dn" : "warn";
          det = btc.ringkas || btc.peringatan || ag.peran;
        }
      } else if (id === "trader") {
        var ah = B.agent_hari || {};
        s = st.focusAktif ? "active" : (ah.n ? "warn" : "active");
        det = st.focusAktif
          ? "menilai " + st.focusSym.replace("USDT", "") + " (" + st.focusTahap + ")"
          : (ah.n ? "hari ini: setuju " + (ah.setuju || 0) + " · tolak " + (ah.tolak || 0)
                  : "siaga memantau sinyal");
      } else if (id === "posisi_ai") {
        s = st.openCount > 0 ? "up" : "idle";
        det = st.openCount > 0
          ? "mengawal " + st.openCount + " posisi terbuka"
          : "standby (0 posisi terbuka)";
      } else if (id === "timemachine") {
        var tm = ((B.pertahanan || {}).timemachine) || {};
        s = tm.n ? "active" : "warn";
        det = tm.n ? "TM v3 aktif · " + tm.n + " evaluasi" : "TM v3 siap (cost 0,20% RT)";
      } else if (id === "riset") {
        var ev = B.evaluasi || {};
        s = ev.tanggal ? "active" : "idle";
        det = ev.tanggal ? "review " + ev.tanggal + " · OOS 30% aktif" : "audit harian 00:00 WIB";
      } else if (id === "broker") {
        s = st.mode === "live" ? "up" : "warn";
        det = st.mode.toUpperCase() + " · " + st.margin + " · x" + st.leverage
            + " · " + st.openCount + "/" + (B.maks_posisi || 20);
      } else if (st.focusAktif || st.queueCount > 0) {
        s = "active";
      }
      aSt[id] = s;
      aDet[id] = String(det).slice(0, 96);
    });

    st.agentStatus = aSt;
    st.agentDetail = aDet;

    /* Collect up to 6 coins for outer radar ring */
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

    /* Fallback ticker text */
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

  function buildDOM(host) {
    host.innerHTML = "";
    S.host = host;

    var head = el("div", "bot-eq-h a3d-head");
    var left = el("span", "a3d-title");
    left.appendChild(el("i", "a3d-dot"));
    left.appendChild(document.createTextNode("agent neural stage · 3D live telemetry"));
    head.appendChild(left);

    var right = el("div", "a3d-ctrl");
    S.badge = el("b", "a3d-badge", "LIVE · 12 AGENT");
    right.appendChild(S.badge);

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
      S.targetTheta = 0.45;
      S.targetPhi = 1.06;
      S.selectedId = null;
      refreshChips();
      refreshFooter();
    });

    right.appendChild(bOrbit);
    right.appendChild(bPause);
    right.appendChild(bReset);
    head.appendChild(right);
    host.appendChild(head);

    var stage = el("div", "a3d-stage");
    stage.setAttribute("role", "img");
    stage.setAttribute("aria-label", "Visualisasi 3D pergerakan 12 agent harness dan radar koin secara langsung");
    var canvas = el("canvas", "a3d-canvas");
    stage.appendChild(canvas);
    var lblWrap = el("div", "a3d-labels");
    lblWrap.setAttribute("aria-hidden", "true");
    stage.appendChild(lblWrap);

    var hudTL = el("div", "a3d-hud tl");
    hudTL.id = "a3d-hud-tl";
    hudTL.textContent = "HARNESS · DRAG UNTUK PUTAR 3D";
    stage.appendChild(hudTL);

    var hudBR = el("div", "a3d-hud br");
    hudBR.id = "a3d-hud-br";
    hudBR.textContent = "—";
    stage.appendChild(hudBR);

    host.appendChild(stage);
    S.stage = stage;
    S.canvas = canvas;
    S.lblWrap = lblWrap;

    S.chipsWrap = el("div", "a3d-chips");
    AGENTS.forEach(function (ag) {
      var b = el("button", "a3d-chip", ag.nama);
      b.type = "button";
      b.setAttribute("data-ag", ag.id);
      b.addEventListener("click", function () {
        S.selectedId = (S.selectedId === ag.id) ? null : ag.id;
        refreshChips();
        refreshFooter();
      });
      S.chipsWrap.appendChild(b);
    });
    host.appendChild(S.chipsWrap);

    S.foot = el("div", "a3d-foot", "memuat telemetri agent…");
    host.appendChild(S.foot);

    /* Pointer drag orbit */
    stage.addEventListener("pointerdown", function (e) {
      S.dragging = true;
      S.dragX = e.clientX;
      S.dragY = e.clientY;
      try { stage.setPointerCapture(e.pointerId); } catch (_) {}
    });
    stage.addEventListener("pointermove", function (e) {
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
  }

  function initThree() {
    var T = window.THREE;
    if (!T || !S.canvas || !S.stage) return false;
    var renderer;
    try {
      renderer = new T.WebGLRenderer({
        canvas: S.canvas,
        antialias: true,
        alpha: true,
        powerPreference: "high-performance"
      });
    } catch (e) {
      return false;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    var w = S.stage.clientWidth || 720;
    var h = S.stage.clientHeight || 340;
    renderer.setSize(w, h, false);

    var scene = new T.Scene();
    var camera = new T.PerspectiveCamera(42, w / h, 0.1, 100);
    S.renderer = renderer;
    S.scene = scene;
    S.camera = camera;

    /* Lighting: crisp emerald/mint terminal studio */
    scene.add(new T.AmbientLight(0xa7d9c4, 0.75));
    var pLight1 = new T.PointLight(PAL.mint, 2.2, 24);
    pLight1.position.set(0, 4.5, 4);
    scene.add(pLight1);
    var pLight2 = new T.PointLight(PAL.gold, 1.0, 22);
    pLight2.position.set(-6, -2, -5);
    scene.add(pLight2);

    /* Radar concentric floor rings */
    var ringRadii = [2.05, 3.35, 5.15, 6.45];
    ringRadii.forEach(function (r, idx) {
      var pts = [];
      for (var i = 0; i <= 72; i++) {
        var a = (i / 72) * Math.PI * 2;
        pts.push(new T.Vector3(Math.cos(a) * r, -1.15, Math.sin(a) * r));
      }
      var g = new T.BufferGeometry().setFromPoints(pts);
      var m = new T.LineBasicMaterial({
        color: idx === 0 ? PAL.mint : PAL.line,
        transparent: true,
        opacity: idx === 0 ? 0.35 : 0.45
      });
      scene.add(new T.Line(g, m));
    });

    /* Subtle radial spokes */
    var spokePts = [];
    for (var sp = 0; sp < 6; sp++) {
      var ang = (sp / 6) * Math.PI;
      spokePts.push(new T.Vector3(Math.cos(ang) * 6.45, -1.15, Math.sin(ang) * 6.45));
      spokePts.push(new T.Vector3(-Math.cos(ang) * 6.45, -1.15, -Math.sin(ang) * 6.45));
    }
    scene.add(new T.LineSegments(
      new T.BufferGeometry().setFromPoints(spokePts),
      new T.LineBasicMaterial({ color: PAL.line, transparent: true, opacity: 0.25 })
    ));

    /* Sweeping radar arm */
    var armGeo = new T.BufferGeometry().setFromPoints([
      new T.Vector3(0, -1.12, 0),
      new T.Vector3(6.45, -1.12, 0)
    ]);
    S.radarArm = new T.Line(armGeo, new T.LineBasicMaterial({
      color: PAL.mint, transparent: true, opacity: 0.45
    }));
    scene.add(S.radarArm);

    /* Central Harness Core */
    var coreGroup = new T.Group();
    S.coreWire = new T.Mesh(
      new T.IcosahedronGeometry(1.16, 1),
      new T.MeshBasicMaterial({ color: PAL.mint, wireframe: true, transparent: true, opacity: 0.58 })
    );
    S.coreSolid = new T.Mesh(
      new T.IcosahedronGeometry(0.68, 0),
      new T.MeshStandardMaterial({
        color: PAL.up,
        emissive: PAL.up,
        emissiveIntensity: 0.55,
        roughness: 0.25,
        metalness: 0.65,
        transparent: true,
        opacity: 0.9
      })
    );
    S.gyroA = new T.Mesh(
      new T.TorusGeometry(1.52, 0.022, 8, 64),
      new T.MeshBasicMaterial({ color: PAL.mint, transparent: true, opacity: 0.42 })
    );
    S.gyroA.rotation.x = Math.PI * 0.34;
    S.gyroB = new T.Mesh(
      new T.TorusGeometry(1.76, 0.018, 8, 64),
      new T.MeshBasicMaterial({ color: PAL.gold, transparent: true, opacity: 0.28 })
    );
    S.gyroB.rotation.x = -Math.PI * 0.28;
    S.gyroB.rotation.y = Math.PI * 0.25;
    coreGroup.add(S.coreWire, S.coreSolid, S.gyroA, S.gyroB);
    scene.add(coreGroup);
    S.coreGroup = coreGroup;

    /* 12 Agent Nodes + Curved Neural Conduits */
    var geoInner = new T.OctahedronGeometry(0.28, 0);
    var geoOuter = new T.DodecahedronGeometry(0.32, 0);
    var haloGeo = new T.RingGeometry(0.38, 0.44, 24);

    AGENTS.forEach(function (ag) {
      var isOuter = ag.ring === 1;
      var radius = isOuter ? 5.15 : 3.25;
      var angle = (ag.slot / 6) * Math.PI * 2 + (isOuter ? Math.PI / 6 : 0);
      var yBase = isOuter ? -0.25 : 0.62;
      var pos = new T.Vector3(Math.cos(angle) * radius, yBase, Math.sin(angle) * radius);

      var mat = new T.MeshStandardMaterial({
        color: PAL.mint,
        emissive: PAL.mint,
        emissiveIntensity: 0.45,
        roughness: 0.3,
        metalness: 0.55
      });
      var mesh = new T.Mesh(isOuter ? geoOuter : geoInner, mat);
      mesh.position.copy(pos);
      mesh.userData = { ag: ag, basePos: pos.clone(), phase: angle };

      var halo = new T.Mesh(haloGeo, new T.MeshBasicMaterial({
        color: PAL.mint, side: T.DoubleSide, transparent: true, opacity: 0.35
      }));
      halo.rotation.x = Math.PI / 2;
      mesh.add(halo);
      mesh.userData.halo = halo;
      scene.add(mesh);
      S.agentMeshes[ag.id] = mesh;

      /* Curved Bezier spline conduit from agent → core */
      var mid = pos.clone().multiplyScalar(0.52);
      mid.y += isOuter ? 0.95 : 0.72;
      var curve = new T.QuadraticBezierCurve3(pos.clone(), mid, new T.Vector3(0, 0.05, 0));
      var cPts = curve.getPoints(24);
      var lMat = new T.LineBasicMaterial({ color: PAL.mint, transparent: true, opacity: 0.24 });
      var line = new T.Line(new T.BufferGeometry().setFromPoints(cPts), lMat);
      scene.add(line);
      S.agentCurves[ag.id] = curve;
      S.agentLines[ag.id] = line;

      /* Projected HTML label */
      var lb = el("div", "a3d-lbl", ag.nama);
      lb.setAttribute("data-ag", ag.id);
      S.lblWrap.appendChild(lb);
      S.agentLabelEls[ag.id] = lb;
    });

    /* Glowing Data Packets traveling along neural splines */
    var pktGeo = new T.SphereGeometry(0.085, 8, 8);
    for (var p = 0; p < 30; p++) {
      var ag0 = AGENTS[p % AGENTS.length];
      var pMat = new T.MeshBasicMaterial({ color: PAL.mint, transparent: true, opacity: 0.92 });
      var pm = new T.Mesh(pktGeo, pMat);
      scene.add(pm);
      S.packets.push({
        mesh: pm,
        agId: ag0.id,
        t: (p / 30),
        speed: 0.22 + (p % 5) * 0.06,
        dir: (ag0.ring === 1 && (ag0.id === "broker" || ag0.id === "posisi_ai")) ? -1 : 1
      });
    }

    /* Ambient floating dust stars for depth */
    var starN = 110;
    var starPos = new Float32Array(starN * 3);
    for (var s = 0; s < starN; s++) {
      var sr = 3.5 + Math.random() * 7.5;
      var sa = Math.random() * Math.PI * 2;
      starPos[s * 3] = Math.cos(sa) * sr;
      starPos[s * 3 + 1] = (Math.random() - 0.5) * 4.8;
      starPos[s * 3 + 2] = Math.sin(sa) * sr;
    }
    var starGeo = new T.BufferGeometry();
    starGeo.setAttribute("position", new T.BufferAttribute(starPos, 3));
    S.ambientParticles = new T.Points(starGeo, new T.PointsMaterial({
      color: PAL.mint, size: 0.065, transparent: true, opacity: 0.35
    }));
    scene.add(S.ambientParticles);

    /* Outer Coin Beacon Group + Lock-On Laser */
    S.coinGroup = new T.Group();
    scene.add(S.coinGroup);
    S.laserMat = new T.LineBasicMaterial({ color: PAL.gold, transparent: true, opacity: 0.0 });
    S.laserLine = new T.Line(
      new T.BufferGeometry().setFromPoints([new T.Vector3(0, 0, 0), new T.Vector3(0, 0, 0)]),
      S.laserMat
    );
    scene.add(S.laserLine);

    return true;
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
      var col = c.kind === "open"
        ? (c.dir === "short" ? PAL.dn : PAL.up)
        : (c.kind === "focus" ? PAL.gold : PAL.mint);
      var m = new T.Mesh(cGeo, new T.MeshStandardMaterial({
        color: col, emissive: col, emissiveIntensity: c.kind === "queue" ? 0.35 : 0.75,
        roughness: 0.25, metalness: 0.5
      }));
      m.position.set(Math.cos(ang) * 6.45, 0.35 + (i % 2 ? 0.35 : -0.25), Math.sin(ang) * 6.45);
      m.userData = { coin: c, angle: ang };
      S.coinGroup.add(m);
      S.coinNodes.push(m);

      var tag = c.sym + (c.kind === "open" ? " ●" : c.kind === "focus" ? " ◎" : "");
      var lb = el("div", "a3d-lbl coin " + (c.kind === "open" ? (c.dir === "short" ? "neg" : "pos") : c.kind === "focus" ? "warn" : "mut"), tag);
      S.lblWrap.appendChild(lb);
      S.coinLabelEls.push(lb);
    });
  }

  function refreshChips() {
    if (!S.chipsWrap) return;
    var aSt = S.state.agentStatus || {};
    Array.prototype.forEach.call(S.chipsWrap.querySelectorAll(".a3d-chip"), function (b) {
      var id = b.getAttribute("data-ag");
      var st = aSt[id] || "idle";
      var sel = S.selectedId === id;
      b.className = "a3d-chip " + statusCss(st) + (sel ? " sel" : "");
      b.title = (S.state.agentDetail || {})[id] || "";
    });
  }

  function refreshFooter() {
    var st = S.state;
    if (S.badge) {
      var nOn = 0;
      AGENTS.forEach(function (ag) {
        if ((st.agentStatus[ag.id] || "idle") !== "idle") nOn++;
      });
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
        + " · OPEN " + st.openCount + " · ANTRE " + st.queueCount;
    }
    if (S.foot) {
      if (S.selectedId) {
        var found = AGENTS.filter(function (a) { return a.id === S.selectedId; })[0];
        S.foot.textContent = (found ? found.nama : S.selectedId) + " — "
          + (st.agentDetail[S.selectedId] || "aktif");
      } else {
        S.foot.textContent = st.focusNote || "agent harness aktif";
      }
    }
  }

  function applyAgentColors() {
    if (!S.mode3d) return;
    var st = S.state;
    var coreCol = st.regimeLabel.indexOf("OFF") >= 0 || st.regimeLabel === "PANIK" ? PAL.dn
      : st.regimeLabel.indexOf("ON") >= 0 ? PAL.up : PAL.mint;
    if (S.coreSolid) {
      S.coreSolid.material.color.setHex(coreCol);
      S.coreSolid.material.emissive.setHex(coreCol);
    }
    if (S.coreWire) {
      S.coreWire.material.color.setHex(st.mode === "live" ? PAL.mint : PAL.gold);
    }
    AGENTS.forEach(function (ag) {
      var mesh = S.agentMeshes[ag.id];
      var line = S.agentLines[ag.id];
      var lb = S.agentLabelEls[ag.id];
      var s = st.agentStatus[ag.id] || "idle";
      var hex = statusHex(s);
      var sel = S.selectedId === ag.id;
      if (mesh) {
        mesh.material.color.setHex(hex);
        mesh.material.emissive.setHex(hex);
        mesh.material.emissiveIntensity = sel ? 1.15 : (s === "idle" ? 0.12 : 0.58);
        if (mesh.userData.halo) {
          mesh.userData.halo.material.color.setHex(hex);
          mesh.userData.halo.material.opacity = sel ? 0.9 : (s === "idle" ? 0.12 : 0.4);
        }
      }
      if (line) {
        line.material.color.setHex(hex);
        line.material.opacity = sel ? 0.85 : (s === "idle" ? 0.08 : 0.28);
      }
      if (lb) {
        lb.className = "a3d-lbl " + statusCss(s) + (sel ? " sel" : "");
      }
    });
  }

  function resize() {
    if (!S.stage || !S.canvas) return;
    var w = S.stage.clientWidth;
    var h = S.stage.clientHeight;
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

  function projectLabel(vec3, elNode, w, h) {
    if (!elNode || !S.camera) return;
    var p = vec3.clone().project(S.camera);
    if (p.z > 1) {
      elNode.style.opacity = "0";
      return;
    }
    var x = (p.x * 0.5 + 0.5) * w;
    var y = (-p.y * 0.5 + 0.5) * h;
    elNode.style.transform = "translate3d(" + x.toFixed(1) + "px," + (y - 18).toFixed(1) + "px,0) translate(-50%,-50%)";
    elNode.style.opacity = p.z > 0.96 ? "0.28" : "0.94";
  }

  function render2DFallback(t) {
    var ctx = S.ctx2d;
    if (!ctx || !S.stage) return;
    var w = S.stage.clientWidth || 640, h = S.stage.clientHeight || 300;
    var cx = w / 2, cy = h / 2;
    ctx.clearRect(0, 0, w, h);
    [52, 96, 138].forEach(function (r, i) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = i === 0 ? "rgba(110,231,183,.35)" : "rgba(42,59,51,.55)";
      ctx.stroke();
    });
    AGENTS.forEach(function (ag, idx) {
      var r = ag.ring === 0 ? 96 : 138;
      var a = (ag.slot / 6) * Math.PI * 2 + t * (ag.ring === 0 ? 0.14 : -0.09);
      var x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.62;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(x, y);
      ctx.strokeStyle = "rgba(110,231,183,.18)";
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = "#6EE7B7";
      ctx.fill();
      if (S.agentLabelEls[ag.id]) {
        S.agentLabelEls[ag.id].style.transform = "translate3d(" + x.toFixed(1) + "px," + (y - 14).toFixed(1) + "px,0) translate(-50%,-50%)";
        S.agentLabelEls[ag.id].style.opacity = "0.9";
      }
    });
    ctx.beginPath();
    ctx.arc(cx, cy, 16 + Math.sin(t * 2.5) * 2, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(45,212,167,.85)";
    ctx.fill();
  }

  function stepThree(dt) {
    var T = window.THREE;
    var st = S.state;
    var w = S.stage.clientWidth || 720;
    var h = S.stage.clientHeight || 340;
    var t = S.clock;
    var busy = st.focusAktif || st.openCount > 0;

    if (S.autoOrbit && !S.dragging) {
      S.targetTheta += dt * (busy ? 0.18 : 0.10);
    }
    S.theta += (S.targetTheta - S.theta) * Math.min(1, dt * 6);
    S.phi += (S.targetPhi - S.phi) * Math.min(1, dt * 6);

    S.camera.position.set(
      S.radius * Math.sin(S.phi) * Math.cos(S.theta),
      S.radius * Math.cos(S.phi) + 0.6,
      S.radius * Math.sin(S.phi) * Math.sin(S.theta)
    );
    S.camera.lookAt(0, 0.1, 0);

    /* Core rotation & breath */
    var pulse = 1.0 + Math.sin(t * (busy ? 3.2 : 1.7)) * 0.065;
    S.coreWire.rotation.y += dt * (busy ? 0.55 : 0.28);
    S.coreWire.rotation.x += dt * 0.16;
    S.coreSolid.rotation.y -= dt * 0.42;
    S.coreSolid.scale.setScalar(pulse);
    S.gyroA.rotation.z += dt * 0.52;
    S.gyroB.rotation.z -= dt * 0.36;
    S.radarArm.rotation.y = -t * (busy ? 0.85 : 0.45);
    if (S.ambientParticles) S.ambientParticles.rotation.y = t * 0.03;

    /* Animate 12 agents gently bobbing & project labels */
    AGENTS.forEach(function (ag) {
      var mesh = S.agentMeshes[ag.id];
      if (!mesh) return;
      var bp = mesh.userData.basePos;
      var bob = Math.sin(t * 1.6 + mesh.userData.phase) * 0.16;
      mesh.position.set(bp.x, bp.y + bob, bp.z);
      mesh.rotation.y += dt * (S.selectedId === ag.id ? 2.2 : 0.75);
      mesh.rotation.x += dt * 0.35;
      var sc = S.selectedId === ag.id ? 1.38 : 1.0;
      mesh.scale.setScalar(sc);
      projectLabel(mesh.position, S.agentLabelEls[ag.id], w, h);
    });

    /* Animate data packets along neural splines */
    S.packets.forEach(function (p) {
      var agStatus = st.agentStatus[p.agId] || "idle";
      var mult = agStatus === "idle" ? 0.35 : (busy ? 1.45 : 0.95);
      p.t += dt * p.speed * mult;
      if (p.t >= 1) {
        p.t -= 1;
      }
      var curve = S.agentCurves[p.agId];
      if (curve) {
        var u = p.dir > 0 ? p.t : (1 - p.t);
        var pos = curve.getPoint(u);
        p.mesh.position.copy(pos);
        p.mesh.material.color.setHex(statusHex(agStatus));
        p.mesh.material.opacity = agStatus === "idle" ? 0.25 : (Math.sin(p.t * Math.PI) * 0.95);
      }
    });

    /* Orbiting coins + Laser Lock-On */
    var lockTarget = null;
    S.coinNodes.forEach(function (m, idx) {
      var c = m.userData.coin;
      var a = m.userData.angle + t * 0.12;
      m.position.x = Math.cos(a) * 6.45;
      m.position.z = Math.sin(a) * 6.45;
      m.position.y = 0.25 + Math.sin(t * 2.0 + idx) * 0.18;
      m.rotation.y += dt * 1.4;
      projectLabel(m.position, S.coinLabelEls[idx], w, h);
      if (!lockTarget && (c.kind === "focus" || c.kind === "open")) {
        lockTarget = m;
      }
    });

    if (lockTarget && S.laserLine) {
      var arr = S.laserLine.geometry.attributes.position.array;
      arr[0] = 0; arr[1] = 0.08; arr[2] = 0;
      arr[3] = lockTarget.position.x;
      arr[4] = lockTarget.position.y;
      arr[5] = lockTarget.position.z;
      S.laserLine.geometry.attributes.position.needsUpdate = true;
      S.laserMat.color.setHex(lockTarget.userData.coin.kind === "open" ? PAL.up : PAL.gold);
      S.laserMat.opacity = 0.45 + Math.sin(t * 6.0) * 0.25;
    } else if (S.laserMat) {
      S.laserMat.opacity = 0.0;
    }

    S.renderer.render(S.scene, S.camera);
  }

  function loop(now) {
    if (S.paused || !S.visible || document.hidden) {
      S.raf = 0;
      return;
    }
    if (!S.lastT) S.lastT = now;
    var dt = Math.min(0.05, Math.max(0.001, (now - S.lastT) / 1000));
    S.lastT = now;
    S.clock += dt;
    if (S.mode3d) {
      stepThree(dt);
    } else {
      render2DFallback(S.clock);
    }
    S.raf = requestAnimationFrame(loop);
  }

  function ensureInit() {
    if (S.inited) return true;
    var host = document.getElementById("bot-agent-3d");
    if (!host) return false;
    buildDOM(host);
    S.mode3d = initThree();
    if (!S.mode3d && S.canvas) {
      S.ctx2d = S.canvas.getContext("2d");
      AGENTS.forEach(function (ag) {
        if (!S.agentLabelEls[ag.id]) {
          var lb = el("div", "a3d-lbl", ag.nama);
          S.lblWrap.appendChild(lb);
          S.agentLabelEls[ag.id] = lb;
        }
      });
    }
    resize();
    if (window.ResizeObserver && S.stage) {
      new ResizeObserver(function () { resize(); }).observe(S.stage);
    } else {
      window.addEventListener("resize", resize);
    }
    if (window.IntersectionObserver && S.stage) {
      new IntersectionObserver(function (entries) {
        S.visible = !!(entries[0] && entries[0].isIntersecting);
        if (S.visible && !S.paused && !document.hidden && !S.raf) {
          resize();
          S.lastT = 0;
          S.raf = requestAnimationFrame(loop);
        }
      }, { threshold: 0.05 }).observe(S.stage);
    }
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden && S.visible && !S.paused && !S.raf) {
        S.lastT = 0;
        S.raf = requestAnimationFrame(loop);
      }
    });
    S.inited = true;
    if (!S.paused) {
      S.raf = requestAnimationFrame(loop);
    } else if (S.mode3d) {
      stepThree(0.016);
    } else {
      render2DFallback(0);
    }
    return true;
  }

  window.QKUK3D = {
    update: function (B, D) {
      if (!ensureInit()) return;
      parseLiveState(B, D);
      applyAgentColors();
      rebuildCoinBeacons();
      refreshChips();
      refreshFooter();
      resize();
      if (S.paused && S.mode3d) stepThree(0.016);
    },
    resize: resize
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { ensureInit(); });
  } else {
    ensureInit();
  }
})();
