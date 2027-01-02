/* QKUK Terminal — Admin-Only Content Creator Studio (@qkuklagi & @QkukLagi)
   Terisolasi penuh dalam IIFE agar tidak mengganggu situs utama Qkuk Terminal.
   Berkomunikasi dengan backend Rust `qkuk-creator` di http://127.0.0.1:8788. */
(function () {
  "use strict";

  var API_KEY = "qkuk_creator_api";
  var TOK_KEY = "qkuk_creator_bearer";
  var localAPIs = ["http://127.0.0.1:8788", "http://localhost:8788"];
  var API = (function () {
    try {
      var h = window.location.hostname, pt = window.location.port;
      if ((h === "127.0.0.1" || h === "localhost") && pt === "8788") return window.location.origin;
      var saved = sessionStorage.getItem(API_KEY);
      if (localAPIs.includes(saved)) return saved;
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
    topicMode: "ideas",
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
    nextOptimalWib: "19:30",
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

  // Hanya baca jurnal bot live. Saldo, ukuran posisi dan hasil simulasi tidak ikut ke materi.
  // Hanya teruskan fakta teknikal berformat dikenal. Catatan mentah bisa berisi data akun.
  function indicatorNotes(agent) {
    const reason=String(agent?.alasan || "");
    const ema=reason.match(/\bEMA50\s+\d{1,2}\/\d{1,2}\s+TF\s+(?:bearish|bullish)\b/i);
    const gap=reason.match(/\bFVG\s+(?:bear|bull)\s+\d+(?:\.\d+)?\s*[-–]\s*\d+(?:\.\d+)?\b/i);
    return [ema?.[0],gap?.[0],agent?.aksi==="tunggu" ? "agen menyarankan tunggu" : ""].filter(Boolean).join(" · ");
  }

  function collectTrades(full) {
    const bot = curData && curData.bot;
    if (bot?.mode !== "live") return [];
    const out = [];
    function add(r, kind) {
      if (!r.sym || !/^(long|short)$/i.test(r.dir) || !(Number(r.entry) > 0) ||
          (r.mode && r.mode !== "live") || r.manual || r.simulasi || r.shadow ||
          /manual|demo|simulasi|shadow/i.test([r.source,r.kanal,r.agent].join(" "))) return;
      const date = kind === "open" ? r.dibuka : r.t;
      const time = Date.parse(date);
      const number = v => v != null && v !== "" && Number.isFinite(+v) ? +v : null;
      out.push({
        key: [kind,r.id || date || r.waktu,r.sym,r.dir,r.entry,r.kanal].join("|"), kind,
        sym:String(r.sym).toUpperCase(), dir:r.dir.toLowerCase(), tf:r.tf_entry,
        openedAt:kind==="open" && Number.isFinite(time) ? time : null,
        indicators:indicatorNotes(r.agent),
        kanal:String(r.kanal_ikut?.[0] || r.kanal || "BOT").toUpperCase(),
        entry:Number(r.entry), last:number(r.mark), exit:number(r.exit),
        sl:number(r.sl), tp:number(r.tp), leverage:number(r.leverage),
        pnlR:kind==="closed" ? number(r.r) : null, roiPct:null,
        closedAt:kind==="closed" && Number.isFinite(time) ? time : null, minutes:number(r.umur_menit),
        status:kind==="open" ? "POSISI BOT" : String(r.status || "DITUTUP").toUpperCase(),
        waktu:Number.isFinite(time) ? new Date(time).toLocaleString("id-ID",{timeZone:"Asia/Jakarta"})+" WIB" : r.waktu || ""
      });
    }
    (bot.terbuka || []).forEach(r=>add(r,"open"));
    ((full === true && bot.riwayat_penuh) || bot.riwayat || []).forEach(r=>add(r,"closed"));
    return out;
  }

  function selectTrade(tr, format) {
    S.captionEdited = false;
    S.selectedTradeKey = tr ? tr.key : "";
    S.dtSubMode = format;
    S.dtCompliance = null;
    S.slides = [];
    S.dtCaption = "";
    if (!tr) return;
    const result = tr.pnlR == null ? "Hasil R belum tersedia" : "Hasil jurnal " + tr.pnlR.toFixed(2) + "R";
    const summary = format === "feed_close" ? "Keluar " + (tr.exit || "—") + " · " + result :
      "SL " + (tr.sl || "—") + " · TP " + (tr.tp || "—");
    S.dtCaption = ["Hari " + S.dayNum + " · Jurnal bot · " + tr.sym + " " + tr.dir.toUpperCase(),
      tr.kanal + " · " + tr.waktu, "Entri " + tr.entry + " · " + summary,
      "Catatan edukasi. Hasil satu posisi tidak menjamin hasil berikutnya."].join("\n");
    buildDayTradeSlides(tr);
  }

  function buildDayTradeSlides(tr) {
    if (!tr || !window.QKUK_SHARE || !window.QKUK_SHARE.renderToDataUrl) return;
    var slide1Item = {
      journal: true,
      sym: tr.sym,
      dir: tr.dir,
      entry: tr.entry,
      last: tr.last,
      sl: tr.sl,
      tp: tr.tp,
      leverage: tr.leverage,
      baseLeverage: tr.leverage,
      kanal: tr.kanal,
      status: "DAY " + S.dayNum + " · ENTRI BOT",
      waktu: tr.waktu,
      kind: "signal"
    };
    if (S.dtSubMode === "story_entry" || tr.kind === "open") {
      S.slides = [{
        label: "IG Story · Entri " + tr.sym,
        filename: "day" + S.dayNum + "_entry_" + tr.sym,
        dataUrl: window.QKUK_SHARE.renderToDataUrl(slide1Item, { story: true, useTp: false }),
        savedPath: ""
      }];
      return;
    }
    var slide2Item = {
      journal: true,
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

  function redrawRust() {
    if (!host || isLocal() || host.hidden) return;
    if (host.contains(document.activeElement) && document.activeElement.matches("input,textarea,select")) {
      if (S.topicMode==="news" && S.videoJob?.status==="done") {
        document.activeElement.addEventListener("blur",()=>setTimeout(redrawRust,100),{once:true});
      }
      return;
    }
    if (host.querySelector("input[type=password]")?.value) return;
    render();
  }

  function probeHealth() {
    var h = window.location.hostname, pt = window.location.port;
    var candidates = ((h === "127.0.0.1" || h === "localhost") && pt === "8788")
      ? [window.location.origin]
      : [API, "http://127.0.0.1:8788", "http://localhost:8788"].filter(function (v, i, a) { return v && a.indexOf(v) === i; });
    function step(idx) {
      if (idx >= candidates.length) {
        S.health = null;
        redrawRust();
        return;
      }
      fetch(candidates[idx] + "/api/health", { cache: "no-store" })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          if (j && j.ok) {
            API = candidates[idx];
            try { sessionStorage.setItem(API_KEY, API); } catch (e) {}
            S.health = j;
            redrawRust();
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
    if (!S.token) return;
    if (S.topicMode === "connect") probeHealth();
    Promise.all([
      apiFetch("/api/analytics"),
      apiFetch("/api/queue").catch(function () { return null; }),
      apiFetch("/api/hooks/leaderboard").catch(function () { return null; })
    ]).then(function (all) {
      var a = all[0], q = all[1], hb = all[2];
      if (a) {
        S.analytics = a;
        if (a.day_number && a.day_number !== S.dayNum && !S.dayEdited) {
          S.dayNum = a.day_number;
          if (S.selectedTradeKey && !S.captionEdited) selectTrade(collectTrades().find(t=>t.key===S.selectedTradeKey),S.dtSubMode);
        }
      }
      if (q) {
        S.queueItems = q.items || [];
        S.nextOptimalWib = (q.next_optimal_wib || S.nextOptimalWib).replace(/\s*WIB$/, "");
      }
      if (hb) {
        S.hookLeaderboard = hb.leaderboard || [];
        S.bestHookStyle = hb.best_hook_style || S.bestHookStyle;
      }
      redrawRust();
    }).catch(function (e) {
      S.toast = "Koneksi Rust gagal. " + e.message;
      redrawRust();
    });
  }

  function checkCompliance(targetKey, caption, hashtags) {
    if (!S.token) return;
    apiFetch("/api/compliance/check", {
      method: "POST",
      body: { caption: caption || "", hashtags: hashtags || [] }
    }).then(function (rep) {
      if (caption !== (targetKey === "dtCompliance" ? S.dtCaption : S.newsCaption) ||
          hashtags !== (targetKey === "dtCompliance" ? S.dtHashtags : S.newsHashtags)) return;
      S[targetKey] = rep;
      redrawRust();
    }).catch(function (e) { S.toast = e.message; redrawRust(); });
  }

  function pollJob(jobId) {
    if (S.videoTimer) clearInterval(S.videoTimer);
    S.videoTimer = setInterval(function () {
      apiFetch("/api/video/job/" + encodeURIComponent(jobId)).then(function (job) {
        if (S.videoJob?.id !== jobId) return;
        S.videoJob = job;
        if (job.status === "done" || job.status === "error") {
          clearInterval(S.videoTimer);
          S.videoTimer = null;
          S.toast = job.status === "done" ? "Video 1 menit siap diputar & di-approve!" : ("Render error: " + (job.error || ""));
        }
        if (S.topicMode === "news") redrawRust();
      }).catch(function (e) {
        if (S.videoJob?.id !== jobId) return;
        clearInterval(S.videoTimer);
        S.videoTimer = null;
        S.toast = "Gagal membaca status video. " + e.message;
        if (S.topicMode === "news") redrawRust();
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

  function downloadCaption(caption, hashtags, stem) {
    const full = caption.trim() + "\n\n" + hashtags.join(" ");
    const url = URL.createObjectURL(new Blob([full], {type:"text/plain;charset=utf-8"}));
    downloadBlobOrUrl(url, stem + "_caption.txt");
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  async function copyCaption(caption, hashtags, field) {
    try {
      await navigator.clipboard.writeText(caption.trim() + "\n\n" + hashtags.join(" "));
      S.toast = "Caption dan tag tersalin.";
      render();
    } catch (_) {
      field.select();
      field.insertAdjacentElement("afterend", el("div","cr-warn-pill","Salin manual dengan Ctrl/Cmd + C, lalu salin tag."));
    }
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
    var sel = el("select", "cr-select"); sel.setAttribute("aria-label","Gaya pembuka AI");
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
    box.appendChild(el("h3", null, "Hubungkan layanan lokal"));
    box.appendChild(el("p", "cap",
      "Video AI, analitik dan antrean memakai qkuk-creator di Mac. Ide, sinyal, edukasi, berita, kalender dan kartu jurnal tetap bisa dipakai tanpa koneksi ini."));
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
        if (S.topicMode === "connect") S.topicMode = "queue";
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
    uIn.setAttribute("aria-label","Username"); pIn.setAttribute("aria-label","Password");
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

  function go(key) {
    S.topicMode = key;
    S.toast = "";
    render();
    if (!isLocal() && S.token && (!S.analytics || key === "queue" || key === "connect")) refreshAnalytics();
    else if (!isLocal() && !S.token && key !== "daytrade" && !S.health) probeHealth();
    host.querySelector('[data-desk="'+key+'"]')?.focus({preventScroll:true});
  }
  function isLocal() {
    return ["ideas","recap","learn","signal","brief","calendar","posts"].includes(S.topicMode);
  }
  function clearVideo() {
    if (S.videoTimer) clearInterval(S.videoTimer);
    S.videoTimer = S.videoJob = S.newsCompliance = null;
    S.newsSegments = [];
    S.newsHeadline = S.newsCaption = S.newsPrompt = "";
  }
  var desk;
  function render() {
    if (!host) return;
    if (!desk) desk = window.QkukCreatorDesk({
      go: go, trades: collectTrades, history: () => collectTrades(true).filter(t => t.kind === "closed"), snapshot: () => curData,
      toVideo: function(m, text) {
        if (S.busyMsg) { alert("Tunggu proses Rust selesai."); return; }
        if (S.newsPrompt && !confirm("Ganti naskah dan pratinjau Video AI sebelumnya?")) return;
        clearVideo();
        S.selectedTopic = {id:"editor",title:m.title,source:m.series,summary:text};
        S.newsPrompt = m.visual + "\n" + text;
        S.newsHeadline = m.title;
        S.newsCaption = text.replace(/\n+#[^\n]+$/, "");
        S.newsHashtags = m.tags.split(" ");
        const spoken = text.split(/\n+/).map(line=>line.replace(/^(?:Slide \d+|\d+–\d+ dtk)\s*\/\s*|^\d+\/\d+\s+/,"").trim())
          .filter(line=>line && !line.startsWith("#") && !line.startsWith("Referensi ·"));
        const frames = spoken.length >= 5 ? [...spoken.slice(0,4),spoken.slice(4).join(" ")] : [m.title,...spoken];
        S.newsSegments = frames.map((line,i)=>({id:"part"+i,badge:m.series,headline_visual:m.title,spoken:line,subtitle:line}));
        go("news");
      }
    });
    host.replaceChildren();
    var shell = el("div", "cr-shell");
    host.appendChild(shell);
    var pending = S.queueItems.filter(it => ["PENDING_APPROVAL","SCHEDULED"].includes(it.status)).length;
    desk.header(shell,S.topicMode,S.token,pending);
    if (isLocal()) { desk.render(shell,S.topicMode,render); return; }
    desk.leave();
    if (!S.token && S.topicMode !== "daytrade") {
      renderAuthGate(shell);
      return;
    }
    if (S.toast) {
      var toast = el("div","cr-toast",S.toast);
      toast.setAttribute("role","status");
      shell.appendChild(toast);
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
    if (S.topicMode === "queue" || S.topicMode === "connect") shell.appendChild(kpiGrid);
    if (S.topicMode === "connect") {
      shell.appendChild(el("p","cap",S.health ? "Terhubung ke " + API : "Sesi tersimpan. Cek koneksi untuk memeriksa layanan lokal."));
      var check = el("button","cr-btn-sec","Cek koneksi");
      check.onclick = probeHealth;
      shell.appendChild(check);
      return;
    }
    function changeDay(n) {
      S.dayEdited = true;
      S.dayNum = n;
      if (S.token) apiFetch("/api/day-counter",{method:"POST",body:{day_number:n}})
        .catch(function(e){ S.toast=e.message;render(); });
      selectTrade(collectTrades().find(x=>x.key===S.selectedTradeKey),S.dtSubMode);
      render();
    }

    /* Path Output Info + Day-N Counter Control */
    var barCfg = el("div", "cr-cfg-bar");
    var dayCtrl = el("div", "cr-day-ctrl");
    dayCtrl.appendChild(el("span", null, "Seri Harian:"));
    var bDec = el("button", "sh-pill", "−"); bDec.type = "button";
    var dLbl = el("b", "cr-day-val", "Day " + S.dayNum + " Trading AI");
    var bInc = el("button", "sh-pill", "+"); bInc.type = "button";
    bDec.onclick = () => changeDay(Math.max(1,S.dayNum-1));
    bInc.onclick = () => changeDay(S.dayNum+1);
    bDec.disabled = bInc.disabled = !!S.busyMsg;
    dayCtrl.appendChild(bDec); dayCtrl.appendChild(dLbl); dayCtrl.appendChild(bInc);
    barCfg.appendChild(dayCtrl);

    if (S.topicMode === "daytrade") {
      barCfg.appendChild(el("span","cd-note","Snapshot terminal · "+(curData?.dibuat || "menunggu data") + " · Periksa waktunya sebelum berbagi."));
      const sync = el("button","cr-btn-sec","Muat jurnal terbaru");
      sync.disabled=!!S.busyMsg;
      sync.onclick=()=>{
        if (S.captionEdited && !confirm("Ganti caption dengan ringkasan terbaru dari terminal?")) return;
        selectTrade(null,"feed_close");
        render();
      };
      barCfg.append(sync);
      shell.appendChild(barCfg);
    }

    /* 3A. DAY TRADE FLOW */
    if (S.topicMode === "daytrade") {
      var trades = collectTrades();
      var selTr = trades.find(x=>x.key===S.selectedTradeKey);
      if (!selTr) {
        selTr = trades[0];
        selectTrade(selTr,selTr?.kind === "open" ? "story_entry" : "feed_close");
      }

      var dtWrap = el("div", "cr-work-grid");
      var left = el("div", "cr-col");
      left.appendChild(el("h4", null, "Jurnal posisi bot · Live"));
      left.appendChild(el("p", "cap", "Unduh PNG tanpa saldo dan berkas caption untuk diunggah manual. Ganti posisi, format atau hari untuk menyusun ulang caption."));

      var subSw = el("div", "cr-sub-sw");
      [
        { id: "story_entry", lbl: "📱 IG Stories (Entri)" },
        { id: "feed_close", lbl: "🖼 Feed Carousel 2-Slide (Entri + Profit/Hasil)" }
      ].forEach(function (m) {
        var b = el("button", "sh-pill" + (S.dtSubMode === m.id ? " on" : ""), m.lbl);
        b.type = "button";
        b.disabled = !selTr || !!S.busyMsg || (m.id==="feed_close" && selTr.kind==="open");
        b.onclick = () => { selectTrade(selTr,m.id); render(); };
        subSw.appendChild(b);
      });
      left.appendChild(subSw);

      var sel = el("select", "cr-select");
      sel.setAttribute("aria-label","Posisi bot");
      sel.disabled = !!S.busyMsg;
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
        emptyOpt.textContent = "Belum ada posisi atau riwayat bot live";
        sel.appendChild(emptyOpt);
      }
      sel.addEventListener("change", function () {
        S.selectedTradeKey = this.value;
        var picked = trades.filter(function (x) { return x.key === S.selectedTradeKey; })[0];
        if (picked) {
          S.dtSubMode = picked.kind === "open" ? "story_entry" : "feed_close";
          selectTrade(picked, S.dtSubMode);
        }
        render();
      });
      left.appendChild(sel);
      if (S.token) left.appendChild(renderHookSelect());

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
          S.captionEdited = true;
          S.dtCaption = r.caption || "";
          S.dtHashtags = r.hashtags || S.dtHashtags;
          S.dtCompliance = r.compliance || null;
          S.toast = "Caption siap (" + r.model_used + " · hook " + r.hook_style_used + " · hemat ~" + r.tokens_saved + " tok)";
        }).catch(function (e) { S.toast = "Error: " + e.message; })
          .finally(function () { S.busyMsg = ""; refreshAnalytics(); redrawRust(); });
      });
      if (S.token) left.appendChild(genCapBtn);

      left.appendChild(el("label", "cr-lbl", "Caption Instagram & TikTok (Edit Sebelum Approve)"));
      var ta = el("textarea", "cr-ta"); ta.setAttribute("aria-label","Caption jurnal"); ta.rows = 6; ta.value = S.dtCaption;
      ta.placeholder = "Klik tombol Generate Caption di atas untuk membuat teks Day " + S.dayNum + " Trading menggunakan AI…";
      ta.addEventListener("input", function () { S.captionEdited = true; S.dtCaption = this.value; S.dtCompliance = null; });
      left.appendChild(ta);

      left.appendChild(el("label", "cr-lbl", "Hashtag Viral (Maks 5 Tag Spesifik)"));
      var htIn = el("input", "cr-in"); htIn.setAttribute("aria-label","Tag jurnal"); htIn.value = S.dtHashtags.join(" ");
      htIn.addEventListener("input", function () { S.dtHashtags = this.value.split(/\s+/).filter(Boolean).slice(0, 5); S.dtCompliance = null; });
      left.appendChild(htIn);

      if (S.token) left.appendChild(renderCompliancePanel(
        S.dtCompliance,
        function (cleaned) { S.dtCaption = cleaned; checkCompliance("dtCompliance", S.dtCaption, S.dtHashtags); S.toast = "Draft dibersihkan oleh /ig-human cleaner ✓"; },
        function () { checkCompliance("dtCompliance", S.dtCaption, S.dtHashtags); }
      ));

      var hardBlockedDt = S.dtCompliance && !S.dtCompliance.passed_hard_guard;
      var actRow = el("div", "cr-act-row");

      var bPack = el("button","cr-btn-pri","Unduh PNG + TXT");
      bPack.disabled = !S.slides.length || !!hardBlockedDt;
      bPack.onclick = function () {
        S.slides.forEach(sl=>downloadBlobOrUrl(sl.dataUrl,sl.filename+".png"));
        downloadCaption(S.dtCaption,S.dtHashtags,"day"+S.dayNum+"_"+selTr.sym);
        if (S.token) saveAllSlidesToRust().catch(function(e){ S.toast="Salinan ke Mac gagal. "+e.message; render(); });
      };
      var bCopyDt = el("button","cr-btn-sec","Salin caption + tag");
      bCopyDt.disabled = !selTr || !!hardBlockedDt;
      bCopyDt.onclick = ()=>copyCaption(S.dtCaption,S.dtHashtags,ta);

      var bSchedDt = el("button", "cr-btn-sec", "Pengingat Telegram/WA (" + S.nextOptimalWib + " WIB)"); bSchedDt.type = "button";
      bSchedDt.disabled = !S.slides.length || !!hardBlockedDt;
      bSchedDt.addEventListener("click", function () {
        if (!confirm("Jadwalkan notifikasi Telegram/WA lewat layanan lokal?")) return;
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
          .finally(function () { S.busyMsg = ""; redrawRust(); });
      });

      actRow.append(bPack,bCopyDt);
      if (S.token) actRow.appendChild(bSchedDt);
      left.appendChild(actRow);
      dtWrap.appendChild(left);

      var right = el("div", "cr-col cr-preview-col");
      right.appendChild(el("h4", null, "Kotak Review Gambar & Safe-Zone (" + S.slides.length + " Kartu · Tanpa $)"));
      var pvGrid = el("div", "cr-pv-cards");
      S.slides.forEach(function (sl, idx) {
        var im = document.createElement("img");
        im.src = sl.dataUrl;
        im.alt = sl.label;
        var single = el("a","cd-link","Unduh PNG · "+sl.label);
        single.href=sl.dataUrl; single.download=sl.filename+".png";
        right.appendChild(single);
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
      scanBtn.disabled = !!S.busyMsg || !!S.videoTimer;
      scanBtn.addEventListener("click", function () {
        S.busyMsg = "Mengumpulkan topik viral Threads / Berita ID / Reddit / CoinGecko…";
        render();
        apiFetch("/api/topics/viral", { method: "POST", body: { refresh: true } })
          .then(function (r) {
            S.viralTopics = r.topics || [];
            S.viralSource = r.source || "";
            S.toast = S.viralTopics.length + " topik viral ditemukan (" + S.viralSource + "). Klik salah satu lalu tekan Pilih Topik!";
          })
          .catch(function (e) { S.toast = "Error riset viral: " + e.message; })
          .finally(function () { S.busyMsg = ""; redrawRust(); });
      });
      nLeft.appendChild(scanBtn);

      if (S.viralTopics.length || S.selectedTopic) {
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
          item.disabled = !!S.busyMsg || !!S.videoTimer;
          item.addEventListener("click", function () {
            clearVideo();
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
        if (S.selectedTopic && S.selectedTopic.id !== "editor") {
          const brief = el("button","cr-btn-sec","Cek sumber & olah di Berita");
          brief.onclick = () => desk.importTopic(S.selectedTopic);
          pickBox.append(brief);
        }
        pickBox.appendChild(renderHookSelect());
        var pickGoBtn = el("button", "cr-btn-pri", S.busyMsg || "🎯 Pilih Topik & Generate Prompt Video 1 Menit");
        pickGoBtn.type = "button";
        pickGoBtn.disabled = !S.selectedTopic || !!S.busyMsg || !!S.videoTimer;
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
              topic_summary: tp.summary || tp.angle || "",
              hook_style: S.hookStyle
            }
          }).then(function (pr) {
            clearVideo();
            S.newsHeadline = pr.headline || tp.title;
            S.newsPrompt = pr.video_prompt || "";
            S.newsSegments = pr.script_segments || [];
            S.newsCaption = pr.caption || "";
            S.newsHashtags = pr.hashtags || S.newsHashtags;
            S.newsCompliance = pr.compliance || null;
            S.toast = "Prompt video siap (" + pr.model_used + " · hook " + pr.hook_style_used + " · hemat ~" + pr.tokens_saved + " tok)";
          }).catch(function (e) {
            S.toast = "Error prompt: " + e.message;
          }).finally(function () { S.busyMsg = ""; refreshAnalytics(); redrawRust(); });
        });
        pickBox.appendChild(pickGoBtn);
        nLeft.appendChild(pickBox);
      }

      nLeft.appendChild(el("label", "cr-lbl", "Prompt Video Antigravity (Dari 9Router + Supermemory)"));
      var prTa = el("textarea", "cr-ta"); prTa.rows = 4; prTa.value = S.newsPrompt;
      prTa.placeholder = "Cari topik -> klik topik -> klik 'Pilih Topik & Generate Prompt Video 1 Menit'…";
      prTa.setAttribute("aria-label","Prompt video");
      prTa.addEventListener("input", function () {
        S.newsPrompt = this.value;
        genVidBtn.disabled = !S.newsPrompt.trim() || !!S.videoTimer || !!S.busyMsg;
      });
      nLeft.appendChild(prTa);

      var genVidBtn = el("button", "cr-btn-pri", "🎬 Generate Video 1 Menit (Antigravity)");
      genVidBtn.type = "button";
      genVidBtn.disabled = !S.newsPrompt.trim() || !!S.videoTimer || !!S.busyMsg;
      genVidBtn.addEventListener("click", function () {
        S.busyMsg = "Menyiapkan video…"; render();
        apiFetch("/api/video/generate", {
          method: "POST",
          body: {
            headline: S.newsHeadline || (S.selectedTopic && S.selectedTopic.title) || "Berita Crypto Viral",
            video_prompt: S.newsPrompt,
            script_segments: S.newsSegments,
            use_antigravity_cli: true
          }
        }).then(function (job) {
          S.busyMsg = "";
          S.videoJob = job;
          S.toast = "Antigravity & renderer mulai membuat video 60 detik…";
          pollJob(job.id);
          render();
        }).catch(function (e) { S.busyMsg = ""; S.toast = "Error video: " + e.message; render(); });
      });
      nLeft.appendChild(genVidBtn);

      nLeft.appendChild(el("label", "cr-lbl", "Caption Viral Feed / Reels / TikTok"));
      var capTa = el("textarea", "cr-ta"); capTa.setAttribute("aria-label","Caption video"); capTa.rows = 5; capTa.value = S.newsCaption;
      capTa.addEventListener("input", function () { S.newsCaption = this.value; S.newsCompliance = null; });
      nLeft.appendChild(capTa);

      nLeft.appendChild(el("label", "cr-lbl", "Hashtag Viral (Maks 5 Tag)"));
      var nHt = el("input", "cr-in"); nHt.setAttribute("aria-label","Tag video"); nHt.value = S.newsHashtags.join(" ");
      nHt.addEventListener("input", function () { S.newsHashtags = this.value.split(/\s+/).filter(Boolean).slice(0, 5); S.newsCompliance = null; });
      nLeft.appendChild(nHt);

      nLeft.appendChild(renderCompliancePanel(
        S.newsCompliance,
        function (cleaned) { S.newsCaption = cleaned; checkCompliance("newsCompliance", S.newsCaption, S.newsHashtags); S.toast = "Caption video dibersihkan ✓"; },
        function () { checkCompliance("newsCompliance", S.newsCaption, S.newsHashtags); }
      ));

      var nActs = el("div", "cr-act-row");
      nLeft.appendChild(nActs);
      var bCopyNews = el("button", "cr-btn-sec", "📋 Salin Caption + Hashtag Video"); bCopyNews.type = "button";
      bCopyNews.onclick=()=>copyCaption(S.newsCaption,S.newsHashtags,capTa);
      nActs.appendChild(bCopyNews);
      nWrap.appendChild(nLeft);

      var nRight = el("div", "cr-col cr-preview-col");
      nRight.appendChild(el("h4", null, "Kotak Review & Safe-Zone Video 1 Menit (IG / TikTok)"));
      if (S.newsSegments.length) {
        const script = el("details");
        script.append(el("summary", "cd-link", "Tinjau narasi · "+S.newsSegments.length+" bagian"));
        S.newsSegments.forEach((seg,i)=> {
          const field = el("textarea","cr-ta");
          field.value = seg.spoken || seg.subtitle || "";
          field.setAttribute("aria-label","Narasi "+(i+1));
          field.oninput = () => { seg.subtitle=seg.spoken=field.value; };
          script.append(field);
        });
        nRight.append(script);
      }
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
            downloadCaption(S.newsCaption, S.newsHashtags, "qkuk_news");
            S.toast = "Bundel MP4 + tiktok_caption.txt untuk @QkukLagi diminta untuk diunduh.";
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
          S.nextOptimalWib = (r.next_optimal_wib || S.nextOptimalWib).replace(/\s*WIB$/, "");
          S.toast = r.added + " draf baru ditambahkan ke antrean · Slot optimal: " + S.nextOptimalWib + " WIB";
        }).catch(function (e) { S.toast = e.message; })
          .finally(function () { S.busyMsg = ""; redrawRust(); });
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
        var bLoad = el("button", "sh-pill on", "⚡ Buka kartu jurnal"); bLoad.type = "button";
        bLoad.addEventListener("click", function () {
          var pl = {};
          try { pl = JSON.parse(it.payload_json || "{}"); } catch (e) {}
          const tr = collectTrades().find(t => t.sym===pl.sym && t.dir===String(pl.dir).toLowerCase() &&
            t.entry===Number(pl.entry) && t.kind===(it.kind==="STORY_ENTRY" ? "open" : "closed") &&
            (!pl.trade_id || t.key.split("|")[1]===String(pl.trade_id)));
          if (!tr) { S.toast="Tidak ada posisi bot live yang cocok. Caption tetap tersedia di antrean."; render(); return; }
          selectTrade(tr, tr.kind==="open" ? "story_entry" : "feed_close");
          if (it.hashtags?.length) S.dtHashtags=it.hashtags;
          S.topicMode = "daytrade";
          S.toast = "Bahan '" + it.title + "' dimuat. Caption disusun ulang dari jurnal bot.";
          render();
        });
        var bSched = el("button", "sh-pill", "⏰ Pengingat Jam WIB"); bSched.type = "button";
        bSched.addEventListener("click", function () {
          if (!confirm("Jadwalkan notifikasi Telegram/WA lewat layanan lokal?")) return;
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
        if (["STORY_ENTRY","FEED_CLOSE_CAROUSEL"].includes(it.kind)) {
          if (it.payload_json && it.payload_json !== "{}") act.appendChild(bLoad);
          if (it.status !== "SCHEDULED") act.appendChild(bSched);
        }
        act.appendChild(bDis);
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
      var hStyle = el("select", "cr-select"); hStyle.setAttribute("aria-label","Gaya pembuka yang diuji");
      ["curiosity_gap", "data_shock", "story_journal", "contrarian", "fomo_buster"].forEach(function (hs) {
        var o = document.createElement("option"); o.value = hs; o.textContent = hs; hStyle.appendChild(o);
      });
      var hTxt = el("input", "cr-in"); hTxt.placeholder = "Kalimat hook yang dipakai…";
      hTxt.setAttribute("aria-label","Kalimat pembuka");
      var hMetrics = el("div", "cr-sub-sw");
      var inReach = el("input", "cr-in"); inReach.type = "number"; inReach.placeholder = "Reach (mis. 1500)";
      var inSaves = el("input", "cr-in"); inSaves.type = "number"; inSaves.placeholder = "Saves (mis. 64)";
      var inShares = el("input", "cr-in"); inShares.type = "number"; inShares.placeholder = "Shares (mis. 38)";
      var inRet = el("input", "cr-in"); inRet.type = "number"; inRet.placeholder = "Retensi % (mis. 72)";
      var hour = el("input","cr-in");
      hour.type="number"; hour.placeholder="Jam unggah WIB (0–23)"; hour.max="23";
      inRet.max="100"; inRet.step="any";
      var metrics=[hour,inReach,inSaves,inShares,inRet];
      metrics.forEach(x=>{ x.min="0";x.required=true;x.setAttribute("aria-label",x.placeholder); });
      hMetrics.appendChild(hour);
      hMetrics.appendChild(inReach); hMetrics.appendChild(inSaves); hMetrics.appendChild(inShares); hMetrics.appendChild(inRet);
      var bRec = el("button", "cr-btn-pri", "💾 Simpan Metrik Hook ke Supermemory"); bRec.type = "button";
      bRec.addEventListener("click", function () {
        if (!hTxt.value.trim()) { hTxt.focus(); return; }
        if (metrics.some(x=>!x.reportValidity())) return;
        bRec.disabled=true;
        apiFetch("/api/hooks/record", {
          method: "POST",
          body: {
            hook_style: hStyle.value,
            hook_text: hTxt.value || ("Hook " + hStyle.value),
            post_kind: "IG_POST",
            post_hour_wib: Number(hour.value),
            reach: Number(inReach.value),
            saves: Number(inSaves.value),
            shares: Number(inShares.value),
            retention_score: Number(inRet.value)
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

  }

  function mount(data) {
    curData = data || curData;
    host = document.getElementById("creator");
    if (!host) return;
    try {
      var tok = sessionStorage.getItem(TOK_KEY);
      S.token = tok || "";
      var savedApi = sessionStorage.getItem(API_KEY);
      if (localAPIs.includes(savedApi)) API = savedApi;
    } catch (e) {}
    if (!isLocal() && S.token && !S.analytics) refreshAnalytics();
    if (isLocal() && host.contains(document.activeElement) && document.activeElement.matches("input,textarea,select")) return;
    render();
  }

  function update(data) {
    const first = !curData;
    curData = data;
    // Polling tidak mengganti fokus, suntingan atau posisi terpilih.
    if (host && first && ["signal","brief","daytrade"].includes(S.topicMode) && !host.contains(document.activeElement)) render();
  }
  window.QKUK_CREATOR = { mount: mount, update: update };
})();
