<?php
// Daftar Tanda Terima Aset (Tanpa Kolom Aksi — Klik 1x Baris Membuka Modal Detail & Aksi)
declare(strict_types=1);

if ($_SERVER['REQUEST_METHOD'] === 'POST' && ($_POST['action'] ?? '') === 'delete') {
    Security::verifyCsrf();
    $id = (int)($_POST['id'] ?? 0);
    if ($id > 0) {
        ReceiptModel::softDelete($id);
        setFlash('success', 'Dokumen dibatalkan / dihapus (nomor tidak digunakan ulang).');
    }
    redirect('index.php?page=receipts');
}

$filters = [
    'search' => $_GET['search'] ?? '',
    'status' => $_GET['status'] ?? 'ALL',
    'date_from' => $_GET['date_from'] ?? '',
    'date_to' => $_GET['date_to'] ?? '',
];
$rows = ReceiptModel::list($filters);

$pageTitle = 'Tanda Terima';
ob_start();
?>
<div class="page-header">
  <div>
    <h1 class="page-title">Daftar Tanda Terima</h1>
    <p class="page-sub">Klik satu kali pada baris tabel untuk membuka detail barang, QR Code, dan menu aksi (Cetak, Ubah, Duplikat, Hapus).</p>
  </div>
  <a class="btn btn-primary" href="index.php?page=receipt_form">+ Buat Tanda Terima</a>
</div>

<form class="glass-card" method="get" style="margin-bottom:18px;">
  <input type="hidden" name="page" value="receipts">
  <div class="form-grid">
    <div>
      <label class="form-label">Cari Dokumen / Barang / Penerima</label>
      <input class="form-control" name="search" value="<?= e($filters['search']) ?>" placeholder="No. dokumen, nama barang, SN, penerima...">
    </div>
    <div>
      <label class="form-label">Status</label>
      <select class="form-control" name="status">
        <option value="ALL" <?= $filters['status'] === 'ALL' ? 'selected' : '' ?>>Semua Status</option>
        <option value="Diterbitkan" <?= $filters['status'] === 'Diterbitkan' ? 'selected' : '' ?>>Diterbitkan</option>
        <option value="Draft" <?= $filters['status'] === 'Draft' ? 'selected' : '' ?>>Draft</option>
        <option value="Dibatalkan" <?= $filters['status'] === 'Dibatalkan' ? 'selected' : '' ?>>Dibatalkan</option>
      </select>
    </div>
    <div>
      <label class="form-label">Dari Tanggal</label>
      <input class="form-control" type="date" name="date_from" value="<?= e($filters['date_from']) ?>">
    </div>
    <div>
      <label class="form-label">Sampai Tanggal</label>
      <input class="form-control" type="date" name="date_to" value="<?= e($filters['date_to']) ?>">
    </div>
  </div>
  <div style="margin-top:12px;display:flex;gap:8px;">
    <button class="btn btn-primary btn-sm" type="submit">Terapkan Filter</button>
    <a class="btn btn-ghost btn-sm" href="index.php?page=receipts">Reset</a>
  </div>
</form>

<div class="glass-card" style="overflow-x:auto;">
  <table class="data-table">
    <thead>
      <tr>
        <th>Nomor Dokumen</th>
        <th>Tanggal</th>
        <th>Yang Menyerahkan</th>
        <th>Yang Menerima</th>
        <th>Lokasi</th>
        <th>Item</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody>
      <?php if (empty($rows)): ?>
        <tr><td colspan="7" style="text-align:center;color:var(--muted);padding:28px;">Belum ada dokumen yang sesuai filter.</td></tr>
      <?php else: foreach ($rows as $r):
        $r['handover_date_id'] = formatDateID($r['handover_date']);
        $payloadJson = htmlspecialchars(json_encode($r, JSON_UNESCAPED_UNICODE), ENT_QUOTES, 'UTF-8');
        $cls = $r['status'] === 'Diterbitkan' ? 'status-diterbitkan' : ($r['status'] === 'Dibatalkan' ? 'status-dibatalkan' : 'status-draft');
      ?>
        <tr class="clickable-row" onclick='openReceiptDetail(<?= $payloadJson ?>)'>
          <td class="mono" style="font-weight:700;color:#3B82F6;"><?= e($r['document_number']) ?></td>
          <td><?= e($r['handover_date_id']) ?></td>
          <td>
            <div><?= e($r['handover_by_name']) ?></div>
            <?php if (!empty($r['handover_by_department'])): ?>
              <div style="font-size:11.5px;color:var(--muted);"><?= e($r['handover_by_department']) ?></div>
            <?php endif; ?>
          </td>
          <td>
            <div><strong><?= e($r['receiver_name']) ?></strong></div>
            <div style="font-size:11.5px;color:var(--muted);"><?= e($r['receiver_nik']) ?> • <?= e($r['receiver_department']) ?></div>
          </td>
          <td><?= e($r['location'] ?: '-') ?></td>
          <td><?= (int)$r['item_count'] ?> item</td>
          <td class="<?= $cls ?>"><?= e($r['status']) ?></td>
        </tr>
      <?php endforeach; endif; ?>
    </tbody>
  </table>
</div>
<?php
require __DIR__ . '/../views/receipt_detail_modal.php';
$content = ob_get_clean();
require __DIR__ . '/../views/layout.php';
