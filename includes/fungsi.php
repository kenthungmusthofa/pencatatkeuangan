<?php
// Titik awal setiap halaman. Sesi menyimpan token dan pesan sesudah pengalihan.
$config = require __DIR__ . '/../config.php';
require_once __DIR__ . '/db.php';
date_default_timezone_set($config['zona_waktu']);
ini_set('display_errors', '0');
session_name('KEUANGANHARIAN');
$jalur = str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME']));
session_set_cookie_params([
    'path' => rtrim($jalur, '/') . '/', 'httponly' => true,
    'samesite' => 'Lax', 'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
]);
session_start();
header('Content-Type: text/html; charset=UTF-8');
header('X-Content-Type-Options: nosniff');
$_SESSION['csrf'] ??= bin2hex(random_bytes(32));

const KATEGORI = ['Makan', 'Transport', 'Belanja', 'Tagihan', 'Hiburan', 'Pendidikan', 'Uang Saku', 'Gaji', 'Lainnya'];
const BULAN = [1 => 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

function h(string|int|null $nilai): string
{
    return htmlspecialchars((string) $nilai, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function teks(array $sumber, string $kunci, string $awal = ''): string
{
    $nilai = $sumber[$kunci] ?? $awal;
    return is_string($nilai) ? trim($nilai) : '';
}

function alihkan(string $alamat): never
{
    header('Location: ' . $alamat, true, 303);
    exit;
}

function pesan(string $isi, bool $gagal = false): void
{
    $_SESSION['pesan'] = ['isi' => $isi, 'gagal' => $gagal];
}

function token_form(): string
{
    return '<input type="hidden" name="csrf" value="' . h($_SESSION['csrf']) . '">';
}

function periksa_token(string $kembali): void
{
    if (!hash_equals($_SESSION['csrf'], teks($_POST, 'csrf'))) {
        pesan('Sesi formulir telah berubah. Silakan kirim kembali.', true);
        alihkan($kembali);
    }
}

// Angka disusun dari string agar Rupiah besar tetap tepat sampai digit terakhir.
function rupiah(string|int $angka): string
{
    $nilai = (string) $angka;
    return (str_starts_with($nilai, '-') ? '−Rp ' : 'Rp ')
        . preg_replace('/\B(?=(\d{3})+(?!\d))/', '.', ltrim($nilai, '-'));
}

function tanggal_lokal(string $tanggal, bool $pendek = false): string
{
    [$tahun, $bulan, $hari] = explode('-', $tanggal);
    $nama = BULAN[(int) $bulan];
    return (int) $hari . ' ' . ($pendek ? substr($nama, 0, 3) : $nama) . ' ' . $tahun;
}

function ikon(string $nama): string
{
    return '<svg class="ikon" aria-hidden="true" focusable="false"><use href="assets/ikon.svg#' . h($nama) . '"></use></svg>';
}

// Masalah server dicatat di log. Pengguna mendapat petunjuk dalam bahasa Indonesia.
set_exception_handler(function (Throwable $e): void {
    global $config;
    error_log('[Keuangan Harian] ' . $e->getMessage());
    http_response_code(503);
    $judul = 'Buku belum dapat dibuka';
    require __DIR__ . '/header.php';
    echo '<main id="utama" class="narrow"><section class="glass form-card"><h1>Buku belum dapat dibuka</h1>'
        . '<p>Pastikan MySQL aktif di Laragon dan periksa pengaturan di config.php. Setelah itu, coba lagi.</p>'
        . '<a class="btn" href="index.php">Buka kembali</a></section></main>';
    require __DIR__ . '/footer.php';
});
