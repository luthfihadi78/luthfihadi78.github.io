/* QKUK Terminal — Backtest / Tuning Agent Tab (Milestone 3B)
   External CSP-compliant module. Mounts into #bt-agent via window.QKUK_BT_AGENT.mount(DATA). */
(function () {
  "use strict";

  var NS = "http://www.w3.org/2000/svg";
  var ENGINE_ORDER = ["csrs", "rcl4h", "apex4h", "ob", "oiflush", "recovery", "smc_sweep", "ob2h", "ob4h", "ob1d", "tile", "2h", "wlign", "smc4h", "combo", "amd", "wyckoff_reclaim"];
  var ENGINE_META = {
    csrs:   { name: "MACRO CS-RS",     tf: "1h",  color: "#10B981", tvi: "60" },
    rcl4h:  { name: "RECLAIM 4H",      tf: "4h",  color: "#06B6D4", tvi: "240" },
    apex4h: { name: "APEX 4H",         tf: "4h",  color: "#38BDF8", tvi: "240" },
    ob:     { name: "BRICK",           tf: "1h",  color: "#E8965A", tvi: "60" },
    recovery:{name: "LONG RECOVERY",   tf: "5m",  color: "#2DD4BF", tvi: "5" },
    pump_a1:{ name: "JALUR 2 PUMP",    tf: "4h",  color: "#FB923C", tvi: "240" },
    smc_sweep:{name:"SMC SWEEP+OB",    tf: "5m",  color: "#38BDF8", tvi: "5" },
    oiflush:{ name: "OI FLUSH",        tf: "1h",  color: "#0EA5E9", tvi: "60" },
    ob2h:   { name: "SCALP 2H",        tf: "2h",  color: "#F5C542", tvi: "120" },
    ob4h:   { name: "BASTION 4H",      tf: "4h",  color: "#E8B04B", tvi: "240" },
    ob1d:   { name: "OB 1D",           tf: "1d",  color: "#9C7BFF", tvi: "1440" },
    tile:   { name: "TILE 30M",        tf: "30m", color: "#8BC34A", tvi: "30" },
    "2h":   { name: "HARVEST 2H",      tf: "2h",  color: "#FF6B6B", tvi: "120" },
    wlign:  { name: "WATCHER IGN",     tf: "30m", color: "#A78BFA", tvi: "30" },
    smc4h:  { name: "SMC 4H",          tf: "4h",  color: "#F472B6", tvi: "240" },
    combo:  { name: "KOMBO SHADOW",    tf: "1h",  color: "#34D399", tvi: "60" },
    amd:    { name: "ENGINE AMD",      tf: "1h",  color: "#F97316", tvi: "60" },
    wyckoff_reclaim: { name: "WYCKOFF 4H", tf: "4h", color: "#D946EF", tvi: "240" }
  };

  var STATE = {
    data: null,
    host: null,
    mounted: false,
    q: "",
    kanal: "all",
    jenis: "all",
    side: "all",
    verdict: "all",
    periode: "7",
    sort: "ts",
    selectedKey: "",
    chartTf: "",
    compView: "all",
    compFilter: "",
    compAksi: "all",
    stage3Date: "",
    stage3View: "engines",
    cliRunIdx: 0,
    runIndex: 0,
    overlays: { ob: true, fvg: true, eng: true, sr: true, disp: true, levels: true },
    prices: {},        // sym -> { p, t, src }
    pricePending: false,
    priceWait: [],
    lastPriceFetchMs: 0,
    klines: {},        // "SYM|TF" -> { bars, t, src }
    klineReqSeq: 0
  };

  function isQkukAdminSession() {
    try {
      if (typeof sessionStorage === "undefined" || !sessionStorage) return true; // non-browser unit-test VM
      var aOk = sessionStorage.getItem("qkuk_admin_ok");
      var who = sessionStorage.getItem("qkuk_admin_who");
      var cOk = sessionStorage.getItem("qkuk_creator_ok");
      return aOk === "1" && (who === "Qkuk" || cOk === "1");
    } catch (_e) {
      return false;
    }
  }

  function num(v) {
    if (v === null || v === undefined || v === "") return null;
    var f = parseFloat(v);
    return isFinite(f) ? f : null;
  }

  function fmtFixed(v, d, suffix) {
    var f = num(v);
    return f != null ? f.toFixed(d == null ? 2 : d) + (suffix || "") : "—";
  }

  function fp(v) {
    var f = num(v);
    if (f === null) return "—";
    var a = Math.abs(f);
    var d = a >= 1000 ? 2 : a >= 1 ? 4 : a >= 0.01 ? 5 : a >= 0.0001 ? 7 : 9;
    var s = f.toFixed(d);
    if (s.indexOf(".") >= 0) s = s.replace(/0+$/, "").replace(/\.$/, "");
    return s;
  }

  function sgn(v, d) {
    var f = num(v);
    if (f === null) return "—";
    var dec = d == null ? 2 : d;
    return (f > 0 ? "+" : f < 0 ? "−" : "") + Math.abs(f).toFixed(dec);
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function mk(tag, attrs) {
    var n = document.createElementNS(NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        n.setAttribute(k, String(attrs[k]));
      });
    }
    return n;
  }

  function wibDate(iso) {
    var d = iso ? new Date(iso) : new Date();
    if (isNaN(d.getTime())) d = new Date();
    return new Date(d.getTime() + 7 * 3600000).toISOString().slice(0, 10);
  }

  function engineMeta(kanal) {
    var k = String(kanal || "").toLowerCase();
    if (ENGINE_META[k]) return ENGINE_META[k];
    var clean = k.indexOf("wl") === 0 ? k.slice(2) : k;
    if (ENGINE_META[clean]) {
      return {
        name: ENGINE_META[clean].name + " WL",
        tf: ENGINE_META[clean].tf,
        color: ENGINE_META[clean].color,
        tvi: ENGINE_META[clean].tvi
      };
    }
    return { name: k.toUpperCase() || "ENGINE", tf: "1h", color: "#9DB0A7", tvi: "60" };
  }

  function allEngineKeys(data) {
    var live = (data && data.live) || {};
    var seen = {};
    var out = [];
    ENGINE_ORDER.forEach(function (k) {
      if (live[k]) { seen[k] = 1; out.push(k); }
    });
    Object.keys(live).forEach(function (k) {
      if (!seen[k] && live[k]) out.push(k);
    });
    return out;
  }

  function rowEntry(r) {
    if (!r) return null;
    return r._jenis === "watch" ? num(r.lv != null ? r.lv : r.e) : num(r.e);
  }

  function rowTf(r) {
    if (!r) return "1h";
    var tf = String(r.tf || (r.ind && r.ind.tf) || "").toLowerCase();
    if (tf && /^(5m|15m|30m|1h|2h|4h|1d)$/.test(tf)) return tf;
    return engineMeta(r._kanal).tf || "1h";
  }

  function rowKey(r) {
    return [r._kanal || "", r._jenis || "", r.ts || "", r.sym || "", r.dir || ""].join("|");
  }

  function tvUrl(sym, tf, kanal) {
    var meta = engineMeta(kanal);
    var tviMap = { "5m": "5", "15m": "15", "30m": "30", "1h": "60", "2h": "120", "4h": "240", "1d": "1440" };
    var tvi = tviMap[String(tf || "").toLowerCase()] || meta.tvi || "60";
    return "https://www.tradingview.com/chart/?symbol=BINANCE%3A" + encodeURIComponent(sym || "BTCUSDT") + ".P&interval=" + tvi;
  }

  function snapshotPriceFallback(r) {
    if (!r) return null;
    var p = num(r.last) || num(r.mark) || num(r.exit);
    if (p) return { p: p, src: "snapshot" };
    if (r.ind && num(r.ind.vwap)) return { p: num(r.ind.vwap), src: "vwap-snap" };
    var e = rowEntry(r);
    return e != null ? { p: e, src: "entry-snap" } : null;
  }

  function getLivePriceInfo(sym, r) {
    var s = String(sym || "").toUpperCase();
    var c = STATE.prices[s];
    if (c && c.p > 0) return { p: c.p, src: c.src || "binance" };
    return snapshotPriceFallback(r);
  }

  function fetchAllLivePrices(force, cb) {
    var now = Date.now();
    if (!force && STATE.lastPriceFetchMs && (now - STATE.lastPriceFetchMs) < 20000) {
      if (cb) cb();
      return;
    }
    if (STATE.pricePending) {
      if (cb) STATE.priceWait.push(cb);
      return;
    }
    STATE.pricePending = true;
    if (cb) STATE.priceWait.push(cb);

    function applyTickers(arr, srcLabel) {
      var ts = Date.now();
      var count = 0;
      if (Array.isArray(arr)) {
        arr.forEach(function (x) {
          if (x && x.symbol && isFinite(+x.price) && +x.price > 0) {
            STATE.prices[String(x.symbol).toUpperCase()] = { p: +x.price, t: ts, src: srcLabel };
            count++;
          }
        });
      }
      return count;
    }

    fetch("https://fapi.binance.com/fapi/v1/ticker/price", { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
      .then(function (arr) {
        if (!applyTickers(arr, "fapi")) throw new Error("empty fapi");
        STATE.lastPriceFetchMs = Date.now();
      })
      .catch(function () {
        return fetch("https://api.binance.com/api/v3/ticker/price", { cache: "no-store" })
          .then(function (r2) { return r2.ok ? r2.json() : []; })
          .then(function (arr2) {
            if (applyTickers(arr2, "spot")) STATE.lastPriceFetchMs = Date.now();
          })
          .catch(function () { /* offline fallback handled per row */ });
      })
      .then(function () {
        STATE.pricePending = false;
        var wait = STATE.priceWait;
        STATE.priceWait = [];
        wait.forEach(function (fn) { try { fn(); } catch (_e) {} });
      });
  }

  /* ── PASS / FAIL & Opposite-Direction Composition Evaluation ── */
  function evaluateVerdict(r, liveInfo) {
    var entry = rowEntry(r);
    var side = String(r && r.dir || "").toLowerCase();
    var live = liveInfo ? num(liveInfo.p) : null;
    if (entry === null || live === null || (side !== "long" && side !== "short")) {
      return { status: "UNKNOWN", pass: null, entry: entry, live: live, diffPct: null, src: liveInfo ? liveInfo.src : "" };
    }
    var pass = side === "long" ? (live > entry) : (live < entry);
    var diffPct = entry !== 0 ? ((live - entry) / entry * 100) : 0;
    return {
      status: pass ? "PASS" : "FAIL",
      pass: pass,
      entry: entry,
      live: live,
      diffPct: diffPct,
      src: liveInfo.src || "snapshot"
    };
  }

  function normalizeKanalVariants(kanal) {
    var k = String(kanal || "").toLowerCase();
    var out = [k];
    if (k.indexOf("wl") === 0) {
      out.push(k.slice(2));
    } else {
      out.push("wl" + k);
    }
    return out;
  }

  function findOppositeComposition(kanal, dir, ba) {
    var oppSide = String(dir || "").toLowerCase() === "long" ? "short" : "long";
    var variants = normalizeKanalVariants(kanal);
    var comps = [];
    if (ba && Array.isArray(ba.composition_breakdown)) comps = comps.concat(ba.composition_breakdown);
    if (ba && Array.isArray(ba.harness_composition)) comps = comps.concat(ba.harness_composition);

    function matchFor(minN, strictFirst) {
      var list = comps.filter(function (c) {
        if (!c || String(c.dir || "").toLowerCase() !== oppSide) return false;
        var ck = String(c.kanal || "").toLowerCase();
        var compTxt = String(c.komposisi || "").toLowerCase();
        var hit = strictFirst
          ? (ck === variants[0] || compTxt.indexOf(variants[0] + " ") === 0)
          : (variants.indexOf(ck) >= 0 || variants.some(function (v) { return compTxt.indexOf(v + " ") === 0; }));
        return hit && (num(c.n) || 0) >= minN;
      });
      list.sort(function (a, b) {
        var ar = num(a.avg_r); var br = num(b.avg_r);
        return (br == null ? -999 : br) - (ar == null ? -999 : ar);
      });
      return list[0] || null;
    }

    var best = matchFor(3, true) || matchFor(3, false) || matchFor(1, true) || matchFor(1, false);
    if (best) {
      return {
        oppSide: oppSide,
        komposisi: best.komposisi || (kanal + " · " + oppSide),
        wr: num(best.wr),
        avg_r: num(best.avg_r),
        n: num(best.n),
        source: "composition"
      };
    }

    var emList = (ba && Array.isArray(ba.engine_metrics)) ? ba.engine_metrics : [];
    var em = null;
    for (var i = 0; i < emList.length; i++) {
      if (variants.indexOf(String(emList[i].kanal || "").toLowerCase()) >= 0) {
        em = emList[i];
        break;
      }
    }
    if (em && em[oppSide] && (num(em[oppSide].n) || 0) > 0) {
      var m = em[oppSide];
      return {
        oppSide: oppSide,
        komposisi: (em.kanal || kanal) + " · " + oppSide + " · engine_metrics",
        wr: num(m.wr),
        avg_r: num(m.avg_r),
        n: num(m.n),
        source: "engine_metrics"
      };
    }

    return {
      oppSide: oppSide,
      komposisi: kanal + " · " + oppSide,
      wr: null,
      avg_r: null,
      n: 0,
      source: "fallback"
    };
  }

  function formatFailLabel(oppInfo) {
    var sideUp = String((oppInfo && oppInfo.oppSide) || "short").toUpperCase();
    var parts = [oppInfo && oppInfo.komposisi ? oppInfo.komposisi : sideUp];
    if (oppInfo && oppInfo.wr != null) parts.push("WR " + oppInfo.wr.toFixed(1) + "%");
    if (oppInfo && oppInfo.avg_r != null) parts.push((oppInfo.avg_r >= 0 ? "+" : "−") + Math.abs(oppInfo.avg_r).toFixed(3) + "R");
    return "FAIL · opposite " + sideUp + " (" + parts.join(" · ") + ")";
  }

  /* ── Queue Guidance & Session Helper ── */
  function sessionFromTs(tsStr) {
    var m = /(\d{2}):(\d{2})/.exec(String(tsStr || ""));
    if (!m) return { sesi: "—", hour: null };
    var h = parseInt(m[1], 10);
    if (h >= 7 && h < 14) return { sesi: "Asia", hour: h };
    if (h >= 14 && h < 19) return { sesi: "London", hour: h };
    if (h >= 19 && h < 23) return { sesi: "London+NY", hour: h };
    if (h >= 23 || h < 4) return { sesi: "NY", hour: h };
    return { sesi: "Post-NY", hour: h };
  }

  function queueGuidance(r, ba) {
    var side = String(r && r.dir || "").toLowerCase();
    var ind = (r && r.ind) || {};
    var disp = ind.displacement || {};
    var pd = (r && r.pd) || {};
    var reg = (ba && ba.regime) || {};
    var regLabel = String(reg.label || "NEUTRAL").toUpperCase();
    var regScore = num(reg.skor);
    var vwapZ = num(ind.vwap_z != null ? ind.vwap_z : pd.vwz);
    var pocRel = String(ind.poc_relation || "");
    var pdEv = String(pd.ev || "");
    var reasons = [];
    var score = 0;

    if (side === "long") {
      if (regLabel === "RISK_ON" || (regScore != null && regScore >= 55)) { score += 2; reasons.push("regime favors LONG (" + regLabel + ")"); }
      else if (regLabel === "RISK_OFF" || (regScore != null && regScore < 40)) { score -= 2; reasons.push("regime " + regLabel + " opposes raw LONG"); }
      if (disp.detected && disp.dir === "bull") { score += 2; reasons.push("bull displacement (" + (num(disp.body_atr) || 0).toFixed(2) + "x ATR)"); }
      if (pocRel === "ABOVE_POC") { score += 1; reasons.push("price holding ABOVE_POC"); }
      if (vwapZ != null && vwapZ <= 1.0 && vwapZ >= -1.8) { score += 1; reasons.push("VWAP z=" + vwapZ.toFixed(2) + "σ in entry band"); }
      else if (vwapZ != null && vwapZ > 1.5) { score -= 1; reasons.push("extended above VWAP (z=" + vwapZ.toFixed(2) + "σ)"); }
      if (pdEv === "ideal" || pdEv === "murah") { score += 1; reasons.push("P/D " + pdEv); }
      else if (pdEv === "mahal") { score -= 1; reasons.push("P/D mahal (premium)"); }
    } else {
      if (regLabel === "RISK_OFF" || (regScore != null && regScore <= 45)) { score += 2; reasons.push("regime favors SHORT (" + regLabel + ")"); }
      else if (regLabel === "RISK_ON" || (regScore != null && regScore > 62)) { score -= 2; reasons.push("regime " + regLabel + " opposes raw SHORT"); }
      if (disp.detected && disp.dir === "bear") { score += 2; reasons.push("bear displacement (" + (num(disp.body_atr) || 0).toFixed(2) + "x ATR)"); }
      if (pocRel === "BELOW_POC") { score += 1; reasons.push("price below POC"); }
      if (vwapZ != null && vwapZ >= -1.0 && vwapZ <= 1.8) { score += 1; reasons.push("VWAP z=" + vwapZ.toFixed(2) + "σ in short band"); }
      else if (vwapZ != null && vwapZ < -1.8) { score -= 1; reasons.push("oversold below VWAP (z=" + vwapZ.toFixed(2) + "σ)"); }
      if (pdEv === "ideal" || pdEv === "mahal") { score += 1; reasons.push("P/D " + pdEv); }
      else if (pdEv === "murah") { score -= 1; reasons.push("P/D murah (discount)"); }
    }

    var hsStatus = String((r.hs && r.hs.status) || "");
    if (hsStatus === "buka") { score += 1; reasons.push("harness status: dibuka"); }
    else if (hsStatus === "tolak" || hsStatus === "gate") { score -= 2; reasons.push("harness gated (" + hsStatus + ")"); }

    var takeNow = score >= 3;
    return {
      code: takeNow ? "TAKE_MOMENTUM" : "WAIT_CONFIRMATION",
      label: takeNow ? "take momentum immediately" : "wait for regime / pullback / 5m EMA9/21",
      shortLabel: takeNow ? "TAKE_MOMENTUM" : "WAIT_CONFIRM",
      score: score,
      reasons: reasons
    };
  }

  /* ── Build Combined 12-Engine Rows ── */
  function collectRows(data) {
    var rows = [];
    var live = (data && data.live) || {};
    var kons = {};
    var keys = allEngineKeys(data);

    keys.forEach(function (k) {
      var block = live[k] || {};
      (block.sinyal || []).forEach(function (r) {
        if (!r || !r.sym) return;
        var item = Object.assign({}, r, { _kanal: k, _jenis: "sig", _wl: !!r.wl });
        rows.push(item);
        if (!kons[r.sym]) kons[r.sym] = [];
        if (kons[r.sym].indexOf(k) < 0) kons[r.sym].push(k);
      });
      (block.pantau || []).forEach(function (r) {
        if (!r || !r.sym) return;
        var item = Object.assign({}, r, { _kanal: k, _jenis: "watch", _wl: true });
        rows.push(item);
        if (!kons[r.sym]) kons[r.sym] = [];
        if (kons[r.sym].indexOf(k) < 0) kons[r.sym].push(k);
      });
    });

    rows.forEach(function (r) {
      r._kons = kons[r.sym] || [r._kanal];
      r._key = rowKey(r);
    });
    return rows;
  }

  function filterAndSortRows(allRows, ba) {
    var today = wibDate();
    var cutoff = "";
    if (STATE.periode === "1") cutoff = today;
    else if (STATE.periode !== "all") {
      var d = new Date();
      d.setDate(d.getDate() - (parseInt(STATE.periode, 10) || 7) + 1);
      cutoff = wibDate(d.toISOString());
    }

    var filtered = allRows.filter(function (r) {
      if (STATE.kanal !== "all" && r._kanal !== STATE.kanal) return false;
      if (STATE.jenis === "sig" && r._jenis !== "sig") return false;
      if (STATE.jenis === "watch" && r._jenis !== "watch") return false;
      if (STATE.side !== "all" && String(r.dir || "").toLowerCase() !== STATE.side) return false;
      if (STATE.q && String(r.sym || "").toUpperCase().indexOf(STATE.q) < 0) return false;
      var tsDate = String(r.ts || "").slice(0, 10);
      var isOpen = String(r.st || "") === "fired" || String(r.st || "") === "open";
      if (!isOpen && cutoff) {
        if (STATE.periode === "1" && tsDate !== today) return false;
        if (STATE.periode !== "1" && tsDate < cutoff) return false;
      }
      var v = evaluateVerdict(r, getLivePriceInfo(r.sym, r));
      r._verdict = v;
      r._queue = queueGuidance(r, ba);
      if (STATE.verdict === "pass" && v.status !== "PASS") return false;
      if (STATE.verdict === "fail" && v.status !== "FAIL") return false;
      return true;
    });

    filtered.sort(function (a, b) {
      if (STATE.sort === "sym") return String(a.sym || "").localeCompare(String(b.sym || ""));
      if (STATE.sort === "pass_first") {
        var ap = a._verdict.pass === true ? 2 : a._verdict.pass === false ? 1 : 0;
        var bp = b._verdict.pass === true ? 2 : b._verdict.pass === false ? 1 : 0;
        if (bp !== ap) return bp - ap;
      } else if (STATE.sort === "fail_first") {
        var af = a._verdict.pass === false ? 2 : a._verdict.pass === true ? 1 : 0;
        var bf = b._verdict.pass === false ? 2 : b._verdict.pass === true ? 1 : 0;
        if (bf !== af) return bf - af;
      } else if (STATE.sort === "best_r") {
        var ar = num(a._jenis === "watch" ? a.r : a.pnl);
        var br = num(b._jenis === "watch" ? b.r : b.pnl);
        if ((br == null ? -999 : br) !== (ar == null ? -999 : ar)) {
          return (br == null ? -999 : br) - (ar == null ? -999 : ar);
        }
      }
      return String(b.ts || "").localeCompare(String(a.ts || ""));
    });
    return filtered;
  }

  /* ── Kline Fetch & Synthetic Fallback + Client-Side Indicator Overlays ── */
  function syntheticCandles(r, livePrice) {
    var entry = rowEntry(r) || livePrice || 1.0;
    var sl = num(r.s);
    var tp = num(r.t);
    var vwap = (r.ind && num(r.ind.vwap)) || (r.pd && num(r.pd.vwap)) || entry;
    var poc = (r.ind && num(r.ind.poc)) || entry;
    var hiRef = Math.max.apply(null, [entry, livePrice || entry, sl || entry, tp || entry, vwap, poc]);
    var loRef = Math.min.apply(null, [entry, livePrice || entry, sl || entry, tp || entry, vwap, poc]);
    var span = Math.max(entry * 0.015, hiRef - loRef);
    var base = entry;
    var target = livePrice || entry;
    var n = 56;
    var bars = [];
    var now = Date.now();
    var stepMs = 1800000;
    var symHash = 0;
    var symStr = String(r.sym || "BTCUSDT");
    for (var s = 0; s < symStr.length; s++) symHash = (symHash * 31 + symStr.charCodeAt(s)) % 997;

    var prev = base * (1 + (((symHash % 17) - 8) * 0.001));
    for (var i = 0; i < n; i++) {
      var frac = i / (n - 1);
      var drift = base + (target - base) * Math.pow(frac, 1.3);
      var wave = Math.sin(i * 0.45 + symHash) * span * 0.14 + Math.cos(i * 0.9 + symHash * 0.3) * span * 0.08;
      var o = prev;
      var c = i === n - 1 ? target : drift + wave;
      var wick = span * (0.06 + ((i * 7 + symHash) % 5) * 0.025);
      var h = Math.max(o, c) + wick;
      var l = Math.min(o, c) - wick * 0.9;
      var vol = 1000 + ((i * 173 + symHash) % 900);
      bars.push({ t: now - (n - 1 - i) * stepMs, o: o, h: h, l: l, c: c, v: vol });
      prev = c;
    }
    return bars;
  }

  function fetchKlines(sym, tf, r, livePrice, cb) {
    var key = String(sym || "").toUpperCase() + "|" + String(tf || "1h").toLowerCase();
    var cached = STATE.klines[key];
    if (cached && (Date.now() - cached.t) < 60000 && cached.bars && cached.bars.length) {
      cb(cached.bars, cached.src);
      return;
    }

    function parseBars(raw) {
      if (!Array.isArray(raw) || raw.length < 6) return null;
      var out = [];
      for (var i = 0; i < raw.length; i++) {
        var x = raw[i];
        var o = +x[1], h = +x[2], l = +x[3], c = +x[4], v = +x[5];
        if (isFinite(o) && isFinite(h) && isFinite(l) && isFinite(c)) {
          out.push({ t: +x[0], o: o, h: h, l: l, c: c, v: isFinite(v) ? v : 0 });
        }
      }
      return out.length >= 6 ? out : null;
    }

    var qSym = encodeURIComponent(String(sym || "").toUpperCase());
    var qTf = encodeURIComponent(String(tf || "1h").toLowerCase());
    fetch("https://fapi.binance.com/fapi/v1/klines?symbol=" + qSym + "&interval=" + qTf + "&limit=80", { cache: "no-store" })
      .then(function (res) { return res.ok ? res.json() : Promise.reject(res.status); })
      .then(function (raw) {
        var bars = parseBars(raw);
        if (!bars) throw new Error("invalid fapi klines");
        STATE.klines[key] = { bars: bars, t: Date.now(), src: "Binance FAPI" };
        cb(bars, "Binance FAPI");
      })
      .catch(function () {
        fetch("https://api.binance.com/api/v3/klines?symbol=" + qSym + "&interval=" + qTf + "&limit=80", { cache: "no-store" })
          .then(function (res2) { return res2.ok ? res2.json() : Promise.reject(res2.status); })
          .then(function (raw2) {
            var bars2 = parseBars(raw2);
            if (!bars2) throw new Error("invalid spot klines");
            STATE.klines[key] = { bars: bars2, t: Date.now(), src: "Binance Spot" };
            cb(bars2, "Binance Spot");
          })
          .catch(function () {
            var syn = syntheticCandles(r, livePrice);
            cb(syn, "snapshot fallback");
          });
      });
  }

  function computeCandleOverlays(bars) {
    var n = bars.length;
    var atrs = new Array(n);
    var trSum = 0;
    for (var i = 0; i < n; i++) {
      var prevC = i > 0 ? bars[i - 1].c : bars[i].o;
      var tr = Math.max(bars[i].h - bars[i].l, Math.abs(bars[i].h - prevC), Math.abs(bars[i].l - prevC));
      if (i < 14) {
        trSum += tr;
        atrs[i] = trSum / (i + 1);
      } else {
        atrs[i] = (atrs[i - 1] * 13 + tr) / 14;
      }
    }

    var displacements = [];
    var orderBlocks = [];
    var fvgs = [];
    var engulfings = [];
    var swings = [];

    for (var j = 1; j < n; j++) {
      var b = bars[j];
      var atr = atrs[j] || (b.h - b.l) || (b.c * 0.005);
      var body = Math.abs(b.c - b.o);
      if (atr > 0 && body >= 1.5 * atr) {
        displacements.push({ i: j, dir: b.c >= b.o ? "bull" : "bear", ratio: body / atr });
      }
      // Order block: opposing candle right before >= 1.2x ATR impulse
      if (j >= 2 && atr > 0 && body >= 1.2 * atr) {
        var prev = bars[j - 1];
        if (b.c > b.o && prev.c < prev.o) {
          orderBlocks.push({ i: j - 1, end: n - 1, dir: "bull", hi: prev.h, lo: prev.l });
        } else if (b.c < b.o && prev.c > prev.o) {
          orderBlocks.push({ i: j - 1, end: n - 1, dir: "bear", hi: prev.h, lo: prev.l });
        }
      }
      // FVG (3-bar imbalance)
      if (j >= 2) {
        var b0 = bars[j - 2];
        if (b.l > b0.h) {
          fvgs.push({ i: j - 1, end: n - 1, dir: "bull", hi: b.l, lo: b0.h });
        } else if (b.h < b0.l) {
          fvgs.push({ i: j - 1, end: n - 1, dir: "bear", hi: b0.l, lo: b.h });
        }
      }
      // Engulfing
      var p = bars[j - 1];
      var pBody = Math.abs(p.c - p.o);
      if (pBody > 0 && body > pBody) {
        if (b.c > b.o && p.c < p.o && b.c >= p.o && b.o <= p.c) {
          engulfings.push({ i: j, dir: "bull" });
        } else if (b.c < b.o && p.c > p.o && b.c <= p.o && b.o >= p.c) {
          engulfings.push({ i: j, dir: "bear" });
        }
      }
    }

    // Support / Resistance 3-bar pivot highs & lows (keep strongest recent levels)
    var resLevels = [];
    var supLevels = [];
    for (var k = 2; k < n - 2; k++) {
      if (bars[k].h > bars[k - 1].h && bars[k].h > bars[k - 2].h && bars[k].h >= bars[k + 1].h && bars[k].h >= bars[k + 2].h) {
        resLevels.push({ i: k, price: bars[k].h, kind: "R" });
      }
      if (bars[k].l < bars[k - 1].l && bars[k].l < bars[k - 2].l && bars[k].l <= bars[k + 1].l && bars[k].l <= bars[k + 2].l) {
        supLevels.push({ i: k, price: bars[k].l, kind: "S" });
      }
    }
    if (resLevels.length > 2) resLevels = resLevels.slice(-2);
    if (supLevels.length > 2) supLevels = supLevels.slice(-2);
    swings = resLevels.concat(supLevels);

    // Client-side VWAP & POC fallback when signal lacks ind
    var pv = 0, volTot = 0, loAll = Infinity, hiAll = -Infinity;
    bars.forEach(function (x) {
      var tp = (x.h + x.l + x.c) / 3;
      var v = x.v > 0 ? x.v : 1;
      pv += tp * v;
      volTot += v;
      if (x.l < loAll) loAll = x.l;
      if (x.h > hiAll) hiAll = x.h;
    });
    var calcVwap = volTot > 0 ? pv / volTot : null;
    var calcPoc = null;
    if (hiAll > loAll) {
      var bins = 20;
      var hist = new Array(bins).fill(0);
      var step = (hiAll - loAll) / bins;
      bars.forEach(function (x) {
        var idx = Math.max(0, Math.min(bins - 1, Math.floor(((x.h + x.l + x.c) / 3 - loAll) / step)));
        hist[idx] += (x.v > 0 ? x.v : 1);
      });
      var maxIdx = 0;
      for (var h = 1; h < bins; h++) if (hist[h] > hist[maxIdx]) maxIdx = h;
      calcPoc = loAll + (maxIdx + 0.5) * step;
    }

    return {
      displacements: displacements,
      orderBlocks: orderBlocks.slice(-4),
      fvgs: fvgs.slice(-5),
      engulfings: engulfings.slice(-6),
      swings: swings,
      calcVwap: calcVwap,
      calcPoc: calcPoc
    };
  }

  /* ── Render Live Candlestick + Indicator Overlays SVG (Riwayat equityLiveChart style) ── */
  function renderSignalChart(svg, bars, r, verdict, srcLabel) {
    if (!svg) return;
    svg.innerHTML = "";
    var W = 1200, H = 580, P = { t: 30, r: 108, b: 34, l: 74 };
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.setAttribute("preserveAspectRatio", "none");

    if (!bars || !bars.length) {
      var emptyTxt = mk("text", { x: W / 2, y: H / 2, "text-anchor": "middle" });
      emptyTxt.textContent = "menunggu data candlestick...";
      svg.appendChild(emptyTxt);
      return;
    }

    var ov = computeCandleOverlays(bars);
    var ind = (r && r.ind) || {};
    var vp = ind.vp || {};
    var pd = (r && r.pd) || {};
    var entryPx = verdict.entry;
    var livePx = verdict.live || bars[bars.length - 1].c;
    var slPx = r._jenis === "watch" ? null : num(r.s);
    var tpPx = r._jenis === "watch" ? null : num(r.t);
    var vwapPx = num(ind.vwap != null ? ind.vwap : pd.vwap) || ov.calcVwap;
    var pocPx = num(ind.poc) || ov.calcPoc;
    var vahPx = num(vp.vah);
    var valPx = num(vp.val);

    var lows = bars.map(function (b) { return b.l; });
    var highs = bars.map(function (b) { return b.h; });
    [entryPx, livePx, slPx, tpPx, vwapPx, pocPx, vahPx, valPx].forEach(function (v) {
      if (v != null && isFinite(v)) {
        // only include SL/TP in autoscaling if within reasonable 18% band of candle span
        var mid = bars[bars.length - 1].c;
        if (Math.abs(v - mid) / (mid || 1) < 0.25) {
          lows.push(v);
          highs.push(v);
        }
      }
    });

    var lo = Math.min.apply(null, lows);
    var hi = Math.max.apply(null, highs);
    if (hi <= lo) { hi = lo * 1.01 + 1e-6; lo = lo * 0.99; }
    var padTop = (hi - lo) * 0.08;
    var padBot = (hi - lo) * 0.08;
    hi += padTop;
    lo -= padBot;

    var plotW = W - P.l - P.r;
    var plotH = H - P.t - P.b;
    var step = plotW / bars.length;
    var barW = Math.max(4.5, Math.min(15, step * 0.60));
    var X = function (i) { return P.l + step * (i + 0.5); };
    var Y = function (v) { return P.t + (1 - (v - lo) / (hi - lo)) * plotH; };

    // Dot-matrix background identical to Riwayat equityLiveChart
    var defs = mk("defs");
    var pat = mk("pattern", { id: "btachartdot", width: 15, height: 15, patternUnits: "userSpaceOnUse" });
    pat.appendChild(mk("circle", { cx: 1.6, cy: 1.6, r: 1.35, style: "fill:var(--line-2)", "fill-opacity": 1 }));
    defs.appendChild(pat);
    var clip = mk("clipPath", { id: "btaplotclip" });
    clip.appendChild(mk("rect", { x: P.l, y: P.t, width: plotW, height: plotH }));
    defs.appendChild(clip);
    svg.appendChild(defs);

    svg.appendChild(mk("rect", { x: P.l, y: P.t, width: plotW, height: plotH, fill: "url(#btachartdot)", "fill-opacity": 0.62, "class": "eq-bgdots" }));

    // Horizontal grid & price axis
    var nG = 5;
    for (var g = 0; g <= nG; g++) {
      var pv = hi - (hi - lo) * g / nG;
      var yy = Y(pv);
      svg.appendChild(mk("line", { x1: P.l, x2: W - P.r, y1: yy, y2: yy, "class": "g" }));
      var lb = mk("text", { x: P.l - 7, y: yy + 3, "text-anchor": "end" });
      lb.textContent = fp(pv);
      svg.appendChild(lb);
    }

    // Vertical time ticks
    var tickIdxs = [0, Math.floor((bars.length - 1) / 3), Math.floor(2 * (bars.length - 1) / 3), bars.length - 1];
    var seenTick = {};
    tickIdxs.forEach(function (ti) {
      if (seenTick[ti] || !bars[ti]) return;
      seenTick[ti] = 1;
      svg.appendChild(mk("line", { x1: X(ti), x2: X(ti), y1: P.t, y2: P.t + plotH, "class": "eq-vgrid" }));
      var dt = new Date(bars[ti].t + 7 * 3600000);
      var lbl = !isNaN(dt.getTime()) ? dt.toISOString().slice(11, 16) : "";
      var tt = mk("text", { x: X(ti), y: H - 8, "text-anchor": "middle" });
      tt.textContent = lbl;
      svg.appendChild(tt);
    });

    var plotLayer = mk("g", { "clip-path": "url(#btaplotclip)" });
    svg.appendChild(plotLayer);

    // Value Area band (VAL..VAH)
    if (STATE.overlays.levels && vahPx != null && valPx != null && vahPx > valPx) {
      var yVah = Y(vahPx), yVal = Y(valPx);
      plotLayer.appendChild(mk("rect", {
        x: P.l, y: Math.min(yVah, yVal), width: plotW, height: Math.max(2, Math.abs(yVal - yVah)),
        "class": "bta-va-band"
      }));
    }

    // Order Blocks
    if (STATE.overlays.ob) {
      ov.orderBlocks.forEach(function (ob) {
        var y1 = Y(ob.hi), y2 = Y(ob.lo);
        var x1 = X(ob.i) - barW / 2;
        var rect = mk("rect", {
          x: x1, y: Math.min(y1, y2), width: Math.max(14, (W - P.r) - x1), height: Math.max(4, Math.abs(y2 - y1)),
          "class": "bta-ov-ob " + (ob.dir === "bull" ? "bull" : "bear")
        });
        var tOb = mk("title");
        tOb.textContent = (ob.dir === "bull" ? "Bullish OB " : "Bearish OB ") + fp(ob.lo) + " – " + fp(ob.hi);
        rect.appendChild(tOb);
        plotLayer.appendChild(rect);
      });
    }

    // Fair Value Gaps (FVG)
    if (STATE.overlays.fvg) {
      ov.fvgs.forEach(function (f) {
        var y1 = Y(f.hi), y2 = Y(f.lo);
        var x1 = X(f.i);
        var rect = mk("rect", {
          x: x1, y: Math.min(y1, y2), width: Math.max(12, (W - P.r) - x1), height: Math.max(3, Math.abs(y2 - y1)),
          "class": "bta-ov-fvg " + (f.dir === "bull" ? "bull" : "bear")
        });
        var tF = mk("title");
        tF.textContent = (f.dir === "bull" ? "Bull FVG " : "Bear FVG ") + fp(f.lo) + " – " + fp(f.hi);
        rect.appendChild(tF);
        plotLayer.appendChild(rect);
      });
    }

    // Support / Resistance swing levels
    if (STATE.overlays.sr) {
      ov.swings.forEach(function (sw) {
        var yy = Y(sw.price);
        var x1 = X(sw.i);
        var ln = mk("line", {
          x1: x1, x2: W - P.r, y1: yy, y2: yy,
          "class": "bta-ov-sr " + (sw.kind === "R" ? "res" : "sup")
        });
        var tS = mk("title");
        tS.textContent = (sw.kind === "R" ? "Resistance swing " : "Support swing ") + fp(sw.price);
        ln.appendChild(tS);
        plotLayer.appendChild(ln);
        var lblX = Math.min(W - P.r - 76, Math.max(P.l + 4, x1 + 4));
        var lbl = mk("text", { x: lblX, y: yy - 3, "class": "bta-ov-lbl " + (sw.kind === "R" ? "res" : "sup") });
        lbl.textContent = sw.kind + " " + fp(sw.price);
        plotLayer.appendChild(lbl);
      });
    }

    // Candles (wick + body, matching equityLiveChart classes)
    var dispMap = {};
    ov.displacements.forEach(function (d) { dispMap[d.i] = d; });

    bars.forEach(function (b, i) {
      var up = b.c >= b.o;
      var kls = up ? "eq-up" : "eq-dn";
      var x = X(i);
      var yO = Y(b.o), yC = Y(b.c);
      var flat = Math.abs(yC - yO) < 2.2;
      var h = flat ? 2.2 : Math.abs(yC - yO);
      var top = flat ? yO - h / 2 : Math.min(yO, yC);

      if (STATE.overlays.disp && dispMap[i]) {
        plotLayer.appendChild(mk("rect", {
          x: x - barW / 2 - 2.5, y: top - 2.5, width: barW + 5, height: h + 5, rx: 2,
          "class": "bta-ov-disp " + dispMap[i].dir
        }));
      }

      var wick = mk("line", { x1: x, x2: x, y1: Y(b.h), y2: Y(b.l), "class": "eq-wick eq-c " + kls });
      var body = mk("rect", {
        x: x - barW / 2, y: top, width: barW, height: h,
        rx: flat ? 0 : Math.min(1.5, barW / 4),
        "class": "eq-body eq-c " + kls + (flat ? " doji" : "")
      });
      var tt = mk("title");
      var dt = new Date(b.t + 7 * 3600000);
      var tsStr = !isNaN(dt.getTime()) ? dt.toISOString().slice(5, 16).replace("T", " ") : "";
      tt.textContent = tsStr + " WIB · O " + fp(b.o) + " · H " + fp(b.h) + " · L " + fp(b.l) + " · C " + fp(b.c)
        + (dispMap[i] ? " · DISP " + dispMap[i].ratio.toFixed(1) + "x ATR" : "");
      wick.appendChild(tt);
      body.appendChild(tt.cloneNode(true));
      plotLayer.appendChild(wick);
      plotLayer.appendChild(body);
    });

    // Engulfing bar markers
    if (STATE.overlays.eng) {
      ov.engulfings.forEach(function (eg) {
        var b = bars[eg.i];
        var x = X(eg.i);
        var y = eg.dir === "bull" ? Y(b.l) + 11 : Y(b.h) - 11;
        var path = eg.dir === "bull" ? "M0,-4.5 L4,3.2 L-4,3.2 Z" : "M0,4.5 L4,-3.2 L-4,-3.2 Z";
        var mkNode = mk("path", {
          d: path,
          transform: "translate(" + x.toFixed(1) + "," + y.toFixed(1) + ")",
          "class": "bta-ov-eng " + eg.dir
        });
        var tE = mk("title");
        tE.textContent = (eg.dir === "bull" ? "Bullish Engulfing" : "Bearish Engulfing");
        mkNode.appendChild(tE);
        plotLayer.appendChild(mkNode);
      });
    }

    // Horizontal indicator & trade lines (Entry, SL, TP, VWAP, POC, VAH/VAL)
    var usedRightTagYs = [];
    function placeRightTagY(desiredY, tagH) {
      var y = Math.min(H - P.b - tagH, Math.max(P.t, desiredY - tagH / 2));
      for (var tries = 0; tries < 6; tries++) {
        var clash = usedRightTagYs.some(function (uy) { return Math.abs(uy - y) < tagH + 2; });
        if (!clash) break;
        y = y + tagH + 2;
        if (y > H - P.b - tagH) y = Math.max(P.t, desiredY - tagH / 2 - (tries + 1) * (tagH + 2));
      }
      y = Math.min(H - P.b - tagH, Math.max(P.t, y));
      usedRightTagYs.push(y);
      return y;
    }

    function drawPriceLine(px, cls, labelTxt, tagCol, tagSide) {
      if (px == null || !isFinite(px) || px < lo || px > hi) return;
      var yy = Y(px);
      plotLayer.appendChild(mk("line", { x1: P.l, x2: W - P.r, y1: yy, y2: yy, "class": "bta-pline " + cls }));
      if (tagSide === "left") {
        var tl = mk("text", { x: P.l + 4, y: yy - 3, "class": "bta-plbl", style: "fill:" + tagCol });
        tl.textContent = labelTxt + " " + fp(px);
        plotLayer.appendChild(tl);
      } else {
        var tagW = 84, tagH = 16;
        var ty = placeRightTagY(yy, tagH);
        svg.appendChild(mk("rect", { x: W - P.r + 5, y: ty, width: tagW, height: tagH, rx: 3, "class": "eq-tagbox", style: "stroke:" + tagCol }));
        var tt = mk("text", { x: W - P.r + 9, y: ty + 11, "class": "eq-tag", style: "fill:" + tagCol });
        tt.textContent = labelTxt + " " + fp(px);
        svg.appendChild(tt);
      }
    }

    if (STATE.overlays.levels) {
      drawPriceLine(vahPx, "va", "VAH", "#788A81", "left");
      drawPriceLine(valPx, "va", "VAL", "#788A81", "left");
      drawPriceLine(vwapPx, "vwap", "VWAP", "#38BDF8", "left");
      drawPriceLine(pocPx, "poc", "POC", "#F5C542", "left");
      drawPriceLine(slPx, "sl", "SL", "var(--dn)", "right");
      drawPriceLine(tpPx, "tp", "TP", "var(--up)", "right");
      drawPriceLine(entryPx, "entry", "ENT", "var(--gold)", "right");
    }

    // Live price horizontal line + pulsing live dot + right tag (matching equityLiveChart)
    if (livePx != null && isFinite(livePx)) {
      var yLive = Y(Math.max(lo, Math.min(hi, livePx)));
      var liveCls = verdict.pass === true ? "eq-up" : verdict.pass === false ? "eq-dn" : "eq-flat";
      var liveCol = verdict.pass === true ? "var(--up)" : verdict.pass === false ? "var(--dn)" : "var(--fg-2)";
      svg.appendChild(mk("line", {
        x1: X(bars.length - 1) + barW / 2, x2: W - P.r + 4,
        y1: yLive, y2: yLive,
        "class": "eq-lastline " + liveCls
      }));
      svg.appendChild(mk("circle", {
        cx: X(bars.length - 1), cy: yLive, r: 3.6,
        "class": "eq-live " + liveCls,
        style: "fill:" + liveCol + ";stroke:none"
      }));
      var tagW = 84, tagH = 17;
      var tagY = placeRightTagY(yLive, tagH);
      svg.appendChild(mk("rect", { x: W - P.r + 5, y: tagY, width: tagW, height: tagH, rx: 4, "class": "eq-tagbox", style: "stroke:" + liveCol }));
      var tLive = mk("text", { x: W - P.r + 9, y: tagY + 12, "class": "eq-tag " + liveCls, style: "fill:" + liveCol });
      tLive.textContent = "LIVE " + fp(livePx);
      svg.appendChild(tLive);
    }

    // Subtle chart source caption inside SVG top-left
    var srcTxt = mk("text", { x: P.l + 6, y: P.t + 12, "class": "bta-chart-src" });
    srcTxt.textContent = (r.sym || "") + " · " + String(STATE.chartTf || rowTf(r)).toUpperCase() + " · " + (srcLabel || "candles")
      + " · OB:" + ov.orderBlocks.length + " FVG:" + ov.fvgs.length + " DISP:" + ov.displacements.length;
    svg.appendChild(srcTxt);
  }

  /* ── Accuracy Progression Mini SVG Chart ── */
  function renderAccuracySvg(svg, prog) {
    if (!svg) return;
    svg.innerHTML = "";
    var W = 620, H = 180, P = { t: 18, r: 44, b: 26, l: 44 };
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.setAttribute("preserveAspectRatio", "none");
    if (!prog || prog.length < 2) {
      var k = mk("text", { x: W / 2, y: H / 2, "text-anchor": "middle" });
      k.textContent = "belum cukup titik harian untuk grafik progresi akurasi";
      svg.appendChild(k);
      return;
    }

    var wrs = prog.map(function (p) { return num(p.wr) || 0; });
    var cwrs = prog.map(function (p) { return num(p.cum_wr) || 0; });
    var lo = Math.max(0, Math.min.apply(null, wrs.concat(cwrs)) - 8);
    var hi = Math.min(100, Math.max.apply(null, wrs.concat(cwrs)) + 8);
    if (hi <= lo) { lo = 0; hi = 100; }

    var plotW = W - P.l - P.r;
    var plotH = H - P.t - P.b;
    var X = function (i) { return P.l + (i / (prog.length - 1)) * plotW; };
    var Y = function (v) { return P.t + (1 - (v - lo) / (hi - lo)) * plotH; };

    [0, 0.5, 1].forEach(function (f) {
      var v = lo + (hi - lo) * f;
      var y = Y(v);
      svg.appendChild(mk("line", { x1: P.l, x2: W - P.r, y1: y, y2: y, "class": "g" }));
      var lb = mk("text", { x: P.l - 6, y: y + 3, "text-anchor": "end" });
      lb.textContent = v.toFixed(0) + "%";
      svg.appendChild(lb);
    });
    if (50 >= lo && 50 <= hi) {
      svg.appendChild(mk("line", { x1: P.l, x2: W - P.r, y1: Y(50), y2: Y(50), "class": "z" }));
    }

    var ptsDaily = prog.map(function (p, i) { return X(i).toFixed(1) + "," + Y(num(p.wr) || 0).toFixed(1); }).join(" ");
    var ptsCum = prog.map(function (p, i) { return X(i).toFixed(1) + "," + Y(num(p.cum_wr) || 0).toFixed(1); }).join(" ");

    svg.appendChild(mk("polyline", { points: ptsDaily, fill: "none", stroke: "#38BDF8", "stroke-width": 1.6, "stroke-dasharray": "4 3" }));
    svg.appendChild(mk("polyline", { points: ptsCum, fill: "none", stroke: "var(--up)", "stroke-width": 2.2 }));

    prog.forEach(function (p, i) {
      var cx = X(i), cy = Y(num(p.cum_wr) || 0);
      var dot = mk("circle", { cx: cx, cy: cy, r: 3, fill: "var(--up)" });
      var tt = mk("title");
      tt.textContent = p.tanggal + " · Daily WR " + (num(p.wr) || 0).toFixed(1) + "% · Cum WR " + (num(p.cum_wr) || 0).toFixed(1) + "% · NetR " + sgn(p.net_r, 2);
      dot.appendChild(tt);
      svg.appendChild(dot);

      if (i === 0 || i === prog.length - 1 || i === Math.floor(prog.length / 2)) {
        var xt = mk("text", { x: cx, y: H - 6, "text-anchor": "middle" });
        xt.textContent = String(p.tanggal || "").slice(5, 10);
        svg.appendChild(xt);
      }
    });
  }

  /* ── Inspector Builder ── */
  function renderInspector(container, r, ba) {
    container.innerHTML = "";
    if (!r) {
      container.appendChild(el("div", "bta-insp-empty", "Klik salah satu baris sinyal di tabel untuk melihat analisa PASS/FAIL, komposisi lawan arah, indikator, dan live candlestick chart."));
      return;
    }

    var liveInfo = getLivePriceInfo(r.sym, r);
    var v = evaluateVerdict(r, liveInfo);
    var qg = queueGuidance(r, ba);
    var meta = engineMeta(r._kanal);
    var tfDefault = rowTf(r);
    if (!STATE.chartTf || STATE.chartTfOwner !== r._key) {
      STATE.chartTf = tfDefault;
      STATE.chartTfOwner = r._key;
    }

    var card = el("div", "bta-insp-card " + (v.pass === true ? "is-pass" : v.pass === false ? "is-fail" : ""));

    // Top Header
    var head = el("div", "bta-insp-head");
    var left = el("div", "bta-insp-title");
    left.appendChild(el("strong", "bta-insp-sym", r.sym));
    if (r._kons && r._kons.length > 1) {
      left.appendChild(el("span", "konsen", "🔥" + r._kons.length));
    }
    var tfUp = tfDefault.toUpperCase();
    var engLabel = meta.name.toUpperCase().indexOf(tfUp) >= 0 ? meta.name : (meta.name + " " + tfUp);
    var engTag = el("span", "bta-eng-tag", engLabel);
    engTag.style.borderColor = meta.color;
    engTag.style.color = meta.color;
    left.appendChild(engTag);
    left.appendChild(el("span", "side " + (r.dir === "long" ? "long" : "short"), String(r.dir || "").toUpperCase()));
    left.appendChild(el("span", "bta-type-tag", r._jenis === "watch" ? "👁 WATCHLIST" : "⚡ SIGNAL"));
    left.appendChild(el("span", "bta-ts-tag", (r.ts || "—") + " WIB"));
    head.appendChild(left);

    var acts = el("div", "bta-insp-acts");
    var tvLink = el("a", "bta-act-btn", "TradingView ↗");
    tvLink.href = tvUrl(r.sym, STATE.chartTf, r._kanal);
    tvLink.target = "_blank";
    tvLink.rel = "noopener noreferrer";
    tvLink.addEventListener("click", function (ev) { ev.stopPropagation(); });
    acts.appendChild(tvLink);

    var shareBtn = el("button", "bta-act-btn", "📤 Share");
    shareBtn.type = "button";
    shareBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      openShareForRow(r, v);
    });
    acts.appendChild(shareBtn);
    head.appendChild(acts);
    card.appendChild(head);

    // PASS / FAIL Verdict Banner + Opposite Composition
    var verdictBox = el("div", "bta-verdict " + (v.pass === true ? "pass" : v.pass === false ? "fail" : "unk"));
    var vMain = el("div", "bta-verdict-main");
    if (v.pass === true) {
      vMain.appendChild(el("span", "bta-vbadge pass", "PASS"));
      vMain.appendChild(el("span", "bta-vtxt",
        String(r.dir || "").toUpperCase() + " valid: live " + fp(v.live)
        + (r.dir === "long" ? " > " : " < ") + "entry " + fp(v.entry)
        + " (" + sgn(v.diffPct, 2) + "%)"));
    } else if (v.pass === false) {
      var opp = findOppositeComposition(r._kanal, r.dir, ba);
      vMain.appendChild(el("span", "bta-vbadge fail", "FAIL"));
      vMain.appendChild(el("span", "bta-vtxt fail-opp", formatFailLabel(opp)));
    } else {
      vMain.appendChild(el("span", "bta-vbadge unk", "PENDING"));
      vMain.appendChild(el("span", "bta-vtxt", "Entry atau harga live belum tersedia"));
    }
    verdictBox.appendChild(vMain);

    var vSub = el("div", "bta-verdict-sub");
    vSub.textContent = "Entry: " + fp(v.entry)
      + " · Live (" + (v.src || "—") + "): " + fp(v.live)
      + (r._jenis !== "watch" ? (" · SL: " + fp(r.s) + (r.slp ? " (" + r.slp + "%)" : "") + " · TP: " + fp(r.t)) : "");
    verdictBox.appendChild(vSub);
    card.appendChild(verdictBox);

    // Main Inspector Vertical Layout: Full-Width Large Live Candle Chart on Top, Telemetry Cards Stacked Below
    var split = el("div", "bta-insp-split");

    // Chart Panel
    var chartWrap = el("div", "bta-chart-panel");
    var chartBar = el("div", "bta-chart-bar");
    var tfGroup = el("div", "bta-tf-sw");
    ["15m", "30m", "1h", "2h", "4h", "1d"].forEach(function (tfOpt) {
      var b = el("button", "bta-tf-btn" + (STATE.chartTf === tfOpt ? " on" : ""), tfOpt.toUpperCase());
      b.type = "button";
      b.addEventListener("click", function () {
        STATE.chartTf = tfOpt;
        renderInspector(container, r, ba);
      });
      tfGroup.appendChild(b);
    });
    chartBar.appendChild(tfGroup);

    var ovGroup = el("div", "bta-ov-sw");
    [
      ["ob", "OB"],
      ["fvg", "FVG"],
      ["eng", "Engulf"],
      ["sr", "S/R"],
      ["disp", "Disp"],
      ["levels", "VWAP/POC/SL/TP"]
    ].forEach(function (pair) {
      var btn = el("button", "bta-ov-btn" + (STATE.overlays[pair[0]] ? " on" : ""), pair[1]);
      btn.type = "button";
      btn.addEventListener("click", function () {
        STATE.overlays[pair[0]] = !STATE.overlays[pair[0]];
        renderInspector(container, r, ba);
      });
      ovGroup.appendChild(btn);
    });
    chartBar.appendChild(ovGroup);
    chartWrap.appendChild(chartBar);

    var eqBox = el("div", "bta-eq-box");
    var svg = mk("svg", { "class": "ch bta-candle-svg", role: "img", "aria-label": "Live candlestick and indicator overlay chart for " + r.sym });
    eqBox.appendChild(svg);
    chartWrap.appendChild(eqBox);

    var legend = el("div", "bta-chart-legend");
    [
      ["OB", "var(--up)"],
      ["FVG", "#F5C542"],
      ["Engulf", "#A78BFA"],
      ["S/R", "var(--fg-3)"],
      ["Disp", "#38BDF8"],
      ["VWAP", "#38BDF8"],
      ["POC", "#F5C542"],
      ["Entry", "var(--gold)"],
      ["SL", "var(--dn)"],
      ["TP", "var(--up)"]
    ].forEach(function (item) {
      var sp = el("span", "bta-leg-item");
      var dot = el("i");
      dot.style.background = item[1];
      sp.appendChild(dot);
      sp.appendChild(document.createTextNode(item[0]));
      legend.appendChild(sp);
    });
    chartWrap.appendChild(legend);
    split.appendChild(chartWrap);

    // Right Telemetry Stack
    var sideStack = el("div", "bta-insp-stack");

    // 1. Regime & Queue Guidance
    var reg = (ba && ba.regime) || {};
    var regCard = el("div", "bta-tel-card");
    regCard.appendChild(el("div", "bta-tel-h", "Regime & Queue Guidance"));
    var qBadge = el("div", "bta-q-badge " + (qg.code === "TAKE_MOMENTUM" ? "take" : "wait"),
      (qg.code === "TAKE_MOMENTUM" ? "▶ " : "⏳ ") + qg.label);
    regCard.appendChild(qBadge);
    var regRows = el("div", "bta-tel-rows");
    addKvRow(regRows, "Regime", (reg.skor != null ? reg.skor + "/100 · " : "") + (reg.label || "—"),
      String(reg.label || "").indexOf("ON") >= 0 ? "pos" : String(reg.label || "").indexOf("OFF") >= 0 ? "neg" : "warn");
    addKvRow(regRows, "BTC 1h / Breadth", sgn(reg.btc_1h, 2) + "% · " + (reg.breadth_naik_pct != null ? reg.breadth_naik_pct + "% up" : "—"));
    regRows.appendChild(el("div", "bta-tel-note", qg.reasons.slice(0, 4).join(" · ") || "standard queue gate"));
    regCard.appendChild(regRows);
    sideStack.appendChild(regCard);

    var flow = r.orderflow || {};
    var flowCard = el("div", "bta-tel-card");
    flowCard.appendChild(el("div", "bta-tel-h", "14 · Orderflow 5m · Bayangan"));
    var flowRows = el("div", "bta-tel-rows");
    addKvRow(flowRows, "Setup", flow.status || "WAIT");
    addKvRow(flowRows, "Sesi NY / AMDX", (flow.session || "—") + " / " + (flow.phase || "—"));
    ["TSO", "TDO", "TWO", "TMO", "TYO"].forEach(function (key) {
      var level = (flow.opens || {})[key];
      addKvRow(flowRows, key + (key === flow.nearest ? " · terdekat" : ""), level ? level + " · " + ((flow.relative || {})[key] || "") : "—");
    });
    if (flow.vwap != null) {
      addKvRow(flowRows, "VWAP / Z", Number(Number(flow.vwap).toPrecision(7)) + " / " + flow.z + "σ");
      addKvRow(flowRows, "Manipulasi vs TSO", flow.manipulation || "—");
      addKvRow(flowRows, "Zona / reaksi", (flow.location || "—") + " · " + (flow.zone || "—"));
      addKvRow(flowRows, "CVD", flow.divergence || "—");
    }
    var frames14=flow.liquidity||{}, five14=frames14["5m"];
    if(five14){
      addKvRow(flowRows,"Buy-side / Sell-side", (five14.bsl||"—")+" / "+(five14.ssl||"—"));
      addKvRow(flowRows,"Pivot baru",five14.formed===1?"SSL":five14.formed===-1?"BSL":"—");
      addKvRow(flowRows,"Sapuan 5m",flow.sweep_side?flow.sweep_side+" @ "+five14.swept_level:"—");
      addKvRow(flowRows,"Inducement",five14.inducement?(five14.inducement+(five14.retest_at?" · retest":" · tunggu")):"—");
      addKvRow(flowRows,"Urutan 5m",five14.trigger_at?five14.event+" → retest → "+(five14.trend===1?"SSL · long":"BSL · short"):"Belum lengkap");
      ["5m","15m","1h","2h","4h","1d"].forEach(function(tf){
        var s=frames14[tf];
        addKvRow(flowRows,"Struktur "+tf,s?(s.trend?(s.event==="initial"?"Awal":s.event)+(s.trend===1?" ↑":" ↓"):"Netral"):"Data kurang");
      });
      flowRows.appendChild(el("div","bta-tel-note","Level dari pivot terkonfirmasi. Sapuan memerlukan penutupan kembali. R12 hanya untuk evaluasi."));
    }
    flowRows.appendChild(el("div", "bta-tel-note", (flow.reason || "Data belum tersedia.") + " " + (flow.action || "Tanpa suara eksekusi.")));
    flowCard.appendChild(flowRows);
    sideStack.appendChild(flowCard);

    var smcM = flow.smc_mtf || r.smc_mtf;
    if (smcM && smcM.stages) {
      var smcCard = el("div", "bta-tel-card");
      smcCard.appendChild(el("div", "bta-tel-h", "R13 · Checklist 7-Tahap SMC & MTF OB/EMA50"));
      var smcRows = el("div", "bta-tel-rows");
      var vCls = smcM.verdict === "Kandidat LONG" ? "pos" : smcM.verdict === "Kandidat SHORT" ? "neg" : "warn";
      addKvRow(smcRows, "Kesimpulan 7-Tahap", smcM.verdict || "tidak valid", vCls);
      addKvRow(smcRows, "Sideways Sweep", (smcM.sideways ? "Ya" : "Tidak") + (smcM.chop != null ? " (CHOP " + Number(smcM.chop).toFixed(1) + ")" : "") + " · " + (smcM.sideways_verdict || "tidak valid"));
      [
        ["1. BOS / MSS", smcM.stages.bos_mss],
        ["2. Retest Inducement", smcM.stages.retest_inducement],
        ["3. Liquidity (BSL/SSL)", smcM.stages.liquidity_pool],
        ["4. Order Block MTF", smcM.stages.order_block],
        ["5. Sweep & Reclaim/Reject", smcM.stages.sweep_reclaim_or_reject],
        ["6. Konfirmasi Struktur", smcM.stages.structure_confirm]
      ].forEach(function (st) {
        addKvRow(smcRows, st[0], st[1] ? "✓ LOLOS" : "— BELUM", st[1] ? "pos" : "");
      });
      if (smcM.mtf_ema50) {
        addKvRow(smcRows, "EMA 50 MTF (5m–4h)", "Bull " + (smcM.mtf_ema50.bull_n || 0) + " · Bear " + (smcM.mtf_ema50.bear_n || 0) + " / " + (smcM.mtf_ema50.avail_n || 0));
      }
      if (smcM.mtf_ob) {
        addKvRow(smcRows, "OB MTF (5m–4h)", "Bull " + (smcM.mtf_ob.bull_n || 0) + " · Bear " + (smcM.mtf_ob.bear_n || 0));
      }
      if (smcM.usdtd_bias) {
        addKvRow(smcRows, "USDT.D Macro", smcM.usdtd_bias + (smcM.usdtd_aligned === true ? " ✓" : smcM.usdtd_aligned === false ? " ✕" : ""), smcM.usdtd_aligned === true ? "pos" : smcM.usdtd_aligned === false ? "neg" : "");
      }
      smcCard.appendChild(smcRows);
      sideStack.appendChild(smcCard);
    }

    // 2. Signal Composition & Optimal Hours
    var compCard = el("div", "bta-tel-card");
    compCard.appendChild(el("div", "bta-tel-h", "Signal Composition & Optimal Hours"));
    var compRows = el("div", "bta-tel-rows");
    var skTxt = (r.sk != null ? Math.round(num(r.sk)) + " (" + (r.sk_kelas || "—") + ")" : "—");
    addKvRow(compRows, "Skor Komposisi", skTxt, r.sk_kelas === "layak" ? "pos" : r.sk_kelas === "hindari" ? "neg" : "warn");
    if (r.sk_alasan) {
      compRows.appendChild(el("div", "bta-tel-note", r.sk_alasan));
    }
    var sess = sessionFromTs(r.ts);
    var hrs = (ba && Array.isArray(ba.optimal_hours)) ? ba.optimal_hours : [];
    var bestHr = hrs.slice().sort(function (a, b) { return (num(b.avg_r) || -9) - (num(a.avg_r) || -9); })[0];
    var curHr = hrs.filter(function (h) { return h.sesi === sess.sesi; })[0];
    if (curHr) {
      addKvRow(compRows, "Sesi Sinyal (" + curHr.sesi + " " + curHr.hours_wib + ")",
        "WR " + curHr.wr + "% · " + sgn(curHr.avg_r, 3) + "R · n" + curHr.n,
        num(curHr.avg_r) > 0 ? "pos" : "neg");
    }
    if (bestHr) {
      addKvRow(compRows, "Best Session",
        bestHr.sesi + " (" + bestHr.hours_wib + " WIB) · WR " + bestHr.wr + "% · " + sgn(bestHr.avg_r, 3) + "R", "pos");
    }
    compCard.appendChild(compRows);
    sideStack.appendChild(compCard);

    // 3. Read Indicators (VWAP, VP, POC, Displacement, P/D, EQH/EQL, MTF)
    var indCard = el("div", "bta-tel-card");
    indCard.appendChild(el("div", "bta-tel-h", "Read Indicators · Stage 2 + SMC"));
    var ind = (r && r.ind) || {};
    var vp = ind.vp || {};
    var disp = ind.displacement || {};
    var pd = (r && r.pd) || {};
    var indRows = el("div", "bta-tel-rows");
    addKvRow(indRows, "VWAP / Z",
      fp(ind.vwap != null ? ind.vwap : pd.vwap) + " · z=" + sgn(ind.vwap_z != null ? ind.vwap_z : pd.vwz, 2) + "σ (" + (ind.vwap_zona || "—") + ")");
    addKvRow(indRows, "POC / Relation",
      fp(ind.poc) + " (" + (ind.poc_dist_pct != null ? sgn(ind.poc_dist_pct, 2) + "% · " : "") + (ind.poc_relation || "—") + ")");
    addKvRow(indRows, "Volume Profile",
      "VAL " + fp(vp.val) + " – VAH " + fp(vp.vah) + " (" + (vp.pos || "—") + ")");
    var dispBodyAtr = num(disp.body_atr);
    var dispVolRatio = num(disp.vol_ratio);
    var pdPos = num(pd.pos);
    addKvRow(indRows, "Displacement",
      disp.detected
        ? (String(disp.dir || "").toUpperCase() + " · " + (dispBodyAtr != null ? dispBodyAtr.toFixed(2) : "0.00") + "x ATR · vol " + (dispVolRatio != null ? dispVolRatio.toFixed(2) : "0.00") + "x" + (disp.fvg_aligned ? " · FVG✓" : ""))
        : ("none (" + (dispBodyAtr != null ? dispBodyAtr.toFixed(2) + "x ATR" : "—") + ")"),
      disp.detected ? "pos" : "");
    addKvRow(indRows, "P/D · EQH/EQL",
      (pd.z || "—") + (pdPos != null ? " " + pdPos.toFixed(2) : "")
        + (pd.eqh ? " · EQH@" + fp(pd.eqh.lv) : "")
        + (pd.eql ? " · EQL@" + fp(pd.eql.lv) : ""));
    indCard.appendChild(indRows);

    if (ind.mtf && typeof ind.mtf === "object") {
      var mtfBox = el("div", "bta-mtf-grid");
      ["15m", "30m", "1h", "2h", "4h", "1d"].forEach(function (mtfKey) {
        var m = ind.mtf[mtfKey];
        if (!m || m.vwap == null) return;
        var dInfo = m.displacement || {};
        var ch = el("span", "bta-mtf-chip" + (dInfo.detected ? " disp" : ""));
        ch.textContent = mtfKey + " · z" + sgn(m.vwap_z, 1) + " · " + (m.poc_relation === "ABOVE_POC" ? "▲POC" : m.poc_relation === "BELOW_POC" ? "▼POC" : "POC")
          + (dInfo.detected ? " ⚡" + (dInfo.dir || "") : "");
        ch.title = mtfKey.toUpperCase() + " VWAP " + fp(m.vwap) + " · POC " + fp(m.poc) + " · VAH " + fp(m.vah) + " / VAL " + fp(m.val);
        mtfBox.appendChild(ch);
      });
      if (mtfBox.childNodes.length) indCard.appendChild(mtfBox);
    }

    sideStack.appendChild(indCard);
    split.appendChild(sideStack);
    card.appendChild(split);
    container.appendChild(card);

    var reqId = ++STATE.klineReqSeq;
    fetchKlines(r.sym, STATE.chartTf, r, v.live, function (bars, srcLabel) {
      if (reqId !== STATE.klineReqSeq) return;
      renderSignalChart(svg, bars, r, v, srcLabel);
    });
  }

  function addKvRow(parent, k, val, cls) {
    var row = el("div", "bta-kv");
    row.appendChild(el("span", "bta-k", k));
    row.appendChild(el("b", "bta-v " + (cls || ""), val));
    parent.appendChild(row);
  }

  function openShareForRow(r, v) {
    if (!window.QKUK_SHARE || !window.QKUK_SHARE.open) return;
    var isW = r._jenis === "watch";
    var meta = engineMeta(r._kanal);
    var pnlR = isW ? num(r.r) : num(r.pnl);
    var closed = isW ? Boolean(r.h) : (r.st === "closed");
    var sl = isW ? null : num(r.s);
    var tp = isW ? null : num(r.t);
    var exitPx = null;
    if (closed && pnlR != null) {
      if (pnlR > 0 && tp != null) exitPx = tp;
      else if (pnlR < 0 && sl != null) exitPx = sl;
    }
    window.QKUK_SHARE.open({
      sym: r.sym,
      dir: r.dir,
      entry: v.entry,
      last: v.live,
      exit: exitPx,
      sl: sl,
      tp: tp,
      leverage: (STATE.data && STATE.data.bot && num(STATE.data.bot.leverage)) || 10,
      pnlR: pnlR,
      kanal: (isW ? "WL " : "") + meta.name,
      status: closed ? (pnlR > 0 ? "WIN · TARGET HIT" : pnlR < 0 ? "LOSS · STOP HIT" : "CLOSED") : (isW ? "WATCHLIST" : "SINYAL AKTIF"),
      waktu: (r.ts_kirim || r.ts || "") + " WIB",
      kind: closed ? "closed" : "signal"
    });
  }

  /* ── Render Section Blocks ── */
  function renderSignalsSection(host, data, ba) {
    var sec = el("div", "bta-sec");
    sec.id = "bta-sec-signals";
    var sh = el("div", "sec-h");
    var h2 = el("h2");
    h2.innerHTML = "<i>&gt;</i> Enriched Signals &amp; Watchlists";
    sh.appendChild(h2);
    sh.appendChild(el("span", "hint", allEngineKeys(data).length + " kanal · klik baris untuk inspector, PASS/FAIL & live chart"));
    sec.appendChild(sh);

    // Filter Toolbar
    var tools = el("div", "bta-tools");

    var inpQ = el("input", "bta-in");
    inpQ.type = "search";
    inpQ.placeholder = "search pair… (e.g. STRKUSDT)";
    inpQ.value = STATE.q;
    inpQ.setAttribute("aria-label", "Search signals by pair");
    inpQ.addEventListener("input", function () {
      STATE.q = inpQ.value.trim().toUpperCase();
      updateTableAndInspector();
    });
    tools.appendChild(inpQ);

    var selEng = el("select", "bta-sel");
    selEng.setAttribute("aria-label", "Filter by engine");
    selEng.appendChild(new Option("semua engine (12)", "all"));
    allEngineKeys(data).forEach(function (k) {
      var m = engineMeta(k);
      selEng.appendChild(new Option(m.name + " (" + k + ")", k));
    });
    selEng.value = STATE.kanal;
    selEng.addEventListener("change", function () { STATE.kanal = selEng.value; updateTableAndInspector(); });
    tools.appendChild(selEng);

    var selType = el("select", "bta-sel");
    selType.setAttribute("aria-label", "Filter signal or watchlist");
    [["all", "signal + watchlist"], ["sig", "signal only"], ["watch", "watchlist only"]].forEach(function (o) {
      selType.appendChild(new Option(o[1], o[0]));
    });
    selType.value = STATE.jenis;
    selType.addEventListener("change", function () { STATE.jenis = selType.value; updateTableAndInspector(); });
    tools.appendChild(selType);

    var selSide = el("select", "bta-sel");
    selSide.setAttribute("aria-label", "Filter by side");
    [["all", "all sides"], ["long", "long only"], ["short", "short only"]].forEach(function (o) {
      selSide.appendChild(new Option(o[1], o[0]));
    });
    selSide.value = STATE.side;
    selSide.addEventListener("change", function () { STATE.side = selSide.value; updateTableAndInspector(); });
    tools.appendChild(selSide);

    var selVerd = el("select", "bta-sel");
    selVerd.setAttribute("aria-label", "Filter by PASS or FAIL");
    [["all", "PASS + FAIL"], ["pass", "PASS only"], ["fail", "FAIL only"]].forEach(function (o) {
      selVerd.appendChild(new Option(o[1], o[0]));
    });
    selVerd.value = STATE.verdict;
    selVerd.addEventListener("change", function () { STATE.verdict = selVerd.value; updateTableAndInspector(); });
    tools.appendChild(selVerd);

    var selPer = el("select", "bta-sel");
    selPer.setAttribute("aria-label", "Filter by period");
    [["1", "hari ini"], ["7", "7 hari"], ["30", "30 hari"], ["all", "semua"]].forEach(function (o) {
      selPer.appendChild(new Option(o[1], o[0]));
    });
    selPer.value = STATE.periode;
    selPer.addEventListener("change", function () { STATE.periode = selPer.value; updateTableAndInspector(); });
    tools.appendChild(selPer);

    var selSort = el("select", "bta-sel");
    selSort.setAttribute("aria-label", "Sort rows");
    [["ts", "terbaru"], ["pass_first", "PASS dulu"], ["fail_first", "FAIL dulu"], ["best_r", "R terbaik"], ["sym", "pair A–Z"]].forEach(function (o) {
      selSort.appendChild(new Option(o[1], o[0]));
    });
    selSort.value = STATE.sort;
    selSort.addEventListener("change", function () { STATE.sort = selSort.value; updateTableAndInspector(); });
    tools.appendChild(selSort);

    var btnRef = el("button", "bta-btn-ref", "↻ Live Harga");
    btnRef.type = "button";
    btnRef.addEventListener("click", function () {
      btnRef.disabled = true;
      btnRef.textContent = "⏳ Fetching…";
      fetchAllLivePrices(true, function () {
        btnRef.disabled = false;
        btnRef.textContent = "↻ Live Harga";
        updateTableAndInspector();
      });
    });
    tools.appendChild(btnRef);
    sec.appendChild(tools);

    var statsRow = el("div", "bta-sig-stats");
    sec.appendChild(statsRow);

    var inspHost = el("div", "bta-insp-host");
    inspHost.id = "bta-inspector";
    sec.appendChild(inspHost);

    var tw = el("div", "tw bta-sig-tw");
    sec.appendChild(tw);

    function updateTableAndInspector() {
      var allRows = collectRows(data);
      var rows = filterAndSortRows(allRows, ba);

      var nPass = 0, nFail = 0, nMom = 0;
      rows.forEach(function (r) {
        if (r._verdict.pass === true) nPass++;
        else if (r._verdict.pass === false) nFail++;
        if (r._queue && r._queue.code === "TAKE_MOMENTUM") nMom++;
      });

      statsRow.innerHTML = "";
      [
        ["baris", rows.length + " / " + allRows.length, ""],
        ["PASS", String(nPass), "pos"],
        ["FAIL", String(nFail), "neg"],
        ["TAKE_MOMENTUM", String(nMom), "pos"],
        ["Live Source", STATE.lastPriceFetchMs ? "Binance Ticker (cached)" : "Snapshot / Fetching…", ""]
      ].forEach(function (st) {
        var ch = el("span", "bc-chip " + st[2]);
        ch.appendChild(el("b", null, st[0]));
        ch.appendChild(el("span", null, st[1]));
        statsRow.appendChild(ch);
      });

      var livePassEl = document.getElementById("bta-live-pass-val");
      var livePassSubEl = document.getElementById("bta-live-pass-sub");
      if (livePassEl) {
        var totEval = nPass + nFail;
        var passRate = totEval > 0 ? (100 * nPass / totEval) : null;
        livePassEl.textContent = passRate != null ? passRate.toFixed(1) + "%" : "—";
        livePassEl.className = "bta-tune-val " + (passRate != null && passRate >= 50 ? "pos" : passRate != null ? "neg" : "");
        if (livePassSubEl) {
          livePassSubEl.textContent = nPass + " PASS / " + nFail + " FAIL · " + (STATE.lastPriceFetchMs ? "Binance Live" : "Snapshot");
        }
      }

      var selected = null;
      if (STATE.selectedKey) {
        for (var i = 0; i < rows.length; i++) {
          if (rows[i]._key === STATE.selectedKey) { selected = rows[i]; break; }
        }
      }
      if (!selected && rows.length) {
        selected = rows[0];
        STATE.selectedKey = selected._key;
      }

      renderInspector(inspHost, selected, ba);

      tw.innerHTML = "";
      if (!rows.length) {
        tw.appendChild(el("div", "empty", "Tidak ada sinyal/watchlist cocok dengan filter."));
        return;
      }

      var tbl = el("table", "bta-tbl");
      var thead = el("thead");
      var htr = el("tr");
      ["", "Time WIB", "Pair", "Engine", "Type", "Side", "Entry", "Live", "PASS / FAIL", "VWAP · POC · Disp", "Queue", "P/D", "Result", "Pick", "Share"].forEach(function (h) {
        var th = el("th", null, h);
        if (h === "Entry" || h === "Live" || h === "Result") th.style.textAlign = "right";
        htr.appendChild(th);
      });
      thead.appendChild(htr);
      tbl.appendChild(thead);

      var tb = el("tbody");
      rows.slice(0, 180).forEach(function (r) {
        var tr = el("tr", "bta-sig-row" + (r._key === STATE.selectedKey ? " sel" : ""));
        tr.tabIndex = 0;
        tr.setAttribute("role", "button");
        tr.setAttribute("aria-label", "Inspect " + r.sym + " " + r._kanal + " " + r.dir);

        // 1. TV cell (nested link with stopPropagation)
        var tdTv = el("td");
        var aTv = document.createElement("a");
        aTv.className = "tv";
        aTv.href = tvUrl(r.sym, rowTf(r), r._kanal);
        aTv.target = "_blank";
        aTv.rel = "noopener noreferrer";
        aTv.title = "Open " + r.sym + " on TradingView";
        aTv.addEventListener("click", function (ev) { ev.stopPropagation(); });
        aTv.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 20h18"/><path d="M7 20V9"/><path d="M12 20V4"/><path d="M17 20v-7"/></svg>';
        tdTv.appendChild(aTv);
        tr.appendChild(tdTv);

        // 2. Time WIB
        tr.appendChild(el("td", "dim", r.ts || "—"));

        // 3. Pair + consensus
        var tdSym = el("td", "sym");
        tdSym.textContent = r.sym;
        if (r._kons && r._kons.length > 1) {
          tdSym.appendChild(document.createTextNode(" "));
          tdSym.appendChild(el("span", "konsen", "🔥" + r._kons.length));
        }
        if (r._wl && r._jenis === "sig") {
          tdSym.appendChild(el("span", "wlbadge", "👁 WL"));
        }
        tr.appendChild(tdSym);

        // 4. Engine
        var meta = engineMeta(r._kanal);
        var tdEng = el("td", "st", meta.name);
        tdEng.style.color = meta.color;
        tr.appendChild(tdEng);

        // 5. Type
        tr.appendChild(el("td", "st", r._jenis === "watch" ? "👁 WL" : "⚡ SIG"));

        // 6. Side
        var tdSide = el("td");
        tdSide.appendChild(el("span", "side " + (r.dir === "long" ? "long" : "short"), r.dir || "—"));
        tr.appendChild(tdSide);

        // 7. Entry
        tr.appendChild(el("td", "n", fp(r._verdict.entry)));

        // 8. Live
        var tdLive = el("td", "n", fp(r._verdict.live));
        tdLive.title = r._verdict.src || "live price";
        tr.appendChild(tdLive);

        // 9. PASS / FAIL
        var tdVf = el("td");
        var v = r._verdict;
        if (v.pass === true) {
          tdVf.appendChild(el("span", "bta-pf pass", "PASS " + sgn(v.diffPct, 2) + "%"));
        } else if (v.pass === false) {
          var opp = findOppositeComposition(r._kanal, r.dir, ba);
          var fBadge = el("span", "bta-pf fail", "FAIL · opp " + opp.oppSide.toUpperCase());
          fBadge.title = formatFailLabel(opp);
          tdVf.appendChild(fBadge);
        } else {
          tdVf.appendChild(el("span", "bta-pf unk", "—"));
        }
        tr.appendChild(tdVf);

        // 10. VWAP · POC · Disp badges
        var tdInd = el("td", "bta-ind-cell");
        var ind = r.ind || {};
        var disp = ind.displacement || {};
        if (ind.vwap_z != null) {
          var vz = num(ind.vwap_z);
          tdInd.appendChild(el("span", "bta-ibadge " + (vz < 0 ? "pos" : vz > 0 ? "neg" : ""), "VWAP " + sgn(vz, 1) + "σ"));
        }
        if (ind.poc_relation) {
          tdInd.appendChild(el("span", "bta-ibadge", ind.poc_relation === "ABOVE_POC" ? "▲POC" : ind.poc_relation === "BELOW_POC" ? "▼POC" : "@POC"));
        }
        if (disp.detected) {
          tdInd.appendChild(el("span", "bta-ibadge disp", "⚡" + (disp.dir || "") + " " + (num(disp.body_atr) || 0).toFixed(1) + "x"));
        }
        if (!tdInd.childNodes.length) tdInd.textContent = "—";
        tr.appendChild(tdInd);

        // 11. Queue guidance
        var tdQ = el("td");
        var q = r._queue;
        var qChip = el("span", "bta-qchip " + (q.code === "TAKE_MOMENTUM" ? "take" : "wait"), q.shortLabel);
        qChip.title = q.label + "\n" + q.reasons.join(" · ");
        tdQ.appendChild(qChip);
        tr.appendChild(tdQ);

        // 12. P/D
        var tdPd = el("td", "st");
        if (r.pd && r.pd.z) {
          var pCls = r.pd.ev === "ideal" ? "pos" : (r.pd.ev === "mahal" || r.pd.ev === "murah") ? "neg" : "warn";
          tdPd.appendChild(el("span", "bc-chip " + pCls, (r.pd.z === "DISCOUNT" ? "DISC" : r.pd.z === "PREMIUM" ? "PREM" : "0.5")));
        } else {
          tdPd.textContent = "—";
          tdPd.classList.add("dim");
        }
        tr.appendChild(tdPd);

        // 13. Result R / Status
        var rVal = num(r._jenis === "watch" ? r.r : r.pnl);
        var tdR = el("td", "n");
        if (rVal != null) {
          tdR.textContent = sgn(rVal, 2) + "R";
          tdR.style.color = rVal > 0 ? "var(--up)" : rVal < 0 ? "var(--dn)" : "var(--fg-3)";
        } else {
          tdR.textContent = r._jenis === "watch" ? (r.h || "watch") : (r.st || "open");
          tdR.classList.add("st");
          if (r.st === "fired") tdR.classList.add("open");
        }
        tr.appendChild(tdR);

        // 14. Pick (read-only chip, stopPropagation, zero admin correction UI)
        var tdPk = el("td", "st");
        if (r.apick) {
          var pkBtn = el("button", "apbadge " + (r.apick.win === 1 ? "apwin" : r.apick.win === 0 ? "aploss" : "apopen"));
          pkBtn.type = "button";
          pkBtn.textContent = (r.apick.side === "long" ? "▲" : "▼") + (r.apick.win === 1 ? " W" : r.apick.win === 0 ? " L" : " ·");
          pkBtn.title = "Pick: " + (r.apick.side || r.dir) + (r.apick.note ? " — " + r.apick.note : "");
          pkBtn.addEventListener("click", function (ev) { ev.stopPropagation(); });
          tdPk.appendChild(pkBtn);
        } else {
          tdPk.textContent = "—";
          tdPk.classList.add("dim");
        }
        tr.appendChild(tdPk);

        // 15. Share button (stopPropagation)
        var tdSh = el("td", "st");
        var shBtn = el("button", "sig-share-btn", "📤");
        shBtn.type = "button";
        shBtn.title = "Bagikan kartu sinyal";
        shBtn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          openShareForRow(r, r._verdict);
        });
        tdSh.appendChild(shBtn);
        tr.appendChild(tdSh);

        function selectThisRow() {
          STATE.selectedKey = r._key;
          Array.prototype.forEach.call(tb.querySelectorAll("tr.bta-sig-row.sel"), function (x) {
            x.classList.remove("sel");
          });
          tr.classList.add("sel");
          renderInspector(inspHost, r, ba);
          inspHost.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }

        tr.addEventListener("click", selectThisRow);
        tr.addEventListener("keydown", function (ev) {
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            selectThisRow();
          }
        });
        tb.appendChild(tr);
      });

      tbl.appendChild(tb);
      tw.appendChild(tbl);
    }

    updateTableAndInspector();
    host.appendChild(sec);

    // Fetch live prices asynchronously and refresh table/inspector when ready
    fetchAllLivePrices(false, function () {
      if (STATE.data === data && document.getElementById("bta-inspector")) {
        updateTableAndInspector();
      }
    });

    return {
      filterByKanal: function (k) {
        STATE.kanal = k;
        selEng.value = k;
        updateTableAndInspector();
        sec.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    };
  }

  function renderEngineMetrics(host, ba, onPickEngine) {
    var sec = el("div", "bta-sec");
    sec.id = "bta-sec-engines";
    var sh = el("div", "sec-h");
    var h2 = el("h2");
    h2.innerHTML = "<i>&gt;</i> Per-Engine Signal &amp; Watchlist Accuracy";
    sh.appendChild(h2);
    sh.appendChild(el("span", "hint", "klik kartu engine untuk filter tabel di atas"));
    sec.appendChild(sh);

    var list = (ba && Array.isArray(ba.engine_metrics))
      ? ba.engine_metrics.filter(function (em) { return String(em.kanal || "").toLowerCase() !== "pump_a1"; })
      : [];
    if (!list.length) {
      sec.appendChild(el("div", "empty", "Belum ada metrik engine di data.json."));
      host.appendChild(sec);
      return;
    }

    var grid = el("div", "bta-eng-grid");
    list.forEach(function (em) {
      var card = el("button", "bta-eng-card");
      card.type = "button";
      var meta = engineMeta(em.kanal);
      card.style.borderTopColor = meta.color;

      var top = el("div", "bta-eng-top");
      top.appendChild(el("b", null, em.nama || meta.name));
      top.appendChild(el("span", "bta-eng-code", String(em.kanal || "").toUpperCase()));
      card.appendChild(top);

      var rows = el("div", "rows");
      function addR(lbl, val, cls) {
        var r = el("div", "row");
        r.appendChild(el("span", "l", lbl));
        r.appendChild(el("span", "d"));
        r.appendChild(el("span", "v " + (cls || ""), val));
        rows.appendChild(r);
      }
      var sWr = num(em.sig_wr), sEv = num(em.sig_ev);
      addR("signal (n" + (em.sig_n || 0) + ")",
        (em.sig_n ? ((sWr != null ? sWr.toFixed(1) + "%" : "—") + " · " + sgn(sEv, 3) + "R") : "—"),
        !em.sig_n ? "mut" : (sEv > 0 ? "pos" : "neg"));
      var wWr = num(em.wl_wr), wEv = num(em.wl_ev);
      addR("watchlist (n" + (em.wl_n || 0) + ")",
        (em.wl_n ? ((wWr != null ? wWr.toFixed(1) + "%" : "—") + " · " + sgn(wEv, 3) + "R") : "—"),
        !em.wl_n ? "mut" : (wEv > 0 ? "pos" : "neg"));

      var lM = em.long || {}, sM = em.short || {};
      var lWr = num(lM.wr), sWrSide = num(sM.wr);
      addR("LONG / SHORT",
        (lM.n ? ((lWr != null ? lWr.toFixed(0) + "%" : "—") + "(n" + lM.n + ")") : "0")
          + " / " + (sM.n ? ((sWrSide != null ? sWrSide.toFixed(0) + "%" : "—") + "(n" + sM.n + ")") : "0"),
        "mut");
      card.appendChild(rows);

      card.addEventListener("click", function () {
        if (onPickEngine && em.kanal) onPickEngine(em.kanal);
      });
      grid.appendChild(card);
    });
    sec.appendChild(grid);
    host.appendChild(sec);
  }


  function renderDailyReview(host, ba) {
    var sec = el("div", "bta-sec");
    sec.id = "bta-sec-daily";
    var sh = el("div", "sec-h");
    var h2 = el("h2");
    h2.innerHTML = "<i>&gt;</i> Daily Evaluation Agent Report";
    sh.appendChild(h2);
    var dr = (ba && ba.daily_review) || {};
    sh.appendChild(el("span", "hint", "evaluasi harian bot & seluruh sinyal · tanggal " + (dr.tanggal || "—") + " · jendela " + (dr.jendela_hari || 14) + " hari"));
    sec.appendChild(sh);

    var grid = el("div", "bta-daily-grid");

    // Left: Daily Summary Card
    var card = el("div", "op-card bta-daily-card");
    var oh = el("div", "op-h");
    oh.appendChild(el("span", null, "daily_review_latest"));
    oh.appendChild(el("b", null, dr.backtest_run_id || dr.tanggal || "—"));
    card.appendChild(oh);

    var kpis = el("div", "bta-daily-kpis");
    function addK(lbl, sub, wr, netR, n) {
      var box = el("div", "op-cell " + (num(netR) > 0 ? "good" : num(netR) < 0 ? "bad" : ""));
      box.appendChild(el("span", "op-l", lbl));
      box.appendChild(el("span", "op-v", "WR " + (num(wr) != null ? num(wr).toFixed(1) + "%" : "—") + " · " + sgn(netR, 2) + "R"));
      box.appendChild(el("span", "op-v op-kecil", "n=" + (n || 0) + (sub ? " · " + sub : "")));
      kpis.appendChild(box);
    }
    var bh = dr.bot_hari || {}, bj = dr.bot_jendela || {}, shh = dr.sinyal_hari || {}, sj = dr.sinyal_jendela || {};
    addK("Bot Hari Ini", "PF " + (bh.pf || "—"), bh.wr, bh.net_r, bh.n);
    addK("Bot Jendela " + (dr.jendela_hari || 14) + "D", "PF " + (bj.pf || "—"), bj.wr, bj.net_r, bj.n);
    addK("Sinyal Hari Ini", "PF " + (shh.pf || "—"), shh.wr, shh.net_r, shh.n);
    addK("Sinyal Jendela " + (dr.jendela_hari || 14) + "D", "ilmu=" + (dr.ilmu_n || 0), sj.wr, sj.net_r, sj.n);
    card.appendChild(kpis);

    if (dr.catatan) {
      card.appendChild(el("p", "cap", dr.catatan));
    }

    if (Array.isArray(dr.ranking_engine) && dr.ranking_engine.length) {
      var rWrap = el("div", "bta-sub-list");
      rWrap.appendChild(el("div", "bta-sub-h", "Top Engine Ranking (Daily Review)"));
      dr.ranking_engine.slice(0, 6).forEach(function (rk) {
        var row = el("div", "bta-rank-row");
        row.appendChild(el("span", "bta-rank-nm", rk.kanal + " · " + rk.dir + " (n" + rk.n + ")"));
        row.appendChild(el("span", num(rk.avg_r) >= 0 ? "pos" : "neg", "WR " + (num(rk.wr) || 0).toFixed(1) + "% · " + sgn(rk.avg_r, 3) + "R"));
        row.appendChild(el("span", "bta-aksi-chip " + String(rk.aksi || "").toLowerCase(), rk.aksi || "—"));
        rWrap.appendChild(row);
      });
      card.appendChild(rWrap);
    }
    grid.appendChild(card);

    // Right: Daily Reports History Table
    var histCard = el("div", "op-card bta-daily-card");
    var hh = el("div", "op-h");
    hh.appendChild(el("span", null, "daily_reports_history"));
    var hist = (ba && Array.isArray(ba.daily_reports_history)) ? ba.daily_reports_history : [];
    hh.appendChild(el("b", null, hist.length + " hari"));
    histCard.appendChild(hh);

    var tw = el("div", "tw bta-hist-tw");
    if (!hist.length) {
      tw.appendChild(el("div", "empty", "Belum ada riwayat evaluasi harian."));
    } else {
      var tbl = el("table", "bta-mini-tbl");
      var thd = el("thead");
      var trH = el("tr");
      ["Tanggal", "Bot n", "Bot WR", "Bot NetR", "Sig n", "Sig WR", "Sig NetR", "WL WR"].forEach(function (h) {
        trH.appendChild(el("th", null, h));
      });
      thd.appendChild(trH);
      tbl.appendChild(thd);
      var tb = el("tbody");
      hist.slice().reverse().forEach(function (d) {
        var tr = el("tr");
        tr.appendChild(el("td", null, d.tanggal));
        tr.appendChild(el("td", "n", String(d.bot_n || 0)));
        tr.appendChild(el("td", "n", d.bot_n ? (num(d.bot_wr) || 0).toFixed(1) + "%" : "—"));
        var bNet = el("td", "n", d.bot_n ? sgn(d.bot_net_r, 2) + "R" : "—");
        if (d.bot_n) bNet.style.color = num(d.bot_net_r) >= 0 ? "var(--up)" : "var(--dn)";
        tr.appendChild(bNet);
        tr.appendChild(el("td", "n", String(d.sig_n || 0)));
        tr.appendChild(el("td", "n", d.sig_n ? (num(d.sig_wr) || 0).toFixed(1) + "%" : "—"));
        var sNet = el("td", "n", d.sig_n ? sgn(d.sig_net_r, 2) + "R" : "—");
        if (d.sig_n) sNet.style.color = num(d.sig_net_r) >= 0 ? "var(--up)" : "var(--dn)";
        tr.appendChild(sNet);
        tr.appendChild(el("td", "n", d.wl_n ? (num(d.wl_wr) || 0).toFixed(1) + "%" : "—"));
        tb.appendChild(tr);
      });
      tbl.appendChild(tb);
      tw.appendChild(tbl);
    }
    histCard.appendChild(tw);
    grid.appendChild(histCard);

    sec.appendChild(grid);
    host.appendChild(sec);
  }


  function renderCompositionAndProgression(host, ba) {
    var sec = el("div", "bta-sec");
    sec.id = "bta-sec-comp";
    var sh = el("div", "sec-h");
    var h2 = el("h2");
    h2.innerHTML = "<i>&gt;</i> Agent Harness Composition &amp; Accuracy Progression";
    sh.appendChild(h2);
    sh.appendChild(el("span", "hint", "winrate per komposisi · progresi akurasi harian · jam optimal"));
    sec.appendChild(sh);

    // Accuracy Progression Chart + Optimal Hours
    var topGrid = el("div", "bta-prog-grid");

    var progCard = el("div", "card");
    var pHead = el("div", "card-h");
    pHead.appendChild(el("h3", null, "Daily Accuracy Progression (Signals WR% vs Cumulative WR%)"));
    var pLg = el("div", "lg");
    pLg.innerHTML = '<span><i style="background:#38BDF8"></i>Daily WR%</span><span><i style="background:var(--up)"></i>Cum WR%</span>';
    pHead.appendChild(pLg);
    progCard.appendChild(pHead);
    var progSvg = mk("svg", { "class": "ch", role: "img", "aria-label": "Daily accuracy progression chart" });
    var progList = (ba && Array.isArray(ba.accuracy_progression)) ? ba.accuracy_progression : [];
    renderAccuracySvg(progSvg, progList);
    progCard.appendChild(progSvg);
    topGrid.appendChild(progCard);

    var hrCard = el("div", "op-card");
    var hrH = el("div", "op-h");
    hrH.appendChild(el("span", null, "Optimal Trading Hours (WIB)"));
    hrH.appendChild(el("b", null, "sesi & winrate"));
    hrCard.appendChild(hrH);
    var hrs = (ba && Array.isArray(ba.optimal_hours)) ? ba.optimal_hours : [];
    var hrRows = el("div", "bta-hr-list");
    if (!hrs.length) {
      hrRows.appendChild(el("div", "empty", "Belum ada data jam optimal."));
    } else {
      hrs.forEach(function (h) {
        var row = el("div", "bta-hr-row");
        row.appendChild(el("span", "bta-hr-sesi", h.sesi + " (" + h.hours_wib + " WIB)"));
        row.appendChild(el("span", num(h.avg_r) >= 0 ? "pos" : "neg",
          "Sig WR " + (num(h.wr) || 0).toFixed(1) + "% · " + sgn(h.avg_r, 3) + "R (n" + (h.n || 0) + ")"));
        row.appendChild(el("span", "dim", "Bot " + (h.bot_n ? ((num(h.bot_wr) || 0).toFixed(0) + "% n" + h.bot_n) : "0")));
        hrRows.appendChild(row);
      });
    }
    hrCard.appendChild(hrRows);
    topGrid.appendChild(hrCard);
    sec.appendChild(topGrid);

    // Composition Breakdown Table
    var compCard = el("div", "op-card bta-comp-card");
    var ch = el("div", "op-h");
    ch.appendChild(el("span", null, "Composition Breakdown (Winrate & Avg R per Komposisi)"));
    var compTools = el("div", "bta-comp-tools");

    var swAll = el("button", "bta-pill" + (STATE.compView === "all" ? " on" : ""), "All Signals (" + ((ba.composition_breakdown || []).length) + ")");
    swAll.type = "button";
    var swHar = el("button", "bta-pill" + (STATE.compView === "harness" ? " on" : ""), "Harness Bot (" + ((ba.harness_composition || []).length) + ")");
    swHar.type = "button";
    compTools.appendChild(swAll);
    compTools.appendChild(swHar);

    var inpC = el("input", "bta-in-sm");
    inpC.type = "search";
    inpC.placeholder = "filter komposisi / kanal…";
    inpC.value = STATE.compFilter;
    compTools.appendChild(inpC);
    ch.appendChild(compTools);
    compCard.appendChild(ch);

    var compTw = el("div", "tw bta-comp-tw");
    compCard.appendChild(compTw);

    function renderCompTable() {
      swAll.classList.toggle("on", STATE.compView === "all");
      swHar.classList.toggle("on", STATE.compView === "harness");
      var src = STATE.compView === "harness" ? (ba.harness_composition || []) : (ba.composition_breakdown || []);
      var fTxt = STATE.compFilter.trim().toLowerCase();
      var rows = src.filter(function (c) {
        if (!fTxt) return true;
        return String(c.komposisi || "").toLowerCase().indexOf(fTxt) >= 0
          || String(c.kanal || "").toLowerCase().indexOf(fTxt) >= 0
          || String(c.aksi || "").toLowerCase().indexOf(fTxt) >= 0;
      });
      compTw.innerHTML = "";
      if (!rows.length) {
        compTw.appendChild(el("div", "empty", "Tidak ada komposisi cocok."));
        return;
      }
      var tbl = el("table", "bta-mini-tbl");
      var thd = el("thead");
      var htr = el("tr");
      ["Komposisi", "Kanal", "Side", "N", "WR%", "Avg R", "Net R", "Aksi", "Saran"].forEach(function (lbl) {
        htr.appendChild(el("th", null, lbl));
      });
      thd.appendChild(htr);
      tbl.appendChild(thd);
      var tb = el("tbody");
      rows.forEach(function (c) {
        var tr = el("tr");
        tr.appendChild(el("td", "sym", c.komposisi || "—"));
        tr.appendChild(el("td", "st", c.kanal || "—"));
        var tdS = el("td");
        tdS.appendChild(el("span", "side " + (c.dir === "long" ? "long" : "short"), c.dir || "—"));
        tr.appendChild(tdS);
        tr.appendChild(el("td", "n", String(c.n || 0)));
        tr.appendChild(el("td", "n", (num(c.wr) != null ? num(c.wr).toFixed(1) + "%" : "—")));
        var tdAvg = el("td", "n", sgn(c.avg_r, 3) + "R");
        tdAvg.style.color = num(c.avg_r) >= 0 ? "var(--up)" : "var(--dn)";
        tr.appendChild(tdAvg);
        var tdNet = el("td", "n", sgn(c.net_r, 2) + "R");
        tdNet.style.color = num(c.net_r) >= 0 ? "var(--up)" : "var(--dn)";
        tr.appendChild(tdNet);
        var tdAk = el("td");
        tdAk.appendChild(el("span", "bta-aksi-chip " + String(c.aksi || "").toLowerCase(), c.aksi || "—"));
        tr.appendChild(tdAk);
        tr.appendChild(el("td", "dim", c.saran || "—"));
        tb.appendChild(tr);
      });
      tbl.appendChild(tb);
      compTw.appendChild(tbl);
    }

    swAll.addEventListener("click", function () { STATE.compView = "all"; renderCompTable(); });
    swHar.addEventListener("click", function () { STATE.compView = "harness"; renderCompTable(); });
    inpC.addEventListener("input", function () { STATE.compFilter = inpC.value; renderCompTable(); });
    renderCompTable();

    sec.appendChild(compCard);
    host.appendChild(sec);
  }


  function extractStage3Date(run) {
    if (!run || typeof run !== "object") return "";
    if (run.extra && run.extra.tanggal) return String(run.extra.tanggal).slice(0, 10);
    var rid = String(run.run_id || "");
    var m1 = rid.match(/stage3-daily-tune-(\d{4}-\d{2}-\d{2})/);
    if (m1) return m1[1];
    var m2 = String(run.title || "").match(/(\d{4}-\d{2}-\d{2})/);
    if (m2) return m2[1];
    return String(run.ts_wib || "").slice(0, 10) || "—";
  }

  function buildRunCardDetail(container, run) {
    container.innerHTML = "";
    if (!run) return;
    var base = run.baseline || {}, cand = run.candidate || {}, delt = run.delta || {};
    var mGrid = el("div", "bta-run-metrics");
    [
      ["Trades", (base.n != null ? base.n : "—") + " → " + (cand.n != null ? cand.n : "—"), ""],
      ["Winrate", (base.wr != null ? base.wr + "%" : "—") + " → " + (cand.wr != null ? cand.wr + "%" : "—"),
        (delt.wr != null ? sgn(delt.wr, 1) + "%" : ""), num(delt.wr) >= 0 ? "pos" : "neg"],
      ["Avg R", sgn(base.avg_r, 3) + " → " + sgn(cand.avg_r, 3),
        (delt.avg_r != null ? sgn(delt.avg_r, 3) + "R" : ""), num(delt.avg_r) >= 0 ? "pos" : "neg"],
      ["Net R", sgn(base.net_r, 2) + " → " + sgn(cand.net_r, 2),
        (delt.net_r != null ? sgn(delt.net_r, 2) + "R" : ""), num(delt.net_r) >= 0 ? "pos" : "neg"],
      ["Profit Factor", (base.pf != null ? base.pf : "—") + " → " + (cand.pf != null ? cand.pf : "—"), ""],
      ["Max DD R", sgn(base.max_dd_r, 2) + " → " + sgn(cand.max_dd_r, 2),
        (delt.max_dd_r != null ? sgn(delt.max_dd_r, 2) + "R" : ""), num(delt.max_dd_r) >= 0 ? "pos" : "neg"]
    ].forEach(function (m) {
      var box = el("div", "bta-rm-cell");
      box.appendChild(el("span", "bta-rm-l", m[0]));
      box.appendChild(el("b", "bta-rm-v", m[1]));
      if (m[2]) box.appendChild(el("small", "bta-rm-d " + (m[3] || ""), m[2]));
      mGrid.appendChild(box);
    });
    container.appendChild(mGrid);

    if (Array.isArray(run.changes) && run.changes.length) {
      var chBox = el("div", "bta-term-changes");
      chBox.appendChild(el("div", "bta-sub-h", "Updated Changes"));
      var ul = el("ul", "bta-chg-list");
      run.changes.forEach(function (ch) {
        ul.appendChild(el("li", null, ch));
      });
      chBox.appendChild(ul);
      container.appendChild(chBox);
    }

    var subGrid = el("div", "bta-run-subgrid");
    if (Array.isArray(run.component_deltas) && run.component_deltas.length) {
      var cWrap = el("div", "tw bta-run-tw");
      var t1 = el("table", "bta-mini-tbl");
      t1.innerHTML = "<thead><tr><th>Component</th><th>Before</th><th>After</th><th>Δ WR</th><th>Δ R</th></tr></thead>";
      var tb1 = el("tbody");
      run.component_deltas.forEach(function (cd) {
        var tr = el("tr");
        tr.appendChild(el("td", "sym", cd.component || "—"));
        tr.appendChild(el("td", "n", fmtFixed(cd.wr_before, 1, "%")));
        tr.appendChild(el("td", "n", fmtFixed(cd.wr_after, 1, "%")));
        var dWr = el("td", "n", cd.delta_wr != null ? sgn(cd.delta_wr, 1) + "%" : "—");
        dWr.style.color = num(cd.delta_wr) >= 0 ? "var(--up)" : "var(--dn)";
        tr.appendChild(dWr);
        var dR = el("td", "n", cd.delta_r != null ? sgn(cd.delta_r, 2) + "R" : "—");
        dR.style.color = num(cd.delta_r) >= 0 ? "var(--up)" : "var(--dn)";
        tr.appendChild(dR);
        tb1.appendChild(tr);
      });
      t1.appendChild(tb1);
      cWrap.appendChild(t1);
      subGrid.appendChild(cWrap);
    }
    if (Array.isArray(run.per_engine) && run.per_engine.length) {
      var eWrap = el("div", "tw bta-run-tw");
      var t2 = el("table", "bta-mini-tbl");
      t2.innerHTML = "<thead><tr><th>Engine</th><th>Long (n · WR · NetR)</th><th>Short (n · WR · NetR)</th></tr></thead>";
      var tb2 = el("tbody");
      run.per_engine.forEach(function (pe) {
        var tr = el("tr");
        tr.appendChild(el("td", "sym", pe.engine || "—"));
        var l = pe.long || {}, s = pe.short || {};
        var lCell = el("td", "n", l.n ? (l.n + " · " + fmtFixed(l.wr, 1, "%") + " · " + sgn(l.net_r, 2) + "R") : "0");
        if (l.n) lCell.style.color = num(l.net_r) >= 0 ? "var(--up)" : "var(--dn)";
        var sCell = el("td", "n", s.n ? (s.n + " · " + fmtFixed(s.wr, 1, "%") + " · " + sgn(s.net_r, 2) + "R") : "0");
        if (s.n) sCell.style.color = num(s.net_r) >= 0 ? "var(--up)" : "var(--dn)";
        tr.appendChild(lCell);
        tr.appendChild(sCell);
        tb2.appendChild(tr);
      });
      t2.appendChild(tb2);
      eWrap.appendChild(t2);
      subGrid.appendChild(eWrap);
    }
    if (subGrid.childNodes.length) container.appendChild(subGrid);
    if (run.report_paths) {
      container.appendChild(el("div", "bta-term-foot",
        "run_id: " + (run.run_id || "—")
        + (run.report_paths.json ? " · json: " + run.report_paths.json : "")
        + (run.report_paths.md ? " · md: " + run.report_paths.md : "")));
    }
  }

  function renderBacktestRunLog(host, ba) {
    var sec = el("div", "bta-sec");
    sec.id = "bta-sec-runs";
    var sh = el("div", "sec-h");
    var h2 = el("h2");
    h2.innerHTML = "<i>&gt;</i> Persistent CLI Backtest &amp; Stage 3 Tuning Log";
    sh.appendChild(h2);
    sh.appendChild(el("span", "hint", "1 tabel terpadu Stage 3 dengan filter tanggal + tabel ringkas CLI backtest"));
    sec.appendChild(sh);

    var runs = (ba && Array.isArray(ba.backtest_runs)) ? ba.backtest_runs.slice() : [];
    if (!runs.length) {
      sec.appendChild(el("div", "empty", "Belum ada entri di logs/backtest_runs.jsonl."));
      host.appendChild(sec);
      return;
    }

    // Separate & deduplicate Stage 3 by YYYY-MM-DD (keep latest per day)
    var s3Map = {};
    var cliRuns = [];
    runs.forEach(function (run) {
      var st = String(run.stage || "").toLowerCase();
      if (st === "stage3") {
        var dKey = extractStage3Date(run);
        var prev = s3Map[dKey];
        if (!prev || String(run.ts_wib || "") >= String(prev.ts_wib || "")) {
          s3Map[dKey] = run;
        }
      } else {
        cliRuns.push(run);
      }
    });
    var s3Dates = Object.keys(s3Map).sort().reverse();
    cliRuns.reverse();

    // 1. ONE Unified Stage 3 Daily Tuning Card + Table with Date Filter
    if (s3Dates.length) {
      if (!STATE.stage3Date || !s3Map[STATE.stage3Date]) STATE.stage3Date = s3Dates[0];

      var s3Card = el("div", "bta-term-card bta-s3-unified");
      s3Card.id = "bta-s3-card";

      var top = el("div", "bta-term-head bta-s3-head");
      var titleBox = el("div", "bta-term-title");
      titleBox.appendChild(el("span", "bta-stage-pill", "STAGE 3"));
      titleBox.appendChild(el("b", null, "Daily Evaluation & Queue Tuning (Filter Tanggal)"));
      top.appendChild(titleBox);

      var filterBar = el("div", "bta-s3-controls");
      var lblD = el("label", "bta-s3-lbl", "Tanggal:");
      lblD.setAttribute("for", "bta-s3-date");
      filterBar.appendChild(lblD);

      var selDate = el("select", "bta-sel bta-s3-select");
      selDate.id = "bta-s3-date";
      s3Dates.forEach(function (d) {
        var opt = document.createElement("option");
        opt.value = d;
        opt.textContent = d;
        if (d === STATE.stage3Date) opt.selected = true;
        selDate.appendChild(opt);
      });
      filterBar.appendChild(selDate);

      var pillBox = el("div", "bta-s3-date-pills");
      pillBox.id = "bta-s3-pills";
      s3Dates.slice(0, 7).forEach(function (d) {
        var p = el("button", "bta-pill" + (d === STATE.stage3Date ? " on" : ""), d.slice(5, 10));
        p.type = "button";
        p.setAttribute("data-date", d);
        p.title = "Filter Stage 3 tanggal " + d;
        p.addEventListener("click", function () {
          STATE.stage3Date = d;
          selDate.value = d;
          renderSelectedStage3();
        });
        pillBox.appendChild(p);
      });
      filterBar.appendChild(pillBox);
      top.appendChild(filterBar);
      s3Card.appendChild(top);

      var viewBar = el("div", "bta-s3-viewbar");
      var metaSpan = el("span", "bta-term-meta");
      metaSpan.id = "bta-s3-meta";
      viewBar.appendChild(metaSpan);

      var tabBox = el("div", "bta-comp-tools");
      [
        ["engines", "Per-Engine LONG / SHORT"],
        ["deltas", "Component Δ WR / NetR"],
        ["combos", "Best LONG & SHORT Combos"]
      ].forEach(function (vw) {
        var b = el("button", "bta-pill" + (STATE.stage3View === vw[0] ? " on" : ""), vw[1]);
        b.type = "button";
        b.setAttribute("data-s3view", vw[0]);
        b.addEventListener("click", function () {
          STATE.stage3View = vw[0];
          renderSelectedStage3();
        });
        tabBox.appendChild(b);
      });
      viewBar.appendChild(tabBox);
      s3Card.appendChild(viewBar);

      var kpiWrap = el("div", "bta-run-metrics");
      kpiWrap.id = "bta-s3-kpis";
      s3Card.appendChild(kpiWrap);

      var chgWrap = el("div", "bta-term-changes");
      chgWrap.id = "bta-s3-changes";
      s3Card.appendChild(chgWrap);

      var tw = el("div", "tw bta-s3-tw");
      var tbl = el("table", "bta-mini-tbl");
      tbl.id = "bta-s3-unified-table";
      tw.appendChild(tbl);
      s3Card.appendChild(tw);

      var footWrap = el("div", "bta-term-foot");
      footWrap.id = "bta-s3-foot";
      s3Card.appendChild(footWrap);

      function renderSelectedStage3() {
        var dCur = STATE.stage3Date || s3Dates[0];
        var run = s3Map[dCur] || s3Map[s3Dates[0]];
        Array.prototype.slice.call(pillBox.querySelectorAll(".bta-pill")).forEach(function (p) {
          p.classList.toggle("on", p.getAttribute("data-date") === dCur);
        });
        Array.prototype.slice.call(tabBox.querySelectorAll(".bta-pill")).forEach(function (p) {
          p.classList.toggle("on", p.getAttribute("data-s3view") === STATE.stage3View);
        });
        metaSpan.textContent = (run.ts_wib || "—") + " · " + (run.window_days || 14) + "d · " + (run.aturan_hash || "—");

        var base = run.baseline || {}, cand = run.candidate || {}, delt = run.delta || {};
        kpiWrap.innerHTML = "";
        [
          ["Trades", (base.n != null ? base.n : "—") + " → " + (cand.n != null ? cand.n : "—"), ""],
          ["Winrate", (base.wr != null ? base.wr + "%" : "—") + " → " + (cand.wr != null ? cand.wr + "%" : "—"),
            (delt.wr != null ? sgn(delt.wr, 1) + "%" : ""), num(delt.wr) >= 0 ? "pos" : "neg"],
          ["Avg R", sgn(base.avg_r, 3) + " → " + sgn(cand.avg_r, 3),
            (delt.avg_r != null ? sgn(delt.avg_r, 3) + "R" : ""), num(delt.avg_r) >= 0 ? "pos" : "neg"],
          ["Net R", sgn(base.net_r, 2) + " → " + sgn(cand.net_r, 2),
            (delt.net_r != null ? sgn(delt.net_r, 2) + "R" : ""), num(delt.net_r) >= 0 ? "pos" : "neg"],
          ["Profit Factor", (base.pf != null ? base.pf : "—") + " → " + (cand.pf != null ? cand.pf : "—"), ""],
          ["Max DD R", sgn(base.max_dd_r, 2) + " → " + sgn(cand.max_dd_r, 2),
            (delt.max_dd_r != null ? sgn(delt.max_dd_r, 2) + "R" : ""), num(delt.max_dd_r) >= 0 ? "pos" : "neg"]
        ].forEach(function (m) {
          var box = el("div", "bta-rm-cell");
          box.appendChild(el("span", "bta-rm-l", m[0]));
          box.appendChild(el("b", "bta-rm-v", m[1]));
          if (m[2]) box.appendChild(el("small", "bta-rm-d " + (m[3] || ""), m[2]));
          kpiWrap.appendChild(box);
        });

        chgWrap.innerHTML = "";
        var extraHr = (run.extra && run.extra.harness_review) || (dCur === ((ba.daily_review || {}).tanggal) ? ba.harness_review : null);
        if (extraHr && Array.isArray(extraHr.rekomendasi) && extraHr.rekomendasi.length) {
          var hrStrip = el("div", "bta-s3-hrstrip", "Agent Harness Review: " + extraHr.rekomendasi.join(" · "));
          chgWrap.appendChild(hrStrip);
        }
        if (Array.isArray(run.changes) && run.changes.length) {
          var ul = el("ul", "bta-chg-list");
          run.changes.forEach(function (ch) { ul.appendChild(el("li", null, ch)); });
          chgWrap.appendChild(ul);
        }

        tbl.innerHTML = "";
        var tb = el("tbody");
        if (STATE.stage3View === "deltas") {
          tbl.innerHTML = "<thead><tr><th>Component (Engine × Side)</th><th>WR Before</th><th>WR After</th><th>Δ WR</th><th>Δ R</th></tr></thead>";
          var cds = Array.isArray(run.component_deltas) ? run.component_deltas : [];
          if (!cds.length) {
            var tr0 = el("tr");
            var td0 = el("td", "dim", "Belum ada component_deltas pada tanggal " + dCur + ".");
            td0.colSpan = 5;
            tr0.appendChild(td0);
            tb.appendChild(tr0);
          } else {
            cds.forEach(function (cd) {
              var tr = el("tr");
              tr.appendChild(el("td", "sym", cd.component || "—"));
              tr.appendChild(el("td", "n", fmtFixed(cd.wr_before, 1, "%")));
              tr.appendChild(el("td", "n", fmtFixed(cd.wr_after, 1, "%")));
              var dWr = el("td", "n", cd.delta_wr != null ? sgn(cd.delta_wr, 1) + "%" : "—");
              dWr.style.color = num(cd.delta_wr) >= 0 ? "var(--up)" : "var(--dn)";
              tr.appendChild(dWr);
              var dR = el("td", "n", cd.delta_r != null ? sgn(cd.delta_r, 2) + "R" : "—");
              dR.style.color = num(cd.delta_r) >= 0 ? "var(--up)" : "var(--dn)";
              tr.appendChild(dR);
              tb.appendChild(tr);
            });
          }
        } else if (STATE.stage3View === "combos") {
          tbl.innerHTML = "<thead><tr><th>Side</th><th>Engine · Komposisi (SIG/WL · Indikator)</th><th>N</th><th>WR%</th><th>Avg R</th><th>Net R</th><th>Aksi</th></tr></thead>";
          var tlCur = ba.tuning_live || {};
          var longC = (run.extra && Array.isArray(run.extra.best_long_combos) && run.extra.best_long_combos)
            || (dCur === tlCur.tanggal ? (tlCur.best_long_combos || tlCur.top_long_combos || []) : []);
          var shortC = (run.extra && Array.isArray(run.extra.best_short_combos) && run.extra.best_short_combos)
            || (dCur === tlCur.tanggal ? (tlCur.best_short_combos || tlCur.top_short_combos || []) : []);
          var combined = [].concat(longC.slice(0, 6), shortC.slice(0, 6));
          if (!combined.length) {
            var trE = el("tr");
            var tdE = el("td", "dim", "Snapshot tanggal " + dCur + " tidak menyimpan ringkasan komposisi per-sisi; pilih tanggal terbaru atau buka tabel Composition Breakdown.");
            tdE.colSpan = 7;
            trE.appendChild(tdE);
            tb.appendChild(trE);
          } else {
            combined.forEach(function (c) {
              var tr = el("tr");
              var tdS = el("td");
              tdS.appendChild(el("span", "side " + (c.dir === "long" ? "long" : "short"), String(c.dir || "—").toUpperCase()));
              tr.appendChild(tdS);
              tr.appendChild(el("td", "sym bta-combo-name", c.komposisi || "—"));
              tr.appendChild(el("td", "n", String(c.n || 0)));
              tr.appendChild(el("td", "n", fmtFixed(c.wr, 1, "%")));
              var tdAvg = el("td", "n", sgn(c.avg_r, 3) + "R");
              tdAvg.style.color = num(c.avg_r) >= 0 ? "var(--up)" : "var(--dn)";
              tr.appendChild(tdAvg);
              var tdNet = el("td", "n", sgn(c.net_r, 2) + "R");
              tdNet.style.color = num(c.net_r) >= 0 ? "var(--up)" : "var(--dn)";
              tr.appendChild(tdNet);
              var tdAk = el("td");
              tdAk.appendChild(el("span", "bta-aksi-chip " + String(c.aksi || "").toLowerCase(), c.aksi || "—"));
              tr.appendChild(tdAk);
              tb.appendChild(tr);
            });
          }
        } else {
          tbl.innerHTML = "<thead><tr><th>Engine</th><th>LONG n</th><th>LONG WR</th><th>LONG NetR</th><th>SHORT n</th><th>SHORT WR</th><th>SHORT NetR</th></tr></thead>";
          var pes = Array.isArray(run.per_engine) ? run.per_engine : [];
          if (!pes.length) {
            var trN = el("tr");
            var tdN = el("td", "dim", "Belum ada data per_engine untuk tanggal " + dCur + ".");
            tdN.colSpan = 7;
            trN.appendChild(tdN);
            tb.appendChild(trN);
          } else {
            pes.forEach(function (pe) {
              var tr = el("tr");
              tr.appendChild(el("td", "sym", pe.engine || "—"));
              var l = pe.long || {}, s = pe.short || {};
              tr.appendChild(el("td", "n", String(l.n || 0)));
              tr.appendChild(el("td", "n", l.n ? fmtFixed(l.wr, 1, "%") : "—"));
              var lNet = el("td", "n", l.n ? sgn(l.net_r, 2) + "R" : "—");
              if (l.n) lNet.style.color = num(l.net_r) >= 0 ? "var(--up)" : "var(--dn)";
              tr.appendChild(lNet);
              tr.appendChild(el("td", "n", String(s.n || 0)));
              tr.appendChild(el("td", "n", s.n ? fmtFixed(s.wr, 1, "%") : "—"));
              var sNet = el("td", "n", s.n ? sgn(s.net_r, 2) + "R" : "—");
              if (s.n) sNet.style.color = num(s.net_r) >= 0 ? "var(--up)" : "var(--dn)";
              tr.appendChild(sNet);
              tb.appendChild(tr);
            });
          }
        }
        tbl.appendChild(tb);

        var rp = run.report_paths || {};
        footWrap.textContent = "tanggal: " + dCur + " · run_id: " + (run.run_id || "—")
          + (rp.json ? " · json: " + rp.json : "")
          + (rp.md ? " · md: " + rp.md : "");
      }

      selDate.addEventListener("change", function () {
        STATE.stage3Date = selDate.value;
        renderSelectedStage3();
      });
      renderSelectedStage3();
      sec.appendChild(s3Card);
    }

    // 2. Compact Summary Table for Manual CLI Backtest Runs (Stage 1 / Stage 2 / Stage 4)
    if (cliRuns.length) {
      if (STATE.cliRunIdx >= cliRuns.length) STATE.cliRunIdx = 0;
      var cliCard = el("div", "bta-term-card bta-cli-unified");
      cliCard.id = "bta-cli-card";
      var cHead = el("div", "bta-term-head");
      var cTitle = el("div", "bta-term-title");
      cTitle.appendChild(el("span", "bta-stage-pill", "CLI RUNS"));
      cTitle.appendChild(el("b", null, "Strategy & Experiment Backtest Registry (" + cliRuns.length + ")"));
      cHead.appendChild(cTitle);
      cHead.appendChild(el("span", "hint", "klik baris untuk melihat detail komponen & per-engine"));
      cliCard.appendChild(cHead);

      var cliTw = el("div", "tw bta-cli-tw");
      var cliTbl = el("table", "bta-mini-tbl");
      cliTbl.id = "bta-cli-runs-table";
      cliTbl.innerHTML = "<thead><tr><th>Tanggal WIB</th><th>Stage</th><th>Backtest Title</th><th>Trades</th><th>WR% (Δ)</th><th>Avg R (Δ)</th><th>Net R (Δ)</th><th>PF</th></tr></thead>";
      var cliTb = el("tbody");
      var cliDetail = el("div", "bta-cli-detail");
      cliDetail.id = "bta-cli-detail";

      function renderCliRows() {
        cliTb.innerHTML = "";
        cliRuns.forEach(function (run, idx) {
          var tr = el("tr", idx === STATE.cliRunIdx ? "bta-row-on" : "");
          tr.style.cursor = "pointer";
          var base = run.baseline || {}, cand = run.candidate || {}, delt = run.delta || {};
          tr.appendChild(el("td", "st", String(run.ts_wib || "—").slice(0, 16)));
          tr.appendChild(el("td", "st", String(run.stage || "run").toUpperCase()));
          tr.appendChild(el("td", "sym bta-combo-name", run.title || run.run_id || "—"));
          tr.appendChild(el("td", "n", (base.n != null ? base.n : "—") + "→" + (cand.n != null ? cand.n : "—")));
          var wrTd = el("td", "n", fmtFixed(cand.wr, 1, "%") + (delt.wr != null ? " (" + sgn(delt.wr, 1) + ")" : ""));
          if (delt.wr != null) wrTd.style.color = num(delt.wr) >= 0 ? "var(--up)" : "var(--dn)";
          tr.appendChild(wrTd);
          var avgTd = el("td", "n", sgn(cand.avg_r, 3) + (delt.avg_r != null ? " (" + sgn(delt.avg_r, 3) + ")" : ""));
          if (delt.avg_r != null) avgTd.style.color = num(delt.avg_r) >= 0 ? "var(--up)" : "var(--dn)";
          tr.appendChild(avgTd);
          var netTd = el("td", "n", sgn(cand.net_r, 2) + "R" + (delt.net_r != null ? " (" + sgn(delt.net_r, 2) + ")" : ""));
          if (delt.net_r != null) netTd.style.color = num(delt.net_r) >= 0 ? "var(--up)" : "var(--dn)";
          tr.appendChild(netTd);
          tr.appendChild(el("td", "n", cand.pf != null ? String(cand.pf) : "—"));
          tr.addEventListener("click", function () {
            STATE.cliRunIdx = idx;
            renderCliRows();
            buildRunCardDetail(cliDetail, run);
          });
          cliTb.appendChild(tr);
        });
      }
      cliTbl.appendChild(cliTb);
      cliTw.appendChild(cliTbl);
      cliCard.appendChild(cliTw);
      cliCard.appendChild(cliDetail);
      renderCliRows();
      buildRunCardDetail(cliDetail, cliRuns[STATE.cliRunIdx]);
      sec.appendChild(cliCard);
    }
    host.appendChild(sec);
  }


  function renderAmdPanel(host, ba) {
    var sec = el("div", "bta-sec");
    sec.id = "bta-sec-amd";
    var sh = el("div", "sec-h");
    var h2 = el("h2");
    h2.innerHTML = "<i>&gt;</i> Engine AMD (Accumulation · Manipulation · Distribution)";
    sh.appendChild(h2);
    var mode = String((ba && ba.amd_mode) || "collect").toUpperCase();
    sh.appendChild(el("span", "bta-amd-badge", "MODE: " + mode + " (SIGNAL-COLLECTION ONLY · NO AUTO-LIVE)"));
    sec.appendChild(sh);

    var ranked = (ba && Array.isArray(ba.amd_ranked)) ? ba.amd_ranked : [];
    if (!ranked.length) {
      var box = el("div", "op-card");
      box.appendChild(el("div", "op-h", "Engine AMD Status"));
      box.appendChild(el("p", "cap",
        "Engine AMD berada dalam mode collect (aman — nol auto-eksekusi live). Panel ini akan menampilkan sinyal AMD berperingkat (Accumulation -> Manipulation 4–6h+ tanpa hit SL 3–4%+ -> Distribution displacement) setelah Stage 4 selesai dijalankan."));
      sec.appendChild(box);
    } else {
      var tw = el("div", "tw");
      var tbl = el("table", "bta-mini-tbl");
      tbl.innerHTML = "<thead><tr><th>Symbol</th><th>TF</th><th>Side</th><th>Phase</th><th>Score</th><th>Entry Ref</th><th>SL Ref</th><th>TP Ref</th><th>Manip Hrs</th><th>Sweep %</th><th>Disp Ratio</th></tr></thead>";
      var tb = el("tbody");
      ranked.forEach(function (a) {
        var tr = el("tr");
        tr.appendChild(el("td", "sym", a.symbol || a.sym || "—"));
        tr.appendChild(el("td", "st", a.tf || "—"));
        var tdS = el("td");
        tdS.appendChild(el("span", "side " + (a.side === "long" ? "long" : "short"), a.side || "—"));
        tr.appendChild(tdS);
        tr.appendChild(el("td", "st", a.phase || "DISTRIBUTION"));
        tr.appendChild(el("td", "n", a.score != null ? String(a.score) : "—"));
        tr.appendChild(el("td", "n", fp(a.entry_ref)));
        tr.appendChild(el("td", "n", fp(a.sl_ref)));
        tr.appendChild(el("td", "n", fp(a.tp_ref)));
        tr.appendChild(el("td", "n", fmtFixed(a.manip_hours, 1, "h")));
        tr.appendChild(el("td", "n", fmtFixed(a.manip_sweep_pct, 2, "%")));
        tr.appendChild(el("td", "n", fmtFixed(a.disp_ratio, 2, "x")));
        tb.appendChild(tr);
      });
      tbl.appendChild(tb);
      tw.appendChild(tbl);
      sec.appendChild(tw);
    }
    host.appendChild(sec);
  }


  function renderLiveTuningHero(host, data, ba, onPickEngine) {
    var sec = el("div", "bta-sec bta-tuning-hero");
    sec.id = "bta-sec-tuning-live";

    var tl = (ba && ba.tuning_live) || {};
    var dr = (ba && ba.daily_review) || {};
    var sj = dr.sinyal_jendela || {};
    var bj = tl.bot || dr.bot_jendela || {};
    var longT = tl.long_tuned || {};
    var shortT = tl.short_tuned || {};

    var rawWr = num(tl.raw_wr != null ? tl.raw_wr : sj.wr);
    var tunedWr = num(tl.tuned_wr != null ? tl.tuned_wr : rawWr);
    var tunedNetR = num(tl.tuned_net_r != null ? tl.tuned_net_r : sj.net_r);
    var rawNetR = num(tl.raw_net_r != null ? tl.raw_net_r : sj.net_r);
    var prevWr = num(tl.prev_tuned_wr);
    var dPrev = num(tl.delta_wr_vs_prev);
    var dRaw = num(tl.delta_wr_vs_raw != null ? tl.delta_wr_vs_raw : (tunedWr != null && rawWr != null ? tunedWr - rawWr : null));
    var isRising = Boolean(tl.is_rising);
    var cumEvalN = num(tl.cum_eval_n != null ? tl.cum_eval_n : tl.raw_n || sj.n) || 0;
    var daysTracked = num(tl.days_tracked) || ((ba && Array.isArray(ba.daily_reports_history)) ? ba.daily_reports_history.length : 0);

    // Header Row: Winrate Tuning + Pulsing LIVE badge + Fire Logo when WR rises
    var head = el("div", "bta-tune-head");
    var titleGroup = el("div", "bta-tune-title-grp");
    var h2 = el("h2", "bta-tune-h2");
    h2.textContent = "Winrate Tuning";
    titleGroup.appendChild(h2);

    var livePill = el("span", "bta-live-pill");
    livePill.appendChild(el("i", "bta-live-dot"));
    livePill.appendChild(document.createTextNode("LIVE"));
    titleGroup.appendChild(livePill);

    if (isRising) {
      var fireBadge = el("span", "bta-fire-badge on");
      var flameSvg = mk("svg", { viewBox: "0 0 24 24", width: 14, height: 14, "aria-hidden": "true", "class": "bta-fire-svg" });
      flameSvg.appendChild(mk("path", {
        d: "M12 2c.6 3.2-1.8 5.2-1.8 7.8 0 1.4 1 2.4 2.3 2.4 1.6 0 2.5-1.5 2.1-3.3 2.7 1.8 4.4 4.7 4.4 7.6 0 3.7-3.1 6.5-7 6.5s-7-2.8-7-6.5c0-3.3 2.1-6.7 7-14.5z",
        fill: "currentColor"
      }));
      fireBadge.appendChild(flameSvg);
      var riseParts = [];
      if (dPrev != null && prevWr != null) riseParts.push(sgn(dPrev, 1) + "% vs kemarin");
      if (dRaw != null) riseParts.push(sgn(dRaw, 1) + "% vs raw");
      fireBadge.appendChild(document.createTextNode("🔥 WINRATE NAIK" + (riseParts.length ? " (" + riseParts.join(" · ") + ")" : "")));
      fireBadge.title = "Akurasi tuning bertambah — sistem menemukan komposisi & filter lebih akurat";
      titleGroup.appendChild(fireBadge);
    } else {
      var steadyBadge = el("span", "bta-fire-badge steady", "● STABIL · PANTAU");
      titleGroup.appendChild(steadyBadge);
    }
    head.appendChild(titleGroup);

    var metaTxt = el("span", "hint",
      (tl.tanggal ? "evaluasi " + tl.tanggal : "live tuning")
      + " · akumulasi " + cumEvalN + " sinyal+WL (" + daysTracked + " hari)");
    head.appendChild(metaTxt);
    sec.appendChild(head);

    // Hero KPI Grid
    var grid = el("div", "bta-tune-grid");
    function addCard(label, valTxt, cls, subTxt, valId, subId) {
      var c = el("div", "bta-tune-card " + (cls || ""));
      c.appendChild(el("span", "bta-tune-lbl", label));
      var vEl = el("b", "bta-tune-val " + (cls || ""), valTxt);
      if (valId) vEl.id = valId;
      c.appendChild(vEl);
      var sEl = el("span", "bta-tune-sub", subTxt);
      if (subId) sEl.id = subId;
      c.appendChild(sEl);
      grid.appendChild(c);
    }

    var tuneCls = tunedWr != null && (dRaw == null || dRaw >= 0) ? "pos" : "warn";
    var tuneSub = "In-sample 14h · Raw " + fmtFixed(rawWr, 1, "%")
      + (dRaw != null ? " (" + sgn(dRaw, 1) + "pp)" : "")
      + (prevWr != null ? " · Kmrin " + fmtFixed(prevWr, 1, "%") : "")
      + " · " + (tunedNetR != null ? sgn(tunedNetR, 2) + "R" : fmtFixed(rawNetR, 2, "R"))
      + " (n" + (tl.tuned_n != null ? tl.tuned_n : (sj.n || 0)) + ")";
    if (tl.oos_tuned_n > 0) {
      tuneSub = "OOS WF: " + fmtFixed(tl.oos_tuned_wr, 1, "%")
        + " (" + sgn(tl.oos_delta_wr, 1) + "pp) · " + sgn(tl.oos_tuned_net_r, 2) + "R | " + tuneSub;
    }
    addCard("Winrate Tuning LIVE (In-Sample vs OOS)", (isRising ? "🔥 " : "") + fmtFixed(tl.oos_tuned_n > 0 ? tl.oos_tuned_wr : tunedWr, 1, "%"), tl.oos_tuned_n > 0 ? (num(tl.oos_delta_r) > 0 && num(tl.oos_delta_wr) > 0 ? "pos" : "warn") : tuneCls, tuneSub);

    // Live table pass% initialized from snapshot and immediately refreshed on live prices
    var initRows = collectRows(data);
    var initPass = 0, initFail = 0;
    initRows.forEach(function (r) {
      var v = evaluateVerdict(r, getLivePriceInfo(r.sym, r));
      if (v.pass === true) initPass++;
      else if (v.pass === false) initFail++;
    });
    var initTot = initPass + initFail;
    var initPassPct = initTot > 0 ? (100 * initPass / initTot) : null;
    addCard(
      "Live Signals PASS%",
      initPassPct != null ? initPassPct.toFixed(1) + "%" : "—",
      initPassPct != null && initPassPct >= 50 ? "pos" : initPassPct != null ? "neg" : "",
      initPass + " PASS / " + initFail + " FAIL · " + (STATE.lastPriceFetchMs ? "Binance Live" : "Snapshot"),
      "bta-live-pass-val",
      "bta-live-pass-sub"
    );

    addCard(
      "Long Tuned (SIG+WL)",
      fmtFixed(longT.wr, 1, "%"),
      num(longT.net_r) > 0 ? "pos" : num(longT.net_r) < 0 ? "neg" : "",
      "Net " + sgn(longT.net_r, 2) + "R · avg " + sgn(longT.avg_r, 3) + "R · n" + (longT.n || 0)
    );
    addCard(
      "Short Tuned (SIG+WL)",
      fmtFixed(shortT.wr, 1, "%"),
      num(shortT.net_r) > 0 ? "pos" : num(shortT.net_r) < 0 ? "neg" : "",
      "Net " + sgn(shortT.net_r, 2) + "R · avg " + sgn(shortT.avg_r, 3) + "R · n" + (shortT.n || 0)
    );
    addCard(
      "Bot Live 14D & Data",
      fmtFixed(bj.wr, 1, "%") + " · " + cumEvalN + " eval",
      num(bj.net_r) >= 0 ? "pos" : "neg",
      "Bot " + sgn(bj.net_r, 2) + "R (n" + (bj.n || 0) + ") · " + daysTracked + " hari"
    );
    sec.appendChild(grid);

    var paper = (ba && ba.orderflow_shadow) || {};
    var info = el("div", "bta-tel-card");
    info.appendChild(el("div", "bta-tel-h", "Agent 14 · Uji bayangan 24 jam"));
    info.appendChild(el("div", "bta-tel-note", "Tuning LIVE memilih dan menilai kombinasi pada periode yang sama. PASS membandingkan harga sekarang dengan entry. Keduanya berbeda dari P&L bot."));
    var scenarios = paper.all || {};
    if (scenarios.base && scenarios.base.n) {
      var results = el("div", "bta-tel-rows");
      [["base", "Dasar"], ["veto", "Abaikan lawan valid"], ["strict", "Hanya searah valid"], ["exit", "Tutup saat reversal"], ["green", "Reversal saat hijau"], ["flip", "Tutup + balik"], ["lock", "Kunci 0,15R"]].forEach(function (pair) {
        var m = scenarios[pair[0]];
        if (m && m.n) addKvRow(results, pair[1], "n" + m.n + " · " + fmtFixed(m.wr, 1, "%") + " · " + sgn(m.net, 2) + "R");
      });
      Object.keys(paper.trials || {}).forEach(function (label) {
        var trial = paper.trials[label];
        if (!trial || !trial.base || !trial.green) return;
        addKvRow(results, label + " · uji saat hijau", "n" + trial.base.n + " · " + fmtFixed(trial.base.wr, 1, "%") + " → " + fmtFixed(trial.green.wr, 1, "%") + " · " + sgn(trial.base.net, 2) + " → " + sgn(trial.green.net, 2) + "R");
      });
      info.appendChild(results);
      info.appendChild(el("div", "bta-tel-note", "Candle 5m lengkap " + scenarios.base.n + "/" + paper.eligible + " · biaya 0,20% per posisi · hasil gabungan per sinyal · tanpa pengaruh ke order."));
    } else {
      info.appendChild(el("div", "bta-tel-note", "Menunggu evaluasi harian dengan data 5m lengkap."));
    }
    sec.appendChild(info);

    // Daily Tuning Progression Strip
    var hist = Array.isArray(tl.history) ? tl.history.slice(-10) : [];
    if (hist.length) {
      var trend = el("div", "bta-tune-trend");
      trend.appendChild(el("span", "bta-tune-tlbl", "Tren Harian:"));
      hist.forEach(function (h) {
        var chip = el("span", "bta-trend-chip" + (h.is_rising ? " rising" : ""));
        chip.textContent = String(h.tanggal || "").slice(5, 10)
          + " · " + fmtFixed(h.tuned_wr, 1, "%")
          + (h.is_rising ? " 🔥" : "");
        chip.title = (h.tanggal || "")
          + " | Tuned WR " + fmtFixed(h.tuned_wr, 1, "%")
          + " vs Raw " + fmtFixed(h.raw_wr, 1, "%")
          + " | Cum Eval " + (h.cum_eval_n || h.n || 0);
        trend.appendChild(chip);
      });
      sec.appendChild(trend);
    }

    // Best Live Compositions: LONG vs SHORT across ALL engines (Signal & Watchlist)
    var longCombos = Array.isArray(tl.top_long_combos) ? tl.top_long_combos : [];
    var shortCombos = Array.isArray(tl.top_short_combos) ? tl.top_short_combos : [];
    if (longCombos.length || shortCombos.length) {
      var cGrid = el("div", "bta-tune-combos");
      function buildSideBox(titleTxt, sideCls, items) {
        var box = el("div", "op-card bta-combo-box " + sideCls);
        var oh = el("div", "op-h");
        oh.appendChild(el("span", null, titleTxt));
        oh.appendChild(el("b", null, items.length + " komposisi"));
        box.appendChild(oh);
        if (!items.length) {
          box.appendChild(el("div", "empty", "Belum cukup sampel komposisi (min n=3)."));
          return box;
        }
        var tw = el("div", "tw bta-combo-tw");
        var tbl = el("table", "bta-mini-tbl");
        tbl.innerHTML = "<thead><tr><th>Engine · Komposisi (SIG/WL · Indikator · Queue)</th><th>N</th><th>WR%</th><th>Avg R</th><th>Net R</th><th>Aksi</th></tr></thead>";
        var tb = el("tbody");
        items.slice(0, 6).forEach(function (c) {
          var tr = el("tr");
          var tdName = el("td", "sym bta-combo-name", c.komposisi || (c.kanal + " · " + c.dir));
          if (c.kanal && onPickEngine) {
            tdName.style.cursor = "pointer";
            tdName.title = "Klik untuk filter tabel ke engine " + c.kanal;
            tdName.addEventListener("click", function () { onPickEngine(c.kanal); });
          }
          tr.appendChild(tdName);
          tr.appendChild(el("td", "n", String(c.n || 0)));
          tr.appendChild(el("td", "n", fmtFixed(c.wr, 1, "%")));
          var tdAvg = el("td", "n", sgn(c.avg_r, 3) + "R");
          tdAvg.style.color = num(c.avg_r) >= 0 ? "var(--up)" : "var(--dn)";
          tr.appendChild(tdAvg);
          var tdNet = el("td", "n", sgn(c.net_r, 2) + "R");
          tdNet.style.color = num(c.net_r) >= 0 ? "var(--up)" : "var(--dn)";
          tr.appendChild(tdNet);
          var tdAk = el("td");
          tdAk.appendChild(el("span", "bta-aksi-chip " + String(c.aksi || "").toLowerCase(), c.aksi || "—"));
          tr.appendChild(tdAk);
          tb.appendChild(tr);
        });
        tbl.appendChild(tb);
        tw.appendChild(tbl);
        box.appendChild(tw);
        return box;
      }
      cGrid.appendChild(buildSideBox("▲ LONG — Komposisi Terbaik LIVE (SIG & WL)", "long", longCombos));
      cGrid.appendChild(buildSideBox("▼ SHORT — Komposisi Terbaik LIVE (SIG & WL)", "short", shortCombos));
      sec.appendChild(cGrid);
    }

    host.appendChild(sec);
  }


  // State survives incoming snapshots. Only mount the visible tab and current page.
  var forwardState = {tab: "direction", query: "", gate: "", side: "", label: "", hour: "4", page: 0};
  function renderForward(host, ba) {
    var doc = ba.forward_review || {}, prefs = forwardState;
    var sec = el("section", "r5-review");
    sec.id = "bta-sec-forward";
    host.appendChild(sec);
    var heading = el("div", "r5-heading"), title = el("div");
    title.appendChild(el("span", "r5-kicker", "R12  /  UJI MAJU"));
    title.appendChild(el("h3", null, "Arah setelah sinyal"));
    heading.appendChild(title);
    sec.appendChild(heading);
    if (!doc.asof && !(ba.activity || {}).asof) {
      sec.appendChild(el("p", "r5-empty", "Belum ada evaluasi yang lengkap."));
      return;
    }
    var hours = [1, 4, 12, 24], missed = doc.missed || {};
    function when(t) {
      return t ? new Date(t).toLocaleString("id-ID", {timeZone: "Asia/Jakarta",
        day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit"}) : "—";
    }
    var fresh = el("time", "r5-fresh");
    heading.appendChild(fresh);
    if (!doc.asof) prefs.tab = "activity";
    if (doc.asof && !ba.r6_study && prefs.tab==="reversal") prefs.tab="direction";
    if (!ba.r7_study && prefs.tab==="longs") prefs.tab=doc.asof?"direction":"activity";
    if (!ba.r13_study && prefs.tab==="r13") prefs.tab=doc.asof?"direction":"activity";
    var nav = el("div", "r5-nav"), pane = el("div", "r5-pane");
    sec.appendChild(nav);
    sec.appendChild(pane);
    function note(s) {pane.appendChild(el("p", "r5-help", s));}
    function sub(s) {pane.appendChild(el("h4", null, s));}
    function pct(v) {return fmtFixed(v, 1, "%");}
    function colored(v, prefix, inverse) {
      return el("span", v == null || !v ? "" : (inverse ? -v : v) > 0 ? "pos" : "neg", prefix);
    }
    function r(v) {return colored(v, v == null ? "—" : sgn(v, 2) + "R");}
    function dataTable(parent, title, columns, rows) {
      if (!rows.length) {
        parent.appendChild(el("p", "r5-empty", "Belum ada data yang cocok."));
        return;
      }
      var wrap = el("div", "r5-scroll"), table = el("table"), head = el("thead"), body = el("tbody");
      wrap.tabIndex = 0;
      wrap.setAttribute("role", "region");
      wrap.setAttribute("aria-label", title);
      table.setAttribute("aria-label", title);
      var header = el("tr");
      columns.forEach(function(c) {
        var th = el("th", null, c);
        th.scope = "col";
        header.appendChild(th);
      });
      head.appendChild(header);
      rows.forEach(function(xs) {
        var row = el("tr");
        xs.forEach(function(x) {
          var td = el("td");
          if (x && x.nodeType) td.appendChild(x);
          else td.textContent = x == null ? "—" : x;
          row.appendChild(td);
        });
        body.appendChild(row);
      });
      table.appendChild(head);
      table.appendChild(body);
      wrap.appendChild(table);
      parent.appendChild(wrap);
    }
    function stats(label, q) {
      q = q || {};
      return [label, q.n || 0, q.days, pct(q.hit), pct(q.reverse), q.flat,
        r(q.n ? q.net : null), pct(q.stop_wr), r(q.stopped), r(q.stop_stress)];
    }
    function metrics(title, rows) {
      dataTable(pane, title, ["Kelompok", "N", "Hari", "Searah", "Terbalik", "Datar",
        "Net akhir", "WR + SL", "Net + SL", "SL · biaya 0,30%"], rows);
    }
    function direction() {
      note("Simulasi sinyal dan watchlist dengan 24 jam data lengkap. Entry di pembukaan 5 menit berikutnya. " +
        "Gerak searah di atas 0,20% dihitung benar, gerak berlawanan di atas 0,20% dihitung terbalik. Sisanya datar.");
      var rows = [];
      hours.forEach(function(h) {
        rows.push(stats(h + "j · Baseline", (doc.original || {})[h]));
        rows.push(stats(h + "j · R5 Select", (doc.select || {})[h]));
        rows.push(stats(h + "j · Lolos validasi kedua", (doc.route || {})[h]));
      });
      metrics("Arah menurut horizon", rows);
      note("Net akhir memakai harga penutupan di horizon. Kolom SL memakai stop dan trailing simulasi. " +
        "Setiap trade memakai risiko awal 3–4% dengan biaya pulang pergi 0,20%, kecuali kolom uji 0,30%. " +
        "Semua hasil dalam R bersifat hipotetis. Sinyal yang tumpang tindih bisa memakai modal yang sama.");
      sub("Per engine · 4 jam");
      var engines = doc.engines || {};
      dataTable(pane, "Perbandingan per engine", ["Engine", "N awal", "Searah", "Terbalik", "Net awal", "N R5",
        "Searah R5", "Net R5", "Net + SL awal", "Net + SL R5"], Object.keys(engines).sort().map(function(k) {
        var a = engines[k].original, b = engines[k].select;
        return [k.toUpperCase(), a.n, pct(a.hit), pct(a.reverse), r(a.n ? a.net : null),
          b.n, pct(b.hit), r(b.n ? b.net : null), r(a.stopped), r(b.stopped)];
      }));
      sub("Spesialis rezim · validasi 4 jam");
      note("R5 Select memilih komposisi dari data terdahulu. Hanya komposisi yang lulus validasi kedua " +
        "yang memberi konteks ke agent. Syarat pembukaan posisi tetap berlaku.");
      dataTable(pane, "Kelayakan spesialis", ["Komposisi", "Latih", "Uji", "Searah", "Net uji",
        "WR + SL", "Net + SL", "Konteks agent"], (doc.specialists || []).map(function(a) {
        var b = a.validation;
        return [[a.channel.toUpperCase(), a.side, a.regime].join(" · "), a.train.n, b.n, pct(b.hit),
          r(b.n ? b.net : null), pct(b.stop_wr), r(b.stopped), a.live ? "Aktif" : "Belum lolos"];
      }));
      sub("Kandidat riset · 4 jam");
      note("Kelompok riset ini memakai periode uji lebih panjang dengan masa awal 7 hari. Bandingkan dengan baseline di tabel ini.");
      metrics("Kandidat riset", [stats("Baseline", (doc.baseline || {})[4]), stats("TIDAL", (doc.tidal || {})[4]),
        stats("PULSE", (doc.pulse || {})[4]), stats("Long Recovery", doc.recovery)]);
    }
    function opportunities() {
      var source = missed.rows || [], perPage = 15;
      note("Penolakan pertama per jam untuk kombinasi pair, arah, dan kanal. " +
        "Angka positif berarti harga bergerak searah usulan. Nilai kosong berarti horizon belum selesai atau candle tidak lengkap.");
      metrics("Semua penolakan", hours.map(function(h){return stats(h + " jam", (missed.horizons || {})[h]);}));
      sub("Telusuri " + source.length + " keputusan");
      var controls = el("div", "r5-filters"), search = el("input");
      search.type = "search";
      search.placeholder = "Cari pair atau kanal";
      search.setAttribute("aria-label", search.placeholder);
      search.value = prefs.query;
      controls.appendChild(search);
      var list = el("div"), pager = el("div", "r5-pager");
      function set(key, value) {
        prefs[key] = value;
        prefs.page = 0;
        draw();
      }
      search.oninput = function(){set("query", search.value);};
      function select(key, title, options) {
        var sel = el("select");
        sel.setAttribute("aria-label", title);
        options.forEach(function(o) {
          var opt = el("option", null, o[1]);
          opt.value = o[0];
          sel.appendChild(opt);
        });
        sel.value = prefs[key];
        if (sel.selectedIndex < 0) {sel.selectedIndex = 0; prefs[key] = sel.value;}
        sel.onchange = function(){set(key, sel.value);};
        controls.appendChild(sel);
      }
      var gates = Array.from(new Set(source.map(function(q){return q[4];}))).sort();
      select("gate", "Alasan penolakan", [["", "Semua alasan"]].concat(gates.map(function(k){return [k,k];})));
      select("side", "Arah usulan", [["", "Kedua arah"], ["long", "Long"], ["short", "Short"]]);
      select("hour", "Horizon untuk filter hasil", hours.map(function(h){return [String(h), h + " jam"];}));
      select("label", "Hasil di horizon", [["", "Semua hasil"], ["hit", "Searah"], ["opposite", "Terbalik"],
        ["flat", "Datar"], ["gap", "Belum lengkap"]]);
      pane.appendChild(controls);
      pane.appendChild(list);
      pane.appendChild(pager);
      function label(v) {
        return v == null ? "gap" : v > .002 ? "hit" : v < -.002 ? "opposite" : "flat";
      }
      function draw() {
        var q = prefs.query.trim().toUpperCase(), index = 6 + hours.indexOf(Number(prefs.hour));
        var view = source.filter(function(a) {
          return (!q || (a[1] + " " + a[3]).toUpperCase().indexOf(q) !== -1)
            && (!prefs.gate || a[4] === prefs.gate) && (!prefs.side || a[2] === prefs.side)
            && (!prefs.label || label(a[index]) === prefs.label);
        });
        var pages = Math.max(1, Math.ceil(view.length / perPage));
        prefs.page = Math.min(pages - 1, prefs.page);
        var start = prefs.page * perPage;
        list.textContent = "";
        pager.textContent = "";
        dataTable(list, "Gerak harga terhadap arah usulan", ["Pair", "WIB", "Arah", "Kanal", "Alasan", "Open",
          "1j", "4j", "12j", "24j"], view.slice(start, start + perPage).map(function(a) {
          return [a[1], when(a[0]), a[2], a[3], a[4], fp(a[5])].concat(a.slice(6).map(function(v) {
            return v == null ? "—" : colored(label(v) === "flat" ? 0 : v, sgn(v * 100, 2) + "%");
          }));
        }));
        function pageButton(text, delta, disabled) {
          var b = el("button", "r5-link", text);
          b.type = "button";
          b.disabled = disabled;
          b.onclick = function(){prefs.page += delta; draw();};
          return b;
        }
        pager.appendChild(pageButton("← Sebelumnya", -1, prefs.page === 0));
        pager.appendChild(el("span", null, view.length + " hasil · " + (prefs.page + 1) + " / " + pages));
        pager.appendChild(pageButton("Berikutnya →", 1, prefs.page + 1 === pages));
      }
      draw();
      sub("Alasan tersering · 4 jam");
      metrics("Penolakan menurut alasan", Object.keys(missed.groups || {}).map(function(k) {
        return stats(k, missed.groups[k]);
      }));
      note("Tabel per keputusan menunjukkan gerak bruto dari pembukaan 5 menit berikutnya. " +
        "Rekap memakai biaya model 0,20%. Filter berlaku pada daftar keputusan.");
    }
    function turns() {
      var study=ba.r6_study||{}, review=doc.regime_review||{};
      note("Replay 17 Des 2026 · WIB. BTC naik 2,99% dalam 4 jam. Pada 05.00 ketiga alt masih turun dalam 1 jam. Keempatnya pertama kali di atas harga 05.00 pada 05.10.");
      sub("Reversal long · pengamatan dan konfirmasi");
      note("Baris pertama sampai keempat adalah kondisi awal. Tiga berikutnya menunjukkan konfirmasi per pair. Breadth menghitung alt naik dari 9 referensi tetap. Pada 04.58 jurnal bot mencatat RISK_OFF 35,4, BTC dan breadth 20 pair tak terbaca.");
      dataTable(pane,"Rekonstruksi 17 Desember",["WIB","Pair","Harga","30m","1j","4j","vs VWAP 4j","Beli taker 30m","Naik 30m","Naik 1j"],(study.episode||[]).map(function(x){
        return [x.time,x.pair,fp(x.price)].concat(["pct30","pct60","pct240","vs_vwap4_pct"].map(function(k){return colored(x[k],sgn(x[k],2)+"%");}),[pct(x.taker_buy_30_pct),x.up30+"/9",x.up60+"/9"]);
      }));
      sub("Akurasi 4 jam · di luar kasus 17 Desember");
      note("Juni–Desember 2026. Momentum memakai dorongan BTC dan breakout pair. Reversal juga mensyaratkan pair sempat tertinggal dan mayoritas alt referensi ikut bergerak. Biaya 0,20% dan satu simulasi per pair tiap 4 jam. Belum lolos untuk eksekusi otomatis.");
      metrics("Reversal dan momentum",(study.turns||[]).map(function(q){return stats((q.pair==="case"?"3 alt":"12 alt")+" · "+q.side+" · "+(q.kind==="confirmed"?"reversal":"momentum"),q);}));
      sub("Batas posisi · perbandingan 4 jam");
      note("Simulasi 29 hari memakai input dan slot yang sama. Angka ini terpisah dari transaksi bot. Seleksi rezim dan filter lemah adalah eksperimen.");
      metrics("Uji kapasitas",["pre","r5","r6","adaptive"].map(function(k,i){return stats(["Sebelum batas BTC","R5 · batas BTC","R6 · filter lemah","R6 · seleksi rezim"][i],(study[k]||{})[4]);}));
      sub("Evaluasi harian · spesialis per rezim");
      note("Latihan bergulir 28 hari dengan jeda 24 jam dan 5 menit. Setiap kanal, arah dan rezim dinilai lagi pada tanggal selanjutnya. Hanya untuk evaluasi.");
      if(review.picked)metrics("Uji maju per rezim",hours.map(function(h){return stats(h+"j · seleksi",review.picked[h]);}));
      dataTable(pane,"Komposisi dalam pengujian",["Kanal","Arah","Rezim","N latih","N uji","Searah","WR + SL","Net + SL"],(review.pools||[]).map(function(x){
        var m=x.validation||{};
        return [x.channel.toUpperCase(),x.side,x.regime,x.train.n,m.n||0,pct(m.hit),pct(m.stop_wr),r(m.stopped)];
      }));
    }

    function longs() {
      var study=ba.r7_study||{}, q=ba.r7_queue||{};
      function group(label, rows) {
        metrics(label,(rows||[]).map(function(x){return stats(x.label,x);}));
      }
      var live=ba.r8||{}, groups=(live.review||{}).groups||[];
      sub("Long & Short · pemindai satu menit");
      note(live.at ? when(live.at)+" WIB · "+(!live.fresh?"data terlambat":live.hold?"jeda Binance":"pemindai aktif")+
        " · "+live.checked+" kandidat · "+live.missing+" data kurang · "+(live.repaired||0)+" dipulihkan · "+live.momentum+" momentum 1m · "+live.pending+" mengantre · "+live.reversal+" reversal · "+live.specialists+" spesialis" :
        "Menunggu laporan pemindai.");
      var focus={combo_rs:"COMBO · RS",wl2h_recovery:"WL2H · Recovery",long_reversal:"Reversal long",
        short_recovery:"Short Recovery",short_reversal:"Reversal short",native_short:"Short asal",
        validated_short:"Short teruji",base:"Aturan asal",missing:"Data kurang"};
      var timing={early:"Awal",confirmed:"Terkonfirmasi",none:"Belum",missing:"—"};
      var condition={transition_long:"Pemulihan",transition_short:"Pelemahan",confirmed_long:"BTC naik",
        confirmed_short:"BTC turun",mixed:"Campuran",missing:"Data kurang"};
      var routes=live.routes||{}, actual=routes.groups||[];
      var caps=live.caps||{}, capRows=caps.rows||[];
      var capLabel={top20:"Top 20",watch:"Pantauan",na:"—",other:"Lainnya",unknown:"—"};
      var capStage={market:"Tunggu pasar",pair:"Tunggu pair",ema:"Tunggu EMA",missing:"Data kurang",focus:"Fokus long"};
      sub("Pemulihan · kapitalisasi dan momentum");
      note("Kontrak Top 20 CoinGecko dan lima pilihan pemantauan. Koin masuk fokus saat BTC, breadth, momentum pair, flow dan kedua EMA mendukung long. BTC memakai momentum absolut. Ini pemantauan pasar tanpa akses posisi.");
      if(capRows.length){
        note("Candle "+when(caps.at)+" WIB · "+(caps.rank_at?"peringkat "+when(caps.rank_at)+" WIB":"peringkat belum segar")+" · "+capRows.filter(function(x){return x.focus;}).length+" fokus long");
        dataTable(pane,"Pemulihan kapitalisasi",["Pair","Peringkat","Pasar","Naik 15m","Return 30m","RS 30m","Beli 30m","EMA","Prioritas riset"],
          capRows.map(function(x){
            return [x.sym,x.rank==null?"—":"#"+x.rank,condition[x.phase],x.n?x.up15+"/"+x.n:"—",
              x.p30==null?"—":sgn(100*x.p30,2)+"%",x.rs30==null?"—":sgn(100*x.rs30,2)+" pp",
              x.flow==null?"—":pct(100*x.flow),x.ema==null?"—":x.ema?"Lolos":"Tunggu",
              x.focus?colored(1,capStage.focus):capStage[x.stage]];
          }));
      }else note(caps.error?"Data pemulihan tidak tersedia.":"Menunggu data kapitalisasi.");
      sub("R11 · pemulihan dan likuiditas");
      var obs=live.r11||{}, picks=obs.rows||[];
      note("BTC, ETH dan SOL dipantau mandiri tiap 5 menit. Peringkat memakai snapshot lima level order book, ATR dan variasi harga. Tanpa depth, skor volume hanya perkiraan. Sinyal riset tidak membuka order.");
      if(picks.length){
        note(when(obs.at)+" WIB · "+(obs.eligible||[]).length+" strategi lolos uji maju · "+(obs.protection||0)+" peringatan profit · "+(obs.partial_half||0)+" kandidat partial 50% · "+(obs.missing||0)+" data kurang");
        dataTable(pane,"Pemulihan R11",["Pair","Momentum","EMA","Pullback","ATR 5m","Vol. 4j","Spread bp","Depth USD","Skor","Korelasi ≥0,80"],picks.map(function(x){
          return [x.sym,x.ready?"Pulih":"Tunggu",x.ema?"Standar":x.adaptive?"Adaptif":"Tunggu",
            x.pullback?"Ya":"—",pct(100*x.atr),pct(100*x.sigma),x.spread==null?"—":x.spread.toFixed(2),
            x.depth==null?"—":Math.round(x.depth).toLocaleString("id-ID"),
            x.rank==null?"≈ "+x.proxy.toFixed(2):x.rank.toFixed(2),x.overlap+(x.unknown?" · "+x.unknown+" belum terukur":"")];
        }));
      }else note(obs.hold?"Pengambilan data ditunda.":"Menunggu observasi R11 terbaru.");
      sub("R10 · strategi menurut rezim");
      note("Fokus analisis memakai candle tertutup. Awal berarti breadth berubah dan pair searah sebelum BTC memenuhi seluruh syarat. COMBO berlawanan arah hanya diuji. Prioritas tampilan tidak mengubah urutan order.");
      var selected=(live.frames||[]).filter(function(x){return !!x.r10_strategy;});
      if(selected.length){
        var priority=["combo_rs","wl2h_recovery","long_reversal","validated_short","native_short","short_recovery","short_reversal","base","missing"];
        selected.sort(function(a,b){return priority.indexOf(a.r10_strategy)-priority.indexOf(b.r10_strategy);});
        dataTable(pane,"Fokus rezim",["Pair","Sumber","Pasar","Fokus","Arah uji","Konfirmasi","Candle WIB"],selected.map(function(x){
          var channel=x.origin_channel||x.source;
          return [x.sym,channel,condition[x.r10_mode],focus[x.r10_strategy],(x.r10_side||"—").toUpperCase(),
            timing[x.r10_timing],when(x.setup)];
        }));
      }else note("Menunggu pengamatan rezim yang baru.");
      sub("Dari seleksi ke posisi · live 30 hari");
      note("Hitungan dimulai saat kandidat masuk evaluasi akhir. Satu pair bisa diperiksa berkali-kali. Buka memakai ID unik. Fill memerlukan harga rata-rata bursa dan volume terverifikasi. WR dan R hanya memakai hasil tutup dengan R net tercatat.");
      if(actual.length){
        dataTable(pane,"Eksekusi menurut rezim",["Fokus","Arah asli","Konfirmasi","Evaluasi","Tunggu","Tolak","Tak terlacak","Broker","Buka","Fill","Tutup net","WR","Net R","Risiko reversal","Kapitalisasi"],
          actual.map(function(g){return [focus[g.strategy],(g.side||"—").toUpperCase(),timing[g.timing],g.n,g.wait,g.reject,g.unknown,g.broker,g.opened,g.filled,g.settled,
            g.settled?pct(100*g.wins/g.settled):"—",g.settled?r(g.net):"—",g.separate,capLabel[g.cap]||"—"];}));
      }else note(routes.error?"Riwayat eksekusi belum dapat dibaca.":"Belum ada evaluasi akhir yang tercatat sejak pemasangan R10.");
      if((live.frames||[]).length){
        sub("Kekuatan relatif dan perubahan arah");
        note("RS adalah selisih return pair terhadap BTC dalam poin persentase. Breadth membandingkan jumlah acuan yang naik dan turun selama 15 menit. Transisi perlu konfirmasi pair. R9 mencatat pengamatan tanpa membuka order baru.");
        if (live.r9 && live.r9!=="ok") note("Analisis R9 tertunda. Data pemindai dasar masih tersedia.");
        function relative(v) {return colored(v,v==null?"—":sgn(100*v,2)+" pp");}
        function vote(a,b) {return a==null||b==null?"—":a+"↑ "+b+"↓";}
        dataTable(pane,"Momentum dua arah",["Pair","Asal","Rezim","BTC 15m","Sebelum","Sekarang","RS 30m","RS 1j","Beli 30m","Transisi","Setup"],
          live.frames.map(function(x){
            var origin=({queue:"LONG",reverse:"SHORT",combo:"COMBO SHORT",combo_long:"COMBO LONG",
              position:"Posisi SHORT",long_position:"Posisi LONG",wl2h_long:"WL2H LONG",wl2h_short:"WL2H SHORT",tile:"TILE LONG"})[x.source]||x.source;
            if(x.origin_channel && /^(queue|reverse|position|long_position)$/.test(x.source))origin=x.origin_channel.toUpperCase()+" · "+origin;
            var turn=x.turn_pair?"LONG · pair":x.short_turn_pair?"SHORT · pair":x.turn?"LONG · BTC":x.short_turn?"SHORT · BTC":"—";
            var combo=x.source==="combo" && x.combo_rs?(x.combo_flow?"LONG · RS + flow":"LONG · RS"):
              x.source==="combo_long" && x.short_combo_rs?(x.short_combo_flow?"SHORT · RS + flow":"SHORT · RS"):null;
            var setup=combo||(x.recovery?"LONG · rebound":x.surge?"SHORT · pelemahan":x.strength?"LONG · kuat":x.short_strength?"SHORT · lemah":"—");
            return [x.sym,origin,x.regime,x.b15==null?"—":sgn(x.b15*100,2)+"%",vote(x.old15,x.old_down15),vote(x.up15,x.down15),
              relative(x.rs30),relative(x.rs60),x.flow==null?"—":pct(100*x.flow),turn,setup];
          }));
        sub("Struktur pada candle tertutup");
        note("Setiap kolom menunjukkan pair / BTC. Panah naik berarti harga di atas EMA50 atau naik setelah MSS. Titik berarti belum bullish dan tanda tanya berarti data kurang.");
        var glyph=function(x){return x==null?"?":x?"↑":"·";};
        dataTable(pane,"Struktur enam timeframe",["Pair","Asal","5m","15m","1j","2j","4j","1 hari","1m","Beli 30m","Naik 30m"],
          live.frames.map(function(x){
            var votes=[0,1,2,3,4,5].map(function(i){
              return glyph((x.pair_tf||[])[i])+" / "+glyph((x.btc_tf||[])[i]);
            });
            return [x.sym,x.source].concat(votes,[glyph(x.minute),x.flow==null?"—":pct(100*x.flow),x.n?x.up30+"/"+x.n:"—"]);
          }));
      }
      if(groups.length){
        sub("Uji maju 30 hari · setelah sinyal");
        note("Simulasi pada open 5m berikutnya, biaya 0,20%. WR dan net R memperhitungkan SL. R9 dan R10 mengukur arah sebelum pemeriksaan harga dan risiko. Kelompok bisa tumpang tindih. Transaksi bot tercatat di Aktivitas.");
        var records=[];
        groups.forEach(function(g){ hours.forEach(function(h){
          var m=g.metrics[h];
          var label=g.source.replace(/^r(9|10|11|12)_(.*)_(long|short)$/, "R$1 · $2").replace(/_/g," ");
          records.push([label,(g.side||"long").toUpperCase(),g.status||"—",g.regime,h+"j",m.n,m.waiting,m.missing,pct(m.hit),pct(m.stop_wr),r(m.stopped)]);
        }); });
        dataTable(pane,"Validasi maju R10",["Asal","Arah","Tahap","Rezim","Horizon","N","Menunggu","Data kurang","Searah","WR","Net R"],records);
      }
      sub("Pemulihan long · pantauan antrean");
      note(q.at ? when(q.at)+" WIB · "+q.eligible+" pair long dalam 4 jam pertama · "+(q.evaluated==null?q.complete:q.evaluated)+" terukur · "+q.complete+" dengan VWAP · "+
        q.trend+" ikut tren · "+q.strict+" breakout searah · "+q.recovery+" pulih setelah turun ≥3% · "+q.tile+" TILE saat BTC pulih." :
        "Data antrean belum tersedia.");
      note("Pemulihan memerlukan BTC dan mayoritas alt naik 30 menit, taker buy ≥52% dan close melewati tiga high terakhir. Penghitungan memakai candle 5 menit tertutup. Satu pair bisa memenuhi beberapa syarat.");
      sub("Antrean · uji terpisah 5–15 Desember 2026");
      note("Replay 4 jam di open berikutnya dengan biaya 0,20%. Searah dan terbalik memakai harga akhir. WR dan hasil dengan SL mengikuti jalur harga. Setiap strategi memilih peluangnya sendiri. Angka R dijumlahkan tanpa batas modal.");
      group("Pilihan antrean",study.queue);
      sub("Uji waktu masuk · peluang yang sama");
      note("Hanya kesempatan yang akhirnya mendapat konfirmasi. Masuk lebih awal di kelompok ini memerlukan informasi masa depan. Konfirmasi kehilangan keunggulan saat entry terlambat lima menit. Pembukaan otomatis tetap mengikuti aturan yang sudah berlaku.");
      group("Waktu masuk long",study.paired);
      sub("Reversal 17 Desember · WIB");
      note("Semua kandidat berasal dari sisi short. Simulasi long memakai rencana baru. Empat pair sudah keluar dari antrean sebelum 05.35. HYPE termasuk di dalamnya. Data pasar bot saat itu terganggu.");
      group("Antrean 05.30",study.case);
      sub("TILE · seluruh emisi sampai 18 Desember 2026 pukul 22.45 WIB");
      note("2.892 baris termasuk sinyal berulang. 31 jauh dari acuan, 23 belum matang, 2 kekurangan data. Dari 2.836 yang terukur, 837 sempat naik ≥3% selama 4 jam. Harga tertinggi belum tentu dapat direalisasikan.");
      group("Seluruh TILE",study.tile);
      sub("Long asli per engine · uji 4 jam");
      note("Satu kesempatan per pair setiap 4 jam. ALL dihitung ulang lintas engine. N nol berarti tidak ada sampel yang memenuhi syarat.");
      group("Long per engine",study.engines);
      sub("Komposisi terpilih dari latihan");
      note("Kandidat ditentukan sebelum 5 Desember. Rebound up berarti BTC 4 jam di bawah −0,4%, BTC 1 jam naik ≥0,3% dan pair menguat 30 menit. Sampel kecil dan hasil negatif tetap ditampilkan.");
      group("Uji komposisi long",study.rules);
    }
    function execution() {
      var quality=(ba.activity||{}).quality||[], study=ba.r7_study||{};
      sub("Sebelum order · kedalaman 5 tingkat");
      note("Entry ditolak bila imbalan bersih tersisa kurang dari 1R dan rasio turun lebih dari 25% dari rencana. Harga, kedaluwarsa, likuiditas dan progres target diperiksa terpisah. Selisih positif berarti fill lebih buruk dari estimasi book.");
      var reasons={ok:"Terisi",stale:"Data lama",depth:"Volume kurang",rr:"Rasio turun",late:"Terlambat",expired:"Antrean habis",cost:"Biaya",outside:"Di luar batas",plan:"Target",unavailable:"Data gagal"};
      if(quality.length)dataTable(pane,"Pemeriksaan order",["WIB","Kanal","Arah","Hasil","Antre","Rasio awal","Rasio kini","Sisa bersih","Book → fill"],quality.map(function(x){
        return [when(x.t),x.engine.toUpperCase(),x.side,reasons[x.reason]||"Lainnya",x.age?fmtFixed(x.age/60000,1," m"):"—",fmtFixed(x.rr_plan,2),fmtFixed(x.rr_now,2),fmtFixed(x.remaining,2,"%"),colored(x.slip_bp,fmtFixed(x.slip_bp,2," bp"),true)];
      }));
      else note("Belum ada pemeriksaan akhir yang tercatat hari ini.");
      if(study.fills) {
        note("Rekonstruksi hingga 18 Desember 2026. Harga fill menggantikan book yang belum terekam. WLD dikeluarkan. Aturan gabungan dipilih setelah melihat hasil, sehingga estimasi ini masih perlu uji maju.");
        dataTable(pane,"Sensitivitas terhadap harga fill",["Aturan","N","WR jurnal","Total R jurnal"],study.fills.map(function(x){
          return [{original:"Awal",relative65:"Sisa rasio ≥65%",r7:"R7 gabungan"}[x.policy],x.n,pct(x.wr),r(x.net)];
        }));
      }
      var fills=(ba.activity||{}).fill_gaps||[];
      sub("Hari ini · sejak entry");
      note("Selisih positif berarti fill lebih buruk dari harga sinyal. Termasuk pergerakan selama menunggu. Respons mencakup proses buka posisi di broker.");
      if(fills.length)dataTable(pane,"Selisih harga sejak entry",["WIB","Engine","Sisi","Sinyal → fill","Respons buka","Close 5m WIB","Sinyal → close","Close → fill"],fills.map(function(x){
        return [when(x.t),x.engine.toUpperCase(),x.side,colored(x.gap_bp,sgn(x.gap_bp,2)+" bp",true),fmtFixed(x.response_ms,0," ms"),
          when(x.ref_ms),colored(x.signal_close_bp,fmtFixed(x.signal_close_bp,2," bp"),true),
          colored(x.close_fill_bp,fmtFixed(x.close_fill_bp,2," bp"),true)];
      }));
      else note("Belum ada fill dengan harga pembanding hari ini.");
      if(fills.length)note("Acuan memakai candle 5m terakhir yang tutup sebelum waktu jurnal dikurangi durasi buka. Selisih ke fill juga mencakup pergerakan pasar. Slippage bursa memerlukan harga bid/ask saat order.");
      var q = doc.quality || {};
      sub("Kualitas eksekusi · " + (doc.execution || []).length + " posisi terakhir");
      note("Selisih positif dalam basis poin (bp) berarti harga kurang menguntungkan. 100 bp = 1%. " +
        "Harga sinyal dan harga entry bisa berbeda karena waktu tunggu. SL jurnal belum tentu sama dengan trigger terakhir di bursa.");
      note((q.moves || 0) + " perubahan stop · " + (q.timed || 0) + " terukur · p95 " + fmtFixed(q.p95_ms, 0, " ms") +
        " · gagal konfirmasi " + (q.failed || 0) + " · gagal cadangan " + (q.fallback_failed || 0) + " · gagal simpan " + (q.state_failed || 0));
      dataTable(pane, "Audit posisi", ["Pair", "Tutup WIB", "Arah", "Sinyal", "Entry", "Δ bp", "Trigger SL",
        "Exit", "Δ SL bp", "Sumber SL", "Respons entry", "Respons SL", "Jeda jurnal"], (doc.execution || []).slice().reverse().map(function(a) {
        return [a.sym, when(a.exit_ms || a.t), a.side, fp(a.signal), fp(a.entry), colored(a.entry_bps, sgn(a.entry_bps), true),
          fp(a.trigger), fp(a.exit), colored(a.stop_bps, sgn(a.stop_bps), true),
          a.trigger_source === "ack" ? "Konfirmasi" : a.trigger_source === "journal" ? "Jurnal" : "—",
          fmtFixed(a.entry_ms, 0, " ms"), fmtFixed(a.ms, 0, " ms"), a.sync_ms == null ? "—" : fmtFixed(a.sync_ms / 1000, 1, " dtk")];
      }));
      note("Respons mengukur waktu permintaan sampai jawaban broker. Jeda jurnal dihitung sejak waktu exit bursa " +
        "hingga pencatatan lokal. Riwayat lama bisa tidak memiliki waktu respons.");
    }
    function calibration() {
      note("Time Machine memprediksi peluang hasil positif dalam 12 jam dengan trailing. " +
        "Hasil observasi memakai simulasi harga 5 menit dengan SL awal per sinyal. Skor Brier makin kecil makin baik.");
      function bins(title, values) {
        sub(title);
        if (!values || !values.length) {
          note("Menunggu 12 jam candle lengkap untuk evaluasi pertama.");
          return;
        }
        dataTable(pane, title, ["Probabilitas", "N", "Hari", "Prediksi", "Observasi", "Selisih", "Brier"],
          values.map(function(a) {
            return [a.bucket + "–" + (a.bucket + 10) + "%", a.n, a.days, pct(a.expected), pct(a.actual),
              sgn(a.actual - a.expected, 1) + " pp", fmtFixed(a.brier, 3)];
          }));
      }
      bins("Prediksi tersimpan · " + (doc.forecast_count || 0) + " dalam 30 hari", doc.calibration);
      bins("Prediksi saat posisi dibuka · 30 hari", doc.open_calibration);
      note("Posisi yang sudah lolos seleksi bisa memiliki distribusi berbeda dari seluruh kandidat. " +
        "Periksa jumlah observasi sebelum menafsirkan selisih.");
    }
    function activity() {
      var a = ba.activity || {}, t = a.total;
      if (!a.asof || !t) {
        note("Jurnal live belum tersedia. Jumlah transaksi belum bisa dihitung.");
        return;
      }
      var feed = [
        ["Dibuka hari ini", t.opened, t.long + " long · " + t.short + " short"],
        ["Sejak R5", t.post, "mulai " + when(a.since)],
        ["14 hari terakhir", t.opened14, t.long14 + " long · " + t.short14 + " short"],
        ["Ditutup hari ini", t.closed, "terakhir " + when(a.last_exit)]
      ];
      var strip = el("dl", "r5-activity");
      feed.forEach(function(group) {
        var pair = el("div");
        pair.appendChild(el("dt", null, group[0]));
        pair.appendChild(el("dd", null, String(group[1])));
        pair.appendChild(el("dd", null, group[2]));
        strip.appendChild(pair);
      });
      pane.appendChild(strip);
      var hold = a.hold_until > a.asof;
      var health = a.hold_until == null ? "Status jeda REST tidak terbaca" :
        hold ? "Jeda REST tercatat sampai " + when(a.hold_until) + " WIB" : "Tidak ada jeda REST aktif di catatan lokal";
      pane.appendChild(el("p", "r5-status" + (hold ? " paused" : ""), health + " · Pembaruan bot " +
        when(a.heartbeat) + " · Entry terakhir " + when(a.last_open) + " WIB"));
      note("Jurnal hingga " + when(a.asof) + " WIB. Hari dimulai pukul 00.00 WIB. Setiap ID pembukaan dihitung satu kali pada kanal utama. " +
        "Kolom antre dan tolak menghitung kombinasi pair, kanal, dan arah yang unik hari ini. Satu kombinasi bisa masuk keduanya.");
      var table = [t].concat(a.engines || []).map(function(row) {
        return [row.engine === "all" ? "Total" : row.engine.toUpperCase(), row.opened, row.long, row.short, row.post, row.opened14,
          row.long14, row.short14, row.waiting_unique, row.rejected_unique, row.cancelled_unique];
      });
      dataTable(pane, "Transaksi dari jurnal live", ["Engine", "Buka hari ini", "Long", "Short", "Sejak R5", "14 hari",
        "Long 14 hari", "Short 14 hari", "Antre", "Tolak", "Batal"], table);
      sub("Alasan keputusan hari ini");
      note(t.waits + " kali menunggu · " + t.rejects + " kali ditolak · " + t.cancelled + " pembatalan antrean · " +
        a.conflicts + " konflik. Kejadian berulang dihitung di bagian ini. " +
        "Data pasar tak terbaca " + a.unreadable + " kali" + (a.last_bad ? ", terakhir " + when(a.last_bad) + " WIB" : "") +
        ". Semua jalur AI gagal pada " + a.failed + " dari " + a.fallback + " percobaan cadangan.");
      var gates = a.gates || {}, rejected = gates.tolak || {}, queued = gates.tunggu || {};
      var labels = {entry_quality:"Harga akhir / rasio",segar:"Harga sudah bergerak", likuiditas:"Likuiditas", data_mati:"Data BTC / breadth tak terbaca",
        ema21_arah:"Arah EMA21", ema921_5m:"EMA9 / 21 pada 5m", short_breadth:"Breadth short", izin15:"Konfirmasi 15m",
        agent_kosong:"Keputusan AI kosong", quant_long_spread_overextended:"Long terlalu jauh dari BTC",
        other:"Alasan lainnya"};
      var rows = Object.keys(Object.assign({}, rejected, queued)).map(function(k) {
        var n = rejected[k] || 0, q = queued[k] || 0;
        return [labels[k] || k, n, q, n + q];
      }).sort(function(x, y){return y[3] - x[3];});
      dataTable(pane, "Frekuensi alasan keputusan", ["Alasan", "Tolak", "Antre", "Kejadian"], rows);
    }
    function r13Tab() {
      var st13 = ba.r13_study || {}, um = ba.usdtd_macro || {};
      sub("USDT.D Inverse Macro & Rezim R13");
      note("Window uji: " + (st13.window || "—") + " · Biaya " + (st13.cost_pct || 0.2) + "% / Stres " + (st13.stress_pct || 0.3) + "% · " +
        "Live USDT.D: " + (um.usdt_dom != null ? Number(um.usdt_dom).toFixed(2) + "%" : "—") + " · Bias: " + (um.macro_bias || "NEUTRAL") +
        (um.proxy_note ? " (" + um.proxy_note + ")" : ""));
      if (st13.promoted) {
        dataTable(pane, "Promosi Live R13", ["Komponen", "Aturan Dipromosikan"],
          Object.keys(st13.promoted).map(function (k) {
            var v = st13.promoted[k];
            return [k, Array.isArray(v) ? v.join(", ") : String(v)];
          }));
      }
      sub("Jalur 2 Pump (`pump_a1`) — Backtest Mode A/B & Exit Trailing R11");
      dataTable(pane, "Backtest Jalur 2 Pump R13", ["Varian", "N", "Hari", "WR%", "Net R", "Stress 0.30%", "Drop Best Day", "Max DD"],
        (st13.pump_a1 || []).map(function (x) {
          return [x.variant, x.n, x.days, pct(x.wr), r(x.net_r), r(x.stress_r), r(x.drop_day_r), x.max_dd_r != null ? x.max_dd_r + "R" : "—"];
        }));
      sub("Engine Baru `smc_sweep` (Top-100 Full 5m Scan)");
      dataTable(pane, "Backtest smc_sweep R13", ["Sisi", "Varian", "N", "Trail4 WR%", "Trail4 Net R", "Trail4 Stress", "Fix12 (2R) Net R"],
        (st13.smc_sweep || []).map(function (x) {
          return [x.side.toUpperCase(), x.variant, x.n, pct(x.trail4_wr), r(x.trail4_net_r), r(x.trail4_stress_r), r(x.fix12_net_r)];
        }));
      sub("21 Engine — Sebelum vs Sesudah (`ema50_3_not_opp`)");
      dataTable(pane, "Sebelum vs Sesudah 21 Engine R13", ["Engine", "Sisi", "N Lama", "WR Lama", "R Lama", "N Baru", "WR Baru", "R Baru", "Stress", "ΔNet R"],
        (st13.engines || []).map(function (x) {
          return [x.engine.toUpperCase(), x.side.toUpperCase(), x.before_n, pct(x.before_wr), r(x.before_net_r),
            x.after_n, pct(x.after_wr), r(x.after_net_r), r(x.after_stress_r), r(x.delta_net_r)];
        }));
    }
    function render() {
      pane.textContent = "";
      fresh.textContent = prefs.tab === "activity" ? "Jurnal · " + when((ba.activity || {}).asof) + " WIB" :
        prefs.tab === "r13" ? "R13 · " + ((ba.r13_study || {}).asof || "—") :
        when(doc.asof) + " WIB · " + doc.total + " masukan";
      Array.prototype.forEach.call(nav.children, function(b) {
        b.setAttribute("aria-pressed", String(b.dataset.view === prefs.tab));
      });
      ({direction: direction, longs: longs, reversal: turns, activity: activity, missed: opportunities, execution: execution, calibration: calibration, r13: r13Tab})[prefs.tab]();
    }
    [["direction", "Perbandingan"], ["longs", "Long & Short"], ["reversal", "Reversal & rezim"], ["activity", "N Trades live"], ["missed", "Peluang terlewat · " + (missed.count || 0)],
      ["execution", "Audit fill & SL"], ["calibration", "Kalibrasi Time Machine"], ["r13", "R13 · SMC & Pump"]].forEach(function(item) {
      if (!doc.asof && item[0] !== "activity" && item[0] !== "r13") return;
      if (item[0]==="longs" && !ba.r7_study) return;
      if (item[0]==="reversal" && !ba.r6_study) return;
      if (item[0]==="r13" && !ba.r13_study) return;
      var b = el("button", null, item[1]);
      b.type = "button";
      b.dataset.view = item[0];
      b.onclick = function(){prefs.tab = item[0]; render();};
      nav.appendChild(b);
    });
    render();
  }

  function renderTuningLab(host, ba) {
    var st13 = ba.r13_study || {};
    var arms = st13.aggregate_arms || [];
    var pumps = st13.pump_a1 || [];
    var smcs = st13.smc_sweep || [];
    if (!arms.length && !pumps.length) return;
    var sec = el("section", "bta-sec r13-tuner");
    sec.id = "bta-sec-tuner";
    var hd = el("div", "bta-sec-h");
    hd.appendChild(el("h3", null, "Lab Komposisi & Preset Tuning (R13)"));
    hd.appendChild(el("span", "hint", "Simulasi langsung dari bukti kausal R13 + salin blok .env aman"));
    sec.appendChild(hd);

    var opts = { ema50: true, usdtd: true, obMtf: false, pumpOn: true, pumpTrail: true, smcLong: true, amdLong: true, tierSOnly: false };
    var grid = el("div", "r13-tuner-grid");
    var toggles = el("div", "r13-tuner-toggles");
    var outBox = el("div", "r13-tuner-out");
    var envPre = el("pre", "r13-env-pre");
    var copyBtn = el("button", "bta-btn", "Salin Konfigurasi .env");
    copyBtn.type = "button";

    function pickArm(side, name) {
      return arms.filter(function (a) { return a.kind === "alert" && a.side === side && a.arm === name; })[0] || { n: 0, wr: 0, net_r: 0, stress_r: 0 };
    }
    function pickPump(name) {
      return pumps.filter(function (p) { return p.variant === name; })[0] || { n: 0, wr: 0, net_r: 0, stress_r: 0 };
    }
    function pickSmc(side, name) {
      return smcs.filter(function (s) { return s.side === side && s.variant === name; })[0] || { n: 0, trail4_wr: 0, trail4_net_r: 0, trail4_stress_r: 0 };
    }
    function updateLab() {
      var armKey = "before";
      if (opts.ema50 && opts.usdtd && opts.obMtf) armKey = "after_harness_comp";
      else if (opts.ema50 && opts.usdtd) armKey = "after_ema50_3_not_opp";
      else if (opts.ema50) armKey = "after_ema50_mtf3";
      else if (opts.usdtd) armKey = "after_usdtd_not_opp";
      else if (opts.obMtf) armKey = "after_ob_mtf2";

      var lA = pickArm("long", armKey);
      var sA = pickArm("short", armKey);
      var pA = opts.pumpOn ? pickPump(opts.pumpTrail ? "mode_ab_trail_r11" : "mode_ab_raw_nobe") : { n: 0, wr: 0, net_r: 0, stress_r: 0 };
      var smA = opts.smcLong ? pickSmc("long", opts.usdtd ? "smc7_not_opp" : "smc7_strict_any") : { n: 0, trail4_wr: 0, trail4_net_r: 0, trail4_stress_r: 0 };

      var totN = (lA.n || 0) + (sA.n || 0) + (pA.n || 0) + (smA.n || 0);
      var totR = (num(lA.net_r) || 0) + (num(sA.net_r) || 0) + (num(pA.net_r) || 0) + (num(smA.net_r) || 0);
      var totSt = (num(lA.stress_r) || 0) + (num(sA.stress_r) || 0) + (num(pA.stress_r) || 0) + (num(smA.trail4_stress_r) || 0);
      var wWins = ((num(lA.wr) || 0) * (lA.n || 0) + (num(sA.wr) || 0) * (sA.n || 0) + (num(pA.wr) || 0) * (pA.n || 0) + (num(smA.trail4_wr) || 0) * (smA.n || 0));
      var avgWr = totN ? wWins / totN : 0;

      outBox.textContent = "";
      [
        ["Profil Gate", armKey.replace("after_", "").toUpperCase()],
        ["Total N (Proksi)", String(totN)],
        ["Rata-rata WR%", fmtFixed(avgWr, 1, "%")],
        ["Net R (0.20%)", sgn(totR, 2) + "R"],
        ["Stress R (0.30%)", sgn(totSt, 2) + "R"],
        ["Jalur 2 Pump", opts.pumpOn ? (sgn(pA.net_r, 2) + "R · WR " + fmtFixed(pA.wr, 1, "%")) : "OFF"],
        ["SMC-7 LONG", opts.smcLong ? (sgn(smA.trail4_net_r, 2) + "R · WR " + fmtFixed(smA.trail4_wr, 1, "%")) : "SHADOW"]
      ].forEach(function (kv) {
        var box = el("div", "r13-tuner-kpi");
        box.appendChild(el("span", null, kv[0]));
        box.appendChild(el("b", null, kv[1]));
        outBox.appendChild(box);
      });

      var izin = ["ob", "oiflush"];
      if (opts.amdLong) izin.push("amd");
      if (opts.smcLong) izin.push("smc_sweep");
      izin.push("smc4h");
      envPre.textContent = [
        "QKUK_AT_PUMP_WATCH_A1_ON=0",
        "QKUK_AT_SL_INTEGRITY_MIN_PCT=3.0",
        "QKUK_AT_SWARM_CRASH_MAX_BTC4H=0.25",
        "QKUK_AT_SHORT_TRAIL_BE_R=0.0",
        "QKUK_AT_SHORT_TRAIL_ARM_R=1.2",
        "QKUK_AT_SHORT_TRAIL_R=1.2",
        "QKUK_AT_LONG_TRAIL_BE_R=0.8",
        "QKUK_AT_LONG_TRAIL_ARM_R=0.8",
        "QKUK_AT_LONG_TRAIL_R=1.0",
        "QKUK_AT_LONG_TIME_JAM=12",
        "QKUK_AT_RANGING_TIMING_GATE_ON=1",
        "QKUK_AT_RANGING_CHOP14_MIN=55.0",
        "QKUK_AT_RANGING_LONG_SKIP_ON=1",
        "QKUK_AT_RANGING_LONG_SKIP_CHOP14_MIN=58.0",
        "QKUK_AT_RANGING_WAIT_MENIT=360",
        "QKUK_AT_SMC_SWEEP_LIVE=" + (opts.smcLong ? "1" : "0"),
        "QKUK_AT_SMC_SWEEP_LIVE_MODE=smc7_strict_r18",
        "QKUK_AT_SMC_SWEEP_MAX_PER_CYCLE=6",
        "QKUK_AT_SMC_SWEEP_LONG_TIME_JAM=12",
        "QKUK_AT_SMC4H_LONG_R16_ON=1",
        "QKUK_AT_LIMIT_POST_ONLY_ON=1",
        "QKUK_AT_LIMIT_OFFSET_BPS=1.5",
        "QKUK_AT_LIMIT_WAIT_S=25",
        "QKUK_AT_LIMIT_FALLBACK_MARKET=1",
        "QKUK_AT_LIMIT_OB_MAX_DIST_PCT=0.8",
        "QKUK_AT_LIMIT_BOOK_ANCHOR=1",
        "QKUK_AT_LLM_NO_VETO_TIERS=1",
        "QKUK_AT_RANK_BYPASS_VOL24=20000000",
        "QKUK_AT_EMA921_5M_GATE=0",
        "QKUK_AT_USDTD_MACRO=" + (opts.usdtd ? "1" : "0"),
        "QKUK_AT_R13_EMA50_USDTD_GATE=" + ((opts.ema50 || opts.usdtd) ? "1" : "0"),
        "QKUK_AT_WLTILE_SHORT_R14_ON=1",
        "QKUK_AT_LONG_KANAL_IZIN=" + izin.join(","),
        "QKUK_AT_SHORT_KANAL_TOLAK=rcl4h,smc4h,ob",
        "QKUK_AT_TILE_ARAH=0",
        "QKUK_AT_LONG_TILE_ASIA_SL4=0",
        "QKUK_AT_SWARM_REV_LONG_KANAL=ob,amd,smc_sweep,smc4h,ob1d,wlob1d",
        "QKUK_AT_SHORT_RSI_ESCAPE_ON=1",
        "QKUK_AT_SHORT_RSI_ESCAPE_KANAL=2h,wl2h",
        "QKUK_AT_PUMP_EMA50_BEAR_RELEASE_ON=0",
        "QKUK_AT_PUMP_EMA50_BEAR_MIN_TF=3",
        "QKUK_AT_TIER_S_ONLY=" + (opts.tierSOnly ? "1" : "0")
      ].join("\n");
    }

    [
      ["ema50", "Gate EMA 50 MTF ≥ 3/5 searah"],
      ["usdtd", "Filter USDT.D Inverse Macro (tidak berlawanan)"],
      ["obMtf", "Wajibkan konfluensi OB MTF (harness comp)"],
      ["smcLong", "Aktifkan `smc_sweep` LIVE (smc7_strict_r18)"],
      ["amdLong", "Izinkan AMD di `LONG_KANAL_IZIN`"],
      ["tierSOnly", "Mode Defensif: Trio TIER S Murni (QKUK_AT_TIER_S_ONLY=1)"]
    ].forEach(function (item) {
      var lbl = el("label", "r13-chk");
      var inp = document.createElement("input");
      inp.type = "checkbox";
      inp.checked = opts[item[0]];
      inp.onchange = function () { opts[item[0]] = inp.checked; updateLab(); };
      lbl.appendChild(inp);
      lbl.appendChild(el("span", null, item[1]));
      toggles.appendChild(lbl);
    });

    copyBtn.onclick = function () {
      var txt = envPre.textContent;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () {
          copyBtn.textContent = "Tersalin ✓";
          setTimeout(function () { copyBtn.textContent = "Salin Konfigurasi .env"; }, 1800);
        }).catch(function () {});
      }
    };

    var exportBtn = el("button", "bta-btn r14-export-btn", "Ekspor tuning_preset.json");
    exportBtn.type = "button";
    exportBtn.onclick = function () {
      var izin = ["ob", "oiflush"];
      if (opts.amdLong) izin.push("amd");
      if (opts.smcLong) izin.push("smc_sweep");
      var preset = {
        version: "r22",
        generated_at: new Date().toISOString(),
        env_overrides: {
          QKUK_AT_PUMP_WATCH_A1_ON: "0",
          QKUK_AT_SL_INTEGRITY_MIN_PCT: "3.0",
          QKUK_AT_SWARM_CRASH_MAX_BTC4H: "0.25",
          QKUK_AT_SHORT_TRAIL_BE_R: "0.0",
          QKUK_AT_SHORT_TRAIL_ARM_R: "1.2",
          QKUK_AT_SHORT_TRAIL_R: "1.2",
          QKUK_AT_LONG_TRAIL_BE_R: "0.8",
          QKUK_AT_LONG_TRAIL_ARM_R: "0.8",
          QKUK_AT_LONG_TRAIL_R: "1.0",
          QKUK_AT_LONG_TIME_JAM: "12",
          QKUK_AT_RANGING_TIMING_GATE_ON: "1",
          QKUK_AT_RANGING_CHOP14_MIN: "55.0",
          QKUK_AT_RANGING_LONG_SKIP_ON: "1",
          QKUK_AT_RANGING_LONG_SKIP_CHOP14_MIN: "58.0",
          QKUK_AT_RANGING_WAIT_MENIT: "360",
          QKUK_AT_SMC_SWEEP_LIVE: opts.smcLong ? "1" : "0",
          QKUK_AT_SMC_SWEEP_LIVE_MODE: "smc7_strict_r18",
          QKUK_AT_SMC_SWEEP_MAX_PER_CYCLE: "6",
          QKUK_AT_SMC_SWEEP_LONG_TIME_JAM: "12",
          QKUK_AT_SMC4H_LONG_R16_ON: "1",
          QKUK_AT_LIMIT_POST_ONLY_ON: "1",
          QKUK_AT_LIMIT_OFFSET_BPS: "1.5",
          QKUK_AT_LIMIT_WAIT_S: "25",
          QKUK_AT_LIMIT_FALLBACK_MARKET: "1",
          QKUK_AT_LIMIT_OB_MAX_DIST_PCT: "0.8",
          QKUK_AT_LIMIT_BOOK_ANCHOR: "1",
          QKUK_AT_LLM_NO_VETO_TIERS: "1",
          QKUK_AT_RANK_BYPASS_VOL24: "20000000",
          QKUK_AT_EMA921_5M_GATE: "0",
          QKUK_AT_USDTD_MACRO: opts.usdtd ? "1" : "0",
          QKUK_AT_R13_EMA50_USDTD_GATE: (opts.ema50 || opts.usdtd) ? "1" : "0",
          QKUK_AT_WLTILE_SHORT_R14_ON: "1",
          QKUK_AT_LONG_KANAL_IZIN: izin.concat(["smc4h"]).join(","),
          QKUK_AT_SHORT_KANAL_TOLAK: "rcl4h,smc4h,ob",
          QKUK_AT_TILE_ARAH: "0",
          QKUK_AT_LONG_TILE_ASIA_SL4: "0",
          QKUK_AT_SWARM_REV_LONG_KANAL: "ob,amd,smc_sweep,smc4h,ob1d,wlob1d",
          QKUK_AT_SHORT_RSI_ESCAPE_ON: "1",
          QKUK_AT_SHORT_RSI_ESCAPE_KANAL: "2h,wl2h",
          QKUK_AT_PUMP_EMA50_BEAR_RELEASE_ON: "0",
          QKUK_AT_PUMP_EMA50_BEAR_MIN_TF: "3",
          QKUK_AT_TIER_S_ONLY: opts.tierSOnly ? "1" : "0"
        },
        audit_cmd: "python3 zenbnb/autotrade/tuning_preset.py --diff"
      };
      var jsonTxt = JSON.stringify(preset, null, 2);
      try {
        var blob = new Blob([jsonTxt], { type: "application/json" });
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = "tuning_preset.json";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      } catch (_e) {}
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(jsonTxt).catch(function () {});
      }
      exportBtn.textContent = "Preset Diekspor ✓";
      setTimeout(function () { exportBtn.textContent = "Ekspor tuning_preset.json"; }, 1800);
    };

    var btnRow = el("div", "r14-btn-row");
    btnRow.appendChild(copyBtn);
    btnRow.appendChild(exportBtn);
    var right = el("div", "r13-tuner-right");
    right.appendChild(outBox);
    right.appendChild(envPre);
    right.appendChild(btnRow);
    right.appendChild(el("p", "r14-cli-hint", "Audit read-only sebelum terapkan ke .env: python3 zenbnb/autotrade/tuning_preset.py --diff"));
    grid.appendChild(toggles);
    grid.appendChild(right);
    sec.appendChild(grid);
    host.appendChild(sec);
    updateLab();
  }

  function makeLiveBadge(st, isBest, note) {
    var wrap = el("span", "qk-badges");
    var s = String(st || "SHADOW").toUpperCase();
    var cls = s === "LIVE" ? "qk-badge-live"
            : s === "HARNESS" ? "qk-badge-harness"
            : s === "KOMPAS" ? "qk-badge-kompas"
            : "qk-badge-off";
    var lbl = s === "LIVE" ? "\u25cf AKTIF LIVE"
            : s === "HARNESS" ? "\u25cf HARNESS"
            : s === "KOMPAS" ? "KOMPAS"
            : s === "DIMATIKAN" ? "DIMATIKAN" : "SHADOW";
    var b = el("span", cls, lbl);
    if (note) b.title = String(note);
    wrap.appendChild(b);
    if (isBest) wrap.appendChild(el("span", "qk-badge-best", "\u2605 TERBAIK"));
    return wrap;
  }

  function renderR14AuditPanel(host, ba) {
    var r14 = ba && ba.r14_audit;
    if (!r14 || !Array.isArray(r14.engine_matrix) || !r14.engine_matrix.length) return;
    var sec = el("section", "bta-sec r14-audit");
    sec.id = "bta-sec-r14";
    var hd = el("div", "bta-sec-h");
    hd.appendChild(el("h3", null, "Audit Semua Engine R14 · Walk-Forward & Kalibrasi Riil"));
    hd.appendChild(el("span", "hint", (r14.asof || "—") + " · " + (r14.window || "") + " · biaya 0.20% / stress 0.30%"));
    sec.appendChild(hd);

    // 1. Real Slippage / Funding Calibration + r10_routes.sqlite
    var cal = r14.slip_funding_cal || {};
    var slip = cal.slip_bps || {};
    var fee = cal.fee_usd || {};
    var fund = cal.funding_usd || {};
    var r10 = cal.r10_routes || {};
    var calGrid = el("div", "r14-cal-grid");
    [
      ["Live Closed (excl. WLD)", String(cal.live_closed_n || 0) + " trade"],
      ["Gross → Net R", sgn(cal.r_gross_sum, 2) + "R → " + sgn(cal.r_net_sum, 2) + "R"],
      ["Cost Drag R", sgn(-(num(cal.cost_drag_r) || 0), 3) + "R"],
      ["Slippage Median / P90", (slip.median != null ? slip.median : "—") + " / " + (slip.p90 != null ? slip.p90 : "—") + " bps"],
      ["Fee / Funding Total", "$" + fmtFixed(fee.sum || 0, 2) + " / $" + fmtFixed(fund.sum || 0, 2)],
      ["r10_routes Reviews", String(r10.total_reviews || 0) + " · lat " + (r10.avg_latency_ms != null ? r10.avg_latency_ms + " ms" : "—")]
    ].forEach(function (kv) {
      var box = el("div", "r13-tuner-kpi");
      box.appendChild(el("span", null, kv[0]));
      box.appendChild(el("b", null, kv[1]));
      calGrid.appendChild(box);
    });
    sec.appendChild(calGrid);

    // 2. Daily Walk-Forward Comparison (last 18 active days bars + concise summary)
    var dwf = (r14.daily_walkforward || []).slice(-18);
    if (dwf.length) {
      sec.appendChild(el("h4", "r14-subh", "Walk-Forward Harian (18 Hari Terakhir · R14 Net R vs Before)"));
      var wfWrap = el("div", "r14-wf-bars");
      var maxAbs = dwf.reduce(function (m, d) {
        return Math.max(m, Math.abs(num(d.r14_r) || 0), Math.abs(num(d.before_r) || 0));
      }, 1);
      dwf.forEach(function (d) {
        var col = el("div", "r14-wf-col");
        var rv = num(d.r14_r) || 0;
        var bv = num(d.before_r) || 0;
        var pctH = Math.min(100, Math.max(6, Math.round(Math.abs(rv) / maxAbs * 100)));
        var bar = el("i", "r14-wf-bar " + (rv >= 0 ? "pos" : "neg"));
        bar.style.height = pctH + "%";
        bar.title = d.date + " · R14 " + sgn(rv, 2) + "R (n=" + (d.r14_n || 0) + ") · Before " + sgn(bv, 2) + "R · Live " + sgn(d.live_r || 0, 2) + "R";
        var stage = el("div", "r14-wf-track");
        stage.appendChild(bar);
        col.appendChild(stage);
        col.appendChild(el("span", null, String(d.date || "").slice(5)));
        wfWrap.appendChild(col);
      });
      sec.appendChild(wfWrap);
    }

    // 3. Full 42-row Engine Matrix with filter chips
    var lmap14 = (ba && ba.live_engine_map && ba.live_engine_map.engines) || {};
    sec.appendChild(el("h4", "r14-subh", "Matriks Kesehatan Semua Engine (LONG & SHORT · Backtest + Live)"));
    var filt = "ALL";
    var fBar = el("div", "r14-filt-bar");
    var tblWrap = el("div", "bta-tbl-wrap r14-tbl-wrap");
    function drawMatrix() {
      tblWrap.textContent = "";
      var rows = (r14.engine_matrix || []).filter(function (x) {
        var key = String(x.engine || "").toLowerCase() + "|" + String(x.side || "").toLowerCase();
        var li = lmap14[key] || {};
        if (filt === "ALL") return true;
        if (filt === "LIVE_NOW") return li.status === "LIVE" || li.status === "HARNESS";
        if (filt === "LONG" || filt === "SHORT") return String(x.side || "").toUpperCase() === filt;
        return String(x.status || "").indexOf(filt) === 0;
      });
      var tbl = el("table", "bta-tbl r14-tbl");
      var thead = el("thead");
      var hr = el("tr");
      ["Engine", "Sisi", "BT B-N", "B-NetR", "A-N", "A-WR%", "A-NetR", "Stress", "Live N", "Live WR", "Live R", "Rekom", "Live"].forEach(function (h) {
        hr.appendChild(el("th", null, h));
      });
      thead.appendChild(hr);
      tbl.appendChild(thead);
      var tb = el("tbody");
      rows.forEach(function (x) {
        var key = String(x.engine || "").toLowerCase() + "|" + String(x.side || "").toLowerCase();
        var li = lmap14[key] || {};
        var rCls = (li.status === "LIVE" || li.status === "HARNESS") ? "qk-row-live"
                 : (li.status === "DIMATIKAN" || li.status === "SHADOW") ? "qk-row-off" : "";
        var tr = el("tr", rCls);
        var st = String(x.status || "");
        var stCls = st.indexOf("KEEP") === 0 ? "pos" : st.indexOf("DISABLE") === 0 ? "neg" : "warn";
        [
          String(x.engine || "").toUpperCase(),
          String(x.side || "").toUpperCase(),
          String(x.bt_before_n || 0),
          sgn(x.bt_before_net_r, 2) + "R",
          String(x.bt_after_n || 0),
          x.bt_after_wr != null ? fmtFixed(x.bt_after_wr, 1, "%") : "—",
          sgn(x.bt_after_net_r, 2) + "R",
          sgn(x.bt_after_stress_r, 2) + "R",
          String(x.live_n || 0),
          x.live_wr != null ? fmtFixed(x.live_wr, 1, "%") : "—",
          sgn(x.live_net_r, 2) + "R",
          st.split(" / ")[0]
        ].forEach(function (val, ci) {
          var td = el("td", ci === 11 ? ("r14-st " + stCls) : (ci === 6 || ci === 7 || ci === 10) ? (String(val).indexOf("+") === 0 ? "pos" : String(val).indexOf("−") === 0 ? "neg" : "") : "", val);
          if (ci === 11 && x.rekomendasi) td.title = x.rekomendasi;
          tr.appendChild(td);
        });
        var tdL = el("td");
        tdL.appendChild(makeLiveBadge(li.status || "SHADOW", !!li.best, li.note));
        tr.appendChild(tdL);
        tb.appendChild(tr);
      });
      tbl.appendChild(tb);
      tblWrap.appendChild(tbl);
    }
    [["ALL", "Semua (" + r14.engine_matrix.length + ")"], ["LIVE_NOW", "\u25cf AKTIF LIVE"], ["LONG", "LONG"], ["SHORT", "SHORT"], ["KEEP", "KEEP"], ["TUNE", "TUNE"], ["DISABLE", "DISABLE"]].forEach(function (p) {
      var b = el("button", "r14-filt-btn" + (p[0] === filt ? " on" : ""), p[1]);
      b.type = "button";
      b.onclick = function () {
        filt = p[0];
        Array.prototype.forEach.call(fBar.children, function (c) { c.classList.toggle("on", c === b); });
        drawMatrix();
      };
      fBar.appendChild(b);
    });
    sec.appendChild(fBar);
    sec.appendChild(tblWrap);
    drawMatrix();

    host.appendChild(sec);
  }


  function renderTuningHistoryPanel(host, ba) {
    var r16 = (ba && ba.r16_tuning) || {};
    var th = (ba && ba.tuning_history) || {};
    var hist = Array.isArray(th.history) && th.history.length ? th.history : (Array.isArray(r16.history) ? r16.history : []);
    var rows = Array.isArray(r16.rows) ? r16.rows : [];
    if (!hist.length && !rows.length) return;

    var sec = el("section", "bta-sec r16-hist r14-audit");
    sec.id = "bta-sec-r16";
    var hd = el("div", "bta-sec-h");
    hd.appendChild(el("h3", null, "Progresi Tuning R16 · ΔWinrate Before vs After & Post-Only OB"));
    hd.appendChild(el("span", "hint", (r16.asof || th.updated_wib || "—") + " · pelacakan permanen setiap update tuning · MC 10k"));
    sec.appendChild(hd);

    var v0 = hist[0] || {};
    var v2 = hist.filter(function (x) { return String(x.version || "").indexOf("V2_") === 0; })[0] || v0;
    var v4 = hist.filter(function (x) { return String(x.version || "").indexOf("V4_") === 0; })[0] || hist[hist.length - 1] || {};
    var v3 = hist.filter(function (x) { return String(x.version || "").indexOf("V3_") === 0; })[0] || v4;
    var actVer = String(th.active_version || "");
    var vCur = (actVer ? hist.filter(function (x) { return String(x.version || "") === actVer; })[0] : null)
      || hist.filter(function (x) { return String(x.version || "") === "V18_r37_live" || x.status === "active_r37"; })[0]
      || hist.filter(function (x) { return String(x.version || "") === "V17_r36_live" || x.status === "active_r36"; })[0]
      || hist.filter(function (x) { return String(x.version || "") === "V16_r35_live" || x.status === "active_r35"; })[0]
      || hist.filter(function (x) { return String(x.version || "") === "V15_r34_live" || x.status === "active_r34"; })[0]
      || hist.filter(function (x) { return String(x.version || "") === "V14_r33_live" || x.status === "active_r33"; })[0]
      || hist.filter(function (x) { return String(x.version || "") === "V13_r32_live" || x.status === "active_r32"; })[0]
      || hist.filter(function (x) { return String(x.version || "") === "V12_r31_live" || x.status === "active_r31"; })[0]
      || hist.filter(function (x) { return String(x.version || "") === "V11_r28_live" || x.status === "active_r28"; })[0]
      || hist.filter(function (x) { return String(x.version || "") === "V10_r26_live" || x.status === "active_r26"; })[0]
      || hist.filter(function (x) { return String(x.version || "") === "V9_r22_timing" || x.status === "active_r22"; })[0]
      || hist[hist.length - 1] || v4;
    var tierSAll = (r16.tier_s_summary && r16.tier_s_summary.ALL) || null;
    var tierSShort = (r16.tier_s_summary && r16.tier_s_summary.SHORT) || null;

    var callout = el("div", "r16-callout");
    var cLive = el("div", "r16-call-card live");
    var cLiveB = el("span", "qk-badges");
    cLiveB.appendChild(el("span", "qk-badge-live", "\u25cf AKTIF LIVE SEKARANG"));
    cLiveB.appendChild(el("span", "qk-badge-best", "\u2605 TERBAIK (NET R & WF 5/5)"));
    cLive.appendChild(cLiveB);
    cLive.appendChild(el("h4", null, String(vCur.label || v4.label || "V10 · R26 Live")));
    cLive.appendChild(el("p", null,
      "WR " + fmtFixed(vCur.wr, 2, "%") + " (" + sgn(vCur.delta_wr_vs_v0, 2) + "% vs V0 / "
      + sgn(vCur.delta_wr_vs_v2, 2) + "% vs R15) · Net " + sgn(vCur.net_r, 2) + "R · Holdout "
      + sgn(vCur.ho_net_r, 2) + "R · WF " + String(vCur.wf_pos_folds || 5) + "/5 · MC "
      + fmtFixed(vCur.mc_prob_pos, 1, "%") + " · P95 DD " + fmtFixed(vCur.mc_p95_dd, 1, "R")));
    callout.appendChild(cLive);

    var cBest = el("div", "r16-call-card best");
    var cBestB = el("span", "qk-badges");
    cBestB.appendChild(el("span", "qk-badge-best", "\u2605 WR TERTINGGI & DD TERKECIL"));
    cBestB.appendChild(el("span", "qk-badge-kompas", "KANDIDAT DEFENSIF"));
    cBest.appendChild(cBestB);
    cBest.appendChild(el("h4", null, "V4 · Trio TIER S Murni (+ Post-Only)"));
    if (tierSAll) {
      cBest.appendChild(el("p", null,
        "WR " + fmtFixed(tierSAll.wr, 2, "%")
        + (tierSShort ? " (SHORT " + fmtFixed(tierSShort.wr, 2, "%") + ")" : "")
        + " · Net " + sgn(tierSAll.net_r, 2) + "R · Holdout " + sgn(tierSAll.ho_net_r, 2)
        + "R · WF " + String(tierSAll.wf_pos_folds || 4) + "/5 · P95 DD "
        + fmtFixed(tierSAll.mc_p95_dd, 1, "R") + " · N=" + String(tierSAll.n || 0)));
    } else {
      cBest.appendChild(el("p", null, "WR 56.69% (SHORT 58.84%) · Net +227.79R · Holdout +72.34R · WF 4/5 · P95 DD 13.0R · N=658"));
    }
    callout.appendChild(cBest);
    sec.appendChild(callout);

    var kpi = el("div", "r14-cal-grid");
    [
      ["Winrate V0 → Live", fmtFixed(v0.wr, 2, "%") + " → " + fmtFixed(vCur.wr, 2, "%") + " (" + sgn(vCur.delta_wr_vs_v0, 2) + "%)"],
      ["ΔWR vs R15 (V2)", fmtFixed(v2.wr, 2, "%") + " → " + fmtFixed(vCur.wr, 2, "%") + " (" + sgn(vCur.delta_wr_vs_v2, 2) + "%)"],
      ["Net R Live (Mkt → GTX)", sgn(v3.live_slip_r, 2) + "R → " + sgn(vCur.live_slip_r != null ? vCur.live_slip_r : vCur.net_r, 2) + "R"],
      ["Holdout 30% & MC", sgn(vCur.ho_net_r, 2) + "R · MC " + fmtFixed(vCur.mc_prob_pos, 1, "%") + " · DD " + fmtFixed(vCur.mc_p95_dd, 1, "R")]
    ].forEach(function (kv) {
      var box = el("div", "r13-tuner-kpi");
      box.appendChild(el("span", null, kv[0]));
      box.appendChild(el("b", null, kv[1]));
      kpi.appendChild(box);
    });
    sec.appendChild(kpi);

    // R17 Ops Telemetry Strip (Maker GTX Fill-Rate, Slippage, USDT.D 5m Feed, smc_sweep SHORT Forward)
    var mt = (ba && ba.maker_telemetry) || {};
    var utv = (ba && ba.usdtd_tv_status) || {};
    var smcf = (ba && ba.smc_short_forward) || {};
    var opsGrid = el("div", "r14-cal-grid");
    var frTxt = mt.maker_fill_rate_pct != null
      ? (fmtFixed(mt.maker_fill_rate_pct, 1, "%") + " (" + (mt.n_maker || 0) + "/" + (mt.n_post_only_attempts || 0) + ") · " + String(mt.status || "COLLECTING"))
      : ("COLLECTING (0/" + (mt.n_post_only_attempts || 0) + " GTX · leg " + (mt.n_legacy_market || 0) + ")");
    var slpTxt = (mt.median_slip_maker_bps != null ? fmtFixed(mt.median_slip_maker_bps, 1, " bps") : "—")
      + " mkr / " + (mt.median_slip_all_bps != null ? fmtFixed(mt.median_slip_all_bps, 1, " bps") : "47.7 bps") + " all";
    var utvTxt = String(utv.feed_source || "synth_5m_calibrated")
      + (utv.last_close != null ? " · " + fmtFixed(utv.last_close, 2, "%") : "")
      + (utv.tv_native_fresh ? " · TV LIVE" : " · kalibrasi");
    var fwdTxt = String(smcf.days_observed || 0) + "/" + String(smcf.target_days || 14) + " hari · 24j "
      + (smcf.wr_24h != null ? fmtFixed(smcf.wr_24h, 1, "%") : "—") + " " + sgn(smcf.net_r_24h || 0, 2) + "R";
    [
      ["Maker Fill Rate (target ≥75%)", frTxt],
      ["Slippage Live (GTX vs Base 47.7)", slpTxt],
      ["Feed USDT.D 5m", utvTxt],
      ["SMC7 SHORT OB>BSL Forward", fwdTxt]
    ].forEach(function (kv) {
      var box = el("div", "r13-tuner-kpi");
      box.appendChild(el("span", null, kv[0]));
      box.appendChild(el("b", null, kv[1]));
      opsGrid.appendChild(box);
    });
    sec.appendChild(opsGrid);

    var r17 = (ba && ba.r17_study) || {};
    if (Array.isArray(r17.before_after_r17) && r17.before_after_r17.length) {
      sec.appendChild(el("h4", "r14-subh", "R17 Before vs After (V4 R16 → V5 R17) & Ablasi Uji Kausal (MC 10k)"));
      var baWrap = el("div", "bta-tbl-wrap r14-tbl-wrap");
      var bt = el("table", "bta-tbl r14-tbl");
      var bth = el("thead"), bhr = el("tr");
      ["Stage", "Sisi", "N", "ΔN", "WR%", "ΔWR", "Net R", "ΔNet R", "Holdout", "WF", "MC P(>0)", "P95 DD", "Status"].forEach(function (h) {
        bhr.appendChild(el("th", null, h));
      });
      bth.appendChild(bhr); bt.appendChild(bth);
      var btb = el("tbody");
      r17.before_after_r17.filter(function (x) { return x.side === "ALL" || x.side === "SHORT"; }).forEach(function (x) {
        var st = String(x.status || "");
        var isLive17 = st === "active_r17";
        var isTierS17 = st === "tier_s_r17";
        var isRej = st === "rejected_ablation";
        var tr = el("tr", isLive17 ? "qk-row-live" : isTierS17 ? "qk-row-best" : isRej ? "qk-row-off" : "");
        [
          String(x.label || x.stage || ""),
          String(x.side || "ALL"),
          String(x.n || 0),
          (num(x.delta_n_vs_r16) > 0 ? "+" : "") + String(x.delta_n_vs_r16 || 0),
          fmtFixed(x.wr, 2, "%"),
          sgn(x.delta_wr_vs_r16, 2) + "%",
          sgn(x.net_r, 2) + "R",
          sgn(x.delta_net_r_vs_r16, 2) + "R",
          sgn(x.ho_net_r, 2) + "R",
          String(x.wf_pos_folds || 0) + "/5",
          fmtFixed(x.mc_prob_pos, 1, "%"),
          fmtFixed(x.mc_p95_dd, 1, "R")
        ].forEach(function (v, ci) {
          var cls = (ci === 5 || ci === 6 || ci === 7 || ci === 8) ? (String(v).indexOf("+") === 0 ? "pos" : String(v).indexOf("−") === 0 ? "neg" : "") : "";
          tr.appendChild(el("td", cls, v));
        });
        var tdS = el("td");
        var bws = el("span", "qk-badges");
        if (isLive17) {
          bws.appendChild(el("span", "qk-badge-live", "\u25cf AKTIF LIVE"));
          bws.appendChild(el("span", "qk-badge-best", "\u2605 TERBAIK"));
        } else if (isTierS17) {
          bws.appendChild(el("span", "qk-badge-best", "\u2605 WR TERTINGGI"));
        } else if (isRej) {
          bws.appendChild(el("span", "qk-badge-off", "DITOLAK (−2.14R)"));
        } else {
          bws.appendChild(el("span", "qk-badge-kompas", "BASELINE R16"));
        }
        tdS.appendChild(bws); tr.appendChild(tdS);
        btb.appendChild(tr);
      });
      if (Array.isArray(r17.unlocked_ablation)) {
        r17.unlocked_ablation.forEach(function (u) {
          var isBad = (num(u.net_r) || 0) < 0;
          var tr = el("tr", isBad ? "qk-row-off" : "qk-row-live");
          [
            String(u.label || u.key || ""),
            "ΔSHORT",
            String(u.n || 0),
            "—",
            fmtFixed(u.wr, 2, "%"),
            "—",
            sgn(u.net_r, 2) + "R",
            sgn(u.avg_r, 3) + "R",
            sgn(u.ho_net_r, 2) + "R",
            String(u.wf_pos_folds || 0) + "/5",
            fmtFixed(u.mc_prob_pos, 1, "%"),
            fmtFixed(u.mc_p95_dd, 1, "R")
          ].forEach(function (v, ci) {
            var cls = (ci === 6 || ci === 7 || ci === 8) ? (String(v).indexOf("+") === 0 ? "pos" : String(v).indexOf("−") === 0 ? "neg" : "") : "";
            tr.appendChild(el("td", cls, v));
          });
          var tdS = el("td");
          tdS.appendChild(el("span", isBad ? "qk-badge-off" : "qk-badge-live", isBad ? "DITOLAK" : "\u25cf DITERIMA"));
          tr.appendChild(tdS);
          btb.appendChild(tr);
        });
      }
      bt.appendChild(btb); baWrap.appendChild(bt); sec.appendChild(baWrap);
    }
    if (Array.isArray(r17.pump_ab) && r17.pump_ab.length) {
      sec.appendChild(el("h4", "r14-subh", "R17 Uji A/B Pump A1: bad_mkt vs EMA50 Bearish ≥ 3/5 TF (72j R11 Trail)"));
      var pWrap = el("div", "bta-tbl-wrap r14-tbl-wrap");
      var pt = el("table", "bta-tbl r14-tbl");
      var pth = el("thead"), phr = el("tr");
      ["Varian", "N", "WR%", "Net R", "Avg R", "Stress 0.30%", "Holdout 30%", "WF", "MC P(>0)", "P95 DD", "Status"].forEach(function (h) {
        phr.appendChild(el("th", null, h));
      });
      pth.appendChild(phr); pt.appendChild(pth);
      var ptb = el("tbody");
      r17.pump_ab.forEach(function (p) {
        var b = String(p.badge || "");
        var isLiveP = b === "AKTIF_R17" || b === "AKTIF_LIVE_A1";
        var isBestP = b === "TERBAIK_WR_EV";
        var tr = el("tr", isLiveP ? "qk-row-live" : isBestP ? "qk-row-best" : "");
        [
          String(p.label || p.key || ""),
          String(p.n || 0),
          fmtFixed(p.wr, 1, "%"),
          sgn(p.net_r, 2) + "R",
          sgn(p.avg_r, 3) + "R",
          sgn(p.stress_r, 2) + "R",
          sgn(p.ho_net_r, 2) + "R",
          String(p.wf_pos_folds || 0) + "/5",
          fmtFixed(p.mc_prob_pos, 1, "%"),
          fmtFixed(p.mc_p95_dd, 1, "R")
        ].forEach(function (v, ci) {
          var cls = (ci === 3 || ci === 4 || ci === 5 || ci === 6) ? (String(v).indexOf("+") === 0 ? "pos" : String(v).indexOf("−") === 0 ? "neg" : "") : "";
          tr.appendChild(el("td", cls, v));
        });
        var tdB = el("td");
        var bws = el("span", "qk-badges");
        if (b === "AKTIF_R17") bws.appendChild(el("span", "qk-badge-live", "\u25cf AKTIF LIVE"));
        else if (b === "AKTIF_LIVE_A1") bws.appendChild(el("span", "qk-badge-live", "\u25cf BASELINE A1"));
        else if (b === "TERBAIK_WR_EV") {
          bws.appendChild(el("span", "qk-badge-live", "\u25cf BOOST +4"));
          bws.appendChild(el("span", "qk-badge-best", "\u2605 TERBAIK"));
        } else if (b === "TERLALU_KETAT") bws.appendChild(el("span", "qk-badge-off", "TERLALU KETAT"));
        else bws.appendChild(el("span", "qk-badge-kompas", "REFERENSI"));
        tdB.appendChild(bws); tr.appendChild(tdB);
        ptb.appendChild(tr);
      });
      pt.appendChild(ptb); pWrap.appendChild(pt); sec.appendChild(pWrap);
    }

    if (hist.length) {
      var barsWrap = el("div", "r16-prog-bars");
      var maxWr = hist.reduce(function (m, h) { return Math.max(m, num(h.wr) || 0); }, 60);
      hist.forEach(function (h) {
        var rowB = el("div", "r16-prog-row");
        var hasR37Hist = hist.some(function (z) { return z.version === "V18_r37_live" || z.status === "active_r37"; });
        var hasR36Hist = hist.some(function (z) { return z.version === "V17_r36_live" || z.status === "active_r36"; });
        var hasR35Hist = hist.some(function (z) { return z.version === "V16_r35_live" || z.status === "active_r35"; });
        var hasR34Hist = hist.some(function (z) { return z.version === "V15_r34_live" || z.status === "active_r34"; });
        var hasR33Hist = hist.some(function (z) { return z.version === "V14_r33_live" || z.status === "active_r33"; });
        var hasR32Hist = hist.some(function (z) { return z.version === "V13_r32_live" || z.status === "active_r32"; });
        var hasR31Hist = hist.some(function (z) { return z.version === "V12_r31_live" || z.status === "active_r31"; });
        var hasR28Hist = hist.some(function (z) { return z.version === "V11_r28_live" || z.status === "active_r28"; });
        var hasR26Hist = hist.some(function (z) { return z.version === "V10_r26_live" || z.status === "active_r26"; });
        var hasR22Hist = hist.some(function (z) { return z.version === "V9_r22_timing"; });
        var hasR21Hist = hist.some(function (z) { return z.version === "V8_r21_unblock"; });
        var hasR20Hist = hist.some(function (z) { return z.version === "V7_r20_cons"; });
        var hasR19Hist = hist.some(function (z) { return z.version === "V6_r19_cons"; });
        var isLiveVer = String(h.version || "") === "V18_r37_live" || h.status === "active_r37"
          || (!hasR37Hist && (String(h.version || "") === "V17_r36_live" || h.status === "active_r36"))
          || (!hasR37Hist && !hasR36Hist && (String(h.version || "") === "V16_r35_live" || h.status === "active_r35"))
          || (!hasR37Hist && !hasR36Hist && !hasR35Hist && (String(h.version || "") === "V15_r34_live" || h.status === "active_r34"))
          || (!hasR37Hist && !hasR36Hist && !hasR35Hist && !hasR34Hist && (String(h.version || "") === "V14_r33_live" || h.status === "active_r33"))
          || (!hasR37Hist && !hasR36Hist && !hasR35Hist && !hasR34Hist && !hasR33Hist && (String(h.version || "") === "V13_r32_live" || h.status === "active_r32"))
          || (!hasR37Hist && !hasR36Hist && !hasR35Hist && !hasR34Hist && !hasR33Hist && !hasR32Hist && (String(h.version || "") === "V12_r31_live" || h.status === "active_r31"))
          || (!hasR37Hist && !hasR36Hist && !hasR35Hist && !hasR34Hist && !hasR33Hist && !hasR32Hist && !hasR31Hist && (String(h.version || "") === "V11_r28_live" || h.status === "active_r28"))
          || (!hasR37Hist && !hasR36Hist && !hasR35Hist && !hasR34Hist && !hasR33Hist && !hasR32Hist && !hasR31Hist && !hasR28Hist && (String(h.version || "") === "V10_r26_live" || h.status === "active_r26"))
          || (!hasR37Hist && !hasR36Hist && !hasR35Hist && !hasR34Hist && !hasR33Hist && !hasR32Hist && !hasR31Hist && !hasR28Hist && !hasR26Hist && (String(h.version || "") === "V9_r22_timing" || h.status === "active_r22"))
          || (!hasR37Hist && !hasR36Hist && !hasR35Hist && !hasR34Hist && !hasR33Hist && !hasR32Hist && !hasR31Hist && !hasR28Hist && !hasR26Hist && !hasR22Hist && (String(h.version || "") === "V8_r21_unblock" || h.status === "active_r21"))
          || (!hasR37Hist && !hasR36Hist && !hasR35Hist && !hasR34Hist && !hasR33Hist && !hasR32Hist && !hasR31Hist && !hasR28Hist && !hasR26Hist && !hasR22Hist && !hasR21Hist && (String(h.version || "") === "V7_r20_cons" || h.status === "active_r20"))
          || (!hasR37Hist && !hasR36Hist && !hasR35Hist && !hasR34Hist && !hasR33Hist && !hasR32Hist && !hasR31Hist && !hasR28Hist && !hasR26Hist && !hasR22Hist && !hasR21Hist && !hasR20Hist && (String(h.version || "") === "V6_r19_cons" || h.status === "active_r19"))
          || (!hasR37Hist && !hasR36Hist && !hasR35Hist && !hasR34Hist && !hasR33Hist && !hasR32Hist && !hasR31Hist && !hasR28Hist && !hasR26Hist && !hasR22Hist && !hasR21Hist && !hasR20Hist && !hasR19Hist && String(h.version || "") === "V4_r16_cons");
        rowB.appendChild(el("span", "r16-prog-lbl", String(h.label || h.version || "") + (isLiveVer ? " · \u25cf LIVE" : "")));
        var track = el("div", "r16-prog-track");
        var fill = el("i", "r16-prog-fill" + (isLiveVer ? " active" : ""));
        fill.style.width = Math.max(10, Math.min(100, Math.round((num(h.wr) || 0) / maxWr * 100))) + "%";
        track.appendChild(fill);
        rowB.appendChild(track);
        rowB.appendChild(el("b", "r16-prog-val", fmtFixed(h.wr, 2, "%") + " · " + sgn(h.delta_wr_vs_v0, 2) + "%"));
        barsWrap.appendChild(rowB);
      });
      sec.appendChild(barsWrap);
    }

    var sideSel = "ALL";
    var sBar = el("div", "r14-filt-bar");
    var wrap = el("div", "bta-tbl-wrap r14-tbl-wrap");
    function drawR16Table() {
      wrap.textContent = "";
      var src = rows.length
        ? rows.filter(function (x) { return String(x.side || "ALL").toUpperCase() === sideSel; })
        : hist;
      var tbl = el("table", "bta-tbl r14-tbl");
      var thd = el("thead"), hr = el("tr");
      ["Stage", "Sisi", "N", "WR%", "ΔWR vs V0", "ΔWR vs V2", "Net R", "Live-Slip R", "Holdout", "WF", "MC P(>0)", "P95 DD", "Status Live"].forEach(function (h) {
        hr.appendChild(el("th", null, h));
      });
      thd.appendChild(hr); tbl.appendChild(thd);
      var tb = el("tbody");
      src.forEach(function (h) {
        var stKey = String(h.stage || h.version || "");
        var isLive = stKey === "V4_r16_cons";
        var isLiveR17 = stKey === "V5_r17_cons";
        var isLiveR19 = stKey === "V6_r19_cons";
        var isLiveR20 = stKey === "V7_r20_cons";
        var isLiveR21 = stKey === "V8_r21_unblock";
        var isLiveR22 = stKey === "V9_r22_timing";
        var isLiveR26 = stKey === "V10_r26_live";
        var isLiveR28 = stKey === "V11_r28_live";
        var isLiveR31 = stKey === "V12_r31_live";
        var isLiveR32 = stKey === "V13_r32_live";
        var isLiveR33 = stKey === "V14_r33_live";
        var isLiveR34 = stKey === "V15_r34_live";
        var isLiveR35 = stKey === "V16_r35_live";
        var isLiveR36 = stKey === "V17_r36_live";
        var isLiveR37 = stKey === "V18_r37_live";
        var isTierS = stKey === "V4_tier_s_cons";
        var isIdeal = stKey === "V4_r16_ideal";
        var isBase = stKey === "V0_raw";
        var tierSActive = !!(ba && ba.live_engine_map && ba.live_engine_map.tier_s_only);
        var hasR37Row = src.some(function (z) { return String(z.stage || z.version || "") === "V18_r37_live"; });
        var hasR36Row = src.some(function (z) { return String(z.stage || z.version || "") === "V17_r36_live"; });
        var hasR35Row = src.some(function (z) { return String(z.stage || z.version || "") === "V16_r35_live"; });
        var hasR34Row = src.some(function (z) { return String(z.stage || z.version || "") === "V15_r34_live"; });
        var hasR33Row = src.some(function (z) { return String(z.stage || z.version || "") === "V14_r33_live"; });
        var hasR32Row = src.some(function (z) { return String(z.stage || z.version || "") === "V13_r32_live"; });
        var hasR31Row = src.some(function (z) { return String(z.stage || z.version || "") === "V12_r31_live"; });
        var hasR28Row = src.some(function (z) { return String(z.stage || z.version || "") === "V11_r28_live"; });
        var hasR26Row = src.some(function (z) { return String(z.stage || z.version || "") === "V10_r26_live"; });
        var hasR22Row = src.some(function (z) { return String(z.stage || z.version || "") === "V9_r22_timing"; });
        var hasR21Row = src.some(function (z) { return String(z.stage || z.version || "") === "V8_r21_unblock"; });
        var hasR20Row = src.some(function (z) { return String(z.stage || z.version || "") === "V7_r20_cons"; });
        var hasR19Row = src.some(function (z) { return String(z.stage || z.version || "") === "V6_r19_cons"; });
        var isCurActive = isLiveR37 || (!hasR37Row && isLiveR36) || (!hasR37Row && !hasR36Row && isLiveR35) || (!hasR37Row && !hasR36Row && !hasR35Row && isLiveR34) || (!hasR37Row && !hasR36Row && !hasR35Row && !hasR34Row && isLiveR33) || (!hasR37Row && !hasR36Row && !hasR35Row && !hasR34Row && !hasR33Row && isLiveR32) || (!hasR37Row && !hasR36Row && !hasR35Row && !hasR34Row && !hasR33Row && !hasR32Row && isLiveR31) || (!hasR37Row && !hasR36Row && !hasR35Row && !hasR34Row && !hasR33Row && !hasR32Row && !hasR31Row && isLiveR28) || (!hasR37Row && !hasR36Row && !hasR35Row && !hasR34Row && !hasR33Row && !hasR32Row && !hasR31Row && !hasR28Row && isLiveR26) || (!hasR37Row && !hasR36Row && !hasR35Row && !hasR34Row && !hasR33Row && !hasR32Row && !hasR31Row && !hasR28Row && !hasR26Row && isLiveR22) || (!hasR37Row && !hasR36Row && !hasR35Row && !hasR34Row && !hasR33Row && !hasR32Row && !hasR31Row && !hasR28Row && !hasR26Row && !hasR22Row && isLiveR21) || (!hasR37Row && !hasR36Row && !hasR35Row && !hasR34Row && !hasR33Row && !hasR32Row && !hasR31Row && !hasR28Row && !hasR26Row && !hasR22Row && !hasR21Row && isLiveR20) || (!hasR37Row && !hasR36Row && !hasR35Row && !hasR34Row && !hasR33Row && !hasR32Row && !hasR31Row && !hasR28Row && !hasR26Row && !hasR22Row && !hasR21Row && !hasR20Row && isLiveR19) || (!hasR37Row && !hasR36Row && !hasR35Row && !hasR34Row && !hasR33Row && !hasR32Row && !hasR31Row && !hasR28Row && !hasR26Row && !hasR22Row && !hasR21Row && !hasR20Row && !hasR19Row && (isLive || isLiveR17));
        var tr = el("tr", (isCurActive && !tierSActive) || (isTierS && tierSActive) ? "qk-row-live" : isTierS ? "qk-row-best" : "");
        [
          String(h.label || stKey),
          String(h.side || "ALL").toUpperCase(),
          String(h.n || 0),
          fmtFixed(h.wr, 2, "%"),
          sgn(h.delta_wr_vs_v0, 2) + "%",
          sgn(h.delta_wr_vs_v2, 2) + "%",
          sgn(h.net_r, 2) + "R",
          sgn(h.live_slip_r, 2) + "R",
          sgn(h.ho_net_r, 2) + "R",
          String(h.wf_pos_folds || 0) + "/5",
          fmtFixed(h.mc_prob_pos, 1, "%"),
          fmtFixed(h.mc_p95_dd, 1, "R")
        ].forEach(function (v, ci) {
          var cls = (ci === 4 || ci === 5 || ci === 6 || ci === 7 || ci === 8) ? (String(v).indexOf("+") === 0 ? "pos" : String(v).indexOf("−") === 0 ? "neg" : "") : "";
          var td = el("td", cls, v);
          if (ci === 0 && h.desc) td.title = String(h.desc);
          tr.appendChild(td);
        });
        var tdSt = el("td");
        var bw = el("span", "qk-badges");
        if (isCurActive) {
          bw.appendChild(el("span", tierSActive ? "qk-badge-kompas" : "qk-badge-live", tierSActive ? "NONAKTIF" : "\u25cf AKTIF LIVE"));
          bw.appendChild(el("span", "qk-badge-best", "\u2605 TERBAIK"));
        } else if (isLive || isLiveR17 || isLiveR19) {
          bw.appendChild(el("span", "qk-badge-kompas", "RIWAYAT"));
        } else if (isTierS) {
          if (tierSActive) bw.appendChild(el("span", "qk-badge-live", "\u25cf AKTIF LIVE"));
          bw.appendChild(el("span", "qk-badge-best", "\u2605 WR TERTINGGI"));
        } else if (isIdeal) {
          bw.appendChild(el("span", "qk-badge-kompas", "BATAS ATAS MAKER"));
        } else if (isBase) {
          bw.appendChild(el("span", "qk-badge-off", "BASELINE"));
        } else {
          bw.appendChild(el("span", "qk-badge-kompas", "RIWAYAT"));
        }
        tdSt.appendChild(bw);
        tr.appendChild(tdSt);
        tb.appendChild(tr);
      });
      tbl.appendChild(tb); wrap.appendChild(tbl);
    }
    if (rows.length) {
      [["ALL", "Semua (ALL)"], ["LONG", "LONG"], ["SHORT", "SHORT"]].forEach(function (sp) {
        var b = el("button", "r14-filt-btn" + (sideSel === sp[0] ? " on" : ""), sp[1]);
        b.type = "button";
        b.onclick = function () {
          sideSel = sp[0];
          Array.prototype.forEach.call(sBar.children, function (c) { c.classList.toggle("on", c === b); });
          drawR16Table();
        };
        sBar.appendChild(b);
      });
      sec.appendChild(sBar);
    }
    sec.appendChild(wrap);
    drawR16Table();
    host.appendChild(sec);
  }

  function renderDailyUpgradeMemoryPanel(host, ba) {
    var dum = (ba && ba.daily_upgrade_memory) || {};
    var pL = Array.isArray(dum.promoted_long) ? dum.promoted_long : [];
    var pS = Array.isArray(dum.promoted_short) ? dum.promoted_short : [];
    var rC = Array.isArray(dum.research_candidates) ? dum.research_candidates : [];
    var av = Array.isArray(dum.avoid_list) ? dum.avoid_list : [];
    if (!pL.length && !pS.length && !rC.length && !av.length) return;

    var sec = el("section", "bta-sec r34-mem r14-audit");
    sec.id = "bta-sec-daily-mem";
    var hd = el("div", "bta-sec-h");
    hd.appendChild(el("h3", null, "Memori Komposisi Harian Agent Harness (Auto-Upgrade · " + String(dum.tanggal || "—") + ")"));
    hd.appendChild(el("span", "hint", "PROMOTED: N≥15 · ≥5h · WR≥50% · Stress>0 · -BestDay>0 · bobot antrean aktif langsung"));
    sec.appendChild(hd);

    var badges = el("div", "r14-cal-grid");
    [
      { title: "PROMOTED LONG", val: String(pL.length) + " komposisi", sub: "Aktif ke Agent Harness & bobot antrean S/R 1H" },
      { title: "PROMOTED SHORT", val: String(pS.length) + " komposisi", sub: String(dum.amd_sl_note || "AMD SHORT SL <= 3.5%") },
      { title: "Kandidat Riset Upgrade", val: String(rC.length) + " komposisi", sub: "Kanal nonaktif/kompas (bukan izin order live)" },
      { title: "Hindari / Demote", val: String(av.length) + " komposisi", sub: "Ditahan prioritas & pengingat risiko LLM" }
    ].forEach(function (card) {
      var d = el("div", "r14-cal-card");
      d.appendChild(el("div", "r14-cal-lbl", card.title));
      d.appendChild(el("div", "r14-cal-val", card.val));
      d.appendChild(el("div", "r14-cal-sub", card.sub));
      badges.appendChild(d);
    });
    sec.appendChild(badges);

    var w = el("div", "bta-tbl-wrap r14-tbl-wrap"), t = el("table", "bta-tbl r14-tbl");
    var th = el("thead"), hr = el("tr");
    ["Status", "Komposisi", "N / Hari", "WR%", "Avg R", "Net R", "Stress 0.30%", "-BestDay", "Bobot"].forEach(function (h) {
      hr.appendChild(el("th", null, h));
    });
    th.appendChild(hr); t.appendChild(th);
    var tb = el("tbody");
    var merged = [];
    pL.slice(0, 6).forEach(function (x) { merged.push(["PROMOTED L", x, "qk-row-live"]); });
    pS.slice(0, 6).forEach(function (x) { merged.push(["PROMOTED S", x, "qk-row-live"]); });
    rC.slice(0, 6).forEach(function (x) { merged.push(["RISET ONLY", x, ""]); });
    av.slice(0, 6).forEach(function (x) { merged.push([String(x.status || "DEMOTE"), x, "qk-row-off"]); });
    merged.forEach(function (item) {
      var lbl = item[0], r = item[1] || {}, tr = el("tr", item[2]);
      [
        lbl,
        String(r.key || "—"),
        String(r.n || 0) + (r.days ? (" / " + String(r.days) + "h") : ""),
        fmtFixed(r.wr, 1, "%"),
        sgn(r.avg_r, 3) + "R",
        sgn(r.net_r, 2) + "R",
        r.stress_r != null ? (sgn(r.stress_r, 2) + "R") : "—",
        r.drop_best_day_r != null ? (sgn(r.drop_best_day_r, 2) + "R") : "—",
        r.bobot ? sgn(r.bobot, 3) : "0"
      ].forEach(function (val, ci) {
        var cls = (ci >= 4 && ci <= 7) ? (String(val).indexOf("+") === 0 ? "pos" : (String(val).indexOf("-") === 0 ? "neg" : "")) : "";
        tr.appendChild(el("td", cls, val));
      });
      tb.appendChild(tr);
    });
    t.appendChild(tb); w.appendChild(t); sec.appendChild(w);
    host.appendChild(sec);
  }

  function renderR51Panel(host, ba) {
    var r51 = ba && ba.r51_study;
    if (!r51 || !r51.portfolio) return;
    var sec = el("section", "bta-sec r51-panel r14-audit");
    sec.id = "bta-sec-r51";
    var hd = el("div", "bta-sec-h");
    hd.appendChild(el("h3", null, "R51 \u00b7 Burst Sinyal Serentak Jam Krusial Tier S/Tier \u22121 (L+S), BRICK SHORT \u22655 & AMD Burst SL\u22644.6% (V27 Live)"));
    hd.appendChild(el("span", "hint", "Causal 45m Burst \u00b7 Full M11 [0.65, 1.50] + Pure OOS 14h \u00b7 0-REST \u00b7 " + String(r51.generated_at || "")));
    sec.appendChild(hd);

    var pf = r51.portfolio || {};
    var b50 = r51.boot_vs_r50 || {};
    var bf50 = r51.boot_fs_vs_r50 || {};
    var s5A = (pf.R51_S5_plus_ob_short_burst5_ch && pf.R51_S5_plus_ob_short_burst5_ch.ALL) || {};
    var d5 = b50.R51_S5_plus_ob_short_burst5_ch || {};
    var f5 = bf50.R51_S5_plus_ob_short_burst5_ch || {};
    var split = r51.m11_live_burst_split || {};
    var lCB = (split.LONG && split.LONG.crucial_burst) || {};
    var sCB = (split.SHORT && split.SHORT.crucial_burst) || {};
    var lIso = (split.LONG && split.LONG.isolated_le2) || {};
    var sIso = (split.SHORT && split.SHORT.isolated_le2) || {};
    var oosP = r51.oos_live_parity || {};
    var oosAll = r51.oos_table || {};
    var oosLiveS1 = (oosP.R51_S1_burst_boost_both && oosP.R51_S1_burst_boost_both.ALL) || {};
    var oosLiveB1 = (oosP.B1_live_r50_c1 && oosP.B1_live_r50_c1.ALL) || {};
    var oos8S1 = (oosAll.R51_S1_burst_boost_both && oosAll.R51_S1_burst_boost_both.ALL) || {};
    var oos8B1 = (oosAll.B1_r50_c1 && oosAll.B1_r50_c1.ALL) || {};

    var kpi = el("div", "r14-cal-grid");
    [
      {
        title: "V27 \u00b7 R51 Live (S5) \u25cf LIVE",
        val: sgn(s5A.net_r, 2) + "R",
        sub: "N=" + String(s5A.n || 0) + " \u00b7 WR " + fmtFixed(s5A.wr, 2, "%") + " \u00b7 \u0394 " + sgn(d5.delta_r, 2) + "R vs R50 (p=" + fmtFixed(d5.p_pos, 1, "%") + ") \u00b7 Fixed " + sgn(f5.delta_r, 2) + "R \u00b7 DD " + fmtFixed(s5A.mc_p95_dd, 2, "R") + " \u00b7 Cal " + fmtFixed(s5A.calmar, 2, "") + " \u00b7 PF " + fmtFixed(s5A.pf, 2, "")
      },
      {
        title: "Burst Kausal LONG & SHORT",
        val: "L " + fmtFixed(lCB.wr, 1, "%") + " / S " + fmtFixed(sCB.wr, 1, "%"),
        sub: "M11 crucial_burst: L " + sgn(lCB.net_r, 2) + "R (" + sgn(lCB.avg_r, 3) + "R) \u00b7 S " + sgn(sCB.net_r, 2) + "R (" + sgn(sCB.avg_r, 3) + "R) vs isolated L " + fmtFixed(lIso.wr, 0, "%") + " / S " + fmtFixed(sIso.wr, 0, "%")
      },
      {
        title: "BRICK SHORT \u22655 & AMD SL\u22644.6%",
        val: "Tier S \u00b7 Tier \u22121",
        sub: "BRICK SHORT dibuka HANYA saat \u22655 koin serentak di jam BOOST (OOS 83% WR) \u00b7 AMD SHORT burst SL \u22644.6% (OOS 81.4% WR)"
      },
      {
        title: "Pure OOS Burst Boost (14h)",
        val: sgn(oosLiveS1.delta_vs_b1, 2) + "R / " + sgn(oos8S1.delta_vs_b1, 2) + "R",
        sub: "Live parity " + sgn(oosLiveB1.net_r, 2) + "R\u2192" + sgn(oosLiveS1.net_r, 2) + "R \u00b7 All 8 eng " + sgn(oos8B1.net_r, 2) + "R\u2192" + sgn(oos8S1.net_r, 2) + "R"
      }
    ].forEach(function (card) {
      var d = el("div", "r14-cal-card");
      d.appendChild(el("div", "r14-cal-lbl", card.title));
      d.appendChild(el("div", "r14-cal-val", card.val));
      d.appendChild(el("div", "r14-cal-sub", card.sub));
      kpi.appendChild(d);
    });
    sec.appendChild(kpi);

    sec.appendChild(el("div", "r14-sub-h", "Sebelum vs Sesudah \u2014 Full M11 (Skala [0.65, 1.50], kecuali S1c [0.65, 1.65])"));
    var w0 = el("div", "bta-tbl-wrap r14-tbl-wrap"), t0 = el("table", "bta-tbl r14-tbl");
    var h0 = el("thead"), hr0 = el("tr");
    ["Varian", "N", "WR%", "Net R", "\u0394R / p vs R50", "Fixed vs R50", "Stress 0.30%", "HO 30%", "P95 DD", "Calmar", "PF"].forEach(function (h) {
      hr0.appendChild(el("th", null, h));
    });
    h0.appendChild(hr0); t0.appendChild(h0);
    var tb0 = el("tbody");
    [
      ["Ref \u00b7 R49 (B0)", "B0_v25_r49"],
      ["Sebelum \u00b7 R50 Soft (B1)", "B1_v26_r50_soft"],
      ["S1 Burst Boost L+S (0 dropped)", "R51_S1_burst_boost_both"],
      ["S5 V27 R51 Live (+BRICK S \u22655) \u25cf LIVE", "R51_S5_plus_ob_short_burst5_ch"],
      ["S1c Plateau [0.65, 1.65]", "R51_S1c_burst_boost_wide165"],
      ["S3 +BRICK S \u22653 [TOLAK]", "R51_S3_plus_ob_short_burst3_ch"],
      ["S2 Blok CAUTION Wave [TOLAK]", "R51_S2_burst_plus_blk_caution_wave"],
      ["S6 Blok CAUTION All [TOLAK]", "R51_S6_burst_plus_blk_caution_all"]
    ].forEach(function (rc) {
      var vv = pf[rc[1]];
      if (!vv) return;
      var a = vv.ALL || {};
      var b = b50[rc[1]];
      var f = bf50[rc[1]];
      var tr = el("tr", rc[1] === "R51_S5_plus_ob_short_burst5_ch" ? "qk-row-live" : "");
      [
        rc[0], String(a.n || 0), fmtFixed(a.wr, 2, "%"), sgn(a.net_r, 2) + "R",
        b ? (sgn(b.delta_r, 2) + "R / " + fmtFixed(b.p_pos, 1, "%")) : "BASE",
        f ? (sgn(f.delta_r, 2) + "R") : "0.00R",
        sgn(a.stress_r, 2) + "R", sgn(a.ho_net_r, 2) + "R",
        fmtFixed(a.mc_p95_dd, 2, "R"), fmtFixed(a.calmar, 2, ""), fmtFixed(a.pf, 2, "")
      ].forEach(function (val, ci) {
        var cls = (ci === 3 || ci === 4 || ci === 5 || ci === 6 || ci === 7) ? (String(val).indexOf("+") === 0 ? "pos" : (String(val).indexOf("-") === 0 || String(val).indexOf("\u2212") === 0 ? "neg" : "")) : "";
        tr.appendChild(el("td", cls, val));
      });
      tb0.appendChild(tr);
    });
    t0.appendChild(tb0); w0.appendChild(t0); sec.appendChild(w0);

    var ea = r51.engine_audit || {};
    if (Object.keys(ea).length) {
      sec.appendChild(el("div", "r14-sub-h", "Audit Simetris 4-Arah: AMD & BRICK (ob) \u2014 M11 / 30h / Pure OOS"));
      var w1 = el("div", "bta-tbl-wrap r14-tbl-wrap"), t1 = el("table", "bta-tbl r14-tbl");
      var h1 = el("thead"), hr1 = el("tr");
      ["Engine\u00d7Arah", "Periode", "ALL", "Isolated \u22642", "Burst \u22653+BOOST", "Burst \u22653+CAUTION", "Burst SL 3.5\u20134.6%"].forEach(function (h) {
        hr1.appendChild(el("th", null, h));
      });
      h1.appendChild(hr1); t1.appendChild(h1);
      var tb1 = el("tbody");
      function _fc51(o) {
        if (!o || !o.n) return "\u2014";
        return String(o.n) + " (" + String(o.days || 0) + "d) / " + fmtFixed(o.wr, 1, "%") + " / " + sgn(o.net_r, 2) + "R";
      }
      ["amd_long", "amd_short", "ob_long", "ob_short"].forEach(function (ek) {
        var em = ea[ek];
        if (!em) return;
        ["m11", "d30", "oos"].forEach(function (per) {
          var t = em[per];
          if (!t) return;
          var tr = el("tr", (ek === "amd_short" || ek === "amd_long") && per === "m11" ? "qk-row-live" : "");
          [ek, per, _fc51(t.all), _fc51(t.isolated_eng_le2), _fc51(t.burst_3_ch_boost), _fc51(t.burst_3_ch_caution), _fc51(t.burst_3_boost_sl_35_46)].forEach(function (val) {
            tr.appendChild(el("td", null, val));
          });
          tb1.appendChild(tr);
        });
      });
      t1.appendChild(tb1); w1.appendChild(t1); sec.appendChild(w1);
    }

    if (Object.keys(oosP).length) {
      sec.appendChild(el("div", "r14-sub-h", "Pure OOS Validation (Dec 20..Jan 2, Live Parity tanpa raw BRICK SHORT kecuali S3/S4)"));
      var w2 = el("div", "bta-tbl-wrap r14-tbl-wrap"), t2 = el("table", "bta-tbl r14-tbl");
      var h2 = el("thead"), hr2 = el("tr");
      ["Varian OOS", "N", "WR%", "L WR / S WR", "Net R", "Stress", "\u0394R vs R50"].forEach(function (h) {
        hr2.appendChild(el("th", null, h));
      });
      h2.appendChild(hr2); t2.appendChild(h2);
      var tb2 = el("tbody");
      [
        ["B0_live_no_ob_short", "B0 Live (tanpa BRICK S)"],
        ["B1_live_r50_c1", "B1 R50 C1"],
        ["R51_S1_burst_boost_both", "S1 Burst Boost L+S"],
        ["R51_S1b_burst_or_shock_both", "S1b Burst/Shock L+S"],
        ["R51_S2_blk_caution_wave", "S2 Blok CAUTION Wave"],
        ["R51_S3_plus_ob_short_burst3_ch", "S3 +BRICK S \u22653 (ref bear)"],
        ["R51_S6_blk_caution_all", "S6 Blok CAUTION All"]
      ].forEach(function (oc) {
        var vv = oosP[oc[0]];
        if (!vv || !vv.ALL) return;
        var a = vv.ALL, l_ = vv.LONG || {}, s_ = vv.SHORT || {};
        var tr = el("tr", oc[0] === "R51_S1_burst_boost_both" ? "qk-row-live" : "");
        [
          oc[1], String(a.n || 0), fmtFixed(a.wr, 2, "%"),
          fmtFixed(l_.wr, 1, "%") + " / " + fmtFixed(s_.wr, 1, "%"),
          sgn(a.net_r, 2) + "R", sgn(a.stress_r, 2) + "R", sgn(a.delta_vs_b1, 2) + "R"
        ].forEach(function (val, ci) {
          var cls = (ci === 4 || ci === 5 || ci === 6) ? (String(val).indexOf("+") === 0 ? "pos" : (String(val).indexOf("-") === 0 || String(val).indexOf("\u2212") === 0 ? "neg" : "")) : "";
          tr.appendChild(el("td", cls, val));
        });
        tb2.appendChild(tr);
      });
      t2.appendChild(tb2); w2.appendChild(t2); sec.appendChild(w2);
    }

    var note = el("div", "bta-tel-note");
    note.textContent = "V27 R51 Live (S5): burst 45m (eng_n\u22653 / dir_n\u22655) di jam BOOST naik Tier S & Tier \u22121 (L & S); BRICK (ob) SHORT hanya dibuka saat \u22655 koin serentak di jam BOOST; AMD SHORT burst SL \u22644.6% (isolated \u22643.5%).";
    sec.appendChild(note);
    host.appendChild(sec);
  }

  function renderR50Panel(host, ba) {
    var r50 = ba && ba.r50_study;
    if (!r50 || !r50.portfolio) return;
    var sec = el("section", "bta-sec r50-panel r14-audit");
    sec.id = "bta-sec-r50";
    var hd = el("div", "bta-sec-h");
    hd.appendChild(el("h3", null, "R50 \u00b7 Margin $10/$400, AMD SHORT & BRICK LONG Tier \u22121 + Crucial Hours Agent (V26 Live)"));
    hd.appendChild(el("span", "hint", "Full M11 [0.65, 1.50] + Pure OOS 14h \u00b7 0-REST \u00b7 " + String(r50.generated_at || "")));
    sec.appendChild(hd);

    var pf = r50.portfolio || {};
    var bwn = r50.boot_wn || {};
    var bfs = r50.boot_fs || {};
    var v26A = (pf.R50_V26_soft && pf.R50_V26_soft.ALL) || {};
    var b0A = (pf.B0_v25_r49 && pf.B0_v25_r49.ALL) || {};
    var d26 = bwn.R50_V26_soft || {};
    var f26 = bfs.R50_V26_soft || {};
    var ch = ba.crucial_hours_live || {};
    var oos = r50.oos_crucial_hours || {};
    var oosB = oos.B0_oos_all || {};
    var oosC1 = oos.C1_crucial_weight || {};

    var kpi = el("div", "r14-cal-grid");
    [
      {
        title: "V26 \u00b7 R50 Soft \u25cf LIVE",
        val: sgn(v26A.net_r, 2) + "R",
        sub: "N=" + String(v26A.n || 0) + " \u00b7 WR " + fmtFixed(v26A.wr, 2, "%") + " \u00b7 \u0394 " + sgn(d26.delta_r, 2) + "R (p=" + fmtFixed(d26.p_pos, 1, "%") + ") \u00b7 Fixed " + sgn(f26.delta_r, 2) + "R \u00b7 Cal " + fmtFixed(v26A.calmar, 2, "") + " \u00b7 DD " + fmtFixed(v26A.mc_p95_dd, 2, "R")
      },
      {
        title: "Crucial Hours Live (0-REST)",
        val: String(ch.zone || "\u2014") + (ch.slot_30m ? " \u00b7 " + ch.slot_30m : ""),
        sub: (ch.label ? ch.label + " \u00b7 " : "") + "L:" + String(ch.long_bias || "\u2014") + " / S:" + String(ch.short_bias || "\u2014") + (ch.next_crucial_label ? " \u00b7 Next: " + ch.next_crucial_label + " (" + String(ch.mins_to_next || 0) + "m)" : "")
      },
      {
        title: "Prioritas Tier \u22121 \u00b7 Margin $10",
        val: "AMD S + BRICK L",
        sub: "AMD SHORT SL\u22643.5% & BRICK (ob) LONG \u00b7 ob SHORT tetap blokir \u00b7 Modal $400 \u00b7 Margin $10\u2013$10"
      },
      {
        title: "Pure OOS Crucial (14h)",
        val: sgn(oosC1.delta_r, 2) + "R",
        sub: sgn(oosB.net_r, 2) + "R \u2192 " + sgn(oosC1.net_r, 2) + "R \u00b7 N=" + String(oosC1.n || r50.oos_all_n || 0) + " \u00b7 0 trade dibuang"
      }
    ].forEach(function (card) {
      var d = el("div", "r14-cal-card");
      d.appendChild(el("div", "r14-cal-lbl", card.title));
      d.appendChild(el("div", "r14-cal-val", card.val));
      d.appendChild(el("div", "r14-cal-sub", card.sub));
      kpi.appendChild(d);
    });
    sec.appendChild(kpi);

    sec.appendChild(el("div", "r14-sub-h", "Sebelum vs Sesudah \u2014 Full M11 (Skala [0.65, 1.50]; ref V25 unclipped +433.09R)"));
    var w0 = el("div", "bta-tbl-wrap r14-tbl-wrap"), t0 = el("table", "bta-tbl r14-tbl");
    var h0 = el("thead"), hr0 = el("tr");
    ["Varian", "N", "WR%", "Net R", "\u0394R vs R49", "p_pos", "Fixed \u0394R", "Stress 0.30%", "HO 30%", "P95 DD", "Calmar", "PF"].forEach(function (h) {
      hr0.appendChild(el("th", null, h));
    });
    h0.appendChild(hr0); t0.appendChild(h0);
    var tb0 = el("tbody");
    [
      ["Baseline R49 [0.65,1.50]", "B0_v25_r49"],
      ["V26 R50 Soft \u25cf LIVE", "R50_V26_soft"],
      ["C1 Crucial Weight Only", "R50_C1_crucial_weight"],
      ["V26 + Blok LONG 00h", "R50_V26_soft_c4"],
      ["A1 AMD SHORT Tier-S", "R50_A1_amd_short_tierS"],
      ["B1 BRICK LONG Tier \u22121", "R50_B1_ob_long_top"],
      ["B2 +BRICK SHORT DEKAT_RES [TOLAK]", "R50_B2_add_ob_short_dekat_res"],
      ["C3 Blok Dead 17\u201319h [TOLAK]", "R50_C3_blk_dead_17_19"]
    ].forEach(function (rc) {
      var vv = pf[rc[1]];
      if (!vv) return;
      var a = vv.ALL || {};
      var b = bwn[rc[1]];
      var f = bfs[rc[1]];
      var tr = el("tr", rc[1] === "R50_V26_soft" ? "qk-row-live" : "");
      [
        rc[0], String(a.n || 0), fmtFixed(a.wr, 2, "%"), sgn(a.net_r, 2) + "R",
        b ? (sgn(b.delta_r, 2) + "R") : "BASE",
        b ? fmtFixed(b.p_pos, 1, "%") : "\u2014",
        f ? (sgn(f.delta_r, 2) + "R") : "0.00R",
        sgn(a.stress_r, 2) + "R", sgn(a.ho_net_r, 2) + "R",
        fmtFixed(a.mc_p95_dd, 2, "R"), fmtFixed(a.calmar, 2, ""), fmtFixed(a.pf, 2, "")
      ].forEach(function (val, ci) {
        var cls = (ci === 3 || ci === 4 || ci === 6 || ci === 7 || ci === 8) ? (String(val).indexOf("+") === 0 ? "pos" : (String(val).indexOf("-") === 0 || String(val).indexOf("\u2212") === 0 ? "neg" : "")) : "";
        tr.appendChild(el("td", cls, val));
      });
      tb0.appendChild(tr);
    });
    t0.appendChild(tb0); w0.appendChild(t0); sec.appendChild(w0);

    var wins = r50.crucial_windows || [];
    if (wins.length) {
      sec.appendChild(el("div", "r14-sub-h", "Peta Jam Krusial WIB (DST-aware America/New_York)"));
      var w1 = el("div", "bta-tbl-wrap r14-tbl-wrap"), t1 = el("table", "bta-tbl r14-tbl");
      var h1 = el("thead"), hr1 = el("tr");
      ["Jam WIB", "Zona", "Sesi", "Bias LONG", "Bias SHORT", "Catatan Empiris"].forEach(function (h) {
        hr1.appendChild(el("th", null, h));
      });
      h1.appendChild(hr1); t1.appendChild(h1);
      var tb1 = el("tbody");
      wins.forEach(function (cw) {
        var tr = el("tr");
        [cw.wib, cw.zone, cw.label, cw.long_bias, cw.short_bias, cw.note].forEach(function (val, ci) {
          var s = String(val || "\u2014");
          var cls = (ci === 3 || ci === 4) ? (s === "BOOST" ? "pos" : s === "CAUTION" ? "neg" : "") : "";
          tr.appendChild(el("td", cls, s));
        });
        tb1.appendChild(tr);
      });
      t1.appendChild(tb1); w1.appendChild(t1); sec.appendChild(w1);
    }

    var ea = r50.engine_audit_30d || {};
    var eaRows = [
      ["amd_short", "AMD SHORT", "Tier \u22121 (SL\u22643.5%)"],
      ["amd_long", "AMD LONG", "Tier \u22121 (Gate F-Pro/R49)"],
      ["ob_short", "BRICK (ob) SHORT", "TETAP BLOKIR (M11 mixed -11R)"],
      ["ob_long", "BRICK (ob) LONG", "Tier \u22121 (Gate Penuh)"]
    ];
    if (Object.keys(ea).length) {
      sec.appendChild(el("div", "r14-sub-h", "Audit 30 Hari & Pure OOS: AMD vs BRICK (ob)"));
      var w2 = el("div", "bta-tbl-wrap r14-tbl-wrap"), t2 = el("table", "bta-tbl r14-tbl");
      var h2 = el("thead"), hr2 = el("tr");
      ["Engine\u00d7Arah", "30h N/WR/NetR", "OOS N/WR/NetR", "SL\u22643.5% OOS", "DEKAT_RES OOS", "Status Live"].forEach(function (h) {
        hr2.appendChild(el("th", null, h));
      });
      h2.appendChild(hr2); t2.appendChild(h2);
      var tb2 = el("tbody");
      function _fmtAuditCell(o) {
        if (!o || !o.n) return "\u2014";
        return String(o.n) + " / " + fmtFixed(o.wr, 1, "%") + " / " + sgn(o.net_r, 2) + "R";
      }
      eaRows.forEach(function (er) {
        var x = ea[er[0]];
        if (!x) return;
        var tr = el("tr", er[0] === "amd_short" || er[0] === "ob_long" ? "qk-row-live" : "");
        [
          er[1],
          _fmtAuditCell(x.d30),
          _fmtAuditCell(x.oos),
          _fmtAuditCell(x.sl_le35_oos),
          _fmtAuditCell(x.dekat_res_oos),
          er[2]
        ].forEach(function (val) {
          tr.appendChild(el("td", null, val));
        });
        tb2.appendChild(tr);
      });
      t2.appendChild(tb2); w2.appendChild(t2); sec.appendChild(w2);
    }

    var note = el("div", "bta-tel-note");
    note.textContent = "R50_V26_soft (N=" + String(v26A.n || 0) + ", WR " + fmtFixed(v26A.wr, 2, "%") + ", " + sgn(v26A.net_r, 2) + "R vs R49 ref " + sgn(b0A.net_r, 2) + "R / unclipped +433.09R). Hard-block jam C2/C3/C4/C5 dan pembukaan BRICK (ob) SHORT ditolak kausal.";
    sec.appendChild(note);
    host.appendChild(sec);
  }

  function renderR45Panel(host, ba) {
    var r45 = ba && ba.r45_study;
    if (!r45 || !r45.portfolio) return;
    var sec = el("section", "bta-sec r45-panel r14-audit");
    sec.id = "bta-sec-r45";
    var hd = el("div", "bta-sec-h");
    hd.appendChild(el("h3", null, "R45 \u00b7 WYCKOFF 4H SHORT v2 Hold 36j + VIP Prioritas Antrean Tier \u22121 (V24 Live)"));
    hd.appendChild(el("span", "hint", "Horizon Plateau 24\u201348j + Full M11 Dual-Scale \u00b7 " + String(r45.generated_at || "")));
    sec.appendChild(hd);

    var pf = r45.portfolio || {};
    var b42 = r45.boot_vs_r42 || {};
    var bf42 = r45.boot_fs_vs_r42 || {};
    var b44 = r45.boot_vs_r44 || {};
    var bf44 = r45.boot_fs_vs_r44 || {};
    var v3 = (pf.V3_A0_hold36 && pf.V3_A0_hold36.ALL) || {};
    var r44A = (pf.V1_v23_r44_live && pf.V1_v23_r44_live.ALL) || {};
    var d34 = b44.V3_A0_hold36 || {};
    var f34 = bf44.V3_A0_hold36 || {};
    var d32 = b42.V3_A0_hold36 || {};
    var f32 = bf42.V3_A0_hold36 || {};
    var a0h36 = (r45.plateau && r45.plateau.A0_core && r45.plateau.A0_core["36"]) || {};
    var m36 = (a0h36.gated && a0h36.gated.m11) || {};
    var des36 = (a0h36.gated && a0h36.gated.dec_1m) || {};

    var kpi = el("div", "r14-cal-grid");
    [
      { title: "V24 R45 vs V23 R44", val: sgn(d34.delta_r, 2) + "R", sub: "WR " + fmtFixed(r44A.wr, 2, "%") + "\u2192" + fmtFixed(v3.wr, 2, "%") + " \u00b7 DD " + fmtFixed(r44A.mc_p95_dd, 2, "R") + "\u2192" + fmtFixed(v3.mc_p95_dd, 2, "R") + " \u00b7 Fixed " + sgn(f34.delta_r, 2) + "R (p=" + fmtFixed(f34.p_pos, 1, "%") + ")" },
      { title: "V24 R45 vs V22 R42", val: sgn(d32.delta_r, 2) + "R", sub: "NetR " + sgn(v3.net_r, 2) + "R \u00b7 HO " + sgn(v3.ho_net_r, 2) + "R \u00b7 Fixed " + sgn(f32.delta_r, 2) + "R (p=" + fmtFixed(f32.p_pos, 1, "%") + ")" },
      { title: "WYCKOFF 4H SHORT (36j)", val: sgn(m36.net_r, 2) + "R", sub: "M11 N=" + String(m36.n || 0) + " (" + fmtFixed(m36.wr, 1, "%") + ", PF " + fmtFixed(m36.pf, 2, "") + ") \u00b7 Des " + sgn(des36.net_r, 2) + "R (" + fmtFixed(des36.wr, 1, "%") + ")" },
      { title: "Prioritas Antrean", val: "VIP Tier \u22121", sub: "Bobot 0.72 \u00b7 Hold 36j T5 no-BE \u00b7 LONG tetap SHADOW" }
    ].forEach(function (card) {
      var d = el("div", "r14-cal-card");
      d.appendChild(el("div", "r14-cal-lbl", card.title));
      d.appendChild(el("div", "r14-cal-val", card.val));
      d.appendChild(el("div", "r14-cal-sub", card.sub));
      kpi.appendChild(d);
    });
    sec.appendChild(kpi);

    var w0 = el("div", "bta-tbl-wrap r14-tbl-wrap"), t0 = el("table", "bta-tbl r14-tbl");
    var h0 = el("thead"), hr0 = el("tr");
    ["Sebelum vs Sesudah (Full M11, Timbangan Sama)", "N", "WR%", "Net R", "Stress", "HO 30%", "P95 DD", "Calmar", "PF", "\u0394R / p vs R44", "Fixed vs R44"].forEach(function (h) {
      hr0.appendChild(el("th", null, h));
    });
    h0.appendChild(hr0); t0.appendChild(h0);
    var tb0 = el("tbody");
    [
      ["Ref \u00b7 V22 R42 Live", "V0_v22_r42_base"],
      ["Sebelum \u00b7 V23 R44 Live (24j)", "V1_v23_r44_live"],
      ["Sesudah \u00b7 V24 R45 Live (V3 \u00b7 Hold 36j)", "V3_A0_hold36"],
      ["Ablasi \u00b7 V4 (SOS Strict + 36j)", "V4_A0_sos_hold36"],
      ["Ablasi \u00b7 V5 (No-Clip SL + 36j)", "V5_A1_noclip50_hold36"],
      ["Ablasi \u00b7 V7 (SL \u2264 4.5% + 36j)", "V7_A2_cap45_hold36"]
    ].forEach(function (rc) {
      var vv = pf[rc[1]];
      if (!vv) return;
      var a = vv.ALL || {};
      var b = b44[rc[1]];
      var bff = bf44[rc[1]];
      var tr = el("tr", rc[1] === "V3_A0_hold36" ? "qk-row-live" : "");
      [
        rc[0], String(a.n || 0), fmtFixed(a.wr, 2, "%"), sgn(a.net_r, 2) + "R",
        sgn(a.stress_r, 2) + "R", sgn(a.ho_net_r, 2) + "R", fmtFixed(a.mc_p95_dd, 2, "R"),
        fmtFixed(a.calmar, 2, ""), fmtFixed(a.pf, 2, ""),
        b ? (sgn(b.delta_r, 2) + "R / " + fmtFixed(b.p_pos, 1, "%")) : "BASE",
        bff ? (sgn(bff.delta_r, 2) + "R") : "0.00R"
      ].forEach(function (val, ci) {
        var cls = (ci === 3 || ci === 4 || ci === 9 || ci === 10) ? (String(val).indexOf("+") === 0 ? "pos" : (String(val).indexOf("-") === 0 || String(val).indexOf("\u2212") === 0 ? "neg" : "")) : "";
        tr.appendChild(el("td", cls, val));
      });
      tb0.appendChild(tr);
    });
    t0.appendChild(tb0); w0.appendChild(t0); sec.appendChild(w0);

    var a0p = r45.plateau && r45.plateau.A0_core;
    if (a0p) {
      var w1 = el("div", "bta-tbl-wrap r14-tbl-wrap"), t1 = el("table", "bta-tbl r14-tbl");
      var h1 = el("thead"), hr1 = el("tr");
      ["Plateau Horizon (A0_core SHORT)", "RAW N / R", "RAW PF", "GATED WR%", "GATED Net R", "GATED PF", "\u2212BestDay", "OOS 12h", "Des 1bln"].forEach(function (h) {
        hr1.appendChild(el("th", null, h));
      });
      h1.appendChild(hr1); t1.appendChild(h1);
      var tb1 = el("tbody");
      ["24", "30", "36", "42", "48"].forEach(function (hk) {
        var rh = a0p[hk];
        if (!rh) return;
        var rm = rh.raw_m11 || {};
        var gm = (rh.gated && rh.gated.m11) || {};
        var go = (rh.gated && rh.gated.oos) || {};
        var gd = (rh.gated && rh.gated.dec_1m) || {};
        var tr = el("tr", hk === "36" ? "qk-row-live" : "");
        [
          hk + "j" + (hk === "36" ? " (LIVE)" : ""),
          String(rm.n || 0) + " / " + sgn(rm.net_r, 1) + "R",
          fmtFixed(rm.pf, 2, ""),
          fmtFixed(gm.wr, 1, "%"),
          sgn(gm.net_r, 2) + "R",
          fmtFixed(gm.pf, 2, ""),
          sgn(gm.drop_best_day_r, 2) + "R",
          sgn(go.net_r, 2) + "R",
          sgn(gd.net_r, 2) + "R (" + fmtFixed(gd.wr, 1, "%") + ")"
        ].forEach(function (val, ci) {
          var cls = (ci === 4 || ci === 6 || ci === 7 || ci === 8) ? (String(val).indexOf("+") === 0 ? "pos" : (String(val).indexOf("-") === 0 || String(val).indexOf("\u2212") === 0 ? "neg" : "")) : "";
          tr.appendChild(el("td", cls, val));
        });
        tb1.appendChild(tr);
      });
      t1.appendChild(tb1); w1.appendChild(t1); sec.appendChild(w1);
    }
    host.appendChild(sec);
  }

  function renderR44Panel(host, ba) {
    var r44 = ba && ba.r44_study;
    if (!r44 || !r44.variants) return;
    var sec = el("section", "bta-sec r44-panel r14-audit");
    sec.id = "bta-sec-r44";
    var hd = el("div", "bta-sec-h");
    hd.appendChild(el("h3", null, "R44 \u00b7 Prioritas Spesialis LONG/SHORT + WYCKOFF 4H+Reclaim SHORT Live (V23 Live)"));
    hd.appendChild(el("span", "hint", "5-TF MTF Benchmark + Full M11 Dual-Scale \u00b7 " + String(r44.generated_at || "")));
    sec.appendChild(hd);

    var vs = r44.variants || {};
    var bt = r44.bootstrap || {};
    var bf = r44.bootstrap_fixed_scale || {};
    var r42A = (vs.v0_r42_live && vs.v0_r42_live.ALL) || {};
    var r44A = (vs.v1_r44_live_wyckoff4h_short && vs.v1_r44_live_wyckoff4h_short.ALL) || {};
    var btAll = bt.r44_vs_r42_all || {};
    var bfAll = bf.r44_vs_r42_all || {};
    var m4s = (r44.mtf_gated && r44.mtf_gated["4h"] && r44.mtf_gated["4h"].SHORT && r44.mtf_gated["4h"].SHORT.m11) || {};
    var o4s = (r44.mtf_gated && r44.mtf_gated["4h"] && r44.mtf_gated["4h"].SHORT && r44.mtf_gated["4h"].SHORT.oos) || {};

    var kpi = el("div", "r14-cal-grid");
    [
      { title: "Full M11 \u00b7 V23 R44 vs R42", val: sgn(btAll.delta_r, 2) + "R", sub: "WR " + fmtFixed(r42A.wr, 2, "%") + "\u2192" + fmtFixed(r44A.wr, 2, "%") + " \u00b7 Calm " + fmtFixed(r42A.calmar, 2, "") + "\u2192" + fmtFixed(r44A.calmar, 2, "") + " \u00b7 Fixed " + sgn(bfAll.delta_r, 2) + "R (p=" + fmtFixed(bfAll.p_pos, 1, "%") + ")" },
      { title: "WYCKOFF 4H SHORT (LIVE)", val: sgn(m4s.net_r, 2) + "R", sub: "M11 N=" + String(m4s.n || 0) + " (" + fmtFixed(m4s.wr, 1, "%") + ", PF " + fmtFixed(m4s.pf, 2, "") + ") \u00b7 OOS N=" + String(o4s.n || 0) + " " + sgn(o4s.net_r, 2) + "R" },
      { title: "Spesialis LONG Tier \u22121", val: "4 Kanal", sub: "amd \u00b7 smc7_strict \u00b7 smc4h \u00b7 oiflush (ob LONG bobot 0.64)" },
      { title: "Spesialis SHORT Tier \u22121", val: "8 Kanal", sub: "wlob \u00b7 wl2h \u00b7 ob4h \u00b7 csrs \u00b7 wyckoff_reclaim \u00b7 ob2h \u00b7 smc4h \u00b7 2h" }
    ].forEach(function (card) {
      var d = el("div", "r14-cal-card");
      d.appendChild(el("div", "r14-cal-lbl", card.title));
      d.appendChild(el("div", "r14-cal-val", card.val));
      d.appendChild(el("div", "r14-cal-sub", card.sub));
      kpi.appendChild(d);
    });
    sec.appendChild(kpi);

    var w0 = el("div", "bta-tbl-wrap r14-tbl-wrap"), t0 = el("table", "bta-tbl r14-tbl");
    var h0 = el("thead"), hr0 = el("tr");
    ["Sebelum vs Sesudah (Full M11, Timbangan Sama)", "N", "WR%", "Net R", "Stress", "HO 30%", "P95 DD", "Calmar", "PF", "\u0394R / p_pos (w_norm)", "Fixed \u0394R"].forEach(function (h) {
      hr0.appendChild(el("th", null, h));
    });
    h0.appendChild(hr0); t0.appendChild(h0);
    var tb0 = el("tbody");
    [
      ["Sebelum \u00b7 V22 R42 Live", "v0_r42_live", null],
      ["Sesudah \u00b7 V23 R44 Live (+wyckoff_reclaim 4H SHORT MID)", "v1_r44_live_wyckoff4h_short", "r44_vs_r42_all"],
      ["Ablasi \u00b7 +wyckoff_reclaim 4H BOTH (L+S)", "v2_r44_ablation_wyckoff4h_both", "r44_both_vs_r42_all"],
      ["Ablasi \u00b7 +wyckoff_reclaim 2H SHORT", "v3_r44_ablation_wyckoff2h_short", "r44_2h_vs_r42_all"]
    ].forEach(function (rc) {
      var vv = vs[rc[1]];
      if (!vv) return;
      var a = vv.ALL || {};
      var b = rc[2] ? bt[rc[2]] : null;
      var bff = rc[2] ? bf[rc[2]] : null;
      var tr = el("tr", rc[1] === "v1_r44_live_wyckoff4h_short" ? "qk-row-live" : "");
      [
        rc[0], String(a.n || 0), fmtFixed(a.wr, 2, "%"), sgn(a.net_r, 2) + "R",
        sgn(a.stress_r, 2) + "R", sgn(a.ho_net_r, 2) + "R", fmtFixed(a.mc_p95_dd, 2, "R"),
        fmtFixed(a.calmar, 2, ""), fmtFixed(a.pf, 2, ""),
        b ? (sgn(b.delta_r, 2) + "R / " + fmtFixed(b.p_pos, 1, "%")) : "BASE",
        bff ? (sgn(bff.delta_r, 2) + "R") : "0.00R"
      ].forEach(function (val, ci) {
        var cls = (ci === 3 || ci === 4 || ci === 9 || ci === 10) ? (String(val).indexOf("+") === 0 ? "pos" : (String(val).indexOf("-") === 0 || String(val).indexOf("\u2212") === 0 ? "neg" : "")) : "";
        tr.appendChild(el("td", cls, val));
      });
      tb0.appendChild(tr);
    });
    t0.appendChild(tb0); w0.appendChild(t0); sec.appendChild(w0);

    if (r44.mtf_gated) {
      var w1 = el("div", "bta-tbl-wrap r14-tbl-wrap"), t1 = el("table", "bta-tbl r14-tbl");
      var h1 = el("thead"), hr1 = el("tr");
      ["TF", "Side", "M11 N/d", "M11 WR%", "M11 Net R", "PF", "-BestD", "OOS N/d", "OOS WR%", "OOS Net R", "Des 1bln Net R"].forEach(function (h) {
        hr1.appendChild(el("th", null, h));
      });
      h1.appendChild(hr1); t1.appendChild(h1);
      var tb1 = el("tbody");
      ["15m", "1h", "2h", "4h", "1d"].forEach(function (tf) {
        ["LONG", "SHORT"].forEach(function (sd) {
          var d = r44.mtf_gated[tf] && r44.mtf_gated[tf][sd];
          if (!d) return;
          var m = d.m11 || {}, o = d.oos || {}, dm = d.dec_1m || {};
          var tr = el("tr", (tf === "4h" && sd === "SHORT") ? "qk-row-live" : "");
          [
            tf, sd, String(m.n || 0) + "/" + String(m.days || 0), fmtFixed(m.wr, 1, "%"),
            sgn(m.net_r, 2) + "R", fmtFixed(m.pf, 2, ""), sgn(m.drop_best_day_r, 2) + "R",
            String(o.n || 0) + "/" + String(o.days || 0), fmtFixed(o.wr, 1, "%"),
            sgn(o.net_r, 2) + "R", sgn(dm.net_r, 2) + "R"
          ].forEach(function (val, ci) {
            var cls = (ci === 4 || ci === 6 || ci === 9 || ci === 10) ? (String(val).indexOf("+") === 0 ? "pos" : (String(val).indexOf("-") === 0 || String(val).indexOf("\u2212") === 0 ? "neg" : "")) : "";
            tr.appendChild(el("td", cls, val));
          });
          tb1.appendChild(tr);
        });
      });
      t1.appendChild(tb1); w1.appendChild(t1); sec.appendChild(w1);
    }
    host.appendChild(sec);
  }

  function renderR42Panel(host, ba) {
    var r42 = ba && ba.r42_study;
    if (!r42 || !r42.variants) return;
    var sec = el("section", "bta-sec r42-panel r14-audit");
    sec.id = "bta-sec-r42";
    var hd = el("div", "bta-sec-h");
    hd.appendChild(el("h3", null, "R42 \u00b7 Buka smc4h SHORT TIER S (SHORT_KANAL_TOLAK=rcl4h,ob) \u2014 V22 Live"));
    hd.appendChild(el("span", "hint", "Full M11 Dual-Scale + Des 4w R13 \u00b7 " + String(r42.generated_at || "")));
    sec.appendChild(hd);

    var vs = r42.variants || {};
    var vfs = r42.variants_fixed_scale || {};
    var bt = r42.bootstrap || {};
    var btFs = r42.bootstrap_fixed_scale || {};
    var addM = r42.added_short_m11 || {};
    var dec = r42.dec_oos || {};
    var d4 = (dec.dec_4w_r13_filtered && dec.dec_4w_r13_filtered.smc4h) || {};
    var oos = (dec.oos_dec20_31_r13_filtered && dec.oos_dec20_31_r13_filtered.smc4h) || {};
    var r41A = (vs.v0_r41_live && vs.v0_r41_live.ALL) || {};
    var r42A = (vs.v2_r42_live_smc4h_short_mid && vs.v2_r42_live_smc4h_short_mid.ALL) || {};
    var btMid = bt.r42_mid_vs_r41_all || {};
    var btMidFs = btFs.r42_mid_vs_r41_all || {};
    var lBase = (vfs.v0_r41_live && vfs.v0_r41_live.LONG) || {};
    var obFs = btFs.ob_vs_r41_all || {};
    var rcFs = btFs.rcl4h_vs_r41_all || {};
    var sM = addM.smc4h || {};

    var kpi = el("div", "r14-cal-grid");
    [
      { title: "Full M11 \u00b7 V22 R42 vs R41", val: sgn(btMid.delta_r, 2) + "R", sub: "WR " + fmtFixed(r41A.wr, 2, "%") + "\u2192" + fmtFixed(r42A.wr, 2, "%") + " \u00b7 Calm " + fmtFixed(r41A.calmar, 2, "") + "\u2192" + fmtFixed(r42A.calmar, 2, "") + " \u00b7 p=" + fmtFixed(btMid.p_pos, 1, "%") + " (Fixed " + sgn(btMidFs.delta_r, 2) + "R)" },
      { title: "smc4h SHORT Tambahan", val: sgn(sM.net_r, 2) + "R", sub: "M11 N=" + String(sM.n || 0) + " (" + fmtFixed(sM.wr, 1, "%") + ") \u00b7 Des 4w N=" + String(d4.n || 0) + " " + sgn(d4.net_r, 2) + "R \u00b7 OOS " + sgn(oos.net_r, 2) + "R" },
      { title: "Sisi LONG (Tidak Diubah)", val: "0 Perubahan", sub: "N=" + String(lBase.n || 0) + " \u00b7 WR " + fmtFixed(lBase.wr, 2, "%") + " \u00b7 " + sgn(lBase.net_r, 2) + "R (Fixed \u0394R +0.00R)" },
      { title: "ob & rcl4h Tetap Diblokir", val: "Aman", sub: "ob Fixed " + sgn(obFs.delta_r, 2) + "R \u00b7 rcl4h Fixed " + sgn(rcFs.delta_r, 2) + "R \u00b7 raw tile kompas" }
    ].forEach(function (card) {
      var d = el("div", "r14-cal-card");
      d.appendChild(el("div", "r14-cal-lbl", card.title));
      d.appendChild(el("div", "r14-cal-val", card.val));
      d.appendChild(el("div", "r14-cal-sub", card.sub));
      kpi.appendChild(d);
    });
    sec.appendChild(kpi);

    var w0 = el("div", "bta-tbl-wrap r14-tbl-wrap"), t0 = el("table", "bta-tbl r14-tbl");
    var h0 = el("thead"), hr0 = el("tr");
    ["Sebelum vs Sesudah (Full M11, Timbangan Sama)", "N", "WR%", "Net R", "Stress", "HO 30%", "P95 DD", "Calmar", "PF", "\u0394R / p_pos (w_norm)", "Fixed \u0394R", "LONG Fixed \u0394R"].forEach(function (h) {
      hr0.appendChild(el("th", null, h));
    });
    h0.appendChild(hr0); t0.appendChild(h0);
    var tb0 = el("tbody");
    [
      ["Sebelum \u00b7 V21 R41 Live", "v0_r41_live", null],
      ["Sesudah \u00b7 V22 R42 Live (+smc4h SHORT MID 1.00\u00d7)", "v2_r42_live_smc4h_short_mid", "r42_mid_vs_r41_all"],
      ["Ablasi \u00b7 +smc4h SHORT LOW 0.75\u00d7", "v1_r42_smc4h_short_low", "r42_low_vs_r41_all"],
      ["Ablasi \u00b7 +smc4h SHORT TOP 1.25\u00d7", "v3_r42_smc4h_short_top", "r42_top_vs_r41_all"],
      ["Ditolak \u00b7 +ob SHORT 0.75\u00d7", "v4_ablation_ob_short", "ob_vs_r41_all"],
      ["Ditolak \u00b7 +rcl4h SHORT 0.75\u00d7", "v5_ablation_rcl4h_short", "rcl4h_vs_r41_all"]
    ].forEach(function (rc) {
      var vv = vs[rc[1]];
      if (!vv) return;
      var a = vv.ALL || {};
      var lFs = (vfs[rc[1]] && vfs[rc[1]].LONG) || {};
      var b = rc[2] ? bt[rc[2]] : null;
      var bf = rc[2] ? btFs[rc[2]] : null;
      var lDelta = (num(lFs.net_r) != null && num(lBase.net_r) != null) ? (lFs.net_r - lBase.net_r) : 0;
      var tr = el("tr", rc[1] === "v2_r42_live_smc4h_short_mid" ? "qk-row-live" : "");
      [
        rc[0], String(a.n || 0), fmtFixed(a.wr, 2, "%"), sgn(a.net_r, 2) + "R",
        sgn(a.stress_r, 2) + "R", sgn(a.ho_net_r, 2) + "R", fmtFixed(a.mc_p95_dd, 2, "R"),
        fmtFixed(a.calmar, 2, ""), fmtFixed(a.pf, 2, ""),
        b ? (sgn(b.delta_r, 2) + "R / " + fmtFixed(b.p_pos, 1, "%")) : "BASE",
        bf ? (sgn(bf.delta_r, 2) + "R") : "0.00R",
        sgn(lDelta, 2) + "R"
      ].forEach(function (val, ci) {
        var cls = (ci === 3 || ci === 4 || ci === 9 || ci === 10) ? (String(val).indexOf("+") === 0 ? "pos" : (String(val).indexOf("-") === 0 || String(val).indexOf("\u2212") === 0 ? "neg" : "")) : "";
        tr.appendChild(el("td", cls, val));
      });
      tb0.appendChild(tr);
    });
    t0.appendChild(tb0); w0.appendChild(t0); sec.appendChild(w0);
    host.appendChild(sec);
  }

  function renderR41Panel(host, ba) {
    var r41 = ba && ba.r41_study;
    if (!r41 || !r41.variants) return;
    var sec = el("section", "bta-sec r41-panel r14-audit");
    sec.id = "bta-sec-r41";
    var hd = el("div", "bta-sec-h");
    hd.appendChild(el("h3", null, "R41 \u00b7 Auto Runner Mode 72j (AMD LONG + Konfluensi HTF 48j: OB1D/OB4H/SMC4H) \u2014 V21 Live"));
    hd.appendChild(el("span", "hint", "Full M11 Apple-to-Apple + OOS Des 20\u201331 \u00b7 " + String(r41.generated_at || "")));
    sec.appendChild(hd);

    var vs = r41.variants || {};
    var bt = r41.bootstrap || {};
    var hc = r41.hit_counts || {};
    var dec = r41.dec_oos || {};
    var r40A = (vs.v0_r40_live && vs.v0_r40_live.ALL) || {};
    var r41A = (vs.v1_r41_live_amd_htf48 && vs.v1_r41_live_amd_htf48.ALL) || {};
    var btAll = bt.r41_vs_r40_all || {};
    var d4 = dec.dec_4w_all_amd_htf48 || {};
    var oos = dec.oos_dec20_31_amd_htf48 || {};
    var lvH = dec.live_bot_amd_htf || {};

    var kpi = el("div", "r14-cal-grid");
    [
      { title: "Full M11 \u00b7 V21 R41 vs R40", val: sgn(btAll.delta_r, 2) + "R", sub: "WR " + fmtFixed(r40A.wr, 2, "%") + "\u2192" + fmtFixed(r41A.wr, 2, "%") + " \u00b7 DD " + fmtFixed(r40A.mc_p95_dd, 2, "R") + "\u2192" + fmtFixed(r41A.mc_p95_dd, 2, "R") + " \u00b7 p=" + fmtFixed(btAll.p_pos, 1, "%") },
      { title: "4 Minggu Des (AMD+HTF48)", val: sgn(d4.delta_r, 2) + "R", sub: "N=" + String(d4.n || 0) + " \u00b7 -Best1 " + sgn(d4.drop_best1_delta_r, 2) + "R \u00b7 -Best2 " + sgn(d4.drop_best2_delta_r, 2) + "R" },
      { title: "OOS Murni Des 20\u201331", val: sgn(oos.delta_r, 2) + "R", sub: "N=" + String(oos.n || 0) + " \u00b7 V0 " + sgn(oos.v0_net_r, 2) + "R \u2192 R41 " + sgn(oos.run_net_r, 2) + "R (-Best1 " + sgn(oos.drop_best1_delta_r, 2) + "R)" },
      { title: "Mekanik Live R41", val: "72j \u00b7 No Cap", sub: "Stage -0.5R@1R \u2192 BE +0.15R@2R \u00b7 exit 1H<EMA50 \u00b7 Live HTF +" + sgn(lvH.delta_r, 2) + "R" }
    ].forEach(function (card) {
      var d = el("div", "r14-cal-card");
      d.appendChild(el("div", "r14-cal-lbl", card.title));
      d.appendChild(el("div", "r14-cal-val", card.val));
      d.appendChild(el("div", "r14-cal-sub", card.sub));
      kpi.appendChild(d);
    });
    sec.appendChild(kpi);

    var w0 = el("div", "bta-tbl-wrap r14-tbl-wrap"), t0 = el("table", "bta-tbl r14-tbl");
    var h0 = el("thead"), hr0 = el("tr");
    ["Sebelum vs Sesudah (Full M11, Timbangan Sama)", "Kena", "N", "WR%", "Net R", "Stress", "HO 30%", "P95 DD", "Calmar", "PF", "LONG WR / R", "\u0394R / p_pos"].forEach(function (h) {
      hr0.appendChild(el("th", null, h));
    });
    h0.appendChild(hr0); t0.appendChild(h0);
    var tb0 = el("tbody");
    [
      ["Sebelum \u00b7 V20 R40 Live", "v0_r40_live", null],
      ["Sesudah \u00b7 V21 R41 Live (AMD + HTF 48j)", "v1_r41_live_amd_htf48", "r41_vs_r40_all"],
      ["Ablasi \u00b7 Exact 5-syarat (+DISC+SUP/RL+v\u22655\u00d7)", "v2_r41_ablation_exact5", null],
      ["Ablasi \u00b7 AMD + vol \u2265 5\u00d7 (tanpa HTF)", "v3_r41_ablation_vol5_no_htf", "vol5_vs_r40_all"],
      ["Ablasi \u00b7 Semua AMD LONG (100%)", "v4_r41_ablation_all_amd", "all_amd_vs_r40_all"]
    ].forEach(function (rc) {
      var vv = vs[rc[1]];
      if (!vv) return;
      var a = vv.ALL || {}, l = vv.LONG || {};
      var b = rc[2] ? bt[rc[2]] : null;
      var tr = el("tr", rc[1] === "v1_r41_live_amd_htf48" ? "qk-row-live" : "");
      [
        rc[0], String(hc[rc[1]] || 0), String(a.n || 0), fmtFixed(a.wr, 2, "%"), sgn(a.net_r, 2) + "R",
        sgn(a.stress_r, 1) + "R", sgn(a.ho_net_r, 1) + "R", fmtFixed(a.mc_p95_dd, 2, "R"),
        fmtFixed(a.calmar, 2, ""), fmtFixed(a.pf, 2, ""),
        fmtFixed(l.wr, 2, "%") + " / " + sgn(l.net_r, 2) + "R",
        b ? (sgn(b.delta_r, 2) + "R / " + fmtFixed(b.p_pos, 1, "%")) : (rc[1] === "v2_r41_ablation_exact5" ? "0.00R (0 trigger)" : "BASE")
      ].forEach(function (val, ci) {
        var cls = (ci === 4 || ci === 5 || (ci === 11 && val !== "BASE" && String(val).indexOf("0 trigger") < 0)) ? (String(val).indexOf("+") === 0 ? "pos" : (String(val).indexOf("-") === 0 ? "neg" : "")) : "";
        tr.appendChild(el("td", cls, val));
      });
      tb0.appendChild(tr);
    });
    t0.appendChild(tb0); w0.appendChild(t0); sec.appendChild(w0);
    host.appendChild(sec);
  }

  function renderR38Panel(host, ba) {
    var r38 = ba && ba.r38_study;
    if (!r38 || !r38.variants) return;
    var sec = el("section", "bta-sec r38-panel r14-audit");
    sec.id = "bta-sec-r38";
    var hd = el("div", "bta-sec-h");
    hd.appendChild(el("h3", null, "R38/R40 \u00b7 Ban Permanen CRVUSDT + Margin $7 Fix + Blokir Khusus Hari FOMC / The Fed (V20 Live)"));
    hd.appendChild(el("span", "hint", "Full M11 Apple-to-Apple (Sebelum vs Sesudah) \u00b7 " + String(r38.generated_at || "")));
    sec.appendChild(hd);

    var vs = r38.variants || {};
    var bt = r38.bootstrap || {};
    var cd = r38.cohorts || {};
    var crv = (r38.crv_diagnostic && r38.crv_diagnostic.m11_cohort) || {};
    var r37A = (vs.v0_r37_live && vs.v0_r37_live.ALL) || {};
    var r40A = (vs.v2_r38_fomc_fed_only && vs.v2_r38_fomc_fed_only.ALL) || {};
    var btFomc = bt.fomc_only_vs_r37_all || {};
    var mkBlk = cd.all_us_macro_blocked || {};
    var fmBlk = cd.fomc_fed_blocked || {};

    var kpi = el("div", "r14-cal-grid");
    [
      { title: "Full M11 \u00b7 V20 R40 vs R37", val: sgn(btFomc.delta_r, 2) + "R", sub: "WR " + fmtFixed(r37A.wr, 2, "%") + "\u2192" + fmtFixed(r40A.wr, 2, "%") + " \u00b7 DD " + fmtFixed(r37A.mc_p95_dd, 2, "R") + "\u2192" + fmtFixed(r40A.mc_p95_dd, 2, "R") + " \u00b7 p=" + fmtFixed(btFomc.p_pos, 1, "%") },
      { title: "Ban Permanen CRVUSDT", val: sgn(crv.net_r, 2) + "R", sub: "N=" + String(crv.n || 0) + " \u00b7 WR " + fmtFixed(crv.wr, 2, "%") + " \u00b7 4 jalur (PY/YAML/UI/Rust)" },
      { title: "Blokir Khusus FOMC / The Fed (3 tgl)", val: "N=" + String(fmBlk.n || 0), sub: sgn(fmBlk.net_r, 2) + "R dihindari \u00b7 CPI/NFP tetap jalan (-30/+15m) \u00b7 All makro " + sgn(mkBlk.net_r, 2) + "R" },
      { title: "Margin Harness Live", val: "$7.00 Fix", sub: "Min $7 / Max $7 \u00b7 Kelola exit tetap jalan saat blokir FOMC" }
    ].forEach(function (card) {
      var d = el("div", "r14-cal-card");
      d.appendChild(el("div", "r14-cal-lbl", card.title));
      d.appendChild(el("div", "r14-cal-val", card.val));
      d.appendChild(el("div", "r14-cal-sub", card.sub));
      kpi.appendChild(d);
    });
    sec.appendChild(kpi);

    var w0 = el("div", "bta-tbl-wrap r14-tbl-wrap"), t0 = el("table", "bta-tbl r14-tbl");
    var h0 = el("thead"), hr0 = el("tr");
    ["Sebelum vs Sesudah (Full M11, Timbangan Sama)", "N", "WR%", "Net R", "Stress", "HO 30%", "P95 DD", "Calmar", "PF", "LONG WR / R", "SHORT WR / R", "\u0394R / p_pos"].forEach(function (h) {
      hr0.appendChild(el("th", null, h));
    });
    h0.appendChild(hr0); t0.appendChild(h0);
    var tb0 = el("tbody");
    [
      ["Sebelum \u00b7 V18 R37 Live", "v0_r37_live", null],
      ["Ablasi \u00b7 + Ban CRVUSDT", "v1_r38_ban_crv", "ban_crv_vs_r37_all"],
      ["Sebelumnya \u00b7 V19 R38 (Ban CRV + Semua Makro AS)", "v3_r38_live_all_us_macro", "r38_vs_r37_all"],
      ["Sesudah \u00b7 V20 R40 Live (Ban CRV + Khusus FOMC/Notulen Fed)", "v2_r38_fomc_fed_only", "fomc_only_vs_r37_all"]
    ].forEach(function (rc) {
      var vv = vs[rc[1]];
      if (!vv) return;
      var a = vv.ALL || {}, l = vv.LONG || {}, s = vv.SHORT || {};
      var b = rc[2] ? bt[rc[2]] : null;
      var tr = el("tr", rc[1] === "v2_r38_fomc_fed_only" ? "qk-row-live" : "");
      [
        rc[0], String(a.n || 0), fmtFixed(a.wr, 2, "%"), sgn(a.net_r, 2) + "R",
        sgn(a.stress_r, 1) + "R", sgn(a.ho_net_r, 1) + "R", fmtFixed(a.mc_p95_dd, 2, "R"),
        fmtFixed(a.calmar, 2, ""), fmtFixed(a.pf, 2, ""),
        fmtFixed(l.wr, 2, "%") + " / " + sgn(l.net_r, 2) + "R",
        fmtFixed(s.wr, 2, "%") + " / " + sgn(s.net_r, 2) + "R",
        b ? (sgn(b.delta_r, 2) + "R / " + fmtFixed(b.p_pos, 1, "%")) : "BASE"
      ].forEach(function (val, ci) {
        var cls = (ci === 3 || ci === 4 || (ci === 11 && val !== "BASE")) ? (String(val).indexOf("+") === 0 ? "pos" : (String(val).indexOf("-") === 0 ? "neg" : "")) : "";
        tr.appendChild(el("td", cls, val));
      });
      tb0.appendChild(tr);
    });
    t0.appendChild(tb0); w0.appendChild(t0); sec.appendChild(w0);

    var w1 = el("div", "bta-tbl-wrap r14-tbl-wrap"), t1 = el("table", "bta-tbl r14-tbl");
    var h1 = el("thead"), hr1 = el("tr");
    ["Cohort Hari Makro AS vs Non-Makro (Pasca Ban CRV)", "N", "WR%", "Net R", "Avg R", "Stress", "P95 DD", "PF"].forEach(function (h) {
      hr1.appendChild(el("th", null, h));
    });
    h1.appendChild(hr1); t1.appendChild(h1);
    var tb1 = el("tbody");
    [
      ["Semua Hari Makro AS / Fed (mode=all)", "all_us_macro_blocked"],
      ["Khusus FOMC / Notulen Fed (diblokir penuh V20 R40)", "fomc_fed_blocked"],
      ["Non-FOMC (CPI/NFP/PCE/GDP \u2014 diizinkan, jendela \u221230/+15m)", "non_fomc_macro_blocked"],
      ["Hari Non-Makro (diizinkan penuh)", "non_macro_allowed"]
    ].forEach(function (rc) {
      var v = cd[rc[1]];
      if (!v) return;
      var tr = el("tr", rc[1] === "non_macro_allowed" ? "qk-row-live" : "");
      [
        rc[0], String(v.n || 0), fmtFixed(v.wr, 2, "%"), sgn(v.net_r, 2) + "R",
        sgn(v.avg_r, 3) + "R", sgn(v.stress_r, 1) + "R", fmtFixed(v.mc_p95_dd, 2, "R"), fmtFixed(v.pf, 2, "")
      ].forEach(function (val, ci) {
        var cls = (ci === 3 || ci === 4 || ci === 5) ? (String(val).indexOf("+") === 0 ? "pos" : (String(val).indexOf("-") === 0 ? "neg" : "")) : "";
        tr.appendChild(el("td", cls, val));
      });
      tb1.appendChild(tr);
    });
    t1.appendChild(tb1); w1.appendChild(t1); sec.appendChild(w1);

    host.appendChild(sec);
  }

  function renderR37Panel(host, ba) {
    var r37 = ba && ba.r37_study;
    if (!r37 || !r37.smc7_61d_causal) return;
    var sec = el("section", "bta-sec r37-panel r14-audit");
    sec.id = "bta-sec-r37";
    var hd = el("div", "bta-sec-h");
    hd.appendChild(el("h3", null, "R37 · Prioritas smc_sweep (smc7_strict LONG) Setara AMD + Bypass MCAP Vol≥$50jt (LONG)"));
    hd.appendChild(el("span", "hint", "Full M11 Apple-to-Apple (Sebelum vs Sesudah) · " + String(r37.generated_at || "")));
    sec.appendChild(hd);

    var fm = r37.full_m11_61d || {};
    var fmv = fm.variants || {};
    var fmb = fm.bootstrap || {};
    var r36A = (fmv.v0_m11_r36_t15 && fmv.v0_m11_r36_t15.ALL) || {};
    var r36T0A = (fmv.v0_m11_r36_t0 && fmv.v0_m11_r36_t0.ALL) || {};
    var r37A = (fmv.v1_m11_r37_live && fmv.v1_m11_r37_live.ALL) || {};
    var btM = fmb.r37_vs_r36_t15_all || {};

    var fb = r37.forensic_bank || {};
    var a2 = (r37.audit_2d_long && r37.audit_2d_long.by_engine) || [];
    var s4 = r37.smc7_61d_causal || {};
    var s5 = (r37.slot_priority_61d && r37.slot_priority_61d.slots) || {};
    var btL = s4.long_t0_vs_t15_boot || {};
    var smc2 = a2.filter(function (x) { return x.kanal === "smc_sweep" && x.tipe === "SINYAL"; })[0] || {};
    var chHi = s4.long_t0_chop_ge58 || {};
    var chLo = s4.long_t0_chop_lt58 || {};

    var kpi = el("div", "r14-cal-grid");
    [
      { title: "Full M11 · R37 vs R36 (t15)", val: r37A.n ? (sgn(btM.delta_r, 2) + "R") : (sgn(btL.delta_r, 2) + "R"), sub: r37A.n ? ("WR " + fmtFixed(r36A.wr, 2, "%") + "→" + fmtFixed(r37A.wr, 2, "%") + " · Net " + sgn(r36A.net_r, 2) + "→" + sgn(r37A.net_r, 2) + "R · p=" + fmtFixed(btM.p_pos, 1, "%")) : ("t0 vs t15 p=" + fmtFixed(btL.p_pos, 1, "%")) },
      { title: "2 Hari · smc_sweep SINYAL (#1)", val: sgn(smc2.net_r, 2) + "R", sub: "N=" + String(smc2.n || 0) + " · WR " + fmtFixed(smc2.wr, 1, "%") + " · Max +" + fmtFixed(smc2.max_mfe24_pct, 2, "%") + " (" + String(smc2.top_sym || "-") + ")" },
      { title: "61h · Bypass R22 (CHOP≥58)", val: sgn(chHi.net_r, 2) + "R", sub: "N=" + String(chHi.n || 0) + " · PF " + fmtFixed(chHi.pf, 2, "") + " vs CHOP<58 " + sgn(chLo.net_r, 2) + "R" },
      { title: "MCAP Bypass · LONG-only", val: "Vol24 ≥ $50jt", sub: "BANKUSDT $" + fmtFixed(fb.pre24h_vol_usd_m, 1, "jt") + " (+43.8% peak) · SHORT tetap ≥ $15jt" }
    ].forEach(function (card) {
      var d = el("div", "r14-cal-card");
      d.appendChild(el("div", "r14-cal-lbl", card.title));
      d.appendChild(el("div", "r14-cal-val", card.val));
      d.appendChild(el("div", "r14-cal-sub", card.sub));
      kpi.appendChild(d);
    });
    sec.appendChild(kpi);

    if (r37A.n) {
      var w0 = el("div", "bta-tbl-wrap r14-tbl-wrap"), t0 = el("table", "bta-tbl r14-tbl");
      var h0 = el("thead"), hr0 = el("tr");
      ["Sebelum vs Sesudah (Full M11, Timbangan Sama)", "N", "WR%", "Net R", "Stress", "HO 30%", "P95 DD", "Calmar", "PF", "LONG WR / R", "SHORT WR / R", "ΔR / p_pos"].forEach(function (h) {
        hr0.appendChild(el("th", null, h));
      });
      h0.appendChild(hr0); t0.appendChild(h0);
      var tb0 = el("tbody");
      [
        ["Sebelum · V17 R36 (smc7 telat 15m)", "v0_m11_r36_t15", null],
        ["Sebelum · V17 R36 (smc7 t0, R22 hold)", "v0_m11_r36_t0", null],
        ["Sesudah · V18 R37 Live (t0 + R22 bypass + 1.25×)", "v1_m11_r37_live", "r37_vs_r36_t15_all"]
      ].forEach(function (rc) {
        var vv = fmv[rc[1]];
        if (!vv) return;
        var a = vv.ALL || {}, l = vv.LONG || {}, s = vv.SHORT || {};
        var b = rc[2] ? fmb[rc[2]] : null;
        var tr = el("tr", rc[1] === "v1_m11_r37_live" ? "qk-row-live" : "");
        [
          rc[0], String(a.n || 0), fmtFixed(a.wr, 2, "%"), sgn(a.net_r, 2) + "R",
          sgn(a.stress_r, 1) + "R", sgn(a.ho_net_r, 1) + "R", fmtFixed(a.mc_p95_dd, 2, "R"),
          fmtFixed(a.calmar, 2, ""), fmtFixed(a.pf, 2, ""),
          fmtFixed(l.wr, 2, "%") + " / " + sgn(l.net_r, 2) + "R",
          fmtFixed(s.wr, 2, "%") + " / " + sgn(s.net_r, 2) + "R",
          b ? (sgn(b.delta_r, 2) + "R / " + fmtFixed(b.p_pos, 1, "%")) : "BASE"
        ].forEach(function (val, ci) {
          var cls = (ci === 3 || ci === 4 || (ci === 11 && val !== "BASE")) ? (String(val).indexOf("+") === 0 ? "pos" : (String(val).indexOf("-") === 0 ? "neg" : "")) : "";
          tr.appendChild(el("td", cls, val));
        });
        tb0.appendChild(tr);
      });
      t0.appendChild(tb0); w0.appendChild(t0); sec.appendChild(w0);
    }

    if (a2.length) {
      var w2 = el("div", "bta-tbl-wrap r14-tbl-wrap"), t2 = el("table", "bta-tbl r14-tbl");
      var h2 = el("thead"), hr2 = el("tr");
      ["Audit LONG 2 Hari (Engine)", "Tipe", "N", "WR%", "Net R", "Avg R", "Med MFE24", "Max MFE24", "Top Winner"].forEach(function (h) {
        hr2.appendChild(el("th", null, h));
      });
      h2.appendChild(hr2); t2.appendChild(h2);
      var tb2 = el("tbody");
      a2.slice(0, 12).forEach(function (r) {
        var tr = el("tr", (r.kanal === "smc_sweep" && r.tipe === "SINYAL") ? "qk-row-live" : "");
        [
          String(r.kanal || ""), String(r.tipe || ""), String(r.n || 0),
          fmtFixed(r.wr, 1, "%"), sgn(r.net_r, 2) + "R", sgn(r.avg_r, 3) + "R",
          sgn(r.med_mfe24_pct, 2) + "%", sgn(r.max_mfe24_pct, 2) + "%",
          String(r.top_sym || "") + " (" + String(r.top_ts || "") + " " + sgn(r.top_r, 2) + "R)"
        ].forEach(function (val, ci) {
          var cls = (ci === 4 || ci === 5) ? (String(val).indexOf("+") === 0 ? "pos" : (String(val).indexOf("-") === 0 ? "neg" : "")) : "";
          tr.appendChild(el("td", cls, val));
        });
        tb2.appendChild(tr);
      });
      t2.appendChild(tb2); w2.appendChild(t2); sec.appendChild(w2);
    }

    var lblSlot = el("div", "r14-note");
    lblSlot.textContent = "Uji Sekunder (Laboratorium Rebutan Slot — pool mentah tanpa filter S/R/Anomaly/R22 SHORT/R32 untuk menguji urutan antrean saja, bukan WR live Full M11):";
    sec.appendChild(lblSlot);

    var w3 = el("div", "bta-tbl-wrap r14-tbl-wrap"), t3 = el("table", "bta-tbl r14-tbl");
    var h3 = el("thead"), hr3 = el("tr");
    ["Uji Rebutan Slot (61h)", "Varian", "N", "WR%", "Net R", "Stress", "HO 30%", "P95 DD", "PF", "ΔR vs v0_t15"].forEach(function (h) {
      hr3.appendChild(el("th", null, h));
    });
    h3.appendChild(hr3); t3.appendChild(h3);
    var tb3 = el("tbody");
    ["slot_6", "slot_10", "slot_20"].forEach(function (sk) {
      var sl = s5[sk];
      if (!sl) return;
      var cap = sk.replace("slot_", "SLOT ");
      var bt1 = sl.v1_vs_v0_t15_boot || {};
      [
        ["v0 · R36 Baseline (t15)", "v0_r36_baseline_t15", "—"],
        ["v2 · Tier-1 tanpa R22 Bypass", "v2_r37_smc7_top_nobypass", "—"],
        ["v1 · Tier-1 + R22 Bypass (LIVE)", "v1_r37_smc7_top_bypass", sgn(bt1.delta_r, 2) + "R (" + fmtFixed(bt1.p_pos, 1, "%") + ")"]
      ].forEach(function (rc) {
        var v = sl[rc[1]];
        if (!v) return;
        var tr = el("tr", rc[1] === "v1_r37_smc7_top_bypass" ? "qk-row-live" : "");
        [
          cap, rc[0], String(v.n || 0), fmtFixed(v.wr, 1, "%"), sgn(v.net_r, 2) + "R",
          sgn(v.stress_r, 1) + "R", sgn(v.ho_net_r, 1) + "R", fmtFixed(v.mc_p95_dd, 1, "R"),
          fmtFixed(v.pf, 2, ""), rc[2]
        ].forEach(function (val, ci) {
          var cls = (ci === 4 || ci === 5 || (ci === 9 && val !== "—")) ? (String(val).indexOf("+") === 0 ? "pos" : (String(val).indexOf("-") === 0 ? "neg" : "")) : "";
          tr.appendChild(el("td", cls, val));
        });
        tb3.appendChild(tr);
      });
    });
    t3.appendChild(tb3); w3.appendChild(t3); sec.appendChild(w3);
    host.appendChild(sec);
  }

  function renderR36Panel(host, ba) {
    var r36 = ba && ba.r36_study;
    var vs = r36 && r36.variants_61d;
    if (!vs || !vs.v1_pure_r_r26) return;
    var sec = el("section", "bta-sec r36-panel r14-audit");
    sec.id = "bta-sec-r36";
    var hd = el("div", "bta-sec-h");
    hd.appendChild(el("h3", null, "R36 · Fix Trail Choke min(0.75×ATR, R) & Bull-Trend LONG Runner"));
    hd.appendChild(el("span", "hint", (r36.window_61d || "2026-10-20..2026-12-19") + " · Parity Python & Rust 1s"));
    sec.appendChild(hd);

    var dec = r36.decisions || {}, bt = r36.bootstrap_61d || {}, oos = r36.oos_11d || {}, f = r36.forensic_dec29 || {};
    var v0A = (vs.v0_live_bug_atr075 && vs.v0_live_bug_atr075.ALL) || {};
    var v1A = (vs.v1_pure_r_r26 && vs.v1_pure_r_r26.ALL) || {};
    var b10 = bt.v1_vs_v0_all || {};
    var aave = (f.AAVEUSDT && f.AAVEUSDT.replay) || {}, wld = (f.WLDUSDT && f.WLDUSDT.replay) || {};
    var a0 = aave.v0_live_bug_atr075 || {}, a1 = aave.v1_pure_r_r26 || {};
    var w0 = wld.v0_live_bug_atr075 || {}, w1 = wld.v1_pure_r_r26 || {};

    var kpi = el("div", "r14-cal-grid");
    [
      { title: "PROMOTED · Pure R-Trail (v1)", val: sgn(b10.delta_r, 2) + "R", sub: "p=" + fmtFixed(b10.p_pos, 1, "%") + " · WR " + fmtFixed(v0A.wr, 2, "%") + "→" + fmtFixed(v1A.wr, 2, "%") + " · Cal " + fmtFixed(v0A.calmar, 1, "") + "→" + fmtFixed(v1A.calmar, 1, "") },
      { title: "AAVEUSDT LONG (29 Des)", val: sgn(a1.raw_r, 2) + "R", sub: "Live bug " + sgn(a0.raw_r, 2) + "R @ " + String(a0.exit_wib || "-") + " → Pure-R masih OPEN" },
      { title: "WLDUSDT LONG (29 Des)", val: sgn(w1.raw_r, 2) + "R", sub: "Live bug " + sgn(w0.raw_r, 2) + "R @ " + String(w0.exit_wib || "-") + " → Pure-R masih OPEN" },
      { title: "Gate 1 · Bull-Trend Wide", val: dec.gate1_bull_winner ? String(dec.gate1_bull_winner) : "HOLD (opt-in)", sub: "SHORT juga ikut fix parity (no-BE + 1.2R pure-R di Rust)" }
    ].forEach(function (card) {
      var d = el("div", "r14-cal-card");
      d.appendChild(el("div", "r14-cal-lbl", card.title));
      d.appendChild(el("div", "r14-cal-val", card.val));
      d.appendChild(el("div", "r14-cal-sub", card.sub));
      kpi.appendChild(d);
    });
    sec.appendChild(kpi);

    var w1t = el("div", "bta-tbl-wrap r14-tbl-wrap"), t1 = el("table", "bta-tbl r14-tbl");
    var h1 = el("thead"), hr1 = el("tr");
    ["Varian Exit (61h, M11 N=786)", "WR%", "Net R", "Stress", "P95 DD", "Calmar", "PF", "LONG WR/R", "SHORT WR/R", "ΔR / p_pos", "OOS 11h LONG"].forEach(function (h) {
      hr1.appendChild(el("th", null, h));
    });
    h1.appendChild(hr1); t1.appendChild(h1);
    var tb1 = el("tbody");
    [
      ["v0 · Live Bug (min 0.75×ATR + Struk/PD)", "v0_live_bug_atr075", null],
      ["v1 · Pure R-Trail R26 (PROMOTED LIVE)", "v1_pure_r_r26", "v1_vs_v0_all"],
      ["v2 · Bull Strong: No Tight (1.0R)", "v2_long_bull_no_tight", "v2_long_bull_no_tight_vs_v1_all"],
      ["v3 · Bull Strong: Wide 1.2R", "v3_long_bull_wide_12r", "v3_long_bull_wide_12r_vs_v1_all"],
      ["v4 · Bull Strong: Wide 1.4R", "v4_long_bull_wide_14r", "v4_long_bull_wide_14r_vs_v1_all"],
      ["v5 · Always 1.0R No Tight", "v5_long_always_10r_notight", "v5_long_always_10r_notight_vs_v1_all"],
      ["v6 · Always 1.2R Arm 1.2R", "v6_long_always_12r_arm12", "v6_long_always_12r_arm12_vs_v1_all"],
      ["v7 · Bull Strong: max(1.5×ATR,1.2R)", "v7_long_bull_max_atr15_12r", "v7_long_bull_max_atr15_12r_vs_v1_all"]
    ].forEach(function (rc) {
      var vv = vs[rc[1]];
      if (!vv) return;
      var a = vv.ALL || {}, l = vv.LONG || {}, s = vv.SHORT || {};
      var b = rc[2] ? bt[rc[2]] : null;
      var ol = (oos[rc[1]] && oos[rc[1]].LONG) || {};
      var tr = el("tr", rc[1] === dec.promoted_variant ? "qk-row-live" : "");
      [
        rc[0], fmtFixed(a.wr, 2, "%"), sgn(a.net_r, 2) + "R", sgn(a.stress_r, 1) + "R",
        fmtFixed(a.mc_p95_dd, 1, "R"), fmtFixed(a.calmar, 2, ""), fmtFixed(a.pf, 2, ""),
        fmtFixed(l.wr, 1, "%") + " / " + sgn(l.net_r, 1) + "R",
        fmtFixed(s.wr, 1, "%") + " / " + sgn(s.net_r, 1) + "R",
        b ? (sgn(b.delta_r, 2) + "R / " + fmtFixed(b.p_pos, 1, "%")) : "BASE",
        ol.n ? (fmtFixed(ol.wr, 1, "%") + " / " + sgn(ol.net_r, 2) + "R") : "—"
      ].forEach(function (val, ci) {
        var cls = (ci === 2 || ci === 3 || (ci === 9 && val !== "BASE") || (ci === 10 && val !== "—")) ? (String(val).indexOf("+") === 0 ? "pos" : (String(val).indexOf("-") === 0 ? "neg" : "")) : "";
        tr.appendChild(el("td", cls, val));
      });
      tb1.appendChild(tr);
    });
    t1.appendChild(tb1); w1t.appendChild(t1); sec.appendChild(w1t);
    host.appendChild(sec);
  }

  function renderR35Panel(host, ba) {
    var r35 = ba && ba.r35_study;
    var vs = r35 && r35.variants_61d;
    if (!vs || !vs.m11_r34_live_on_r31) return;
    var sec = el("section", "bta-sec r35-panel r14-audit");
    sec.id = "bta-sec-r35";
    var hd = el("div", "bta-sec-h");
    hd.appendChild(el("h3", null, "R35 · Forensik ALGOUSDT SHORT, Order Block MTF & Proteksi Reversal LONG"));
    hd.appendChild(el("span", "hint", (r35.window_61d || "2026-10-20..2026-12-19") + " · Pre-registered gates · Margin $10"));
    sec.appendChild(hd);

    var dec = r35.decisions || {}, prom = dec.promoted_rules || [], bt = r35.bootstrap_61d || {};
    var oos = r35.oos_11d || {}, of = oos.filters || {}, ox = oos.exits || {}, af = oos.algousdt_forensic || {};
    var m11A = (vs.m11_r34_live_on_r31 && vs.m11_r34_live_on_r31.ALL) || {};
    var c3A = (vs.r35c3_short_tighten_rev_active_5m_loss && vs.r35c3_short_tighten_rev_active_5m_loss.ALL) || {};
    var c0A = (vs.r35c0_exit_base_custom && vs.r35c0_exit_base_custom.ALL) || {};
    var bc3 = bt.r35c3_short_tighten_rev_active_5m_loss_vs_base || {};
    var ba2 = bt.r35a2_block_opp_30m_def_short_vs_base || {};
    var oBase = (of.base && of.base.ALL) || {}, oA2 = (of.r35a2_block_opp_30m_def_short && of.r35a2_block_opp_30m_def_short.ALL) || {};
    var oA2S = (of.r35a2_block_opp_30m_def_short && of.r35a2_block_opp_30m_def_short.SHORT) || {};
    var oBaseS = (of.base && of.base.SHORT) || {};
    var exRep = af.exit_replay || {};
    var repTight = exRep.tighten_active_5m_loss || {};
    var repClose = exRep.close_strong_5m_loss || {};

    var kpi = el("div", "r14-cal-grid");
    [
      { title: "M12 · R35 Live (AKTIF)", val: sgn(m11A.net_r, 2) + "R", sub: "Promoted: " + (prom.length ? prom.join(", ") : "HOLD (M12 = M11)") + " · N=" + (m11A.n || 0) + " · WR " + fmtFixed(m11A.wr, 2, "%") },
      { title: "ALGOUSDT · ob4h SHORT", val: sgn(af.actual_r, 2) + "R", sub: String(af.ob_mtf_summary || "OB lawan Bullish bertahan: 15m,30m,1h") },
      { title: "Blok OB 30m Lawan (SHORT)", val: "61h " + sgn(ba2.delta_r, 1) + "R", sub: "p=" + fmtFixed(ba2.p_pos, 1, "%") + " · 11h OOS " + sgn(oBaseS.net_r, 1) + "R→" + sgn(oA2S.net_r, 1) + "R (HOLD opt-in)" },
      { title: "r35c3 · Tighten SHORT -0.5R", val: sgn(bc3.delta_r, 2) + "R", sub: "DD " + fmtFixed(c0A.mc_p95_dd, 1, "R") + "→" + fmtFixed(c3A.mc_p95_dd, 1, "R") + " · Cal " + fmtFixed(c3A.calmar, 2, "") + " · p=" + fmtFixed(bc3.p_pos, 1, "%") + " (opt-in)" }
    ].forEach(function (card) {
      var d = el("div", "r14-cal-card");
      d.appendChild(el("div", "r14-cal-lbl", card.title));
      d.appendChild(el("div", "r14-cal-val", card.val));
      d.appendChild(el("div", "r14-cal-sub", card.sub));
      kpi.appendChild(d);
    });
    sec.appendChild(kpi);

    if (af.entry) {
      var fn = el("div", "r14-note");
      fn.textContent = "Forensik ALGOUSDT (2026-12-29 01:01 WIB, kanal ob4h · bukan AMD): entry " + String(af.entry)
        + ", SL " + String(af.sl) + ", aktual " + sgn(af.actual_r, 2) + "R (" + String(af.actual_exit_wib || "")
        + "). Replay r35c3 tighten_active_5m_loss: " + sgn(repTight.raw_r, 2) + "R @ " + String(repTight.exit_wib || "-")
        + "; close_strong_5m_loss: " + sgn(repClose.raw_r, 2) + "R @ " + String(repClose.exit_wib || "-") + ".";
      sec.appendChild(fn);
    }

    var w1 = el("div", "bta-tbl-wrap r14-tbl-wrap"), t1 = el("table", "bta-tbl r14-tbl");
    var h1 = el("thead"), hr1 = el("tr");
    ["Varian (61h, 1×/sinyal)", "ALL N", "WR%", "Net R", "Stress", "P95 DD", "Calmar", "PF", "ΔR / p_pos", "11h OOS ALL", "Gate"].forEach(function (h) {
      hr1.appendChild(el("th", null, h));
    });
    h1.appendChild(hr1); t1.appendChild(h1);
    var tb1 = el("tbody");
    var rows = [
      ["M11 · R34 Live (BASE)", "m11_r34_live_on_r31", null, oBase, "BASE"],
      ["A1 · Block OB 30m Def (L+S)", "r35a1_block_opp_30m_def_both", "r35a1_block_opp_30m_def_both_vs_base", (of.r35a1_block_opp_30m_def_both || {}).ALL, "HOLD"],
      ["A2 · Block OB 30m Def (SHORT)", "r35a2_block_opp_30m_def_short", "r35a2_block_opp_30m_def_short_vs_base", oA2, "HOLD"],
      ["A4 · Block OB ≥2 TF Def", "r35a4_block_opp_mtf2_def_both", "r35a4_block_opp_mtf2_def_both_vs_base", (of.r35a4_block_opp_mtf2_def_both || {}).ALL, "HOLD"],
      ["A5 · Aligned OB Only", "r35a5_aligned_ob_only", "r35a5_aligned_ob_only_vs_base", (of.r35a5_aligned_ob_only || {}).ALL, "HOLD"],
      ["A6 · Wait 4h Aligned OB", "r35a6_aligned_ob_wait_4h", "r35a6_aligned_ob_wait_4h_vs_base", null, "HOLD"],
      ["A7 · OB Priority Weight", "r35a7_ob_priority_weight", "r35a7_ob_priority_weight_vs_base", null, "HOLD"],
      ["B1 · SHORT Block REV_LONG", "r35b1_short_block_rev_long_active", "r35b1_short_block_rev_long_active_vs_base", (of.r35b1_short_block_rev_long_active || {}).ALL, "HOLD"],
      ["B3 · SHORT Block AB50≥80%", "r35b3_short_block_ab50_80", "r35b3_short_block_ab50_80_vs_base", (of.r35b3_short_block_ab50_80 || {}).ALL, "HOLD"],
      ["C0 · Exit Base (T5 Custom)", "r35c0_exit_base_custom", null, oBase, "BASE"],
      ["C1 · Tighten STRONG 5m", "r35c1_short_tighten_rev_strong_5m", "r35c1_short_tighten_rev_strong_5m_vs_base", (ox.tighten_strong_5m || {}).ALL, "HOLD"],
      ["C2 · Close STRONG 5m Loss", "r35c2_short_close_rev_strong_5m_loss", "r35c2_short_close_rev_strong_5m_loss_vs_base", (ox.close_strong_5m_loss || {}).ALL, "HOLD"],
      ["C3 · Tighten ACTIVE 5m Loss", "r35c3_short_tighten_rev_active_5m_loss", "r35c3_short_tighten_rev_active_5m_loss_vs_base", (ox.tighten_active_5m_loss || {}).ALL, "HOLD"]
    ];
    rows.forEach(function (rc) {
      var v = vs[rc[1]] && vs[rc[1]].ALL;
      if (!v) return;
      var b = rc[2] ? bt[rc[2]] : null;
      var gPass = (dec.gate_pass && dec.gate_pass[rc[1]]) ? "PASS" : rc[4];
      var tr = el("tr", rc[1] === "r35c3_short_tighten_rev_active_5m_loss" ? "r14-row-best" : "");
      var oTxt = rc[3] ? (fmtFixed(rc[3].wr, 1, "%") + " / " + sgn(rc[3].net_r, 1) + "R") : "—";
      [
        rc[0], String(v.n || 0), fmtFixed(v.wr, 2, "%"), sgn(v.net_r, 2) + "R",
        sgn(v.stress_r, 1) + "R", fmtFixed(v.mc_p95_dd, 1, "R"), fmtFixed(v.calmar, 2, ""),
        fmtFixed(v.pf, 2, ""),
        b ? (sgn(b.delta_r, 2) + "R / " + fmtFixed(b.p_pos, 1, "%")) : "—",
        oTxt, gPass
      ].forEach(function (val, ci) {
        var cls = (ci === 3 || ci === 4 || (ci === 8 && val !== "—")) ? (String(val).indexOf("+") === 0 ? "pos" : (String(val).indexOf("-") === 0 ? "neg" : "")) : "";
        tr.appendChild(el("td", cls, val));
      });
      tb1.appendChild(tr);
    });
    t1.appendChild(tb1); w1.appendChild(t1); sec.appendChild(w1);
    host.appendChild(sec);
  }

  function renderR34Panel(host, ba) {
    var r34 = ba && ba.r34_study;
    var vs = r34 && r34.variants_61d;
    if (!vs || !vs.m11_r34_live_on_r31) return;
    var sec = el("section", "bta-sec r34-panel r14-audit");
    sec.id = "bta-sec-r34";
    var hd = el("div", "bta-sec-h");
    hd.appendChild(el("h3", null, "R34 · Uji Gate Ban-Only, Riset short|tile|DEKAT_RES & AMD LONG TEMBUS_RES"));
    hd.appendChild(el("span", "hint", (r34.window_61d || "2026-10-20..2026-12-19") + " · Pre-registered gates"));
    sec.appendChild(hd);

    var dec = r34.decisions || {}, bt = r34.bootstrap_61d || {}, ts = r34.tile_short_standalone_61d || {};
    var oos = r34.oos_10d || {}, oTile = oos.tile_short_oos || {}, oAmd = oos.amd_long_tembus_res_oos || {};
    var m11A = (vs.m11_r34_live_on_r31 && vs.m11_r34_live_on_r31.ALL) || {};
    var r34aA = (vs.r34a_ban_only_on_r33 && vs.r34a_ban_only_on_r33.ALL) || {};
    var b34a = bt.r34a_vs_m10_all || {}, b34b = bt.r34b_vs_r34a_all || {}, b34c = bt.r34c_vs_r34a_all || {};
    var t61 = ts.tile_s_dekat_res || {}, tOos = oTile.tile_short_dekat_res || {}, aOos = oAmd.amd_long_tembus_res_only || {};

    var kpi = el("div", "r14-cal-grid");
    [
      { title: "M11 · R34 Live (AKTIF)", val: sgn(m11A.net_r, 2) + "R", sub: "N=" + (m11A.n || 0) + " · WR " + fmtFixed(m11A.wr, 2, "%") + " · DD " + fmtFixed(m11A.mc_p95_dd, 1, "R") + " · PF " + fmtFixed(m11A.pf, 2, "") },
      { title: "Gate 1 · Ban-Only vs 72j", val: (dec.promote_ban_only ? "PROMOTED" : "HOLD (72j)"), sub: "R34a " + sgn(r34aA.net_r, 2) + "R (Δ " + sgn(b34a.delta_r, 2) + "R, p=" + fmtFixed(b34a.p_pos, 1, "%") + " vs M10)" },
      { title: "Gate 2 · tile|DEKAT_RES", val: (dec.promote_tile_short_dekat_res ? "PROMOTED" : "RISET ONLY"), sub: "61h WR " + fmtFixed(t61.wr, 1, "%") + " / WF " + (t61.wf_pos_folds || 0) + "/5 / p=" + fmtFixed(b34b.p_pos, 1, "%") + " · OOS " + sgn(tOos.net_r, 1) + "R" },
      { title: "Gate 3 · AMD L TEMBUS_RES", val: (dec.promote_amd_long_hard_block_tembus_res ? "HARD BLOCK" : "PENALTI -0.20"), sub: "61h Δ " + sgn(b34c.delta_r, 2) + "R (p=" + fmtFixed(b34c.p_pos, 1, "%") + ") · OOS " + sgn(aOos.net_r, 2) + "R (N=" + (aOos.n || 0) + ")" }
    ].forEach(function (card) {
      var d = el("div", "r14-cal-card");
      d.appendChild(el("div", "r14-cal-lbl", card.title));
      d.appendChild(el("div", "r14-cal-val", card.val));
      d.appendChild(el("div", "r14-cal-sub", card.sub));
      kpi.appendChild(d);
    });
    sec.appendChild(kpi);

    var w1 = el("div", "bta-tbl-wrap r14-tbl-wrap"), t1 = el("table", "bta-tbl r14-tbl");
    var h1 = el("thead"), hr1 = el("tr");
    ["Varian (61h, 1×/sinyal)", "ALL N", "WR%", "Net R", "Stress 0.30%", "P95 DD", "Calmar", "PF", "LONG N/WR/R", "SHORT N/WR/R"].forEach(function (h) {
      hr1.appendChild(el("th", null, h));
    });
    h1.appendChild(hr1); t1.appendChild(h1);
    var tb1 = el("tbody");
    [
      ["M0 · R22 Promoted", "m0_r22_promoted", false],
      ["M5 · R28 Live", "m5_r28_live", false],
      ["M8 · R31 Live (WR terbaik)", "m8_r31_live", false],
      ["M9 · R32 Live on R31", "m9_r32_live_on_r31", false],
      ["M10 · R33 Live on R31", "m10_r33_live_on_r31", false],
      ["R34a · Ban-Only on R33", "r34a_ban_only_on_r33", false],
      ["R34b · +tile|DEKAT_RES", "r34b_plus_tile_dekat_res", false],
      ["R34c · +AMD L Hard Block TR", "r34c_amd_hard_block_tembus_res", false],
      ["M11 · R34 Live on R31 (AKTIF)", "m11_r34_live_on_r31", true]
    ].forEach(function (cfgR) {
      var obj = vs[cfgR[1]];
      if (!obj || !obj.ALL) return;
      var a = obj.ALL, l = obj.LONG || {}, s = obj.SHORT || {};
      var tr = el("tr", cfgR[2] ? "qk-row-live" : "");
      [
        cfgR[0], String(a.n || 0), fmtFixed(a.wr, 2, "%"), sgn(a.net_r, 2) + "R",
        sgn(a.stress_r, 2) + "R", fmtFixed(a.mc_p95_dd, 1, "R"), fmtFixed(a.calmar, 2, ""), fmtFixed(a.pf, 2, ""),
        String(l.n || 0) + "/" + fmtFixed(l.wr, 1, "%") + "/" + sgn(l.net_r, 1) + "R",
        String(s.n || 0) + "/" + fmtFixed(s.wr, 1, "%") + "/" + sgn(s.net_r, 1) + "R"
      ].forEach(function (val, ci) {
        var cls = (ci === 3 || ci === 4) ? (String(val).indexOf("+") === 0 ? "pos" : "neg") : "";
        tr.appendChild(el("td", cls, val));
      });
      tb1.appendChild(tr);
    });
    t1.appendChild(tb1); w1.appendChild(t1); sec.appendChild(w1);

    var w2 = el("div", "bta-tbl-wrap r14-tbl-wrap"), t2 = el("table", "bta-tbl r14-tbl");
    var h2 = el("thead"), hr2 = el("tr");
    ["Riset tile SHORT (61h vs 10h OOS)", "N", "Hari", "WR%", "Net R", "Stress 0.30%", "-BestDay", "WF / PF"].forEach(function (h) {
      hr2.appendChild(el("th", null, h));
    });
    h2.appendChild(hr2); t2.appendChild(h2);
    var tb2 = el("tbody");
    [
      ["61h · tile_s_raw_r13", ts.tile_s_raw_r13, true],
      ["61h · tile_s_dekat_res", ts.tile_s_dekat_res, true],
      ["10h OOS · tile_short_raw", oTile.tile_short_raw, false],
      ["10h OOS · tile_short_dekat_res", oTile.tile_short_dekat_res, false],
      ["10h OOS · tile_short_non_dekat_res", oTile.tile_short_non_dekat_res, false]
    ].forEach(function (rowCfg) {
      var v = rowCfg[1];
      if (!v) return;
      var tr = el("tr", "");
      [
        rowCfg[0], String(v.n || 0), String(v.days || 0), fmtFixed(v.wr, 2, "%"),
        sgn(v.net_r, 2) + "R", sgn(v.stress_r, 2) + "R", sgn(v.drop_best_r, 2) + "R",
        rowCfg[2] ? (String(v.wf_pos_folds || 0) + "/5 · PF " + fmtFixed(v.pf, 2, "")) : ("PF " + fmtFixed(v.pf, 2, ""))
      ].forEach(function (val, ci) {
        var cls = (ci >= 4 && ci <= 6) ? (String(val).indexOf("+") === 0 ? "pos" : "neg") : "";
        tr.appendChild(el("td", cls, val));
      });
      tb2.appendChild(tr);
    });
    t2.appendChild(tb2); w2.appendChild(t2); sec.appendChild(w2);
    host.appendChild(sec);
  }

  function renderR33Panel(host, ba) {
    var r33 = ba && ba.r33_study;
    var vs = r33 && r33.variants_61d;
    if (!vs || !vs.m10_r33_live_on_r31) return;
    var sec = el("section", "bta-sec r33-panel r14-audit");
    sec.id = "bta-sec-r33";
    var hd = el("div", "bta-sec-h");
    hd.appendChild(el("h3", null, "R33 · Anomali Asimetris (SHORT-only 72j) + AMD LONG DISC VWAP Bypass + Rekor Net R +449.6R"));
    hd.appendChild(el("span", "hint", (r33.window_61d || "2026-10-20..2026-12-19") + " · LONG Rev5 Tighten OFF"));
    sec.appendChild(hd);

    var bt = r33.bootstrap_61d || {}, oos = r33.oos_10d || {}, ar = oos.amd_rules_oos || {};
    var m10A = (vs.m10_r33_live_on_r31 && vs.m10_r33_live_on_r31.ALL) || {};
    var m10L = (vs.m10_r33_live_on_r31 && vs.m10_r33_live_on_r31.LONG) || {};
    var m10S = (vs.m10_r33_live_on_r31 && vs.m10_r33_live_on_r31.SHORT) || {};
    var b109 = bt.m10_vs_m9_all || {}, b108 = bt.m10_vs_m8_all || {}, b10a2 = bt.r33a2_vs_m9_all || {};
    var amdOld = ar.amd_long_fpro_old_anom168 || {}, amdNew = ar.amd_long_disc_no_tembus_res || {};

    var kpi = el("div", "r14-cal-grid");
    [
      { title: "M10 · R33 Live on R31 (BEST NET)", val: sgn(m10A.net_r, 2) + "R", sub: "N=" + (m10A.n || 0) + " · WR " + fmtFixed(m10A.wr, 2, "%") + " (L " + fmtFixed(m10L.wr, 1, "%") + " / S " + fmtFixed(m10S.wr, 1, "%") + ") · DD " + fmtFixed(m10A.mc_p95_dd, 1, "R") },
      { title: "Δ vs R32 & R31 (10k Boot)", val: sgn(b109.delta_r, 2) + "R", sub: "vs R32 p=" + fmtFixed(b109.p_pos, 1, "%") + " · vs R31 " + sgn(b108.delta_r, 2) + "R (p=" + fmtFixed(b108.p_pos, 1, "%") + ")" },
      { title: "Anomali SHORT-only 72j", val: sgn(b10a2.delta_r, 2) + "R", sub: "p=" + fmtFixed(b10a2.p_pos, 1, "%") + " · 10h OOS LONG +7.33R · ban permanen tetap L+S" },
      { title: "AMD LONG 1h DISC (10h OOS)", val: sgn(amdNew.net_r, 2) + "R", sub: "Lama N=" + (amdOld.n || 0) + "/" + sgn(amdOld.net_r, 2) + "R → Baru N=" + (amdNew.n || 0) + " WR " + fmtFixed(amdNew.wr, 1, "%") }
    ].forEach(function (card) {
      var d = el("div", "r14-cal-card");
      d.appendChild(el("div", "r14-cal-lbl", card.title));
      d.appendChild(el("div", "r14-cal-val", card.val));
      d.appendChild(el("div", "r14-cal-sub", card.sub));
      kpi.appendChild(d);
    });
    sec.appendChild(kpi);

    var w1 = el("div", "bta-tbl-wrap r14-tbl-wrap"), t1 = el("table", "bta-tbl r14-tbl");
    var h1 = el("thead"), hr1 = el("tr");
    ["Varian (61h, 1×/sinyal)", "ALL N", "WR%", "Net R", "P95 DD", "Calmar", "PF", "LONG N / WR / Net R", "SHORT N / WR / Net R"].forEach(function (h) {
      hr1.appendChild(el("th", null, h));
    });
    h1.appendChild(hr1); t1.appendChild(h1);
    var tb1 = el("tbody");
    [
      ["M0 · R22 Promoted", "m0_r22_promoted", false],
      ["M2 · R26 Live", "m2_r26_live", false],
      ["M5 · R28 Live", "m5_r28_live", false],
      ["M8 · R31 Live (WR tertinggi)", "m8_r31_live", false],
      ["M9 · R32 Live on R31", "m9_r32_live_on_r31", false],
      ["R33a2 · Anom SHORT-only 72j", "r33a2_anom_short_only_72h", false],
      ["R33b · LONG Tighten OFF", "r33b_long_tighten_off", false],
      ["M10 · R33 Live on R31 (AKTIF)", "m10_r33_live_on_r31", true],
      ["M10 · R33 Live on R28", "m10_r33_live_on_r28", false]
    ].forEach(function (cfgR) {
      var obj = vs[cfgR[1]];
      if (!obj || !obj.ALL) return;
      var a = obj.ALL, l = obj.LONG || {}, s = obj.SHORT || {};
      var tr = el("tr", cfgR[2] ? "qk-row-live" : "");
      [
        cfgR[0], String(a.n || 0), fmtFixed(a.wr, 2, "%"), sgn(a.net_r, 2) + "R",
        fmtFixed(a.mc_p95_dd, 1, "R"), fmtFixed(a.calmar, 2, ""), fmtFixed(a.pf, 2, ""),
        String(l.n || 0) + " / " + fmtFixed(l.wr, 1, "%") + " / " + sgn(l.net_r, 2) + "R",
        String(s.n || 0) + " / " + fmtFixed(s.wr, 1, "%") + " / " + sgn(s.net_r, 2) + "R"
      ].forEach(function (val, ci) {
        var cls = (ci === 3) ? (String(val).indexOf("+") === 0 ? "pos" : "neg") : "";
        tr.appendChild(el("td", cls, val));
      });
      tb1.appendChild(tr);
    });
    t1.appendChild(tb1); w1.appendChild(t1); sec.appendChild(w1);

    var topL = oos.top_long_compositions || [], topS = oos.top_short_compositions || [];
    if (topL.length || topS.length) {
      var w2 = el("div", "bta-tbl-wrap r14-tbl-wrap"), t2 = el("table", "bta-tbl r14-tbl");
      var h2 = el("thead"), hr2 = el("tr");
      ["Komposisi Terbaik 10h OOS (Dec 18–28)", "N", "Hari", "WR%", "Net R", "Stress 0.30%", "-BestDay"].forEach(function (h) {
        hr2.appendChild(el("th", null, h));
      });
      h2.appendChild(hr2); t2.appendChild(h2);
      var tb2 = el("tbody");
      topL.slice(0, 5).concat(topS.slice(0, 5)).forEach(function (c) {
        var tr = el("tr", "");
        [
          String(c.key || ""), String(c.n || 0), String(c.days || 0), fmtFixed(c.wr, 1, "%"),
          sgn(c.net_r, 2) + "R", sgn(c.stress_r, 2) + "R", sgn(c.drop_best_r, 2) + "R"
        ].forEach(function (val, ci) {
          var cls = (ci >= 4) ? (String(val).indexOf("+") === 0 ? "pos" : "neg") : "";
          tr.appendChild(el("td", cls, val));
        });
        tb2.appendChild(tr);
      });
      t2.appendChild(tb2); w2.appendChild(t2); sec.appendChild(w2);
    }

    var hf = r33.homeusdt_forensic || {};
    if (hf.signal_wib) {
      sec.appendChild(el("p", "hint",
        "Forensik HOMEUSDT AMD LONG (" + hf.signal_wib + "): max +" + fmtFixed(hf.outcome_max_pct, 1, "%") + " / +" + fmtFixed(hf.outcome_max_r, 2, "R")
        + " (TP 01:10 WIB, tanpa SL). Dulu tertolak anomali_koin 168j & VWAP z=+3.50σ meski 1h DISC 0.44 & 4/4 EMA50 bull."));
    }
    host.appendChild(sec);
  }

  function renderR32Panel(host, ba) {
    var r32 = ba && ba.r32_study;
    var p61 = r32 && r32.portfolio_61d;
    if (!p61 || !p61.variants || !p61.variants.m9_r32_live_on_r31) return;
    var sec = el("section", "bta-sec r32-panel r14-audit");
    sec.id = "bta-sec-r32";
    var hd = el("div", "bta-sec-h");
    hd.appendChild(el("h3", null, "R32 · Rust MTF_REV_SHORT (mtf_5m_15m) + LONG Rev5 SL Tighten + SQLite Fallback"));
    hd.appendChild(el("span", "hint", (p61.window || "2026-10-20..2026-12-19") + " · deduplikasi 1×/sinyal"));
    sec.appendChild(hd);

    var vs = p61.variants || {}, bt = p61.bootstrap || {}, tel = r32.rust_rev_short_telemetry || {};
    var m8A = (vs.m8_r31_live && vs.m8_r31_live.ALL) || {};
    var m9A = (vs.m9_r32_live_on_r31 && vs.m9_r32_live_on_r31.ALL) || {};
    var m9L = (vs.m9_r32_live_on_r31 && vs.m9_r32_live_on_r31.LONG) || {};
    var m9S = (vs.m9_r32_live_on_r31 && vs.m9_r32_live_on_r31.SHORT) || {};
    var m9R28A = (vs.m9_r32_live_on_r28 && vs.m9_r32_live_on_r28.ALL) || {};
    var b98 = bt.m9_r31_vs_m8_all || {}, b9a = bt.m9a_vs_m8_long || {}, b9c = bt.m9c_vs_m9b_all || {};
    var b28 = bt.m9_r28_vs_m5_all || {};
    var oosS = (r32.oos_9d_with_1m && r32.oos_9d_with_1m.rev_short_standalone && r32.oos_9d_with_1m.rev_short_standalone.mtf_5m_15m) || {};

    var kpi = el("div", "r14-cal-grid");
    [
      { title: "M9 · R32 Live on R31 (AKTIF)", val: sgn(m9A.net_r, 2) + "R", sub: "N=" + (m9A.n || 0) + " · WR " + fmtFixed(m9A.wr, 2, "%") + " (L " + fmtFixed(m9L.wr, 1, "%") + " / S " + fmtFixed(m9S.wr, 1, "%") + ") · Cal " + fmtFixed(m9A.calmar, 2, "") },
      { title: "Δ vs R31 / R28 (10k Boot)", val: sgn(b98.delta_r, 2) + "R", sub: "vs R31 p=" + fmtFixed(b98.p_pos, 1, "%") + " · R32 on R28 " + sgn(m9R28A.net_r, 2) + "R (" + sgn(b28.delta_r, 2) + "R, p=" + fmtFixed(b28.p_pos, 1, "%") + ")" },
      { title: "LONG Rev5 Tighten & ema2", val: sgn(b9c.delta_r, 2) + "R", sub: "ema2 vs ema3 p=" + fmtFixed(b9c.p_pos, 1, "%") + " (lag=" + (tel.lag_ema2_unlocked || 0) + ") · L tighten " + sgn(b9a.delta_r, 2) + "R (DD " + sgn(b9a.delta_dd, 2) + "R)" },
      { title: "Rust 0-REST & OOS 9 Hari", val: String(tel.rust_elapsed_ms || 0) + " ms", sub: (tel.mtf_5m_15m_episodes_61d || 0) + " epis 61h · OOS 9h mtf_5m_15m: " + fmtFixed(oosS.wr, 1, "%") + " / " + sgn(oosS.net_r, 1) + "R (epis=" + (oosS.episodes || 0) + ")" }
    ].forEach(function (card) {
      var d = el("div", "r14-cal-card");
      d.appendChild(el("div", "r14-cal-lbl", card.title));
      d.appendChild(el("div", "r14-cal-val", card.val));
      d.appendChild(el("div", "r14-cal-sub", card.sub));
      kpi.appendChild(d);
    });
    sec.appendChild(kpi);

    sec.appendChild(el("p", "hint",
      "Catatan +1.070,95R standalone (Stage 1 C1): angka itu menghitung episode tumpang tindih (sinyal antrean yang sama dihitung ulang lintas episode berjarak 2 jam, N=3.642 di luar baseline). Tabel di bawah adalah portofolio nyata ketat 1× per sinyal unik."));

    var w1 = el("div", "bta-tbl-wrap r14-tbl-wrap"), t1 = el("table", "bta-tbl r14-tbl");
    var h1 = el("thead"), hr1 = el("tr");
    ["Varian (61h, 1×/sinyal)", "ALL N", "WR%", "Net R", "P95 DD", "Calmar", "PF", "LONG N / WR / Net R", "SHORT N / WR / Net R"].forEach(function (h) {
      hr1.appendChild(el("th", null, h));
    });
    h1.appendChild(hr1); t1.appendChild(h1);
    var tb1 = el("tbody");
    [
      ["M0 · R22 Promoted", "m0_r22_promoted", false],
      ["M2 · R26 Live", "m2_r26_live", false],
      ["M5 · R28 Live", "m5_r28_live", false],
      ["M8 · R31 Live", "m8_r31_live", false],
      ["M9a · R31 + LONG Rev5 Tighten", "m9a_r32_long_tighten", false],
      ["M9b · R31 + MTF_REV_SHORT (ema3)", "m9b_r32_rev_short_ema3", false],
      ["M9c · R31 + MTF_REV_SHORT (+ema2)", "m9c_r32_rev_short_ema2", false],
      ["M9 · R32 Live on R31 (AKTIF)", "m9_r32_live_on_r31", true],
      ["M9 · R32 Live on R28", "m9_r32_live_on_r28", false]
    ].forEach(function (cfgR) {
      var obj = vs[cfgR[1]];
      if (!obj || !obj.ALL) return;
      var a = obj.ALL, l = obj.LONG || {}, s = obj.SHORT || {};
      var tr = el("tr", cfgR[2] ? "qk-row-live" : "");
      [
        cfgR[0], String(a.n || 0), fmtFixed(a.wr, 2, "%"), sgn(a.net_r, 2) + "R",
        fmtFixed(a.mc_p95_dd, 1, "R"), fmtFixed(a.calmar, 2, ""), fmtFixed(a.pf, 2, ""),
        String(l.n || 0) + " / " + fmtFixed(l.wr, 1, "%") + " / " + sgn(l.net_r, 2) + "R",
        String(s.n || 0) + " / " + fmtFixed(s.wr, 1, "%") + " / " + sgn(s.net_r, 2) + "R"
      ].forEach(function (val, ci) {
        var cls = (ci === 3) ? (String(val).indexOf("+") === 0 ? "pos" : "neg") : "";
        tr.appendChild(el("td", cls, val));
      });
      tb1.appendChild(tr);
    });
    t1.appendChild(tb1); w1.appendChild(t1); sec.appendChild(w1);

    var fr = r32.forensic_dec28 || {};
    var n5 = fr.near_short && fr.near_short.triggers && fr.near_short.triggers["5m"] && fr.near_short.triggers["5m"].macro_plus_pair_mss;
    var z5 = fr.zec_long && fr.zec_long.triggers && fr.zec_long.triggers["5m"] && fr.zec_long.triggers["5m"].macro_plus_pair_mss;
    if (n5 || z5) {
      sec.appendChild(el("p", "hint",
        "Forensik 28 Des: NEAR SHORT " + (n5 ? (n5.wib + " WIB hemat " + sgn(n5.saved_r, 2) + "R") : "—")
        + " · ZEC LONG " + (z5 ? (z5.wib + " WIB hemat " + sgn(z5.saved_r, 2) + "R") : "—")
        + " · Gelombang SHORT 03:30 avg terbaru " + sgn(fr.wave_avg_r_latest, 2) + "R."));
    }
    host.appendChild(sec);
  }

  function renderR31Panel(host, ba) {
    var r31 = ba && ba.r31_study;
    if (!r31 || !r31.variants || !r31.variants.m8_r31_live) return;
    var sec = el("section", "bta-sec r31-panel r14-audit");
    sec.id = "bta-sec-r31";
    var hd = el("div", "bta-sec-h");
    hd.appendChild(el("h3", null, "R31 · Backtest Kausal Menyeluruh (R22→R26→R28→R29→R30→R31) + Forward OOS 8 Hari"));
    hd.appendChild(el("span", "hint", (r31.window || "2026-10-20..2026-12-19") + " · " + (r31.decision || "—") + " (10k MC, COST_PO)"));
    sec.appendChild(hd);

    var vs = r31.variants || {}, bt = r31.bootstrap_vs_m5 || {}, bm = r31.bootstrap_milestones || {};
    var m5 = vs.m5_r28_live || {}, m8 = vs.m8_r31_live || {};
    var m5A = m5.ALL || {}, m8A = m8.ALL || {}, m8L = m8.LONG || {}, m8S = m8.SHORT || {};
    var b85 = bm.m8_vs_m5_all || {}, b85L = bm.m8_vs_m5_long || {}, b85S = bm.m8_vs_m5_short || {};
    var b82 = bm.m8_vs_m2_all || {}, b80 = bm.m8_vs_m0_all || {};
    var oos = r31.forward_oos_8d || {}, ov = oos.variants || {}, ot = oos.telemetry || {};
    var oBase = (ov.oos_r28_base && ov.oos_r28_base.ALL) || {}, oR31 = (ov.oos_r31_live && ov.oos_r31_live.ALL) || {};

    var kpi = el("div", "r14-cal-grid");
    [
      { title: "M5 · R28 (Sebelum)", val: sgn(m5A.net_r, 2) + "R", sub: "N=" + (m5A.n || 0) + " · WR " + fmtFixed(m5A.wr, 2, "%") + " · Cal " + fmtFixed(m5A.calmar, 2, "") },
      { title: "M8 · R31 Live (AKTIF)", val: sgn(m8A.net_r, 2) + "R", sub: "N=" + (m8A.n || 0) + " · WR " + fmtFixed(m8A.wr, 2, "%") + " (L " + fmtFixed(m8L.wr, 1, "%") + " / S " + fmtFixed(m8S.wr, 1, "%") + ") · DD " + fmtFixed(m8A.mc_p95_dd, 1, "R") },
      { title: "Signifikansi Bootstrap (10k)", val: sgn(b85.delta_r, 2) + "R", sub: "p=" + fmtFixed(b85.p_pos, 1, "%") + " vs R28 [" + sgn(b85.ci_lo, 1) + "," + sgn(b85.ci_hi, 1) + "] · L " + sgn(b85L.delta_r, 1) + "R / S " + sgn(b85S.delta_r, 1) + "R · vs R22 " + sgn(b80.delta_r, 1) + "R" },
      { title: "Forward OOS 8 Hari (Dec 20–27)", val: sgn(oR31.net_r, 2) + "R", sub: "R28 " + fmtFixed(oBase.wr, 1, "%") + "/" + sgn(oBase.net_r, 1) + "R → R31 " + fmtFixed(oR31.wr, 1, "%") + "/" + sgn(oR31.net_r, 1) + "R · anom=" + (ot.anomaly_blocked_n || 0) + " · flush=" + (ot.flush_sup_held_n || 0) }
    ].forEach(function (card) {
      var d = el("div", "r14-cal-card");
      d.appendChild(el("div", "r14-cal-lbl", card.title));
      d.appendChild(el("div", "r14-cal-val", card.val));
      d.appendChild(el("div", "r14-cal-sub", card.sub));
      kpi.appendChild(d);
    });
    sec.appendChild(kpi);

    var w1 = el("div", "bta-tbl-wrap r14-tbl-wrap"), t1 = el("table", "bta-tbl r14-tbl");
    var h1 = el("thead"), hr1 = el("tr");
    ["Varian", "Sisi", "N", "WR%", "Net R", "Avg R", "Stress 0.30%", "HO 30%", "WF", "P95 DD", "Calmar", "PF", "ΔR vs R28"].forEach(function (h) { hr1.appendChild(el("th", null, h)); });
    h1.appendChild(hr1); t1.appendChild(h1);
    var tb1 = el("tbody");
    [
      ["M0 · R22 Promoted", "m0_r22_promoted", false],
      ["M2 · R26 Live", "m2_r26_live", false],
      ["M5 · R28 Live", "m5_r28_live", false],
      ["M6 · R29 (+SYNC)", "m6_r29_sync", false],
      ["M7 · R30 (+Anom+Dom)", "m7_r30_anom_dom", false],
      ["M8 · R31 Live", "m8_r31_live", true]
    ].forEach(function (cfgR) {
      var obj = vs[cfgR[1]];
      if (!obj) return;
      ["ALL", "LONG", "SHORT"].forEach(function (sd) {
        var v = obj[sd];
        if (!v) return;
        var btxt = "—";
        if (sd === "ALL" && bt[cfgR[1]]) {
          btxt = sgn(bt[cfgR[1]].delta_r, 2) + "R (" + fmtFixed(bt[cfgR[1]].p_pos, 1, "%") + ")";
        }
        var tr = el("tr", cfgR[2] && sd === "ALL" ? "qk-row-live" : "");
        [
          cfgR[0], sd, String(v.n || 0), fmtFixed(v.wr, 2, "%"),
          sgn(v.net_r, 2) + "R", sgn(v.avg_r, 3) + "R", sgn(v.stress_r, 2) + "R", sgn(v.ho_net_r, 2) + "R",
          String(v.wf_pos_folds || 0) + "/5", fmtFixed(v.mc_p95_dd, 1, "R"),
          fmtFixed(v.calmar, 2, ""), fmtFixed(v.pf, 2, ""), btxt
        ].forEach(function (val, ci) {
          var cls = (ci >= 4 && ci <= 7 || ci === 12) ? (String(val).indexOf("+") === 0 ? "pos" : (String(val).indexOf("-") === 0 ? "neg" : "")) : "";
          tr.appendChild(el("td", cls, val));
        });
        tb1.appendChild(tr);
      });
    });
    t1.appendChild(tb1); w1.appendChild(t1); sec.appendChild(w1);

    var w2 = el("div", "bta-tbl-wrap r14-tbl-wrap"), t2 = el("table", "bta-tbl r14-tbl");
    var h2 = el("thead"), hr2 = el("tr");
    ["Ablasi Komponen (solo di atas R28)", "N", "WR%", "Net R", "P95 DD", "Calmar", "PF", "ΔR vs R28", "CI95", "p_pos", "ΔWR"].forEach(function (h) { hr2.appendChild(el("th", null, h)); });
    h2.appendChild(hr2); t2.appendChild(h2);
    var tb2 = el("tbody");
    [
      ["+ R29 SYNC_ACTIVE saja", "abl_r29_sync_only"],
      ["+ R30 Ban & Anomaly Guard saja", "abl_r30_anom_only"],
      ["+ R30 Dom Rotation (BTC.D+USDT.D)", "abl_r30_dom_only"],
      ["+ R31 Pre-Dump SHORT Prio saja", "abl_r31_predump_prio_only"],
      ["+ R31 Flush DEKAT_SUP Hold saja", "abl_r31_flush_sup_hold_only"]
    ].forEach(function (ab) {
      var v = vs[ab[1]] && vs[ab[1]].ALL;
      var bv = bt[ab[1]];
      if (!v || !bv) return;
      var tr = el("tr", bv.delta_r > 0 && bv.p_pos >= 80 ? "qk-row-live" : "");
      [
        ab[0], String(v.n || 0), fmtFixed(v.wr, 2, "%"), sgn(v.net_r, 2) + "R",
        fmtFixed(v.mc_p95_dd, 1, "R"), fmtFixed(v.calmar, 2, ""), fmtFixed(v.pf, 2, ""),
        sgn(bv.delta_r, 2) + "R", "[" + sgn(bv.ci_lo, 2) + "," + sgn(bv.ci_hi, 2) + "]",
        fmtFixed(bv.p_pos, 1, "%"), sgn(bv.delta_wr, 2) + "pp"
      ].forEach(function (val, ci) {
        var cls = (ci === 3 || ci === 7 || ci === 10) ? (String(val).indexOf("+") === 0 ? "pos" : (String(val).indexOf("-") === 0 ? "neg" : "")) : "";
        tr.appendChild(el("td", cls, val));
      });
      tb2.appendChild(tr);
    });
    t2.appendChild(tb2); w2.appendChild(t2); sec.appendChild(w2);

    if (ov.oos_r28_base && ov.oos_r31_live) {
      var w3 = el("div", "bta-tbl-wrap r14-tbl-wrap"), t3 = el("table", "bta-tbl r14-tbl");
      var h3 = el("thead"), hr3 = el("tr");
      ["Forward OOS 8 Hari (Dec 20–27)", "Sisi", "N", "Hari", "WR%", "Net R", "Avg R", "PF"].forEach(function (h) { hr3.appendChild(el("th", null, h)); });
      h3.appendChild(hr3); t3.appendChild(h3);
      var tb3 = el("tbody");
      [
        ["OOS · R28 Base (pre-R30/R31)", ov.oos_r28_base, false],
        ["OOS · R30 (+Ban/Anom + Dom)", ov.oos_r30_anom_dom, false],
        ["OOS · R31 Live (+PreDump + FlushSup)", ov.oos_r31_live, true]
      ].forEach(function (oc) {
        if (!oc[1]) return;
        ["ALL", "LONG", "SHORT"].forEach(function (sd) {
          var v = oc[1][sd];
          if (!v) return;
          var tr = el("tr", oc[2] && sd === "ALL" ? "qk-row-live" : "");
          [
            oc[0], sd, String(v.n || 0), String(v.days || 0),
            fmtFixed(v.wr, 2, "%"), sgn(v.net_r, 2) + "R", sgn(v.avg_r, 3) + "R", fmtFixed(v.pf, 2, "")
          ].forEach(function (val, ci) {
            var cls = (ci === 5 || ci === 6) ? (String(val).indexOf("+") === 0 ? "pos" : (String(val).indexOf("-") === 0 ? "neg" : "")) : "";
            tr.appendChild(el("td", cls, val));
          });
          tb3.appendChild(tr);
        });
      });
      t3.appendChild(tb3); w3.appendChild(t3); sec.appendChild(w3);
    }

    if (r31.notes && r31.notes.length) {
      var ul = el("div", "bta-tel-note");
      ul.textContent = r31.notes.join(" · ");
      sec.appendChild(ul);
    }
    host.appendChild(sec);
  }

  function renderR28Panel(host, ba) {
    var r28 = ba && ba.r28_study;
    if (!r28 || !r28.variants || !r28.variants.m5_r28_live) return;
    var sec = el("section", "bta-sec r28-panel r14-audit");
    sec.id = "bta-sec-r28";
    var hd = el("div", "bta-sec-h");
    hd.appendChild(el("h3", null, "R28 · M4_scoped (5-Kanal OB-Queue) + S/R 1H Kausal + Tab Tuning OOS-Gated"));
    hd.appendChild(el("span", "hint", (r28.window || "2026-10-20..2026-12-19") + " · " + (r28.decision || "—") + " (10k MC, COST_PO)"));
    sec.appendChild(hd);

    var vs = r28.variants || {}, bt = r28.bootstrap_vs_m2 || {};
    var m2 = vs.m2_r26_live || {}, m5 = vs.m5_r28_live || {};
    var m2A = m2.ALL || {}, m5A = m5.ALL || {}, m5L = m5.LONG || {}, m5S = m5.SHORT || {};
    var b52 = bt.m5_r28_live || {}, b50 = bt.m5_vs_m0 || {};
    var og = ba.oos_gate || {};

    var kpi = el("div", "r14-cal-grid");
    [
      { title: "M2 · R26 Live", val: sgn(m2A.net_r, 2) + "R", sub: "N=" + (m2A.n || 0) + " · WR " + fmtFixed(m2A.wr, 2, "%") + " · Cal " + fmtFixed(m2A.calmar, 2, "") },
      { title: "M5 · R28 Live (AKTIF)", val: sgn(m5A.net_r, 2) + "R", sub: "N=" + (m5A.n || 0) + " · WR " + fmtFixed(m5A.wr, 2, "%") + " (L " + fmtFixed(m5L.wr, 1, "%") + " / S " + fmtFixed(m5S.wr, 1, "%") + ") · DD " + fmtFixed(m5A.mc_p95_dd, 1, "R") },
      { title: "Bootstrap vs R26 / R22", val: sgn(b52.delta_r, 2) + "R", sub: "p=" + fmtFixed(b52.p_pos, 1, "%") + " vs R26 · " + sgn(b50.delta_r, 2) + "R (p=" + fmtFixed(b50.p_pos, 1, "%") + ") vs R22" },
      { title: "OOS Gate Antrean Harian", val: (og.long_allowed === false ? "L:OFF" : "L:14h") + " · " + (og.short_allowed === false ? "S:OFF" : "S:35h"), sub: "L " + sgn(og.long_oos_delta_r, 1) + "R · S " + sgn(og.short_oos_delta_r, 1) + "R (EB25)" }
    ].forEach(function (card) {
      var d = el("div", "r14-cal-card");
      d.appendChild(el("div", "r14-cal-lbl", card.title));
      d.appendChild(el("div", "r14-cal-val", card.val));
      d.appendChild(el("div", "r14-cal-sub", card.sub));
      kpi.appendChild(d);
    });
    sec.appendChild(kpi);

    var w1 = el("div", "bta-tbl-wrap r14-tbl-wrap"), t1 = el("table", "bta-tbl r14-tbl");
    var h1 = el("thead"), hr1 = el("tr");
    ["Varian", "Sisi", "N", "WR%", "Net R", "Stress 0.30%", "HO 30%", "WF", "P95 DD", "Calmar", "PF"].forEach(function (h) { hr1.appendChild(el("th", null, h)); });
    h1.appendChild(hr1); t1.appendChild(h1);
    var tb1 = el("tbody");
    [
      ["M0 · R22 Promoted", vs.m0_r22_promoted, false],
      ["M2 · R26 Live", vs.m2_r26_live, false],
      ["M4_scoped · H3 (5 kanal)", vs.m4_scoped_h3, false],
      ["M_SR_Block+Boost (1.15×)", vs.m_sr_block_boost, false],
      ["M5 · R28 Live", vs.m5_r28_live, true],
      ["Ref · +wl2h_SUP non-REV", vs.m_wl2h_sup_ref, false],
      ["Ref · Hard-block LONG RES", vs.m_long_nores_ref, false]
    ].forEach(function (cfgR) {
      if (!cfgR[1]) return;
      ["ALL", "LONG", "SHORT"].forEach(function (sd) {
        var v = cfgR[1][sd];
        if (!v) return;
        var tr = el("tr", cfgR[2] && sd === "ALL" ? "qk-row-live" : "");
        [
          cfgR[0], sd, String(v.n || 0), fmtFixed(v.wr, 2, "%"),
          sgn(v.net_r, 2) + "R", sgn(v.stress_r, 2) + "R", sgn(v.ho_net_r, 2) + "R",
          String(v.wf_pos_folds || 0) + "/5",
          fmtFixed(v.mc_p95_dd, 1, "R"), fmtFixed(v.calmar, 2, ""), fmtFixed(v.pf, 2, "")
        ].forEach(function (val, ci) {
          var cls = (ci >= 4 && ci <= 6) ? (String(val).indexOf("+") === 0 ? "pos" : (String(val).indexOf("-") === 0 ? "neg" : "")) : "";
          tr.appendChild(el("td", cls, val));
        });
        tb1.appendChild(tr);
      });
    });
    t1.appendChild(tb1); w1.appendChild(t1); sec.appendChild(w1);

    var srList = (ba.sr_compositions || []).slice(0, 12);
    if (srList.length) {
      var w2 = el("div", "bta-tbl-wrap r14-tbl-wrap"), t2 = el("table", "bta-tbl r14-tbl");
      var h2 = el("thead"), hr2 = el("tr");
      ["Komposisi S/R 1H (Harian)", "N/Hari", "WR%", "Avg R", "Stress 0.30%", "-BestD", "Status", "Bobot"].forEach(function (h) { hr2.appendChild(el("th", null, h)); });
      h2.appendChild(hr2); t2.appendChild(h2);
      var tb2 = el("tbody");
      srList.forEach(function (r) {
        var tr = el("tr", r.status === "PROMOTED" ? "qk-row-live" : "");
        [
          String(r.key || ""), String(r.n || 0) + "/" + String(r.days || 0) + "h",
          fmtFixed(r.wr, 1, "%"), sgn(r.avg_r, 3) + "R", sgn(r.stress_r, 1) + "R",
          sgn(r.drop_best_day_r, 1) + "R", String(r.status || "WATCH"), sgn(r.bobot, 3)
        ].forEach(function (val, ci) {
          var cls = (ci >= 3 && ci <= 5) ? (String(val).indexOf("+") === 0 ? "pos" : (String(val).indexOf("-") === 0 ? "neg" : "")) : "";
          tr.appendChild(el("td", cls, val));
        });
        tb2.appendChild(tr);
      });
      t2.appendChild(tb2); w2.appendChild(t2); sec.appendChild(w2);
    }

    if (r28.notes && r28.notes.length) {
      var ul = el("div", "bta-tel-note");
      ul.textContent = r28.notes.join(" · ");
      sec.appendChild(ul);
    }
    host.appendChild(sec);
  }

  function renderR27Panel(host, ba) {
    var r27 = ba && ba.r27_study;
    if (!r27 || !r27.m4_r27_candidate) return;
    var sec = el("section", "bta-sec r27-panel r14-audit");
    sec.id = "bta-sec-r27";
    var hd = el("div", "bta-sec-h");
    hd.appendChild(el("h3", null, "R27 · Bar Tertutup, SL/ATR Short 5.0×, Antrean 1H OB Rejection/Reclaim (H3) & Gauge Alt1h"));
    hd.appendChild(el("span", "hint", (r27.window || "2026-10-20..2026-12-19") + " · Apples-to-apples vs R22 & R26 (10k MC, COST_PO)"));
    sec.appendChild(hd);

    var m0 = r27.m0_r22_promoted || {}, m2 = r27.m2_r26_live || {}, m4 = r27.m4_r27_candidate || {};
    var bt42 = (r27.bootstrap_ci95 && r27.bootstrap_ci95.m4_vs_m2) || {};
    var bt40 = (r27.bootstrap_ci95 && r27.bootstrap_ci95.m4_vs_m0) || {};
    var m2A = m2.ALL || {}, m4A = m4.ALL || {}, m4L = m4.LONG || {}, m4S = m4.SHORT || {};

    var kpi = el("div", "r14-cal-grid");
    [
      { title: "M2 · R26 Live Baseline", val: sgn(m2A.net_r, 2) + "R", sub: "N=" + (m2A.n || 0) + " · WR " + fmtFixed(m2A.wr, 2, "%") + " · Cal " + fmtFixed(m2A.calmar, 2, "") },
      { title: "M4 · Uji H3 OB Queue (SHADOW)", val: sgn(m4A.net_r, 2) + "R", sub: "N=" + (m4A.n || 0) + " · WR " + fmtFixed(m4A.wr, 2, "%") + " (L " + fmtFixed(m4L.wr, 1, "%") + " / S " + fmtFixed(m4S.wr, 1, "%") + ") · Cal " + fmtFixed(m4A.calmar, 2, "") },
      { title: "Bootstrap vs R26 / vs R22", val: sgn(bt42.delta_r, 2) + "R", sub: "p=" + fmtFixed(bt42.p_pos, 1, "%") + " vs R26 · " + sgn(bt40.delta_r, 2) + "R (p=" + fmtFixed(bt40.p_pos, 1, "%") + ") vs R22" },
      { title: "Audit Tab Tuning (OOS WF)", val: r27.tuning_audit ? fmtFixed(r27.tuning_audit.oos_tuned_wr, 1, "%") : "—", sub: r27.tuning_audit ? ("In-sample " + fmtFixed(r27.tuning_audit.is_tuned_wr, 1, "%") + " vs OOS " + fmtFixed(r27.tuning_audit.oos_raw_wr, 1, "%") + "→" + fmtFixed(r27.tuning_audit.oos_tuned_wr, 1, "%") + " (" + sgn(r27.tuning_audit.oos_tuned_net_r, 2) + "R)") : "21d walk-forward" }
    ].forEach(function (card) {
      var d = el("div", "r14-cal-card");
      d.appendChild(el("div", "r14-cal-lbl", card.title));
      d.appendChild(el("div", "r14-cal-val", card.val));
      d.appendChild(el("div", "r14-cal-sub", card.sub));
      kpi.appendChild(d);
    });
    sec.appendChild(kpi);

    var w1 = el("div", "bta-tbl-wrap r14-tbl-wrap"), t1 = el("table", "bta-tbl r14-tbl");
    var h1 = el("thead"), hr1 = el("tr");
    ["Varian", "Sisi", "N", "WR%", "Net R", "Stress 0.30%", "HO 30%", "WF", "P95 DD", "Calmar", "PF"].forEach(function (h) { hr1.appendChild(el("th", null, h)); });
    h1.appendChild(hr1); t1.appendChild(h1);
    var tb1 = el("tbody");
    [
      ["M0 · R22 Promoted", m0, false],
      ["M2 · R26 Live", m2, true],
      ["M4 · Uji H3 OB Queue (SHADOW · -7.26R)", m4, false]
    ].forEach(function (cfgR) {
      ["ALL", "LONG", "SHORT"].forEach(function (sd) {
        var v = cfgR[1][sd];
        if (!v) return;
        var tr = el("tr", cfgR[2] && sd === "ALL" ? "qk-row-live" : "");
        [
          cfgR[0], sd, String(v.n || 0), fmtFixed(v.wr, 2, "%"),
          sgn(v.net_r, 2) + "R", sgn(v.stress_r, 2) + "R", sgn(v.ho_net_r, 2) + "R",
          String(v.wf_pos_folds || 0) + "/5",
          fmtFixed(v.mc_p95_dd, 1, "R"), fmtFixed(v.calmar, 2, ""), fmtFixed(v.pf, 2, "")
        ].forEach(function (val, ci) {
          var cls = (ci >= 4 && ci <= 6) ? (String(val).indexOf("+") === 0 ? "pos" : (String(val).indexOf("-") === 0 ? "neg" : "")) : "";
          tr.appendChild(el("td", cls, val));
        });
        tb1.appendChild(tr);
      });
    });
    t1.appendChild(tb1); w1.appendChild(t1); sec.appendChild(w1);

    if (r27.notes && r27.notes.length) {
      var ul = el("div", "bta-tel-note");
      ul.textContent = r27.notes.join(" · ");
      sec.appendChild(ul);
    }
    host.appendChild(sec);
  }

  function renderR26Panel(host, ba) {
    var r26 = ba && ba.r26_study;
    if (!r26 || !r26.m2_r26_promoted || !r26.m0_r22_promoted) return;
    var sec = el("section", "bta-sec r26-panel r14-audit");
    sec.id = "bta-sec-r26";
    var hd = el("div", "bta-sec-h");
    hd.appendChild(el("h3", null, "R26 · Margin $20–$30, Exit LONG 12j→24j, wl2h@MTF_REV, Antrean 72j & S/R 1h"));
    hd.appendChild(el("span", "hint", (r26.window || "2026-10-20..2026-12-19") + " · Apples-to-apples vs R22 (N=837, 10k MC, COST_PO)"));
    sec.appendChild(hd);

    var m0 = r26.m0_r22_promoted || {}, m1 = r26.m1_r26_exit_only || {}, m2 = r26.m2_r26_promoted || {};
    var m0A = m0.ALL || {}, m1A = m1.ALL || {}, m2A = m2.ALL || {};
    var m0L = m0.LONG || {}, m2L = m2.LONG || {}, m2S = m2.SHORT || {};
    var bt2 = (r26.bootstrap_ci95 && r26.bootstrap_ci95.m2_vs_m0) || {};
    var cfg = r26.r26_config || {};

    var kpi = el("div", "r14-cal-grid");
    [
      { title: "V9 R22 Baseline (EXACT)", val: sgn(m0A.net_r, 2) + "R", sub: "N=" + (m0A.n || 0) + " · WR " + fmtFixed(m0A.wr, 2, "%") + " (L " + fmtFixed(m0L.wr, 1, "%") + " / S " + fmtFixed((m0.SHORT || {}).wr, 1, "%") + ") · Cal " + fmtFixed(m0A.calmar, 2, "") },
      { title: "V10 R26 Exit-Only (same 837)", val: sgn(m1A.net_r, 2) + "R", sub: "N=" + (m1A.n || 0) + " · WR " + fmtFixed(m1A.wr, 2, "%") + " · Δ " + sgn((m1A.net_r || 0) - (m0A.net_r || 0), 2) + "R · Cal " + fmtFixed(m1A.calmar, 2, "") },
      { title: "V10 R26 Live ● LIVE (+wl2h@REV)", val: sgn(m2A.net_r, 2) + "R", sub: "N=" + (m2A.n || 0) + " · WR " + fmtFixed(m2A.wr, 2, "%") + " (L " + fmtFixed(m2L.wr, 1, "%") + " / S " + fmtFixed(m2S.wr, 1, "%") + ") · Cal " + fmtFixed(m2A.calmar, 2, "") + " · p=" + fmtFixed(bt2.p_pos, 1, "%") },
      { title: "Margin · Antrean · S/R 1h", val: "$" + (cfg.margin_min_usd || 20) + "–$" + (cfg.margin_max_usd || 30), sub: "SL≥3% · Antrean " + Math.round((cfg.antre_pantau_menit || 4320) / 60) + "j · ⚡BRK·MSS LONG-only" }
    ].forEach(function (card) {
      var d = el("div", "r14-cal-card");
      d.appendChild(el("div", "r14-cal-lbl", card.title));
      d.appendChild(el("div", "r14-cal-val", card.val));
      d.appendChild(el("div", "r14-cal-sub", card.sub));
      kpi.appendChild(d);
    });
    sec.appendChild(kpi);

    // Table 1: Apples-to-Apples R22 vs R26 (ALL / LONG / SHORT)
    sec.appendChild(el("div", "r14-sub-h", "Perbandingan Apples-to-Apples: R22 (M0) vs R26 (M1 Exit-Only · M2 Live · M3 Ref)"));
    var w1 = el("div", "bta-tbl-wrap r14-tbl-wrap"), t1 = el("table", "bta-tbl r14-tbl");
    var h1 = el("thead"), hr1 = el("tr");
    ["Varian", "Sisi", "N", "WR%", "ΔWR", "Net R", "ΔNet R", "Stress 0.30%", "HO 30%", "WF", "P95 DD", "Calmar", "PF"].forEach(function (h) { hr1.appendChild(el("th", null, h)); });
    h1.appendChild(hr1); t1.appendChild(h1);
    var tb1 = el("tbody");
    [
      ["M0 · R22 Promoted (Baseline)", m0, m0, false],
      ["M1 · R22 + R26 Exit Only", m1, m0, false],
      ["M2 · R26 Live (+wl2h@REV + Exit)", m2, m0, true],
      ["M3 · Ref (+2/5 + wl2h + Exit)", r26.m3_r26_plus_2of5 || {}, m0, false]
    ].forEach(function (cfgR) {
      ["ALL", "LONG", "SHORT"].forEach(function (sd) {
        var v = cfgR[1][sd], b = cfgR[2][sd];
        if (!v) return;
        var tr = el("tr", cfgR[3] && sd === "ALL" ? "qk-row-live" : "");
        [
          cfgR[0], sd, String(v.n || 0), fmtFixed(v.wr, 2, "%"),
          sgn((v.wr || 0) - (b.wr || 0), 2) + "%",
          sgn(v.net_r, 2) + "R",
          sgn((v.net_r || 0) - (b.net_r || 0), 2) + "R",
          sgn(v.stress_r, 2) + "R", sgn(v.ho_net_r, 2) + "R",
          String(v.wf_pos_folds || 0) + "/5",
          fmtFixed(v.mc_p95_dd, 1, "R"), fmtFixed(v.calmar, 2, ""), fmtFixed(v.pf, 2, "")
        ].forEach(function (val, ci) {
          var cls = (ci === 4 || ci === 5 || ci === 6 || ci === 7 || ci === 8) ? (String(val).indexOf("+") === 0 ? "pos" : (String(val).indexOf("−") === 0 || String(val).indexOf("-") === 0 ? "neg" : "")) : "";
          tr.appendChild(el("td", cls, val));
        });
        tb1.appendChild(tr);
      });
    });
    t1.appendChild(tb1); w1.appendChild(t1); sec.appendChild(w1);

    // Table 2: Per-Engine R22 vs R26 (all 15 engine×side)
    var ec = r26.engine_comparison || [];
    if (ec.length) {
      sec.appendChild(el("div", "r14-sub-h", "Rincian Per Engine: R22 (M0) vs R26 (M2) — LONG & SHORT"));
      var w2 = el("div", "bta-tbl-wrap r14-tbl-wrap"), t2 = el("table", "bta-tbl r14-tbl");
      var h2 = el("thead"), hr2 = el("tr");
      ["Engine", "Sisi", "R22 N", "R22 WR", "R22 R", "R26 N", "R26 WR", "R26 R", "ΔWR", "ΔR"].forEach(function (h) { hr2.appendChild(el("th", null, h)); });
      h2.appendChild(hr2); t2.appendChild(h2);
      var tb2 = el("tbody");
      ec.forEach(function (e) {
        var tr = el("tr", e.delta_r > 0 ? "qk-row-best" : "");
        [
          String(e.engine || ""), String(e.dir || ""),
          String(e.r22_n || 0), fmtFixed(e.r22_wr, 1, "%"), sgn(e.r22_net_r, 2) + "R",
          String(e.r26_n || 0), fmtFixed(e.r26_wr, 1, "%"), sgn(e.r26_net_r, 2) + "R",
          sgn(e.delta_wr, 1) + "%", sgn(e.delta_r, 2) + "R"
        ].forEach(function (val, ci) {
          var cls = (ci === 8 || ci === 9) ? (String(val).indexOf("+") === 0 ? "pos" : (String(val).indexOf("−") === 0 || String(val).indexOf("-") === 0 ? "neg" : "")) : "";
          tr.appendChild(el("td", cls, val));
        });
        tb2.appendChild(tr);
      });
      t2.appendChild(tb2); w2.appendChild(t2); sec.appendChild(w2);
    }

    // Table 3: S/R 1h Breaker Signal-vs-Noise Audit
    var sra = r26.sr_audit || [];
    if (sra.length) {
      sec.appendChild(el("div", "r14-sub-h", "Audit S/R 1h & Breaker (Sinyal vs Noise pada 837 Trade R22)"));
      var w3 = el("div", "bta-tbl-wrap r14-tbl-wrap"), t3 = el("table", "bta-tbl r14-tbl");
      var h3 = el("thead"), hr3 = el("tr");
      ["Sisi", "Bucket S/R / Breaker", "N", "WR%", "Avg R", "Net R"].forEach(function (h) { hr3.appendChild(el("th", null, h)); });
      h3.appendChild(hr3); t3.appendChild(h3);
      var tb3 = el("tbody");
      sra.forEach(function (x) {
        var b = String(x.bucket || "");
        if (b !== "ALL" && b.indexOf("st:") !== 0 && b.indexOf("BRK_MSS:") !== 0 && b.indexOf("SWEEP:") !== 0 && b !== "score:3") return;
        var tr = el("tr", x.avg_r < 0 ? "qk-row-off" : (b === "st:DEKAT_SUP" && x.dir === "long") || (b === "st:DEKAT_RES" && x.dir === "short") ? "qk-row-best" : "");
        [String(x.dir || ""), b, String(x.n || 0), fmtFixed(x.wr, 1, "%"), sgn(x.avg_r, 3) + "R", sgn(x.net_r, 2) + "R"].forEach(function (val, ci) {
          var cls = (ci === 4 || ci === 5) ? (String(val).indexOf("+") === 0 ? "pos" : (String(val).indexOf("−") === 0 || String(val).indexOf("-") === 0 ? "neg" : "")) : "";
          tr.appendChild(el("td", cls, val));
        });
        tb3.appendChild(tr);
      });
      t3.appendChild(tb3); w3.appendChild(t3); sec.appendChild(w3);
    }
    host.appendChild(sec);
  }

  function renderR22Panel(host, ba) {
    var r22 = ba && ba.r22_study;
    if (!r22 || !r22.v9_r22_promoted) return;
    var sec = el("section", "bta-sec r22-panel r14-audit");
    sec.id = "bta-sec-r22";
    var hd = el("div", "bta-sec-h");
    hd.appendChild(el("h3", null, "R22 · SL-Integrity, Asymmetric Ranging Hold & Ex-pump_a1"));
    hd.appendChild(el("span", "hint", (r22.window || "2026-10-20..2026-12-19") + " · Promoted: " + String(r22.v9_r22_promoted.name || "—") + " · Jalur 2 pump_a1 DIHAPUS"));
    sec.appendChild(hd);

    var cBase = (r22.v8_r21_core_open && r22.v8_r21_core_open.ALL) || {};
    var cBaseL = (r22.v8_r21_core_open && r22.v8_r21_core_open.LONG) || {};
    var cBaseS = (r22.v8_r21_core_open && r22.v8_r21_core_open.SHORT) || {};
    var cFull = (r22.v8_r21_full && r22.v8_r21_full.norm && r22.v8_r21_full.norm.ALL) || {};
    var pAll = (r22.v9_r22_promoted.open_norm && r22.v9_r22_promoted.open_norm.ALL) || {};
    var pL = (r22.v9_r22_promoted.open_norm && r22.v9_r22_promoted.open_norm.LONG) || {};
    var pS = (r22.v9_r22_promoted.open_norm && r22.v9_r22_promoted.open_norm.SHORT) || {};
    var cr = r22.v8_r21_sl_crushed || {};
    var bt = r22.v9_r22_promoted.boot_vs_r21_core_open || {};

    var kpi = el("div", "r14-cal-grid");
    [
      { title: "V8 R21 Core (ex-pump_a1 · open)", val: sgn(cBase.net_r, 2) + "R", sub: "N=" + (cBase.n || 0) + " · WR " + fmtFixed(cBase.wr, 2, "%") + " (L " + fmtFixed(cBaseL.wr, 1, "%") + " / S " + fmtFixed(cBaseS.wr, 1, "%") + ") · Cal " + fmtFixed(cBase.calmar, 2, "") },
      { title: "V9 R22 Live ● LIVE (RS6 + E6L/T5S)", val: sgn(pAll.net_r, 2) + "R", sub: "N=" + (pAll.n || 0) + " · WR " + fmtFixed(pAll.wr, 2, "%") + " (L " + fmtFixed(pL.wr, 1, "%") + " / S " + fmtFixed(pS.wr, 1, "%") + ") · Cal " + fmtFixed(pAll.calmar, 2, "") + " · p=" + fmtFixed(bt.p_pos, 1, "%") },
      { title: "V8 R21 Full (incl. pump_a1 · parity)", val: sgn(cFull.net_r, 2) + "R", sub: "N=" + (cFull.n || 0) + " · WR " + fmtFixed(cFull.wr, 2, "%") + " · Jalur 2 dihapus permanen" },
      { title: "SL-Crushed 1.77% (Fixed-Notional)", val: sgn(cr.fixed_notional_pct_sum, 1) + "%", sub: "vs Core " + sgn(cr.core_fixed_notional_pct_sum, 1) + "% (penyebut R mengecoh)" }
    ].forEach(function (card) {
      var d = el("div", "r14-cal-card");
      d.appendChild(el("div", "r14-cal-lbl", card.title));
      d.appendChild(el("div", "r14-cal-val", card.val));
      d.appendChild(el("div", "r14-cal-sub", card.sub));
      kpi.appendChild(d);
    });
    sec.appendChild(kpi);

    // Dec 21-22 Live Forensic Replay Table
    var rep = r22.live_replay_dec22 || [];
    if (rep.length) {
      var hRep = el("div", "r14-sub-h", "Replay Forensik Live 21–22 Des (SL Terpangkas vs SL Struktural ≥3% · Exit R22)");
      sec.appendChild(hRep);
      var rw = el("div", "bta-tbl-wrap r14-tbl-wrap");
      var rt = el("table", "bta-tbl r14-tbl");
      var rh = el("thead"), rtr = el("tr");
      ["Waktu WIB", "Pair", "Kanal", "Aktual", "SL%", "SL Asli%", "MAE%", "MFE%", "Kini%", "3% R22 R", "BTC 4h", "CHOP14"].forEach(function (h) { rtr.appendChild(el("th", null, h)); });
      rh.appendChild(rtr); rt.appendChild(rh);
      var rtb = el("tbody");
      rep.forEach(function (x) {
        var tr = el("tr", x.sl_crushed ? "qk-row-warn" : "");
        [
          String(x.t_wib || ""),
          String(x.sym || ""),
          String(x.kanal || ""),
          String(x.act_hasil || "") + (x.act_r != null ? " " + sgn(x.act_r, 2) + "R" : ""),
          fmtFixed(x.sl_act_pct, 2, "%"),
          fmtFixed(x.sl_asli_pct, 2, "%"),
          fmtFixed(x.mae_pct, 2, "%"),
          fmtFixed(x.mfe_pct, 2, "%"),
          sgn(x.now_pct, 2) + "%",
          x.sim_3pct_r22_r != null ? sgn(x.sim_3pct_r22_r, 2) + "R" : "—",
          x.btc_4h != null ? sgn(x.btc_4h, 2) + "%" : "—",
          x.chop14 != null ? fmtFixed(x.chop14, 1, "") : "—"
        ].forEach(function (v, ci) {
          var cls = (ci === 8 || ci === 9) ? (String(v).indexOf("+") === 0 ? "pos" : String(v).indexOf("−") === 0 || String(v).indexOf("-") === 0 ? "neg" : "") : "";
          tr.appendChild(el("td", cls, v));
        });
        rtb.appendChild(tr);
      });
      rt.appendChild(rtb); rw.appendChild(rt); sec.appendChild(rw);
    }

    // Pillar 4B Dual-Winner Summary Table
    var p4b = r22.p4b_summary || [];
    if (p4b.length) {
      sec.appendChild(el("div", "r14-sub-h", "Ablasi Dual-Winner Asimetris (SHORT Ranging Hold × Trailing Tanpa BE Prematur × LONG 12j)"));
      var pw = el("div", "bta-tbl-wrap r14-tbl-wrap");
      var pt = el("table", "bta-tbl r14-tbl");
      var ph = el("thead"), ptr = el("tr");
      ["Kombinasi", "N", "ALL WR", "LONG WR / R", "SHORT WR / R", "Net R", "Stress 0.30%", "HO 30%", "WF", "Calmar", "Status"].forEach(function (h) { ptr.appendChild(el("th", null, h)); });
      ph.appendChild(ptr); pt.appendChild(ph);
      var ptb = el("tbody");
      p4b.forEach(function (row) {
        var a = (row.ev && row.ev.ALL) || {}, l = (row.ev && row.ev.LONG) || {}, s = (row.ev && row.ev.SHORT) || {};
        var isProm = row.name === r22.v9_r22_promoted.name;
        var tr = el("tr", isProm ? "qk-row-live" : (row.dual_winner ? "qk-row-best" : ""));
        [
          String(row.name || ""),
          String(a.n || 0),
          fmtFixed(a.wr, 2, "%"),
          fmtFixed(l.wr, 2, "%") + " / " + sgn(l.net_r, 1) + "R",
          fmtFixed(s.wr, 2, "%") + " / " + sgn(s.net_r, 1) + "R",
          sgn(a.net_r, 2) + "R",
          sgn(a.stress_r, 2) + "R",
          sgn(a.ho_net_r, 2) + "R",
          String(a.wf_pos_folds || 0) + "/5",
          fmtFixed(a.calmar, 2, ""),
          isProm ? "● AKTIF LIVE" : (row.dual_winner ? "★ DUAL WINNER" : "REF")
        ].forEach(function (v, ci) {
          tr.appendChild(el("td", ci === 10 && isProm ? "pos" : "", v));
        });
        ptb.appendChild(tr);
      });
      pt.appendChild(ptb); pw.appendChild(pt); sec.appendChild(pw);
    }
    host.appendChild(sec);
  }

  function renderR21Panel(host, ba) {
    var r21 = ba && ba.r21_study;
    if (!r21 || !Array.isArray(r21.ema921_ablation) || !r21.ema921_ablation.length) return;
    var sec = el("section", "bta-sec r21-panel r14-audit");
    sec.id = "bta-sec-r21";
    var hd = el("div", "bta-sec-h");
    hd.appendChild(el("h3", null, "R21 · Execution Unblock (5m EMA9/21 & Maker Slippage)"));
    hd.appendChild(el("span", "hint", (r21.window || "2026-10-20..2026-12-19") + " · Basis open identik · Promoted: " + String(r21.promoted_ema921 || "—")));
    sec.appendChild(hd);

    var slip = r21.slippage_tiers || [];
    var sFb = slip[0] || {};
    var sPo = slip[2] || {};
    var kpi = el("div", "r14-cal-grid");
    [
      { title: "Live Fallback 59.65 bps (0/3 maker)", val: sgn(sFb.norm_net_r, 2) + "R", sub: "WR " + fmtFixed(sFb.wr, 2, "%") + " · DD " + fmtFixed(sFb.norm_dd, 1, "R") + " · Calmar " + fmtFixed(sFb.calmar, 2, ""), cls: "" },
      { title: "Target Post-Only 75% (19.43 bps) ● LIVE", val: sgn(sPo.norm_net_r, 2) + "R", sub: "WR " + fmtFixed(sPo.wr, 2, "%") + " · Δ " + sgn(r21.slippage_delta_maker_vs_fallback_norm_r, 2) + "R · Calmar " + fmtFixed(sPo.calmar, 2, ""), cls: "qk-row-live" },
      { title: "LLM TIER S · btc_ict Dedup", val: "Advisory-Only", sub: "Veto -4.66R dihapus · konteks ~90k→~22k tok", cls: "qk-row-best" },
      { title: "REST Guard · Rank>150 Bypass", val: "Cap 1000 · ≥$20M", sub: "crash_analyst SQLite 0-REST · GTX 1.5bps/25s", cls: "qk-row-best" }
    ].forEach(function (c) {
      var box = el("div", "r14-cal-card " + c.cls);
      box.appendChild(el("span", "hint", c.title));
      box.appendChild(el("b", null, c.val));
      box.appendChild(el("small", "hint", c.sub));
      kpi.appendChild(box);
    });
    sec.appendChild(kpi);

    sec.appendChild(el("h4", "r14-subh", "Ablasi 5m EMA9/21 (G5) — Basis Open Identik"));
    var w1 = el("div", "bta-tbl-wrap r14-tbl-wrap");
    var t1 = el("table", "bta-tbl r14-tbl");
    var th1 = el("thead"), hr1 = el("tr");
    ["Varian", "N", "WR%", "Norm Net R", "ΔNorm R", "Stress", "Holdout", "WF", "DD", "Calmar", "Status"].forEach(function (h) { hr1.appendChild(el("th", null, h)); });
    th1.appendChild(hr1); t1.appendChild(th1);
    var tb1 = el("tbody");
    r21.ema921_ablation.forEach(function (row) {
      var isProm = row.name === r21.promoted_ema921;
      var tr = el("tr", isProm ? "qk-row-live" : "");
      [row.name, String(row.n || 0), fmtFixed(row.wr, 2, "%"), sgn(row.norm_net_r, 2) + "R", sgn(row.d_norm_r, 2) + "R", sgn(row.norm_stress_r, 2) + "R", sgn(row.norm_ho_r, 2) + "R", String(row.norm_wf || 0) + "/5", fmtFixed(row.norm_dd, 1, "R"), fmtFixed(row.calmar, 2, "")].forEach(function (v) {
        tr.appendChild(el("td", null, v));
      });
      var tdS = el("td");
      tdS.appendChild(el("span", isProm ? "qk-badge-live" : "qk-badge-kompas", isProm ? "\u25cf AKTIF LIVE" : "REFERENSI"));
      tr.appendChild(tdS);
      tb1.appendChild(tr);
    });
    t1.appendChild(tb1); w1.appendChild(t1); sec.appendChild(w1);

    sec.appendChild(el("h4", "r14-subh", "Sensitivitas Slippage Live vs LIMIT_GTX Book-Anchor"));
    var w2 = el("div", "bta-tbl-wrap r14-tbl-wrap");
    var t2 = el("table", "bta-tbl r14-tbl");
    var th2 = el("thead"), hr2 = el("tr");
    ["Tier Biaya", "Cost RT", "N", "WR%", "Norm Net R", "Raw Net R", "Holdout", "DD", "PF", "Calmar"].forEach(function (h) { hr2.appendChild(el("th", null, h)); });
    th2.appendChild(hr2); t2.appendChild(th2);
    var tb2 = el("tbody");
    slip.forEach(function (row) {
      var isTgt = String(row.tier || "").indexOf("post_only_75pct") === 0;
      var tr = el("tr", isTgt ? "qk-row-live" : "");
      [row.tier, fmtFixed(row.cost_bps, 2, " bps"), String(row.n || 0), fmtFixed(row.wr, 2, "%"), sgn(row.norm_net_r, 2) + "R", sgn(row.raw_net_r, 2) + "R", sgn(row.norm_ho_r, 2) + "R", fmtFixed(row.norm_dd, 1, "R"), fmtFixed(row.pf, 2, ""), fmtFixed(row.calmar, 2, "")].forEach(function (v) {
        tr.appendChild(el("td", null, v));
      });
      tb2.appendChild(tr);
    });
    t2.appendChild(tb2); w2.appendChild(t2); sec.appendChild(w2);
    host.appendChild(sec);
  }

  function renderR20Panel(host, ba) {
    var r20 = ba && ba.r20_study;
    if (!r20 || !Array.isArray(r20.usdtd_mtf) || !r20.usdtd_mtf.length) return;
    var sec = el("section", "bta-sec r20-panel r14-audit");
    sec.id = "bta-sec-r20";
    var hd = el("div", "bta-sec-h");
    hd.appendChild(el("h3", null, "R20 · Ablasi Tahap 2, Tier Sizing & USDT.D MTF (5m–1d)"));
    hd.appendChild(el("span", "hint", (r20.window || "2026-10-20..2026-12-19") + " · 0-REST · Rust PSIM + smc-mtf 5 TF"));
    sec.appendChild(hd);

    // 1) KPI Comparison Cards: V6 Pre-R20 -> V6 -> V7 R20 Live
    var b0 = r20.v6_baseline || {};
    var pre = (r20.v6_live_with_b1b3b4 && r20.v6_live_with_b1b3b4.all) || {};
    var preCal = (r20.v6_live_with_b1b3b4 && r20.v6_live_with_b1b3b4.calmar) || 0;
    var v7 = r20.v7_r20_live || {};
    var v7n = v7.norm || {};
    var v7r = v7.raw || {};
    var kpiGrid = el("div", "r14-cal-grid");
    [
      {
        title: "V6 Pre-R20 (B1/B3/B4 aktif)",
        val: (pre.n ? String(pre.n) + " tr · " + fmtFixed(pre.wr, 2, "%") : "—"),
        sub: "Net " + sgn(pre.net_r, 2) + "R · HO " + sgn(pre.ho_net_r, 2) + "R · Calmar " + fmtFixed(preCal, 2, ""),
        cls: ""
      },
      {
        title: "V6 · R19 Baseline (E10)",
        val: String(b0.n || 0) + " tr · " + fmtFixed(b0.wr, 2, "%"),
        sub: "Net " + sgn(b0.net_r, 2) + "R · HO " + sgn(b0.ho_net_r, 2) + "R · Calmar " + fmtFixed(b0.calmar, 2, ""),
        cls: ""
      },
      {
        title: "V7 · R20 Live (Normalized) ● LIVE",
        val: String(v7n.n || 0) + " tr · " + fmtFixed(v7n.wr, 2, "%"),
        sub: "Norm " + sgn(v7n.net_r, 2) + "R · Stress " + sgn(v7n.stress_r, 2) + "R · HO " + sgn(v7n.ho_net_r, 2) + "R · DD " + fmtFixed(v7n.mc_p95_dd, 1, "R") + " · Calmar " + fmtFixed(v7.calmar, 2, ""),
        cls: "qk-row-live"
      },
      {
        title: "V7 · R20 Live (Raw mean_w " + fmtFixed(v7.mean_w, 3, "") + ")",
        val: sgn(v7r.net_r, 2) + "R",
        sub: "HO " + sgn(v7r.ho_net_r, 2) + "R · DD " + fmtFixed(v7r.mc_p95_dd, 1, "R") + " · Boot vs V6 p=" + fmtFixed((v7.boot_vs_v6 && v7.boot_vs_v6.p_pos) || 0, 1, "%"),
        cls: "qk-row-best"
      }
    ].forEach(function (c) {
      var box = el("div", "r14-cal-card " + c.cls);
      box.appendChild(el("span", "hint", c.title));
      box.appendChild(el("b", null, c.val));
      box.appendChild(el("small", "hint", c.sub));
      kpiGrid.appendChild(box);
    });
    sec.appendChild(kpiGrid);

    // 2) Batch-2 Gate Ablation (B1-B5)
    var gb2 = r20.gates_b2 || {};
    var bRows = [
      ["B1 · ema21_arah (15m)", gb2.B1_ema21_blocked_all, "● DIBUKA LIVE", true, "Wait 120–240m memangkas +16.0R→+8.4R"],
      ["B2 · rs4h_pump (>2% SHORT)", gb2.B2_rs4h_blocked_2pct, "TETAP KETAT", false, "Blokir rugi −1.03R; wait240 → +2.62R"],
      ["B3 · ob_long_micro_tunggu", gb2.B3_ob_micro_blocked, "● DIBUKA LIVE", true, "Diblokir WR 64.9% (+24.9R) vs lolos 52.5%"],
      ["B4 · quant_long_spread_z (+0.5)", gb2.B4_quant_z_blocked_05, "● DIBUKA LIVE", true, "Diblokir 234 LONG WR 59.0% (+69.2R, HO +57.2R)"],
      ["B5 · pd_zone (1h P/D + VWAP)", gb2.B5_pd_zone_blocked_long, "TETAP KETAT", false, "Lolos +0.462R/tr vs diblokir +0.161R/tr"]
    ];
    sec.appendChild(el("h4", "r14-subh", "Pilar 1 — Ablasi Gerbang Antrean Tahap 2 (B1–B5)"));
    var bWrap = el("div", "bta-tbl-wrap r14-tbl-wrap");
    var bTbl = el("table", "bta-tbl r14-tbl");
    var bTh = el("thead"), bHr = el("tr");
    ["Gerbang", "N", "WR%", "Net R", "Stress", "Holdout", "WF", "Keputusan", "Catatan"].forEach(function (h) { bHr.appendChild(el("th", null, h)); });
    bTh.appendChild(bHr); bTbl.appendChild(bTh);
    var bTb = el("tbody");
    bRows.forEach(function (gr) {
      var st = gr[1] || {};
      var tr = el("tr", gr[3] ? "qk-row-live" : "");
      [gr[0], String(st.n || 0), fmtFixed(st.wr, 2, "%"), sgn(st.net_r, 2) + "R", sgn(st.stress_r, 2) + "R", sgn(st.ho_net_r, 2) + "R", String(st.wf_pos_folds || 0) + "/5"].forEach(function (v, ci) {
        var cls = (ci >= 3 && ci <= 5) ? (String(v).indexOf("+") === 0 ? "pos" : String(v).indexOf("−") === 0 ? "neg" : "") : "";
        tr.appendChild(el("td", cls, v));
      });
      var tdK = el("td");
      tdK.appendChild(el("span", gr[3] ? "qk-badge-live" : "qk-badge-kompas", gr[2]));
      tr.appendChild(tdK);
      tr.appendChild(el("td", null, gr[4]));
      bTb.appendChild(tr);
    });
    bTbl.appendChild(bTb); bWrap.appendChild(bTbl); sec.appendChild(bWrap);

    // 3) Dynamic Tier Sizing (S0-S3) & Hybrid Exit (H0-H7)
    sec.appendChild(el("h4", "r14-subh", "Pilar 2 & 3 — Dynamic Tier Sizing (S0–S3) & Hybrid Exit (H0–H7)"));
    var sWrap = el("div", "bta-tbl-wrap r14-tbl-wrap");
    var sTbl = el("table", "bta-tbl r14-tbl");
    var sTh = el("thead"), sHr = el("tr");
    ["Sizing / Mode", "Mean W", "Raw Net R", "Norm Net R", "ΔNorm R", "Norm HO", "WF", "DD", "Calmar", "Boot p>0", "Status"].forEach(function (h) { sHr.appendChild(el("th", null, h)); });
    sTh.appendChild(sHr); sTbl.appendChild(sTh);
    var sTb = el("tbody");
    (r20.sizing || []).forEach(function (s) {
      var isLiveS = s.name === "S1_tier_mild";
      var tr = el("tr", isLiveS ? "qk-row-live" : "");
      [
        s.name, fmtFixed(s.mean_w, 3, ""), sgn(s.raw_net_r, 2) + "R", sgn(s.norm_net_r, 2) + "R",
        sgn(s.d_norm_r, 2) + "R", sgn(s.norm_ho_r, 2) + "R", String(s.norm_wf || 0) + "/5",
        fmtFixed(s.norm_dd, 1, "R"), fmtFixed(s.calmar, 2, ""), fmtFixed((s.boot && s.boot.p_pos) || 0, 1, "%")
      ].forEach(function (v, ci) {
        var cls = (ci >= 2 && ci <= 5) ? (String(v).indexOf("+") === 0 ? "pos" : String(v).indexOf("−") === 0 ? "neg" : "") : "";
        tr.appendChild(el("td", cls, v));
      });
      var tdS = el("td");
      tdS.appendChild(el("span", isLiveS ? "qk-badge-live" : "qk-badge-kompas", isLiveS ? "\u25cf AKTIF LIVE" : (s.name === "S0_flat" ? "BASELINE" : "REFERENSI")));
      tr.appendChild(tdS);
      sTb.appendChild(tr);
    });
    sTbl.appendChild(sTb); sWrap.appendChild(sTbl); sec.appendChild(sWrap);

    var hWrap = el("div", "bta-tbl-wrap r14-tbl-wrap");
    var hTbl = el("table", "bta-tbl r14-tbl");
    var hTh = el("thead"), hHr = el("tr");
    ["Hybrid Exit", "WR%", "ΔWR", "Net R", "ΔNet R", "Stress", "Holdout", "WF", "DD", "Calmar", "Status"].forEach(function (h) { hHr.appendChild(el("th", null, h)); });
    hTh.appendChild(hHr); hTbl.appendChild(hTh);
    var hTb = el("tbody");
    (r20.hybrid_exits || []).forEach(function (h) {
      var isLiveH = h.name === "H0_E10_base";
      var tr = el("tr", isLiveH ? "qk-row-live" : "");
      [
        h.name, fmtFixed(h.wr, 2, "%"), sgn(h.d_wr, 2) + "%", sgn(h.net_r, 2) + "R",
        sgn(h.d_net_r, 2) + "R", sgn(h.stress_r, 2) + "R", sgn(h.ho_net_r, 2) + "R",
        String(h.wf_pos_folds || 0) + "/5", fmtFixed(h.mc_p95_dd, 1, "R"), fmtFixed(h.calmar, 2, "")
      ].forEach(function (v, ci) {
        var cls = (ci >= 2 && ci <= 6) ? (String(v).indexOf("+") === 0 ? "pos" : String(v).indexOf("−") === 0 ? "neg" : "") : "";
        tr.appendChild(el("td", cls, v));
      });
      var tdH = el("td");
      tdH.appendChild(el("span", isLiveH ? "qk-badge-live" : "qk-badge-kompas", isLiveH ? "\u25cf AKTIF LIVE" : (h.name === "H0_E2_pure" ? "1-SWITCH WR" : "KALAH E10")));
      tr.appendChild(tdH);
      hTb.appendChild(tr);
    });
    hTbl.appendChild(hTb); hWrap.appendChild(hTbl); sec.appendChild(hWrap);

    // 4) USDT.D Multi-Timeframe (5m/15m/1h/4h/1d + Real CoinGecko)
    sec.appendChild(el("h4", "r14-subh", "Pilar 4 — USDT.D Multi-Timeframe (5m, 15m, 1h, 4h, 1d + Real CoinGecko)"));
    var uWrap = el("div", "bta-tbl-wrap r14-tbl-wrap");
    var uTbl = el("table", "bta-tbl r14-tbl r20-usdtd-tbl");
    var uTh = el("thead"), uHr = el("tr");
    ["Signal USDT.D", "Cov%", "BTC 1h", "BTC 4h", "BTC 12h", "BTC 24h", "Alt 12h", "HO BTC12", "Gate Kept R", "Blk R", "Soft R", "Calmar", "Status"].forEach(function (h) { uHr.appendChild(el("th", null, h)); });
    uTh.appendChild(uHr); uTbl.appendChild(uTh);
    var uTb = el("tbody");
    r20.usdtd_mtf.forEach(function (u) {
      var sn = String(u.signal || "");
      var isSoftLive = sn === "MTF_htf_1h_4h_1d";
      var isBest1d = sn === "tf_1d" || sn === "real_1d";
      var isHardLive = sn === "MTF_cur_5m_trig";
      var tr = el("tr", isSoftLive ? "qk-row-live" : isBest1d ? "qk-row-best" : "");
      [
        sn,
        fmtFixed(u.cov_pct, 1, "%"),
        u.btc_1h != null ? fmtFixed(u.btc_1h, 1, "%") : "—",
        u.btc_4h != null ? fmtFixed(u.btc_4h, 1, "%") : "—",
        u.btc_12h != null ? fmtFixed(u.btc_12h, 1, "%") : "—",
        u.btc_24h != null ? fmtFixed(u.btc_24h, 1, "%") : "—",
        u.alt_12h != null ? fmtFixed(u.alt_12h, 1, "%") : "—",
        u.ho_btc_12h != null ? fmtFixed(u.ho_btc_12h, 1, "%") : "—",
        sgn(u.gate_kept_r, 1) + "R",
        sgn(u.gate_blk_r, 1) + "R",
        sgn(u.soft_net_r, 1) + "R",
        fmtFixed(u.soft_calmar, 2, "")
      ].forEach(function (v, ci) {
        var cls = (ci === 8 || ci === 9 || ci === 10) ? (String(v).indexOf("+") === 0 ? "pos" : String(v).indexOf("−") === 0 ? "neg" : "") : "";
        tr.appendChild(el("td", cls, v));
      });
      var tdU = el("td");
      var bw = el("span", "qk-badges");
      if (isSoftLive) bw.appendChild(el("span", "qk-badge-live", "\u25cf SOFT SIZING LIVE"));
      else if (isHardLive) bw.appendChild(el("span", "qk-badge-live", "\u25cf HARD VETO LIVE"));
      if (isBest1d) bw.appendChild(el("span", "qk-badge-best", "\u2605 ARAH MAKRO #1"));
      if (!isSoftLive && !isHardLive && !isBest1d) bw.appendChild(el("span", "qk-badge-kompas", "BENCHMARK"));
      tdU.appendChild(bw); tr.appendChild(tdU);
      uTb.appendChild(tr);
    });
    uTbl.appendChild(uTb); uWrap.appendChild(uTbl); sec.appendChild(uWrap);
    host.appendChild(sec);
  }

  function renderR19Panel(host, ba) {
    var r19 = ba && ba.r19_study;
    if (!r19 || !Array.isArray(r19.exits) || !r19.exits.length) return;
    var lm = (ba && ba.live_engine_map) || {};
    var sec = el("section", "bta-sec r19-panel r14-audit");
    sec.id = "bta-sec-r19";
    var hd = el("div", "bta-sec-h");
    hd.appendChild(el("h3", null, "R18+R19 · Ablasi Gerbang Antrean, Turnamen 11 Strategi Exit & Audit 15 Engine"));
    hd.appendChild(el("span", "hint",
      (r19.window || "2026-10-20..2026-12-19") + " · Cohort V6 n=" + String(r19.v6_cohort_n || 0)
      + " · Rust PSIM SL-First + 10k MC + 5-Fold WF"));
    sec.appendChild(hd);

    // 1) Interactive Exit Mode Preview Toggle (E10 Max Net R vs E2 High-WR 30/30/40)
    var p3040Live = !!lm.partial_30_30_40_on;
    var activePreset = p3040Live ? "E2" : "E10";
    var modeBanner = el("div", "r14-cal-grid");
    var modeDetail = el("p", "r14-cli-hint");
    function paintModeBanner() {
      modeBanner.textContent = "";
      [
        {
          id: "E10",
          title: "Mode Max Net R · E10 Asym Best",
          stat: "+410.15R · WR 58.40% · Stress +370.65R · PF 2.37",
          note: "LONG Sweep-SL 30% (MFE ≥0.45R → −0.70R) + BE +0.8R + Trail 1.0R; SHORT Trail 1.0R; PARTIAL_TP=0",
          env: "QKUK_AT_PARTIAL_30_30_40_ON=0",
          isLive: !p3040Live
        },
        {
          id: "E2",
          title: "Mode High-WR · E2 30/30/40",
          stat: "WR 70.38% · SHORT 74.17% · DD 10.7R · Net +321.44R",
          note: "TP1 30%@+0.8R→BE · TP2 30%@+1.5R→+0.5R · 40% runner trail 0.8R (1-switch preset)",
          env: "QKUK_AT_PARTIAL_30_30_40_ON=1",
          isLive: p3040Live
        }
      ].forEach(function (cfg) {
        var card = el("button", "r14-filt-btn r19-mode-card" + (activePreset === cfg.id ? " on" : ""));
        card.type = "button";
        card.setAttribute("data-r19-mode", cfg.id);
        card.style.textAlign = "left";
        card.style.display = "flex";
        card.style.flexDirection = "column";
        card.style.gap = "4px";
        card.style.padding = "10px 12px";
        var topR = el("span", "qk-badges");
        topR.appendChild(el("b", null, cfg.title));
        if (cfg.isLive) topR.appendChild(el("span", "qk-badge-live", "\u25cf AKTIF LIVE"));
        topR.appendChild(el("span", "qk-badge-best", cfg.id === "E10" ? "\u2605 MAX NET R" : "\u2605 MAX WR 70.4%"));
        card.appendChild(topR);
        card.appendChild(el("span", null, cfg.stat));
        card.appendChild(el("small", "hint", cfg.note));
        card.onclick = function () {
          activePreset = cfg.id;
          paintModeBanner();
          modeDetail.textContent = "Preview preset " + cfg.id + " · switch .env: " + cfg.env
            + " (tidak mengubah file .env otomatis — audit read-only).";
        };
        modeBanner.appendChild(card);
      });
    }
    paintModeBanner();
    modeDetail.textContent = "Switch aktif live di .env: "
      + (p3040Live ? "QKUK_AT_PARTIAL_30_30_40_ON=1 (E2 High-WR)" : "QKUK_AT_PARTIAL_30_30_40_ON=0 (E10 Max Net R · +410.15R)");
    sec.appendChild(modeBanner);
    sec.appendChild(modeDetail);

    // 2) Gate Ablation Highlights (R19 G1-G5)
    var gates = r19.gates || {};
    var gateRows = [
      ["G4 · pd15m Fib 0.5 DIMATIKAN", gates.G4_pd15m_missed_at_t0, "PROMOTE LIVE (PD_RETEST15M=0)", true, "269 winner WR 73.23% / +188.91R diselamatkan (+137.10R total)"],
      ["G2 · EMA50 2/3 (avail=3 TF)", gates.G2_DELTA_2of3_all, "PROMOTE LIVE (PROP_3TF=1)", true, "Perbaiki bug DOGE ob4h 2/3 TF (WF 5/5)"],
      ["G5 · 5m EMA9/21 TTL 240m", gates.G5_ema5m_w240_waited, "TTL 240 MNT (G5)", true, "Potong antrean basi 19j → maks 4j"],
      ["G1 · Gerbang Arah hanya LONG", gates.G1_BLOCKED_br75_all, "TETAP KETAT (HO −3.44R)", false, "Holdout negatif; tetap lindungi short-squeeze"],
      ["G3 · Pump72h ≥ 30% Non-A1", gates.G3_DELTA_pump_30_45, "TETAP KETAT (WR 34.8%)", false, "smc7 short Pump≥30% −5.07R; jangan dilonggarkan"]
    ];
    sec.appendChild(el("h4", "r14-subh", "R19 Ablasi 5 Gerbang Antrean"));
    var gWrap = el("div", "bta-tbl-wrap r14-tbl-wrap");
    var gTbl = el("table", "bta-tbl r14-tbl");
    var gTh = el("thead"), gHr = el("tr");
    ["Gerbang", "N", "WR%", "Net R", "Stress 0.30%", "Holdout 30%", "WF", "Keputusan", "Catatan"].forEach(function (h) {
      gHr.appendChild(el("th", null, h));
    });
    gTh.appendChild(gHr); gTbl.appendChild(gTh);
    var gTb = el("tbody");
    gateRows.forEach(function (gr) {
      var st = gr[1] || {};
      var tr = el("tr", gr[3] ? "qk-row-live" : "");
      [
        gr[0],
        String(st.n || 0),
        fmtFixed(st.wr, 2, "%"),
        sgn(st.net_r, 2) + "R",
        sgn(st.stress_r, 2) + "R",
        sgn(st.ho_net_r, 2) + "R",
        String(st.wf_pos_folds || 0) + "/5"
      ].forEach(function (v, ci) {
        var cls = (ci >= 3 && ci <= 5) ? (String(v).indexOf("+") === 0 ? "pos" : String(v).indexOf("−") === 0 ? "neg" : "") : "";
        tr.appendChild(el("td", cls, v));
      });
      var tdK = el("td");
      tdK.appendChild(el("span", gr[3] ? "qk-badge-live" : "qk-badge-off", gr[2]));
      tr.appendChild(tdK);
      tr.appendChild(el("td", null, gr[4]));
      gTb.appendChild(tr);
    });
    gTbl.appendChild(gTb); gWrap.appendChild(gTbl); sec.appendChild(gWrap);

    // 3) 11-Strategy Exit Tournament Table
    sec.appendChild(el("h4", "r14-subh", "Turnamen 11 Strategi Exit (Rust PSIM SL-First · E0–E10)"));
    var exSide = "ALL";
    var exBar = el("div", "r14-filt-bar");
    var exWrap = el("div", "bta-tbl-wrap r14-tbl-wrap");
    function drawExTable() {
      exWrap.textContent = "";
      var rows = r19.exits.filter(function (x) { return String(x.side || "ALL").toUpperCase() === exSide; });
      var tbl = el("table", "bta-tbl r14-tbl r19-exit-tbl");
      var thd = el("thead"), hr = el("tr");
      ["Strategi Exit", "N", "WR%", "ΔWR", "Net R", "ΔNet R", "Stress", "Holdout", "WF", "P95 DD", "PF", "Status"].forEach(function (h) {
        hr.appendChild(el("th", null, h));
      });
      thd.appendChild(hr); tbl.appendChild(thd);
      var tb = el("tbody");
      rows.forEach(function (x) {
        var nm = String(x.exit || "");
        var isE10 = nm === "E10_asym_best";
        var isE2 = nm === "E2_30_30_40_08_15";
        var isE1 = nm === "E1_cur_partial_2r_4r";
        var tr = el("tr", (isE10 && !p3040Live) || (isE2 && p3040Live) ? "qk-row-live" : isE2 ? "qk-row-best" : isE1 ? "qk-row-off" : "");
        [
          nm,
          String(x.n || 0),
          fmtFixed(x.wr, 2, "%"),
          sgn(x.d_wr, 2) + "%",
          sgn(x.net_r, 2) + "R",
          sgn(x.d_net_r, 2) + "R",
          sgn(x.stress_r, 2) + "R",
          sgn(x.ho_net_r, 2) + "R",
          String(x.wf_pos_folds || 0) + "/5",
          fmtFixed(x.mc_p95_dd, 1, "R"),
          fmtFixed(x.pf, 2, "")
        ].forEach(function (v, ci) {
          var cls = (ci >= 3 && ci <= 7) ? (String(v).indexOf("+") === 0 ? "pos" : String(v).indexOf("−") === 0 ? "neg" : "") : "";
          tr.appendChild(el("td", cls, v));
        });
        var tdS = el("td");
        var bw = el("span", "qk-badges");
        if (isE10) {
          if (!p3040Live) bw.appendChild(el("span", "qk-badge-live", "\u25cf AKTIF LIVE"));
          bw.appendChild(el("span", "qk-badge-best", "\u2605 MAX NET R"));
        } else if (isE2) {
          if (p3040Live) bw.appendChild(el("span", "qk-badge-live", "\u25cf AKTIF LIVE"));
          bw.appendChild(el("span", "qk-badge-best", "\u2605 MAX WR 70.4%"));
        } else if (isE1) {
          bw.appendChild(el("span", "qk-badge-off", "NONAKTIF (−13.7R)"));
        } else {
          bw.appendChild(el("span", "qk-badge-kompas", "BENCHMARK"));
        }
        tdS.appendChild(bw); tr.appendChild(tdS);
        tb.appendChild(tr);
      });
      tbl.appendChild(tb); exWrap.appendChild(tbl);
    }
    [["ALL", "Semua (ALL)"], ["LONG", "LONG"], ["SHORT", "SHORT"]].forEach(function (sp) {
      var b = el("button", "r14-filt-btn" + (exSide === sp[0] ? " on" : ""), sp[1]);
      b.type = "button";
      b.onclick = function () {
        exSide = sp[0];
        Array.prototype.forEach.call(exBar.children, function (c) { c.classList.toggle("on", c === b); });
        drawExTable();
      };
      exBar.appendChild(b);
    });
    sec.appendChild(exBar);
    sec.appendChild(exWrap);
    drawExTable();

    // 4) Full 15 Active Engines Audit under E10_asym_best
    if (Array.isArray(r19.engines) && r19.engines.length) {
      sec.appendChild(el("h4", "r14-subh", "Audit 15 Engine Aktif (E0 vs E10 Asym Best)"));
      var eWrap = el("div", "bta-tbl-wrap r14-tbl-wrap");
      var eTbl = el("table", "bta-tbl r14-tbl");
      var eTh = el("thead"), eHr = el("tr");
      ["Engine", "Sisi", "N", "E0 WR%", "E0 Net R", "E10 WR%", "E10 Net R", "E10 Stress", "ΔNet R"].forEach(function (h) {
        eHr.appendChild(el("th", null, h));
      });
      eTh.appendChild(eHr); eTbl.appendChild(eTh);
      var eTb = el("tbody");
      r19.engines.forEach(function (en) {
        var tr = el("tr", (num(en.e10_sr) || 0) > 0 ? "qk-row-live" : "");
        [
          String(en.engine || ""),
          String(en.dir || "").toUpperCase(),
          String(en.n || 0),
          fmtFixed(en.e0_wr, 1, "%"),
          sgn(en.e0_net_r, 2) + "R",
          fmtFixed(en.e10_wr, 1, "%"),
          sgn(en.e10_net_r, 2) + "R",
          sgn(en.e10_sr, 2) + "R",
          sgn(en.d_net_r, 2) + "R"
        ].forEach(function (v, ci) {
          var cls = (ci === 4 || ci === 6 || ci === 7 || ci === 8) ? (String(v).indexOf("+") === 0 ? "pos" : String(v).indexOf("−") === 0 ? "neg" : "") : "";
          tr.appendChild(el("td", cls, v));
        });
        eTb.appendChild(tr);
      });
      eTbl.appendChild(eTb); eWrap.appendChild(eTbl); sec.appendChild(eWrap);
    }

    host.appendChild(sec);
  }

  function renderR15ValidationPanel(host, ba) {
    var r15 = ba && ba.r15_validation;
    if (!r15 || !Array.isArray(r15.ranked_by_wr) || !r15.ranked_by_wr.length) return;
    var sec = el("section", "bta-sec r15-valid r14-audit");
    sec.id = "bta-sec-r15";
    var hd = el("div", "bta-sec-h");
    hd.appendChild(el("h3", null, "Validasi Live-Fidelity R15 · Walk-Forward, Holdout 70/30 & Monte Carlo 10k"));
    hd.appendChild(el("span", "hint", (r15.asof || "—") + " · LONG 8j · SHORT 24j trail · Pump 72j · slip live 47.7 bps"));
    sec.appendChild(hd);

    // 1. SMC 7-Stage Composition Audit Table
    var lmap15 = (ba && ba.live_engine_map && ba.live_engine_map.engines) || {};
    if (Array.isArray(r15.smc7_composition) && r15.smc7_composition.length) {
      sec.appendChild(el("h4", "r14-subh", "Winrate Komposisi SMC 7-Tahap (Urutan Baku) di Live-Fidelity"));
      var cWrap = el("div", "bta-tbl-wrap r14-tbl-wrap");
      var ct = el("table", "bta-tbl r14-tbl");
      var ch = el("thead"), chr = el("tr");
      ["Komposisi", "N", "WR%", "Net R", "Stress 0.30%", "Live-Slip R", "Holdout 30%", "WF", "MC P(>0)", "P95 DD", "Status Live"].forEach(function (h) {
        chr.appendChild(el("th", null, h));
      });
      ch.appendChild(chr); ct.appendChild(ch);
      var cb = el("tbody");
      r15.smc7_composition.forEach(function (x) {
        var lbl = String(x.label || x.key || "");
        var isSmcLBest = lbl.indexOf("smc_sweep LONG") === 0 && lbl.indexOf("12h") >= 0;
        var isSmcSHarn = lbl.indexOf("smc_sweep SHORT") === 0 && (lbl.indexOf("USDT.D") >= 0 || lbl.indexOf("OB>BSL") >= 0);
        var is21Live = lbl.indexOf("21 Engine") === 0 && lbl.indexOf("EMA50") >= 0;
        var is21Harn = lbl.indexOf("21 Engine SHORT · SMC7") === 0;
        var rCls = (isSmcLBest || is21Live) ? "qk-row-live" : "";
        var tr = el("tr", rCls);
        [
          lbl,
          String(x.n || 0),
          x.wr != null ? fmtFixed(x.wr, 1, "%") : "—",
          sgn(x.net_r, 2) + "R",
          sgn(x.stress_r, 2) + "R",
          sgn(x.live_slip_r, 2) + "R",
          sgn(x.ho_net_r, 2) + "R",
          String(x.wf_pos_folds || 0) + "/5",
          fmtFixed(x.mc_prob_pos || 0, 1, "%"),
          fmtFixed(x.mc_p95_dd || 0, 1, "R")
        ].forEach(function (v, ci) {
          var cls = (ci === 3 || ci === 4 || ci === 6) ? (String(v).indexOf("+") === 0 ? "pos" : String(v).indexOf("−") === 0 ? "neg" : "") : "";
          tr.appendChild(el("td", cls, v));
        });
        var tdL = el("td");
        if (isSmcLBest) tdL.appendChild(makeLiveBadge("LIVE", true, "Aktif live time-exit 12j 2R"));
        else if (is21Live) tdL.appendChild(makeLiveBadge("LIVE", false, "Gate inti R13/R14 aktif"));
        else if (isSmcSHarn || is21Harn) tdL.appendChild(makeLiveBadge("HARNESS", false, "Disaring ketat Agent Harness"));
        else tdL.appendChild(el("span", "qk-badge-kompas", "REFERENSI"));
        tr.appendChild(tdL);
        cb.appendChild(tr);
      });
      ct.appendChild(cb); cWrap.appendChild(ct); sec.appendChild(cWrap);
    }

    // 2. Ranked Engine Table (Highest WR -> Worst OR Tier S->C)
    sec.appendChild(el("h4", "r14-subh", "Peringkat Semua Engine (Winrate Tertinggi → Terburuk · N≥10 Didahulukan)"));
    var sortMode = "wr";
    var tierFilter = "ALL";
    var bar = el("div", "r14-filt-bar");
    var wrap = el("div", "bta-tbl-wrap r14-tbl-wrap");
    function draw() {
      wrap.textContent = "";
      var src = r15.ranked_by_wr.slice();
      if (sortMode === "tier") {
        var orderMap = Object.create(null);
        (r15.ranked_by_edge || []).forEach(function (k, i) { orderMap[k] = i; });
        src.sort(function (a, b) {
          var ka = a.engine + "|" + a.side, kb = b.engine + "|" + b.side;
          return (orderMap[ka] != null ? orderMap[ka] : 999) - (orderMap[kb] != null ? orderMap[kb] : 999);
        });
      }
      if (tierFilter === "LIVE_NOW") {
        src = src.filter(function (x) {
          var li = lmap15[String(x.engine || "").toLowerCase() + "|" + String(x.side || "").toLowerCase()] || {};
          return li.status === "LIVE" || li.status === "HARNESS";
        });
      } else if (tierFilter !== "ALL") {
        src = src.filter(function (x) { return String(x.tier || "") === tierFilter; });
      }
      var tbl = el("table", "bta-tbl r14-tbl");
      var th = el("thead"), hr = el("tr");
      ["#", "Engine", "Sisi", "Horizon", "N", "WR%", "Net R", "Stress", "Holdout", "WF", "MC P(>0)", "P95 DD", "Live N/WR/R", "Tier", "Live"].forEach(function (h) {
        hr.appendChild(el("th", null, h));
      });
      th.appendChild(hr); tbl.appendChild(th);
      var tb = el("tbody");
      src.forEach(function (x, i) {
        var key = String(x.engine || "").toLowerCase() + "|" + String(x.side || "").toLowerCase();
        var li = lmap15[key] || {};
        var rCls = (li.status === "LIVE" || li.status === "HARNESS") ? "qk-row-live"
                 : (li.status === "DIMATIKAN" || li.status === "SHADOW") ? "qk-row-off" : "";
        var tr = el("tr", rCls);
        var tStr = String(x.tier || "TIER B");
        var tCls = tStr === "TIER S" ? "pos" : tStr === "TIER A" ? "pos" : tStr === "TIER C" ? "neg" : "warn";
        var lvTxt = (x.live_n || 0) > 0 ? (x.live_n + "/" + (x.live_wr != null ? Math.round(x.live_wr) + "%" : "—") + "/" + sgn(x.live_net_r, 2) + "R") : "0/—";
        [
          String(sortMode === "wr" ? (x.rank_wr || i + 1) : (i + 1)),
          String(x.engine || "").toUpperCase(),
          String(x.side || "").toUpperCase(),
          String(x.horizon || ""),
          String(x.n || 0),
          x.wr != null ? fmtFixed(x.wr, 1, "%") : "—",
          sgn(x.net_r, 2) + "R",
          sgn(x.stress_r, 2) + "R",
          sgn(x.ho_net_r, 2) + "R",
          String(x.wf_pos_folds || 0) + "/5",
          fmtFixed(x.mc_prob_pos || 0, 1, "%"),
          fmtFixed(x.mc_p95_dd || 0, 1, "R"),
          lvTxt,
          tStr
        ].forEach(function (v, ci) {
          var cls = ci === 13 ? ("r14-st " + tCls) : (ci === 6 || ci === 7 || ci === 8) ? (String(v).indexOf("+") === 0 ? "pos" : String(v).indexOf("−") === 0 ? "neg" : "") : "";
          var td = el("td", cls, v);
          if (ci === 13 && x.aksi) td.title = x.aksi;
          tr.appendChild(td);
        });
        var tdL = el("td");
        tdL.appendChild(makeLiveBadge(li.status || "SHADOW", !!li.best, li.note));
        tr.appendChild(tdL);
        tb.appendChild(tr);
      });
      tbl.appendChild(tb); wrap.appendChild(tbl);
    }
    [["wr", "Urut Winrate ↓"], ["tier", "Urut Tier S→C ↓"]].forEach(function (sp) {
      var b = el("button", "r14-filt-btn" + (sortMode === sp[0] ? " on" : ""), sp[1]);
      b.type = "button";
      b.onclick = function () {
        sortMode = sp[0];
        Array.prototype.forEach.call(bar.querySelectorAll("[data-sort]"), function (n) { n.classList.toggle("on", n === b); });
        draw();
      };
      b.setAttribute("data-sort", sp[0]);
      bar.appendChild(b);
    });
    ["ALL", "LIVE_NOW", "TIER S", "TIER A", "TIER B", "TIER C"].forEach(function (tf) {
      var lblT = tf === "ALL" ? "Semua Tier" : tf === "LIVE_NOW" ? "\u25cf AKTIF LIVE" : tf;
      var b = el("button", "r14-filt-btn" + (tierFilter === tf ? " on" : ""), lblT);
      b.type = "button";
      b.onclick = function () {
        tierFilter = tf;
        Array.prototype.forEach.call(bar.querySelectorAll("[data-tier]"), function (n) { n.classList.toggle("on", n === b); });
        draw();
      };
      b.setAttribute("data-tier", tf);
      bar.appendChild(b);
    });
    sec.appendChild(bar); sec.appendChild(wrap); draw();
    host.appendChild(sec);
  }

  /* ── Top-level Mount ── */
  function mount(data) {
    var host = document.getElementById("bt-agent");
    if (!host) return;
    if (!isQkukAdminSession()) {
      host.innerHTML = "";
      return;
    }
    STATE.host = host;
    STATE.data = data || STATE.data;
    var D = STATE.data || {};
    var ba = ((D.bot && D.bot.backtest_agent) || {});
    var reg = ba.regime || {};

    host.innerHTML = "";

    var shell = el("div", "bta-shell");

    // Header
    var topHead = el("div", "sec-h");
    var h2 = el("h2");
    h2.innerHTML = '<i>&gt;</i> Backtest / Tuning Agent <span class="mode-badge live">R5 · ADMIN QKUK · ' + allEngineKeys(D).length + ' KANAL</span>';
    topHead.appendChild(h2);
    topHead.appendChild(el("span", "hint",
      "winrate tuning live · PASS/FAIL live vs entry · inspector candlestick + overlay · evaluasi harian · CLI backtest log"
      + (ba.dibuat_wib ? " · update " + ba.dibuat_wib + " WIB" : "")));
    shell.appendChild(topHead);

    // Jump links
    var jump = el("div", "bot-jump bta-jump");
    [
      ["#bta-sec-tuning-live", "winrate tuning live"],
      ["#bta-sec-forward", "uji maju & peluang terlewat"],
      ["#bta-sec-signals", "signals & inspector"],
      ["#bta-sec-engines", "engine & watchlist"],
      ["#bta-sec-daily", "daily review"],
      ["#bta-sec-comp", "komposisi & progresi"],
      ["#bta-sec-runs", "CLI backtest log"],
      ["#bta-sec-amd", "engine AMD"]
    ].forEach(function (jp) {
      var a = el("a", null, jp[1]);
      a.href = jp[0];
      a.addEventListener("click", function (ev) {
        ev.preventDefault();
        var tgt = document.querySelector(jp[0]);
        if (tgt) tgt.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      jump.appendChild(a);
    });
    shell.appendChild(jump);

    var deferredPickKanal = null;
    renderLiveTuningHero(shell, D, ba, function (kanal) {
      if (deferredPickKanal) deferredPickKanal(kanal);
    });

    // KPI Summary Strip
    var kpiBar = el("div", "bta-kpi-bar");
    var dr = ba.daily_review || {};
    var sj = dr.sinyal_jendela || {};
    var bj = dr.bot_jendela || {};
    var allRows = collectRows(D);
    [
      ["REGIME", (reg.skor != null ? reg.skor + " · " : "") + (reg.label || "—"),
        String(reg.label || "").indexOf("ON") >= 0 ? "pos" : String(reg.label || "").indexOf("OFF") >= 0 ? "neg" : "warn"],
      ["SIGNALS 14D", (num(sj.wr) != null ? fmtFixed(sj.wr, 1, "%") + " · " + sgn(sj.net_r, 2) + "R" : "—"),
        num(sj.net_r) > 0 ? "pos" : num(sj.net_r) < 0 ? "neg" : ""],
      ["BOT LIVE 14D", (num(bj.wr) != null ? fmtFixed(bj.wr, 1, "%") + " · " + sgn(bj.net_r, 2) + "R" : "—"),
        num(bj.net_r) > 0 ? "pos" : num(bj.net_r) < 0 ? "neg" : ""],
      ["FEED " + allEngineKeys(D).length + " KANAL", allRows.length + " baris", ""],
      ["CLI RUNS", String((ba.backtest_runs || []).length) + " runs", ""],
      ["ENGINE AMD", String(ba.amd_mode || "collect").toUpperCase() + " · " + ((ba.amd_ranked || []).length) + " ranked", "warn"]
    ].forEach(function (k) {
      var ch = el("div", "bc-chip " + k[2]);
      ch.appendChild(el("b", null, k[0]));
      ch.appendChild(el("span", null, k[1]));
      kpiBar.appendChild(ch);
    });
    shell.appendChild(kpiBar);

    renderForward(shell, ba);
    renderTuningHistoryPanel(shell, ba);
    renderDailyUpgradeMemoryPanel(shell, ba);
    renderR51Panel(shell, ba);
    renderR50Panel(shell, ba);
    renderR45Panel(shell, ba);
    renderR44Panel(shell, ba);
    renderR42Panel(shell, ba);
    renderR41Panel(shell, ba);
    renderR37Panel(shell, ba);
    renderR38Panel(shell, ba);
    renderR36Panel(shell, ba);
    renderR35Panel(shell, ba);
    renderR34Panel(shell, ba);
    renderR33Panel(shell, ba);
    renderR32Panel(shell, ba);
    renderR31Panel(shell, ba);
    renderR28Panel(shell, ba);
    renderR27Panel(shell, ba);
    renderR26Panel(shell, ba);
    renderR22Panel(shell, ba);
    renderR21Panel(shell, ba);
    renderR20Panel(shell, ba);
    renderR19Panel(shell, ba);
    renderR15ValidationPanel(shell, ba);
    renderR14AuditPanel(shell, ba);
    renderTuningLab(shell, ba);
    var sigCtrl = renderSignalsSection(shell, D, ba);
    deferredPickKanal = function (kanal) {
      if (sigCtrl && sigCtrl.filterByKanal) sigCtrl.filterByKanal(kanal);
    };
    renderEngineMetrics(shell, ba, function (kanal) {
      if (sigCtrl && sigCtrl.filterByKanal) sigCtrl.filterByKanal(kanal);
    });
    renderDailyReview(shell, ba);
    renderCompositionAndProgression(shell, ba);
    renderBacktestRunLog(shell, ba);
    renderAmdPanel(shell, ba);

    host.appendChild(shell);
  }

  window.QKUK_BT_AGENT = {
    mount: mount,
    evaluateVerdict: evaluateVerdict,
    findOppositeComposition: findOppositeComposition
  };
})();
