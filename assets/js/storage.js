import { kosong, bacaCadangan, validasiBuku, MAKS_FILE } from './keuangan.js';

// Nama kunci mengikuti folder agar dua buku pada satu domain tetap terpisah.
const folder = new URL('../../', import.meta.url).pathname;
const KUNCI = 'keuangan-harian:' + folder;
const pesanAkses = 'Penyimpanan browser tidak tersedia. Izinkan data situs atau buka aplikasi di jendela biasa.';
const pesanKonflik = 'Buku berubah di tab lain. Muat ulang halaman dan periksa data terbaru sebelum mencoba lagi.';

function bacaMentah() {
    try { return localStorage.getItem(KUNCI); }
    catch { throw new Error(pesanAkses); }
}
export function muat() {
    let revisi;
    try {
        revisi = bacaMentah();
        return { buku: revisi === null ? kosong() : bacaCadangan(revisi), revisi, galat: '' };
    } catch (e) {
        return { buku: kosong(), revisi, galat: revisi === undefined ? e.message :
            'Data tersimpan tidak dapat dibaca. Pulihkan cadangan melalui Pengaturan sebelum mencatat kembali.' };
    }
}

export async function simpan(buku, revisi) {
    validasiBuku(buku);
    function tulis() {
        // Bandingkan keadaan sebelum menimpa, termasuk saat impor dan hapus semua.
        if (bacaMentah() !== revisi) throw new Error(pesanKonflik);
        const baru = JSON.stringify(buku);
        if (new Blob([baru]).size > MAKS_FILE) throw new Error('Ukuran buku melebihi batas cadangan 5 MiB.');
        try { localStorage.setItem(KUNCI, baru); }
        catch { throw new Error('Buku gagal disimpan. Periksa izin penyimpanan dan ruang kosong browser.'); }
        return { buku, revisi: baru, galat: '' };
    }
    return navigator.locks ? navigator.locks.request(KUNCI, tulis) : tulis();
}

export function amati(perbarui) {
    window.addEventListener('storage', e => { if (e.key === KUNCI || e.key === null) perbarui(); });
}

export async function mintaPersisten() {
    try { await navigator.storage?.persist?.(); }
    catch { /* Browser dapat menolak. Ekspor tetap tersedia sebagai cadangan. */ }
}
