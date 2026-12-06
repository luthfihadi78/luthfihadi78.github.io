/* QKUK Terminal — Admin-Only Content Creator Studio (@qkuklagi)
   Terisolasi penuh dalam IIFE agar never mengganggu situs utama Qkuk Terminal.
   Berkomunikasi dengan backend Rust `qkuk-creator` di http://127.0.0.1:8788. */
(function () {
  "use strict";

  var API = "http://127.0.0.1:8788";
  var TOK_KEY = "qkuk_creator_bearer";
  var host = null;
  var curData = null;

  var S = {
    token: "",
    dayNum: 1,
    analytics: null,
    health: null,
    topicMode: "daytrade", // "daytrade" | "news"
    dtSubMode: "feed_close", // "story_entry" | "feed_close"
    selectedTradeKey: "",
    slides: [], // [{ label, dataUrl, savedPath }]
    dtCaption: "",
    dtHashtags: ["#TradingAI", "#DayTradeJournal", "#CryptoIndonesia", "#RiskManagement", "#QkukTerminal"],
    viralTopics: [],
    viralSource: "",
    selectedTopic: null,
    newsHeadline: "",
    newsPrompt: "",
    newsSegments: [],
    newsCaption: "",
    newsHashtags: ["#CryptoIndonesia", "#Web3Indonesia", "#Blockchain", "#QkukTerminal"],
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
        label: "IG Story · Entri " + tr.sym + " (Tanpa Nominal $)",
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

  function refreshAnalytics() {
    apiFetch("/api/health").then(function (h) { S.health = h; render(); }).catch(function () {});
    if (!S.token) return;
    apiFetch("/api/analytics").then(function (a) {
      S.analytics = a;
      if (a.day_number) S.dayNum = a.day_number;
      render();
    }).catch(function () { render(); });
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

  function downloadDataUrl(url, fname) {
    var a = document.createElement("a");
    a.href = url;
    a.download = fname + ".png";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { document.body.removeChild(a); }, 200);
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

  function renderAuthGate(root) {
    var box = el("div", "cr-lock");
    box.appendChild(el("h3", null, "🔐 Kunci Agent Content Creator (Admin Qkuk)"));
    box.appendChild(el("p", "cap",
      "Autentikasi sesi ke server Rust ringan (127.0.0.1:8788 · PBKDF2 + HMAC + Supermemory) agar pembuatan prompt, video Antigravity, dan auto-publish Instagram terlindungi."));
    if (S.health && S.health.ok) {
      box.appendChild(el("div", "cr-ok-pill", "● Backend Rust `qkuk-creator` AKTIF · Path Video: " + S.health.vid_dir));
    } else {
      box.appendChild(el("div", "cr-warn-pill", "● Backend Rust belum merespons di 127.0.0.1:8788 — jalankan `qkuk-creator`"));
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
      }).catch(function (e) { err.textContent = e.message; });
    }
    btn.addEventListener("click", go);
    pIn.addEventListener("keydown", function (ev) { if (ev.key === "Enter") go(); });
    frm.appendChild(uIn); frm.appendChild(pIn); frm.appendChild(btn);
    box.appendChild(frm); box.appendChild(err);
    root.appendChild(box);
  }

  function render() {
    if (!host) return;
    host.innerHTML = "";
    var shell = el("div", "cr-shell");

    var hdr = el("div", "sec-h");
    var h2 = el("h2"); h2.innerHTML = "<i>&gt;</i> Content Creator Studio <span class=\"mode-badge live\">RUST + SUPERMEMORY</span>";
    hdr.appendChild(h2);
    hdr.appendChild(el("span", "hint", "khusus admin Qkuk · @qkuklagi IG & @QkukLagi TikTok · zero URL & zero $ pribadi"));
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
      { lbl: "AKUN IG CREATOR", val: an.username || "@qkuklagi", sub: an.ig_connected ? "Graph API Aktif ✓" : "Mode Draft Lokal (set IG_USER_ID di .env)" },
      { lbl: "FOLLOWERS / POST", val: (an.followers_count != null ? an.followers_count : "—") + " / " + (an.media_count != null ? an.media_count : (an.published_local_count || 0)), sub: an.reach_recent != null ? ("Reach 24j: " + an.reach_recent) : "Analitik siap saat token IG aktif" },
      { lbl: "ENGAGEMENT", val: an.engagement_recent != null ? String(an.engagement_recent) : String(an.published_local_count || 0) + " terbit", sub: "Like + Komentar 6 post terakhir" },
      { lbl: "SUPERMEMORY HEMAT", val: ((an.tokens_saved || (S.health && S.health.tokens_saved) || 0).toLocaleString()) + " tok", sub: (an.compressed_calls || 0) + " panggilan prompt terkompresi" }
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

    /* 2. Topic Switcher: Day Trade vs News Viral */
    var sw = el("div", "cr-mode-sw");
    [
      { id: "daytrade", lbl: "📈 1. Konten Day Trade (Day " + S.dayNum + " Trading AI · Stories & Feed)" },
      { id: "news", lbl: "📰 2. Konten News Viral Crypto/Web3 (last30days + Video 1 Menit)" }
    ].forEach(function (t) {
      var btn = el("button", "cr-tab-btn" + (S.topicMode === t.id ? " on" : ""), t.lbl);
      btn.type = "button";
      btn.addEventListener("click", function () { S.topicMode = t.id; render(); });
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
      left.appendChild(el("h4", null, "Pilih Posisi / Riwayat Trade (Zero $ di Kartu)"));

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

      var genCapBtn = el("button", "cr-btn-sec", S.busyMsg || "✨ Generate Caption & Hashtag Day " + S.dayNum + " (9Router + Supermemory)");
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
            status: selTr.status
          }
        }).then(function (r) {
          S.dtCaption = r.caption || "";
          S.dtHashtags = r.hashtags || S.dtHashtags;
          S.toast = "Caption siap (" + r.model_used + ", hemat ~" + r.tokens_saved + " token)";
        }).catch(function (e) { S.toast = "Error: " + e.message; })
          .finally(function () { S.busyMsg = ""; refreshAnalytics(); render(); });
      });
      left.appendChild(genCapBtn);

      left.appendChild(el("label", "cr-lbl", "Caption Instagram (Bisa diedit sebelum Approve)"));
      var ta = el("textarea", "cr-ta"); ta.rows = 6; ta.value = S.dtCaption;
      ta.placeholder = "Klik tombol Generate Caption di atas untuk membuat teks Day " + S.dayNum + " Trading menggunakan AI…";
      ta.addEventListener("input", function () { S.dtCaption = this.value; });
      left.appendChild(ta);

      left.appendChild(el("label", "cr-lbl", "Hashtag Viral (Maks 5 Tag Spesifik)"));
      var htIn = el("input", "cr-in"); htIn.value = S.dtHashtags.join(" ");
      htIn.addEventListener("input", function () { S.dtHashtags = this.value.split(/\s+/).filter(Boolean).slice(0, 5); });
      left.appendChild(htIn);

      var actRow = el("div", "cr-act-row");
      var bSave = el("button", "cr-btn-sec", "💾 Simpan Kartu & Download PNG"); bSave.type = "button";
      bSave.addEventListener("click", function () {
        S.slides.forEach(function (sl) { downloadDataUrl(sl.dataUrl, sl.filename); });
        saveAllSlidesToRust().then(function () {
          S.toast = "Kartu tersimpan ke " + (S.health ? S.health.img_dir : "konten/out/images") + " ✓";
          render();
        }).catch(function (e) { S.toast = e.message; render(); });
      });
      var bApprove = el("button", "cr-btn-pri",
        S.dtSubMode === "story_entry" ? "✅ Approve & Publish ke IG Stories" : "✅ Approve & Publish ke IG Feed (2 Slide)");
      bApprove.type = "button";
      bApprove.addEventListener("click", function () {
        if (!S.slides.length) return;
        S.busyMsg = "Menyimpan gambar & memproses publish ke Instagram…"; render();
        saveAllSlidesToRust().then(function (saved) {
          var paths = saved.map(function (x) { return x.local_path; });
          if (S.dtSubMode === "story_entry") {
            return apiFetch("/api/publish/story", {
              method: "POST",
              body: { day_number: S.dayNum, title: "Day " + S.dayNum + " Entri " + (selTr ? selTr.sym : ""), local_image_path: paths[0] }
            });
          }
          return apiFetch("/api/publish/carousel", {
            method: "POST",
            body: {
              day_number: S.dayNum,
              title: "Day " + S.dayNum + " Close " + (selTr ? selTr.sym : ""),
              caption: S.dtCaption,
              hashtags: S.dtHashtags,
              slides_local: paths
            }
          });
        }).then(function (res) {
          S.toast = "Terpublish ke Instagram! Media ID: " + res.media_id;
          refreshAnalytics();
        }).catch(function (e) {
          S.toast = e.message;
        }).finally(function () { S.busyMsg = ""; render(); });
      });
      actRow.appendChild(bSave); actRow.appendChild(bApprove);
      left.appendChild(actRow);
      dtWrap.appendChild(left);

      var right = el("div", "cr-col cr-preview-col");
      right.appendChild(el("h4", null, "Kotak Review Gambar (" + S.slides.length + " Kartu · Tanpa $)"));
      var pvGrid = el("div", "cr-pv-cards");
      S.slides.forEach(function (sl) {
        var card = el("div", "cr-pv-item");
        card.appendChild(el("span", "cr-pv-lbl", sl.label));
        var im = document.createElement("img");
        im.src = sl.dataUrl;
        im.alt = sl.label;
        card.appendChild(im);
        pvGrid.appendChild(card);
      });
      right.appendChild(pvGrid);
      dtWrap.appendChild(right);
      shell.appendChild(dtWrap);
    }

    /* 3B. NEWS VIRAL -> VIDEO 1 MENIT ANTIGRAVITY FLOW */
    if (S.topicMode === "news") {
      var nWrap = el("div", "cr-work-grid");
      var nLeft = el("div", "cr-col");
      nLeft.appendChild(el("h4", null, "1. Cari Topik Crypto & Web3 Lagi Viral Hari Ini (last30days)"));

      var scanBtn = el("button", "cr-btn-sec", S.busyMsg || "🔍 Cari Topik Viral Hari Ini");
      scanBtn.type = "button";
      scanBtn.disabled = !!S.busyMsg;
      scanBtn.addEventListener("click", function () {
        S.busyMsg = "Mengumpulkan topik viral Reddit / HN / News / CoinGecko…"; render();
        apiFetch("/api/topics/viral", { method: "POST", body: { refresh: true } })
          .then(function (r) {
            S.viralTopics = r.topics || [];
            S.viralSource = r.source || "";
            S.toast = S.viralTopics.length + " topik viral ditemukan (" + S.viralSource + ")";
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
          item.innerHTML = "";
          item.appendChild(el("b", null, tp.title));
          item.appendChild(el("span", null, tp.source + " · Skor Viral " + tp.score));
          item.addEventListener("click", function () {
            S.selectedTopic = tp;
            S.busyMsg = "Menyusun prompt video 1 menit via 9Router + Supermemory…";
            render();
            apiFetch("/api/news/prompt", {
              method: "POST",
              body: {
                topic_title: tp.title,
                topic_source: tp.source,
                topic_summary: tp.summary || tp.angle
              }
            }).then(function (pr) {
              S.newsHeadline = pr.headline || tp.title;
              S.newsPrompt = pr.video_prompt || "";
              S.newsSegments = pr.script_segments || [];
              S.newsCaption = pr.caption || "";
              S.newsHashtags = pr.hashtags || S.newsHashtags;
              S.toast = "Prompt video siap (" + pr.model_used + ", hemat ~" + pr.tokens_saved + " token)";
            }).catch(function (e) {
              S.toast = "Error prompt: " + e.message;
            }).finally(function () { S.busyMsg = ""; refreshAnalytics(); render(); });
          });
          tList.appendChild(item);
        });
        nLeft.appendChild(tList);
      }

      nLeft.appendChild(el("label", "cr-lbl", "Prompt Video Antigravity (Dari 9Router + Supermemory)"));
      var prTa = el("textarea", "cr-ta"); prTa.rows = 4; prTa.value = S.newsPrompt;
      prTa.placeholder = "Pilih salah satu topik viral di atas untuk auto-generate prompt video 1 menit…";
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

      nLeft.appendChild(el("label", "cr-lbl", "Caption Viral Feed / Reels"));
      var capTa = el("textarea", "cr-ta"); capTa.rows = 5; capTa.value = S.newsCaption;
      capTa.addEventListener("input", function () { S.newsCaption = this.value; });
      nLeft.appendChild(capTa);

      nLeft.appendChild(el("label", "cr-lbl", "Hashtag Viral (Maks 5 Tag)"));
      var nHt = el("input", "cr-in"); nHt.value = S.newsHashtags.join(" ");
      nHt.addEventListener("input", function () { S.newsHashtags = this.value.split(/\s+/).filter(Boolean).slice(0, 5); });
      nLeft.appendChild(nHt);

      var nApprove = el("button", "cr-btn-pri", "✅ Approve & Publish Video ke Feed / Reels IG");
      nApprove.type = "button";
      nApprove.disabled = !(S.videoJob && S.videoJob.status === "done");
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
      nLeft.appendChild(nApprove);
      nWrap.appendChild(nLeft);

      var nRight = el("div", "cr-col cr-preview-col");
      nRight.appendChild(el("h4", null, "Kotak Review & Pemutar Video 1 Menit"));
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
          nRight.appendChild(vid);
          var dl = el("a", "cr-btn-sec", "⬇ Download MP4");
          dl.href = API + S.videoJob.video_url;
          dl.download = "qkuk_news_60s.mp4";
          nRight.appendChild(dl);
        }
      } else {
        nRight.appendChild(el("p", "cap",
          "Klik 'Cari Topik Viral Hari Ini', pilih berita crypto/Web3, lalu tekan 'Generate Video 1 Menit (Antigravity)' untuk memutar hasilnya di sini sebelum di-approve."));
      }
      nWrap.appendChild(nRight);
      shell.appendChild(nWrap);
    }

    host.appendChild(shell);
  }

  function mount(data) {
    curData = data || curData;
    host = document.getElementById("creator");
    if (!host) return;
    if (!S.analytics && !S.health) refreshAnalytics();
    render();
  }

  window.QKUK_CREATOR = { mount: mount };
})();
