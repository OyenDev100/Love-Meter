// zodiac.js - tahap 1 Love Meter (milik FISH Riset). Ditulis 2027-01-01.
// Kontrak dikunci LIAM: global var window.zodiac.
// Load lewat <script src="zodiac.js"> sebelum app.js.

(function (global) {
  "use strict";

  // Batas tanggal versi tropis. Capricorn melintasi tahun: 22 Des - 19 Jan.
  var ZODIAK = [
    { nama: "Capricorn",   mulai: [12, 22], elemen: "bumi"  },
    { nama: "Aquarius",    mulai: [1, 20],  elemen: "udara" },
    { nama: "Pisces",      mulai: [2, 19],  elemen: "air"   },
    { nama: "Aries",       mulai: [3, 21],  elemen: "api"   },
    { nama: "Taurus",      mulai: [4, 20],  elemen: "bumi"  },
    { nama: "Gemini",      mulai: [5, 21],  elemen: "udara" },
    { nama: "Cancer",      mulai: [6, 21],  elemen: "air"   },
    { nama: "Leo",         mulai: [7, 23],  elemen: "api"   },
    { nama: "Virgo",       mulai: [8, 23],  elemen: "bumi"  },
    { nama: "Libra",       mulai: [9, 23],  elemen: "udara" },
    { nama: "Scorpio",     mulai: [10, 23], elemen: "air"   },
    { nama: "Sagittarius", mulai: [11, 22], elemen: "api"   }
  ];

  // Tabel kecocokan elemen 0-100.
  var ELEMEN_SKOR = {
    "api|api": 100, "bumi|bumi": 100, "udara|udara": 100, "air|air": 100,
    "api|udara": 80, "bumi|air": 80,
    "api|bumi": 55, "udara|air": 55,
    "api|air": 30, "bumi|udara": 30
  };

  // Urutan tetap supaya kunci selalu "api|udara", bukan "udara|api".
  var URUTAN_ELEMEN = { api: 0, bumi: 1, udara: 2, air: 3 };

  function kunciElemen(a, b) {
    return URUTAN_ELEMEN[a] <= URUTAN_ELEMEN[b] ? a + "|" + b : b + "|" + a;
  }

  // "YYYY-MM-DD" -> { y, m, d } tanggal lokal.
  function pecahTanggal(tgl) {
    if (typeof tgl !== "string") throw new Error("Tanggal harus string YYYY-MM-DD");
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(tgl);
    if (!m) throw new Error("Format tanggal harus YYYY-MM-DD");
    var y = parseInt(m[1], 10), mo = parseInt(m[2], 10), d = parseInt(m[3], 10);
    var dt = new Date(y, mo - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) {
      throw new Error("Tanggal tidak valid di kalender");
    }
    return { y: y, m: mo, d: d };
  }

  // Urut per bulan mulai: index 0 = Januari ... 11 = Desember.
  var MULAI_PER_BULAN = (function () {
    var a = new Array(12);
    for (var i = 0; i < ZODIAK.length; i++) a[ZODIAK[i].mulai[0] - 1] = ZODIAK[i];
    return a;
  })();

  function getZodiak(tgl) {
    var p = pecahTanggal(tgl);
    var z = MULAI_PER_BULAN[p.m - 1];
    if (p.d >= z.mulai[1]) return { nama: z.nama, elemen: z.elemen };
    var sebelum = MULAI_PER_BULAN[(p.m - 2 + 12) % 12];
    return { nama: sebelum.nama, elemen: sebelum.elemen };
  }

  function skorKecocokanZodiak(zA, zB) {
    if (!zA || !zB || !zA.elemen || !zB.elemen) throw new Error("Objek zodiak tidak lengkap");
    var k = kunciElemen(zA.elemen, zB.elemen);
    if (!(k in ELEMEN_SKOR)) throw new Error("Elemen tidak dikenal: " + k);
    return ELEMEN_SKOR[k];
  }

  function lifePath(tgl) {
    var p = pecahTanggal(tgl);
    var s = String(p.y) + String(p.m).padStart(2, "0") + String(p.d).padStart(2, "0");
    var n = 0;
    for (var i = 0; i < s.length; i++) n += s.charCodeAt(i) - 48;
    while (n > 9) {
      var t = 0;
      while (n > 0) { t += n % 10; n = Math.floor(n / 10); }
      n = t;
    }
    return n;
  }

  var SELISIH_SKOR = [100, 80, 65, 50, 35];

  function skorNumerologi(nA, nB) {
    var s = Math.abs(nA - nB);
    return s >= 5 ? 25 : SELISIH_SKOR[s];
  }

  // nA/tglA/nB/tglB: nama + tanggal lahir dua orang. Rata-rata zodiak + numerologi, dibulatkan.
  function skorKecocokanZodiakNumerologi(nA, tglA, nB, tglB) {
    var zA = getZodiak(tglA), zB = getZodiak(tglB);
    var z = skorKecocokanZodiak(zA, zB);
    var n = skorNumerologi(lifePath(tglA), lifePath(tglB));
    return Math.round((z + n) / 2);
  }

  global.window = global.window || global;
  global.window.zodiac = {
    getZodiak: getZodiak,
    skorKecocokanZodiak: skorKecocokanZodiak,
    lifePath: lifePath,
    skorNumerologi: skorNumerologi,
    skorKecocokanZodiakNumerologi: skorKecocokanZodiakNumerologi
  };
})(typeof window !== "undefined" ? window : globalThis);
