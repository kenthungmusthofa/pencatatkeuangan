# Pencatat Keuangan Harian

Buku keuangan pribadi untuk mencatat pemasukan dan pengeluaran dalam Rupiah. Aplikasi berjalan di komputer sendiri dengan PHP native, PDO, dan MySQL. Font, ikon, grafik, CSS, dan JavaScript tersedia secara lokal.

## Menjalankan di Laragon

1. Pastikan folder aplikasi berada di `C:\laragon\www\keuangan-harian`. Ketika folder dibuka, Anda akan langsung melihat `index.php`, `install.php`, dan `config.php`.
2. Buka Laragon dan klik **Start All**. Tunggu sampai Apache atau Nginx serta MySQL aktif. Aplikasi ini diuji dengan PHP 8.3 dan MySQL 8.4. Gunakan PHP 8.1 atau lebih baru dengan ekstensi `pdo_mysql` dan `mbstring`.
3. Buka [halaman instalasi melalui localhost](http://localhost/keuangan-harian/install.php). Jika fitur **Auto virtual hosts** aktif, Anda juga bisa memakai [alamat .test](http://keuangan-harian.test/install.php). Klik **Reload** pada Laragon jika alamat baru belum terdaftar.
4. Centang **Isi data contoh** jika ingin mencoba delapan transaksi bulan ini. Biarkan kosong untuk mulai mencatat keuangan sendiri.
5. Klik **Pasang buku keuangan**. Tunggu hingga ringkasan terbuka. Pemasang membuat database dan tabel secara otomatis.
6. Untuk pemakaian berikutnya, buka [dashboard](http://localhost/keuangan-harian/). Membuka dashboard sebelum pemasangan pertama akan membawa Anda ke pemasang.

Jika pemasangan gagal, periksa status MySQL di Laragon dan cocokkan pengaturan di bawah ini. Akun pemasang perlu hak membuat database dan tabel. Untuk pesan teknis, buka log kesalahan PHP atau Apache melalui Laragon.

## Mengganti pengaturan database

Buka `config.php` dengan editor teks. Pengaturan awal menggunakan host `127.0.0.1`, port `3306`, nama database `keuangan_harian`, nama pengguna `root`, dan password kosong.

- Jika akun MySQL sudah memiliki kata sandi, ganti nilai `'password' => ''` pada baris 8. Contohnya `'password' => 'kata_sandi_Anda'`. Pengaturan ini dipakai aplikasi untuk masuk ke MySQL. Perubahan kata sandi akun dilakukan di MySQL.
- Untuk buku baru, ganti nilai `database` pada baris 6. Gunakan maksimal 64 huruf Latin, angka, atau garis bawah. Simpan file dan buka kembali pemasang. Data buku lama tetap berada di database sebelumnya. Untuk membukanya lagi, kembalikan nilai `database`.
- Jika Laragon memakai port atau akun lain, sesuaikan `port` pada baris 5 dan `user` pada baris 7.

## Mencatat dan membaca transaksi

1. Pilih **Tambah transaksi**. Tentukan jenis, isi keterangan, tanggal, kategori, dan jumlah positif. Untuk Rp 1.250.000, ketik `1250000` atau `1.250.000`. Klik **Simpan transaksi**.
2. Sesudah tersimpan, aplikasi membuka bulan transaksi tersebut. Tanda tambah dan warna hijau menunjukkan pemasukan. Tanda kurang dan warna koral menunjukkan pengeluaran.
3. Pilih bulan dan tahun, atau ketik sebagian keterangan, lalu klik **Terapkan**. Ringkasan, grafik, dan riwayat memakai filter yang sama. Pilih **Semua bulan** dan **Semua tahun** untuk membaca saldo sepanjang pencatatan. **Atur ulang** kembali ke bulan berjalan.
4. Klik ikon pensil untuk mengedit. Klik ikon tempat sampah untuk melihat detail sebelum menghapus. Pilih **Batal** untuk kembali atau **Hapus transaksi** untuk menyelesaikan penghapusan.
5. Tombol matahari atau bulan di navbar mengubah tema. Urutan klik dari mode otomatis adalah tema kebalikan sistem, tema yang sama dengan sistem, lalu otomatis kembali. Pilihan disimpan di browser. Tombol **Jeda animasi latar** menghentikan gerakan selama halaman terbuka. Jika perangkat memilih pengurangan gerak, animasi langsung mati.

## Keputusan penggunaan

- Aplikasi memakai satu buku pribadi untuk pemakaian lokal. Semua pengguna yang bisa membuka aplikasi berbagi transaksi yang sama.
- Waktu awal memakai Asia/Jakarta. Riwayat menampilkan delapan transaksi per halaman, diurutkan dari tanggal terbaru. Untuk tanggal yang sama, catatan yang ditambahkan terakhir muncul lebih dahulu.
- Jumlah memakai Rupiah bulat antara Rp 1 dan Rp 999.999.999.999 per transaksi. Saldo boleh negatif. Grafik donat mengelompokkan pengeluaran yang sesuai filter. Legenda menampilkan nominal per kategori.
- Data contoh hanya ditambahkan saat pemasangan pertama dengan kotak contoh dicentang. Membuka dan mengirim pemasang kembali mempertahankan data yang sudah ada.
- Setiap kategori dapat dipakai untuk kedua jenis transaksi. Jika dua tab mengubah catatan yang sama, aplikasi meminta pemeriksaan data terbaru.
- Desain memakai font sistem dan panel kaca dengan prioritas pada pencatatan. Di HP, tanggal berada di bawah keterangan agar jumlah dan tombol aksi tetap terbaca.

## Bagian yang bisa kamu ubah sendiri

| Yang ingin diubah | Lokasi | Cara mengubah |
| --- | --- | --- |
| Nama aplikasi pada navbar dan tab browser | `config.php`, baris 9 | Ganti nilai `judul`. |
| Judul besar dashboard | `index.php` | Cari elemen `<h1>Ringkasan keuangan</h1>` dan sesuaikan teksnya. |
| Warna tema terang | `assets/css/style.css`, blok `:root` teratas | Ubah `--bg` untuk latar, `--mesh-a` hingga `--mesh-c` untuk blob, serta `--brand-fill` dan `--on-brand` untuk tombol. |
| Warna tema gelap | `assets/css/style.css`, dua blok tepat setelah `:root` | Samakan nilai pada `:root[data-tema="gelap"]` dan aturan `prefers-color-scheme: dark` agar mode manual dan otomatis konsisten. |
| Warna angka dan grafik | `assets/css/style.css` | Gunakan `--income` dan `--expense` untuk teks. Variabel `--chart-0` sampai `--chart-8` mengikuti urutan kategori pada `KATEGORI`. Pertahankan kontras teks terhadap panel. |
| Lengkung dan kejernihan kaca | `assets/css/style.css`, blok `:root` | Ubah `--radius-panel` (awal 24px), `--radius-control` (13px), dan `--blur-kaca` (20px). Ubah `--glass` untuk transparansi panel. |
| Zona waktu | `config.php`, baris 10 | Ganti `Asia/Jakarta` dengan `Asia/Makassar` atau `Asia/Jayapura` sesuai kebutuhan. |

## Fungsi tiap file

| File | Kegunaan |
| --- | --- |
| `config.php` | Menyimpan pengaturan MySQL, judul aplikasi, dan zona waktu. |
| `install.php` | Membuat database, tabel transaksi, dan penanda instalasi serta mengisi contoh bila dipilih. |
| `index.php` | Menampilkan ringkasan, filter, riwayat, dan grafik berdasarkan data MySQL. |
| `tambah.php` | Membuka formulir dengan nilai awal untuk transaksi baru. |
| `edit.php` | Memeriksa ID dan membuka formulir untuk transaksi yang dipilih. |
| `hapus.php` | Menampilkan rincian konfirmasi dan menghapus transaksi setelah menerima POST yang sah. |
| `includes/db.php` | Membuka koneksi PDO dan menjalankan perintah SQL dengan prepared statement. |
| `includes/fungsi.php` | Menyiapkan sesi, token CSRF, pesan, penanganan galat, format tanggal, dan format Rupiah. |
| `includes/form-transaksi.php` | Menampilkan formulir bersama serta memvalidasi dan menyimpan transaksi tambah maupun edit. |
| `includes/header.php` | Memuat aset lokal dan menampilkan navbar, pengubah tema, serta pesan status. |
| `includes/footer.php` | Menampilkan kaki halaman dan kontrol animasi. |
| `assets/css/style.css` | Mengatur tema, panel kaca, grafik, animasi, dan tata letak responsif. |
| `assets/js/app.js` | Mengatur preferensi tema dan tombol jeda animasi. |
| `assets/ikon.svg` | Menyimpan ikon antarmuka dan pola garis pada kartu saldo. |
| `assets/logo.svg` | Menyediakan logo navbar dan ikon tab browser. |
| `README.md` | Menjelaskan pemasangan, penggunaan, dan penyesuaian aplikasi. |

## Hasil verifikasi

- Seluruh 11 file PHP lulus `php -l`. Pemeriksaan rute, aset, referensi ikon, log PHP, dan konsol browser juga lulus.
- PHP dan MySQL Laragon menjalankan dua skenario instalasi, buku kosong dan buku berisi delapan contoh. Pengiriman ulang pemasang mempertahankan jumlah catatan. Pengujian memakai database terpisah agar pilihan awal pengguna tetap tersedia.
- Tambah, edit, batal hapus, hapus, pencarian, kombinasi filter, paginasi, jumlah maksimum, saldo negatif, validasi, konflik versi, dan penolakan token CSRF yang salah lulus uji. Alur pencatatan dan penghapusan juga berhasil dengan JavaScript mati.
- Lima halaman diperiksa di Chrome pada lebar 320, 390, 768, 820, 1024, dan 1440 piksel. Halaman muat tanpa gulir horizontal. Tema sistem, penyimpanan tema manual, serta tombol jeda dan pengurangan gerak berhasil diuji.
- Audit otomatis axe pada tampilan terang dan gelap yang diuji tidak melaporkan pelanggaran WCAG A/AA. Pemeriksaan performa dashboard lulus dan browser hanya meminta aset lokal.
- Akses Apache melalui `localhost/keuangan-harian` telah diverifikasi. Alias `.test` belum terdaftar pada saat pengujian. Pengujian HP menggunakan emulasi ukuran layar Chrome. Kenyamanan sentuhan dan papan ketik pada HP fisik masih perlu dicoba.

<details>
<summary>Catatan pemeriksaan desain</summary>

Pemeriksa design-taste-frontend mencatat `GATE: OPEN 34 (rounds used up)`, dengan 22 peringatan dan tanpa pengecualian. Desain mempertahankan ringkasan, filter, serta awal riwayat dalam satu layar desktop, lengkap dengan jarak dalam panel agar angka mudah dibaca.

| Kelompok temuan yang masih terbuka | Rincian |
| --- | --- |
| Tinggi bagian dan jumlah judul | `hero-fill` ×1, `hero-screen` ×2, `section-height` ×2, `section-air` ×1, `one-section` ×2, `one-heading` ×3, `screen-short` ×1, `hero-fold` ×1. Pemeriksa mengharapkan susunan halaman promosi dengan satu bagian per layar. |
| Tepi, jarak, dan ukuran teks | `container-edges` ×8, `edge-left` ×3, `lines` ×1, `flush` ×4, `heading-scale` ×2. Dashboard memakai kolom berbeda, tabel, dan padding di dalam kartu. |
| Komposisi dan aksi | `no-visual` ×1 pada riwayat, `cta` ×1 pada grafik, dan `moment-none` ×1 pada halaman. Riwayat berisi tabel aktif dan grafik berfungsi untuk membaca pengeluaran. |

</details>

