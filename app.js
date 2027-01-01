(function () {
  'use strict';

  var OFFSET_BASIS = 0x811c9dc5;
  var FNV_PRIME = 0x01000193;
  var BOBOT_HASH = 0.6;
  var BOBOT_ZODIAK = 0.4;
  var TAHUN_MINIMAL = 1901;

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

  function fnv1a(teks) {
    var hash = OFFSET_BASIS >>> 0;
    for (var i = 0; i < teks.length; i++) {
      hash ^= teks.charCodeAt(i);
      hash = Math.imul(hash, FNV_PRIME) >>> 0;
    }
    return hash >>> 0;
  }

  function skorHash(namaA, tglA, namaB, tglB) {
    var a = { nama: namaA, tgl: tglA };
    var b = { nama: namaB, tgl: tglB };
    var pasangan;
    if (a.nama < b.nama || (a.nama === b.nama && a.tgl <= b.tgl)) {
      pasangan = [a, b];
    } else {
      pasangan = [b, a];
    }
    var bahan = pasangan[0].nama + '|' + pasangan[0].tgl + '|' + pasangan[1].nama + '|' + pasangan[1].tgl;
    return fnv1a(bahan) % 101;
  }

  function hitungSkor(namaA, tglA, namaB, tglB) {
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

    var persenHash = skorHash(nA, tA, nB, tB);
    var persenZodiak = zodiak.skorKecocokanZodiakNumerologi(nA, tA, nB, tB);
    var skor = Math.round(BOBOT_HASH * persenHash + BOBOT_ZODIAK * persenZodiak);
    if (skor < 0) skor = 0;
    if (skor > 100) skor = 100;

    return {
      skor: skor,
      zodiakA: zodiak.getZodiak(tA),
      zodiakB: zodiak.getZodiak(tB),
      persenZodiak: persenZodiak,
      persenHash: persenHash
    };
  }

  window.hitungSkor = hitungSkor;
})();
