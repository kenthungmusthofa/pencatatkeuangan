// Setiap folder memiliki cache sendiri. Naikkan VERSI setelah mengubah aset aplikasi.
// Guardrail: scripts/cek-versi-sw.mjs gagal bila aset berubah tanpa VERSI naik.
const VERSI = 'v6';
const scope = new URL(self.registration.scope);
const awalan = 'keuangan-harian:' + scope.pathname + ':';
const namaCache = awalan + VERSI;
const aset = [
    './', './manifest.webmanifest', './assets/css/style.css',
    './assets/js/app.js', './assets/js/efek.js', './assets/js/storage.js', './assets/js/tampilan.js', './assets/js/keuangan.js',
    './assets/logo.svg', './assets/ikon.svg', './assets/noise.svg',
    './assets/ikon-192.png'
    // ikon-512.png dan ikon-maskable.png sengaja tidak di-precache:
    // hanya dibutuhkan browser saat install dari manifest, bukan saat aplikasi berjalan.
];
const alamat = aset.map(path => new URL(path, scope).href);
const daftar = new Set(alamat);

// Respons hasil redirect (seperti /index.html -> / di Cloudflare Pages) dibersihkan
// agar browser tidak menolak navigasi dengan ERR_FAILED.
function bersihRedirect(res) {
    if (!res || !res.redirected) return res;
    return new Response(res.body, {
        status: res.status,
        statusText: res.statusText,
        headers: res.headers
    });
}

self.addEventListener('install', event => {
    // Browser baru mengaktifkan versi ini jika seluruh berkas berhasil diunduh.
    event.waitUntil((async () => {
        const cache = await caches.open(namaCache);
        await Promise.all(alamat.map(async url => {
            const res = await fetch(new Request(url, { cache: 'reload' }));
            if (!res.ok) throw new Error('Gagal memuat aset: ' + url);
            await cache.put(url, bersihRedirect(res));
        }));
        await self.skipWaiting();
    })());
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
    const target = beranda ? scope.href : url.href;
    if (daftar.has(target)) {
        event.respondWith(caches.open(namaCache).then(async cache => {
            const simpanan = await cache.match(target);
            if (simpanan) return bersihRedirect(simpanan);
            return bersihRedirect(await fetch(req));
        }));
    }
});
