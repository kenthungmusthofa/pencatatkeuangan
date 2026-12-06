<?php
require __DIR__ . '/includes/fungsi.php';
$pdo = buku();
$isPost = $_SERVER['REQUEST_METHOD'] === 'POST';
if ($isPost) {
    periksa_token('index.php');
}
$id = filter_var(teks($isPost ? $_POST : $_GET, 'id'), FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
$r = $id ? kueri($pdo, 'SELECT * FROM transaksi WHERE id = ?', [$id])->fetch() : false;
if (!$r) {
    pesan('Transaksi yang dipilih tidak ditemukan.', true);
    alihkan('index.php');
}
$alamat = 'hapus.php?id=' . $id;
if ($isPost) {
    if (teks($_POST, 'konfirmasi') !== 'ya') {
        // Tahap pertama hanya membuka halaman konfirmasi, termasuk saat JavaScript mati.
        alihkan($alamat);
    }
    $versi = teks($_POST, 'versi');
    $hapus = kueri($pdo, 'DELETE FROM transaksi WHERE id = ? AND versi = ?', [$id, ctype_digit($versi) ? $versi : 0]);
    if (!$hapus->rowCount()) {
        pesan('Transaksi berubah. Periksa kembali sebelum menghapus.', true);
        alihkan($alamat);
    }
    pesan('Transaksi berhasil dihapus.');
    alihkan('index.php?' . http_build_query(['bulan' => (int) substr($r['tanggal'], 5, 2), 'tahun' => substr($r['tanggal'], 0, 4)]));
}
$judul = 'Hapus transaksi';
require __DIR__ . '/includes/header.php';
?>
<main class="narrow" id="utama"><a href="index.php" class="back"><?= ikon('back') ?> Ringkasan</a>
    <section class="glass form-card"><p class="kicker"><?= ikon('trash') ?> Konfirmasi</p><h1>Hapus transaksi ini?</h1>
        <p>Transaksi yang dihapus tidak dapat dipulihkan.</p>
        <div class="detail"><strong><?= h($r['keterangan']) ?></strong><span><?= h(tanggal_lokal($r['tanggal'])) ?> · <?= h($r['kategori']) ?></span><b class="<?= $r['jenis'] === 'pemasukan' ? 'income' : 'expense' ?>"><?= h(ucfirst($r['jenis'])) ?> · <?= h(rupiah($r['jumlah'])) ?></b></div>
        <form method="post" action="hapus.php" class="form-actions"><?= token_form() ?><input type="hidden" name="id" value="<?= h($id) ?>"><input type="hidden" name="versi" value="<?= h($r['versi']) ?>"><input type="hidden" name="konfirmasi" value="ya">
            <a href="index.php" class="btn">Batal</a><button class="btn danger"><?= ikon('trash') ?> Hapus transaksi</button>
        </form>
    </section>
</main>
<?php require __DIR__ . '/includes/footer.php';
