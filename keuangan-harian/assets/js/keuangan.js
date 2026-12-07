// Model buku versi 2. Semua perhitungan juga bisa dijalankan di Node tanpa browser.
// Versi 2 menambah pilihan tampilan (gaya kaca dan tema latar). Buku versi 1 dimigrasikan otomatis.
export const VERSI = 2;
export const KATEGORI = ['Makan', 'Transport', 'Belanja', 'Tagihan', 'Hiburan', 'Pendidikan', 'Uang Saku', 'Gaji', 'Lainnya'];
export const JENIS = ['pengeluaran', 'pemasukan'];
export const TEMA = ['otomatis', 'terang', 'gelap'];
export const KACA = ['otomatis', 'frosted', 'clear', 'blur'];
export const LATAR = ['lautan', 'hutan', 'senja', 'malam'];
const KUNCI_PENGATURAN_V1 = ['saldoAwal', 'batasHarian', 'tema', 'terakhirBackup'];
export const MAKS_RUPIAH = 999_999_999_999;
export const MAKS_FILE = 5 * 1024 * 1024;
const angka = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
const namaTanggal = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export function kosong() {
    return { versi: VERSI, transaksi: [], pengaturan: { saldoAwal: 0, batasHarian: null, tema: 'otomatis', terakhirBackup: null,
        kaca: 'otomatis', latar: 'lautan' } };
}

export function rupiah(n) {
    return (n < 0 ? '−Rp ' : 'Rp ') + angka.format(Math.abs(n));
}

export function tanggalLokal(d = new Date()) {
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
}

export function tanggalValid(s) {
    if (typeof s !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(s)) return false;
    const d = new Date(s + 'T12:00:00');
    return !Number.isNaN(d.valueOf()) && tanggalLokal(d) === s;
}

export function tanggalPanjang(tanggal) {
    return namaTanggal.format(new Date(tanggal + 'T12:00:00'));
}

export function perluBackup(terakhir, hari) {
    if (!terakhir) return true;
    const batas = new Date(hari + 'T12:00:00');
    batas.setDate(batas.getDate() - 14);
    return terakhir < tanggalLokal(batas);
}

export function total(baris) {
    const hasil = { pemasukan: 0, pengeluaran: 0 };
    for (const t of baris) hasil[t.jenis] += t.jumlah;
    return hasil;
}

export function kelompokTanggal(baris) {
    const grup = new Map();
    const urut = [...baris].sort((a, b) => b.tanggal.localeCompare(a.tanggal)
        || b.dibuat.localeCompare(a.dibuat) || a.id.localeCompare(b.id));
    for (const t of urut) {
        if (!grup.has(t.tanggal)) grup.set(t.tanggal, []);
        grup.get(t.tanggal).push(t);
    }
    return [...grup].map(([tanggal, transaksi]) => ({ tanggal, transaksi, ...total(transaksi) }));
}

export function ringkasan(buku, hari) {
    const semua = total(buku.transaksi);
    const harian = total(buku.transaksi.filter(t => t.tanggal === hari));
    const bulan = buku.transaksi.filter(t => t.tanggal.slice(0, 7) === hari.slice(0, 7));
    const bulanan = total(bulan);
    const kategori = KATEGORI.map(nama => ({
        nama, jumlah: total(bulan.filter(t => t.kategori === nama)).pengeluaran
    })).filter(k => k.jumlah > 0).sort((a, b) => b.jumlah - a.jumlah);
    const batas = buku.pengaturan.batasHarian;
    // Pembagi rata-rata adalah hari kalender yang sudah berjalan, termasuk hari ini.
    return { saldo: buku.pengaturan.saldoAwal + semua.pemasukan - semua.pengeluaran,
        harian, bulanan, kategori, rata: Math.round(bulanan.pengeluaran / Number(hari.slice(-2))),
        sisa: batas === null ? null : batas - harian.pengeluaran,
        tingkat: batas === null ? null : harian.pengeluaran > batas ? 'lebih' : harian.pengeluaran >= batas * 0.7 ? 'dekat' : 'aman' };
}

export function tujuhHari(baris, hari) {
    const tanggal = new Date(hari + 'T12:00:00');
    tanggal.setDate(tanggal.getDate() - 6);
    const minggu = new Map();
    for (let i = 0; i < 7; i++) {
        minggu.set(tanggalLokal(tanggal), 0);
        tanggal.setDate(tanggal.getDate() + 1);
    }
    for (const t of baris) {
        if (t.jenis === 'pengeluaran' && minggu.has(t.tanggal)) minggu.set(t.tanggal, minggu.get(t.tanggal) + t.jumlah);
    }
    return [...minggu].map(([tanggal, jumlah]) => ({ tanggal, jumlah }));
}

// Berkas impor dan isi penyimpanan melewati pemeriksaan yang sama sebelum digunakan.
function cocok(obj, kunci) {
    return obj !== null && typeof obj === 'object' && !Array.isArray(obj)
        && Object.keys(obj).length === kunci.length && kunci.every(k => Object.hasOwn(obj, k));
}
function uangValid(n, minimum) {
    return Number.isSafeInteger(n) && n >= minimum && n <= MAKS_RUPIAH;
}
function waktuValid(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(s)) return false;
    const d = new Date(s);
    return !Number.isNaN(d.valueOf()) && d.toISOString() === s;
}
export function validasiBuku(b) {
    if (!cocok(b, ['versi', 'transaksi', 'pengaturan']) || b.versi !== VERSI || !Array.isArray(b.transaksi)) {
        throw new Error('Struktur atau versi cadangan tidak dikenali.');
    }
    const p = b.pengaturan;
    if (!cocok(p, [...KUNCI_PENGATURAN_V1, 'kaca', 'latar'])
        || !uangValid(p.saldoAwal, 0) || !(p.batasHarian === null || uangValid(p.batasHarian, 1))
        || !TEMA.includes(p.tema) || !(p.terakhirBackup === null || tanggalValid(p.terakhirBackup))
        || !KACA.includes(p.kaca) || !LATAR.includes(p.latar)) {
        throw new Error('Pengaturan buku tidak valid. Periksa saldo, batas harian, tema, gaya kaca, latar, dan tanggal backup.');
    }
    const ids = new Set();
    let akumulasi = p.saldoAwal;
    for (const [i, t] of b.transaksi.entries()) {
        if (!cocok(t, ['id', 'tanggal', 'keterangan', 'kategori', 'jumlah', 'jenis', 'dibuat'])
            || typeof t.id !== 'string' || !/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(t.id)
            || ids.has(t.id.toLowerCase()) || !tanggalValid(t.tanggal) || !waktuValid(t.dibuat)
            || typeof t.keterangan !== 'string' || !t.keterangan.trim() || t.keterangan.length > 160
            || !KATEGORI.includes(t.kategori) || !JENIS.includes(t.jenis) || !uangValid(t.jumlah, 1)) {
            throw new Error('Transaksi ke-' + (i + 1) + ' tidak valid atau memiliki ID ganda.');
        }
        ids.add(t.id.toLowerCase());
        akumulasi += t.jumlah;
        if (!Number.isSafeInteger(akumulasi)) throw new Error('Total melampaui batas hitung Rupiah yang tepat.');
    }
    return b;
}
// Buku versi 1 (tanpa pilihan tampilan) diberi nilai tampilan bawaan, lalu diperiksa seperti biasa.
export function migrasi(isi) {
    if (isi?.versi !== 1 || !cocok(isi.pengaturan, KUNCI_PENGATURAN_V1)) return isi;
    return { ...isi, versi: VERSI, pengaturan: { ...isi.pengaturan, kaca: 'otomatis', latar: 'lautan' } };
}
export function bacaCadangan(teks) {
    let isi;
    try { isi = JSON.parse(teks); } catch { throw new Error('Berkas ini bukan JSON yang valid.'); }
    return validasiBuku(migrasi(isi));
}
