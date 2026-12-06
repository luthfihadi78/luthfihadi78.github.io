/* QKUK Terminal — Admin-Only Content Creator Studio (@qkuklagi & @QkukLagi)
   Terisolasi penuh dalam IIFE agar tidak mengganggu situs utama Qkuk Terminal.
   Berkomunikasi dengan backend Rust `qkuk-creator` di http://127.0.0.1:8788. */
(function () {
  "use strict";

  var API_KEY = "qkuk_creator_api";
  var TOK_KEY = "qkuk_creator_bearer";
  var API = (function () {
    try {
      var h = window.location.hostname, pt = window.location.port;
      if ((h === "127.0.0.1" || h === "localhost") && pt === "8788") return window.location.origin;
      var saved = sessionStorage.getItem(API_KEY);
      if (saved) return saved;
    } catch (e) {}
    return "http://127.0.0.1:8788";
  })();
  var host = null;
  var curData = null;

  var S = {
    token: "",
    dayNum: 1,
    analytics: null,
    health: null,
    topicMode: "daytrade", // "daytrade" | "news" | "queue"
    dtSubMode: "feed_close", // "story_entry" | "feed_close"
    selectedTradeKey: "",
    slides: [], // [{ label, filename, dataUrl, savedPath }]
    dtCaption: "",
    dtHashtags: ["#TradingAI", "#DayTradeJournal", "#CryptoIndonesia", "#RiskManagement", "#QkukTerminal"],
    dtCompliance: null,
    viralTopics: [],
    viralSource: "",
    selectedTopic: null,
    newsHeadline: "",
    newsPrompt: "",
    newsSegments: [],
    newsCaption: "",
    newsHashtags: ["#CryptoIndonesia", "#Web3Indonesia", "#Blockchain", "#QkukTerminal"],
    newsCompliance: null,
    hookStyle: "auto",
    hookLeaderboard: [],
    bestHookStyle: "curiosity_gap",
    queueItems: [],
    nextOptimalWib: "19:30 WIB",
    safeOverlay: "ig", // "off" | "ig" | "tiktok"
    videoJob: null,
    videoTimer: null,
    busyMsg: "",
    toast: ""
  };

  try { S.token = sessionStorage.getItem(TOK_KEY) || ""; } catch (e) {}

  function setToken(t) {
    S.token = t || "";
    try {
      if (t) sessionStorage.setItem(TOK_KEY, t);
      else sessionStorage.removeItem(TOK_KEY);
    } catch (e) {}
  }

  function el(tag, cls, txt) {
    var d = document.createElement(tag);
    if (cls) d.className = cls;
    if (txt != null) d.textContent = txt;
    return d;
  }

  function apiFetch(path, opts) {
    opts = opts || {};
    var hdrs = Object.assign({ "Content-Type": "application/json" }, opts.headers || {});
    if (S.token) hdrs.Authorization = "Bearer " + S.token;
    return fetch(API + path, {
      method: opts.method || "GET",
      headers: hdrs,
      body: opts.body ? JSON.stringify(opts.body) : undefined
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (j) {
        if (!res.ok) {
          if (res.status === 401) setToken("");
          throw new Error(j.error || ("HTTP " + res.status));
        }
        return j;
      });
    });
  }

  function collectTrades() {
    var B = (curData && curData.bot) || {};
    var defLev = Number(B.leverage) || 10;
    var list = [];

    (B.terbuka || []).forEach(function (r, idx) {
      var ent = Number(r.entry), mark = Number(r.mark);
      var sgn = String(r.dir || "").toLowerCase() === "long" ? 1 : -1;
      var roi = (isFinite(ent) && ent > 0 && isFinite(mark) && mark > 0)
        ? ((mark - ent) / ent) * sgn * (Number(r.leverage) || defLev) * 100
        : (r.upnl_pct != null ? Number(r.upnl_pct) : null);
      list.push({
        key: "open|" + idx + "|" + (r.sym || ""),
        kind: "open",
        sym: String(r.sym || "").toUpperCase(),
        dir: String(r.dir || "short").toLowerCase(),
        kanal: String((r.kanal_ikut && r.kanal_ikut[0]) || r.kanal || "BOT").toUpperCase(),
        entry: isFinite(ent) ? ent : null,
        last: isFinite(mark) ? mark : null,
        exit: null,
        sl: r.sl != null ? Number(r.sl) : null,
        tp: r.tp != null ? Number(r.tp) : null,
        leverage: Number(r.leverage) || defLev,
        pnlR: null,
        roiPct: roi,
        status: r.trail_aktif ? "OPEN TRAIL" : "OPEN ENTRI",
        waktu: r.waktu || ""
      });
    });

    (B.riwayat || []).slice(0, 25).forEach(function (r, idx) {
      var ent = Number(r.entry), ex = Number(r.exit);
      var sgn = String(r.dir || "").toLowerCase() === "long" ? 1 : -1;
      var lev = Number(r.leverage) || defLev;
      var roi = (isFinite(ent) && ent > 0 && isFinite(ex) && ex > 0)
        ? ((ex - ent) / ent) * sgn * lev * 100
        : null;
      list.push({
        key: "closed|" + idx + "|" + (r.sym || ""),
        kind: "closed",
        sym: String(r.sym || "").toUpperCase(),
        dir: String(r.dir || "short").toLowerCase(),
        kanal: String((r.kanal_ikut && r.kanal_ikut[0]) || r.kanal || "BOT").toUpperCase(),
        entry: isFinite(ent) ? ent : null,
        last: null,
        exit: isFinite(ex) ? ex : null,
        sl: r.sl != null ? Number(r.sl) : null,
        tp: r.tp != null ? Number(r.tp) : null,
        leverage: lev,
        pnlR: r.r != null ? Number(r.r) : null,
        roiPct: roi,
        status: String(r.status || (Number(r.r) > 0 ? "WIN · TP HIT" : "CLOSED")).toUpperCase(),
        waktu: r.waktu || ""
      });
    });
    return list;
  }

  function buildDayTradeSlides(tr) {
    if (!tr || !window.QKUK_SHARE || !window.QKUK_SHARE.renderToDataUrl) return;
    var slide1Item = {
      sym: tr.sym,
      dir: tr.dir,
      entry: tr.entry,
      last: tr.entry,
      sl: tr.sl,
      tp: tr.tp,
      leverage: tr.leverage,
      baseLeverage: tr.leverage,
      kanal: tr.kanal,
      status: "DAY " + S.dayNum + " · ENTRI AI",
      waktu: tr.waktu,
      kind: "signal"
    };
    if (S.dtSubMode === "story_entry" || tr.kind === "open") {
      S.slides = [{
        label: "IG Story · Entri " + tr.sym + " (Zero $)",
        filename: "day" + S.dayNum + "_entry_" + tr.sym,
        dataUrl: window.QKUK_SHARE.renderToDataUrl(slide1Item, { lev: tr.leverage, useTp: false }),
        savedPath: ""
      }];
      return;
    }
    var slide2Item = {
      sym: tr.sym,
      dir: tr.dir,
      entry: tr.entry,
      exit: tr.exit,
      sl: tr.sl,
      tp: tr.tp,
      leverage: tr.leverage,
      baseLeverage: tr.leverage,
      pnlR: tr.pnlR,
      roiPct: tr.roiPct,
      kanal: tr.kanal,
      status: tr.status || "CLOSED",
      waktu: tr.waktu,
      kind: "closed"
    };
    S.slides = [
      {
        label: "Slide 1 · Entri " + tr.sym + " @" + (tr.entry || "—"),
        filename: "day" + S.dayNum + "_s1_entry_" + tr.sym,
        dataUrl: window.QKUK_SHARE.renderToDataUrl(slide1Item, { lev: tr.leverage, useTp: false }),
        savedPath: ""
      },
      {
        label: "Slide 2 · Close / Hasil " + (tr.pnlR != null ? ((tr.pnlR > 0 ? "+" : "") + tr.pnlR.toFixed(2) + "R") : ""),
        filename: "day" + S.dayNum + "_s2_result_" + tr.sym,
        dataUrl: window.QKUK_SHARE.renderToDataUrl(slide2Item, { lev: tr.leverage, useTp: false }),
        savedPath: ""
      }
    ];
  }

  function probeHealth() {
    var h = window.location.hostname, pt = window.location.port;
    var candidates = ((h === "127.0.0.1" || h === "localhost") && pt === "8788")
      ? [window.location.origin]
      : [API, "http://127.0.0.1:8788", "http://localhost:8788"].filter(function (v, i, a) { return v && a.indexOf(v) === i; });
    function step(idx) {
      if (idx >= candidates.length) {
        S.health = null;
        render();
        return;
      }
      fetch(candidates[idx] + "/api/health", { cache: "no-store" })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          if (j && j.ok) {
            API = candidates[idx];
            try { sessionStorage.setItem(API_KEY, API); } catch (e) {}
            S.health = j;
            render();
          } else {
            step(idx + 1);
          }
        })
        .catch(function () { step(idx + 1); });
    }
    step(0);
  }

  function refreshAnalytics() {
    try {
      var tok = sessionStorage.getItem(TOK_KEY);
      if (tok && !S.token) S.token = tok;
    } catch (e) {}
    probeHealth();
    if (!S.token) return;
    Promise.all([
      apiFetch("/api/analytics"),
      apiFetch("/api/queue").catch(function () { return null; }),
      apiFetch("/api/hooks/leaderboard").catch(function () { return null; })
    ]).then(function (all) {
      var a = all[0], q = all[1], hb = all[2];
      if (a) {
        S.analytics = a;
        if (a.day_number) S.dayNum = a.day_number;
      }
      if (q) {
        S.queueItems = q.items || [];
        S.nextOptimalWib = q.next_optimal_wib || S.nextOptimalWib;
      }
      if (hb) {
        S.hookLeaderboard = hb.leaderboard || [];
        S.bestHookStyle = hb.best_hook_style || S.bestHookStyle;
      }
      render();
    }).catch(function () { render(); });
  }

  function checkCompliance(targetKey, caption, hashtags) {
    if (!S.token) return;
    apiFetch("/api/compliance/check", {
      method: "POST",
      body: { caption: caption || "", hashtags: hashtags || [] }
    }).then(function (rep) {
      S[targetKey] = rep;
      render();
    }).catch(function () {});
  }

  function pollJob(jobId) {
    if (S.videoTimer) clearInterval(S.videoTimer);
    S.videoTimer = setInterval(function () {
      apiFetch("/api/video/job/" + encodeURIComponent(jobId)).then(function (job) {
        S.videoJob = job;
        render();
        if (job.status === "done" || job.status === "error") {
          clearInterval(S.videoTimer);
          S.videoTimer = null;
          S.toast = job.status === "done" ? "Video 1 menit siap diputar & di-approve!" : ("Render error: " + (job.error || ""));
          render();
        }
      }).catch(function () {
        clearInterval(S.videoTimer);
        S.videoTimer = null;
      });
    }, 2000);
  }

  function downloadBlobOrUrl(url, fname) {
    var a = document.createElement("a");
    a.href = url;
    a.download = fname;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { document.body.removeChild(a); }, 220);
  }

  function exportTikTokTextFile(caption, hashtags, stem) {
    var full = (caption || "").trim() + "\n\n" + (hashtags || []).join(" ") + "\n\nFollow TikTok @QkukLagi & IG @qkuklagi";
    try { navigator.clipboard.writeText(full); } catch (e) {}
    var blob = new Blob([full], { type: "text/plain;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    downloadBlobOrUrl(url, stem + "_tiktok_caption.txt");
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function saveAllSlidesToRust() {
    if (!S.slides.length) return Promise.resolve([]);
    return Promise.all(S.slides.map(function (sl) {
      return apiFetch("/api/media/save-image", {
        method: "POST",
        body: { filename: sl.filename, data_url: sl.dataUrl }
      }).then(function (r) {
        sl.savedPath = r.local_path || "";
        return r;
      });
    }));
  }

  function renderHookSelect(onChange) {
    var wrap = el("div", "cr-hook-sel-row");
    wrap.appendChild(el("span", "cr-lbl", "Gaya Hook (Pemenang A/B: " + S.bestHookStyle + "):"));
    var sel = el("select", "cr-select");
    [
      { id: "auto", lbl: "🏆 Otomatis (Pemenang A/B Supermemory: " + S.bestHookStyle + ")" },
      { id: "curiosity_gap", lbl: "Curiosity Gap (Penasaran Data)" },
      { id: "data_shock", lbl: "Data Shock (Fakta Probabilitas)" },
      { id: "story_journal", lbl: "Story Journal (Day N Trading AI)" },
      { id: "contrarian", lbl: "Contrarian (Lawan Arus FOMO)" },
      { id: "fomo_buster", lbl: "FOMO Buster (Edukasi Risiko)" }
    ].forEach(function (o) {
      var opt = document.createElement("option");
      opt.value = o.id;
      opt.textContent = o.lbl;
      if (S.hookStyle === o.id) opt.selected = true;
      sel.appendChild(opt);
    });
    sel.addEventListener("change", function () {
      S.hookStyle = this.value;
      if (onChange) onChange();
    });
    wrap.appendChild(sel);
    return wrap;
  }

  function renderCompliancePanel(comp, onAutoClean, onRecheck) {
    var box = el("div", "cr-compliance-box");
    var top = el("div", "cr-comp-top");
    var badgeTxt = !comp
      ? "🛡️ Compliance & /ig-human Guard: klik Cek"
      : (comp.passed_hard_guard
          ? ("🛡️ GUARD AMAN · /ig-human Skor: " + comp.human_score + "/100 (" + comp.verdict + ")")
          : ("⛔ PUBLISH DIBLOKIR · Skor Human: " + comp.human_score + "/100"));
    var badge = el("b", "cr-comp-badge " + (!comp ? "mid" : (!comp.passed_hard_guard ? "bad" : (comp.verdict === "PASS" ? "ok" : "mid"))), badgeTxt);
    top.appendChild(badge);
    var btns = el("div", "cr-sub-sw");
    var bChk = el("button", "sh-pill", "🔍 Cek Guard & Human"); bChk.type = "button";
    bChk.addEventListener("click", onRecheck);
    btns.appendChild(bChk);
    if (comp && comp.cleaned_text) {
      var bCln = el("button", "sh-pill on", "✨ Auto-Clean Slop & Em-Dash"); bCln.type = "button";
      bCln.addEventListener("click", function () { onAutoClean(comp.cleaned_text); });
      btns.appendChild(bCln);
    }
    top.appendChild(btns);
    box.appendChild(top);

    if (comp) {
      var ck = comp.checks || {};
      var pills = el("div", "cr-comp-pills");
      [
        ["Burst", ck.burstiness],
        ["Specific", ck.specificity],
        ["Anti-Slop", ck.slop_density],
        ["Fingerpr", ck.fingerprint],
        ["Voice", ck.voice]
      ].forEach(function (kv) {
        pills.appendChild(el("span", "cr-mini-pill", kv[0] + " " + (kv[1] != null ? kv[1] : "—")));
      });
      box.appendChild(pills);
      (comp.blocked_reasons || []).forEach(function (msg) {
        box.appendChild(el("div", "cr-err", "⛔ " + msg));
      });
      (comp.warnings || []).forEach(function (msg) {
        box.appendChild(el("div", "cr-comp-warn", "⚠️ " + msg));
      });
    }
    return box;
  }

  function renderSafeStage(mediaNode, labelText) {
    var wrap = el("div", "cr-safe-wrap");
    var bar = el("div", "cr-safe-bar");
    bar.appendChild(el("span", "cr-pv-lbl", labelText || "Safe-Zone Preview (9:16)"));
    var tg = el("div", "cr-sub-sw");
    [
      { id: "off", lbl: "Off" },
      { id: "ig", lbl: "📱 IG Reels" },
      { id: "tiktok", lbl: "🎵 TikTok @QkukLagi" }
    ].forEach(function (m) {
      var b = el("button", "sh-pill" + (S.safeOverlay === m.id ? " on" : ""), m.lbl);
      b.type = "button";
      b.addEventListener("click", function () { S.safeOverlay = m.id; render(); });
      tg.appendChild(b);
    });
    bar.appendChild(tg);
    wrap.appendChild(bar);

    var stage = el("div", "cr-safe-stage mode-" + S.safeOverlay);
    stage.appendChild(mediaNode);
    if (S.safeOverlay !== "off") {
      var ov = el("div", "cr-safe-overlay is-" + S.safeOverlay);
      ov.appendChild(el("span", "cr-sz-top", S.safeOverlay === "ig" ? "IG TOP UI / AUDIO" : "TIKTOK TOP NAV / SEARCH"));
      ov.appendChild(el("span", "cr-sz-right", S.safeOverlay === "ig" ? "♥ 💬 ✈" : "♥ 💬 🔖 ↗"));
      ov.appendChild(el("span", "cr-sz-bot", S.safeOverlay === "ig" ? "@qkuklagi · Area Caption Reels" : "@QkukLagi · Deskripsi & Sound TikTok"));
      stage.appendChild(ov);
    }
    wrap.appendChild(stage);
    return wrap;
  }

  function renderAuthGate(root) {
    var box = el("div", "cr-lock");
    box.appendChild(el("h3", null, "🔐 Kunci Agent Content Creator (Admin Qkuk)"));
    box.appendChild(el("p", "cap",
      "Autentikasi sesi ke server Rust ringan (127.0.0.1:8788 · PBKDF2 + HMAC + Supermemory) agar pembuatan prompt, video Antigravity, antrean otomatis, dan auto-publish Instagram terlindungi."));
    if (S.health && S.health.ok) {
      box.appendChild(el("div", "cr-ok-pill", "● Backend Rust `qkuk-creator` AKTIF (" + API + ") · Path Video: " + S.health.vid_dir));
    } else {
      var wRow = el("div", "cr-warn-pill");
      wRow.appendChild(document.createTextNode("● Backend Rust belum merespons di " + API + " "));
      var bRetry = el("button", "sh-pill", "🔄 Cek Ulang Koneksi Rust"); bRetry.type = "button";
      bRetry.addEventListener("click", function () { probeHealth(); });
      wRow.appendChild(bRetry);
      box.appendChild(wRow);
    }
    var frm = el("div", "cr-login-form");
    var uIn = el("input", "cr-in"); uIn.type = "text"; uIn.value = "Qkuk"; uIn.placeholder = "Username (Qkuk)";
    var pIn = el("input", "cr-in"); pIn.type = "password"; pIn.placeholder = "Password Qkuk";
    var btn = el("button", "cr-btn-pri", "Buka Studio Content Creator"); btn.type = "button";
    var err = el("div", "cr-err", S.toast);
    function go() {
      err.textContent = "Memverifikasi PBKDF2…";
      apiFetch("/api/auth/login", {
        method: "POST",
        body: { username: uIn.value.trim(), password: pIn.value }
      }).then(function (r) {
        setToken(r.token);
        S.toast = "Sesi Rust Creator terbuka ✓";
        refreshAnalytics();
        render();
      }).catch(function (e) {
        var msg = String(e && e.message ? e.message : e);
        if (/failed to fetch|load failed|networkerror/i.test(msg)) {
          err.textContent = "Browser memblokir atau belum menjangkau server lokal " + API + ". Pastikan `qkuk-creator` aktif di Mac ini, atau klik tombol Buka Studio Lokal di bawah (bebas blokir HTTPS Safari/Brave).";
        } else {
          err.textContent = msg;
        }
      });
    }
    btn.addEventListener("click", go);
    pIn.addEventListener("keydown", function (ev) { if (ev.key === "Enter") go(); });
    frm.appendChild(uIn); frm.appendChild(pIn); frm.appendChild(btn);
    box.appendChild(frm); box.appendChild(err);
    var altBar = el("div", "cr-sub-sw");
    var bLocal = el("a", "cr-btn-sec", "🌐 Buka Studio Lokal (http://127.0.0.1:8788/#creator)");
    bLocal.href = "http://127.0.0.1:8788/#creator";
    bLocal.target = "_blank";
    bLocal.rel = "noopener noreferrer";
    altBar.appendChild(bLocal);
    altBar.appendChild(el("span", "cap", "Pakai link lokal di Mac ini bila Safari/Brave memblokir akses dari GitHub Pages (HTTPS → HTTP)."));
    box.appendChild(altBar);
    root.appendChild(box);
  }

  function render() {
    if (!host) return;
    host.innerHTML = "";
    var shell = el("div", "cr-shell");

    var hdr = el("div", "sec-h");
    var h2 = el("h2"); h2.innerHTML = "<i>&gt;</i> Content Creator Studio <span class=\"mode-badge live\">RUST + SUPERMEMORY</span>";
    hdr.appendChild(h2);
    hdr.appendChild(el("span", "hint", "admin Qkuk · @qkuklagi IG & @QkukLagi TikTok · zero URL & zero $ pribadi"));
    shell.appendChild(hdr);

    if (!S.token) {
      renderAuthGate(shell);
      host.appendChild(shell);
      return;
    }

    /* 1. Analytics + Day-N + Supermemory Savings Bar */
    var an = S.analytics || {};
    var kpiGrid = el("div", "cr-kpis");
    [
      { lbl: "AKUN IG CREATOR", val: an.username || "@qkuklagi", sub: an.ig_connected ? "Graph API Aktif ✓" : "Mode Draft Lokal (set .env IG untuk Auto-Post)" },
      { lbl: "FOLLOWERS / POST", val: (an.followers_count != null ? an.followers_count : "—") + " / " + (an.media_count != null ? an.media_count : (an.published_local_count || 0)), sub: an.reach_recent != null ? ("Reach 24j: " + an.reach_recent) : "Analitik aktif setelah token IG diisi" },
      { lbl: "PEMENANG HOOK A/B", val: S.bestHookStyle, sub: "Slot Optimal: " + S.nextOptimalWib + " WIB" },
      { lbl: "SUPERMEMORY HEMAT", val: ((an.tokens_saved || (S.health && S.health.tokens_saved) || 0).toLocaleString()) + " tok", sub: (an.compressed_calls || 0) + " prompt terkompresi" }
    ].forEach(function (k) {
      var card = el("div", "cr-kpi");
      card.appendChild(el("span", null, k.lbl));
      card.appendChild(el("b", null, k.val));
      card.appendChild(el("small", null, k.sub));
      kpiGrid.appendChild(card);
    });
    shell.appendChild(kpiGrid);

    /* Path Output Info + Day-N Counter Control */
    var barCfg = el("div", "cr-cfg-bar");
    var dayCtrl = el("div", "cr-day-ctrl");
    dayCtrl.appendChild(el("span", null, "Seri Harian:"));
    var bDec = el("button", "sh-pill", "−"); bDec.type = "button";
    var dLbl = el("b", "cr-day-val", "Day " + S.dayNum + " Trading AI");
    var bInc = el("button", "sh-pill", "+"); bInc.type = "button";
    bDec.addEventListener("click", function () {
      var n = Math.max(1, S.dayNum - 1); S.dayNum = n;
      apiFetch("/api/day-counter", { method: "POST", body: { day_number: n } }).catch(function () {});
      render();
    });
    bInc.addEventListener("click", function () {
      var n = S.dayNum + 1; S.dayNum = n;
      apiFetch("/api/day-counter", { method: "POST", body: { day_number: n } }).catch(function () {});
      render();
    });
    dayCtrl.appendChild(bDec); dayCtrl.appendChild(dLbl); dayCtrl.appendChild(bInc);
    barCfg.appendChild(dayCtrl);

    if (S.health) {
      barCfg.appendChild(el("div", "cr-paths",
        "📁 Gambar: " + S.health.img_dir + "  |  🎬 Video: " + S.health.vid_dir));
    }
    shell.appendChild(barCfg);

    /* 2. Topic Switcher: Day Trade | News Viral | Auto-Queue & Kalender WIB */
    var pendingCount = S.queueItems.filter(function (q) {
      return q.status === "PENDING_APPROVAL" || q.status === "SCHEDULED";
    }).length;
    var sw = el("div", "cr-mode-sw three");
    [
      { id: "daytrade", lbl: "📈 1. Day Trade (Day " + S.dayNum + " · Stories & Feed)" },
      { id: "news", lbl: "📰 2. News Viral (Threads + Berita + Video 1M)" },
      { id: "queue", lbl: "📅 3. Antrean & Kalender WIB (" + pendingCount + ") + A/B Hook" }
    ].forEach(function (t) {
      var btn = el("button", "cr-tab-btn" + (S.topicMode === t.id ? " on" : ""), t.lbl);
      btn.type = "button";
      btn.addEventListener("click", function () {
        S.topicMode = t.id;
        if (t.id === "queue") refreshAnalytics();
        render();
      });
      sw.appendChild(btn);
    });
    shell.appendChild(sw);

    if (S.toast) shell.appendChild(el("div", "cr-toast", S.toast));

    /* 3A. DAY TRADE FLOW */
    if (S.topicMode === "daytrade") {
      var trades = collectTrades();
      if (!S.selectedTradeKey && trades.length) S.selectedTradeKey = trades[0].key;
      var selTr = trades.filter(function (x) { return x.key === S.selectedTradeKey; })[0] || trades[0] || null;
      if (selTr && !S.slides.length) buildDayTradeSlides(selTr);

      var dtWrap = el("div", "cr-work-grid");
      var left = el("div", "cr-col");
      left.appendChild(el("h4", null, "Pilih Posisi & Bahan Siap Post (Manual + Musik Pilihan)"));
      left.appendChild(el("p", "cap", "Mode Bahan Siap Post — unduh kartu PNG tanpa nominal $ + salin caption bersih, lalu upload manual ke IG/TikTok & tambahkan musik pilihan Anda."));

      var subSw = el("div", "cr-sub-sw");
      [
        { id: "story_entry", lbl: "📱 IG Stories (Entri)" },
        { id: "feed_close", lbl: "🖼 Feed Carousel 2-Slide (Entri + Profit/Hasil)" }
      ].forEach(function (m) {
        var b = el("button", "sh-pill" + (S.dtSubMode === m.id ? " on" : ""), m.lbl);
        b.type = "button";
        b.addEventListener("click", function () {
          S.dtSubMode = m.id;
          if (selTr) buildDayTradeSlides(selTr);
          render();
        });
        subSw.appendChild(b);
      });
      left.appendChild(subSw);

      var sel = el("select", "cr-select");
      trades.forEach(function (tr) {
        var opt = document.createElement("option");
        opt.value = tr.key;
        var res = tr.pnlR != null ? (" · " + (tr.pnlR > 0 ? "+" : "") + tr.pnlR.toFixed(2) + "R") : "";
        opt.textContent = (tr.kind === "open" ? "🟢 OPEN " : "📊 RIWAYAT ") + tr.sym + " " + tr.dir.toUpperCase() + res + " (" + tr.waktu + ")";
        if (tr.key === S.selectedTradeKey) opt.selected = true;
        sel.appendChild(opt);
      });
      if (!trades.length) {
        var emptyOpt = document.createElement("option");
        emptyOpt.textContent = "Belum ada posisi/riwayat di data.json";
        sel.appendChild(emptyOpt);
      }
      sel.addEventListener("change", function () {
        S.selectedTradeKey = this.value;
        var picked = trades.filter(function (x) { return x.key === S.selectedTradeKey; })[0];
        if (picked) {
          S.dtSubMode = picked.kind === "open" ? "story_entry" : "feed_close";
          buildDayTradeSlides(picked);
        }
        render();
      });
      left.appendChild(sel);
      left.appendChild(renderHookSelect());

      var genCapBtn = el("button", "cr-btn-sec", S.busyMsg || "✨ Generate Caption & Hashtag Day " + S.dayNum + " (9Router + A/B Hook)");
      genCapBtn.type = "button";
      genCapBtn.disabled = !selTr || !!S.busyMsg;
      genCapBtn.addEventListener("click", function () {
        if (!selTr) return;
        S.busyMsg = "Menulis caption hemat token via 9Router…"; render();
        apiFetch("/api/daytrade/prepare", {
          method: "POST",
          body: {
            day_number: S.dayNum,
            mode: S.dtSubMode,
            sym: selTr.sym,
            dir: selTr.dir,
            kanal: selTr.kanal,
            entry: selTr.entry,
            exit: selTr.exit,
            sl: selTr.sl,
            tp: selTr.tp,
            pnl_r: selTr.pnlR,
            roi_pct: selTr.roiPct,
            status: selTr.status,
            hook_style: S.hookStyle
          }
        }).then(function (r) {
          S.dtCaption = r.caption || "";
          S.dtHashtags = r.hashtags || S.dtHashtags;
          S.dtCompliance = r.compliance || null;
          S.toast = "Caption siap (" + r.model_used + " · hook " + r.hook_style_used + " · hemat ~" + r.tokens_saved + " tok)";
        }).catch(function (e) { S.toast = "Error: " + e.message; })
          .finally(function () { S.busyMsg = ""; refreshAnalytics(); render(); });
      });
      left.appendChild(genCapBtn);

      left.appendChild(el("label", "cr-lbl", "Caption Instagram & TikTok (Edit Sebelum Approve)"));
      var ta = el("textarea", "cr-ta"); ta.rows = 6; ta.value = S.dtCaption;
      ta.placeholder = "Klik tombol Generate Caption di atas untuk membuat teks Day " + S.dayNum + " Trading menggunakan AI…";
      ta.addEventListener("input", function () { S.dtCaption = this.value; S.dtCompliance = null; });
      left.appendChild(ta);

      left.appendChild(el("label", "cr-lbl", "Hashtag Viral (Maks 5 Tag Spesifik)"));
      var htIn = el("input", "cr-in"); htIn.value = S.dtHashtags.join(" ");
      htIn.addEventListener("input", function () { S.dtHashtags = this.value.split(/\s+/).filter(Boolean).slice(0, 5); S.dtCompliance = null; });
      left.appendChild(htIn);

      left.appendChild(renderCompliancePanel(
        S.dtCompliance,
        function (cleaned) { S.dtCaption = cleaned; checkCompliance("dtCompliance", S.dtCaption, S.dtHashtags); S.toast = "Draft dibersihkan oleh /ig-human cleaner ✓"; },
        function () { checkCompliance("dtCompliance", S.dtCaption, S.dtHashtags); }
      ));

      var hardBlockedDt = S.dtCompliance && !S.dtCompliance.passed_hard_guard;
      var actRow = el("div", "cr-act-row");

      var bPack = el("button", "cr-btn-pri", "📦 Unduh Bahan Siap Post (PNG + Salin Caption)");
      bPack.type = "button";
      bPack.disabled = !S.slides.length || !!hardBlockedDt;
      bPack.addEventListener("click", function () {
        S.slides.forEach(function (sl) { downloadBlobOrUrl(sl.dataUrl, sl.filename + ".png"); });
        exportTikTokTextFile(S.dtCaption, S.dtHashtags, "day" + S.dayNum + "_" + (selTr ? selTr.sym : "trade"));
        saveAllSlidesToRust().then(function () {
          S.toast = "Bahan Day " + S.dayNum + " terunduh (PNG + .txt + tersalin ke clipboard) — siap tambah musik & post! ✓";
          render();
        }).catch(function () {
          S.toast = "PNG & caption tersalin ke clipboard ✓";
          render();
        });
      });

      var bCopyDt = el("button", "cr-btn-sec", "📋 Salin Caption + Hashtag"); bCopyDt.type = "button";
      bCopyDt.addEventListener("click", function () {
        var txt = (S.dtCaption || "").trim() + "\n\n" + (S.dtHashtags || []).join(" ");
        try { navigator.clipboard.writeText(txt); S.toast = "Caption & hashtag tersalin ke clipboard ✓"; }
        catch (e) { S.toast = "Salin manual dari kotak caption di atas."; }
        render();
      });

      var bTt = el("button", "cr-btn-sec", "🎵 Bundel TikTok @QkukLagi"); bTt.type = "button";
      bTt.addEventListener("click", function () {
        S.slides.forEach(function (sl) { downloadBlobOrUrl(sl.dataUrl, sl.filename + ".png"); });
        exportTikTokTextFile(S.dtCaption, S.dtHashtags, "day" + S.dayNum + "_" + (selTr ? selTr.sym : "trade"));
        S.toast = "Bundel TikTok @QkukLagi (PNG + caption.txt) terunduh & tersalin!";
        render();
      });

      var bSchedDt = el("button", "cr-btn-sec", "⏰ Pengingat Jam Ramai (" + S.nextOptimalWib + " WIB)"); bSchedDt.type = "button";
      bSchedDt.disabled = !S.slides.length || !!hardBlockedDt;
      bSchedDt.addEventListener("click", function () {
        S.busyMsg = "Menyimpan pengingat jam ramai WIB…"; render();
        saveAllSlidesToRust().then(function (saved) {
          var paths = saved.map(function (x) { return x.local_path; });
          return apiFetch("/api/queue/schedule", {
            method: "POST",
            body: {
              kind: S.dtSubMode === "story_entry" ? "STORY_ENTRY" : "FEED_CLOSE_CAROUSEL",
              sym: selTr ? selTr.sym : "",
              dir: selTr ? selTr.dir : "",
              day_number: S.dayNum,
              title: "Day " + S.dayNum + " " + (selTr ? selTr.sym : "Signal"),
              caption: S.dtCaption,
              hashtags: S.dtHashtags,
              media_paths: paths,
              hook_style: S.hookStyle === "auto" ? S.bestHookStyle : S.hookStyle
            }
          });
        }).then(function (res) {
          S.toast = "Pengingat jam ramai disetel (" + res.scheduled_at_wib + " WIB · notif TG/WA) ✓";
          refreshAnalytics();
        }).catch(function (e) { S.toast = e.message; })
          .finally(function () { S.busyMsg = ""; render(); });
      });

      actRow.appendChild(bPack); actRow.appendChild(bCopyDt); actRow.appendChild(bTt); actRow.appendChild(bSchedDt);
      left.appendChild(actRow);
      dtWrap.appendChild(left);

      var right = el("div", "cr-col cr-preview-col");
      right.appendChild(el("h4", null, "Kotak Review Gambar & Safe-Zone (" + S.slides.length + " Kartu · Tanpa $)"));
      var pvGrid = el("div", "cr-pv-cards");
      S.slides.forEach(function (sl, idx) {
        var im = document.createElement("img");
        im.src = sl.dataUrl;
        im.alt = sl.label;
        if (idx === 0 && S.dtSubMode === "story_entry") {
          pvGrid.appendChild(renderSafeStage(im, sl.label));
        } else {
          var card = el("div", "cr-pv-item");
          card.appendChild(el("span", "cr-pv-lbl", sl.label));
          card.appendChild(im);
          pvGrid.appendChild(card);
        }
      });
      right.appendChild(pvGrid);
      dtWrap.appendChild(right);
      shell.appendChild(dtWrap);
    }

    /* 3B. NEWS VIRAL -> PILIH TOPIK -> GENERATE PROMPT -> VIDEO 1 MENIT */
    if (S.topicMode === "news") {
      var nWrap = el("div", "cr-work-grid");
      var nLeft = el("div", "cr-col");
      nLeft.appendChild(el("h4", null, "1. Riset Topik Viral (Threads + Berita ID + last30days + CoinGecko)"));

      var scanBtn = el("button", "cr-btn-sec", S.busyMsg || "🔍 Cari Topik Viral Hari Ini");
      scanBtn.type = "button";
      scanBtn.disabled = !!S.busyMsg;
      scanBtn.addEventListener("click", function () {
        S.busyMsg = "Mengumpulkan topik viral Threads / Berita ID / Reddit / CoinGecko…";
        S.selectedTopic = null;
        render();
        apiFetch("/api/topics/viral", { method: "POST", body: { refresh: true } })
          .then(function (r) {
            S.viralTopics = r.topics || [];
            S.viralSource = r.source || "";
            S.toast = S.viralTopics.length + " topik viral ditemukan (" + S.viralSource + "). Klik salah satu lalu tekan Pilih Topik!";
          })
          .catch(function (e) { S.toast = "Error riset viral: " + e.message; })
          .finally(function () { S.busyMsg = ""; render(); });
      });
      nLeft.appendChild(scanBtn);

      if (S.viralTopics.length) {
        var tList = el("div", "cr-topic-list");
        S.viralTopics.forEach(function (tp) {
          var isOn = S.selectedTopic && S.selectedTopic.id === tp.id;
          var item = el("button", "cr-topic-item" + (isOn ? " on" : ""));
          item.type = "button";
          var topLine = el("div", "cr-topic-top");
          var isThreads = String(tp.source || "").toLowerCase().indexOf("threads") >= 0;
          var badge = el("span", "cr-src-badge" + (isThreads ? " threads" : ""), tp.source);
          topLine.appendChild(badge);
          topLine.appendChild(el("span", "cr-src-score", "Skor " + tp.score));
          item.appendChild(topLine);
          item.appendChild(el("b", null, tp.title));
          item.addEventListener("click", function () {
            S.selectedTopic = tp;
            S.toast = "Topik dipilih: \"" + tp.title.slice(0, 60) + "\" — tekan tombol 'Pilih Topik & Generate Prompt' di bawah.";
            render();
          });
          tList.appendChild(item);
        });
        nLeft.appendChild(tList);

        /* Eksplisit Step Pilih Topik sebelum Generate Prompt */
        var pickBox = el("div", "cr-topic-confirm" + (S.selectedTopic ? " ready" : ""));
        if (S.selectedTopic) {
          pickBox.appendChild(el("div", "cr-pick-title", "📌 Topik Dipilih (" + S.selectedTopic.source + "): " + S.selectedTopic.title));
          pickBox.appendChild(el("div", "cr-pick-sum", S.selectedTopic.summary || S.selectedTopic.angle || ""));
        } else {
          pickBox.appendChild(el("div", "cr-pick-sum", "👆 Klik salah satu berita/diskusi Threads di atas untuk memilih topik terlebih dahulu."));
        }
        pickBox.appendChild(renderHookSelect());
        var pickGoBtn = el("button", "cr-btn-pri", S.busyMsg || "🎯 Pilih Topik & Generate Prompt Video 1 Menit");
        pickGoBtn.type = "button";
        pickGoBtn.disabled = !S.selectedTopic || !!S.busyMsg;
        pickGoBtn.addEventListener("click", function () {
          if (!S.selectedTopic) return;
          var tp = S.selectedTopic;
          S.busyMsg = "Menyusun prompt video 1 menit via 9Router + Supermemory…";
          render();
          apiFetch("/api/news/prompt", {
            method: "POST",
            body: {
              topic_title: tp.title,
              topic_source: tp.source,
              topic_summary: tp.summary || tp.angle,
              hook_style: S.hookStyle
            }
          }).then(function (pr) {
            S.newsHeadline = pr.headline || tp.title;
            S.newsPrompt = pr.video_prompt || "";
            S.newsSegments = pr.script_segments || [];
            S.newsCaption = pr.caption || "";
            S.newsHashtags = pr.hashtags || S.newsHashtags;
            S.newsCompliance = pr.compliance || null;
            S.toast = "Prompt video siap (" + pr.model_used + " · hook " + pr.hook_style_used + " · hemat ~" + pr.tokens_saved + " tok)";
          }).catch(function (e) {
            S.toast = "Error prompt: " + e.message;
          }).finally(function () { S.busyMsg = ""; refreshAnalytics(); render(); });
        });
        pickBox.appendChild(pickGoBtn);
        nLeft.appendChild(pickBox);
      }

      nLeft.appendChild(el("label", "cr-lbl", "Prompt Video Antigravity (Dari 9Router + Supermemory)"));
      var prTa = el("textarea", "cr-ta"); prTa.rows = 4; prTa.value = S.newsPrompt;
      prTa.placeholder = "Cari topik -> klik topik -> klik 'Pilih Topik & Generate Prompt Video 1 Menit'…";
      prTa.addEventListener("input", function () { S.newsPrompt = this.value; });
      nLeft.appendChild(prTa);

      var genVidBtn = el("button", "cr-btn-pri", "🎬 Generate Video 1 Menit (Antigravity)");
      genVidBtn.type = "button";
      genVidBtn.disabled = !S.newsHeadline && !S.newsPrompt;
      genVidBtn.addEventListener("click", function () {
        apiFetch("/api/video/generate", {
          method: "POST",
          body: {
            headline: S.newsHeadline || (S.selectedTopic && S.selectedTopic.title) || "Berita Crypto Viral",
            video_prompt: S.newsPrompt,
            script_segments: S.newsSegments,
            use_antigravity_cli: true
          }
        }).then(function (job) {
          S.videoJob = job;
          S.toast = "Antigravity & renderer mulai membuat video 60 detik…";
          pollJob(job.id);
          render();
        }).catch(function (e) { S.toast = "Error video: " + e.message; render(); });
      });
      nLeft.appendChild(genVidBtn);

      nLeft.appendChild(el("label", "cr-lbl", "Caption Viral Feed / Reels / TikTok"));
      var capTa = el("textarea", "cr-ta"); capTa.rows = 5; capTa.value = S.newsCaption;
      capTa.addEventListener("input", function () { S.newsCaption = this.value; S.newsCompliance = null; });
      nLeft.appendChild(capTa);

      nLeft.appendChild(el("label", "cr-lbl", "Hashtag Viral (Maks 5 Tag)"));
      var nHt = el("input", "cr-in"); nHt.value = S.newsHashtags.join(" ");
      nHt.addEventListener("input", function () { S.newsHashtags = this.value.split(/\s+/).filter(Boolean).slice(0, 5); S.newsCompliance = null; });
      nLeft.appendChild(nHt);

      nLeft.appendChild(renderCompliancePanel(
        S.newsCompliance,
        function (cleaned) { S.newsCaption = cleaned; checkCompliance("newsCompliance", S.newsCaption, S.newsHashtags); S.toast = "Caption video dibersihkan ✓"; },
        function () { checkCompliance("newsCompliance", S.newsCaption, S.newsHashtags); }
      ));

      var hardBlockedNews = S.newsCompliance && !S.newsCompliance.passed_hard_guard;
      var nActs = el("div", "cr-act-row");
      var bSchedNews = el("button", "cr-btn-sec", "📅 Jadwalkan (" + S.nextOptimalWib + " WIB)"); bSchedNews.type = "button";
      bSchedNews.disabled = !(S.videoJob && S.videoJob.status === "done") || !!hardBlockedNews;
      bSchedNews.addEventListener("click", function () {
        apiFetch("/api/queue/schedule", {
          method: "POST",
          body: {
            kind: "REEL_NEWS",
            title: S.newsHeadline || "Berita Crypto 60s",
            caption: S.newsCaption,
            hashtags: S.newsHashtags,
            media_paths: [S.videoJob.video_path],
            hook_style: S.hookStyle === "auto" ? S.bestHookStyle : S.hookStyle
          }
        }).then(function (r) {
          S.toast = "Video terjadwal otomatis untuk " + r.scheduled_at_wib + " WIB ✓";
          refreshAnalytics();
        }).catch(function (e) { S.toast = e.message; render(); });
      });

      var nApprove = el("button", "cr-btn-pri", "✅ Approve & Publish Video ke Feed / Reels IG");
      nApprove.type = "button";
      nApprove.disabled = !(S.videoJob && S.videoJob.status === "done") || !!hardBlockedNews;
      nApprove.addEventListener("click", function () {
        if (!S.videoJob || !S.videoJob.video_path) return;
        S.busyMsg = "Mengirim Video Reels ke Instagram…"; render();
        apiFetch("/api/publish/reel", {
          method: "POST",
          body: {
            title: S.newsHeadline,
            caption: S.newsCaption,
            hashtags: S.newsHashtags,
            local_video_path: S.videoJob.video_path
          }
        }).then(function (res) {
          S.toast = "Video terpublish ke Feed IG! Media ID: " + res.media_id;
          refreshAnalytics();
        }).catch(function (e) { S.toast = e.message; })
          .finally(function () { S.busyMsg = ""; render(); });
      });
      nLeft.appendChild(nActs);
      var bCopyNews = el("button", "cr-btn-sec", "📋 Salin Caption + Hashtag Video"); bCopyNews.type = "button";
      bCopyNews.addEventListener("click", function () {
        var txt = (S.newsCaption || "").trim() + "\n\n" + (S.newsHashtags || []).join(" ");
        try { navigator.clipboard.writeText(txt); S.toast = "Caption video tersalin ke clipboard ✓"; }
        catch (e) { S.toast = "Salin manual dari kotak caption di atas."; }
        render();
      });
      nActs.appendChild(bCopyNews);
      nWrap.appendChild(nLeft);

      var nRight = el("div", "cr-col cr-preview-col");
      nRight.appendChild(el("h4", null, "Kotak Review & Safe-Zone Video 1 Menit (IG / TikTok)"));
      if (S.videoJob) {
        nRight.appendChild(el("div", "cr-job-box",
          "Status: " + S.videoJob.status.toUpperCase() + " (" + S.videoJob.progress + "%) · " + S.videoJob.stage));
        if (S.videoJob.video_path) {
          nRight.appendChild(el("div", "cr-paths", "📁 File: " + S.videoJob.video_path));
        }
        if (S.videoJob.status === "done" && S.videoJob.video_url) {
          var vid = document.createElement("video");
          vid.className = "cr-video-player";
          vid.controls = true;
          vid.playsInline = true;
          vid.src = API + S.videoJob.video_url;
          nRight.appendChild(renderSafeStage(vid, "Preview Video 1080×1920"));

          var dlRow = el("div", "cr-act-row");
          var dl = el("a", "cr-btn-sec", "⬇ Download MP4");
          dl.href = API + S.videoJob.video_url;
          dl.download = "qkuk_news_60s.mp4";
          var bTtVid = el("button", "cr-btn-sec", "🎵 Bundel TikTok @QkukLagi (MP4 + Caption)"); bTtVid.type = "button";
          bTtVid.addEventListener("click", function () {
            downloadBlobOrUrl(API + S.videoJob.video_url, "qkuk_tiktok_60s.mp4");
            exportTikTokTextFile(S.newsCaption, S.newsHashtags, "qkuk_news");
            S.toast = "Bundel MP4 + tiktok_caption.txt untuk @QkukLagi terunduh & tersalin ✓";
            render();
          });
          dlRow.appendChild(dl); dlRow.appendChild(bTtVid);
          nRight.appendChild(dlRow);
        }
      } else {
        nRight.appendChild(el("p", "cap",
          "Klik 'Cari Topik Viral Hari Ini', pilih satu topik (Threads / Berita ID / CoinGecko), tekan 'Pilih Topik & Generate Prompt', lalu generate video untuk diputar bersama overlay Safe-Zone IG/TikTok."));
      }
      nWrap.appendChild(nRight);
      shell.appendChild(nWrap);
    }

    /* 3C. AUTO-QUEUE, KALENDER WIB & A/B HOOK TRACKER */
    if (S.topicMode === "queue") {
      var qWrap = el("div", "cr-work-grid");
      var qLeft = el("div", "cr-col");
      var qHead = el("div", "cr-comp-top");
      qHead.appendChild(el("h4", null, "📅 Antrean Konten Otomatis (Entry/TP + Jadwal Optimal WIB)"));
      var syncBtn = el("button", "sh-pill on", "🔄 Tarik Trade Terbaru ke Antrean"); syncBtn.type = "button";
      syncBtn.addEventListener("click", function () {
        S.busyMsg = "Menarik histori buka/tutup terbaru…"; render();
        apiFetch("/api/queue/sync", { method: "POST", body: {} }).then(function (r) {
          S.queueItems = r.items || [];
          S.nextOptimalWib = r.next_optimal_wib || S.nextOptimalWib;
          S.toast = r.added + " draf baru ditambahkan ke antrean · Slot optimal: " + S.nextOptimalWib + " WIB";
        }).catch(function (e) { S.toast = e.message; })
          .finally(function () { S.busyMsg = ""; render(); });
      });
      qHead.appendChild(syncBtn);
      qLeft.appendChild(qHead);
      qLeft.appendChild(el("p", "cap",
        "Watcher Rust memantau `qkuk_state.sqlite` tiap 15 detik saat bot Entry atau TP, membuat draf otomatis (tanpa $), mengirim notif ringkas ke Telegram/WA, dan menyarankan slot prime-time WIB (12:00 / 19:30 / 21:00)."));

      var qList = el("div", "cr-queue-grid");
      if (!S.queueItems.length) {
        qList.appendChild(el("p", "cap", "Antrean kosong — klik 'Tarik Trade Terbaru ke Antrean' atau tunggu entry/close baru."));
      }
      S.queueItems.forEach(function (it) {
        var card = el("div", "cr-q-card status-" + it.status.toLowerCase());
        var topR = el("div", "cr-comp-top");
        topR.appendChild(el("b", null, it.title));
        topR.appendChild(el("span", "cr-mini-pill", it.status + (it.scheduled_at_wib ? (" · " + it.scheduled_at_wib + " WIB") : "")));
        card.appendChild(topR);
        card.appendChild(el("div", "cr-pick-sum", it.caption));
        var act = el("div", "cr-sub-sw");
        var bLoad = el("button", "sh-pill on", "⚡ Buka & Unduh Bahan"); bLoad.type = "button";
        bLoad.addEventListener("click", function () {
          var pl = {};
          try { pl = JSON.parse(it.payload_json || "{}"); } catch (e) {}
          S.dtSubMode = it.kind === "STORY_ENTRY" ? "story_entry" : "feed_close";
          S.dtCaption = it.caption || "";
          S.dtHashtags = (it.hashtags && it.hashtags.length) ? it.hashtags : S.dtHashtags;
          if (pl.sym && window.QKUK_SHARE && window.QKUK_SHARE.renderToDataUrl) {
            buildDayTradeSlides({
              kind: it.kind === "STORY_ENTRY" ? "open" : "closed",
              sym: pl.sym,
              dir: pl.dir || "short",
              kanal: pl.kanal || "BOT",
              entry: pl.entry,
              exit: pl.exit,
              sl: pl.sl,
              tp: pl.tp,
              leverage: pl.leverage || 10,
              pnlR: pl.pnl_r,
              roiPct: pl.roi_pct,
              status: pl.status || "CLOSED",
              waktu: pl.waktu || ""
            });
          }
          S.topicMode = "daytrade";
          S.toast = "Bahan '" + it.title + "' dimuat ke editor — klik 'Unduh Bahan Siap Post' & tambah musik pilihan!";
          render();
        });
        var bSched = el("button", "sh-pill", "⏰ Pengingat Jam WIB"); bSched.type = "button";
        bSched.addEventListener("click", function () {
          apiFetch("/api/queue/" + it.id + "/status", { method: "POST", body: { status: "SCHEDULED" } })
            .then(function (r) { S.toast = "Dijadwalkan: " + r.scheduled_at_wib + " WIB ✓"; refreshAnalytics(); })
            .catch(function (e) { S.toast = e.message; render(); });
        });
        var bDis = el("button", "sh-pill", "✖ Abaikan"); bDis.type = "button";
        bDis.addEventListener("click", function () {
          apiFetch("/api/queue/" + it.id + "/status", { method: "POST", body: { status: "DISMISSED" } })
            .then(function () { refreshAnalytics(); })
            .catch(function () {});
        });
        act.appendChild(bLoad); act.appendChild(bSched); act.appendChild(bDis);
        card.appendChild(act);
        qList.appendChild(card);
      });
      qLeft.appendChild(qList);
      qWrap.appendChild(qLeft);

      var qRight = el("div", "cr-col");
      qRight.appendChild(el("h4", null, "🏆 A/B Hook & Retention Tracker (Supermemory)"));
      var tbl = el("table", "cr-hook-tbl");
      tbl.innerHTML = "<thead><tr><th>Gaya Hook</th><th>Sampel</th><th>Saves</th><th>Shares</th><th>Retensi</th><th>Skor</th></tr></thead>";
      var tb = document.createElement("tbody");
      S.hookLeaderboard.forEach(function (h) {
        var tr = document.createElement("tr");
        if (h.hook_style === S.bestHookStyle) tr.className = "win";
        [h.hook_style, h.samples, h.avg_saves, h.avg_shares, h.avg_retention + "%", h.score].forEach(function (val) {
          var td = document.createElement("td"); td.textContent = String(val); tr.appendChild(td);
        });
        tb.appendChild(tr);
      });
      tbl.appendChild(tb);
      qRight.appendChild(tbl);

      qRight.appendChild(el("h4", null, "📊 Catat Metrik Performa Hook Baru"));
      var hStyle = el("select", "cr-select");
      ["curiosity_gap", "data_shock", "story_journal", "contrarian", "fomo_buster"].forEach(function (hs) {
        var o = document.createElement("option"); o.value = hs; o.textContent = hs; hStyle.appendChild(o);
      });
      var hTxt = el("input", "cr-in"); hTxt.placeholder = "Kalimat hook yang dipakai…";
      var hMetrics = el("div", "cr-sub-sw");
      var inReach = el("input", "cr-in"); inReach.type = "number"; inReach.placeholder = "Reach (mis. 1500)";
      var inSaves = el("input", "cr-in"); inSaves.type = "number"; inSaves.placeholder = "Saves (mis. 64)";
      var inShares = el("input", "cr-in"); inShares.type = "number"; inShares.placeholder = "Shares (mis. 38)";
      var inRet = el("input", "cr-in"); inRet.type = "number"; inRet.placeholder = "Retensi % (mis. 72)";
      hMetrics.appendChild(inReach); hMetrics.appendChild(inSaves); hMetrics.appendChild(inShares); hMetrics.appendChild(inRet);
      var bRec = el("button", "cr-btn-pri", "💾 Simpan Metrik Hook ke Supermemory"); bRec.type = "button";
      bRec.addEventListener("click", function () {
        apiFetch("/api/hooks/record", {
          method: "POST",
          body: {
            hook_style: hStyle.value,
            hook_text: hTxt.value || ("Hook " + hStyle.value),
            post_kind: "IG_POST",
            post_hour_wib: 19,
            reach: Number(inReach.value) || 1000,
            saves: Number(inSaves.value) || 20,
            shares: Number(inShares.value) || 10,
            retention_score: Number(inRet.value) || 65
          }
        }).then(function (r) {
          S.hookLeaderboard = r.leaderboard || S.hookLeaderboard;
          S.bestHookStyle = r.best_hook_style || S.bestHookStyle;
          S.toast = "Metrik A/B hook tersimpan · Pemenang baru: " + S.bestHookStyle + " ✓";
          render();
        }).catch(function (e) { S.toast = e.message; render(); });
      });
      qRight.appendChild(hStyle); qRight.appendChild(hTxt); qRight.appendChild(hMetrics); qRight.appendChild(bRec);
      qWrap.appendChild(qRight);
      shell.appendChild(qWrap);
    }

    host.appendChild(shell);
  }

  function mount(data) {
    curData = data || curData;
    host = document.getElementById("creator");
    if (!host) return;
    try {
      var tok = sessionStorage.getItem(TOK_KEY);
      if (tok && tok !== S.token) S.token = tok;
      var savedApi = sessionStorage.getItem(API_KEY);
      if (savedApi) API = savedApi;
    } catch (e) {}
    if (!S.health || (S.token && !S.analytics)) refreshAnalytics();
    render();
  }

  window.QKUK_CREATOR = { mount: mount };
})();
