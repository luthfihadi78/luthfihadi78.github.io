/* Editor lokal Qkuk. Tidak memanggil API bursa, mengirim posting, atau menyimpan data akun. */
(function () {
  "use strict";
  const DAY = 86400000;
  const wib = (ms = Date.now()) => new Date(ms + 7 * 3600000).toISOString().slice(0, 16);
  const today = () => wib().slice(0, 10);
  const instant = value => Date.parse(value + ":00+07:00");
  const dayAt = (date, n) => wib(instant(date + "T00:00") + n * DAY).slice(0, 10);
  const dateLabel = (date, opts = { weekday: "long", day: "numeric", month: "long" }) =>
    new Date(date + "T00:00Z").toLocaleDateString("id-ID", { ...opts, timeZone: "UTC" });
  const stamp = date => date.replace("T", " ") + " WIB";
  const formats = { feed: "Instagram · Caption", video: "Reels / TikTok · Naskah", slides: "Carousel · 5 slide",
    prompt: "Prompt video · 60 detik + SS", thread: "X / Threads · Utas", chat: "Telegram / WhatsApp" };
  const menus = { ideas: "Ide harian", recap: "Rekap trade", signal: "Sinyal gratis", learn: "Edukasi", brief: "Berita",
    calendar: "Kalender", posts: "Riwayat", daytrade: "Jurnal bot", news: "Video AI", queue: "Antrean & A/B" };
  const sources = {
    gas: ["Ethereum.org · Gas", "https://ethereum.org/id/gas/"],
    op: ["Ethereum.org · OP Mainnet", "https://ethereum.org/id/layer-2/networks/optimism/"],
    orders: ["Investor.gov · Jenis order", "https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-bulletins-14"],
    plan: ["CME Group · Rencana trading", "https://www.cmegroup.com/education/courses/trading-psychology/making-it-real"]
  };
  // Setiap seri memiliki tujuh pelajaran, bergilir menurut tanggal WIB.
  const lessons = [
    ["Day trading", "Sebelum candle pertama", "Apa yang bikin kamu batal entry hari ini?",
      "Tandai area yang mau diamati sebelum sesi dimulai. Tulis apa yang harus terlihat saat harga sampai di sana.",
      "Contoh latihan hari ini, tunggu candle menutup kembali di atas area itu. Jika sampai sesi selesai tidak terjadi, catat alasan melewatkannya.",
      "Rekam chart kosong, gambar satu zona lalu tunjukkan jam penutupan candle.", "plan"],
    ["Day trading", "Tembus atau cuma menyentuh?", "Wick lewat garis. Apakah harga bertahan di sana?",
      "Pisahkan titik tertinggi candle dari harga penutupannya. Tandai batas atas rentang sebelumnya dengan satu garis.",
      "Bandingkan dua candle yang sama-sama melewati batas itu. Mana yang akhirnya tutup di dalam rentang?",
      "Bekukan layar sebelum candle tutup, lalu buka hasilnya.", ""],
    ["Day trading", "Satu chart, dua skenario", "Kalau analisismu keliru, kapan kamu akan tahu?",
      "Sebelum membuka sisi kanan chart, tulis dua kemungkinan. Harga bisa bertahan di atas batas kemarin atau kembali ke dalam rentang.",
      "Untuk setiap kemungkinan, tulis satu bukti yang akan membatalkan dugaanmu. Buka candle berikutnya satu per satu.",
      "Bagi layar menjadi dua sketsa dengan warna berbeda.", "plan"],
    ["Day trading", "Hari tanpa transaksi", "Apa yang bisa masuk jurnal saat tidak ada entry?",
      "Simpan tangkapan layar area yang dipantau. Tandai syarat yang terpenuhi dan satu syarat yang masih kurang.",
      "Saat sesi selesai, cek apakah keputusanmu sesuai rencana awal. Catat juga godaan untuk mengejar harga.",
      "Tampilkan checklist tiga baris dan biarkan satu kotak kosong.", "plan"],
    ["Day trading", "Bedah satu trade yang rugi", "Kalau hasil akhirnya ditutup, apakah prosesnya masih masuk akal?",
      "Sembunyikan hasil, lalu baca alasan masuk dan batas batal yang ditulis sebelum transaksi.",
      "Buka hasilnya. Pisahkan kerugian yang sesuai rencana dari pelanggaran aturan. Pilih satu hal untuk diuji besok.",
      "Samarkan saldo dan identitas akun, tampilkan catatan sebelum dan sesudah.", "plan"],
    ["Day trading", "Dua timeframe, satu pertanyaan", "Kenapa chart 5 menit terlihat ramai di dalam satu candle 1 jam?",
      "Tandai awal dan akhir satu jam yang sudah selesai. Pada data lengkap, satu jam itu terdiri dari 12 candle lima menit.",
      "Cari harga tertinggi dan terendah dari 12 candle tersebut, lalu cocokkan dengan wick pada grafik satu jam di bursa yang sama.",
      "Zoom dari 1 jam ke 5 menit dengan kedua batas waktu tetap terlihat.", ""],
    ["Day trading", "Rekap sesi tanpa pilih-pilih", "Apakah kamu juga mencatat setup yang gagal?",
      "Beri setiap rencana satu status. Pisahkan yang dieksekusi, dibatalkan, dan masih menunggu.",
      "Ambil satu contoh dari tiap kelompok yang ada. Sebut jumlah sampel dan tandai simulasi secara terpisah dari transaksi nyata.",
      "Buat tiga kolom di layar dan pindahkan kartu jurnal satu per satu.", "plan"],

    ["Trading dasar", "Mengukur risiko dengan R", "Dua target berbeda bisa punya rasio yang sama.",
      "Misalkan entri long di 100, stop di 98 dan target di 104. Jarak ke stop adalah 2 satuan atau 1R dalam rencana ini.",
      "Jarak ke target 4 satuan, jadi rasionya 2R sebelum biaya. Rasio ini tidak memberi tahu seberapa sering target tercapai.",
      "Gambar garis di 98, 100, 104. Beri label 1R dan 2R.", ""],
    ["Trading dasar", "Kenapa harga fill bisa beda?", "Angka terakhir di layar belum tentu harga yang kamu dapat.",
      "Market order mencari likuiditas yang tersedia. Jika jumlah di harga terbaik kurang, sisanya bisa terisi di level lain.",
      "Simulasikan beli dua unit. Satu terisi di 100 dan satu di 102. Rata-rata harganya 101, sebelum biaya.",
      "Gunakan dua baris order book ilustratif dan sorot rata-ratanya.", "orders"],
    ["Trading dasar", "Limit order belum terisi", "Sudah pasang harga, kenapa masih menunggu?",
      "Buy limit menetapkan batas harga beli tertinggi. Eksekusi bisa terjadi di batas tersebut atau lebih rendah.",
      "Jika harga tidak menjangkaunya atau likuiditas kurang, order bisa tetap terbuka. Cek jumlah yang benar-benar terisi.",
      "Tampilkan perbedaan status terbuka, parsial, dan selesai.", "orders"],
    ["Trading dasar", "Stop dan harga eksekusi", "Mengapa harga stop dan hasil akhirnya bisa berbeda?",
      "Pada stop-market, harga pemicu mengaktifkan market order. Harga eksekusi mengikuti likuiditas yang tersedia.",
      "Pada stop-limit ada batas harga tambahan. Saat harga bergerak melewatinya, order bisa tidak terisi. Cek aturan platform.",
      "Tandai pemicu dan fill sebagai dua peristiwa terpisah.", "orders"],
    ["Trading dasar", "Win rate belum cukup", "Bisa sering benar tapi hasil totalnya minus?",
      "Contoh simulasi sepuluh transaksi. Tujuh hasil positif masing-masing 1R menghasilkan 7R.",
      "Tiga hasil negatif masing-masing 3R berarti rugi 9R. Totalnya −2R sebelum biaya, meski tujuh dari sepuluh positif.",
      "Susun tujuh blok hijau kecil dan tiga blok merah besar.", ""],
    ["Trading dasar", "Biaya dalam jurnal", "Hasil di chart sama dengan hasil bersih?",
      "Buat dua kolom untuk hasil kotor dan biaya transaksi. Gunakan satuan yang sama di kedua kolom.",
      "Latihan sederhana, hasil kotor 0,6R dikurangi total biaya 0,1R menyisakan 0,5R. Catat biaya aktual setiap transaksi.",
      "Animasi angka di dua kolom, lalu tampilkan hasil pengurangan.", ""],
    ["Trading dasar", "Membaca satu candle", "Apa yang tidak bisa diceritakan satu candle?",
      "Baca harga buka, tertinggi, terendah dan tutup. Keempatnya merangkum satu periode.",
      "Coba gambar dua jalur dengan angka yang sama. Satu menyentuh high dulu dan lainnya low dulu. Urutannya tidak terlihat dari OHLC saja.",
      "Gambar dua jalur berbeda di samping satu candle yang sama.", ""],

    ["Web3", "Kenapa gas berubah?", "Kirim aset yang sama, kok biaya jaringannya beda?",
      "Di Ethereum, gas mengukur pekerjaan komputasi yang diperlukan transaksi. Harga per unit gas bisa berubah mengikuti permintaan.",
      "Bandingkan perkiraan biaya untuk aksi yang sama pada dua waktu berbeda. Catat jaringan dan waktunya tanpa mengirim transaksi.",
      "Perlihatkan dua estimasi tanpa alamat dompet atau saldo.", "gas"],
    ["Web3", "Biaya kirim dan swap", "Apa yang sebenarnya dihitung saat dompet menampilkan biaya?",
      "Transfer ETH sederhana dan interaksi dengan kontrak bisa membutuhkan jumlah gas berbeda.",
      "Bandingkan estimasi dua aksi di jaringan dan waktu yang sama. Pisahkan nominal aset yang dipindahkan dari biaya jaringan.",
      "Sorot jenis aksi dan estimasi gas pada dua layar simulasi.", "gas"],
    ["Web3", "Kenalan dengan OP Mainnet", "Dua jaringan berbeda bisa memakai ETH untuk biaya.",
      "OP Mainnet adalah jaringan lapisan kedua Ethereum yang menggunakan optimistic rollup. ETH dipakai untuk membayar biaya di sana.",
      "Saat membaca tutorial, cocokkan nama jaringan di dompet dan di aplikasi. Simbol token saja belum menjelaskan jaringannya.",
      "Sorot pemilih jaringan Ethereum dan OP Mainnet.", "op"],
    ["Web3", "Membaca satuan gwei", "Angka kecil di estimasi gas ini artinya apa?",
      "Satu gwei adalah sepermiliar ETH. Satuan ini membantu kita membaca harga per unit gas.",
      "Contoh hitungan, 21.000 unit gas dikali 2 gwei per unit menghasilkan 42.000 gwei atau 0,000042 ETH.",
      "Tulis konversi dari gwei ke ETH langkah demi langkah.", "gas"],
    ["Web3", "Gas limit dan gas terpakai", "Apakah batas gas selalu sama dengan pemakaian akhirnya?",
      "Gas limit menetapkan batas unit gas untuk transaksi. Jumlah yang benar-benar dipakai bisa lebih kecil.",
      "Ambil contoh transaksi publik yang sudah selesai. Bandingkan gas limit dengan gas used tanpa menampilkan identitas pemilik.",
      "Beri dua garis penanda pada data contoh di explorer.", "gas"],
    ["Web3", "Membandingkan jaringan", "Kalau dua aplikasi menampilkan token yang sama, apa yang perlu dicek?",
      "Mulai dari jaringan. Ethereum Mainnet dan OP Mainnet memiliki nama berbeda meski sama-sama memakai ETH untuk biaya.",
      "Buat tabel kecil berisi nama jaringan, token biaya, dan sumber dokumentasi. Cocokkan ketiganya saat membaca panduan.",
      "Tampilkan dua baris tabel dan tandai kolom jaringan.", "op"],
    ["Web3", "Transaksi gagal tetap bayar?", "Kenapa bisa ada biaya saat transaksi Ethereum gagal?",
      "Transaksi yang masuk blok lalu gagal saat dieksekusi tetap menggunakan sumber daya jaringan.",
      "Bandingkan status transaksi dengan gas yang sudah digunakan di explorer. Bedakan dengan permintaan yang kamu tolak di dompet sebelum disiarkan.",
      "Gunakan contoh publik dan sorot hanya status serta gas used.", "gas"]
  ];

  // ── Hashtag: maksimal 5, batas Instagram per post. Dari yang luas ke yang spesifik. ──
  const tagSet = (...list) => [...new Set(list.flat().filter(Boolean))].slice(0,5).join(" ");
  const coinTag = sym => "#" + coin(sym).replace(/[^A-Za-z0-9]/g,"");
  const categories = {
    geopolitik:["Geopolitik","Pisahkan yang sudah dikonfirmasi dari yang baru klaim, lalu tunjukkan gerak Bitcoin sesudah kabarnya keluar.","#Geopolitik"],
    makro:["Ekonomi & The Fed","Jelaskan angkanya dengan bahasa sehari-hari, lalu kenapa suku bunga atau dolar bisa menggerakkan crypto.","#TheFed"],
    bitcoin:["Bitcoin & ETF","Tunjukkan datanya di chart, lalu apa yang berubah buat trader minggu ini.","#BTC"],
    regulasi:["Regulasi","Siapa yang kena aturannya, mulai kapan, dan apa yang belum diputuskan.","#RegulasiCrypto"],
    keamanan:["Keamanan & hack","Ceritakan celahnya secara singkat, lalu satu langkah yang bisa dicek penonton di dompetnya sendiri.","#KeamananCrypto"],
    altcoin:["Altcoin & Web3","Jelaskan fungsinya dulu, baru harganya. Sebut satu hal yang masih perlu dibuktikan.","#Altcoin"]
  };
  function newsTags(d) {
    const t = d.headline.toLowerCase(), has = (...w) => w.some(x => new RegExp("\\b"+x+"\\b").test(t));
    return tagSet("#BeritaCrypto", has("iran","khamenei") && "#Iran", has("etf","etfs") && "#BitcoinETF", has("ethereum","eth","ether") && "#Ethereum",
      has("solana","sol") && "#Solana", has("xrp") && "#XRP", categories[d.category]?.[2], "#Bitcoin", "#CryptoIndonesia", "#Web3");
  }

  // ── Rekap trade: bahan video dari jurnal yang sudah ditutup. Nominal dolar tidak pernah ikut. ──
  const rText = r => (r < 0 ? "−" : "+") + Math.abs(r).toFixed(2).replace(".", ",") + "R";
  const coin = sym => sym.replace(/USDT$/, "").replace(/^1000(?=[A-Z])/, "");
  const sum = rows => rows.reduce((total,t) => total + t.r, 0);
  const clock = ms => wib(ms).slice(11);
  const shortDate = ms => dateLabel(wib(ms).slice(0,10), {day:"numeric",month:"short"});
  const hours = minutes => minutes == null ? "—" : minutes < 90 ? Math.round(minutes) + " menit" : (minutes/60).toFixed(1).replace(".",",") + " jam";
  // Cara kerja engine, bukan bukti untuk trade tertentu. Level tetap harus dicocokkan di chart.
  const engineNotes = {
    OB:["1 jam","ob"], OB2H:["2 jam","ob"], OB4H:["4 jam","ob"], OB1D:["1 hari","ob"],
    AMD:["30 menit / 1 jam","amd"], SMC4H:["4 jam","smc"], SMC_SWEEP:["","sweep"]
  };
  function engineReason(t) {
    const [tf,type] = engineNotes[t.kanal] || [];
    const down = t.dir === "short";
    if (type === "ob") return "Harga kembali menyentuh order block " + tf + " lalu " + (down ? "ditolak turun" : "memantul naik") + ". Cek FVG di dekat zona.";
    if (type === "amd") return "Harga bergerak sempit, " + (down ? "naik sebentar sebagai jebakan, lalu jebol ke bawah" : "turun sebentar sebagai jebakan, lalu tembus ke atas") + " (pola AMD).";
    if (type === "smc") return "Struktur 4 jam condong " + (down ? "turun" : "naik") + ". Cek BOS, order block dan FVG di chart.";
    if (type === "sweep") return "Likuiditas di " + (down ? "atas" : "bawah") + " tersapu, lalu harga berbalik dari order block.";
    return "";
  }
  const exits = { TP:"target kena", "TRAIL +":"trailing stop, terkunci untung", "TRAIL −":"trailing stop", SL:"stop loss kena", "DITUTUP BURSA":"ditutup di bursa" };
  const recapHooks = {
    timing:"Pembuka · Waktu entri", result:"Pembuka · Hasil akhir", why:"Pembuka · Kenapa entri", loss:"Pembuka · Yang rugi dulu"
  };
  const sides = rows => { const s = [...new Set(rows.map(t => t.dir))]; return s.length === 1 ? s[0] + " " : ""; };
  function recapHook(d, rows) {
    const n = rows.length, lose = rows.filter(t => t.r < 0).sort((a,b) => a.r-b.r)[0];
    if (d.hookKey === "timing") return (d.context?.trim() ? "Pasar tiba-tiba bergerak. " : "") + n + " posisi " + sides(rows) + "ini sudah terbuka duluan.";
    if (d.hookKey === "why") return "Kenapa " + rows[0].dir + " " + coin(rows[0].sym) + "? Jawabannya ada di satu zona.";
    if (d.hookKey === "loss" && lose) return coin(lose.sym) + " " + rText(lose.r) + ". Ini yang salah dibaca.";
    return n + " trade, hasilnya " + rText(sum(rows)) + ".";
  }
  function recapMaterial(d) {
    const rows = d.rows || [], all = d.all || {n:0,win:0,r:0};
    const title = "Day " + (d.day || 1) + " trading";
    const error = !rows.length ? "Pilih minimal satu trade yang sudah ditutup." :
      rows.some(t => !t.reason?.trim()) ? "Tulis alasan entri untuk " + rows.filter(t => !t.reason?.trim()).map(t => coin(t.sym)).join(", ") + "." :
      d.context?.trim() && !d.contextSource?.trim() ? "Isi sumber dan waktu kabar pasar." : "";
    const day = "Semua trade " + (d.label || "") + " · " + all.n + " ditutup, " + all.win + " untung, net " + rText(all.r);
    return { series:"Rekap trade", title, error, recap:d, rows:rows.map(t => [coin(t.sym),rText(t.r),t.r < 0]),
      hook:rows.length ? recapHook(d,rows) : "Pilih trade dari jurnal.",
      points:[rows.map(t => coin(t.sym) + " " + t.dir + " " + rText(t.r)).join(" · ") + (rows.length > 1 ? "\nTotal pilihan " + rText(sum(rows)) : ""),
        rows.map(t => coin(t.sym) + " — " + (t.reason?.trim() || "…")).join("\n"),
        [d.context?.trim() && "Kabar pasar — " + d.context.trim() + " (" + (d.contextSource?.trim() || "…") + ")", day + "."].filter(Boolean).join("\n")],
      cover:day, cta:"Follow @qkuklagi buat berita crypto, info sinyal dan seputar Web3.",
      visual:"Grafik candle 3D dari data asli. Sorot zona entri, lalu perlihatkan jalan harga sampai keluar.",
      tags:tagSet("#DayTrading","#JurnalTrading",rows[0] && coinTag(rows[0].sym),d.context?.trim() && "#Bitcoin","#CryptoIndonesia","#BelajarTrading") };
  }
  const saveRule = (d,kind) => "Simpan MP4, sampul, caption.txt dan subtitel di video conten creator/" + d.date + "/. Setelah selesai, catat ke Riwayat dengan catat_konten.py baru --jenis " + kind + ".";
  function newsPrompt(m) {
    const d = m.news, length = Number(d.length) || 45, at = part => String(Math.round(length*part)).padStart(2,"0");
    const span = (a,b,text) => at(a) + "–" + at(b) + " dtk / " + text;
    return [
      "Buat video berita Instagram Story QKUK berbahasa Indonesia, vertikal 9:16, 1080 × 1920, 30 fps, " + length + " detik (maksimal 60).",
      "Templat gaya: promo/qkuk_terminal_fitur_60s.mp4. Contoh berita: video conten creator/2027-01-02/03-berita-klaim-khamenei-crypto. Suara narator Umbriel, gaya ngobrol santai, takarir muncul per kata di area aman.",
      "\nBERITA" + (categories[d.category] ? " · " + categories[d.category][0] : ""),
      "Judul · " + m.title,
      "Sumber · " + (d.source.trim() || "BELUM DIISI") + (d.published ? " · " + stamp(d.published) : ""),
      d.link && "Tautan · " + d.link,
      "Fakta · " + (d.fact.trim() || "BELUM DICEK. Cari dan cocokkan dulu."),
      d.angle.trim() && "Sudut cerita · " + d.angle.trim(),
      "Hashtag · " + m.tags,
      "\nRISET DULU",
      "Cari kabar terbaru dan cocokkan minimal dua sumber. Tulis siapa yang mengatakan apa. Pisahkan yang dikonfirmasi, yang baru klaim dan yang dibantah. Jika kabarnya sudah berubah atau salah, beri tahu saya sebelum membuat video.",
      "Cek gerak Bitcoin dari candle asli pada jam kabar keluar. Jangan menyebut sebab-akibat yang tidak didukung sumber.",
      "\nALUR",
      span(0,.10,"Pembuka yang bikin berhenti scroll. Jika belum pasti, katakan sejak awal."),
      span(.10,.35,"Apa yang terjadi, siapa yang bilang, dan statusnya sekarang."),
      span(.35,.62,"Dampaknya ke crypto dengan angka dan chart asli, lalu alasannya dalam bahasa sederhana."),
      span(.62,.88,"Apa yang sebaiknya dilakukan sekarang. Tiga langkah singkat, tanpa ajakan beli atau jual."),
      span(.88,1,"Follow @qkuklagi buat berita crypto, info sinyal dan seputar Web3. Cantumkan “Bukan nasihat keuangan” dan jam status berita."),
      "\nATURAN",
      "Jangan menampilkan wajah buatan AI atau rekaman palsu. Jangan mendramatisir korban. Cantumkan sumber di layar.",
      saveRule(d,"berita")
    ].filter(Boolean).join("\n");
  }
  function recapPrompt(m) {
    const d = m.recap, rows = d.rows || [], length = Number(d.length) || 45;
    const at = part => String(Math.round(length*part)).padStart(2,"0");
    const span = (a,b,text) => at(a) + "–" + at(b) + " dtk / " + text;
    return [
      m.error && "DRAF · " + m.error,
      "Buat video Instagram Story QKUK berbahasa Indonesia, vertikal 9:16, 1080 × 1920, 30 fps, " + length + " detik (maksimal 60).",
      "Templat gaya: promo/qkuk_terminal_fitur_60s.mp4. Contoh rekap: video conten creator/2027-01-02/02-day1-short-pepe-fet-zro. Suara narator Umbriel, gaya ngobrol santai, takarir muncul per kata di area aman.",
      "\nJudul · " + (m.title + " " + sides(rows)).trim(),
      "Pembuka · " + m.hook,
      "\nDATA TRADE (jurnal bot live, waktu WIB)",
      ...rows.map((t,i) => (i+1) + ". " + t.sym + " " + t.dir.toUpperCase() + " · engine " + t.kanal +
        "\n   Entri " + priceText(t.entry) + (t.opened ? " pada " + shortDate(t.opened) + " " + clock(t.opened) : "") +
        " → keluar " + (t.exit ? priceText(t.exit) : "—") + " pada " + shortDate(t.closed) + " " + clock(t.closed) + " · " + hours(t.minutes) +
        "\n   Hasil " + rText(t.r) + " · " + (exits[t.status] || t.status.toLowerCase()) +
        "\n   Alasan entri · " + (t.reason?.trim() || "BELUM DIISI") + (t.agent ? "\n   Catatan agen · " + t.agent : "")),
      rows.length && "Total trade di video " + rText(sum(rows)) + " (" + rows.length + " trade).",
      m.cover + ".",
      "Hashtag · " + m.tags,
      d.context?.trim() && "\nKABAR PASAR\n" + d.context.trim() + "\nSumber · " + (d.contextSource?.trim() || "BELUM DIISI"),
      "\nALUR",
      span(0,.11,"Pembuka di atas. Gerakkan candle atau angka sejak frame pertama."),
      span(.11,.23,m.title + ". Munculkan koin satu per satu dengan hasil R, lalu totalnya."),
      span(.23,.62,"Bedah grafik tiap koin dengan singkat. Gambar zona dari alasan entri, tandai titik entri dan stop loss, lalu jalankan candle sampai keluar."),
      span(.62,.80,d.context?.trim() ? "Kabar pasar dan sumbernya. Cocokkan jamnya dengan jam entri. Jika posisi sudah terbuka sebelum kabar keluar, katakan bot tidak tahu kabar itu." : "Tunjukkan apa yang menggerakkan harga setelah entri. Jika penyebabnya tidak diketahui, katakan begitu."),
      span(.80,.88,"Perlihatkan hasil semua trade pada periode itu, termasuk yang rugi."),
      span(.88,1,m.cta + " Tahan @qkuklagi sampai frame terakhir. Cantumkan “Bukan nasihat keuangan. Futures berisiko tinggi.”"),
      "\nATURAN",
      "Ambil candle Binance Futures yang asli. Cocokkan order block, FVG dan level dengan data sebelum digambar. Jika alasan entri tidak terbukti di chart, beri tahu saya dan jangan digambar.",
      "Jangan tampilkan saldo, nominal dolar, leverage atau ukuran posisi. Jangan menjanjikan hasil atau membuat sinyal baru.",
      saveRule(d,"day-trading --hari " + (d.day || 1))
    ].filter(Boolean).join("\n");
  }

  const node = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  function box(cls, ...children) {
    const n = node("div", cls);
    n.append(...children);
    return n;
  }
  function button(text, fn, cls = "cr-btn-sec") {
    const b = node("button", cls, text);
    b.type = "button";
    b.addEventListener("click", fn);
    return b;
  }
  function input(label, value, fn, type = "text", hint = "") {
    const wrap = node("label", "cd-field", label);
    const control = node(type === "area" ? "textarea" : "input", type === "area" ? "cr-ta" : "cr-in");
    if (type !== "area") control.type = type;
    control.value = value || "";
    control.placeholder = hint;
    control.addEventListener("input", () => fn(control.value));
    wrap.append(control);
    return wrap;
  }
  function select(label, choices, value, fn) {
    const s = node("select", "cr-select");
    s.setAttribute("aria-label", label);
    Object.entries(choices).forEach(([id, title]) => s.add(new Option(title, id)));
    s.value = value;
    s.addEventListener("change", () => fn(s.value));
    return s;
  }
  const section = title => box("cr-col", node("h3", "", title));
  const note = text => node("p", "cd-note", text);
  const tag = text => node("span", "cd-tag", text);
  function file(text, name, type = "text/plain") {
    const url = URL.createObjectURL(new Blob([text], {type: type + ";charset=utf-8"}));
    const a = node("a");
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  function daily(date, series, round = 0) {
    return series * 7 + (Math.floor(instant(date + "T12:00") / DAY) + round) % 7;
  }
  function draft(mode, index = 0, date = today()) {
    const d = { mode, index, date, time: ["08:00", "12:00", "19:30"][Math.floor(index / 7)],
      status: "Draf", format: "feed", ratio: "4:5", edits: {}, hook: 0 };
    if (mode === "signal") Object.assign(d, {time:wib().slice(-5), format: "chat", side: "LONG", tf: "15m",
      until: wib(Date.now() + 3600000), pair: "", entry: "", sl: "", tp: "", reason: ""});
    if (mode === "recap") Object.assign(d, {time:wib().slice(-5), format:"prompt", ratio:"9:16", day:1, length:"45", period:"", rows:[],
      all:null, label:"", hookKey:"result", context:"", contextSource:""});
    if (mode === "brief") Object.assign(d, {time:wib().slice(-5), format:"prompt", ratio:"9:16", length:"45", category:"", link:"",
      headline: "", source: "", published: "", fact: "", angle: "", checked: false});
    return d;
  }
  // Bersihkan ekor desimal hasil aritmetika saat menampilkan harga. Jangan ubah data bot.
  function priceText(value) {
    if (typeof value!=="number" && !/^\d+(\.\d+)?$/.test(value)) return value;
    const number=Number(value);
    if (!Number.isFinite(number) || number<=0) return value;
    const precise=Number(number.toPrecision(15));
    const displayed=Math.abs(precise-number)>number*Number.EPSILON ? number : precise;
    return displayed.toLocaleString("en-US",{useGrouping:false,maximumFractionDigits:20});
  }
  function levelError(d) {
    if (!d.tf) return "Pilih timeframe untuk skenario.";
    if (!/^[A-Z0-9]{2,18}USDT$/.test(d.pair)) return "Isi pasangan USDT, misalnya BTCUSDT.";
    const prices = [d.entry, d.sl, d.tp].map(priceText);
    if (prices.some(v => v.length > 20 || !/^\d+(\.\d+)?$/.test(v) || !Number.isFinite(+v) || +v <= 0)) return "Isi tiga harga positif. Gunakan titik untuk desimal.";
    const [e, s, t] = prices.map(Number);
    const long = d.side === "LONG";
    if (!(long ? s < e && e < t : t < e && e < s)) return long ? "LONG perlu SL < entri < TP." : "SHORT perlu TP < entri < SL.";
    if (!Number.isFinite(Math.abs((t-e)/(e-s)))) return "Periksa jarak antara harga entri, stop dan target.";
    return "";
  }
  function signalError(d,issue=levelError(d)) {
    if (issue) return issue;
    if (!(instant(d.until) > Date.now())) return "Skenario kedaluwarsa. Periksa kembali level dan waktu WIB.";
    if (!d.reason.trim()) return "Jelaskan pemicu dan kondisi yang membatalkan skenario.";
    return "";
  }
  function newsError(d) {
    if (![d.headline, d.source, d.fact, d.angle].every(v => v.trim())) return "Lengkapi judul, sumber, fakta, dan dampak yang perlu dipantau.";
    if (!(instant(d.published) <= Date.now())) return "Isi waktu terbit sumber dalam WIB, paling lambat sekarang.";
    return d.checked ? "" : "Cocokkan dengan sumber asli sebelum mengekspor.";
  }
  function material(d) {
    if (d.mode === "recap") return recapMaterial(d);
    if (d.mode === "signal") {
      const issue=levelError(d);
      const error = signalError(d,issue);
      const title = (d.pair || "Pair USDT") + " · " + d.side;
      const levels = [["Entri", priceText(d.entry)], ["SL", priceText(d.sl)], ["TP", priceText(d.tp)]];
      const [e,s,t]=levels.map(([,v])=>Number(v));
      const rr = issue ? "—" : Math.abs((t-e) / (e-s)).toFixed(2);
      const interval = { "5m":5, "15m":15, "30m":30, "1h":60, "2h":120, "4h":240, "1d":"D" }[d.tf];
      const chart = interval && !issue ?
        "https://www.tradingview.com/chart/?symbol=BINANCE%3A" + d.pair + ".P&interval=" + interval : "";
      return { series: "Sinyal gratis", title, levels, error, chart, indicators:d.indicators?.trim(),
        hook: title + " · " + d.tf + " · Skenario edukasi",
        points: [levels.map(([k,v]) => k + " " + (v || "—")).join("  /  "),
          "Target " + rr + "R sebelum biaya. " + (d.reason.trim() || "Lengkapi alasan dan batas batal."),
          (d.origin || "Skenario manual") + " · Batas waktu " + (d.until ? stamp(d.until) : "—")],
        cover: d.tf + "   /   " + rr + "R   /   " + (d.until ? stamp(d.until) : "—"),
        cta: "Harga bisa berubah dan stop bisa terisi di harga berbeda. Tidak ada jaminan hasil.",
        visual: "Tandai entri, batas batal dan target. Perlihatkan waktu berlakunya.", tags: tagSet(!issue && coinTag(d.pair),"#SinyalCrypto","#ManajemenRisiko","#BelajarTrading","#CryptoIndonesia") };
    }
    if (d.mode === "brief") {
      const title = d.headline.trim() || "Berita crypto";
      return { series: "Berita crypto", title, hook: title, error: newsError(d),
        points: [d.fact.trim() || "Ringkasan fakta", "Yang perlu dipantau — " + (d.angle.trim() || "…"),
          "Sumber — " + (d.source.trim() || "…") + " · " + (d.published ? stamp(d.published) : "…")],
        cover: (d.source || "Cek sumber asli") + (d.published ? " · " + stamp(d.published) : ""),
        cta: "Apa yang masih perlu dikonfirmasi?", visual: "Tampilkan sumber dan waktu, lalu pisahkan fakta dari analisismu.", tags: newsTags(d), news:d };
    }
    const [series, title, question, one, two, visual, ref] = lessons[d.index];
    const hook = [question, title + " dalam satu contoh.", "Catatan hari ini — " + title.toLowerCase() + "."][d.hook];
    return { series, title, hook, points: [one, two], cover: hook === question ? question : one,
      cta: d.cta?.trim() || "Bagian mana yang mau kamu coba dulu?", visual, ref,
      tags: series === "Web3" ? "#Web3 #Ethereum #Blockchain #BelajarCrypto #CryptoIndonesia" :
        series === "Day trading" ? "#DayTrading #BelajarTrading #JurnalTrading #TradingCrypto #CryptoIndonesia" :
        "#BelajarTrading #TradingPemula #ManajemenRisiko #TradingCrypto #CryptoIndonesia" };
  }
  function videoPrompt(m) {
    if (m.recap) return recapPrompt(m);
    if (m.news) return newsPrompt(m);
    const signal=!!m.levels;
    return [
      signal && m.error && "DRAF RISET · Jangan sebarkan sebagai sinyal aktif. " + m.error,
      "Buat video edukasi QKUK berbahasa Indonesia, vertikal 9:16, 1080 × 1920, 30 fps, 60 detik.",
      "Acuan gaya qkuk_terminal_fitur_60s.mp4. Gunakan latar gelap, aksen mint, tipografi putih, animasi data dan narasi santai. Jaga subtitel dalam area aman.",
      "\nMateri · " + m.series + " · " + (signal ? m.hook : m.title), ...m.points,
      m.indicators && "Catatan indikator · " + m.indicators,
      m.chart && "Cek instrumen dan timeframe di TradingView · " + m.chart,
      m.ref && "Sumber · " + sources[m.ref].join(" · "),
      "\n00–05 dtk / " + (signal ? "Buka dengan pertanyaan tentang alasan dan risiko " + m.title + "." : m.hook),
      ...(signal ? [
        "05–20 dtk / Animasikan candle yang telah ditutup sebelum entri atau waktu analisis. Tunjukkan struktur dan volume jika terverifikasi. Bedakan waktu masuk bot, waktu referensi dan batas skenario dalam WIB.",
        "20–38 dtk / Jelaskan indikator dengan bahasa sederhana. Tunjukkan bukti di chart dan satu alasan untuk menunggu. Pisahkan observasi, catatan agen dan eksekusi bot. Jangan mengarang pemicu atau memakai candle masa depan.",
        "38–52 dtk / " + m.visual + " Sebut target dalam R sebelum biaya. Jangan menyatakan hasil posisi. " + m.cta,
        "Jika data belum tersedia, minta bukti dan tandai bagian yang belum terverifikasi. Jangan membuat harga, indikator, hasil atau rekomendasi baru."
      ] : [
        "05–20 dtk / " + m.points[0],
        "20–38 dtk / " + m.points[1] + " " + m.visual,
        "38–52 dtk / " + "Rangkum satu contoh. " + m.cta
      ]),
      "\n52–60 dtk / Tampilkan screenshot asli terlampir (SS-penutup.png) utuh sampai frame terakhir. Pertahankan aspek gambar, tanpa potongan, teks tambahan, perubahan angka atau outro. Jika lampiran tidak ada, minta SS asli."
    ].filter(Boolean).join("\n");
  }
  function compose(m, format) {
    if (format === "prompt") return videoPrompt(m);
    const parts = [m.hook, ...m.points, m.cta];
    const credit = m.ref ? "Referensi · " + sources[m.ref][0] : "";
    if (format === "slides" || format === "video") {
      const frames = parts.length === 5 ? parts : [m.title, ...parts];
      const times = ["00–05", "05–20", "20–40", "40–52", "52–60"];
      return frames.map((p,i) => (format === "slides" ? "Slide " + (i + 1) : times[i] + " dtk") + "  /  " + p).concat(credit).filter(Boolean).join("\n\n");
    }
    if (format === "thread") return parts.map((p,i) => (i + 1) + "/" + parts.length + "  " + p).join("\n\n") + (credit ? "\n" + credit : "");
    if (format === "chat") return [m.series.toUpperCase(), ...parts, credit].filter(Boolean).join("\n");
    return [...parts, credit, m.tags].filter(Boolean).join("\n\n");
  }

  // Gambar pratinjau dan berkas unduhan memakai kanvas yang sama.
  function poster(canvas, m, ratio, date) {
    const h = ratio === "4:5" ? 1350 : 1920;
    canvas.width = 1080;
    canvas.height = h;
    const c = canvas.getContext("2d");
    const accent = m.series === "Web3" ? "#94dcff" : m.series === "Trading dasar" ? "#f2cd83" : "#76efbd";
    const gradient = c.createLinearGradient(0, 0, 880, h);
    gradient.addColorStop(0, "#162f28");
    gradient.addColorStop(1, "#06100f");
    c.fillStyle = gradient;
    c.fillRect(0,0,1080,h);
    c.strokeStyle = "#abdcc315";
    c.lineWidth = 2;
    for (let i = 0; i < h; i += 72) {
      c.beginPath(); c.moveTo(i,0); c.lineTo(i,h); c.moveTo(0,i); c.lineTo(1080,i); c.stroke();
    }
    function line(text,x,y,font,color,width) {
      c.fillStyle = color; c.font = font; c.fillText(text,x,y,width);
    }
    function paragraph(text,y,size,rows,color) {
      const font = "bold " + size + "px Arial, sans-serif";
      c.font = font;
      const lines = [];
      let row = "";
      for (const word of text.split(/\s+/)) {
        if (row && c.measureText(row + " " + word).width > 875) { lines.push(row); row = ""; }
        row += (row ? " " : "") + word;
      }
      lines.push(row);
      lines.slice(0,rows).forEach((v,i) => line(v + (i === rows-1 && lines.length > rows ? "…" : ""),
        84, y + i * size * 1.11, font, color, 885));
    }
    const offset = h === 1920 ? 200 : 0;
    c.translate(0,offset);
    line(">_ QKUK",84,120,"bold 46px monospace",accent,450);
    line(date,704,120,"34px monospace","#d5e9df",300);
    c.fillStyle=accent; c.fillRect(84,175,912,4);
    line(m.series.toUpperCase(),84,277,"bold 38px monospace",accent,880);
    paragraph(m.title,405,m.slide ? 72 : 96,m.slide ? 2 : 3,"#f4fcf9");
    if (m.slide) {
      paragraph(m.slide,640,50,8,"#f4fcf9");
      c.fillStyle=accent;
      c.fillRect(84,1135,912*m.page/5,8);
    } else if (m.rows) {
      m.rows.slice(0,4).forEach(([label,value,loss],i) => {
        const y = 610 + i * 112;
        line(label,84,y,"bold 62px Arial, sans-serif","#f4fcf9",430);
        line(value,560,y,"bold 74px monospace",loss ? "#ffa99d" : accent,436);
      });
      paragraph(m.cover,1060,34,3,"#ccdfd6");
    } else if (m.levels) {
      m.levels.forEach(([label,value],i) => {
        const y = 640 + i * 116;
        line(label,84,y,"42px monospace","#ccdfd6",250);
        line(value || "—",365,y,"bold 68px monospace",i === 1 ? "#ffa99d" : accent,600);
      });
      line(m.cover,84,1020,"bold 35px monospace","#ecfff6",910);
      line("Edukasi · Target sebelum biaya · Hasil bisa berbeda",84,1100,"32px Arial",accent,910);
    } else {
      paragraph(m.cover,730,48,3,accent);
      // Motif gelombang geometris, tanpa sumbu atau angka pasar.
      for (let j=0;j<24;j++) {
        c.strokeStyle=accent; c.globalAlpha=0.35 + j*0.022; c.lineWidth=3;
        c.beginPath(); c.moveTo(-10,1090+j*4);
        c.bezierCurveTo(390,1090-j*12,510,790+j*22,1100,1050-j*7);
        c.stroke();
      }
      c.globalAlpha=1;
    }
    line("@qkuklagi",84,1240,"bold 40px monospace","#f4fcf9",430);
    line(m.error ? "DRAF" : "QKUK  /  TERMINAL",630,1240,"32px monospace",accent,370);
  }

  const STORAGE = "qkuk.creator.planner.v1";
  function createDesk({ go, trades, history, snapshot, toVideo }) {
    let mode, current, repaint, dataNotice = "";
    const working = {};
    let selectedDate = today(), round = 0, filter = "Semua", newsFilter = "Semua", postMonth = today().slice(0,7), postDay = "", openPost = "";
    const sourceLink = url => { const a=node("a","cd-link","Buka artikel asli ↗"); a.href=url; a.target="_blank"; a.rel="noopener noreferrer"; return a; };
    const ago = at => { const m = at ? (Date.now()-instant(at))/60000 : NaN; return !(m >= 0) ? "" : m < 60 ? Math.round(m) + " mnt lalu" : m < 1440 ? Math.round(m/60) + " jam lalu" : Math.round(m/1440) + " hari lalu"; };
    function read() {
      try {
        const list = JSON.parse(localStorage.getItem(STORAGE) || "[]");
        if (Array.isArray(list)) return list;
      } catch (_) {}
      return null;
    }
    function store(list) {
      try {
        localStorage.setItem(STORAGE, JSON.stringify(list));
        return true;
      } catch (_) { return false; }
    }
    function remember() {
      working[mode] = current;
      try { sessionStorage.setItem(STORAGE + "." + mode, JSON.stringify(current)); }
      catch (_) { dataNotice = "Penyimpanan sesi tidak tersedia. Unduh TXT sebelum menutup halaman."; }
    }
    function loadDraft(key) {
      if (working[key]) return working[key];
      try {
        const d = JSON.parse(sessionStorage.getItem(STORAGE + "." + key));
        if (d && d.mode === key && lessons[d.index] && formats[d.format] && d.edits) return d;
      } catch (_) {}
      return draft(key, key === "ideas" ? daily(today(),0) : 0);
    }
    function discard() {
      return !current.dirty || confirm("Ganti draf yang belum disimpan? Simpan dulu ke kalender untuk mempertahankannya.");
    }
    function choose(next) {
      if (!discard()) { repaint(); return; }
      current = next;
      remember();
      repaint();
      if (mode === "ideas" && matchMedia("(max-width: 760px)").matches) document.querySelector("#creator .cd-editor")?.scrollIntoView({block:"start"});
    }
    function header(shell, key, token, pending) {
      const list = read() || [];
      const heading = box("cd-heading", box("",tag("QKUK  /  @qkuklagi"), node("h2", "", "Creator Studio")),
        box("cd-meta", node("span","",dateLabel(today()) + " · WIB"),
          button(token ? "Sesi Rust" : "Hubungkan Rust", () => go("connect"), "cd-connect")));
      const nav = node("nav","cd-nav");
      nav.setAttribute("aria-label","Menu Creator");
      Object.entries(menus).forEach(([id,label]) => {
        const b = button(label, () => go(id), "cd-tab");
        b.dataset.desk = id;
        if (id === key) b.setAttribute("aria-current","page");
        const count = id === "calendar" ? list.length : id === "queue" ? pending : 0;
        if (count) b.append(node("span","",count));
        nav.append(b);
      });
      shell.append(heading,nav);
    }

    function ideaSource() {
      const panel = section("Agenda 7 hari");
      const days = box("cd-days");
      const start = today();
      if (!selectedDate || selectedDate < start || selectedDate > dayAt(start,6)) selectedDate = start;
      for (let i=0; i<7; i++) {
        const date = dayAt(start,i);
        const b = button(dateLabel(date,{weekday:"short"}), () => {
          selectedDate = date; round = 0;
          choose(draft(mode,daily(date,0),date));
        }, "cd-day");
        b.append(node("b","",date.slice(-2)));
        b.setAttribute("aria-label",dateLabel(date));
        b.setAttribute("aria-pressed",String(selectedDate === date));
        days.append(b);
      }
      panel.append(days, box("cd-between",tag(selectedDate === start ? "Hari ini" : dateLabel(selectedDate)),
        button("Putar ide ↻", () => {
          round = (round + 1) % 7;
          choose(draft(mode,daily(selectedDate,0,round),selectedDate));
        }, "cd-link")));
      for (let i=0;i<3;i++) {
        const index = daily(selectedDate,i,round);
        const next = draft(mode,index,selectedDate);
        const [series,title,hook] = lessons[index];
        const b = button("", () => choose(next), "cd-idea");
        b.append(tag(next.time + "  /  " + series), node("b","",title),note(hook));
        b.setAttribute("aria-pressed",String(index === current.index && current.date === selectedDate));
        panel.append(b);
      }
      panel.append(button("Lihat semua materi →", () => go("learn"), "cd-link"));
      return panel;
    }
    function library() {
      const panel = section("Bank materi");
      const list = box("cd-lessons");
      let query = "";
      function draw() {
        list.replaceChildren();
        lessons.forEach(([series,title,question],i) => {
          if (filter !== "Semua" && filter !== series || !lessons[i].join(" ").toLowerCase().includes(query)) return;
          const b = button("", () => {
            if (!discard()) return;
            current = draft(mode,i); remember(); draw(); refreshEditor();
            if (matchMedia("(max-width: 760px)").matches) document.querySelector("#creator .cd-editor").scrollIntoView();
          },"cd-idea");
          b.append(tag(series),node("b","",title),note(question));
          b.setAttribute("aria-pressed",String(current.index === i));
          list.append(b);
        });
        if (!list.children.length) list.append(note("Tidak ada materi yang cocok. Coba kata kunci lain."));
      }
      panel.append(input("Cari materi", "", v => {query=v.trim().toLowerCase();draw();}, "search", "Gas, candle, risiko…"),
        select("Seri materi",Object.fromEntries(["Semua","Day trading","Trading dasar","Web3"].map(v=>[v,v])),filter,v=>{filter=v;draw();}), list);
      draw();
      return panel;
    }
    function signalSource() {
      const d = current;
      const panel = section("Susun skenario");
      panel.append(button("Perbarui daftar dari terminal",repaint,"cd-link"));
      const data = snapshot();
      const age = Date.now() - Number(data?.epoch) * 1000;
      const eligible = age >= 0 && age < 900000 ? trades().filter(t => t.kind === "open" && t.entry && t.sl && t.tp) : [];
      if (eligible.length) {
        panel.append(select("Ambil level posisi bot", {manual:"Ambil level dari bot…",
          ...Object.fromEntries(eligible.map((t,i)=>["t"+i,t.sym + " · " + t.dir.toUpperCase() + " · " + t.kanal]))}, "manual", v=>{
          if (Date.now() - data.epoch * 1000 >= 900000) { repaint(); return; }
          const t = eligible[Number(v.slice(1))];
          if (!t) return;
          const next = draft(mode);
          Object.assign(next,{pair:t.sym, side:t.dir.toUpperCase(), tf:t.tf || "", entry:priceText(t.entry), sl:priceText(t.sl), tp:priceText(t.tp),
            origin:"Referensi posisi bot · " + stamp(wib(data.epoch * 1000)) + (t.openedAt ? " · Dibuka " + stamp(wib(t.openedAt)) : ""),
            indicators:t.indicators ? "Menurut agen · " + t.indicators : ""});
          choose(next);
        }));
      } else panel.append(note("Belum ada posisi bot live dengan level lengkap dari 15 menit terakhir. Buat skenario manual."));
      const origin = tag(d.origin || "Skenario manual");
      function change(k,v) {
        d[k] = v;
        if (!["until","reason","indicators"].includes(k)) {
          if (d.origin) { d.indicators=""; indicators.lastChild.value=""; }
          delete d.origin; origin.textContent="Skenario manual";
        }
        updateFields();
      }
      const times = ["5m","15m","30m","1h","2h","4h","1d"];
      if (d.tf && !times.includes(d.tf)) times.push(d.tf);
      const price = (name,k) => {
        const field = input(name,d[k],v=>change(k,v.trim().replace(",",".")),"text","0.00");
        field.lastChild.inputMode = "decimal";
        return field;
      };
      const indicators=input("Indikator untuk video",d.indicators,v=>change("indicators",v),"area","Contoh bukti dari chart, sumber dan TF");
      panel.append(origin, input("Pair USDT", d.pair, v=>change("pair",v.trim().toUpperCase()), "text","BTCUSDT"),
        box("cd-two",select("Arah", { LONG:"LONG",SHORT:"SHORT" },d.side,v=>change("side",v)),
          select("Timeframe",{"":"Pilih TF",...Object.fromEntries(times.map(v=>[v,v]))},d.tf,v=>change("tf",v))),
        price("Entri","entry"),box("cd-two",price("Stop loss","sl"),price("Target","tp")),
        input("Pemicu & batas batal",d.reason,v=>change("reason",v),"area","Apa syarat masuk? Kapan idenya batal?"),
        indicators,
        input("Berlaku sampai · WIB",d.until,v=>change("until",v),"datetime-local"),
        note("Rasio memakai jarak ke stop sebelum biaya dan slippage. Hanya bahan konten, tanpa order."));
      return panel;
    }
    function recapSource() {
      const d = current;
      const panel = section("Pilih trade");
      const closed = history().filter(t => t.closedAt && t.pnlR != null).sort((a,b) => b.closedAt-a.closedAt);
      const dayOf = t => wib(t.closedAt).slice(0,10);
      const inPeriod = key => closed.filter(t => key === "24h" ? t.closedAt > Date.now()-DAY : dayOf(t) === key);
      const describe = (key,rows) => (key === "24h" ? "24 jam terakhir" : key === today() ? "Hari ini" : key === dayAt(today(),-1) ? "Kemarin" :
        dateLabel(key,{weekday:"short",day:"numeric",month:"short"})) + " · " + rows.length + " trade · " + rText(rows.reduce((n,t) => n+t.pnlR,0));
      const keys = ["24h",...new Set(closed.map(dayOf))].filter(key => inPeriod(key).length).slice(0,15);
      panel.append(button("Muat jurnal terbaru dari terminal",repaint,"cd-link"));
      const row = t => ({ key:t.key, sym:t.sym, dir:t.dir, kanal:t.kanal, entry:t.entry, exit:t.exit, r:t.pnlR, status:t.status, closed:t.closedAt,
        opened:t.minutes == null ? null : t.closedAt - t.minutes*60000, minutes:t.minutes, agent:t.indicators, reason:engineReason(t) });
      // Total periode selalu dihitung dari semua trade, termasuk yang tidak dipilih.
      function setPeriod(key) {
        const list = inPeriod(key);
        d.period = key;
        d.label = key === "24h" ? "24 jam terakhir" : dateLabel(key,{day:"numeric",month:"long",year:"numeric"});
        d.all = {n:list.length, win:list.filter(t => t.pnlR > 0).length, r:list.reduce((n,t) => n+t.pnlR,0)};
      }
      const byR = key => inPeriod(key).sort((a,b) => b.pnlR-a.pnlR);
      function pick(list) {
        const old = new Map(d.rows.map(t => [t.key,t]));
        d.rows = list.map(t => old.get(t.key) || row(t));
      }
      const mixed = key => { const list = byR(key), low = list.at(-1); return low?.pnlR < 0 && list.length > 2 ? [...list.slice(0,2),low] : list.slice(0,3); };
      function commit() { updateFields(); repaint(); }
      if (!keys.length && !d.rows.length) {
        panel.append(note("Belum ada trade live yang ditutup di jurnal. Tunggu data terminal, lalu muat ulang."));
        return panel;
      }
      if (!d.period && keys.length) {
        d.day = Math.max(0,...posts().map(p => p.jenis === "day-trading" && p.hari || 0))+1;
        const yesterday = dayAt(today(),-1);
        setPeriod(keys.includes(yesterday) ? yesterday : keys.find(k => k !== "24h"));
        pick(mixed(d.period));
        remember();
      }
      if (keys.length) {
        const options = Object.fromEntries(keys.map(key => [" "+key,describe(key,inPeriod(key))]));
        if (!keys.includes(d.period)) options[" "+d.period] = (d.label || "Draf") + " · tersimpan di draf";
        panel.append(select("Periode trade",options," "+d.period,v => {
          const key = v.trim();
          if (!keys.includes(key)) return;
          setPeriod(key); d.rows = []; pick(mixed(key)); commit();
        }));
      }
      const all = d.all || {n:0,win:0,r:0};
      panel.append(box("cd-recap-sum",box("",node("b",all.r < 0 ? "is-loss" : "",rText(all.r)),tag("Net R periode")),
        box("",node("b","",all.win + "/" + all.n),tag("Untung")),box("",node("b",sum(d.rows) < 0 ? "is-loss" : "",rText(sum(d.rows))),tag("Dipilih"))));
      const list = keys.includes(d.period) ? inPeriod(d.period) : [];
      if (list.length) {
        panel.append(box("cr-act-row",button("Campur",() => { pick(mixed(d.period)); commit(); }),
          button("Profit terbesar",() => { pick(byR(d.period).filter(t => t.pnlR > 0).slice(0,3)); commit(); }),
          button("Yang rugi",() => { pick(byR(d.period).filter(t => t.pnlR < 0).reverse().slice(0,3)); commit(); })));
        const table = box("cd-recap-list");
        list.forEach(t => {
          const on = d.rows.some(x => x.key === t.key);
          const b = button("",() => {
            if (on) d.rows = d.rows.filter(x => x.key !== t.key);
            else if (d.rows.length < 4) d.rows.push(row(t));
            commit();
          },"cd-idea");
          b.disabled = !on && d.rows.length >= 4;
          b.append(box("cd-between",node("b","",coin(t.sym) + " " + t.dir),node("b",t.pnlR < 0 ? "is-loss" : "is-win",rText(t.pnlR))),
            note(t.kanal + " · tutup " + clock(t.closedAt) + " · " + hours(t.minutes) + " · " + (exits[t.status] || t.status.toLowerCase())));
          b.setAttribute("aria-pressed",String(on));
          table.append(b);
        });
        panel.append(table,note("Pilih sampai 4 koin. Net R periode tetap menghitung semua trade."));
      }
      d.rows.forEach(t => panel.append(input("Alasan entri " + coin(t.sym) + " · " + rText(t.r),t.reason,v => { t.reason=v; updateFields(); },"area",
        "Order block, FVG, sapuan likuiditas… Cek dulu di chart.")));
      if (d.rows.length) panel.append(note("Alasan awal diambil dari cara kerja engine. Cocokkan dengan chart sebelum dipakai."));
      const feed = snapshot()?.bot?.berita, item = feed?.berita;
      const change = key => v => { d[key]=v; updateFields(); };
      panel.append(input("Kabar pasar · opsional",d.context,change("context"),"area","Peristiwa yang menggerakkan harga setelah entri"),
        input("Sumber & waktu kabar",d.contextSource,change("contextSource"),"text","Nama media, tanggal dan jam WIB"));
      if (item?.judul) panel.append(button("Ambil kabar dari terminal: " + item.judul,() => {
        d.context=item.judul; d.contextSource=[].concat(item.sumber || []).join(", ") + " · dipantau " + (feed.dibuat || "—").replace("T"," ").slice(0,16) + " WIB"; commit();
      },"cd-link"));
      const day = input("Day ke-",String(d.day),v => { d.day=Math.max(1,Math.min(9999,parseInt(v,10) || 1)); updateFields(); },"number");
      day.lastChild.min = "1";
      panel.append(box("cd-two",day,select("Durasi video",{"30":"30 detik","45":"45 detik","60":"60 detik"},d.length,change("length"))),
        select("Gaya pembuka rekap",recapHooks,d.hookKey,change("hookKey")));
      return panel;
    }
    function newsSource() {
      const panel = section("Meja berita");
      panel.append(button("Perbarui judul dari terminal",repaint,"cd-link"));
      const d = current;
      const feed = snapshot()?.bot?.berita;
      const one = feed?.berita;
      const list = Array.isArray(feed?.daftar) && feed.daftar.length ? feed.daftar.filter(x => x?.judul) :
        one?.judul ? [{judul:one.judul,sumber:one.sumber}] : [];
      const names = x => [].concat(x.sumber || []).join(", ");
      const safeLink = x => /^https:\/\//.test(x.link || "") ? x.link : "";
      if (list.length) {
        const counts = {};
        list.forEach(x => { counts[x.kategori] = (counts[x.kategori] || 0)+1; });
        const options = {Semua:"Semua topik · " + list.length + " ide"};
        Object.keys(categories).forEach(k => { if (counts[k]) options[k] = categories[k][0] + " · " + counts[k]; });
        if (!options[newsFilter]) newsFilter = "Semua";
        panel.append(select("Topik berita",options,newsFilter,v => { newsFilter=v; repaint(); }));
        const box1 = box("cd-recap-list cd-news-list");
        list.filter(x => newsFilter === "Semua" || x.kategori === newsFilter).forEach(x => {
          const b = button("",()=>choose({...draft(mode),headline:x.judul,source:names(x),published:x.terbit || "",link:safeLink(x),
            category:categories[x.kategori] ? x.kategori : "",angle:categories[x.kategori]?.[1] || ""}),"cd-idea");
          b.append(tag([categories[x.kategori]?.[0] || "Terminal",x.n_sumber > 1 && x.n_sumber + " media",ago(x.terbit)].filter(Boolean).join(" · ")),
            node("b","",x.judul),note(names(x)));
          b.setAttribute("aria-pressed",String(d.headline === x.judul));
          box1.append(b);
        });
        panel.append(box1,note("Judul dikumpulkan " + (feed.daftar_dibuat || feed.dibuat || "—").replace("T"," ").slice(0,16) + " WIB. Pilih satu, lalu salin promptnya. Jumlah media bukan bukti kebenaran."));
      } else panel.append(note("Belum ada judul dari terminal. Isi beritanya di bawah."));
      const check = node("input");
      check.type="checkbox"; check.checked=d.checked;
      check.addEventListener("change",()=>{d.checked=check.checked;d.dirty=true;remember();refreshEditor();});
      const label = node("label","cd-check");
      label.append(check,"Saya sudah mengecek fakta dan waktu di sumber asli.");
      function field(name,key,type,hint) {
        return input(name,d[key],v=>{d[key]=v;d.checked=check.checked=false;updateFields();},type,hint);
      }
      panel.append(field("Judul","headline","text","Peristiwa apa yang terjadi?"),
        d.link ? sourceLink(d.link) : "",
        field("Sumber asli","source","text","Nama penerbit atau tautan"),
        field("Terbit · WIB","published","datetime-local"),
        field("Fakta terkonfirmasi","fact","area","Ringkas dengan bahasamu sendiri."),
        field("Analisis terpisah","angle","area","Apa yang mungkin berubah?"),label,
        select("Durasi video",{"30":"30 detik","45":"45 detik","60":"60 detik"},d.length || "45",v=>{d.length=v;updateFields();}),
        button("Riset topik & video AI →",()=>go("news"),"cd-link"));
      return panel;
    }

    let refreshEditor, updateFields, updateValidity;
    function editor(root) {
      const d = current;
      const storyMode = ["recap","brief"].includes(mode); // ditutup ajakan follow, tanpa SS
      const panel = section("Naskah");
      panel.classList.add("cd-editor");
      const preview = section("Sampul");
      const canvas = node("canvas", "cd-poster");
      canvas.setAttribute("role","img");
      // Lampiran hanya hidup selama editor ini aktif, tanpa localStorage atau unggahan.
      const attached = node("img","cd-attached");
      attached.alt = "Screenshot penutup asli";
      const picker = node("input","cr-in");
      picker.type="file";
      picker.accept="image/png";
      const pickLabel=node("label","cd-field","Pilih SS asli · PNG sampai 12 MB");
      pickLabel.append(picker);
      const attachmentInfo=note("");
      const clear=button("Gunakan kartu QKUK",()=>clearAttachment(),"cd-link");
      const attachments=box("cd-closing",pickLabel,clear,attachmentInfo);
      const chart=node("a","cd-link","TradingView · Binance Perpetual ↗");
      chart.target="_blank";chart.rel="noopener noreferrer";
      const hasImage=()=>attached.hasAttribute("src");
      function clearAttachment(message="") {
        picker.value="";
        attached.removeAttribute("src");
        attachmentInfo.textContent=message;
        populate();
      }
      picker.addEventListener("change",async()=>{
        const photo=picker.files[0];
        if (!photo) return clearAttachment();
        if (photo.type!=="image/png" || photo.size>12*1024*1024) return clearAttachment("Pilih PNG maksimal 12 MB.");
        const reader=new FileReader();
        reader.onload=async()=>{
          const img=new Image();
          img.src=reader.result;
          try { await img.decode(); }
          catch (_) { if (photo===picker.files[0]) clearAttachment("PNG tidak terbaca.");return; }
          if (photo!==picker.files[0]) return;
          attached.src=img.src;
          attachmentInfo.textContent="SS asli · "+img.naturalWidth+" × "+img.naturalHeight+" · Periksa isi dan waktu sebelum membagikan.";
          populate();
        };
        reader.onerror=()=>{ if (photo===picker.files[0]) clearAttachment("PNG tidak terbaca."); };
        reader.readAsDataURL(photo);
      });
      const text = node("textarea", "cr-ta cd-text");
      text.setAttribute("aria-label","Isi naskah");
      const counter = tag("");
      const warning = note("");
      warning.setAttribute("role","status");
      const message = note(dataNotice);
      message.setAttribute("role","status");
      const title = node("h4","cd-title");
      const notify = value => { message.textContent = value; };
      const stem = () => "qkuk-" + d.date + "-" + (d.pair || d.mode);
      const copy = button("Salin naskah",async()=>{
        validate();
        if (copy.disabled) return;
        try { await navigator.clipboard.writeText(text.value); notify(d.format==="prompt" && storyMode ? "Prompt tersalin. Tempel ke Claude untuk dibuatkan video." : d.format==="prompt" ? "Prompt tersalin. Lampirkan SS-penutup.png secara terpisah." : "Naskah tersalin."); }
        catch (_) { text.focus(); text.select(); notify("Pilih Salin di perangkatmu atau gunakan Ctrl/Cmd + C."); }
      },"cr-btn-pri");
      const txt = button("Unduh TXT",()=>{
        validate();
        if (!txt.disabled) file(text.value,stem() + "-" + d.format + ".txt");
      });
      const pages=select("Halaman PNG",{"0":"Sampul","1":"Slide 1","2":"Slide 2","3":"Slide 3","4":"Slide 4","5":"Slide 5"},"0",()=>draw());
      const slideHint=note("Pertahankan penanda Slide 1 sampai Slide 5. Pilih halaman untuk mengunduh tiap PNG.");
      function draw() {
        const m=material(d);
        if (d.coverTitle?.trim()) m.title=d.coverTitle.trim();
        pages.hidden=slideHint.hidden=d.format!=="slides";
        if (pages.hidden) pages.value="0";
        const page=Number(pages.value);
        if (page) {
          const lines=text.value.split(/^Slide \d+\s*\/\s*/m).slice(1);
          const slide=(lines[page-1] || "").trim();
          const invalid=lines.length!==5 || !slide;
          m.slide=slide || "Periksa penanda slide";
          m.series+="   /   0"+page+" — 05";
          m.page=page;
          slideHint.textContent=invalid ? "Periksa penanda Slide 1 / sampai Slide 5 / di naskah." :
            "Tinjau potongan teks sebelum mengunduh. Persingkat jika muncul elipsis.";
          if (invalid) m.error="Penanda slide belum lengkap.";
          png.disabled=!!m.error || !text.value.trim();
        } else slideHint.textContent="Pilih halaman untuk mengunduh setiap PNG. Pertahankan penanda Slide 1 / sampai Slide 5 / di naskah.";
        poster(canvas,m,d.format==="prompt" ? "9:16" : d.ratio,d.date);
        canvas.setAttribute("aria-label",[m.series,m.title,m.slide || m.cover].join(" · "));
      }
      const png = button("Unduh PNG",()=>{
        validate();
        draw();
        if (png.disabled) return;
        const a=node("a");
        a.href=d.format==="prompt" && hasImage() ? attached.src : canvas.toDataURL("image/png");
        a.download=d.format==="prompt" && !storyMode ? "SS-penutup.png" : stem()+(+pages.value ? "-slide-"+pages.value : "")+".png";
        a.click();
      });
      const video = button("Bawa ke Video AI →",()=>{
        if (validate()) toVideo(material(d),text.value);
      },"cd-link");
      function count() {
        const words=text.value.trim().split(/\s+/).filter(Boolean).length;
        counter.textContent=Array.from(text.value).length + " karakter · " + words + " kata" +
          (d.format==="prompt" ? " · Video " + (d.length || 60) + " dtk" : " · ±" + Math.ceil(words/2.2) + " dtk");
      }
      // Draf riset dapat disalin untuk pemeriksaan. Kartu sinyal dan kalender tetap terkunci.
      function research(m) {
        return d.format==="prompt" && !!m.error && (d.mode==="signal" ? !levelError(d) : d.mode==="recap" ? d.rows.length>0 : d.mode==="brief" && !!d.headline.trim());
      }
      function validate() {
        const m=material(d);
        const review=research(m);
        if(review){
          text.value=compose(m,"prompt");
          count();
        }
        text.readOnly=review;
        const error=m.error || (!text.value.trim() ? "Naskah masih kosong." : "");
        const hint=review ? error+" Hanya prompt riset yang dapat disalin." : error;
        if (warning.textContent !== hint) {
          warning.textContent=hint;
          draw();
        }
        copy.disabled=txt.disabled=!!error && !review;
        copy.textContent=d.format!=="prompt" ? "Salin naskah" : review ? "Salin prompt riset" : "Salin prompt video";
        png.disabled=!!error && !(review && hasImage());
        video.disabled=!!error;
        return !error;
      }
      updateValidity=validate;
      function populate() {
        const m=material(d);
        const isPrompt=d.format==="prompt";
        const withShot=isPrompt && !storyMode;
        preview.firstChild.textContent=withShot ? "Penutup video · 52–60 dtk" : "Sampul";
        attachments.hidden=closingNote.hidden=!withShot;
        clear.hidden=!hasImage();
        text.classList.toggle("cd-prompt",isPrompt);
        ratio.hidden=video.hidden=isPrompt;
        chart.hidden=!m.chart;
        if(m.chart) chart.href=m.chart;
        attached.hidden=!(isPrompt && hasImage());
        canvas.hidden=!attached.hidden;
        png.textContent=withShot ? "Unduh SS penutup" : "Unduh PNG";
        title.textContent=m.title;
        tagText.textContent=m.tags;
        text.value=d.edits[d.format] ?? compose(m,d.format);
        count(); validate(); draw();
      }
      updateFields=()=>{
        if(hasImage() || picker.value) clearAttachment("Data berubah. Pilih kembali SS yang sesuai.");
        if (Object.keys(d.edits).length) notify("Data berubah. Naskah dibuat ulang agar sesuai dengan sumber.");
        d.edits={};
        d.dirty=true;
        remember(); populate();
      };
      text.addEventListener("input",()=>{
        d.edits[d.format]=text.value; d.dirty=true;
        remember(); count(); validate(); if (d.format==="slides") draw();
      });
      panel.append(select("Format konten",storyMode ? {...formats,prompt:"Prompt video"} : formats,d.format,v=>{d.format=v;remember();populate();}),title);
      if (["ideas","learn"].includes(mode)) {
        panel.append(select("Gaya pembuka",{"0":"Pembuka · Pertanyaan","1":"Pembuka · Contoh","2":"Pembuka · Jurnal"},String(d.hook),v=>{
          if (!replaceEdits(d)) { refreshEditor();return; }
          d.hook=Number(v);updateFields();
        }));
      }
      const reset = button("Pulihkan teks",()=>{
        if (d.edits[d.format] != null && confirm("Ganti suntingan format ini dengan naskah awal?")) {
          delete d.edits[d.format]; remember(); populate();
        }
      },"cd-link");
      const tagText = node("p","cd-tags");
      const copyTags = button("Salin hashtag",()=>copyText(tagText.textContent,notify,"Hashtag tersalin."),"cd-link");
      panel.append(text,box("cd-between",counter,reset),warning,box("cr-act-row",copy,txt),
        box("cd-between",tag("Hashtag · maksimal 5"),copyTags),tagText);
      if (mode==="learn" || mode==="ideas") {
        const extra=node("details");
        extra.append(node("summary","cd-link","Sesuaikan sampul & ajakan"));
        extra.append(input("Judul sampul",d.coverTitle,v=>{d.coverTitle=v;d.dirty=true;remember();draw();},"text",material(d).title),
          input("Ajakan penutup",d.cta,v=>{
            d.cta=v;d.dirty=true;
            remember();populate();
          },"text","Bagian mana yang mau kamu coba dulu?"),
          note("Ajakan berlaku untuk format yang belum disunting. Pulihkan teks untuk menyusun ulang format ini."));
        preview.append(extra);
      }
      if (["signal","brief","recap"].includes(mode)) panel.append(note("Ubah data di panel sumber sebelum menyunting teks. Perubahan data menyusun ulang semua format."));
      const save = button(d.id ? "Perbarui draf" : "Simpan ke kalender",()=>{
        const list=read();
        if (!validate()) return notify("Lengkapi data sumber sebelum menyimpan.");
        if (!d.date || !d.time || !Number.isFinite(instant(d.date+"T"+d.time))) return notify("Lengkapi tanggal dan jam WIB.");
        if (d.mode==="signal" && instant(d.date+"T"+d.time) >= instant(d.until)) return notify("Jadwalkan sebelum skenario kedaluwarsa.");
        if (list === null) return notify("Kalender tidak bisa dibaca. Unduh TXT untuk menyimpan.");
        const entry = {...d,id:d.id || crypto.randomUUID(),dirty:false};
        const index=list.findIndex(row=>row.id===entry.id);
        if (index === -1) list.push(entry);
        else list[index]=entry;
        if (!store(list)) return notify("Penyimpanan browser tidak tersedia atau penuh. Unduh TXT.");
        Object.assign(d,entry);
        remember();
        save.textContent="Perbarui draf";
        const tab = document.querySelector('[data-desk="calendar"]');
        tab.replaceChildren(menus.calendar,node("span","",list.length));
        notify("Draf tersimpan di browser ini. Kalender tidak mengirim posting.");
      });
      const schedule = (key,v)=>{d[key]=v;d.dirty=true;remember();populate();};
      panel.append(box("cd-schedule", input("Tanggal",d.date,v=>schedule("date",v),"date"),
        input("Jam WIB",d.time,v=>schedule("time",v),"time")),save,message);
      if (d.id || ["signal","brief","recap"].includes(mode)) panel.append(button("Buat draf baru",()=>{
        choose(draft(mode,d.index));
      },"cd-link"));
      const m=material(d);
      const ratio=select("Rasio sampul",{"4:5":"Feed · 1080 × 1350","9:16":"Story · 1080 × 1920"},d.ratio,v=>{
        d.ratio=v; remember();populate();
      });
      const closingNote=note("Salin teks, lalu lampirkan SS-penutup.png ke alat video. Pilih screenshot sendiri atau unduh kartu 9:16 di bawah. Gambar lokal tidak tersimpan di kalender.");
      preview.append(ratio,closingNote,attachments,pages,attached,canvas,png,chart,slideHint,tag("Arahan visual"),note(m.visual));
      if (m.ref) {
        const link=node("a","cd-link",sources[m.ref][0]+" ↗");
        link.href=sources[m.ref][1]; link.target="_blank";link.rel="noopener noreferrer";
        preview.append(link);
      }
      if (mode!=="signal") preview.append(video);
      populate();
      root.replaceChildren(panel,preview);
    }

    function calendarFile(d) {
      const at=instant(d.date+"T"+d.time);
      const utc=ms=>new Date(ms).toISOString().replace(/[-:]/g,"").split(".")[0]+"Z";
      const title=(d.coverTitle?.trim() || material(d).title).replace(/[\\,;]/g,"\\$&").replace(/[\r\n]+/g," ");
      const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Qkuk//Creator//ID","BEGIN:VEVENT",
        "UID:"+d.id+"@qkuk","DTSTAMP:"+utc(Date.now()),"DTSTART:"+utc(at),"DTEND:"+utc(at+900000),
        "SUMMARY:Qkuk · "+title,"END:VEVENT","END:VCALENDAR",""];
      file(lines.join("\r\n"),"qkuk-"+d.date+".ics","text/calendar");
    }
    function calendar(root) {
      const list=read();
      const panel=section("Kalender konten · WIB");
      panel.append(note("Draf hanya tersimpan di browser ini. Impor berkas .ics ke kalender perangkat untuk mengingat waktu posting manual."));
      if (!list?.length) panel.append(note(list ? "Belum ada draf. Pilih ide lalu tekan Simpan ke kalender." : "Kalender lokal tidak bisa dibaca."),button("Buka ide harian",()=>go("ideas")));
      const warn=note("");
      panel.append(warn);
      function change(id, status) {
        const fresh=read();
        if (!fresh) return false;
        const row=fresh.find(r=>r.id===id);
        if (!row) return false;
        if (status) row.status=status;
        else fresh.splice(fresh.indexOf(row),1);
        if (!store(fresh)) return false;
        if (working[row.mode]?.id===id || loadDraft(row.mode).id===id) {
          const job=loadDraft(row.mode);
          if (status) job.status=status;
          else { delete job.id; job.status="Draf"; }
          working[row.mode]=job;
          try { sessionStorage.setItem(STORAGE+"."+row.mode,JSON.stringify(job)); } catch (_) {}
        }
        return true;
      }
      let lastDate;
      (list || []).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).forEach(d=>{
        if (lastDate!==d.date) {
          lastDate=d.date;
          panel.append(tag(dateLabel(d.date,{weekday:"long",day:"numeric",month:"long",year:"numeric"})));
        }
        const m=material(d);
        const row=box("cd-row",node("strong","",d.time),box("",node("b","",d.coverTitle?.trim() || m.title),note(formats[d.format] + (m.error ? " · "+m.error : ""))));
        const status=select("Status "+m.title,{"Draf":"Draf","Siap":"Siap","Terbit":"Terbit"},d.status,v=>{
          if (d.mode==="signal" && v==="Siap" && signalError(d)) {
            status.value=d.status;
            warn.textContent=signalError(d);
            return;
          }
          if (!change(d.id,v)) { status.value=d.status;warn.textContent="Gagal menyimpan status."; }
          else d.status=v;
        });
        row.append(status,box("cr-act-row",button("Edit",()=>{
          const old=loadDraft(d.mode);
          if (old.dirty && !confirm("Ganti suntingan yang belum disimpan dengan draf kalender?")) return;
          working[d.mode]=d;
          if (d.mode==="ideas") selectedDate=d.date;
          go(d.mode);
        }),button("Unduh .ics",()=>calendarFile(d)),button("Hapus",()=>{
          if (confirm("Hapus draf “"+m.title+"” dari kalender?")) {
            if (change(d.id,null)) repaint();
            else warn.textContent="Gagal menghapus draf.";
          }
        },"cd-delete")));
        panel.append(row);
      });
      root.append(panel);
    }
    // ── Riwayat posting: catatan folder video dari terminal + draf kalender berstatus Terbit. ──
    // Status dan performa yang diisi di sini tersimpan di browser ini.
    const POSTS = "qkuk.creator.posts.v1";
    const metrics = {tayangan:"Tayangan",jangkauan:"Jangkauan",suka:"Suka",komentar:"Komentar",bagikan:"Dibagikan",simpan:"Disimpan",pengikut:"Pengikut baru"};
    const kinds = {"day-trading":"Day trading",berita:"Berita",sinyal:"Sinyal",edukasi:"Edukasi",web3:"Web3",promo:"Promo"};
    const num = n => n.toLocaleString("id-ID");
    function localPosts() {
      try { const o = JSON.parse(localStorage.getItem(POSTS) || "{}"); return o && typeof o === "object" && !Array.isArray(o) ? o : {}; }
      catch (_) { return {}; }
    }
    function posts() {
      const mine = localPosts();
      const made = (snapshot()?.konten || []).filter(p => p?.id && p.judul && /^\d{4}-\d\d-\d\d$/.test(p.tanggal));
      const planned = (read() || []).filter(d => d.status === "Terbit").map(d => {
        const m = material(d);
        return {id:"kalender/"+d.id,tanggal:d.date,posting:d.date+"T"+d.time,judul:d.coverTitle?.trim() || m.title,platform:formats[d.format],
          jenis:{recap:"day-trading",brief:"berita",signal:"sinyal"}[d.mode] || (m.series === "Web3" ? "web3" : "edukasi"),
          hari:d.mode === "recap" ? d.day : null,caption:compose({...m,tags:""},"feed"),hashtag:m.tags.split(" "),performa:{}};
      });
      return [...made,...planned].map(p => {
        const o = mine[p.id] || {}, posting = o.posting === undefined ? p.posting : o.posting;
        return {...p,posting,tanggal:posting ? posting.slice(0,10) : p.tanggal,performa:{...p.performa,...o.performa}};
      }).sort((a,b) => b.tanggal.localeCompare(a.tanggal) || (b.posting || "").localeCompare(a.posting || "") || b.id.localeCompare(a.id));
    }
    async function copyText(value,say,done) {
      try { await navigator.clipboard.writeText(value); say(done); }
      catch (_) { say("Browser menolak menyalin. Pilih teksnya lalu tekan Ctrl/Cmd + C."); }
    }
    const engagement = p => p.jangkauan > 0 ? ["suka","komentar","bagikan","simpan"].reduce((n,k) => n+(p[k] || 0),0)/p.jangkauan*100 : null;
    const percent = n => n.toFixed(1).replace(".",",") + "%";
    function postsView(root) {
      const all = posts();
      const message = note("");
      message.setAttribute("role","status");
      const say = v => { message.textContent=v; };
      function save(id,change) {
        const mine = localPosts(), old = mine[id] || {};
        mine[id] = {...old,...change,performa:{...old.performa,...change.performa}};
        try { localStorage.setItem(POSTS,JSON.stringify(mine)); return true; }
        catch (_) { say("Penyimpanan browser penuh atau dimatikan."); return false; }
      }
      const month = all.filter(p => p.tanggal.startsWith(postMonth)), sent = month.filter(p => p.posting);
      const views = sent.reduce((n,p) => n+(p.performa.tayangan || 0),0), best = sent.filter(p => p.performa.tayangan).sort((a,b) => b.performa.tayangan-a.performa.tayangan)[0];
      const left = section("Riwayat posting");
      const label = dateLabel(postMonth+"-01",{month:"long",year:"numeric"});
      const shift = n => { const d = new Date(postMonth+"-01T00:00Z"); d.setUTCMonth(d.getUTCMonth()+n); postMonth=d.toISOString().slice(0,7); postDay=""; repaint(); };
      const back = button("‹",()=>shift(-1),"cd-link"), next = button("›",()=>shift(1),"cd-link");
      back.setAttribute("aria-label","Bulan sebelumnya"); next.setAttribute("aria-label","Bulan berikutnya");
      left.append(box("cd-between",back,node("b","",label),next));
      const grid = box("cd-month");
      ["Sen","Sel","Rab","Kam","Jum","Sab","Min"].forEach(x => grid.append(node("span","cd-tag",x)));
      const first = new Date(postMonth+"-01T00:00Z"), total = new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();
      for (let i = (first.getUTCDay()+6)%7; i > 0; i--) grid.append(node("span"));
      for (let n = 1; n <= total; n++) {
        const key = postMonth+"-"+String(n).padStart(2,"0"), rows = all.filter(p => p.tanggal === key), up = rows.filter(p => p.posting).length;
        const b = button("",()=>{ postDay = postDay === key ? "" : key; repaint(); },"cd-date");
        b.append(node("b","",n),node("span","",rows.length || ""));
        b.disabled = !rows.length;
        b.classList.toggle("is-posted",up > 0);
        b.classList.toggle("is-today",key === today());
        b.setAttribute("aria-pressed",String(postDay === key));
        b.setAttribute("aria-label",dateLabel(key,{day:"numeric",month:"long"}) + ", " + (rows.length ? rows.length + " konten, " + up + " diposting" : "kosong"));
        grid.append(b);
      }
      left.append(grid,box("cd-recap-sum",box("",node("b","",sent.length),tag("Diposting")),box("",node("b","",num(views)),tag("Tayangan")),
        box("",node("b","",month.length-sent.length),tag("Belum posting"))));
      if (best) left.append(note("Tayangan tertinggi " + label + " · " + best.judul + " (" + num(best.performa.tayangan) + ")"));
      left.append(button("Salin laporan performa",()=>copyText("Laporan konten @qkuklagi · " + label + "\n" + month.map(p => p.tanggal + " · " + p.judul + " · " +
        (p.posting ? "diposting" : "belum diposting") + Object.entries(metrics).filter(([k]) => p.performa[k] != null).map(([k,v]) => " · " + v.toLowerCase() + " " + p.performa[k]).join("") +
        " [" + p.id + "]").join("\n"),say,"Laporan tersalin. Tempel ke Claude supaya masuk catatan permanen.")),message,
        note("Video yang dibuat Claude masuk ke sini sendiri. Draf Kalender ikut setelah statusnya Terbit. Angka performa diisi dari Insight Instagram dan tersimpan di browser ini."));
      const right = section(postDay ? dateLabel(postDay) : "Semua konten · " + label);
      const shown = postDay ? all.filter(p => p.tanggal === postDay) : month;
      if (!shown.length) right.append(note(snapshot() ? "Belum ada konten di bulan ini." : "Menunggu data terminal."));
      shown.forEach(p => {
        const card = box("cd-post"), rate = engagement(p.performa);
        card.append(box("cd-between",tag([kinds[p.jenis] || "Konten",p.hari && "Day "+p.hari,p.platform].filter(Boolean).join(" · ")),
          node("span",p.posting ? "cd-state is-posted" : "cd-state",p.posting ? "Diposting " + dateLabel(p.posting.slice(0,10),{day:"numeric",month:"short"}) + " " + p.posting.slice(11,16) : "Belum diposting")),node("b","",p.judul));
        const filled = Object.entries(metrics).filter(([k]) => p.performa[k] != null);
        if (filled.length) card.append(note(filled.map(([k,v]) => v + " " + num(p.performa[k])).join(" · ") + (rate != null ? " · Interaksi " + percent(rate) : "")));
        const row = box("cr-act-row");
        if (p.caption) row.append(button("Salin caption",()=>copyText([p.caption,(p.hashtag || []).join(" ")].filter(Boolean).join("\n\n"),say,"Caption dan hashtag tersalin.")));
        if (p.hashtag?.length) { card.append(node("p","cd-tags",p.hashtag.join(" "))); row.append(button("Salin hashtag",()=>copyText(p.hashtag.join(" "),say,"Hashtag tersalin."))); }
        if (!p.id.startsWith("kalender/")) row.append(button(p.posting ? "Batalkan status" : "Tandai diposting",()=>{ if (save(p.id,{posting:p.posting ? null : wib()})) { postDay=""; repaint(); } }));
        card.append(row);
        const more = node("details");
        more.append(node("summary","cd-link","Catat performa"));
        const fields = box("cd-two");
        Object.entries(metrics).forEach(([k,v]) => {
          const f = input(v,p.performa[k] == null ? "" : String(p.performa[k]),value => { const n = value === "" ? undefined : Math.floor(Number(value)); if (n === undefined || n >= 0) save(p.id,{performa:{[k]:n}}); },"number");
          f.lastChild.min="0";
          fields.append(f);
        });
        more.open = openPost === p.id;
        more.addEventListener("toggle",()=>{ if (more.open) openPost=p.id; else if (openPost === p.id) { openPost=""; repaint(); } });
        more.append(fields); card.append(more); right.append(card);
      });
      const work = box("cd-work cd-posts");
      work.append(left,right); root.append(work);
    }
    function replaceEdits(d) {
      return !Object.keys(d.edits).length || confirm("Susun ulang semua format? Suntingan teks akan diganti.");
    }
    function render(shell,key,redraw) {
      repaint=redraw;
      mode=key;
      updateValidity=null;
      if (mode==="calendar") return calendar(shell);
      if (mode==="posts") return postsView(shell);
      current=loadDraft(key);
      if (key==="ideas") {
        if (!current.dirty && !current.id && current.date<today()) current=draft(key,daily(today(),0));
        selectedDate=current.date;
        round=selectedDate ? (current.index%7-daily(selectedDate,0)+7)%7 : 0;
      }
      remember();
      const root=box("cd-work");
      const output=box("cd-output");
      refreshEditor=()=>editor(output);
      root.append(({ideas:ideaSource,recap:recapSource,learn:library,signal:signalSource,brief:newsSource})[mode](),output);
      shell.append(root);
      refreshEditor();
    }
    function importTopic(topic) {
      if (loadDraft("brief").dirty && !confirm("Ganti draf berita yang belum disimpan?")) return;
      working.brief={...draft("brief"),headline:topic.title,source:topic.source || ""};
      go("brief");
    }
    // Periksa kedaluwarsa juga saat tab dibiarkan terbuka.
    setInterval(()=>{ if (mode==="signal" && !document.hidden) updateValidity?.(); },15000);
    return {header,render,importTopic,leave:()=>{updateValidity=null;}};
  }
  window.QkukCreatorDesk=createDesk;
})();
