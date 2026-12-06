<?php
// Bagian kaki halaman memerlukan fungsi ikon dari halaman pemanggil.
if (!function_exists('ikon')) {
    http_response_code(404);
    exit;
}
?>
<footer class="foot"><span><?= ikon('book') ?> Buku keuangan pribadi</span><button class="gerak" type="button" hidden>Jeda animasi latar</button><span><?= ikon('drive') ?> Penyimpanan lokal</span></footer>
</div>
</body>
</html>
