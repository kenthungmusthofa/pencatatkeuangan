import { KATEGORI, kelompokTanggal, perluBackup, ringkasan, rupiah, tanggalPanjang, tujuhHari } from './keuangan.js';

const $ = id => document.getElementById(id);
const ikonKategori = ['food', 'bus', 'bag', 'bill', 'music', 'book', 'wallet', 'work', 'dots'];
const singkat = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' });
const hariPekan = new Intl.DateTimeFormat('id-ID', { weekday: 'short' });

// HTML rangka tampilan bersifat tetap. Teks pengguna wajib diloloskan sebelum masuk ke markup.
function aman(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
function ikon(nama) {
    return '<svg class="ikon" aria-hidden="true"><use href="./assets/ikon.svg#' + nama + '"/></svg>';
}
function kosong(pertama) {
    return '<div class="empty"><span class="empty-icon">' + ikon('book') + '</span><strong>'
        + (pertama ? 'Catat transaksi pertamamu' : 'Belum ada transaksi yang cocok')
        + '</strong>' + (pertama ? '<a class="text-link" href="#/tambah">Tambah transaksi ' + ikon('plus') + '</a>' : '') + '</div>';
}

function daftar(transaksi, bukuKosong) {
    if (!transaksi.length) return kosong(bukuKosong);
    return '<ul class="rows">' + transaksi.map(t => {
        const masuk = t.jenis === 'pemasukan';
        const k = KATEGORI.indexOf(t.kategori);
        return '<li class="transaction"><div class="entry"><span class="cat-icon cat-' + k + '">' + ikon(ikonKategori[k] || 'dots')
            + '</span><div><strong>' + aman(t.keterangan) + '</strong><small>' + aman(t.kategori) + '</small></div></div>'
            + '<strong class="nominal ' + (masuk ? 'income' : 'expense') + '"><span class="sr-only">' + t.jenis + ' </span>'
            + (masuk ? '+' : '−') + rupiah(t.jumlah) + '</strong><div class="actions">'
            + '<button class="icon-btn" data-edit="' + aman(t.id) + '" aria-label="Edit ' + aman(t.keterangan) + '">' + ikon('edit') + '</button>'
            + '<button class="icon-btn danger-hover" data-hapus="' + aman(t.id) + '" aria-label="Hapus ' + aman(t.keterangan) + '">' + ikon('trash') + '</button></div></li>';
    }).join('') + '</ul>';
}

function mingguan(transaksi, hari) {
    const data = tujuhHari(transaksi, hari);
    const maks = Math.max(1, ...data.map(t => t.jumlah));
    const format = t => singkat.format(new Date(t + 'T12:00:00'));
    $('rentang').textContent = format(data[0].tanggal) + ' – ' + format(hari);
    $('jumlah-minggu').textContent = rupiah(data.reduce((n, t) => n + t.jumlah, 0));
    const batang = data.map((t, i) => {
        const tinggi = 47 * t.jumlah / maks;
        return '<rect class="batang" x="' + (i * 50 + 14) + '" y="' + (51 - tinggi) + '" width="22" height="' + tinggi + '" rx="3"/>';
    }).join('');
    $('minggu').innerHTML = '<svg class="plot" viewBox="0 0 350 54" preserveAspectRatio="none" role="img" aria-label="'
        + data.map(t => format(t.tanggal) + ' ' + rupiah(t.jumlah)).join(', ') + '"><path d="M0 4H350 M0 27H350 M0 51H350"/>'
        + batang + '</svg><div class="week-days">' + data.map(t => '<span>' + hariPekan.format(new Date(t.tanggal + 'T12:00:00')) + '</span>').join('') + '</div>';
}

function bulanan(s) {
    let offset = 0;
    const lingkaran = s.kategori.map(k => {
        const persen = 100 * k.jumlah / s.bulanan.pengeluaran;
        const mulai = offset;
        offset += persen;
        return '<circle class="arc cat-' + KATEGORI.indexOf(k.nama) + '" cx="60" cy="60" r="48" pathLength="100" stroke-dasharray="'
            + persen + ' 100" stroke-dashoffset="' + -mulai + '"/>';
    }).join('');
    const legenda = s.kategori.map(k => '<li><span><i class="dot cat-' + KATEGORI.indexOf(k.nama) + '"></i>' + aman(k.nama)
        + '</span><strong>' + rupiah(k.jumlah) + '</strong></li>').join('');
    const rincian = [['Pemasukan', rupiah(s.bulanan.pemasukan)], ['Pengeluaran', rupiah(s.bulanan.pengeluaran)],
        ['Rata-rata per hari', rupiah(s.rata)], ['Kategori terbesar', s.kategori[0]?.nama || 'Belum ada']];
    $('ringkasan-bulan').innerHTML = '<dl class="month-detail">' + rincian.map(([label, nilai]) => '<div><dt>' + label + '</dt><dd>' + aman(nilai) + '</dd></div>').join('')
        + '</dl><div class="donut" role="img" aria-label="Pengeluaran bulan ini dalam ' + s.kategori.length
        + ' kategori"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="track" cx="60" cy="60" r="48"/>'
        + lingkaran + '</svg><div aria-hidden="true"><strong>' + s.kategori.length + '</strong><small>kategori</small></div></div><ul class="legend">' + legenda + '</ul>';
}

export function dashboard(buku, hari) {
    const s = ringkasan(buku, hari);
    $('tanggal-hari').textContent = tanggalPanjang(hari);
    $('saldo').textContent = rupiah(s.saldo);
    $('keluar').textContent = rupiah(s.harian.pengeluaran);
    $('masuk').textContent = rupiah(s.harian.pemasukan);
    if (s.sisa === null) {
        $('jatah').innerHTML = '<a class="text-link" href="#/pengaturan">Atur batas harian ' + ikon('right') + '</a>';
    } else {
        const batas = buku.pengaturan.batasHarian;
        $('jatah').innerHTML = '<strong class="metric-value">' + rupiah(s.sisa) + '</strong><progress class="' + s.tingkat
            + '" max="' + batas + '" value="' + Math.min(batas, s.harian.pengeluaran) + '" aria-label="Pemakaian batas harian"></progress>'
            + '<small>' + (s.sisa < 0 ? 'Melebihi batas ' + rupiah(-s.sisa) : 'Dari batas ' + rupiah(batas)) + '</small>';
    }
    const grup = kelompokTanggal(buku.transaksi.filter(t => t.tanggal === hari));
    $('daftar-hari').innerHTML = daftar(grup[0]?.transaksi || [], !buku.transaksi.length);
    mingguan(buku.transaksi, hari);
    bulanan(s);
    const ingat = $('ingat-backup');
    ingat.hidden = !perluBackup(buku.pengaturan.terakhirBackup, hari);
    ingat.querySelector('span').textContent = buku.pengaturan.terakhirBackup ? 'Sudah lebih dari 14 hari sejak ekspor terakhir.' : 'Buku ini belum pernah dicadangkan.';
}

export function riwayat(buku, hari) {
    const f = $('filter').elements;
    const dulu = f.tahun.value;
    const tahun = [...new Set([hari.slice(0, 4), ...buku.transaksi.map(t => t.tanggal.slice(0, 4))])].sort().reverse();
    f.tahun.replaceChildren(new Option('Semua tahun', ''), ...tahun.map(y => new Option(y, y)));
    if (tahun.includes(dulu)) f.tahun.value = dulu;
    const cari = f.cari.value.trim().toLocaleLowerCase('id');
    const baris = buku.transaksi.filter(t => (!f.jenis.value || t.jenis === f.jenis.value)
        && (!f.bulan.value || t.tanggal.slice(5, 7) === f.bulan.value)
        && (!f.tahun.value || t.tanggal.startsWith(f.tahun.value))
        && t.keterangan.toLocaleLowerCase('id').includes(cari));
    $('daftar-riwayat').innerHTML = baris.length ? kelompokTanggal(baris).map(g => '<section class="glass ledger grup">'
        + '<div class="panel-title"><h2>' + tanggalPanjang(g.tanggal) + '</h2><small>Subtotal ' + rupiah(g.pemasukan - g.pengeluaran)
        + '</small></div>' + daftar(g.transaksi, false) + '</section>').join('') : '<section class="glass">' + kosong(!buku.transaksi.length) + '</section>';
}
