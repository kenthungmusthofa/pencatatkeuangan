// Terapkan pilihan sebelum halaman tergambar agar warna tidak berkedip.
(() => {
    const root = document.documentElement;
    const system = window.matchMedia('(prefers-color-scheme: dark)');
    const key = 'keuangan-harian-tema';
    let pilihan = null;
    try {
        pilihan = localStorage.getItem(key);
    } catch { /* Tema tetap bisa diganti bila penyimpanan browser dibatasi. */ }

    function terapkan() {
        const manual = pilihan === 'gelap' || pilihan === 'terang';
        root.dataset.tema = manual ? pilihan : system.matches ? 'gelap' : 'terang';
        const button = document.querySelector('button[data-tema]');
        if (button) {
            const mode = manual ? pilihan : 'otomatis';
            const sistem = system.matches ? 'gelap' : 'terang';
            const kebalikan = system.matches ? 'terang' : 'gelap';
            const lanjut = manual ? (pilihan === kebalikan ? sistem : 'otomatis') : kebalikan;
            button.dataset.lanjut = lanjut;
            button.title = 'Tema ' + mode + '. Gunakan tema ' + lanjut;
            button.setAttribute('aria-label', button.title);
            button.hidden = false;
        }
    }

    terapkan();
    system.addEventListener('change', terapkan);
    document.addEventListener('DOMContentLoaded', () => {
        terapkan();
        // Gerakan latar dapat dijeda. Preferensi pengurangan gerak selalu didahulukan oleh CSS.
        const gerak = document.querySelector('.gerak');
        gerak.hidden = false;
        root.dataset.gerak = 'aktif';
        gerak.addEventListener('click', () => {
            const jeda = root.dataset.gerak === 'aktif';
            root.dataset.gerak = jeda ? 'jeda' : 'aktif';
            gerak.textContent = jeda ? 'Lanjutkan animasi latar' : 'Jeda animasi latar';
        });
        document.querySelector('button[data-tema]').addEventListener('click', event => {
            pilihan = event.currentTarget.dataset.lanjut;
            try { localStorage.setItem(key, pilihan); } catch { /* Gunakan pilihan dalam memori. */ }
            terapkan();
        });
    });
})();
