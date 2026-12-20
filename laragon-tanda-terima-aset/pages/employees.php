<?php
// Master Penerima & Site (Full CRUD + Validasi Popup)
declare(strict_types=1);

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    Security::verifyCsrf();
    $action = $_POST['action'] ?? '';
    try {
        if ($action === 'save_employee') {
            $editId = !empty($_POST['edit_id']) ? (int)$_POST['edit_id'] : null;
            MasterModel::saveEmployee([
                'name' => $_POST['name'] ?? '',
                'position' => $_POST['position'] ?? '',
                'department' => $_POST['department'] ?? '',
                'contact' => $_POST['contact'] ?? '',
            ], $editId);
            setFlash('success', $editId ? 'Data penerima berhasil diperbarui.' : 'Penerima baru berhasil disimpan.');
        } elseif ($action === 'delete_employee') {
            MasterModel::deleteEmployee((int)($_POST['id'] ?? 0));
            setFlash('success', 'Data penerima berhasil dihapus.');
        } elseif ($action === 'save_site') {
            $siteEditId = !empty($_POST['edit_id']) ? (int)$_POST['edit_id'] : null;
            MasterModel::saveDepartment((string)($_POST['name'] ?? ''), $siteEditId);
            setFlash('success', $siteEditId ? 'Data site berhasil diperbarui.' : 'Site baru berhasil ditambahkan.');
        } elseif ($action === 'delete_site') {
            MasterModel::deleteDepartment((int)($_POST['id'] ?? 0));
            setFlash('success', 'Site berhasil dihapus.');
        }
    } catch (Throwable $e) {
        setFlash('error', $e->getMessage());
    }
    $tabRedirect = in_array($action, ['save_site', 'delete_site'], true) ? '&tab=sites' : '';
    redirect('index.php?page=employees' . $tabRedirect);
}

$tab = ($_GET['tab'] ?? 'employees') === 'sites' ? 'sites' : 'employees';
$employees = MasterModel::employees();
$sites = MasterModel::departments();
$siteOptions = MasterModel::siteOptions();
$editEmpId = (int)($_GET['edit'] ?? 0);
$editingEmp = null;
if ($editEmpId > 0) {
    foreach ($employees as $emp) { if ((int)$emp['id'] === $editEmpId) { $editingEmp = $emp; break; } }
}
$pageTitle = 'Master Penerima';
ob_start();
?>
<div class="page-header">
  <div>
    <h1 class="page-title">Master Penerima</h1>
    <p class="page-sub">Kelola tambah, ubah, dan hapus data penerima (Nama, Jabatan, Site, Kontak) serta daftar Site.</p>
  </div>
  <div style="display:flex;gap:8px;">
    <a class="btn btn-sm <?= $tab==='employees'?'btn-primary':'btn-ghost' ?>" href="index.php?page=employees">Penerima</a>
    <a class="btn btn-sm <?= $tab==='sites'?'btn-primary':'btn-ghost' ?>" href="index.php?page=employees&tab=sites">Site</a>
  </div>
</div>

<?php if ($tab === 'employees'): ?>
<form class="glass-card" method="post" style="margin-bottom:20px;" onsubmit="return validateEmployeeForm(this)" novalidate>
  <?= Security::csrfField() ?>
  <input type="hidden" name="action" value="save_employee">
  <input type="hidden" name="edit_id" value="<?= $editingEmp ? (int)$editingEmp['id'] : '' ?>">
  <h2 style="margin:0 0 12px;font-size:15px;"><?= $editingEmp ? 'Ubah Data Penerima' : 'Tambah Penerima' ?></h2>
  <div class="form-grid">
    <div class="form-group">
      <label class="form-label">Nama *</label>
      <input class="form-control" name="name" value="<?= e($editingEmp['name'] ?? '') ?>" placeholder="Nama penerima">
    </div>
    <div class="form-group">
      <label class="form-label">Jabatan</label>
      <input class="form-control" name="position" value="<?= e($editingEmp['position'] ?? '') ?>" placeholder="Contoh: Warehouse Asset Officer">
    </div>
    <div class="form-group">
      <label class="form-label">Site</label>
      <select class="form-control" name="department" data-search="1">
        <option value="">-- Pilih Site --</option>
        <?php foreach ($siteOptions as $s): ?>
          <option value="<?= e($s) ?>" <?= ($editingEmp['department'] ?? '') === $s ? 'selected' : '' ?>><?= e($s) ?></option>
        <?php endforeach; ?>
        <?php if ($editingEmp && !empty($editingEmp['department']) && !in_array($editingEmp['department'], $siteOptions, true)): ?>
          <option value="<?= e($editingEmp['department']) ?>" selected><?= e($editingEmp['department']) ?></option>
        <?php endif; ?>
      </select>
    </div>
    <div class="form-group">
      <label class="form-label">Kontak</label>
      <input class="form-control" name="contact" value="<?= e($editingEmp['contact'] ?? '') ?>" placeholder="0812-xxxx-xxxx">
    </div>
  </div>
  <div style="display:flex;gap:8px;">
    <button class="btn btn-primary" type="submit"><?= $editingEmp ? 'Simpan Perubahan' : 'Simpan Penerima' ?></button>
    <?php if ($editingEmp): ?>
      <a class="btn btn-ghost" href="index.php?page=employees">Batal</a>
    <?php endif; ?>
  </div>
</form>

<div class="glass-card" style="overflow-x:auto;">
  <table class="data-table">
    <thead><tr><th>Nama</th><th>Jabatan</th><th>Site</th><th>Kontak</th><th style="text-align:right;width:150px;">Aksi</th></tr></thead>
    <tbody>
      <?php foreach ($employees as $emp): ?>
        <tr>
          <td><strong><?= e($emp['name']) ?></strong></td>
          <td><?= e($emp['position'] ?: '-') ?></td>
          <td><?= e($emp['department'] ?: '-') ?></td>
          <td class="mono"><?= e($emp['contact'] ?: '-') ?></td>
          <td style="text-align:right;white-space:nowrap;">
            <a class="btn btn-ghost btn-sm" href="index.php?page=employees&edit=<?= (int)$emp['id'] ?>">Ubah</a>
            <form method="post" style="display:inline;" onsubmit="return window.ttaConfirmForm(this, 'Hapus Penerima?', 'Yakin ingin menghapus <?= e(addslashes($emp['name'])) ?>?')">
              <?= Security::csrfField() ?>
              <input type="hidden" name="action" value="delete_employee">
              <input type="hidden" name="id" value="<?= (int)$emp['id'] ?>">
              <button class="btn btn-danger btn-sm" type="submit">Hapus</button>
            </form>
          </td>
        </tr>
      <?php endforeach; ?>
    </tbody>
  </table>
</div>
<?php else: ?>
<form class="glass-card" method="post" style="margin-bottom:20px;" onsubmit="return validateSiteForm(this)" novalidate>
  <?= Security::csrfField() ?>
  <input type="hidden" name="action" value="save_site">
  <h2 style="margin:0 0 12px;font-size:15px;">Tambah Site / Lokasi</h2>
  <div style="display:flex;gap:10px;flex-wrap:wrap;">
    <input class="form-control" name="name" placeholder="Nama site baru" style="flex:1;min-width:220px;">
    <button class="btn btn-primary" type="submit">Simpan Site</button>
  </div>
</form>

<div class="glass-card" style="overflow-x:auto;">
  <table class="data-table">
    <thead><tr><th>Nama Site</th><th style="text-align:right;width:180px;">Aksi</th></tr></thead>
    <tbody>
      <?php foreach ($sites as $s): ?>
        <tr>
          <td>
            <form method="post" style="display:flex;gap:8px;align-items:center;" onsubmit="return validateSiteForm(this)" novalidate>
              <?= Security::csrfField() ?>
              <input type="hidden" name="action" value="save_site">
              <input type="hidden" name="edit_id" value="<?= (int)$s['id'] ?>">
              <input class="form-control" name="name" value="<?= e($s['name']) ?>" style="max-width:280px;padding:6px 10px;font-size:13px;">
              <button class="btn btn-ghost btn-sm" type="submit">Simpan</button>
            </form>
          </td>
          <td style="text-align:right;">
            <form method="post" style="display:inline;" onsubmit="return window.ttaConfirmForm(this, 'Hapus Site?', 'Yakin menghapus site <?= e(addslashes($s['name'])) ?>?')">
              <?= Security::csrfField() ?>
              <input type="hidden" name="action" value="delete_site">
              <input type="hidden" name="id" value="<?= (int)$s['id'] ?>">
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
function validateEmployeeForm(form) {
  var errs = [];
  var name = (form.name.value || '').trim();
  var contact = (form.contact.value || '').trim();
  if (name.length < 2) errs.push('Nama penerima wajib diisi minimal 2 karakter.');
  if (contact && !/^[0-9+\-\s()@._a-zA-Z]{5,60}$/.test(contact)) errs.push('Format kontak tidak valid.');
  if (errs.length > 0) {
    window.ttaAlert({ type: 'warning', title: 'Validasi Master Penerima', message: 'Periksa kembali isian berikut:', details: errs });
    return false;
  }
  return true;
}
function validateSiteForm(form) {
  var name = (form.name.value || '').trim();
  if (name.length < 2) {
    window.ttaAlert({ type: 'warning', title: 'Validasi Master Site', message: 'Nama site wajib diisi minimal 2 karakter.' });
    return false;
  }
  return true;
}
</script>
<?php
$content = ob_get_clean();
require __DIR__ . '/../views/layout.php';
