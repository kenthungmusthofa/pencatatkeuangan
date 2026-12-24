import { KATEGORI, MAKS_FILE, MAKS_RUPIAH, kosong, bacaCadangan, tanggalLokal, tanggalPanjang, perluBackup } from './keuangan.js';
import { muat, simpan, amati, mintaPersisten, statusPersisten } from './storage.js';
import { dashboard, riwayat } from './tampilan.js';
import { gerakDikurangi, pasangKilauPointer, perbaruiIndikatorNav, staggerKartu, terapkanGaya, transisiHalaman } from './efek.js';

const $ = id => document.getElementById(id);
const root = document.documentElement;
const sistem = window.matchMedia('(prefers-color-scheme: dark)');
const formatAngka = new Intl.NumberFormat('id-ID');
const judulAplikasi = document.title;
let keadaan = muat();
let tampilan = 'hari-ini';
let tanggal = tanggalLokal();
let sesiEditor;
let sesiSetelan;
let aksiKonfirmasi;
let timerPesan;
let timerSembunyi;
let sudahMuat = false;
let idSorot = '';

function toast(teks, gagal = false) {
    const wadah = $('toast');
    clearTimeout(timerPesan);
    clearTimeout(timerSembunyi);
    wadah.textContent = teks;
    wadah.classList.toggle('bad', gagal);
    wadah.hidden = false;
    wadah.classList.remove('tampil');
    void wadah.offsetWidth;
    wadah.classList.add('tampil');
    timerPesan = setTimeout(() => {
        wadah.classList.remove('tampil');
        timerSembunyi = setTimeout(() => { wadah.hidden = true; }, gerakDikurangi() ? 0 : 320);
    }, gagal ? 8500 : 3500);
}
function peringatan() {
    $('masalah').textContent = keadaan.galat;
    $('masalah').hidden = !keadaan.galat;
}
function tema(pratinjau = null) {
    const sumber = pratinjau || keadaan.buku.pengaturan;
    terapkanGaya(sumber, sistem.matches);
    const pilihan = sumber.tema;
    const manual = pilihan === 'gelap' || pilihan === 'terang';
    const tombol = document.querySelector('button[data-tema]');
    const temaSistem = sistem.matches ? 'gelap' : 'terang';
    const kebalikan = sistem.matches ? 'terang' : 'gelap';
    tombol.dataset.lanjut = manual ? (pilihan === kebalikan ? temaSistem : 'otomatis') : kebalikan;
    tombol.title = 'Tema ' + pilihan + '. Gunakan tema ' + tombol.dataset.lanjut;
    tombol.setAttribute('aria-label', tombol.title);
}
function statusBackup() {
    const akhir = keadaan.buku.pengaturan.terakhirBackup;
    $('backup-status').textContent = 'Terakhir backup: ' + (akhir ? tanggalPanjang(akhir) : 'belum pernah')
        + (perluBackup(akhir, tanggal) ? '. Ekspor buku untuk menyimpan cadangan.' : '.');
    statusPenyimpanan();
}
async function statusPenyimpanan() {
    const el = $('storage-status');
    if (!el) return;
    const persisten = await statusPersisten();
    el.textContent = persisten === null
        ? 'Penyimpanan: tidak didukung browser ini, rajin ekspor ya.'
        : persisten
            ? 'Penyimpanan: persisten, browser tidak menghapus data tanpa izinmu.'
            : 'Penyimpanan: best-effort, browser bisa menghapus data saat ruang sempit, rajin ekspor ya.';
}
function isiSetelan() {
    const p = keadaan.buku.pengaturan;
    const f = $('setelan').elements;
    f.saldoAwal.value = formatAngka.format(p.saldoAwal);
    f.batasHarian.value = p.batasHarian === null ? '' : formatAngka.format(p.batasHarian);
    f.saldoAwal.setCustomValidity('');
    f.batasHarian.setCustomValidity('');
    f.tema.value = p.tema;
    f.kaca.value = p.kaca;
    f.latar.value = p.latar;
    sesiSetelan = keadaan;
    statusBackup();
}
function gambar(isiForm = true, bukaBaru = false) {
    tanggal = tanggalLokal();
    tema();
    peringatan();
    const sorot = idSorot;
    idSorot = '';
    if (tampilan === 'hari-ini') dashboard(keadaan.buku, tanggal, { bukaBaru, idSorot: sorot });
    if (tampilan === 'riwayat') riwayat(keadaan.buku, tanggal, { idSorot: sorot });
    if (tampilan === 'pengaturan') {
        if (isiForm) isiSetelan(); else statusBackup();
    }
}
let sudahMintaPersisten = false;
async function tulis(buku, asal, pemulihan = false, sorotId = '') {
    if (asal.galat && !pemulihan) throw new Error(asal.galat);
    keadaan = await simpan(buku, asal.revisi);
    // Minta penyimpanan persisten setelah ada aktivitas tersimpan, bukan tiap load:
    // sinyal engagement membuat browser lebih mungkin menyetujui, dan prompt
    // (mis. Firefox) muncul dalam konteks yang jelas. Cukup sekali per sesi.
    if (!sudahMintaPersisten) {
        sudahMintaPersisten = true;
        mintaPersisten().then(() => { if (tampilan === 'pengaturan') statusPenyimpanan(); });
    }
    if (sorotId) idSorot = sorotId;
    gambar();
}
function pesanForm(form, pesan) {
    const el = form.querySelector('[data-error]');
    el.hidden = !pesan;
    el.textContent = pesan;
}
function nilaiUang(input, min) {
    const digit = input.value.replaceAll('.', '');
    const n = Number(digit);
    if (!/^\d+$/.test(digit) || !Number.isSafeInteger(n) || n < min || n > MAKS_RUPIAH) {
        throw new Error('Masukkan Rupiah bulat dari ' + formatAngka.format(min) + ' sampai ' + formatAngka.format(MAKS_RUPIAH) + '.');
    }
    return n;
}

// Pemisah ribuan diperbarui sambil mempertahankan letak kursor dari sisi kanan.
document.addEventListener('input', e => {
    const el = e.target;
    if (!el.matches('[data-uang]')) return;
    if (/[^\d.]/.test(el.value)) {
        el.setCustomValidity('Gunakan angka Rupiah bulat tanpa tanda minus, koma, atau huruf.');
        return;
    }
    el.setCustomValidity('');
    const kanan = el.value.slice(el.selectionStart).replace(/\D/g, '').length;
    const angka = el.value.replace(/\D/g, '');
    el.value = angka ? formatAngka.format(Number(angka)) : '';
    let posisi = el.value.length;
    for (let n = 0; posisi && n < kanan; ) {
        if (/\d/.test(el.value[--posisi])) n++;
    }
    el.setSelectionRange(posisi, posisi);
});
for (const k of KATEGORI) {
    const label = document.createElement('label');
    label.className = 'choice';
    const input = document.createElement('input');
    Object.assign(input, { type: 'radio', name: 'kategori', value: k, required: true });
    const span = document.createElement('span');
    span.textContent = k;
    label.append(input, span);
    $('chips').append(label);
}
for (let m = 0; m < 12; m++) {
    const nama = new Intl.DateTimeFormat('id-ID', { month: 'long' }).format(new Date(2000, m, 1));
    $('filter').elements.bulan.add(new Option(nama, String(m + 1).padStart(2, '0')));
}

function bukaEditor(id) {
    const t = id && keadaan.buku.transaksi.find(item => item.id === id);
    if (id && !t) {
        toast('Transaksi tidak ditemukan.', true);
        pindah(tampilan);
        return;
    }
    sesiEditor = { asal: keadaan, transaksi: t || null, kembali: tampilan };
    const form = $('transaksi');
    form.reset();
    form.elements.jumlah.setCustomValidity('');
    form.elements.tanggal.value = t?.tanggal || tanggalLokal();
    form.elements.jenis.value = t?.jenis || 'pengeluaran';
    form.elements.kategori.value = t?.kategori || KATEGORI[0];
    form.elements.keterangan.value = t?.keterangan || '';
    form.elements.jumlah.value = t ? formatAngka.format(t.jumlah) : '';
    $('judul-editor').textContent = t ? 'Edit transaksi' : 'Tambah transaksi';
    pesanForm(form, '');
    $('editor').showModal();
}
function pindah(view) {
    history.replaceState(null, '', '#/' + view);
    rute();
}
function rute() {
    const hash = location.hash.slice(2);
    const tambah = hash === 'tambah';
    const edit = hash.startsWith('edit/');
    const dialogTerbuka = $('konfirmasi').open || $('editor').open;
    if ($('konfirmasi').open) $('konfirmasi').close();
    if ($('editor').open) $('editor').close();
    const tujuan = tambah || edit ? tampilan : ['riwayat', 'pengaturan'].includes(hash) ? hash : 'hari-ini';
    if (!tambah && !edit && hash !== tujuan) history.replaceState(null, '', '#/' + tujuan);

    const gantiHalaman = !sudahMuat || tujuan !== tampilan;
    const pakaiTransisi = sudahMuat && tujuan !== tampilan && !tambah && !edit && !dialogTerbuka;
    tampilan = tujuan;

    for (const a of document.querySelectorAll('.desktop-nav a')) {
        if (a.hash === '#/' + tujuan) a.setAttribute('aria-current', 'page');
        else a.removeAttribute('aria-current');
    }
    for (const a of document.querySelectorAll('.bottom-nav a')) {
        if (a.hash === '#/' + (tambah || edit ? 'tambah' : tujuan)) a.setAttribute('aria-current', 'page');
        else a.removeAttribute('aria-current');
    }
    perbaruiIndikatorNav();

    const perbaruiDOM = () => {
        for (const view of document.querySelectorAll('.view')) view.hidden = view.id !== tujuan;
        gambar(true, gantiHalaman && !tambah && !edit);
        if (gantiHalaman && !tambah && !edit) staggerKartu($(tujuan));
        if (!tambah && !edit) {
            document.title = $(tujuan).querySelector('h1').textContent + ' · ' + judulAplikasi;
            window.scrollTo({ top: 0, behavior: 'instant' });
            $('utama').focus({ preventScroll: true });
        }
    };

    transisiHalaman(perbaruiDOM, pakaiTransisi);
    sudahMuat = true;
    if (tambah || edit) bukaEditor(edit ? hash.slice(5) : null);
}
$('editor').addEventListener('cancel', e => { e.preventDefault(); pindah(sesiEditor.kembali); });
document.querySelectorAll('[data-tutup]').forEach(b => b.addEventListener('click', () => pindah(sesiEditor.kembali)));
window.addEventListener('hashchange', rute);
document.querySelector('.skip').addEventListener('click', e => { e.preventDefault(); $('utama').focus(); });

$('transaksi').addEventListener('submit', async e => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = form.elements;
    const { asal, transaksi } = sesiEditor;
    try {
        const baru = { id: transaksi?.id || idBaru(), dibuat: transaksi?.dibuat || new Date().toISOString(),
            tanggal: f.tanggal.value, jenis: f.jenis.value, kategori: f.kategori.value,
            jumlah: nilaiUang(f.jumlah, 1), keterangan: f.keterangan.value.trim() };
        if (!baru.keterangan) throw new Error('Isi keterangan transaksi.');
        const buku = structuredClone(asal.buku);
        if (transaksi) buku.transaksi[buku.transaksi.findIndex(t => t.id === transaksi.id)] = baru;
        else buku.transaksi.push(baru);
        if (asal.galat) throw new Error(asal.galat);
        keadaan = await simpan(buku, asal.revisi);
        idSorot = baru.id;
        pindah('hari-ini');
        toast(transaksi ? 'Perubahan transaksi tersimpan.' : 'Transaksi berhasil ditambahkan.');
    } catch (err) { pesanForm(form, err.message); }
});
function idBaru() {
    if (crypto.randomUUID) return crypto.randomUUID();
    const b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 15) | 64;
    b[8] = (b[8] & 63) | 128;
    const s = [...b].map(n => n.toString(16).padStart(2, '0')).join('');
    return [s.slice(0, 8), s.slice(8, 12), s.slice(12, 16), s.slice(16, 20), s.slice(20)].join('-');
}

// Satu dialog konfirmasi untuk hapus transaksi, impor, dan pengosongan buku.
function konfirmasi(judul, isi, tombol, lakukan, ketik = false) {
    aksiKonfirmasi = lakukan;
    $('judul-konfirmasi').textContent = judul;
    $('isi-konfirmasi').textContent = isi;
    $('setuju').textContent = tombol;
    const f = $('tindak');
    f.reset();
    pesanForm(f, '');
    $('label-hapus').hidden = !ketik;
    f.elements.kata.required = ketik;
    $('konfirmasi').showModal();
    (ketik ? f.elements.kata : f.querySelector('[data-batal]')).focus();
}
$('tindak').querySelector('[data-batal]').onclick = () => $('konfirmasi').close();
$('tindak').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.currentTarget;
    if (!$('label-hapus').hidden && f.elements.kata.value !== 'HAPUS') {
        pesanForm(f, 'Ketik HAPUS dengan huruf besar untuk mengosongkan buku.');
        return;
    }
    $('setuju').disabled = true;
    try {
        await aksiKonfirmasi();
        if ($('konfirmasi').open) $('konfirmasi').close();
    } catch (err) {
        if ($('konfirmasi').open) pesanForm(f, err.message);
        else toast(err.message, true);
    } finally { $('setuju').disabled = false; }
});
$('utama').addEventListener('click', e => {
    const tombol = e.target.closest('[data-edit], [data-hapus]');
    if (!tombol) return;
    if (tombol.dataset.edit) { location.hash = '/edit/' + tombol.dataset.edit; return; }
    const asal = keadaan;
    const t = asal.buku.transaksi.find(item => item.id === tombol.dataset.hapus);
    if (t) konfirmasi('Hapus transaksi ini?', t.keterangan + ' · ' + tanggalPanjang(t.tanggal), 'Hapus transaksi', async () => {
        const buku = structuredClone(asal.buku);
        buku.transaksi = buku.transaksi.filter(item => item.id !== t.id);
        $('konfirmasi').close();
        const selector = '.view:not([hidden]) .transaction[data-id="' + CSS.escape(t.id) + '"]';
        const baris = document.querySelector(selector);
        if (baris && !gerakDikurangi()) {
            baris.classList.add('keluar');
            await new Promise(r => setTimeout(r, 280));
        }
        await tulis(buku, asal);
        toast('Transaksi dihapus.');
    });
});
$('filter').addEventListener('input', () => riwayat(keadaan.buku, tanggal));
$('filter').addEventListener('reset', () => setTimeout(() => riwayat(keadaan.buku, tanggal), 0));
$('filter').addEventListener('submit', e => e.preventDefault());
$('pengaturan').addEventListener('change', e => {
    if (!['tema', 'kaca', 'latar'].includes(e.target.name)) return;
    const f = $('setelan').elements;
    tema({ tema: f.tema.value, kaca: f.kaca.value, latar: f.latar.value });
});
$('setelan').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.currentTarget.elements;
    try {
        const buku = structuredClone(sesiSetelan.buku);
        Object.assign(buku.pengaturan, {
            saldoAwal: nilaiUang(f.saldoAwal, 0),
            tema: f.tema.value,
            kaca: f.kaca.value,
            latar: f.latar.value,
            batasHarian: f.batasHarian.value === '' ? null : nilaiUang(f.batasHarian, 1)
        });
        await tulis(buku, sesiSetelan);
        toast('Pengaturan tersimpan.');
    } catch (err) { toast(err.message, true); }
});
document.querySelector('button[data-tema]').addEventListener('click', async e => {
    const buku = structuredClone(keadaan.buku);
    buku.pengaturan.tema = e.currentTarget.dataset.lanjut;
    try { await tulis(buku, keadaan); } catch (err) { toast(err.message, true); }
});
sistem.addEventListener('change', () => {
    if (tampilan === 'pengaturan') {
        const f = $('setelan').elements;
        tema({ tema: f.tema.value, kaca: f.kaca.value, latar: f.latar.value });
    } else tema();
});
const gerak = document.querySelector('.gerak');
root.dataset.gerak = 'aktif';
gerak.addEventListener('click', () => {
    const jeda = root.dataset.gerak === 'aktif';
    root.dataset.gerak = jeda ? 'jeda' : 'aktif';
    gerak.textContent = jeda ? 'Lanjutkan animasi latar' : 'Jeda animasi latar';
});

$('ekspor').addEventListener('click', async () => {
    const asal = keadaan;
    if (asal.galat) { toast(asal.galat, true); return; }
    const buku = structuredClone(asal.buku);
    const hari = tanggalLokal();
    buku.pengaturan.terakhirBackup = hari;
    const url = URL.createObjectURL(new Blob([JSON.stringify(buku)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'keuangan-harian-' + hari + '.json';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    // Tanggal backup baru dicatat setelah pengguna memastikan berkasnya tersimpan,
    // agar unduhan yang batal/gagal tidak mereset pengingat 14 hari.
    konfirmasi('Berkas sudah tersimpan?',
        'Unduhan cadangan ' + a.download + ' sudah dimulai. Tanggal backup hanya dicatat bila berkasnya benar-benar tersimpan.',
        'Sudah tersimpan', async () => {
            await tulis(buku, asal);
            toast('Backup tercatat. Simpan berkas JSON cadangan di tempat pribadi.');
        });
});
$('impor').onclick = () => $('berkas').click();
$('berkas').addEventListener('change', async e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const asal = keadaan;
    try {
        if (file.size > MAKS_FILE) throw new Error('Ukuran berkas melebihi 5 MiB.');
        const buku = bacaCadangan(await file.text());
        const lokal = asal.galat ? 'Data lokal tidak dapat dihitung.' : 'Buku saat ini berisi ' + asal.buku.transaksi.length + ' transaksi.';
        konfirmasi('Pulihkan cadangan?', 'Berkas berisi ' + buku.transaksi.length + ' transaksi. ' + lokal
            + ' Seluruh transaksi dan pengaturan di browser ini akan diganti.', 'Pulihkan data', async () => {
            await tulis(buku, asal, true);
            toast('Cadangan berhasil dipulihkan.');
        });
    } catch (err) { toast(err.message, true); }
});
$('hapus-semua').onclick = () => {
    const asal = keadaan;
    const rincian = asal.galat ? 'Buku lokal tidak dapat dibaca.' : 'Buku ini berisi ' + asal.buku.transaksi.length + ' transaksi.';
    konfirmasi('Hapus semua data?', rincian + ' Seluruh transaksi dan pengaturan akan dihapus permanen.', 'Hapus permanen', async () => {
        await tulis(kosong(), asal, true);
        toast('Buku sudah dikosongkan.');
    }, true);
};

// Tab lain dan pergantian hari memperbarui ringkasan tanpa menimpa formulir terbuka.
amati(() => { keadaan = muat(); gambar(tampilan !== 'pengaturan'); });
function periksaHari() { if (tanggal !== tanggalLokal()) gambar(false); }
window.addEventListener('focus', periksaHari);
setInterval(periksaHari, 30000);
pasangKilauPointer();
rute();
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => toast('Mode offline belum siap. Muat ulang saat terhubung.', true));
}
