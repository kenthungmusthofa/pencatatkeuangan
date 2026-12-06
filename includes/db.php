<?php
// Semua perintah SQL melewati prepare dan execute, termasuk perintah instalasi.
function kueri(PDO $pdo, string $sql, array $nilai = []): PDOStatement
{
    $stmt = $pdo->prepare($sql);
    $stmt->execute($nilai);
    return $stmt;
}

function nama_database(): string
{
    global $config;
    // Identifier SQL tidak mendukung placeholder. Batasi namanya sebelum digunakan.
    if (!preg_match('/\A[A-Za-z0-9_]{1,64}\z/', $config['database'])) {
        throw new RuntimeException('Nama database pada config.php tidak valid.');
    }
    return $config['database'];
}

function koneksi(bool $pilihDatabase = true): PDO
{
    global $config;
    $dsn = 'mysql:host=' . $config['host'] . ';port=' . (int) $config['port'] . ';charset=utf8mb4';
    if ($pilihDatabase) {
        $dsn .= ';dbname=' . nama_database();
    }
    return new PDO($dsn, $config['user'], $config['password'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
}

function buku(): PDO
{
    // Dashboard pertama kali langsung membuka instalasi bila skema belum siap.
    try {
        $pdo = koneksi();
        $siap = kueri($pdo, 'SELECT id FROM pemasangan WHERE id = 1')->fetchColumn();
        if (!$siap) {
            alihkan('install.php');
        }
        return $pdo;
    } catch (PDOException $e) {
        if (in_array($e->errorInfo[1] ?? 0, [1049, 1146], true)) {
            alihkan('install.php');
        }
        throw $e;
    }
}
