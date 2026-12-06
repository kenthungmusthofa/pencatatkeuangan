<?php
require __DIR__ . '/includes/fungsi.php';
$judul = 'Instalasi buku';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    periksa_token('install.php');
    try {
        $server = koneksi(false);
        kueri($server, 'CREATE DATABASE IF NOT EXISTS `' . nama_database() . '` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
        $pdo = koneksi();
        // DDL MySQL melakukan commit otomatis. Jalankan sebelum transaksi data contoh.
        kueri($pdo, "CREATE TABLE IF NOT EXISTS transaksi (
            id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            tanggal DATE NOT NULL,
            keterangan VARCHAR(160) NOT NULL,
            kategori VARCHAR(32) NOT NULL,
            jumlah DECIMAL(12,0) UNSIGNED NOT NULL,
            jenis ENUM('pemasukan','pengeluaran') NOT NULL,
            versi INT UNSIGNED NOT NULL DEFAULT 1,
            INDEX urutan (tanggal, id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
        kueri($pdo, 'CREATE TABLE IF NOT EXISTS pemasangan (id TINYINT PRIMARY KEY) ENGINE=InnoDB');
        $pdo->beginTransaction();
        // Satu penanda menghindari penggandaan contoh meski instalasi dikirim bersamaan.
        $baru = kueri($pdo, 'INSERT IGNORE INTO pemasangan (id) VALUES (1)')->rowCount() === 1;
        if ($baru && teks($_POST, 'contoh') === '1') {
            $contoh = [
                ['Gaji bulanan', 'Gaji', 6250000, 'pemasukan'],
                ['Langganan internet', 'Tagihan', 285000, 'pengeluaran'],
                ['Belanja mingguan', 'Belanja', 320000, 'pengeluaran'],
                ['Tiket bioskop', 'Hiburan', 60000, 'pengeluaran'],
                ['Isi kartu transportasi', 'Transport', 100000, 'pengeluaran'],
                ['Makan siang', 'Makan', 45000, 'pengeluaran'],
                ['Uang saku tambahan', 'Uang Saku', 250000, 'pemasukan'],
                ['Belanja buah', 'Makan', 85000, 'pengeluaran'],
            ];
            foreach ($contoh as $i => $baris) {
                $hari = min(1 + $i * 2, (int) date('j'));
                $tanggal = sprintf('%s-%02d', date('Y-m'), $hari);
                kueri($pdo, 'INSERT INTO transaksi (tanggal,keterangan,kategori,jumlah,jenis) VALUES (?,?,?,?,?)', [$tanggal, ...$baris]);
            }
        }
        $pdo->commit();
        pesan($baru ? 'Buku keuangan siap digunakan.' : 'Buku ini sudah terpasang. Catatan Anda tetap tersimpan.');
        alihkan('index.php');
    } catch (Throwable $e) {
        if (isset($pdo) && $pdo->inTransaction()) {
            $pdo->rollBack();
        }
        error_log('[Instalasi Keuangan Harian] ' . $e->getMessage());
        pesan('Instalasi belum selesai. Periksa MySQL, nama database, serta akun dan hak akses di config.php.', true);
        alihkan('install.php');
    }
}
$terpasang = false;
try {
    // Saat pemasang dibuka kembali, tampilkan jalan kembali ke buku yang sudah ada.
    $terpasang = (bool) kueri(koneksi(), 'SELECT id FROM pemasangan WHERE id = 1')->fetchColumn();
} catch (PDOException $e) {
    if (!in_array($e->errorInfo[1] ?? 0, [1049, 1146], true)) {
        error_log('[Koneksi Keuangan Harian] ' . $e->getMessage());
        pesan('MySQL belum dapat dihubungi. Periksa layanan Laragon dan akun di config.php.', true);
    }
}
require __DIR__ . '/includes/header.php';
?>
<main class="setup" id="utama">
    <section class="glass setup-box">
        <div class="wallet cover">
            <svg class="waves" aria-hidden="true"><use href="assets/ikon.svg#gelombang"/></svg>
            <div class="wallet-top"><?= ikon('wallet') ?> Buku pribadi</div>
            <div class="cover-type">Keuangan<br>harian<span>.</span></div>
            <div class="wallet-foot"><span>Rupiah Indonesia</span><strong>IDR</strong></div>
        </div>
        <div class="setup-fields">
            <p class="kicker"><?= ikon('stack') ?> Instalasi lokal</p>
            <?php if ($terpasang): ?>
            <h1>Buku sudah terpasang</h1>
            <p>Catatan tersimpan di database <strong><?= h($config['database']) ?></strong>.</p>
            <a class="btn primary" href="index.php">Buka ringkasan <?= ikon('right') ?></a>
            <?php else: ?>
            <h1>Siapkan buku keuangan</h1>
            <p>Pemasukan dan pengeluaran akan tersimpan di MySQL pada komputer ini.</p>
            <form method="post" action="install.php">
                <?= token_form() ?>
                <label class="check-row"><input type="checkbox" name="contoh" value="1"><span><strong>Isi data contoh</strong><small>Mulai dengan 8 transaksi yang bisa diedit atau dihapus.</small></span></label>
                <button class="btn primary" type="submit">Pasang buku keuangan <?= ikon('right') ?></button>
            </form>
            <?php endif; ?>
        </div>
    </section>
</main>
<?php require __DIR__ . '/includes/footer.php';
