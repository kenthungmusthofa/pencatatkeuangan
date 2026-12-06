<?php
// File ini dipanggil dari tambah.php atau edit.php sesudah sesi disiapkan.
if (!isset($config)) {
    http_response_code(404);
    exit;
}
$pdo = buku();
$edit = $id !== null;
$judul = $edit ? 'Edit transaksi' : 'Tambah transaksi';
$alamat = $edit ? 'edit.php?id=' . $id : 'tambah.php';
$data = ['tanggal' => date('Y-m-d'), 'keterangan' => '', 'kategori' => '', 'jumlah' => '', 'jenis' => 'pengeluaran', 'versi' => '1'];
if ($edit) {
    $data = kueri($pdo, 'SELECT * FROM transaksi WHERE id = ?', [$id])->fetch();
    if (!$data) {
        pesan('Transaksi ini sudah dihapus.', true);
        alihkan('index.php');
    }
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    periksa_token($alamat);
    $form = [];
    foreach (['tanggal', 'keterangan', 'kategori', 'jumlah', 'jenis', 'versi'] as $kolom) {
        $form[$kolom] = teks($_POST, $kolom);
    }
    $error = [];
    $tgl = preg_match('/\A[0-9]{4}-[0-9]{2}-[0-9]{2}\z/', $form['tanggal'])
        ? DateTimeImmutable::createFromFormat('!Y-m-d', $form['tanggal']) : false;
    if (!$tgl || $tgl->format('Y-m-d') !== $form['tanggal'] || $form['tanggal'] < '1000-01-01') {
        $error['tanggal'] = 'Masukkan tanggal yang valid dengan tahun 1000–9999.';
    }
    if ($form['keterangan'] === '' || mb_strlen($form['keterangan']) > 160) {
        $error['keterangan'] = 'Isi keterangan sepanjang 1–160 karakter.';
    }
    if (!in_array($form['jenis'], ['pemasukan', 'pengeluaran'], true)) {
        $error['jenis'] = 'Pilih pemasukan atau pengeluaran.';
    }
    if (!in_array($form['kategori'], KATEGORI, true)) {
        $error['kategori'] = 'Pilih salah satu kategori yang tersedia.';
    }
    $jumlah = ltrim(str_replace('.', '', $form['jumlah']), '0');
    if (!preg_match('/\A(?:[0-9]+|[1-9][0-9]{0,2}(?:\.[0-9]{3})+)\z/', $form['jumlah'])
        || $jumlah === '' || strlen($jumlah) > 12) {
        $error['jumlah'] = 'Masukkan Rp 1 sampai Rp 999.999.999.999, misalnya 25000 atau 25.000.';
    }
    if ($error) {
        $_SESSION['form'][$alamat] = ['data' => $form, 'error' => $error];
        alihkan($alamat);
    }
    $nilai = [$form['tanggal'], $form['keterangan'], $form['kategori'], $jumlah, $form['jenis']];
    if ($edit) {
        // Nomor versi mencegah penimpaan bila transaksi berubah di tab lain.
        $hasil = kueri($pdo, 'UPDATE transaksi SET tanggal=?, keterangan=?, kategori=?, jumlah=?, jenis=?, versi=versi+1 WHERE id=? AND versi=?',
            [...$nilai, $id, ctype_digit($form['versi']) ? $form['versi'] : 0]);
        if ($hasil->rowCount() !== 1) {
            pesan('Transaksi sudah berubah. Periksa data terbaru sebelum mengedit kembali.', true);
            alihkan($alamat);
        }
    } else {
        kueri($pdo, 'INSERT INTO transaksi (tanggal,keterangan,kategori,jumlah,jenis) VALUES (?,?,?,?,?)', $nilai);
    }
    pesan($edit ? 'Perubahan transaksi tersimpan.' : 'Transaksi berhasil ditambahkan.');
    alihkan('index.php?' . http_build_query(['bulan' => $tgl->format('n'), 'tahun' => $tgl->format('Y')]));
}

$error = [];
if (isset($_SESSION['form'][$alamat])) {
    ['data' => $data, 'error' => $error] = $_SESSION['form'][$alamat];
    unset($_SESSION['form'][$alamat]);
}
// Hubungkan pesan kesalahan dengan isian agar terbaca oleh pembaca layar.
function atribut_error(string $nama): string
{
    global $error;
    return isset($error[$nama]) ? ' aria-invalid="true" aria-describedby="err-' . h($nama) . '"' : '';
}
function info_error(string $nama): string
{
    global $error;
    return isset($error[$nama]) ? '<small class="field-error" id="err-' . h($nama) . '">' . h($error[$nama]) . '</small>' : '';
}
require __DIR__ . '/header.php';
?>
<main class="narrow" id="utama">
    <a href="index.php" class="back"><?= ikon('back') ?> Ringkasan</a>
    <section class="glass form-card">
        <p class="kicker"><?= ikon('book') ?> Buku transaksi</p><h1><?= h($judul) ?></h1>
        <?php if ($error): ?><p class="field-error" role="alert">Periksa kembali isian yang ditandai.</p><?php endif; ?>
        <form method="post" action="<?= h($alamat) ?>" class="fields">
            <?= token_form() ?>
            <?php if ($edit): ?><input type="hidden" name="versi" value="<?= h($data['versi']) ?>"><?php endif; ?>
            <fieldset><legend>Jenis transaksi</legend><div class="choices">
                <?php foreach (['pengeluaran' => 'expense', 'pemasukan' => 'income'] as $jenis => $kelas): ?>
                <label class="choice <?= h($kelas) ?>"><input type="radio" name="jenis" value="<?= h($jenis) ?>" required <?= $data['jenis'] === $jenis ? 'checked' : '' ?><?= atribut_error('jenis') ?>><span><?= ikon($kelas) ?> <?= h(ucfirst($jenis)) ?></span></label>
                <?php endforeach; ?>
            </div><?= info_error('jenis') ?></fieldset>
            <label>Keterangan<input type="text" name="keterangan" maxlength="160" placeholder="Misalnya, makan siang" required value="<?= h($data['keterangan']) ?>"<?= atribut_error('keterangan') ?>><?= info_error('keterangan') ?></label>
            <div class="field-pair">
                <label>Tanggal<input type="date" name="tanggal" min="1000-01-01" max="9999-12-31" required value="<?= h($data['tanggal']) ?>"<?= atribut_error('tanggal') ?>><?= info_error('tanggal') ?></label>
                <label><span id="label-kategori">Kategori</span><select name="kategori" aria-labelledby="label-kategori" required<?= atribut_error('kategori') ?>><option value="">Pilih kategori</option>
                    <?php foreach (KATEGORI as $kat): ?><option <?= $data['kategori'] === $kat ? 'selected' : '' ?>><?= h($kat) ?></option><?php endforeach; ?>
                </select><?= info_error('kategori') ?></label>
            </div>
            <label><span id="label-jumlah">Jumlah (Rupiah)</span><span class="money-field"><span aria-hidden="true">Rp</span><input type="text" aria-labelledby="label-jumlah" name="jumlah" inputmode="numeric" maxlength="18" placeholder="0" required value="<?= h($data['jumlah']) ?>"<?= atribut_error('jumlah') ?>></span><?= info_error('jumlah') ?></label>
            <div class="form-actions"><a href="index.php" class="btn">Batal</a><button class="btn primary"><?= ikon('check') ?> Simpan transaksi</button></div>
        </form>
    </section>
</main>
<?php require __DIR__ . '/footer.php';
