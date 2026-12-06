<?php
// ID harus berupa bilangan bulat positif sebelum catatan dibaca.
require __DIR__ . '/includes/fungsi.php';
$id = filter_var(teks($_GET, 'id'), FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
if (!$id) {
    pesan('Transaksi yang dipilih tidak ditemukan.', true);
    alihkan('index.php');
}
require __DIR__ . '/includes/form-transaksi.php';
