import test from 'node:test';
import assert from 'node:assert/strict';
import { kosong, ringkasan, tujuhHari, kelompokTanggal, total, rupiah, tanggalLokal, tanggalValid,
    bacaCadangan, validasiBuku, perluBackup, migrasi, MAKS_RUPIAH } from './assets/js/keuangan.js';

// Transaksi sintetis hanya hidup selama pengujian Node.
function transaksi(n, jumlah, tanggal, jenis = 'pengeluaran', kategori = 'Makan') {
    return { id: '00000000-0000-4000-8000-' + String(n).padStart(12, '0'), keterangan: 'Uji ' + n,
        jumlah, tanggal, jenis, kategori, dibuat: tanggal + 'T01:00:00.000Z' };
}
function bukuUji() {
    const buku = kosong();
    buku.pengaturan.saldoAwal = 200000;
    buku.pengaturan.batasHarian = 100000;
    buku.transaksi = [transaksi(1, 25000, '2024-02-29'), transaksi(2, 30000, '2024-03-01', 'pengeluaran', 'Belanja'),
        transaksi(3, 65000, '2024-03-02'), transaksi(4, 100000, '2024-03-02', 'pemasukan', 'Gaji')];
    return buku;
}
test('buku baru kosong, tanpa batas dan tanpa backup', () => {
    const b = kosong();
    assert.deepEqual(b.transaksi, []);
    const s = ringkasan(b, '2024-03-02');
    assert.equal(s.saldo, 0);
    assert.equal(s.sisa, null);
    assert.equal(s.rata, 0);
    assert.deepEqual(s.kategori, []);
    assert.equal(b.pengaturan.terakhirBackup, null);
});
test('saldo seluruh waktu dan total lokal harian/bulanan', () => {
    const s = ringkasan(bukuUji(), '2024-03-02');
    assert.equal(s.saldo, 180000);
    assert.deepEqual(s.harian, { pemasukan: 100000, pengeluaran: 65000 });
    assert.deepEqual(s.bulanan, { pemasukan: 100000, pengeluaran: 95000 });
    assert.equal(s.rata, 47500);
    assert.equal(s.sisa, 35000);
    assert.deepEqual(s.kategori[0], { nama: 'Makan', jumlah: 65000 });
});
test('ambang jatah 70% dan 100% inklusif', () => {
    const b = kosong();
    b.pengaturan.batasHarian = 100;
    for (const [n, tingkat] of [[69,'aman'],[70,'dekat'],[100,'dekat'],[101,'lebih']]) {
        b.transaksi = [transaksi(1, n, '2024-03-02')];
        const s = ringkasan(b, '2024-03-02');
        assert.equal(s.tingkat, tingkat);
        assert.equal(s.sisa, 100 - n);
        assert.equal(s.saldo, -n);
    }
});
test('tujuh hari lintas bulan kabisat, urutan tanggal dan subtotal', () => {
    const b = bukuUji();
    const pekan = tujuhHari(b.transaksi, '2024-03-02');
    assert.equal(pekan.length, 7);
    assert.equal(pekan[0].tanggal, '2024-02-25');
    assert.deepEqual(pekan.map(d => d.jumlah), [0,0,0,0,25000,30000,65000]);
    const grup = kelompokTanggal(b.transaksi);
    assert.deepEqual(grup.map(g => g.tanggal), ['2024-03-02','2024-03-01','2024-02-29']);
    assert.equal(grup[0].pemasukan - grup[0].pengeluaran, 35000);
    assert.deepEqual(total([]), { pemasukan: 0, pengeluaran: 0 });
});
test('tanggal kalender lokal, pengingat 14 hari dan Rupiah', () => {
    assert.equal(tanggalLokal(new Date(2026, 0, 1, 0, 1)), '2026-01-01');
    assert.ok(tanggalValid('2024-02-29'));
    assert.ok(!tanggalValid('2023-02-29'));
    assert.equal(perluBackup(null, '2024-03-01'), true);
    assert.equal(perluBackup('2024-02-16', '2024-03-01'), false);
    assert.equal(perluBackup('2024-02-15', '2024-03-01'), true);
    assert.equal(rupiah(1250000), 'Rp 1.250.000');
    assert.equal(rupiah(-25000), '−Rp 25.000');
});
test('ekspor dapat dibaca kembali dengan semua nilai utuh', () => {
    const b = bukuUji();
    assert.deepEqual(bacaCadangan(JSON.stringify(b)), b);
    assert.throws(() => bacaCadangan('bukan json'));
});
test('tolak berkas rusak dan versi tak dikenal sebelum penggantian data', () => {
    for (const ubah of [
        b => b.versi++, b => delete b.transaksi, b => b.asing = true,
        b => b.pengaturan.tema = 'lain', b => b.pengaturan.saldoAwal = -1,
        b => b.pengaturan.batasHarian = 0, b => b.pengaturan.terakhirBackup = 'x',
        b => b.transaksi.push(b.transaksi[0]), b => b.transaksi[0].id = 'x',
        b => b.transaksi[0].jumlah = 0, b => b.transaksi[0].jumlah = '100',
        b => b.transaksi[0].jumlah = 0.5, b => b.transaksi[0].jumlah = MAKS_RUPIAH + 1,
        b => b.transaksi[0].tanggal = '2023-02-29', b => b.transaksi[0].dibuat = '2024-02-30T01:00:00.000Z',
        b => b.transaksi[0].jenis = 'transfer', b => b.transaksi[0].kategori = 'asing',
        b => b.transaksi[0].keterangan = ' ', b => delete b.transaksi[0].dibuat,
        b => b.transaksi[0].tambahan = 1, b => b.pengaturan.kaca = 'kabur', b => b.pengaturan.latar = 'gurun',
        b => delete b.pengaturan.kaca, b => b.versi = 1]) {
        const b = bukuUji();
        ubah(b);
        assert.throws(() => validasiBuku(b));
    }
});
test('buku versi 1 dimigrasikan ke versi 2 tanpa mengubah transaksi', () => {
    const b = bukuUji();
    const lama = { versi: 1, transaksi: b.transaksi, pengaturan: { saldoAwal: 200000, batasHarian: 100000, tema: 'gelap', terakhirBackup: null } };
    const baru = bacaCadangan(JSON.stringify(lama));
    assert.equal(baru.versi, 2);
    assert.deepEqual(baru.transaksi, b.transaksi);
    assert.deepEqual(baru.pengaturan, { ...lama.pengaturan, kaca: 'otomatis', latar: 'lautan' });
    assert.equal(ringkasan(baru, '2024-03-02').saldo, 180000);
    // Versi 1 yang strukturnya rusak tetap ditolak, bukan dipaksa lolos migrasi.
    assert.throws(() => bacaCadangan(JSON.stringify({ ...lama, pengaturan: { ...lama.pengaturan, asing: 1 } })));
    assert.equal(migrasi(null), null);
});
