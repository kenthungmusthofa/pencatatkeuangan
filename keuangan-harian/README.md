# Pencatat Keuangan Harian

Buku keuangan pribadi dengan tampilan Liquid Glass. Buka di browser, isi saldo awal, lalu catat pemasukan dan pengeluaran dalam Rupiah. Aplikasi mulai kosong. Semua aset disediakan di folder ini dan dapat digunakan offline setelah kunjungan pertama selesai.

## Menjalankan di komputer

**Dengan Laragon**

1. Pastikan `index.html` berada di `C:\laragon\www\keuangan-harian`.
2. Jalankan Apache atau Nginx dari Laragon. Aplikasi hanya memerlukan server berkas statis.
3. Buka [Pencatat Keuangan Harian di localhost](http://localhost/keuangan-harian/).
4. Buka **Pengaturan**, isi **Saldo awal**, lalu klik **Simpan pengaturan**. Pilih **Tambah transaksi** untuk mulai mencatat.

**Dengan Python**

Buka terminal di folder proyek. Jika Python sudah terpasang, jalankan perintah berikut dan biarkan terminal terbuka selama pemakaian.

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

Buka [aplikasi melalui Python](http://localhost:8000/). Tekan Ctrl+C di terminal untuk menghentikan server. Gunakan alamat yang sama pada kunjungan berikutnya agar browser membuka buku yang sama.

Jalankan aplikasi melalui HTTP di localhost atau HTTPS. Membuka `index.html` langsung melalui `file://` tidak mendukung service worker dan dapat memblokir modul JavaScript.

## Pemakaian dan fitur

- **Hari Ini** menampilkan uang saat ini, pemasukan dan pengeluaran hari ini, serta sisa jatah. Grafik batang menunjukkan tujuh hari terakhir. Ringkasan bulanan mencakup arus uang, rata-rata harian, kategori pengeluaran terbesar, serta grafik donat dan rincian nominal.
- **Tambah** membuka formulir cepat dengan tanggal lokal hari ini dan jenis pengeluaran. Ketik angka Rupiah, pilih kategori, lalu simpan. Ketuk pensil untuk mengedit atau tempat sampah untuk melihat konfirmasi hapus.
- **Riwayat** menyaring keterangan, jenis (lewat tombol pil **Semua / Pemasukan / Pengeluaran**), bulan, dan tahun. Setiap kelompok tanggal menampilkan subtotal bersih transaksi yang cocok dengan filter.
- **Pengaturan** menyimpan saldo awal, batas harian opsional, mode terang/gelap, tiga **Gaya kaca** (**Frosted**, **Clear**, **Blur**, atau **Otomatis**), serta empat **Tema latar** (**Lautan**, **Hutan**, **Senja**, **Malam**) dengan pratinjau langsung. Untuk mengosongkan buku, pilih **Hapus semua data**, ketik `HAPUS`, lalu pilih **Hapus permanen**.
- Di HP, navigasi kapsul melayang di bawah layar menyediakan akses langsung ke empat tampilan dengan indikator aktif yang meluncur. Tautan seperti `#/riwayat` juga bisa disimpan dan dimuat ulang.

## Gaya Liquid Glass

Seluruh permukaan antarmuka menggunakan satu sistem komponen kaca di bagian atas `assets/css/style.css` tanpa library atau aset eksternal:

- **Tiga karakter kaca**:
  - **Frosted**: blur kuat (`30px`), opasitas lebih tinggi, dengan lapisan tekstur butiran halus berbasis SVG `feTurbulence` (`assets/noise.svg`).
  - **Clear**: kaca bening beropasitas rendah dengan efek **refraksi (bias cahaya) di tepi kaca** memakai filter SVG inline (`feTurbulence` + `feDisplacementMap`, `#refraksi`) pada `backdrop-filter`.
  - **Blur**: blur sedang yang lembut dengan rona hangat tanpa butiran.
  - **Otomatis** (bawaan): memilih **Clear** bila refraksi didukung dan perangkat memadai, atau **Blur** sebagai fallback.
- **Catatan dukungan browser untuk Clear**: Efek `backdrop-filter: url(#refraksi)` saat ini **hanya dijalankan penuh oleh browser berbasis Chromium** (Chrome, Edge, Brave, Opera, Android WebView). Pada Firefox dan Safari, aplikasi mendeteksi keterbatasan tersebut secara otomatis dan beralih ke kaca blur halus sehingga panel tetap terbaca dan tidak rusak.
- **Variabel CSS utama yang mudah diubah** (di blok `:root` bagian paling atas `assets/css/style.css`):
  - **Blur & kejernihan**: `--kaca-blur` (kartu), `--kaca-blur-melayang` (navbar, bottom nav, dialog, toast), `--skala-blur` (pengali layar kecil/perangkat hemat daya), `--kaca-saturasi`, dan `--kaca-terang`.
  - **Opasitas & permukaan**: `--kaca-rgb` (warna dasar kaca dalam format `R, G, B`), `--kaca-alfa` (ketebalan kartu `0`–`1`), `--kaca-alfa-melayang`, `--isi-halus` dan `--isi-kuat` (latar input, chip, dan baris transaksi tanpa menumpuk `backdrop-filter`), serta `--indikator` (kapsul aktif navigasi/pil).
  - **Pantulan tepi & kilau**: `--rim-terang`, `--rim-redup`, `--rim-bawah` (gradien bingkai kaca), `--kilau` (highlight tepi atas), `--kilau-pointer` (sorotan mengikuti kursor di desktop), dan `--kilau-sapu` (sapuan cahaya tombol).
  - **Warna & latar hidup**: `--bg`, `--mesh-a` s.d. `--mesh-c`, `--blob-1` s.d. `--blob-6`, serta `--bentuk-1` s.d. `--bentuk-3`. Empat tema latar (**Lautan**, **Hutan**, **Senja**, **Malam**) masing-masing memiliki pasangan mode terang dan gelap dengan kontras teks minimal WCAG AA.
  - **Radius & kecepatan animasi**: `--radius-panel`, `--radius-besar`, `--radius-pill`, `--durasi-cepat`, `--durasi-sedang`, `--durasi-lambat`, `--durasi-angka` (count-up angka ringkasan, maks 600ms), `--jeda-stagger` (jeda kemunculan berurutan antar kartu), `--ease-pegas`, dan `--kecepatan-latar` (pengali durasi gerak blob latar).
- **Keputusan performa & aksesibilitas**:
  - Setiap kartu hanya memakai **satu lapisan `backdrop-filter`**; elemen di dalamnya (input, chip kategori, baris transaksi, segmented control) memakai warna semi-transparan ringan tanpa blur bertumpuk agar tetap mulus di HP.
  - Pada perangkat dengan `navigator.hardwareConcurrency <= 4` atau `navigator.deviceMemory <= 4`, aplikasi otomatis mengaktifkan mode ringan (`data-ringan="ya"`): menurunkan skala blur, mengurangi jumlah blob latar, dan memilih **Blur ringan** saat gaya kaca disetel ke **Otomatis**.
  - Pengaturan sistem `prefers-reduced-motion` mematikan animasi latar berulang dan transisi pegas (menyisakan pudar singkat), sedangkan `prefers-reduced-transparency` dan `prefers-contrast: more` mengubah panel kaca menjadi permukaan hampir solid dengan garis tepi tegas.

### Tangkapan layar

> Tempat tangkapan layar: tambahkan gambar dashboard Hari Ini dan formulir Tambah dari HP di bagian ini.

## Penyimpanan, backup, dan pindah perangkat

Transaksi dan pengaturan disimpan di **localStorage browser ini**. Alamat situs, profil browser, atau perangkat yang berbeda akan membuka buku terpisah. Data tidak tersinkron antarperangkat. Penghapusan data situs, mode privat yang ditutup, atau pembersihan penyimpanan dapat menghilangkan buku. Aplikasi meminta penyimpanan persisten bila tersedia. Browser menentukan apakah permintaan diterima.

1. Di **Pengaturan**, pilih **Ekspor data**. Simpan berkas `keuangan-harian-YYYY-MM-DD.json` di tempat pribadi. Berkas JSON berisi seluruh transaksi dan pengaturan dalam teks yang bisa dibaca.
2. **Terakhir backup** menunjukkan tanggal aplikasi memulai ekspor. Periksa bahwa berkas benar-benar tersimpan di folder unduhan. Pengingat muncul saat belum pernah ekspor atau sudah lewat 14 hari.
3. Untuk memulihkan atau memindahkan buku, buka aplikasi pada browser tujuan. Pilih **Impor data** dan buka berkas JSON. Periksa jumlah transaksi dalam cadangan dan buku tujuan sebelum memilih **Pulihkan data**.
4. Pemulihan mengganti seluruh isi buku tujuan. Ekspor dahulu jika isinya masih dibutuhkan. Berkas rusak, versi yang tidak didukung, ID ganda, kategori asing, dan nilai tidak sah ditolak sebelum data diganti.

Saat browser memblokir penyimpanan atau ruang habis, aplikasi menampilkan pesan dan tidak melaporkan penyimpanan berhasil. Aktifkan izin data situs atau gunakan jendela biasa. Bila buku masih terbaca, gunakan ekspor untuk menyimpan salinannya.

## Memasang di layar utama Android

1. Buka alamat HTTPS aplikasi di Chrome Android saat terhubung. Tunggu halaman selesai dimuat agar service worker dapat menyimpan semua aset.
2. Buka menu ⋮. Pilih **Instal dan buat pintasan** kemudian **Instal**. Pada beberapa versi, pilih **Tambahkan ke layar utama** atau **Instal aplikasi**. [Panduan Chrome Android](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid&hl=id)
3. Buka melalui ikon **Keuangan Harian**. Coba muat ulang dengan mode pesawat untuk memeriksa kesiapan offline di perangkat.

## Menerbitkan di GitHub Pages

Setelah pemilik mengunggah kode proyek ke repositori GitHub, pastikan `index.html` berada di tingkat teratas cabang `main`. Simpan cadangan keuangan pribadi di luar repositori.

1. Di repositori, buka **Settings > Pages**.
2. Pada **Build and deployment**, pilih **Deploy from a branch**.
3. Pilih **main** dan **/(root)**, lalu klik **Save**.
4. Tunggu hingga GitHub menampilkan alamat situs. Semua aset menggunakan path relatif agar tetap berfungsi di bawah nama repositori. [Panduan sumber publikasi GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Menerbitkan di Cloudflare Pages

1. Buka **Workers & Pages > Create > Pages**. Pilih **Connect to Git** atau **Import an existing Git repository**, lalu pilih repositori.
2. Pilih cabang **main**, **Framework preset: None**, kosongkan **Build command**, dan isi **Build output directory** dengan `/`. Biarkan **Root directory** pada pengaturan awal jika `index.html` berada di tingkat teratas repositori.
3. Klik **Save and Deploy**, lalu buka alamat HTTPS yang diberikan. File `_headers` mengatur kebijakan keamanan dan pemeriksaan cache untuk halaman utama serta service worker. [Panduan HTML statis Cloudflare Pages](https://developers.cloudflare.com/pages/framework-guides/deploy-anything/)

## Keputusan perhitungan

- **Saldo awal** adalah uang yang dipegang sebelum transaksi pertama. Uang saat ini dihitung dari saldo awal ditambah seluruh pemasukan dan dikurangi seluruh pengeluaran dalam buku.
- **Hari ini** mengikuti kalender lokal perangkat. Waktu pembuatan menyimpan satu titik waktu yang pasti agar urutan transaksi pada tanggal yang sama tetap konsisten.
- **Rata-rata bulan ini** adalah total pengeluaran bertanggal bulan berjalan dibagi nomor hari ini, kemudian dibulatkan ke Rupiah terdekat. Hari tanpa transaksi ikut dihitung. Entri bertanggal masa depan tetap mengikuti tanggal yang diisikan.
- **Batas harian** kosong berarti jatah dinonaktifkan. Pemakaian di bawah 70% berwarna hijau, 70–100% kuning, dan di atas 100% merah. Jika batas terlampaui, nominal selisih juga ditampilkan.
- Jumlah transaksi adalah bilangan bulat positif hingga Rp 999.999.999.999. Saldo awal minimal Rp 0. Jika pengeluaran terbesar dua kategori sama, urutan kategori bawaan menentukan yang ditampilkan lebih dahulu.
- Cadangan memakai skema versi 2 (menambahkan pilihan `kaca` dan `latar` pada `pengaturan`) dengan batas 5 MiB. Data tersimpan maupun berkas cadangan JSON versi 1 tetap diterima dan dimigrasikan otomatis ke versi 2 tanpa mengubah transaksi. Kuota browser dapat lebih kecil. Konversi memulai buku browser baru. Database versi sebelumnya tidak dibaca, diubah, atau dihapus.

## Fungsi tiap file

| File | Fungsi |
| --- | --- |
| `index.html` | Menyediakan filter SVG refraksi, latar atmosfer, navbar kapsul, tampilan aplikasi, formulir, dan dialog konfirmasi. |
| `assets/css/style.css` | Mengatur variabel Liquid Glass, tiga gaya kaca, empat tema latar, animasi pegas, aksesibilitas, dan layout responsif. |
| `assets/js/app.js` | Menghubungkan navigasi hash, pratinjau tampilan, formulir, tema, konfirmasi, ekspor, dan impor. |
| `assets/js/efek.js` | Mengelola deteksi refraksi Chromium dan perangkat hemat daya, indikator navigasi meluncur, transisi halaman, count-up angka, dan sorotan pointer. |
| `assets/js/storage.js` | Menjadi satu pintu akses localStorage, memeriksa revisi antar-tab, dan meminta penyimpanan persisten. |
| `assets/js/keuangan.js` | Mendefinisikan kategori, skema buku versi 2 beserta migrasi versi 1, validasi, tanggal, format Rupiah, dan fungsi hitung. |
| `assets/js/tampilan.js` | Menggambar kartu ringkasan, meter batas harian, grafik batang/donat beranimasi, dan daftar riwayat dari isi buku. |
| `assets/logo.svg` | Menyediakan logo asli navbar serta ikon tab. |
| `assets/ikon.svg` | Memuat kumpulan ikon dan ukiran garis untuk kartu saldo. |
| `assets/noise.svg` | Menyediakan tekstur butiran halus berbasis SVG `feTurbulence` untuk gaya kaca Frosted. |
| `assets/ikon-192.png` | Menyediakan ikon instalasi berukuran 192 × 192 piksel. |
| `assets/ikon-512.png` | Menyediakan ikon instalasi berukuran 512 × 512 piksel. |
| `assets/ikon-maskable.png` | Menjaga simbol logo tetap terbaca ketika Android memotong bentuk ikon. |
| `manifest.webmanifest` | Menetapkan nama aplikasi, warna awal, cakupan folder, ikon, dan mode standalone. |
| `sw.js` | Menyimpan aset aplikasi untuk pemakaian offline dan membersihkan cache versi lama milik aplikasi. |
| `uji-logika.mjs` | Menjalankan pengujian perhitungan dan validasi tanpa dependensi tambahan. |
| `.gitignore` | Mengecualikan berkas IDE, log, salinan cadangan, serta ekspor keuangan dari Git. |
| `.nojekyll` | Meminta GitHub Pages menerbitkan berkas statis secara langsung. |
| `_headers` | Menetapkan header keamanan dan cache untuk Cloudflare Pages. |
| `README.md` | Menjelaskan pemakaian, penerbitan, pengujian, dan penyesuaian proyek. |

## Bagian yang bisa kamu ubah sendiri

| Bagian | Lokasi dan cara mengubah |
| --- | --- |
| Judul aplikasi | Ubah `<title>` dan teks `.brand` di `index.html`. Samakan `name` dan `short_name` di `manifest.webmanifest` untuk ikon Android. |
| Warna latar dan teks | Ubah `--bg`, `--mesh-a` sampai `--mesh-c`, `--blob-1` sampai `--blob-6`, `--ink`, dan `--brand-fill` di bagian atas `assets/css/style.css`. Samakan blok tema gelap bila mengubah warna gelap. |
| Warna transaksi | Ubah `--income` dan `--expense`. Pastikan angka tetap terbaca di kedua tema. |
| Radius, blur, dan gerak kaca | Ubah `--radius-panel`, `--kaca-blur`, `--kaca-alfa`, dan `--durasi-sedang` / `--durasi-lambat` di bagian atas `assets/css/style.css`. |
| Kategori | Edit array `KATEGORI` di `assets/js/keuangan.js`. Untuk kategori baru, tambahkan ikon pada `ikonKategori` di `tampilan.js` dan warna `.cat-N` di CSS pada posisi yang sama. Pertahankan nama kategori yang sudah dipakai agar buku dan cadangan lama tetap terbaca. |
| Cache PWA | Setelah mengubah aset, naikkan `VERSI` di `sw.js`. Tambahkan setiap aset aplikasi baru ke daftar `aset`. Setelah versi baru terunduh, tutup semua tab aplikasi lalu buka kembali. |

## Menjalankan pengujian

Node.js hanya diperlukan untuk menjalankan pengujian pengembang. Dari folder proyek, gunakan Node.js 24 dan jalankan `node --test uji-logika.mjs`. Delapan kelompok pengujian memeriksa buku kosong, saldo, total harian/bulanan, jatah, rata-rata, grafik, pengelompokan, kalender lokal, format Rupiah, penolakan cadangan rusak, serta migrasi otomatis buku versi 1 ke versi 2.

Uji browser dilakukan dengan Chrome pada lebar 360, 390, 768, dan 1280 piksel, termasuk rute hash di subfolder, tambah/edit/hapus, filter, ekspor/impor, konfirmasi reset, serta muat ulang dan pencatatan offline. Pemasangan pada HP Android fisik dan publikasi ke akun hosting perlu diperiksa pemilik saat digunakan.
