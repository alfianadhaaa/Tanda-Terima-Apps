<?php
// Halaman Cetak Formal Tanda Terima Warehouse Aset (Berlatar Putih, Hemat Tinta, QR Detail Barang)
declare(strict_types=1);

$id = (int)($_GET['id'] ?? 0);
$receipt = ReceiptModel::find($id);
if (!$receipt) {
    setFlash('error', 'Dokumen tidak ditemukan.');
    redirect('index.php?page=receipts');
}
if (($_GET['printed'] ?? '') === '1') {
    ReceiptModel::incrementPrintCount($id);
    $receipt['print_count'] = (int)$receipt['print_count'] + 1;
}

$settings = SettingModel::all();
$paper = ($_GET['paper'] ?? 'a4') === 'a5' ? 'a5' : 'a4';
$orient = ($_GET['orient'] ?? 'portrait') === 'landscape' ? 'landscape' : 'portrait';
$logoUrl = $settings['logo_url'] ?? 'assets/img/logo.png';
$docTitle = $settings['document_title'] ?? 'TANDA TERIMA WAREHOUSE ASET';
$defaultNotes = $settings['document_notes']
    ?? "1. Barang yang diberikan dalam kondisi baik.\n2. Wajib menjaga barang dalam kondisi baik selama menggunakan barang tersebut.\n3. Kerusakan atau kehilangan menjadi tanggung jawab penerima barang.\n4. Barang tersebut merupakan inventaris PT Bumame Cahaya Medika.";
$notesLines = array_values(array_filter(array_map('trim', preg_split('/\r\n|\r|\n/', $defaultNotes) ?: [])));
$qrPayload = buildReceiptQrPayload($receipt);
?>
<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title><?= e($receipt['document_number']) ?> — Cetak <?= e($docTitle) ?></title>
  <link rel="stylesheet" href="assets/css/app.css">
  <style>
    @page { size: <?= strtoupper($paper) . ' ' . $orient ?>; margin: <?= $paper === 'a5' ? '7mm' : '9mm' ?>; }
  </style>
</head>
<body style="background:#1E293B;color:#0F172A;">
  <div class="print-toolbar no-print">
    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
      <a class="btn btn-ghost btn-sm" style="color:#FFFFFF;border-color:rgba(255,255,255,0.25);" href="index.php?page=receipts">&larr; Kembali</a>
      <strong class="mono"><?= e($receipt['document_number']) ?></strong>
    </div>
    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
      <a class="btn btn-sm <?= $paper==='a4'?'btn-primary':'btn-ghost' ?>" style="<?= $paper!=='a4'?'color:#fff;':'' ?>" href="index.php?page=print_receipt&id=<?= $id ?>&paper=a4&orient=<?= $orient ?>">A4</a>
      <a class="btn btn-sm <?= $paper==='a5'?'btn-primary':'btn-ghost' ?>" style="<?= $paper!=='a5'?'color:#fff;':'' ?>" href="index.php?page=print_receipt&id=<?= $id ?>&paper=a5&orient=<?= $orient ?>">A5</a>
      <a class="btn btn-sm <?= $orient==='portrait'?'btn-primary':'btn-ghost' ?>" style="<?= $orient!=='portrait'?'color:#fff;':'' ?>" href="index.php?page=print_receipt&id=<?= $id ?>&paper=<?= $paper ?>&orient=portrait">Potret</a>
      <a class="btn btn-sm <?= $orient==='landscape'?'btn-primary':'btn-ghost' ?>" style="<?= $orient!=='landscape'?'color:#fff;':'' ?>" href="index.php?page=print_receipt&id=<?= $id ?>&paper=<?= $paper ?>&orient=landscape">Lanskap</a>
      <button class="btn btn-primary btn-sm" onclick="window.print()">Cetak / Simpan PDF</button>
    </div>
  </div>

  <div class="paper-sheet <?= $paper ?> <?= $orient ?>">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #1F4EAA;padding-bottom:8px;margin-bottom:9px;">
      <div>
        <img src="<?= e($logoUrl) ?>" alt="Logo" style="height:24px;margin-bottom:4px;display:block;">
        <div style="font-weight:700;font-size:11px;"><?= e($settings['company_name'] ?? 'PT Bumame Cahaya Medika') ?></div>
        <div style="color:#475569;font-size:8.5px;line-height:1.25;max-width:340px;"><?= e($settings['company_address'] ?? '') ?></div>
      </div>
      <div style="display:flex;align-items:flex-start;gap:10px;text-align:right;">
        <div>
          <div style="font-size:12px;font-weight:800;color:#1F4EAA;letter-spacing:0.03em;"><?= e($docTitle) ?></div>
          <div class="mono" style="font-size:10px;font-weight:700;margin-top:2px;"><?= e($receipt['document_number']) ?></div>
          <div style="font-size:9px;color:#475569;margin-top:1px;">Tanggal: <strong><?= e(formatDateID($receipt['handover_date'])) ?></strong></div>
          <div style="font-size:8.5px;color:#64748B;">Status: <?= e($receipt['status']) ?> • Cetak ke-<?= (int)$receipt['print_count'] ?></div>
        </div>
        <div id="qrBox" style="border:1px solid #CBD5E1;padding:2px;background:#fff;" title="Scan untuk melihat nomor dokumen & rincian barang"></div>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
      <div style="border:1px solid #CBD5E1;padding:6px 8px;">
        <div style="font-size:8.5px;text-transform:uppercase;color:#1F4EAA;font-weight:700;margin-bottom:4px;">Yang Menyerahkan</div>
        <?php $senderManual = !empty($receipt['handover_manual_print']) || empty($receipt['handover_by_name']); ?>
        <?php if ($senderManual): ?>
          <div style="display:flex;flex-direction:column;gap:4px;font-size:9px;color:#475569;">
            <div style="display:flex;align-items:flex-end;gap:5px;"><span style="width:44px;">Nama</span><span>:</span><span style="flex:1;border-bottom:1px dotted #64748B;height:11px;"></span></div>
            <div style="display:flex;align-items:flex-end;gap:5px;"><span style="width:44px;">Jabatan</span><span>:</span><span style="flex:1;border-bottom:1px dotted #64748B;height:11px;"></span></div>
            <div style="display:flex;align-items:flex-end;gap:5px;"><span style="width:44px;">Site</span><span>:</span><span style="flex:1;border-bottom:1px dotted #64748B;height:11px;"></span></div>
          </div>
        <?php else: ?>
          <div style="font-size:9.5px;"><strong><?= e($receipt['handover_by_name']) ?></strong></div>
          <div style="color:#475569;font-size:9px;"><?= e(trim(($receipt['handover_by_position'] ?? '') . ' — ' . ($receipt['handover_by_department'] ?? ''), ' —')) ?></div>
        <?php endif; ?>
      </div>
      <div style="border:1px solid #CBD5E1;padding:6px 8px;">
        <div style="font-size:8.5px;text-transform:uppercase;color:#1F4EAA;font-weight:700;margin-bottom:4px;">Yang Menerima</div>
        <?php $recManual = !empty($receipt['receiver_manual_print']) || empty($receipt['receiver_name']); ?>
        <?php if ($recManual): ?>
          <div style="display:flex;flex-direction:column;gap:4px;font-size:9px;color:#475569;">
            <div style="display:flex;align-items:flex-end;gap:5px;"><span style="width:44px;">Nama</span><span>:</span><span style="flex:1;border-bottom:1px dotted #64748B;height:11px;"></span></div>
            <div style="display:flex;align-items:flex-end;gap:5px;"><span style="width:44px;">Site</span><span>:</span><span style="flex:1;border-bottom:1px dotted #64748B;height:11px;"></span></div>
            <div style="display:flex;align-items:flex-end;gap:5px;"><span style="width:44px;">Kontak</span><span>:</span><span style="flex:1;border-bottom:1px dotted #64748B;height:11px;"></span></div>
          </div>
        <?php else: ?>
          <div style="font-size:9.5px;"><strong><?= e($receipt['receiver_name']) ?></strong> <?= $receipt['receiver_nik'] ? '(NIK: ' . e($receipt['receiver_nik']) . ')' : '' ?></div>
          <div style="color:#475569;font-size:9px;"><?= e(trim(($receipt['receiver_position'] ?? '') . ' — ' . ($receipt['receiver_department'] ?? ''), ' —')) ?></div>
          <?php if (!empty($receipt['receiver_contact'])): ?>
            <div style="color:#475569;font-size:9px;">Kontak: <?= e($receipt['receiver_contact']) ?></div>
          <?php endif; ?>
        <?php endif; ?>
      </div>
    </div>

    <div style="background:#F8FAFC;border:1px solid #E2E8F0;padding:4px 8px;margin-bottom:7px;font-size:9px;">
      <strong>Penempatan / Lokasi:</strong> <?= e($receipt['location'] ?: '-') ?>
      &nbsp;&nbsp;|&nbsp;&nbsp;
      <strong>Keperluan:</strong> <?= e($receipt['purpose'] ?: '-') ?>
    </div>

    <table>
      <thead>
        <tr>
          <th style="width:26px;text-align:center;">No</th>
          <th>Nama Barang</th>
          <th>Merek</th>
          <th style="width:36px;text-align:center;">Jml</th>
          <th style="width:68px;">Kondisi</th>
          <th>Kelengkapan & Ket.</th>
        </tr>
      </thead>
      <tbody>
        <?php foreach ($receipt['items'] as $idx => $it): ?>
          <tr>
            <td style="text-align:center;"><?= $idx + 1 ?></td>
            <td style="font-weight:600;"><?= e($it['asset_name']) ?></td>
            <td><?= e($it['brand'] ?: '-') ?></td>
            <td style="text-align:center;font-weight:700;"><?= (int)$it['quantity'] ?></td>
            <td><?= e($it['condition_out']) ?></td>
            <td><?= e($it['accessories'] ?: '-') ?><?= $it['notes'] ? ' — ' . e($it['notes']) : '' ?></td>
          </tr>
        <?php endforeach; ?>
      </tbody>
    </table>

    <div style="border:1px solid #CBD5E1;padding:6px 9px;margin-top:8px;font-size:8.5px;line-height:1.35;background:#FFFFFF;">
      <div style="font-weight:700;margin-bottom:2px;">Catatan :</div>
      <?php foreach ($notesLines as $line): ?>
        <div><?= e($line) ?></div>
      <?php endforeach; ?>
      <?php if (!empty($receipt['notes'])): ?>
        <div style="margin-top:4px;padding-top:4px;border-top:1px dashed #CBD5E1;"><strong>Keterangan Tambahan:</strong> <?= e($receipt['notes']) ?></div>
      <?php endif; ?>
    </div>

    <div style="display:grid;grid-template-columns:repeat(<?= !empty($receipt['show_mengetahui']) ? 3 : 2 ?>, 1fr);gap:14px;margin-top:14px;text-align:center;font-size:9px;">
      <?php
      $roles = ['penyerah' => 'Yang Menyerahkan,', 'penerima' => 'Yang Menerima,'];
      if (!empty($receipt['show_mengetahui'])) {
          $roles['mengetahui'] = 'Mengetahui,';
      }
      foreach ($roles as $role => $heading):
          $sig = $receipt['signatures'][$role] ?? [];
          $isManualRole = ($role === 'penyerah' && $senderManual) || ($role === 'penerima' && $recManual);
          $name = $isManualRole ? '' : ($sig['signer_name'] ?: ($role === 'penyerah' ? $receipt['handover_by_name'] : ($role === 'penerima' ? $receipt['receiver_name'] : '')));
          $pos = $isManualRole ? '' : ($sig['signer_position'] ?: ($role === 'penyerah' ? $receipt['handover_by_position'] : ($role === 'penerima' ? $receipt['receiver_position'] : '')));
      ?>
        <div>
          <div><?= $heading ?></div>
          <div style="height:46px;display:flex;align-items:center;justify-content:center;margin:4px 0;">
            <?php if (!$isManualRole && ($sig['mode'] ?? '') === 'digital' && !empty($sig['signature_data'])): ?>
              <img src="<?= e($sig['signature_data']) ?>" alt="TTD" style="max-height:42px;">
            <?php endif; ?>
          </div>
          <?php if ($isManualRole): ?>
            <div style="border-bottom:1px dotted #334155;margin:0 auto;max-width:140px;height:6px;"></div>
          <?php else: ?>
            <div style="border-top:1px solid #0F172A;padding-top:3px;font-weight:700;"><?= e($name) ?></div>
            <div style="font-size:8.5px;color:#475569;"><?= e($pos) ?></div>
          <?php endif; ?>
        </div>
      <?php endforeach; ?>
    </div>

    <div class="paper-footer" style="<?= $paper === 'a4' ? 'margin-top:auto;padding-top:18px;' : 'margin-top:12px;' ?>">
      <div style="font-size:8px;color:#64748B;text-align:center;border-top:1px dashed #CBD5E1;padding-top:5px;">
        QR Code pada dokumen ini memuat rincian barang resmi yang dicetak secara lokal.
      </div>
    </div>
  </div>

  <script src="assets/js/qrcode-local.js"></script>
  <script>
    renderLocalQrSvg(document.getElementById('qrBox'), <?= json_encode($qrPayload, JSON_UNESCAPED_UNICODE) ?>, <?= $paper === 'a5' ? 62 : 76 ?>);
  </script>
</body>
</html>
