// Guardrail: gagal bila aset aplikasi berubah tanpa VERSI di sw.js naik.
// Memeriksa dua akar aplikasi: root dan salinan keuangan-harian/.
// Pemakaian: node scripts/cek-versi-sw.mjs [base-ref]   (default HEAD~1)
// Cocok dijalankan lokal sebelum push atau sebagai langkah CI.
import { execFileSync } from 'node:child_process';

const base = process.argv[2] || 'HEAD~1';
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });

const berubah = git('diff', '--name-only', `${base}...HEAD`).split('\n').filter(Boolean);

const AKAR = ['', 'keuangan-harian/'];
const namaAkar = (akar) => akar === '' ? 'root' : akar.replace(/\/$/, '');

const versi = (ref, akar) => {
    try {
        const isi = git('show', `${ref}:${akar}sw.js`);
        const cocok = isi.match(/const VERSI = '([^']+)'/);
        return cocok ? cocok[1] : null;
    } catch { return null; }
};

let adaAsetBerubah = false;
const kegagalan = [];
const lolos = [];

for (const akar of AKAR) {
    const asetBerubah = berubah.filter(p =>
        p === `${akar}index.html` ||
        p === `${akar}manifest.webmanifest` ||
        p === `${akar}sw.js` ||
        p.startsWith(`${akar}assets/`));
    if (asetBerubah.length === 0) continue;
    adaAsetBerubah = true;

    const sebelum = versi(base, akar);
    const sesudah = versi('HEAD', akar);
    if (sebelum && sesudah && sebelum !== sesudah) {
        lolos.push(`${namaAkar(akar)}: VERSI naik ${sebelum} -> ${sesudah}`);
    } else {
        kegagalan.push({ akar, asetBerubah, sebelum, sesudah });
    }
}

if (!adaAsetBerubah) {
    console.log('OK: tidak ada aset aplikasi yang berubah.');
    process.exit(0);
}

if (kegagalan.length === 0) {
    console.log(`OK: ${lolos.join('; ')}.`);
    process.exit(0);
}

for (const { akar, asetBerubah } of kegagalan) {
    console.error(`GAGAL: aset aplikasi ${namaAkar(akar)} berubah tapi VERSI di ${akar}sw.js tidak naik.`);
    console.error('Berkas berubah:\n' + asetBerubah.map(p => '  - ' + p).join('\n'));
}
console.error('Pengguna PWA terinstall akan terjebak di versi lama. Naikkan VERSI dulu.');
process.exit(1);
