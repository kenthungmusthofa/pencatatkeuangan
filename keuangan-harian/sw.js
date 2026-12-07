// Setiap folder memiliki cache sendiri. Naikkan VERSI setelah mengubah aset aplikasi.
const VERSI = 'v2';
const scope = new URL(self.registration.scope);
const awalan = 'keuangan-harian:' + scope.pathname + ':';
const namaCache = awalan + VERSI;
const aset = [
    './index.html', './manifest.webmanifest', './sw.js', './assets/css/style.css',
    './assets/js/app.js', './assets/js/efek.js', './assets/js/storage.js', './assets/js/tampilan.js', './assets/js/keuangan.js',
    './assets/logo.svg', './assets/ikon.svg', './assets/noise.svg',
    './assets/ikon-192.png', './assets/ikon-512.png', './assets/ikon-maskable.png'
];
const alamat = aset.map(path => new URL(path, scope).href);
const daftar = new Set(alamat);

self.addEventListener('install', event => {
    // Browser baru mengaktifkan versi ini jika seluruh berkas berhasil diunduh.
    event.waitUntil(caches.open(namaCache).then(cache =>
        cache.addAll(alamat.map(url => new Request(url, { cache: 'reload' })))));
});
self.addEventListener('activate', event => {
    event.waitUntil((async () => {
        for (const nama of await caches.keys()) {
            if (nama.startsWith(awalan) && nama !== namaCache) await caches.delete(nama);
        }
        await self.clients.claim();
    })());
});
self.addEventListener('fetch', event => {
    const req = event.request;
    const url = new URL(req.url);
    // Semua simbol SVG (#wallet, #food, dan lainnya) memakai berkas cache yang sama.
    url.hash = '';
    if (req.method !== 'GET' || url.origin !== scope.origin) return;
    const halaman = new URL('./index.html', scope);
    const beranda = req.mode === 'navigate' && [scope.pathname, halaman.pathname].includes(url.pathname);
    const target = beranda ? halaman.href : url.href;
    if (daftar.has(target)) {
        event.respondWith(caches.open(namaCache).then(async cache => (await cache.match(target)) || fetch(req)));
    }
});
