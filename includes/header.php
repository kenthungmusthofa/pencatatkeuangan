<?php
// Bagian kepala halaman memerlukan pengaturan dan judul dari halaman pemanggil.
if (!isset($config, $judul)) {
    http_response_code(404);
    exit;
}
?>
<!doctype html>
<html lang="id" data-type="software">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="page-type" content="software">
    <meta name="site-kind" content="software">
    <meta name="description" content="Buku pribadi untuk mencatat pemasukan dan pengeluaran harian dalam Rupiah.">
    <title><?= h($judul) ?> · <?= h($config['judul']) ?></title>
    <link rel="icon" href="assets/logo.svg" type="image/svg+xml">
    <link rel="stylesheet" href="assets/css/style.css">
    <script src="assets/js/app.js"></script>
</head>
<body>
<a class="skip" href="#utama">Langsung ke isi</a>
<div class="atmosfer" aria-hidden="true"></div>
<div class="wrap">
<header class="top glass">
    <a class="brand" href="index.php"><img src="assets/logo.svg" width="36" height="36" alt=""><span><?= h($config['judul']) ?></span></a>
    <?php if ($terpasang ?? true): ?><nav aria-label="Navigasi utama">
        <a class="nav-link" href="index.php" <?= ($judul === 'Ringkasan keuangan') ? 'aria-current="page"' : '' ?>><?= ikon('grid') ?> Ringkasan</a>
        <a class="nav-link" href="index.php#riwayat"><?= ikon('list') ?> Riwayat</a>
    </nav><?php endif; ?>
    <button class="icon-btn theme" type="button" data-tema hidden aria-label="Ganti tema"><?= ikon('sun') ?><?= ikon('moon') ?></button>
</header>
<?php if (isset($_SESSION['pesan'])): $pesan = $_SESSION['pesan']; unset($_SESSION['pesan']); ?>
<div class="flash <?= $pesan['gagal'] ? 'bad' : '' ?>" role="<?= $pesan['gagal'] ? 'alert' : 'status' ?>"><?= h($pesan['isi']) ?></div>
<?php endif; ?>
