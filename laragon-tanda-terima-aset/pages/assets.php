<?php
// Master Aset & Kategori (Full CRUD + Impor/Ekspor CSV ; atau , + Validasi Popup)
declare(strict_types=1);

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    Security::verifyCsrf();
    $action = $_POST['action'] ?? '';
    try {
        if ($action === 'save_asset') {
            $editId = !empty($_POST['edit_id']) ? (int)$_POST['edit_id'] : null;
            MasterModel::saveAsset([
                'name' => $_POST['name'] ?? '',
                'category' => $_POST['category'] ?? '',
                'brand' => $_POST['brand'] ?? '',
            ], $editId);
            setFlash('success', $editId ? 'Data aset berhasil diperbarui.' : 'Aset baru berhasil ditambahkan.');
        } elseif ($action === 'delete_asset') {
            MasterModel::deleteAsset((int)($_POST['id'] ?? 0));
            setFlash('success', 'Data aset berhasil dihapus.');
        } elseif ($action === 'save_category') {
            $catEditId = !empty($_POST['edit_id']) ? (int)$_POST['edit_id'] : null;
            MasterModel::saveCategory((string)($_POST['name'] ?? ''), $catEditId);
            setFlash('success', $catEditId ? 'Kategori berhasil diperbarui.' : 'Kategori baru berhasil ditambahkan.');
        } elseif ($action === 'delete_category') {
            MasterModel::deleteCategory((int)($_POST['id'] ?? 0));
            setFlash('success', 'Kategori berhasil dihapus.');
        } elseif ($action === 'import_csv' && !empty($_FILES['csv_file']['tmp_name'])) {
            $raw = (string)file_get_contents($_FILES['csv_file']['tmp_name']);
            $raw = preg_replace('/^\xEF\xBB\xBF/', '', $raw);
            $lines = preg_split('/\r\n|\r|\n/', $raw) ?: [];
            $count = 0;
            $skipped = 0;
            $delim = (strpos($lines[0] ?? '', ';') !== false) ? ';' : ',';
            foreach ($lines as $idx => $line) {
                if ($idx === 0 || trim($line) === '') continue;
                $row = str_getcsv($line, $delim);
                $name = trim((string)($row[0] ?? ''));
                if ($name === '') continue;
                if (count($row) === 2) {
                    $cat = 'Alat Medis';
                    $brand = trim((string)($row[1] ?? ''));
                } else {
                    $cat = trim((string)($row[1] ?? 'Alat Medis'));
                    $brand = trim((string)($row[2] ?? ''));
                }
                if ($brand === '-' || in_array(strtoupper($brand), ['TIDAK ADA', 'N/A', 'NONE'], true)) $brand = '';
                try {
                    MasterModel::saveAsset(['name' => $name, 'category' => $cat, 'brand' => $brand]);
                    $count++;
                } catch (Throwable $e) {
                    $skipped++;
                }
            }
            setFlash('success', "Berhasil mengimpor {$count} aset baru" . ($skipped > 0 ? " ({$skipped} duplikat dilewati)." : '.'));
        }
    } catch (Throwable $e) {
        setFlash('error', $e->getMessage());
    }
    $tabRedirect = in_array($action, ['save_category', 'delete_category'], true) ? '&tab=categories' : '';
    redirect('index.php?page=assets' . $tabRedirect);
}

if (($_GET['export'] ?? '') === 'csv') {
    $rows = MasterModel::assets();
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="master-aset-' . date('Y-m-d') . '.csv"');
    $out = fopen('php://output', 'w');
    fwrite($out, "\xEF\xBB\xBF");
    fputcsv($out, ['Nama Aset', 'Kategori', 'Merek']);
    foreach ($rows as $r) {
        fputcsv($out, [$r['name'], $r['category'], $r['brand']]);
    }
    fclose($out);
    exit;
}

$tab = ($_GET['tab'] ?? 'assets') === 'categories' ? 'categories' : 'assets';
$assets = MasterModel::assets();
$categories = MasterModel::categories();
$editAssetId = (int)($_GET['edit'] ?? 0);
$editingAsset = null;
if ($editAssetId > 0) {
    foreach ($assets as $a) { if ((int)$a['id'] === $editAssetId) { $editingAsset = $a; break; } }
}
$pageTitle = 'Master Aset';
ob_start();
?>
<div class="page-header">
  <div>
    <h1 class="page-title">Master Aset</h1>
    <p class="page-sub">Kelola tambah, ubah, dan hapus data aset (<?= count($assets) ?> item) serta kategori.</p>
  </div>
  <div style="display:flex;gap:8px;flex-wrap:wrap;">
    <a class="btn btn-sm <?= $tab==='assets'?'btn-primary':'btn-ghost' ?>" href="index.php?page=assets">Aset</a>
    <a class="btn btn-sm <?= $tab==='categories'?'btn-primary':'btn-ghost' ?>" href="index.php?page=assets&tab=categories">Kategori</a>
    <a class="btn btn-ghost btn-sm" href="index.php?page=assets&export=csv">Ekspor CSV</a>
  </div>
</div>

<?php if ($tab === 'assets'): ?>
<div class="form-grid" style="margin-bottom:20px;">
  <form class="glass-card" method="post" onsubmit="return validateAssetForm(this)" novalidate>
    <?= Security::csrfField() ?>
    <input type="hidden" name="action" value="save_asset">
    <input type="hidden" name="edit_id" value="<?= $editingAsset ? (int)$editingAsset['id'] : '' ?>">
    <h2 style="margin:0 0 12px;font-size:15px;"><?= $editingAsset ? 'Ubah Data Aset' : 'Tambah Aset Baru' ?></h2>
    <div class="form-grid">
      <div class="form-group">
        <label class="form-label">Nama Aset *</label>
        <input class="form-control" name="name" value="<?= e($editingAsset['name'] ?? '') ?>" placeholder="Contoh: TENSI DIGITAL">
      </div>
      <div class="form-group">
        <label class="form-label">Kategori</label>
        <select class="form-control" name="category">
          <option value="Alat Medis">Alat Medis</option>
          <?php foreach ($categories as $cat): ?>
            <?php if ($cat['name'] === 'Alat Medis') continue; ?>
            <option value="<?= e($cat['name']) ?>" <?= ($editingAsset['category'] ?? '') === $cat['name'] ? 'selected' : '' ?>><?= e($cat['name']) ?></option>
          <?php endforeach; ?>
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Merek</label>
        <input class="form-control" name="brand" value="<?= e($editingAsset['brand'] ?? '') ?>" placeholder="Contoh: OMRON / GEA">
      </div>
    </div>
    <div style="display:flex;gap:8px;">
      <button class="btn btn-primary" type="submit"><?= $editingAsset ? 'Simpan Perubahan' : 'Simpan Aset' ?></button>
      <?php if ($editingAsset): ?>
        <a class="btn btn-ghost" href="index.php?page=assets">Batal</a>
      <?php endif; ?>
    </div>
  </form>

  <form class="glass-card" method="post" enctype="multipart/form-data">
    <?= Security::csrfField() ?>
    <input type="hidden" name="action" value="import_csv">
    <h2 style="margin:0 0 12px;font-size:15px;">Impor Massal via CSV</h2>
    <p style="font-size:13px;color:var(--muted);">Mendukung pemisah <code>;</code> atau <code>,</code> (Nama;Merek atau Nama,Kategori,Merek).</p>
    <div class="form-group"><input class="form-control" type="file" name="csv_file" accept=".csv" required></div>
    <button class="btn btn-ghost" type="submit">Unggah &amp; Impor CSV</button>
  </form>
</div>

<div class="glass-card" style="overflow-x:auto;">
  <table class="data-table">
    <thead><tr><th>Nama Aset</th><th>Kategori</th><th>Merek</th><th style="text-align:right;width:150px;">Aksi</th></tr></thead>
    <tbody>
      <?php foreach ($assets as $a): ?>
        <tr>
          <td><strong><?= e($a['name']) ?></strong></td>
          <td><?= e($a['category'] ?: '-') ?></td>
          <td><?= e($a['brand'] ?: '-') ?></td>
          <td style="text-align:right;white-space:nowrap;">
            <a class="btn btn-ghost btn-sm" href="index.php?page=assets&edit=<?= (int)$a['id'] ?>">Ubah</a>
            <form method="post" style="display:inline;" onsubmit="return window.ttaConfirmForm(this, 'Hapus Master Aset?', 'Yakin ingin menghapus <?= e(addslashes($a['name'])) ?>?')">
              <?= Security::csrfField() ?>
              <input type="hidden" name="action" value="delete_asset">
              <input type="hidden" name="id" value="<?= (int)$a['id'] ?>">
              <button class="btn btn-danger btn-sm" type="submit">Hapus</button>
            </form>
          </td>
        </tr>
      <?php endforeach; ?>
    </tbody>
  </table>
</div>
<?php else: ?>
<form class="glass-card" method="post" style="margin-bottom:20px;" onsubmit="return validateMetaForm(this, 'Kategori')" novalidate>
  <?= Security::csrfField() ?>
  <input type="hidden" name="action" value="save_category">
  <h2 style="margin:0 0 12px;font-size:15px;">Tambah Kategori</h2>
  <div style="display:flex;gap:10px;flex-wrap:wrap;">
    <input class="form-control" name="name" placeholder="Nama kategori baru" style="flex:1;min-width:220px;">
    <button class="btn btn-primary" type="submit">Simpan Kategori</button>
  </div>
</form>

<div class="glass-card" style="overflow-x:auto;">
  <table class="data-table">
    <thead><tr><th>Nama Kategori</th><th style="text-align:right;width:180px;">Aksi</th></tr></thead>
    <tbody>
      <?php foreach ($categories as $c): ?>
        <tr>
          <td>
            <form method="post" style="display:flex;gap:8px;align-items:center;" onsubmit="return validateMetaForm(this, 'Kategori')" novalidate>
              <?= Security::csrfField() ?>
              <input type="hidden" name="action" value="save_category">
              <input type="hidden" name="edit_id" value="<?= (int)$c['id'] ?>">
              <input class="form-control" name="name" value="<?= e($c['name']) ?>" style="max-width:280px;padding:6px 10px;font-size:13px;">
              <button class="btn btn-ghost btn-sm" type="submit">Simpan</button>
            </form>
          </td>
          <td style="text-align:right;">
            <form method="post" style="display:inline;" onsubmit="return window.ttaConfirmForm(this, 'Hapus Kategori?', 'Yakin menghapus kategori <?= e(addslashes($c['name'])) ?>?')">
              <?= Security::csrfField() ?>
              <input type="hidden" name="action" value="delete_category">
              <input type="hidden" name="id" value="<?= (int)$c['id'] ?>">
              <button class="btn btn-danger btn-sm" type="submit">Hapus</button>
            </form>
          </td>
        </tr>
      <?php endforeach; ?>
    </tbody>
  </table>
</div>
<?php endif; ?>

<script>
function validateAssetForm(form) {
  var name = (form.name.value || '').trim();
  if (name.length < 2) {
    window.ttaAlert({ type: 'warning', title: 'Validasi Master Aset', message: 'Nama aset wajib diisi minimal 2 karakter.' });
    return false;
  }
  return true;
}
function validateMetaForm(form, label) {
  var name = (form.name.value || '').trim();
  if (name.length < 2) {
    window.ttaAlert({ type: 'warning', title: 'Validasi ' + label, message: 'Nama ' + label.toLowerCase() + ' wajib diisi minimal 2 karakter.' });
    return false;
  }
  return true;
}
</script>
<?php
$content = ob_get_clean();
require __DIR__ . '/../views/layout.php';
