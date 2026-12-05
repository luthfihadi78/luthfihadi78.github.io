/* Qkuk Terminal — Futures Signal & Position Share Card Generator (HD 1080x1440)
   Menggambar kartu profit/setup bergaya Futures Dark Mode dengan branding penuh
   Qkuk Terminal + logo heksagon `>_` + QR code terverifikasi, siap Download PNG
   atau langsung dibagikan via Web Share / Clipboard. */
(function () {
  "use strict";

  var SITE_URL = "https://luthfihadi78.github.io/qkuk/";
  var AVATAR_URI = "data:image/jpeg;base64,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";

  /* Matrix QR Code 31x31 (EC Level M) untuk https://luthfihadi78.github.io/qkuk/ */
  var QR_ROWS = [
    "0000000000000000000000000000000",
    "0111111100010111011110011111110",
    "0100000101010101111011010000010",
    "0101110100010011100010010111010",
    "0101110100101111000110010111010",
    "0101110101011001110010010111010",
    "0100000100000110111110010000010",
    "0111111101010101010101011111110",
    "0000000000011011001001000000000",
    "0101010100100001111011000100100",
    "0101011011111001010000110010010",
    "0001100100101010000101110101110",
    "0111101010010000111010111100100",
    "0111101100100000001010110010110",
    "0010100000011110011100110010010",
    "0100100110111101000000000110110",
    "0010001010101011001101000010100",
    "0000000101010101111000111010110",
    "0011010011001001011000110011010",
    "0101010100100010001100001100110",
    "0011011001100000101010100010100",
    "0100100100000100001111111100000",
    "0000000001100010010011000101110",
    "0111111100001001001011010110110",
    "0100000100000111011001000110100",
    "0101110101111001111001111100110",
    "0101110100100111000010000101110",
    "0101110101100100000111001110010",
    "0100000100110101011111101000100",
    "0111111101001000111011111000110",
    "0000000000000000000000000000000"
  ];

  var avatarImg = new Image();
  var avatarReady = false;
  avatarImg.onload = function () { avatarReady = true; };
  avatarImg.src = AVATAR_URI;

  var modal = null;
  var state = { item: null, lev: 10, useTp: false, hideUsd: false };
  var toastTimer = null;

  function num(v) {
    if (v === null || v === undefined || v === "") return null;
    var n = Number(v);
    return isFinite(n) ? n : null;
  }

  function fmtPx(p) {
    var n = num(p);
    if (n === null) return "\u2014";
    var a = Math.abs(n);
    var d = a >= 1000 ? 2 : a >= 10 ? 3 : a >= 1 ? 4 : a >= 0.01 ? 5 : 7;
    return n.toFixed(d).replace(/\.?0+$/, "");
  }

  function fmtPctId(v) {
    var n = num(v);
    if (n === null) return "\u2014";
    var sign = n > 0 ? "+" : n < 0 ? "-" : "";
    return sign + Math.abs(n).toFixed(2).replace(".", ",") + "%";
  }

  function fmtNowWib() {
    try {
      var d = new Date(Date.now() + 7 * 3600000);
      return d.toISOString().slice(0, 19).replace("T", " ") + " WIB";
    } catch (e) { return ""; }
  }

  function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawHexMark(ctx, cx, cy, rad, color, lw, fillPrompt) {
    ctx.save();
    ctx.beginPath();
    for (var i = 0; i < 6; i++) {
      var a = (Math.PI / 3) * i;
      var px = cx + rad * Math.cos(a);
      var py = cy + rad * Math.sin(a);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.lineJoin = "round";
    ctx.stroke();

    /* Chevron > */
    ctx.beginPath();
    ctx.moveTo(cx - rad * 0.34, cy - rad * 0.30);
    ctx.lineTo(cx - rad * 0.02, cy);
    ctx.lineTo(cx - rad * 0.34, cy + rad * 0.30);
    ctx.lineCap = "round";
    ctx.stroke();

    /* Cursor _ */
    ctx.fillStyle = fillPrompt || color;
    rrect(ctx, cx + rad * 0.08, cy - rad * 0.08, rad * 0.36, rad * 0.16, rad * 0.08);
    ctx.fill();
    ctx.restore();
  }

  function drawQr(ctx, x, y, boxSize) {
    ctx.save();
    ctx.fillStyle = "#FFFFFF";
    rrect(ctx, x, y, boxSize, boxSize, 20);
    ctx.fill();

    var pad = 16;
    var n = QR_ROWS.length;
    var mod = (boxSize - pad * 2) / n;
    ctx.fillStyle = "#06080A";
    for (var r = 0; r < n; r++) {
      var row = QR_ROWS[r];
      for (var c = 0; c < n; c++) {
        if (row.charCodeAt(c) === 49) {
          ctx.fillRect(
            Math.floor(x + pad + c * mod),
            Math.floor(y + pad + r * mod),
            Math.ceil(mod),
            Math.ceil(mod)
          );
        }
      }
    }
    ctx.restore();
  }

  function computeMetrics() {
    var it = state.item || {};
    var dir = String(it.dir || "short").toLowerCase() === "long" ? "long" : "short";
    var sign = dir === "long" ? 1 : -1;
    var entry = num(it.entry), sl = num(it.sl), tp = num(it.tp);
    var exitPx = num(it.exit), lastPx = num(it.last);
    var baseLev = num(it.baseLeverage) || num(it.leverage) || 10;
    var lev = state.lev || 10;

    var refLabel = "Harga Terakhir";
    var refPx = lastPx;
    if (state.useTp && tp != null) {
      refLabel = "Target TP";
      refPx = tp;
    } else if (exitPx != null) {
      refLabel = "Harga Keluar";
      refPx = exitPx;
    } else if (lastPx != null) {
      refLabel = "Harga Terakhir";
      refPx = lastPx;
    } else if (tp != null && it.kind === "signal") {
      refLabel = "Target TP";
      refPx = tp;
    }

    var roiPct = null;
    if (!state.useTp && it.kind === "open" && num(it.roiPct) != null && baseLev > 0) {
      roiPct = num(it.roiPct) * (lev / baseLev);
    } else if (entry != null && entry > 0 && refPx != null && refPx > 0) {
      roiPct = ((refPx - entry) / entry) * sign * lev * 100;
    } else if (num(it.roiPct) != null && baseLev > 0) {
      roiPct = num(it.roiPct) * (lev / baseLev);
    }

    var pnlR = num(it.pnlR);
    if (state.useTp && entry != null && sl != null && tp != null && Math.abs(entry - sl) > 0) {
      pnlR = Math.abs(tp - entry) / Math.abs(entry - sl);
    }

    var posTone = roiPct != null ? (roiPct >= 0 ? "pos" : "neg")
      : (pnlR != null ? (pnlR >= 0 ? "pos" : "neg") : "neutral");

    return {
      dir: dir,
      entry: entry,
      sl: sl,
      tp: tp,
      refLabel: refLabel,
      refPx: refPx,
      lev: lev,
      roiPct: roiPct,
      pnlR: pnlR,
      pnlUsd: num(it.pnlUsd),
      posTone: posTone
    };
  }

  function renderCard(canvas) {
    if (!canvas || !state.item) return;
    var W = 1080, H = 1440;
    if (canvas.width !== W) canvas.width = W;
    if (canvas.height !== H) canvas.height = H;
    var ctx = canvas.getContext("2d");
    var it = state.item;
    var M = computeMetrics();

    var F_SANS = '"Geist", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    var F_MONO = '"Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace';

    /* 1. Deep Obsidian Gradient Background */
    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#050709");
    bg.addColorStop(0.55, "#0B0F14");
    bg.addColorStop(1, "#050709");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    /* Subtle Ambient Glow behind Hero Metric */
    var glowRgb = M.posTone === "pos" ? "14,203,129"
      : M.posTone === "neg" ? "246,70,93" : "110,231,183";
    var radGrad = ctx.createRadialGradient(340, 560, 20, 340, 560, 520);
    radGrad.addColorStop(0, "rgba(" + glowRgb + ",0.16)");
    radGrad.addColorStop(0.6, "rgba(" + glowRgb + ",0.04)");
    radGrad.addColorStop(1, "rgba(" + glowRgb + ",0)");
    ctx.fillStyle = radGrad;
    ctx.fillRect(0, 0, W, H);

    /* Subtle Geometric Hexagon Watermark (top-right, replacing Binance diamond) */
    ctx.save();
    ctx.globalAlpha = 0.055;
    drawHexMark(ctx, 845, 315, 290, "#E5E7EB", 34, "#6EE7B7");
    ctx.globalAlpha = 0.032;
    drawHexMark(ctx, 845, 315, 420, "#E5E7EB", 24, "#6EE7B7");
    ctx.restore();

    /* Fine dot grid texture top-left */
    ctx.save();
    ctx.fillStyle = "rgba(110,231,183,0.035)";
    for (var gx = 76; gx < 560; gx += 32) {
      for (var gy = 250; gy < 340; gy += 32) {
        ctx.fillRect(gx, gy, 2, 2);
      }
    }
    ctx.restore();

    /* 2. Top Header: Circular Qkuk Terminal Avatar + Title + Timestamp/Engine */
    var ax = 122, ay = 132, ar = 46;
    ctx.save();
    ctx.beginPath();
    ctx.arc(ax, ay, ar, 0, Math.PI * 2);
    ctx.closePath();
    ctx.fillStyle = "#0C1410";
    ctx.fill();
    ctx.clip();
    if (avatarReady && avatarImg.naturalWidth) {
      ctx.drawImage(avatarImg, ax - ar, ay - ar, ar * 2, ar * 2);
    } else {
      drawHexMark(ctx, ax, ay, ar * 0.65, "#6EE7B7", 4, "#6EE7B7");
    }
    ctx.restore();

    ctx.beginPath();
    ctx.arc(ax, ay, ar + 1.5, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(110,231,183,0.65)";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#F9FAFB";
    ctx.font = "700 40px " + F_SANS;
    ctx.fillText("Qkuk Terminal", 192, 128);

    var tsLine = (it.waktu ? String(it.waktu) : fmtNowWib());
    if (it.kanal) tsLine += "  \u00b7  " + String(it.kanal).toUpperCase();
    ctx.fillStyle = "#9CA3AF";
    ctx.font = "500 26px " + F_MONO;
    ctx.fillText(tsLine, 192, 168);

    /* 3. Middle Hero: Pair Perpetual + Side | Lev | Pill */
    var symText = String(it.sym || "BTCUSDT").toUpperCase();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "700 58px " + F_SANS;
    ctx.fillText(symText + " Perpetual", 76, 412);

    var sideLbl = M.dir === "long" ? "Long" : "Short";
    var sideColor = M.dir === "long" ? "#0ECB81" : "#F6465D";
    ctx.font = "700 34px " + F_SANS;
    ctx.fillStyle = sideColor;
    ctx.fillText(sideLbl, 76, 476);

    var xCur = 76 + ctx.measureText(sideLbl).width + 20;
    ctx.fillStyle = "#374151";
    ctx.fillRect(xCur, 449, 2.5, 30);
    xCur += 22;

    var levTxt = Math.round(M.lev) + "x";
    ctx.fillStyle = "#D1D5DB";
    ctx.font = "600 34px " + F_MONO;
    ctx.fillText(levTxt, xCur, 476);
    xCur += ctx.measureText(levTxt).width + 24;

    if (it.status) {
      var stStr = String(it.status).toUpperCase();
      ctx.font = "700 21px " + F_MONO;
      var pw = ctx.measureText(stStr).width + 28;
      var isPosBadge = stStr.indexOf("TP") !== -1 || stStr.indexOf("WIN") !== -1 || stStr.indexOf("PROFIT") !== -1;
      var isNegBadge = stStr.indexOf("SL") !== -1 || stStr.indexOf("LOSS") !== -1 || stStr.indexOf("RUGI") !== -1;
      ctx.fillStyle = isPosBadge ? "rgba(14,203,129,0.16)"
        : isNegBadge ? "rgba(246,70,93,0.16)" : "rgba(110,231,183,0.12)";
      ctx.strokeStyle = isPosBadge ? "rgba(14,203,129,0.5)"
        : isNegBadge ? "rgba(246,70,93,0.5)" : "rgba(110,231,183,0.38)";
      ctx.lineWidth = 2;
      rrect(ctx, xCur, 444, pw, 40, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isPosBadge ? "#0ECB81" : isNegBadge ? "#F6465D" : "#6EE7B7";
      ctx.fillText(stStr, xCur + 14, 472);
    }

    /* 4. Giant Hero Metric (ROI % or R) */
    var heroText = "\u2014";
    var heroColor = "#E5E7EB";
    if (M.roiPct != null) {
      heroText = fmtPctId(M.roiPct);
      heroColor = M.roiPct >= 0 ? "#0ECB81" : "#F6465D";
    } else if (M.pnlR != null) {
      heroText = (M.pnlR > 0 ? "+" : "") + M.pnlR.toFixed(2) + "R";
      heroColor = M.pnlR >= 0 ? "#0ECB81" : "#F6465D";
    }
    ctx.fillStyle = heroColor;
    ctx.font = "800 132px " + F_SANS;
    /* Auto-fit if very long */
    var hw = ctx.measureText(heroText).width;
    if (hw > 920) {
      var sz = Math.floor(132 * (920 / hw));
      ctx.font = "800 " + sz + "px " + F_SANS;
    }
    ctx.fillText(heroText, 76, 650);

    /* Sub-metric line right under ROI */
    var subs = [];
    if (M.pnlR != null) subs.push((M.pnlR > 0 ? "+" : "") + M.pnlR.toFixed(2) + "R");
    if (!state.hideUsd && M.pnlUsd != null) {
      subs.push((M.pnlUsd < 0 ? "-$" : "+$") + Math.abs(M.pnlUsd).toFixed(2));
    }
    if (state.useTp) subs.push("Simulasi Target TP");
    else if (it.kind === "signal" && M.refPx != null && M.pnlR == null) subs.push("Pergerakan Live @" + Math.round(M.lev) + "x");
    if (subs.length) {
      ctx.fillStyle = M.posTone === "pos" ? "rgba(110,231,183,0.9)"
        : M.posTone === "neg" ? "rgba(252,165,165,0.9)" : "#9CA3AF";
      ctx.font = "600 28px " + F_MONO;
      ctx.fillText(subs.join("  \u00b7  "), 76, 706);
    }

    /* 5. Two-Column Price Grid (Harga Masuk | Harga Terakhir / Keluar / Target) */
    ctx.fillStyle = "#8B95A5";
    ctx.font = "500 28px " + F_SANS;
    ctx.fillText("Harga Masuk", 76, 822);
    ctx.fillText(M.refLabel, 555, 822);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "700 46px " + F_MONO;
    ctx.fillText(fmtPx(M.entry), 76, 884);
    ctx.fillText(fmtPx(M.refPx), 555, 884);

    /* Extra Row: SL / TP / RR if present */
    if (M.sl != null || M.tp != null) {
      ctx.fillStyle = "rgba(255,255,255,0.035)";
      ctx.strokeStyle = "rgba(255,255,255,0.08)";
      ctx.lineWidth = 2;
      rrect(ctx, 76, 946, 928, 126, 18);
      ctx.fill();
      ctx.stroke();

      ctx.font = "500 23px " + F_SANS;
      ctx.fillStyle = "#8B95A5";
      ctx.fillText("Stop Loss", 108, 990);
      ctx.fillText("Target TP", 435, 990);
      ctx.fillText("Risk : Reward", 765, 990);

      ctx.font = "700 32px " + F_MONO;
      ctx.fillStyle = "#FCA5A5";
      ctx.fillText(fmtPx(M.sl), 108, 1038);
      ctx.fillStyle = "#6EE7B7";
      ctx.fillText(fmtPx(M.tp), 435, 1038);
      var rrStr = "\u2014";
      if (M.entry != null && M.sl != null && M.tp != null && Math.abs(M.entry - M.sl) > 0) {
        rrStr = "1 : " + (Math.abs(M.tp - M.entry) / Math.abs(M.entry - M.sl)).toFixed(2);
      }
      ctx.fillStyle = "#E5E7EB";
      ctx.fillText(rrStr, 765, 1038);
    }

    /* 6. Footer Bar + Verified QR Code */
    ctx.fillStyle = "#1B212A";
    ctx.fillRect(0, 1142, W, 2);

    /* Qkuk Terminal Brand Mark */
    drawHexMark(ctx, 112, 1236, 32, "#6EE7B7", 4.5, "#6EE7B7");

    ctx.fillStyle = "#6EE7B7";
    ctx.font = "700 28px " + F_MONO;
    ctx.fillText("QKUK", 162, 1226);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 50px " + F_SANS;
    ctx.fillText("TERMINAL", 160, 1280);

    /* Futures pill tag beside QKUK */
    ctx.fillStyle = "rgba(110,231,183,0.12)";
    ctx.strokeStyle = "rgba(110,231,183,0.4)";
    ctx.lineWidth = 1.5;
    rrect(ctx, 256, 1200, 124, 30, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#6EE7B7";
    ctx.font = "700 17px " + F_MONO;
    ctx.fillText("FUTURES", 278, 1221);

    ctx.fillStyle = "#9CA3AF";
    ctx.font = "500 24px " + F_MONO;
    ctx.fillText("luthfihadi78.github.io/qkuk", 76, 1344);

    /* QR Code Square on Bottom Right */
    drawQr(ctx, 812, 1190, 192);
  }

  function showToast(msg) {
    if (!modal) return;
    var el = modal.querySelector(".sh-toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("on"); }, 2600);
  }

  function refreshUI() {
    if (!modal) return;
    var c = modal.querySelector(".sh-canvas");
    renderCard(c);
    var pills = modal.querySelectorAll(".sh-lev-pill");
    Array.prototype.forEach.call(pills, function (b) {
      b.classList.toggle("on", Number(b.getAttribute("data-lev")) === state.lev);
    });
    var modeBtn = modal.querySelector(".sh-mode-btn");
    if (modeBtn) {
      var canTp = !!(state.item && state.item.tp != null && state.item.kind !== "closed");
      modeBtn.style.display = canTp ? "" : "none";
      modeBtn.textContent = state.useTp ? "Mode: Target TP" : "Mode: Harga Live";
      modeBtn.classList.toggle("on", state.useTp);
    }
    var privBtn = modal.querySelector(".sh-priv-btn");
    if (privBtn) {
      var hasUsd = !!(state.item && num(state.item.pnlUsd) != null);
      privBtn.style.display = hasUsd ? "" : "none";
      privBtn.classList.toggle("on", state.hideUsd);
      privBtn.textContent = state.hideUsd ? "Nominal $ Disembunyikan" : "Sembunyikan $";
    }
  }

  function downloadBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 300);
  }

  function ensureModal() {
    if (modal) return modal;
    var wrap = document.createElement("div");
    wrap.id = "qk-share-modal";
    wrap.className = "sh-modal";
    wrap.hidden = true;
    wrap.innerHTML =
      '<div class="sh-backdrop"></div>' +
      '<div class="sh-dialog" role="dialog" aria-modal="true" aria-label="Bagikan Kartu Futures Qkuk Terminal">' +
        '<div class="sh-head">' +
          '<div><b>Bagikan Kartu Futures</b><span>Qkuk Terminal \u00b7 1080\u00d71440 PNG</span></div>' +
          '<button type="button" class="sh-close" aria-label="Tutup">\u2715</button>' +
        '</div>' +
        '<div class="sh-canvas-wrap">' +
          '<canvas class="sh-canvas" width="1080" height="1440"></canvas>' +
        '</div>' +
        '<div class="sh-controls">' +
          '<div class="sh-pills" role="group" aria-label="Leverage">' +
            '<span class="sh-lbl">Leverage</span>' +
            '<button type="button" class="sh-pill sh-lev-pill" data-lev="1">1x</button>' +
            '<button type="button" class="sh-pill sh-lev-pill" data-lev="5">5x</button>' +
            '<button type="button" class="sh-pill sh-lev-pill" data-lev="10">10x</button>' +
            '<button type="button" class="sh-pill sh-lev-pill" data-lev="20">20x</button>' +
          '</div>' +
          '<div class="sh-pills">' +
            '<button type="button" class="sh-pill sh-mode-btn">Mode: Harga Live</button>' +
            '<button type="button" class="sh-pill sh-priv-btn">Sembunyikan $</button>' +
          '</div>' +
        '</div>' +
        '<div class="sh-toast" aria-live="polite"></div>' +
        '<div class="sh-actions">' +
          '<button type="button" class="sh-btn sh-btn-primary">\u2b07\ufe0f Download Gambar PNG</button>' +
          '<button type="button" class="sh-btn sh-btn-sec">\ud83d\udce4 Bagikan Sekarang</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(wrap);
    modal = wrap;

    var close = function () { wrap.hidden = true; };
    wrap.querySelector(".sh-backdrop").addEventListener("click", close);
    wrap.querySelector(".sh-close").addEventListener("click", close);
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && wrap && !wrap.hidden) close();
    });

    Array.prototype.forEach.call(wrap.querySelectorAll(".sh-lev-pill"), function (b) {
      b.addEventListener("click", function () {
        state.lev = Number(b.getAttribute("data-lev")) || 10;
        refreshUI();
      });
    });
    wrap.querySelector(".sh-mode-btn").addEventListener("click", function () {
      state.useTp = !state.useTp;
      refreshUI();
    });
    wrap.querySelector(".sh-priv-btn").addEventListener("click", function () {
      state.hideUsd = !state.hideUsd;
      refreshUI();
    });

    function getFilename() {
      var it = state.item || {};
      return "qkuk-" + String(it.sym || "SIGNAL").toUpperCase() + "-" +
        String(it.dir || "pos").toLowerCase() + "-" + Math.round(state.lev) + "x.png";
    }

    wrap.querySelector(".sh-btn-primary").addEventListener("click", function () {
      var c = wrap.querySelector(".sh-canvas");
      c.toBlob(function (blob) {
        if (!blob) return;
        downloadBlob(blob, getFilename());
        showToast("Gambar PNG berhasil diunduh");
      }, "image/png");
    });

    wrap.querySelector(".sh-btn-sec").addEventListener("click", function () {
      var c = wrap.querySelector(".sh-canvas");
      var it = state.item || {};
      var fname = getFilename();
      c.toBlob(function (blob) {
        if (!blob) return;
        var title = "Qkuk Terminal \u00b7 " + String(it.sym || "") + " " + String(it.dir || "").toUpperCase();
        var file = typeof File === "function" ? new File([blob], fname, { type: "image/png" }) : null;
        if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], title: title, text: title + " \u2014 " + SITE_URL })
            .then(function () { showToast("Berhasil dibagikan"); })
            .catch(function (err) {
              if (err && err.name !== "AbortError") {
                downloadBlob(blob, fname);
                showToast("Dialog share dibatalkan \u2014 PNG diunduh");
              }
            });
          return;
        }
        if (navigator.clipboard && window.ClipboardItem) {
          try {
            navigator.clipboard.write([new ClipboardItem({ "image/png": blob })])
              .then(function () { showToast("Gambar disalin ke clipboard (siap paste ke WA/TG)"); })
              .catch(function () {
                downloadBlob(blob, fname);
                showToast("Browser tidak izinkan share langsung \u2014 PNG diunduh");
              });
            return;
          } catch (e) {}
        }
        downloadBlob(blob, fname);
        showToast("PNG diunduh \u2014 siap dikirim ke teman");
      }, "image/png");
    });

    return wrap;
  }

  function openModal(item) {
    ensureModal();
    state.item = item || {};
    var defLev = num(item && item.leverage);
    state.lev = (defLev && defLev > 0) ? Math.round(defLev) : 10;
    state.useTp = Boolean(item && item.kind === "signal" && item.exit == null && item.last == null && item.tp != null);
    state.hideUsd = false;
    modal.hidden = false;
    refreshUI();
    if (!avatarReady) {
      var prevOnload = avatarImg.onload;
      avatarImg.onload = function () {
        avatarReady = true;
        if (typeof prevOnload === "function") prevOnload();
        if (modal && !modal.hidden) refreshUI();
      };
    }
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        if (modal && !modal.hidden) refreshUI();
      });
    }
  }

  function refreshLast(sym, px) {
    if (modal && !modal.hidden && state.item &&
        String(state.item.sym || "").toUpperCase() === String(sym || "").toUpperCase()) {
      var p = num(px);
      if (p != null) {
        state.item.last = p;
        refreshUI();
      }
    }
  }

  window.QKUK_SHARE = { open: openModal, refreshLast: refreshLast };
})();
