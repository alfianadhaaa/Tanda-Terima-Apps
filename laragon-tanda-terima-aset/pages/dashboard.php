<?php
// Dashboard Ringkas Gudang Aset — Bento Grid Modern (Tanpa Kolom Aksi — Klik Baris 1x Membuka Detail & Aksi)
declare(strict_types=1);

$pdo = Database::getConnection();
$allReceipts = ReceiptModel::list();
$totalAssets = (int)$pdo->query('SELECT COUNT(*) FROM assets WHERE deleted_at IS NULL')->fetchColumn();
$totalEmployees = (int)$pdo->query('SELECT COUNT(*) FROM employees WHERE deleted_at IS NULL')->fetchColumn();
$totalDocs = count($allReceipts);
$monthKey = date('Y-m');
$monthDocs = count(array_filter($allReceipts, fn($r) => str_starts_with($r['handover_date'], $monthKey)));

// Grafik 6 bulan terakhir
$months = [];
for ($i = 5; $i >= 0; $i--) {
    $ts = strtotime("-{$i} months");
    $ym = date('Y-m', $ts);
    $months[] = [
        'ym' => $ym,
        'label' => date('M y', $ts),
        'count' => count(array_filter($allReceipts, fn($r) => str_starts_with($r['handover_date'], $ym))),
    ];
}
$maxVal = max(1, ...array_column($months, 'count'));

$recent = array_slice($allReceipts, 0, 5);
$logs = $pdo->query('SELECT * FROM activity_logs ORDER BY id DESC LIMIT 5')->fetchAll();

$pageTitle = 'Dashboard';
ob_start();
?>
<div class="page-header">
  <div>
    <h1 class="page-title">Dashboard Warehouse Aset</h1>
    <p class="page-sub">Ringkasan penerbitan tanda terima, katalog inventaris, dan transaksi terbaru.</p>
  </div>
  <a class="btn btn-primary" href="index.php?page=receipt_form">+ Buat Tanda Terima</a>
</div>

<div class="bento-grid-top">
  <div class="bento-hero">
    <div>
      <div style="font-size:12px;color:rgba(219,234,254,0.85);font-weight:600;">Dokumen Terbit Bulan Ini</div>
      <div style="display:flex;align-items:baseline;gap:10px;margin-top:8px;">
        <span style="font-size:44px;font-weight:800;line-height:1;font-variant-numeric:tabular-nums;"><?= $monthDocs ?></span>
        <span style="font-size:12px;color:rgba(219,234,254,0.8);">dari <?= $totalDocs ?> total aktif</span>
      </div>
    </div>
    <div style="margin-top:20px;padding-top:14px;border-top:1px solid rgba(255,255,255,0.16);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
      <a href="index.php?page=receipt_form" style="background:#FFFFFF;color:#1F4EAA;padding:7px 15px;border-radius:999px;font-size:12px;font-weight:700;text-decoration:none;">+ Terbitkan Baru</a>
      <a href="index.php?page=receipts" style="color:#DBEAFE;font-size:12px;font-weight:600;text-decoration:none;">Buka Daftar &rarr;</a>
    </div>
  </div>

  <div class="bento-kpis">
    <a class="glass-card kpi-card" href="index.php?page=receipts">
      <div class="kpi-label">Total Terbit</div>
      <div>
        <div class="kpi-val" style="color:#3B82F6;"><?= $totalDocs ?></div>
        <div style="font-size:11.5px;color:var(--muted);margin-top:4px;">Seluruh tanda terima</div>
      </div>
    </a>
    <a class="glass-card kpi-card" href="index.php?page=assets">
      <div class="kpi-label">Master Aset</div>
      <div>
        <div class="kpi-val"><?= $totalAssets ?></div>
        <div style="font-size:11.5px;color:var(--muted);margin-top:4px;">Katalog barang aktif</div>
      </div>
    </a>
    <a class="glass-card kpi-card" href="index.php?page=employees">
      <div class="kpi-label">Penerima &amp; Site</div>
      <div>
        <div class="kpi-val" style="color:#8B5CF6;"><?= $totalEmployees ?></div>
        <div style="font-size:11.5px;color:var(--muted);margin-top:4px;">Daftar penerima aktif</div>
      </div>
    </a>
  </div>
</div>

<div class="form-grid" style="grid-template-columns:repeat(auto-fit, minmax(290px, 1fr));margin-bottom:20px;">
  <div class="glass-card">
    <div class="section-title">Tren Tanda Terima 6 Bulan Terakhir</div>
    <svg viewBox="0 0 600 185" style="width:100%;height:185px;">
      <?php foreach ($months as $idx => $m):
        $x = 40 + $idx * 90;
        $h = max(6, (int)round(($m['count'] / $maxVal) * 115));
      ?>
        <rect x="<?= $x ?>" y="<?= 145 - $h ?>" width="36" height="<?= $h ?>" rx="8" fill="#1F4EAA"/>
        <text x="<?= $x + 18 ?>" y="<?= 138 - $h ?>" fill="currentColor" font-size="11" font-weight="700" text-anchor="middle"><?= $m['count'] ?></text>
        <text x="<?= $x + 18 ?>" y="170" fill="#94A3B8" font-size="11" text-anchor="middle"><?= e($m['label']) ?></text>
      <?php endforeach; ?>
    </svg>
  </div>

  <div class="glass-card">
    <div class="section-title">Aktivitas Terbaru</div>
    <?php foreach ($logs as $log): ?>
      <div style="border-bottom:1px solid var(--border);padding:8px 0;font-size:12.5px;">
        <div style="font-weight:700;"><?= e($log['action']) ?></div>
        <div style="color:var(--muted);"><?= e($log['detail']) ?></div>
        <div style="font-size:11px;color:var(--muted);margin-top:2px;"><?= e(formatDateTimeID($log['created_at'])) ?></div>
      </div>
    <?php endforeach; ?>
  </div>
</div>

<div class="glass-card" style="overflow-x:auto;">
  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
    <div class="section-title" style="margin:0;">5 Tanda Terima Terakhir (Klik baris untuk detail &amp; aksi)</div>
    <a href="index.php?page=receipts" style="font-size:12.5px;color:#3B82F6;text-decoration:none;font-weight:600;">Lihat semua &rarr;</a>
  </div>
  <table class="data-table">
    <thead>
      <tr>
        <th>Nomor Dokumen</th>
        <th>Tanggal</th>
        <th>Yang Menyerahkan</th>
        <th>Yang Menerima</th>
        <th>Item</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody>
      <?php foreach ($recent as $r):
        $r['handover_date_id'] = formatDateID($r['handover_date']);
        $payloadJson = htmlspecialchars(json_encode($r, JSON_UNESCAPED_UNICODE), ENT_QUOTES, 'UTF-8');
        $cls = $r['status'] === 'Diterbitkan' ? 'status-diterbitkan' : ($r['status'] === 'Dibatalkan' ? 'status-dibatalkan' : 'status-draft');
      ?>
        <tr class="clickable-row" onclick='openReceiptDetail(<?= $payloadJson ?>)'>
          <td class="mono" style="font-weight:700;color:#3B82F6;"><?= e($r['document_number']) ?></td>
          <td><?= e($r['handover_date_id']) ?></td>
          <td><?= e($r['handover_by_name']) ?></td>
          <td><strong><?= e($r['receiver_name']) ?></strong></td>
          <td><?= (int)$r['item_count'] ?> item</td>
          <td class="<?= $cls ?>"><?= e($r['status']) ?></td>
        </tr>
      <?php endforeach; ?>
    </tbody>
  </table>
</div>
<?php
require __DIR__ . '/../views/receipt_detail_modal.php';
$content = ob_get_clean();
require __DIR__ . '/../views/layout.php';
