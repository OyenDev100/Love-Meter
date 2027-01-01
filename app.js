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

  // Jam lahir opsional, "HH" atau "HH:MM". Balik 0-23, atau null kalau kosong.
  function parseJam(jam, label) {
    if (jam === undefined || jam === null || String(jam).trim() === '') return null;
    var cocok = /^(\d{1,2})(?::(\d{1,2}))?$/.exec(String(jam).trim());
    if (!cocok) {
      throw new Error('Format jam lahir ' + label + ' harus HH atau HH:MM.');
    }
    var h = Number(cocok[1]);
    var m = cocok[2] === undefined ? 0 : Number(cocok[2]);
    if (h > 23 || m > 59) {
      throw new Error('Jam lahir ' + label + ' tidak valid.');
    }
    return h;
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

  function susunBahan(nA, tA, nB, tB, jamA, jamB) {
    var a = { nama: nA, tgl: tA, jam: jamA };
    var b = { nama: nB, tgl: tB, jam: jamB };
    var pasangan;
    if (a.nama < b.nama || (a.nama === b.nama && a.tgl <= b.tgl)) {
      pasangan = [a, b];
    } else {
      pasangan = [b, a];
    }
    var bahan = pasangan[0].nama + '|' + pasangan[0].tgl;
    if (pasangan[0].jam !== null) bahan += '|' + pasangan[0].jam;
    bahan += '|' + pasangan[1].nama + '|' + pasangan[1].tgl;
    if (pasangan[1].jam !== null) bahan += '|' + pasangan[1].jam;
    return bahan;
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
  // API baru: hitungSkor(namaA, tglA, namaB, tglB, { jamA, jamB }).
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
    var jamA = parseJam(opsi.jamA, 'orang pertama');
    var jamB = parseJam(opsi.jamB, 'orang kedua');

    var persenHash = skorHash(susunBahan(nA, tA, nB, tB, jamA, jamB));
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
      // Statistik, bukan skor.
      selisihUmur: selisihUmur(infoA, infoB),
      // Skor per komponen 0-100, tampil di detail, tidak masuk rumus skor inti.
      kecocokanShio: skorShio(infoA.shio, infoB.shio),
      kecocokanUnsur: skorUnsur(infoA.unsur, infoB.unsur),
      kecocokanHari: skorHari(infoA.hari, infoB.hari),
      kecocokanElemen: zodiak.skorKecocokanZodiak(zA, zB),
      kecocokanNumerologi: zodiak.skorNumerologi(infoA.lifePath, infoB.lifePath),
      persenHash: persenHash,
      persenZodiak: persenZodiak,
      skor: skor
    };
  }

  window.hitungSkor = hitungSkor;
})();
