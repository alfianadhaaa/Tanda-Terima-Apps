<?php
// Partial Modal Detail & Aksi Tanda Terima (Dibuka saat klik 1x pada baris tabel)
declare(strict_types=1);
?>
<div id="receiptDetailModal" class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="rdModalNumber">
  <div class="modal-panel">
    <div class="modal-header">
      <div>
        <div class="mono" id="rdModalNumber" style="font-size:18px;font-weight:800;color:var(--text-strong);">-</div>
        <div id="rdModalMeta" style="font-size:12.5px;color:var(--muted);margin-top:3px;">-</div>
      </div>
      <button type="button" class="btn btn-ghost btn-sm" onclick="closeReceiptDetail()">Tutup</button>
    </div>

    <div class="modal-body">
      <div style="display:grid;grid-template-columns:1fr auto;gap:18px;align-items:start;margin-bottom:18px;">
        <div class="form-grid" style="margin:0;">
          <div class="glass-card" style="padding:14px;">
            <div class="section-title">Yang Menyerahkan</div>
            <div id="rdSenderName" style="font-weight:700;font-size:14px;">-</div>
            <div id="rdSenderMeta" style="font-size:12.5px;color:var(--muted);margin-top:3px;">-</div>
          </div>
          <div class="glass-card" style="padding:14px;">
            <div class="section-title">Yang Menerima</div>
            <div id="rdReceiverName" style="font-weight:700;font-size:14px;">-</div>
            <div id="rdReceiverMeta" style="font-size:12.5px;color:var(--muted);margin-top:3px;">-</div>
          </div>
        </div>
        <div style="background:#FFFFFF;padding:8px;border-radius:12px;border:1px solid var(--border);text-align:center;">
          <div id="rdQrContainer"></div>
          <div style="font-size:9px;color:#475569;margin-top:4px;font-weight:700;">QR Detail Barang</div>
        </div>
      </div>

      <div id="rdInfoLine" style="font-size:13px;color:var(--muted);margin-bottom:14px;"></div>

      <div style="overflow-x:auto;">
        <table class="data-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Kode / Seri</th>
              <th>Nama Barang</th>
              <th>Jml</th>
              <th>Kondisi</th>
              <th>Kelengkapan</th>
            </tr>
          </thead>
          <tbody id="rdItemsBody"></tbody>
        </table>
      </div>

      <div id="rdNotesBox" style="margin-top:14px;font-size:12.5px;color:var(--muted);display:none;"></div>
    </div>

    <div class="modal-footer">
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
        <form id="rdDeleteForm" method="post" action="index.php?page=receipts" style="display:inline;">
          <?= Security::csrfField() ?>
          <input type="hidden" name="action" value="delete">
          <input type="hidden" name="id" id="rdDeleteId" value="">
          <button type="button" id="rdDeleteTrigger" class="btn btn-danger btn-sm" onclick="showInlineDeleteConfirm()">Hapus / Batalkan</button>
          <span id="rdDeleteConfirmBox" style="display:none;align-items:center;gap:6px;">
            <span style="font-size:12px;color:#EF4444;font-weight:600;">Yakin hapus dokumen ini?</span>
            <button type="submit" class="btn btn-danger btn-sm">Ya, Hapus</button>
            <button type="button" class="btn btn-ghost btn-sm" onclick="hideInlineDeleteConfirm()">Batal</button>
          </span>
        </form>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <a id="rdDupLink" class="btn btn-ghost btn-sm" href="#">Duplikat</a>
        <a id="rdEditLink" class="btn btn-ghost btn-sm" href="#">Ubah</a>
        <a id="rdPrintLink" class="btn btn-primary btn-sm" href="#" target="_blank">Cetak / Simpan PDF</a>
      </div>
    </div>
  </div>
</div>

<script src="assets/js/qrcode-local.js"></script>
<script>
(function () {
  function escHtml(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function buildQrText(r) {
    var items = Array.isArray(r.items) ? r.items : [];
    var lines = [
      'No: ' + (r.document_number || '-'),
      'Tgl: ' + (r.handover_date_id || r.handover_date || '-'),
      'Dari: ' + (r.handover_by_name || '-'),
      'Ke: ' + (r.receiver_name || '-') + (r.receiver_nik ? ' (' + r.receiver_nik + ')' : ''),
      'Barang (' + items.length + '):'
    ];
    items.forEach(function (it, idx) {
      var codePart = it.asset_code ? '[' + it.asset_code + '] ' : '';
      var snPart = it.serial_number ? ' SN:' + it.serial_number : '';
      lines.push((idx + 1) + '. ' + codePart + (it.asset_name || '-') + ' x' + (it.quantity || 1) + ' (' + (it.condition_out || 'Baik') + ')' + snPart);
    });
    return lines.join('\n');
  }

  window.openReceiptDetail = function (receipt) {
    if (!receipt) return;
    document.getElementById('rdModalNumber').textContent = receipt.document_number || '-';
    document.getElementById('rdModalMeta').textContent =
      'Tanggal: ' + (receipt.handover_date_id || receipt.handover_date || '-') + '  •  Status: ' + (receipt.status || '-');

    document.getElementById('rdSenderName').textContent = receipt.handover_by_name || '-';
    document.getElementById('rdSenderMeta').textContent =
      [receipt.handover_by_position, receipt.handover_by_department].filter(Boolean).join(' • ') || '-';

    document.getElementById('rdReceiverName').textContent = receipt.receiver_name || '-';
    document.getElementById('rdReceiverMeta').textContent =
      [receipt.receiver_nik, receipt.receiver_position, receipt.receiver_department, receipt.receiver_contact].filter(Boolean).join(' • ') || '-';

    var infoParts = [];
    if (receipt.location) infoParts.push('Lokasi: ' + receipt.location);
    if (receipt.purpose) infoParts.push('Keperluan: ' + receipt.purpose);
    document.getElementById('rdInfoLine').textContent = infoParts.join('   |   ');

    var notesBox = document.getElementById('rdNotesBox');
    if (receipt.notes) {
      notesBox.style.display = 'block';
      notesBox.innerHTML = '<strong>Catatan Tambahan:</strong> ' + escHtml(receipt.notes);
    } else {
      notesBox.style.display = 'none';
    }

    var tbody = document.getElementById('rdItemsBody');
    var items = Array.isArray(receipt.items) ? receipt.items : [];
    tbody.innerHTML = items.map(function (it, idx) {
      var codeSn = [it.asset_code, it.serial_number ? 'SN: ' + it.serial_number : ''].filter(Boolean).join(' / ') || '-';
      return '<tr>' +
        '<td>' + (idx + 1) + '</td>' +
        '<td class="mono" style="font-size:12px;">' + escHtml(codeSn) + '</td>' +
        '<td><strong>' + escHtml(it.asset_name) + '</strong>' + (it.brand ? '<div style="font-size:11.5px;color:var(--muted);">' + escHtml(it.brand) + '</div>' : '') + '</td>' +
        '<td>' + escHtml(it.quantity || 1) + '</td>' +
        '<td>' + escHtml(it.condition_out || 'Baik') + '</td>' +
        '<td>' + escHtml(it.accessories || '-') + '</td>' +
      '</tr>';
    }).join('');

    document.getElementById('rdPrintLink').href = 'index.php?page=print_receipt&id=' + receipt.id;
    document.getElementById('rdEditLink').href = 'index.php?page=receipt_form&edit=' + receipt.id;
    document.getElementById('rdDupLink').href = 'index.php?page=receipt_form&duplicate=' + receipt.id;
    document.getElementById('rdDeleteId').value = receipt.id;
    window.hideInlineDeleteConfirm();

    if (window.renderLocalQrSvg) {
      window.renderLocalQrSvg(document.getElementById('rdQrContainer'), buildQrText(receipt), 116);
    }

    document.getElementById('receiptDetailModal').classList.add('open');
  };

  window.closeReceiptDetail = function () {
    document.getElementById('receiptDetailModal').classList.remove('open');
  };

  window.showInlineDeleteConfirm = function () {
    document.getElementById('rdDeleteTrigger').style.display = 'none';
    document.getElementById('rdDeleteConfirmBox').style.display = 'inline-flex';
  };

  window.hideInlineDeleteConfirm = function () {
    document.getElementById('rdDeleteTrigger').style.display = 'inline-flex';
    document.getElementById('rdDeleteConfirmBox').style.display = 'none';
  };

  document.getElementById('receiptDetailModal').addEventListener('click', function (ev) {
    if (ev.target === this) window.closeReceiptDetail();
  });
})();
</script>
