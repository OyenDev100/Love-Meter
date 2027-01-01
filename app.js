(function () {
  'use strict';

  var OFFSET_BASIS = 0x811c9dc5;
  var FNV_PRIME = 0x01000193;
  var BOBOT_HASH = 0.6;
  var BOBOT_ZODIAK = 0.4;
  var TAHUN_MINIMAL = 1901;

  // Shio (zodiak Tionghoa): tahun 1900 = Tikus, siklus 12 tahun.
  var SHIO = ['Tikus', 'Kerbau', 'Macan', 'Kelinci', 'Naga', 'Ular',
    'Kuda', 'Kambing', 'Monyet', 'Ayam', 'Anjing', 'Babi'];

  // Pasangan shio cocok ala bazi (FISH Riset, 2027-01-01): di daftar = 100, lainnya = 50.
  var SHIO_COCOK = {
    Tikus: ['Kerbau', 'Naga', 'Monyet'],
    Kerbau: ['Tikus', 'Ular', 'Ayam'],
    Macan: ['Kuda', 'Anjing', 'Babi'],
    Kelinci: ['Kambing', 'Anjing', 'Babi'],
    Naga: ['Tikus', 'Monyet', 'Ayam'],
    Ular: ['Kerbau', 'Ayam', 'Monyet'],
    Kuda: ['Macan', 'Kambing', 'Anjing'],
    Kambing: ['Kelinci', 'Kuda', 'Babi'],
    Monyet: ['Tikus', 'Naga', 'Ular'],
    Ayam: ['Kerbau', 'Naga', 'Ular'],
    Anjing: ['Macan', 'Kelinci', 'Kuda'],
    Babi: ['Kambing', 'Kelinci', 'Macan']
  };

  function skorShio(sA, sB) {
    if (sA === sB) return 50;
    return (SHIO_COCOK[sA] || []).indexOf(sB) >= 0 ? 100 : 50;
  }

  // Unsur Wu Xing dari digit terakhir tahun lahir (FISH Riset, 2027-01-01).
  var UNSUR_DIGIT = ['Logam', 'Logam', 'Air', 'Air', 'Kayu', 'Kayu', 'Api', 'Api', 'Tanah', 'Tanah'];
  var UNSUR_HASIL = { Kayu: 'Api', Api: 'Tanah', Tanah: 'Logam', Logam: 'Air', Air: 'Kayu' };
  var UNSUR_KENDALI = { Kayu: 'Tanah', Tanah: 'Air', Air: 'Api', Api: 'Logam', Logam: 'Kayu' };

  function unsur(tahun) {
    return UNSUR_DIGIT[tahun % 10];
  }

  function skorUnsur(uA, uB) {
    if (uA === uB) return 60;
    if (UNSUR_HASIL[uA] === uB || UNSUR_HASIL[uB] === uA) return 90;
    if (UNSUR_KENDALI[uA] === uB || UNSUR_KENDALI[uB] === uA) return 30;
    return 50;
  }

  function normalisasiNama(nama) {
    return String(nama).trim().toLowerCase().replace(/\s+/g, ' ');
  }

  function parseTanggal(tgl, label) {
    if (typeof tgl !== 'string' || tgl.trim() === '') {
      throw new Error('Tanggal lahir ' + label + ' wajib diisi.');
    }
    var cocok = /^(\d{4})-(\d{2})-(\d{2})$/.exec(tgl.trim());
    if (!cocok) {
      throw new Error('Format tanggal lahir ' + label + ' harus YYYY-MM-DD.');
    }
    var tahun = Number(cocok[1]);
    var bulan = Number(cocok[2]);
    var hari = Number(cocok[3]);
    var tanggal = new Date(tahun, bulan - 1, hari);
    if (
      tanggal.getFullYear() !== tahun ||
      tanggal.getMonth() !== bulan - 1 ||
      tanggal.getDate() !== hari
    ) {
      throw new Error('Tanggal lahir ' + label + ' tidak valid.');
    }
    if (tahun < TAHUN_MINIMAL) {
      throw new Error('Tanggal lahir ' + label + ' harus tahun 1901 atau setelahnya.');
    }
    var hariIni = new Date();
    hariIni.setHours(0, 0, 0, 0);
    if (tanggal.getTime() > hariIni.getTime()) {
      throw new Error('Tanggal lahir ' + label + ' tidak boleh di masa depan.');
    }
    return tgl.trim();
  }

  // Warna kesukaan opsional (nama warna bebas). Balik kunci warna resmi, atau null.
  var WARNA = {
    'merah': 'merah', 'oranye': 'oranye', 'orange': 'oranye', 'kuning': 'kuning',
    'hijau': 'hijau', 'biru': 'biru', 'ungu': 'ungu', 'pink': 'pink',
    'coklat': 'coklat', 'cokelat': 'coklat', 'hitam': 'hitam', 'putih': 'putih',
    'abu-abu': 'abu-abu', 'abu abu': 'abu-abu', 'abuabu': 'abu-abu',
    'grey': 'abu-abu', 'gray': 'abu-abu'
  };
  var RODA_WARNA = ['merah', 'oranye', 'kuning', 'hijau', 'biru', 'ungu', 'pink'];

  function parseWarna(warna) {
    if (warna === undefined || warna === null) return null;
    var kunci = String(warna).trim().toLowerCase().replace(/\s+/g, ' ');
    return WARNA[kunci] || null;
  }

  // Sama 100. Keduanya berwarna: jarak roda 1 = 80, 2 = 65, 3 = 40.
  // Ada netral (netral + berwarna atau keduanya netral) = 60.
  function skorWarna(wA, wB) {
    if (wA === null || wB === null) return null;
    if (wA === wB) return 100;
    var i = RODA_WARNA.indexOf(wA);
    var j = RODA_WARNA.indexOf(wB);
    if (i < 0 || j < 0) return 60;
    var d = Math.abs(i - j);
    if (d > 7 - d) d = 7 - d;
    var TABEL = [100, 80, 65, 40];
    return d >= 3 ? 40 : TABEL[d];
  }

  function fnv1a(teks) {
    var hash = OFFSET_BASIS >>> 0;
    for (var i = 0; i < teks.length; i++) {
      hash ^= teks.charCodeAt(i);
      hash = Math.imul(hash, FNV_PRIME) >>> 0;
    }
    return hash >>> 0;
  }

  // Hash pakai bahan terurut supaya (A,B) dan (B,A) memberi hasil sama.
  function skorHash(bahan) {
    return fnv1a(bahan) % 101;
  }

  function susunBahan(nA, tA, nB, tB) {
    var a = { nama: nA, tgl: tA };
    var b = { nama: nB, tgl: tB };
    var pasangan;
    if (a.nama < b.nama || (a.nama === b.nama && a.tgl <= b.tgl)) {
      pasangan = [a, b];
    } else {
      pasangan = [b, a];
    }
    return pasangan[0].nama + '|' + pasangan[0].tgl + '|' + pasangan[1].nama + '|' + pasangan[1].tgl;
  }

  var NAMA_HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

  function pecahLahir(tgl) {
    var cocok = /^(\d{4})-(\d{2})-(\d{2})$/.exec(tgl);
    var y = Number(cocok[1]);
    var m = Number(cocok[2]);
    var d = Number(cocok[3]);
    var tanggal = new Date(y, m - 1, d);
    return {
      y: y, m: m, d: d, tanggal: tanggal,
      hari: NAMA_HARI[tanggal.getDay()],
      lifePath: window.zodiac.lifePath(tgl),
      shio: SHIO[(((y - 2020) % 12) + 12) % 12],
      unsur: unsur(y)
    };
  }

  // Hari sama 70, berurutan 65, keduanya akhir pekan 70, lainnya 55.
  function skorHari(hA, hB) {
    var a = NAMA_HARI.indexOf(hA);
    var b = NAMA_HARI.indexOf(hB);
    if (a === b) return 70;
    if (Math.abs(a - b) === 1) return 65;
    var akhirPekan = function (h) { return h === 'Sabtu' || h === 'Minggu'; };
    if (akhirPekan(hA) && akhirPekan(hB)) return 70;
    return 55;
  }

  // Selisih umur dalam tahun penuh antara dua tanggal lahir.
  function selisihUmur(a, b) {
    var awal = a.tanggal.getTime() <= b.tanggal.getTime() ? a : b;
    var akhir = awal === a ? b : a;
    var tahun = akhir.y - awal.y;
    if (akhir.m < awal.m || (akhir.m === awal.m && akhir.d < awal.d)) tahun--;
    return tahun;
  }

  // API lama: hitungSkor(namaA, tglA, namaB, tglB) tetap jalan tanpa perubahan.
  // API baru: hitungSkor(namaA, tglA, namaB, tglB, { warnaA, warnaB }).
  function hitungSkor(namaA, tglA, namaB, tglB, tambahan) {
    if (typeof namaA !== 'string' || typeof namaB !== 'string') {
      throw new Error('Nama wajib diisi.');
    }
    var nA = normalisasiNama(namaA);
    var nB = normalisasiNama(namaB);
    if (nA === '') {
      throw new Error('Nama orang pertama wajib diisi.');
    }
    if (nB === '') {
      throw new Error('Nama orang kedua wajib diisi.');
    }
    var tA = parseTanggal(tglA, 'orang pertama');
    var tB = parseTanggal(tglB, 'orang kedua');

    var zodiak = window.zodiac;
    if (!zodiak || typeof zodiak.getZodiak !== 'function' || typeof zodiak.skorKecocokanZodiakNumerologi !== 'function') {
      throw new Error('Modul zodiac.js belum dimuat.');
    }

    var opsi = tambahan || {};
    var warnaA = parseWarna(opsi.warnaA);
    var warnaB = parseWarna(opsi.warnaB);

    var persenHash = skorHash(susunBahan(nA, tA, nB, tB));
    var persenZodiak = zodiak.skorKecocokanZodiakNumerologi(nA, tA, nB, tB);
    var skor = Math.round(BOBOT_HASH * persenHash + BOBOT_ZODIAK * persenZodiak);
    if (skor < 0) skor = 0;
    if (skor > 100) skor = 100;

    var zA = zodiak.getZodiak(tA);
    var zB = zodiak.getZodiak(tB);
    var infoA = pecahLahir(tA);
    var infoB = pecahLahir(tB);

    return {
      // Input apa adanya.
      namaA: namaA,
      namaB: namaB,
      tglA: tA,
      tglB: tB,
      // Info turunan per orang.
      hariLahirA: infoA.hari,
      hariLahirB: infoB.hari,
      lifePathA: infoA.lifePath,
      lifePathB: infoB.lifePath,
      shioA: infoA.shio,
      shioB: infoB.shio,
      unsurA: infoA.unsur,
      unsurB: infoB.unsur,
      elemenA: zA.elemen,
      elemenB: zB.elemen,
      zodiakA: zA,
      zodiakB: zB,
      // Opsional, tidak masuk hash dan tidak mengubah skor.
      warnaA: warnaA,
      warnaB: warnaB,
      // Statistik, bukan skor.
      selisihUmur: selisihUmur(infoA, infoB),
      // Skor per komponen 0-100, tampil di detail, tidak masuk rumus skor inti.
      kecocokanShio: skorShio(infoA.shio, infoB.shio),
      kecocokanUnsur: skorUnsur(infoA.unsur, infoB.unsur),
      kecocokanHari: skorHari(infoA.hari, infoB.hari),
      kecocokanWarna: skorWarna(warnaA, warnaB),
      kecocokanElemen: zodiak.skorKecocokanZodiak(zA, zB),
      kecocokanNumerologi: zodiak.skorNumerologi(infoA.lifePath, infoB.lifePath),
      persenHash: persenHash,
      persenZodiak: persenZodiak,
      skor: skor
    };
  }

  window.hitungSkor = hitungSkor;
})();
