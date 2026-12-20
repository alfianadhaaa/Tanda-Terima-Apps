<?php
// Pengaturan Aplikasi, Penomoran TTM/WHS, Logo, Keamanan Login, dan Backup SQL
declare(strict_types=1);

if (($_GET['backup'] ?? '') === 'sql') {
    $pdo = Database::getConnection();
    $tables = ['settings', 'categories', 'departments', 'employees', 'assets', 'number_counters', 'receipts', 'receipt_items', 'receipt_signatures'];
    $sqlOut = "-- Backup Database Tanda Terima Aset (" . date('d/m/Y H:i:s') . " WIB)\nSET NAMES utf8mb4;\n\n";
    foreach ($tables as $t) {
        $rows = $pdo->query("SELECT * FROM `{$t}`")->fetchAll();
        foreach ($rows as $row) {
            $cols = array_map(fn($c) => "`{$c}`", array_keys($row));
            $vals = array_map(fn($v) => $v === null ? 'NULL' : $pdo->quote((string)$v), array_values($row));
            $sqlOut .= "INSERT INTO `{$t}` (" . implode(', ', $cols) . ") VALUES (" . implode(', ', $vals) . ");\n";
        }
        $sqlOut .= "\n";
    }
    header('Content-Type: application/sql; charset=utf-8');
    header('Content-Disposition: attachment; filename="backup-tanda-terima-aset-' . date('Y-m-d') . '.sql"');
    echo $sqlOut;
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    Security::verifyCsrf();
    $action = $_POST['action'] ?? '';
    if ($action === 'save_settings') {
        $pairs = [
            'company_name' => trim($_POST['company_name'] ?? 'PT Bumame Cahaya Medika'),
            'company_address' => trim($_POST['company_address'] ?? ''),
            'company_phone' => trim($_POST['company_phone'] ?? ''),
            'document_title' => trim($_POST['document_title'] ?? 'TANDA TERIMA WAREHOUSE ASET'),
            'number_format' => trim($_POST['number_format'] ?? '{URUT:3}/TTM/WHS/{BULAN_ROMAWI}/{TAHUN}'),
            'document_notes' => trim($_POST['document_notes'] ?? ''),
            'default_mengetahui_name' => trim($_POST['default_mengetahui_name'] ?? ''),
            'default_mengetahui_position' => trim($_POST['default_mengetahui_position'] ?? ''),
            'require_login' => !empty($_POST['require_login']) ? '1' : '0',
        ];
        if (!empty($_FILES['logo_file']['tmp_name'])) {
            $ext = strtolower(pathinfo($_FILES['logo_file']['name'], PATHINFO_EXTENSION));
            if (in_array($ext, ['png', 'jpg', 'jpeg', 'svg', 'webp'], true)) {
                $target = 'uploads/logo_' . time() . '.' . $ext;
                if (move_uploaded_file($_FILES['logo_file']['tmp_name'], BASE_PATH . '/' . $target)) {
                    $pairs['logo_url'] = $target;
                }
            }
        }
        SettingModel::setMany($pairs);
        addActivityLog('Pengaturan', 'Memperbarui konfigurasi dokumen cetak, penomoran, atau keamanan.');
        setFlash('success', 'Pengaturan berhasil disimpan.');
        redirect('index.php?page=settings');
    }

    if ($action === 'change_password') {
        $newPass = $_POST['new_password'] ?? '';
        if (strlen($newPass) < 6) {
            setFlash('error', 'Kata sandi baru minimal 6 karakter.');
        } else {
            $hash = password_hash($newPass, PASSWORD_BCRYPT);
            Database::getConnection()->prepare('UPDATE users SET password_hash = ? WHERE username = ?')->execute([$hash, Security::currentActor()]);
            setFlash('success', 'Kata sandi admin berhasil diperbarui.');
        }
        redirect('index.php?page=settings');
    }
}

$s = SettingModel::all();
$pageTitle = 'Pengaturan';
ob_start();
?>
<div class="page-header">
  <div>
    <h1 class="page-title">Pengaturan Aplikasi</h1>
    <p class="page-sub">Identitas perusahaan, judul & catatan cetakan, format nomor otomatis, logo, dan backup database</p>
  </div>
  <a class="btn btn-ghost" href="index.php?page=settings&backup=sql">Unduh Backup SQL</a>
</div>

<form class="glass-card" method="post" enctype="multipart/form-data" style="margin-bottom:20px;">
  <?= Security::csrfField() ?>
  <input type="hidden" name="action" value="save_settings">
  <div class="section-title">Identitas Perusahaan, Judul & Penomoran</div>
  <div class="form-grid">
    <div class="form-group"><label class="form-label">Nama Perusahaan</label><input class="form-control" name="company_name" value="<?= e($s['company_name'] ?? 'PT Bumame Cahaya Medika') ?>"></div>
    <div class="form-group"><label class="form-label">Judul Dokumen Cetak</label><input class="form-control" name="document_title" value="<?= e($s['document_title'] ?? 'TANDA TERIMA WAREHOUSE ASET') ?>"></div>
    <div class="form-group" style="grid-column:span 2;"><label class="form-label">Alamat Perusahaan</label><input class="form-control" name="company_address" value="<?= e($s['company_address'] ?? '') ?>"></div>
    <div class="form-group">
      <label class="form-label">Format Nomor Dokumen ({URUT:3}, {BULAN_ROMAWI}, {TAHUN})</label>
      <input class="form-control mono" name="number_format" value="<?= e($s['number_format'] ?? '{URUT:3}/TTM/WHS/{BULAN_ROMAWI}/{TAHUN}') ?>">
    </div>
    <div class="form-group"><label class="form-label">Pejabat Mengetahui Default</label><input class="form-control" name="default_mengetahui_name" value="<?= e($s['default_mengetahui_name'] ?? '') ?>"></div>
    <div class="form-group"><label class="form-label">Jabatan Mengetahui Default</label><input class="form-control" name="default_mengetahui_position" value="<?= e($s['default_mengetahui_position'] ?? '') ?>"></div>
    <div class="form-group"><label class="form-label">Ganti Logo Perusahaan (PNG/SVG)</label><input class="form-control" type="file" name="logo_file" accept="image/*"></div>
  </div>
  <div class="form-group">
    <label class="form-label">Catatan Resmi Dokumen Cetak (1 baris per poin)</label>
    <textarea class="form-control" name="document_notes" rows="4"><?= e($s['document_notes'] ?? "1. Barang yang diberikan dalam kondisi baik.\n2. Wajib menjaga barang dalam kondisi baik selama menggunakan barang tersebut.\n3. Kerusakan atau kehilangan menjadi tanggung jawab penerima barang.\n4. Barang tersebut merupakan inventaris PT Bumame Cahaya Medika.") ?></textarea>
  </div>
  <label style="display:flex;align-items:center;gap:8px;font-size:13px;margin:10px 0 18px;cursor:pointer;">
    <input type="checkbox" name="require_login" value="1" <?= ($s['require_login'] ?? '1') === '1' ? 'checked' : '' ?>>
    Aktifkan Layar Login Admin (matikan untuk mode "Tanpa login" di laptop pribadi)
  </label>
  <button class="btn btn-primary" type="submit">Simpan Pengaturan</button>
</form>

<form class="glass-card" method="post" style="max-width:460px;">
  <?= Security::csrfField() ?>
  <input type="hidden" name="action" value="change_password">
  <div class="section-title">Ubah Kata Sandi Admin</div>
  <div class="form-group"><label class="form-label">Kata Sandi Baru (min. 6 karakter)</label><input class="form-control" type="password" name="new_password" required></div>
  <button class="btn btn-ghost" type="submit">Perbarui Kata Sandi</button>
</form>
<?php
$content = ob_get_clean();
require __DIR__ . '/../views/layout.php';
