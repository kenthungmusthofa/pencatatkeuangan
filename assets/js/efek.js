import { rupiah } from './keuangan.js';

const root = document.documentElement;
const kurangiGerak = window.matchMedia('(prefers-reduced-motion: reduce)');
const pointerHalus = window.matchMedia('(hover: hover) and (pointer: fine)');
const nilaiSebelumnya = new WeakMap();
const frameAngka = new WeakMap();
const rasioSebelumnya = new WeakMap();

export function gerakDikurangi() {
    return kurangiGerak.matches;
}

export function perangkatLemah() {
    const inti = navigator.hardwareConcurrency;
    const memori = navigator.deviceMemory;
    return (typeof inti === 'number' && inti <= 4) || (typeof memori === 'number' && memori <= 4);
}

// Refraksi SVG pada backdrop-filter saat ini hanya dijalankan penuh oleh mesin Chromium.
export function dukungRefraksi() {
    if (typeof CSS === 'undefined' || !CSS.supports?.('backdrop-filter', 'url(#refraksi)')) return false;
    const ua = navigator.userAgent || '';
    if (/Firefox\/|FxiOS\//.test(ua)) return false;
    return Boolean(window.chrome) || /Chrome\/|Chromium\/|CriOS\/|Edg\//.test(ua);
}

export function terapkanGaya(pengaturan, sistemGelap) {
    const pilihanTema = pengaturan.tema;
    const manual = pilihanTema === 'gelap' || pilihanTema === 'terang';
    root.dataset.tema = manual ? pilihanTema : sistemGelap ? 'gelap' : 'terang';
    root.dataset.latar = pengaturan.latar || 'lautan';

    const lemah = perangkatLemah();
    const refraksi = dukungRefraksi();
    if (lemah) root.dataset.ringan = 'ya';
    else delete root.dataset.ringan;

    const pilihanKaca = pengaturan.kaca || 'otomatis';
    const kacaAktif = pilihanKaca === 'otomatis'
        ? (lemah ? 'blur' : refraksi ? 'clear' : 'blur')
        : pilihanKaca;
    root.dataset.kaca = kacaAktif;
    root.dataset.refraksi = refraksi && !(lemah && pilihanKaca === 'otomatis') ? 'ya' : 'tidak';

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
        const warna = getComputedStyle(root).getPropertyValue('--bg').trim();
        if (warna) meta.content = warna;
    }

    const info = document.getElementById('info-kaca');
    if (info) info.textContent = keteranganKaca(pilihanKaca, kacaAktif, refraksi, lemah);
}

function keteranganKaca(pilihan, aktif, refraksi, lemah) {
    if (pilihan === 'otomatis') {
        if (lemah) return 'Perangkat hemat daya terdeteksi: mode Otomatis memakai Blur ringan.';
        return refraksi
            ? 'Aktif: Clear dengan bias cahaya tepi.'
            : 'Aktif: Blur lembut (refraksi Clear hanya tersedia di browser Chromium).';
    }
    if (pilihan === 'clear' && !refraksi) {
        return 'Browser ini belum mendukung refraksi SVG; Clear memakai kaca bening blur halus.';
    }
    if (aktif === 'clear') return 'Aktif: Clear bening dengan refraksi di tepi kaca.';
    if (aktif === 'frosted') return 'Aktif: Frosted buram pekat dengan tekstur butiran halus.';
    return 'Aktif: Blur hangat yang lembut.';
}

export function perbaruiIndikatorNav() {
    for (const nav of document.querySelectorAll('.desktop-nav, .bottom-nav')) {
        const tautan = [...nav.querySelectorAll('a')];
        const indeks = tautan.findIndex(a => a.getAttribute('aria-current') === 'page');
        if (indeks >= 0) {
            nav.style.setProperty('--indeks', String(indeks));
            nav.dataset.aktif = 'ya';
        } else {
            delete nav.dataset.aktif;
        }
        if (!nav.classList.contains('siap')) {
            requestAnimationFrame(() => nav.classList.add('siap'));
        }
    }
}

export function staggerKartu(wadah) {
    if (!wadah) return;
    const kartu = wadah.querySelectorAll('.wallet, .week, .metric, .ledger, .chart, .filters, .form-card');
    kartu.forEach((el, i) => {
        el.classList.remove('muncul');
        el.style.setProperty('--i', String(Math.min(i, 8)));
    });
    if (gerakDikurangi()) return;
    void wadah.offsetWidth;
    kartu.forEach(el => el.classList.add('muncul'));
}

export function transisiHalaman(jalankan, denganTransisi = true) {
    if (!denganTransisi || gerakDikurangi()) {
        jalankan();
        return;
    }
    if (document.startViewTransition) {
        document.startViewTransition(() => {
            jalankan();
        });
        return;
    }
    jalankan();
    const aktif = document.querySelector('.view:not([hidden])');
    if (aktif) {
        aktif.classList.remove('masuk');
        void aktif.offsetWidth;
        aktif.classList.add('masuk');
    }
}

export function animasiAngka(el, nilai, bukaBaru = false, kunci = el) {
    if (!el || !kunci) return;
    const sebelumnya = nilaiSebelumnya.get(kunci);
    nilaiSebelumnya.set(kunci, nilai);
    const frameLama = frameAngka.get(kunci);
    if (frameLama) cancelAnimationFrame(frameLama);

    if (gerakDikurangi() || (!bukaBaru && sebelumnya === nilai && el.textContent)) {
        el.textContent = rupiah(nilai);
        return;
    }
    const awal = bukaBaru ? 0 : (sebelumnya ?? 0);
    if (awal === nilai) {
        el.textContent = rupiah(nilai);
        return;
    }
    const durasi = 520;
    const mulai = performance.now();
    function langkah(kini) {
        const laju = Math.min(1, (kini - mulai) / durasi);
        const halus = 1 - (1 - laju) ** 3;
        const sekarang = Math.round(awal + (nilai - awal) * halus);
        el.textContent = rupiah(sekarang);
        if (laju < 1) frameAngka.set(kunci, requestAnimationFrame(langkah));
        else {
            el.textContent = rupiah(nilai);
            frameAngka.delete(kunci);
        }
    }
    frameAngka.set(kunci, requestAnimationFrame(langkah));
}

export function animasiMeter(wadah, rasio, bukaBaru = false) {
    const isi = wadah?.querySelector('.meter-isi');
    if (!isi) return;
    const batas = Math.max(0, Math.min(1, rasio));
    const lama = rasioSebelumnya.get(wadah);
    rasioSebelumnya.set(wadah, batas);

    if (gerakDikurangi() || (!bukaBaru && lama === batas)) {
        isi.style.setProperty('--isi', String(batas));
        return;
    }
    isi.style.setProperty('--isi', String(bukaBaru ? 0 : (lama ?? 0)));
    requestAnimationFrame(() => {
        requestAnimationFrame(() => isi.style.setProperty('--isi', String(batas)));
    });
}

// Sorotan specular mengikuti pointer di desktop, dan berpindah sekali saat disentuh di layar sentuh.
export function pasangKilauPointer() {
    let antre = 0;
    let acaraTerakhir = null;

    function perbaruiTitik(e) {
        const panel = e.target?.closest?.('.glass, .wallet');
        if (!panel) return;
        const kotak = panel.getBoundingClientRect();
        panel.style.setProperty('--mx', Math.round(e.clientX - kotak.left) + 'px');
        panel.style.setProperty('--my', Math.round(e.clientY - kotak.top) + 'px');
    }

    document.addEventListener('pointermove', e => {
        if (!pointerHalus.matches || gerakDikurangi() || e.pointerType === 'touch') return;
        acaraTerakhir = e;
        if (antre) return;
        antre = requestAnimationFrame(() => {
            antre = 0;
            if (acaraTerakhir) perbaruiTitik(acaraTerakhir);
        });
    }, { passive: true });

    document.addEventListener('pointerdown', e => {
        if (gerakDikurangi()) return;
        perbaruiTitik(e);
    }, { passive: true });
}
