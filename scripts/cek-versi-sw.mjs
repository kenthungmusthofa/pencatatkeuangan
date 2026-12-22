// Guardrail: gagal bila aset aplikasi berubah tanpa VERSI di sw.js naik.
// Pemakaian: node scripts/cek-versi-sw.mjs [base-ref]   (default HEAD~1)
// Cocok dijalankan lokal sebelum push atau sebagai langkah CI.
import { execFileSync } from 'node:child_process';

const base = process.argv[2] || 'HEAD~1';
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });

const berubah = git('diff', '--name-only', `${base}...HEAD`).split('\n').filter(Boolean);
const asetBerubah = berubah.filter(p =>
    p === 'index.html' || p === 'manifest.webmanifest' || p.startsWith('assets/'));

if (asetBerubah.length === 0) {
    console.log('OK: tidak ada aset aplikasi yang berubah.');
    process.exit(0);
}

const versi = (ref) => {
    try {
        const isi = git('show', `${ref}:sw.js`);
        const cocok = isi.match(/const VERSI = '([^']+)'/);
        return cocok ? cocok[1] : null;
    } catch { return null; }
};

const sebelum = versi(base);
const sesudah = versi('HEAD');
if (sebelum && sesudah && sebelum !== sesudah) {
    console.log(`OK: VERSI naik ${sebelum} -> ${sesudah}.`);
    process.exit(0);
}

console.error('GAGAL: aset aplikasi berubah tapi VERSI di sw.js tidak naik.');
console.error('Pengguna PWA terinstall akan terjebak di versi lama. Naikkan VERSI dulu.');
console.error('Berkas berubah:\n' + asetBerubah.map(p => '  - ' + p).join('\n'));
process.exit(1);
