<?php
require __DIR__ . '/includes/fungsi.php';
$pdo = buku();
$judul = 'Ringkasan keuangan';

// Filter dikirim lewat POST bertoken, lalu menjadi URL GET yang dapat dimuat ulang.
$isPost = $_SERVER['REQUEST_METHOD'] === 'POST';
if ($isPost) {
    periksa_token('index.php');
}
$sumber = $isPost ? $_POST : $_GET;
$bulan = teks($sumber, 'bulan', date('n'));
$tahun = teks($sumber, 'tahun', date('Y'));
$cari = mb_substr(teks($sumber, 'cari'), 0, 160);
if (($bulan !== '' && !in_array($bulan, array_map('strval', array_keys(BULAN)), true))
    || ($tahun !== '' && !preg_match('/\A[1-9][0-9]{3}\z/', $tahun))) {
    pesan('Pilih bulan dan tahun yang valid.', true);
    alihkan('index.php');
}
$filter = ['bulan' => $bulan, 'tahun' => $tahun, 'cari' => $cari];
if ($isPost) {
    alihkan('index.php?' . http_build_query($filter));
}

$syarat = [];
$nilai = [];
if ($bulan !== '') {
    $syarat[] = 'MONTH(tanggal) = ?';
    $nilai[] = $bulan;
}
if ($tahun !== '') {
    $syarat[] = 'YEAR(tanggal) = ?';
    $nilai[] = $tahun;
}
if ($cari !== '') {
    // Perlakukan persen dan garis bawah sebagai teks pencarian biasa.
    $syarat[] = "keterangan LIKE ? ESCAPE '!'";
    $nilai[] = '%' . strtr($cari, ['!' => '!!', '%' => '!%', '_' => '!_']) . '%';
}
$where = $syarat ? ' WHERE ' . implode(' AND ', $syarat) : '';

// Baca statistik dan halaman dari snapshot yang sama selama transaksi pembacaan.
$pdo->beginTransaction();
$stat = kueri($pdo, "SELECT
    COALESCE(SUM(CASE WHEN jenis='pemasukan' THEN jumlah ELSE 0 END),0) AS masuk,
    COALESCE(SUM(CASE WHEN jenis='pengeluaran' THEN jumlah ELSE 0 END),0) AS keluar,
    COALESCE(SUM(CASE WHEN jenis='pemasukan' THEN jumlah ELSE -CAST(jumlah AS SIGNED) END),0) AS saldo,
    COUNT(CASE WHEN jenis='pemasukan' THEN 1 END) AS n_masuk,
    COUNT(CASE WHEN jenis='pengeluaran' THEN 1 END) AS n_keluar, COUNT(*) AS total
    FROM transaksi" . $where, $nilai)->fetch();
$grafik = kueri($pdo, 'SELECT kategori, SUM(jumlah) AS total FROM transaksi'
    . $where . ($where ? ' AND' : ' WHERE') . " jenis='pengeluaran' GROUP BY kategori ORDER BY total DESC, kategori", $nilai)->fetchAll();
$tahunAda = kueri($pdo, 'SELECT DISTINCT YEAR(tanggal) AS tahun FROM transaksi ORDER BY tahun DESC')->fetchAll(PDO::FETCH_COLUMN);
$tahunAda = array_unique([...$tahunAda, date('Y'), ...($tahun !== '' ? [$tahun] : [])]);
rsort($tahunAda, SORT_NUMERIC);
$perHalaman = 8;
$maks = max(1, (int) ceil($stat['total'] / $perHalaman));
$halaman = max(1, min($maks, (int) teks($_GET, 'halaman', '1')));
$offset = ($halaman - 1) * $perHalaman;
// Batas dan offset merupakan integer internal. Nilai filter tetap diikat oleh PDO.
$riwayat = kueri($pdo, 'SELECT id,tanggal,keterangan,kategori,jumlah,jenis,versi FROM transaksi' . $where
    . " ORDER BY tanggal DESC, id DESC LIMIT $perHalaman OFFSET $offset", $nilai)->fetchAll();
$pdo->commit();

$periode = trim(($bulan === '' ? '' : BULAN[(int) $bulan]) . ' ' . $tahun) ?: 'Semua periode';
if ($bulan !== '' && $tahun === '') {
    $periode .= ' · semua tahun';
}
$ikonKategori = array_combine(KATEGORI, ['food', 'bus', 'bag', 'bill', 'music', 'book', 'wallet', 'work', 'dots']);
require __DIR__ . '/includes/header.php';
?>
<main class="dashboard" id="utama">
    <div class="heading">
        <div><p class="kicker"><?= ikon('calendar') ?> <?= h($periode) ?></p><h1>Ringkasan keuangan</h1></div>
        <a class="btn primary" href="tambah.php"><?= ikon('plus') ?> Tambah transaksi</a>
    </div>

    <section class="metrics" aria-label="Saldo dan total transaksi">
        <article class="wallet">
            <svg class="waves" aria-hidden="true"><use href="assets/ikon.svg#gelombang"/></svg>
            <div class="wallet-top"><?= ikon('wallet') ?> Saldo periode ini</div>
            <strong class="balance"><?= h(rupiah($stat['saldo'])) ?></strong>
            <div class="wallet-foot"><span><?= ikon('stack') ?> Buku pribadi</span><strong>IDR</strong></div>
        </article>
        <?php foreach ([['masuk', 'income', 'Pemasukan'], ['keluar', 'expense', 'Pengeluaran']] as [$key, $kelas, $label]): ?>
        <article class="glass metric <?= h($kelas) ?>">
            <div class="metric-head"><span class="disc"><?= ikon($kelas) ?></span><h2><?= h($label) ?></h2></div>
            <strong class="metric-value"><?= h(rupiah($stat[$key])) ?></strong>
            <p><?= h($stat['n_' . $key]) ?> transaksi</p>
        </article>
        <?php endforeach; ?>
    </section>

    <form class="glass filters" method="post" action="index.php" aria-label="Filter transaksi">
        <?= token_form() ?>
        <label class="search"><span>Cari keterangan</span><span class="search-field"><?= ikon('search') ?><input type="search" name="cari" maxlength="160" placeholder="Cari keterangan transaksi" value="<?= h($cari) ?>"></span></label>
        <label><span>Bulan</span><select name="bulan"><option value="">Semua bulan</option><?php foreach (BULAN as $i => $b): ?><option value="<?= h($i) ?>" <?= (string) $i === $bulan ? 'selected' : '' ?>><?= h($b) ?></option><?php endforeach; ?></select></label>
        <label><span>Tahun</span><select name="tahun"><option value="">Semua tahun</option><?php foreach ($tahunAda as $t): ?><option value="<?= h($t) ?>" <?= (string) $t === $tahun ? 'selected' : '' ?>><?= h($t) ?></option><?php endforeach; ?></select></label>
        <button class="btn filter-btn" type="submit"><?= ikon('filter') ?> Terapkan</button>
        <?php if ($bulan !== date('n') || $tahun !== date('Y') || $cari !== ''): ?><a class="reset" href="index.php">Atur ulang</a><?php endif; ?>
    </form>

    <div class="panels">
        <section id="riwayat" class="glass ledger">
            <div class="panel-title"><h2>Riwayat transaksi</h2><span class="counter"><?= h($stat['total']) ?> transaksi</span></div>
            <?php if ($riwayat): ?>
            <table><caption class="sr-only">Riwayat dari tanggal terbaru</caption><thead><tr><th scope="col">Keterangan</th><th scope="col">Tanggal</th><th scope="col" class="nominal">Jumlah</th><th scope="col" class="aksi">Aksi</th></tr></thead><tbody>
            <?php foreach ($riwayat as $r): $masuk = $r['jenis'] === 'pemasukan'; $kat = array_search($r['kategori'], KATEGORI, true); ?>
            <tr>
                <td><div class="entry"><span class="cat-icon cat-<?= h((int) $kat) ?>"><?= ikon($ikonKategori[$r['kategori']] ?? 'dots') ?></span><div><strong><?= h($r['keterangan']) ?></strong><small><?= h($r['kategori']) ?><span class="mobile-date"> · <?= h(tanggal_lokal($r['tanggal'], true)) ?></span></small></div></div></td>
                <td class="date"><?= h(tanggal_lokal($r['tanggal'], true)) ?></td>
                <td class="nominal <?= $masuk ? 'income' : 'expense' ?>"><span class="sr-only"><?= h($r['jenis']) ?></span><?= $masuk ? '+' : '−' ?><?= h(rupiah($r['jumlah'])) ?></td>
                <td class="aksi"><div class="actions"><a href="edit.php?id=<?= h($r['id']) ?>" class="icon-btn" aria-label="Edit <?= h($r['keterangan']) ?>" title="Edit transaksi"><?= ikon('edit') ?></a>
                <form action="hapus.php" method="post"><?= token_form() ?><input type="hidden" name="id" value="<?= h($r['id']) ?>"><button class="icon-btn danger-hover" aria-label="Hapus <?= h($r['keterangan']) ?>" title="Hapus transaksi"><?= ikon('trash') ?></button></form></div></td>
            </tr>
            <?php endforeach; ?>
            </tbody></table>
            <?php if ($maks > 1): ?><nav class="pages" aria-label="Halaman riwayat">
                <?php if ($halaman > 1): ?><a href="?<?= h(http_build_query($filter + ['halaman' => $halaman - 1])) ?>#riwayat">Sebelumnya</a><?php endif; ?>
                <span><?= h($halaman) ?> / <?= h($maks) ?></span>
                <?php if ($halaman < $maks): ?><a href="?<?= h(http_build_query($filter + ['halaman' => $halaman + 1])) ?>#riwayat">Berikutnya</a><?php endif; ?>
            </nav><?php endif; ?>
            <?php else: ?><div class="empty"><span class="empty-icon"><?= ikon('book') ?></span><strong>Belum ada transaksi yang cocok</strong><p>Ubah filter atau tambahkan transaksi pertama Anda.</p></div><?php endif; ?>
        </section>

        <section class="glass chart">
            <div class="panel-title"><h2>Pengeluaran per kategori</h2></div>
            <div class="donut" role="img" aria-label="<?= h('Pengeluaran dalam ' . count($grafik) . ' kategori, total ' . rupiah($stat['keluar'])) ?>">
                <svg viewBox="0 0 120 120" aria-hidden="true"><circle class="track" cx="60" cy="60" r="48"/>
                <?php $offsetGrafik = 0; foreach ($grafik as $g):
                    $persen = 100 * $g['total'] / $stat['keluar'];
                    $kat = (int) array_search($g['kategori'], KATEGORI, true); ?>
                    <circle class="arc cat-<?= h($kat) ?>" cx="60" cy="60" r="48" pathLength="100"
                        stroke-dasharray="<?= h((string) $persen) ?> 100" stroke-dashoffset="<?= h((string) -$offsetGrafik) ?>"/>
                <?php $offsetGrafik += $persen; endforeach; ?></svg>
                <div aria-hidden="true"><strong><?= h(count($grafik)) ?></strong><small>kategori</small></div>
            </div>
            <?php if ($grafik): ?><ul class="legend">
                <?php foreach ($grafik as $g): $kat = (int) array_search($g['kategori'], KATEGORI, true); ?>
                <li><span><i class="dot cat-<?= h($kat) ?>"></i><?= h($g['kategori']) ?></span><strong><?= h(rupiah($g['total'])) ?></strong></li>
                <?php endforeach; ?>
            </ul><?php else: ?><p class="chart-empty">Grafik terisi saat ada pengeluaran pada periode ini.</p><?php endif; ?>
        </section>
    </div>
</main>
<?php require __DIR__ . '/includes/footer.php';
