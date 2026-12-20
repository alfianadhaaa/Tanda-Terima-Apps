<?php
// Form Buat / Ubah / Duplikat Tanda Terima (Opsi Tulis Manual di Cetak + Dropdown Lokasi 5 Site + Popup Validasi)
declare(strict_types=1);

$settings = SettingModel::all();
$employees = MasterModel::employees();
$assets = MasterModel::assets();
$categories = MasterModel::categories();
$siteOptions = MasterModel::siteOptions();

$editId = isset($_GET['edit']) ? (int)$_GET['edit'] : 0;
$dupId = isset($_GET['duplicate']) ? (int)$_GET['duplicate'] : 0;
$sourceReceipt = null;
if ($editId > 0) {
    $sourceReceipt = ReceiptModel::find($editId);
} elseif ($dupId > 0) {
    $sourceReceipt = ReceiptModel::find($dupId);
}

$error = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    Security::verifyCsrf();
    try {
        $postEditId = (int)($_POST['edit_id'] ?? 0);
        $handoverManual = !empty($_POST['handover_manual_print']);
        $receiverManual = !empty($_POST['receiver_manual_print']);

        $names = $_POST['item_name'] ?? [];
        $items = [];
        foreach ($names as $idx => $nm) {
            if (trim((string)$nm) === '') continue;
            $items[] = [
                'asset_id' => $_POST['item_asset_id'][$idx] ?? '',
                'asset_code' => $_POST['item_code'][$idx] ?? '',
                'asset_name' => $nm,
                'category' => $_POST['item_category'][$idx] ?? '',
                'brand' => $_POST['item_brand'][$idx] ?? '',
                'serial_number' => $_POST['item_serial'][$idx] ?? '',
                'quantity' => $_POST['item_qty'][$idx] ?? 1,
                'condition_out' => $_POST['item_condition'][$idx] ?? 'Baik',
                'accessories' => $_POST['item_accessories'][$idx] ?? '',
                'notes' => $_POST['item_notes'][$idx] ?? '',
                'photo_path' => null,
            ];
        }
        if (empty($items)) {
            throw new RuntimeException('Minimal harus ada 1 baris barang dengan nama barang yang terisi.');
        }

        $signatures = [
            'penyerah' => [
                'mode' => $handoverManual ? 'basah' : ($_POST['sig_mode_penyerah'] ?? 'basah'),
                'signer_name' => $handoverManual ? '' : ($_POST['handover_by_name'] ?? ''),
                'signer_position' => $handoverManual ? '' : ($_POST['handover_by_position'] ?? ''),
                'signature_data' => $handoverManual ? '' : ($_POST['sig_data_penyerah'] ?? ''),
            ],
            'penerima' => [
                'mode' => $receiverManual ? 'basah' : ($_POST['sig_mode_penerima'] ?? 'basah'),
                'signer_name' => $receiverManual ? '' : ($_POST['receiver_name'] ?? ''),
                'signer_position' => $receiverManual ? '' : ($_POST['receiver_position'] ?? ''),
                'signature_data' => $receiverManual ? '' : ($_POST['sig_data_penerima'] ?? ''),
            ],
            'mengetahui' => [
                'mode' => $_POST['sig_mode_mengetahui'] ?? 'basah',
                'signer_name' => $_POST['mengetahui_name'] ?? '',
                'signer_position' => $_POST['mengetahui_position'] ?? '',
                'signature_data' => $_POST['sig_data_mengetahui'] ?? '',
            ],
        ];

        $data = [
            'handover_date' => $_POST['handover_date'] ?: date('Y-m-d'),
            'handover_manual_print' => $handoverManual,
            'handover_by_name' => $handoverManual ? '' : ($_POST['handover_by_name'] ?? ''),
            'handover_by_position' => $handoverManual ? '' : ($_POST['handover_by_position'] ?? ''),
            'handover_by_department' => $handoverManual ? '' : ($_POST['handover_by_department'] ?? ''),
            'receiver_manual_print' => $receiverManual,
            'receiver_id' => $receiverManual ? null : ($_POST['receiver_id'] ?? null),
            'receiver_name' => $receiverManual ? '' : ($_POST['receiver_name'] ?? ''),
            'receiver_nik' => $receiverManual ? '' : ($_POST['receiver_nik'] ?? ''),
            'receiver_position' => $receiverManual ? '' : ($_POST['receiver_position'] ?? ''),
            'receiver_department' => $receiverManual ? '' : ($_POST['receiver_department'] ?? ''),
            'receiver_contact' => $receiverManual ? '' : ($_POST['receiver_contact'] ?? ''),
            'location' => $_POST['location'] ?? '',
            'purpose' => $_POST['purpose'] ?? '',
            'notes' => $_POST['notes'] ?? '',
            'show_mengetahui' => !empty($_POST['show_mengetahui']),
            'is_draft' => ($_POST['submit_mode'] ?? '') === 'draft',
        ];

        if ($postEditId > 0) {
            ReceiptModel::update($postEditId, $data, $items, $signatures);
            setFlash('success', 'Dokumen tanda terima berhasil diperbarui.');
            redirect('index.php?page=print_receipt&id=' . $postEditId);
        } else {
            $newId = ReceiptModel::create($data, $items, $signatures);
            setFlash('success', 'Dokumen tanda terima berhasil disimpan.');
            redirect('index.php?page=print_receipt&id=' . $newId);
        }
    } catch (Throwable $e) {
        $error = $e->getMessage();
    }
}

$val = function (string $key, string $fallback = '') use ($sourceReceipt): string {
    return (string)($_POST[$key] ?? $sourceReceipt[$key] ?? $fallback);
};
$isSenderManual = !empty($_POST['handover_manual_print']) || !empty($sourceReceipt['handover_manual_print']);
$isRecManual = !empty($_POST['receiver_manual_print']) || !empty($sourceReceipt['receiver_manual_print']);
$curLoc = $val('location');

$pageTitle = $editId > 0 ? 'Ubah Tanda Terima' : ($dupId > 0 ? 'Duplikat Tanda Terima' : 'Buat Tanda Terima');
ob_start();
?>
<div class="page-header">
  <div>
    <h1 class="page-title"><?= e($pageTitle) ?></h1>
    <p class="page-sub">Pilih "Tulis Manual di Cetak" bila nama pihak ingin diisi dengan pulpen pada hasil print.</p>
  </div>
  <a class="btn btn-ghost" href="index.php?page=receipts">Kembali</a>
</div>

<form id="receiptForm" method="post" onsubmit="return validateReceiptForm(this)" novalidate>
  <?= Security::csrfField() ?>
  <input type="hidden" name="edit_id" value="<?= $editId > 0 ? $editId : 0 ?>">

  <div class="glass-card" style="margin-bottom:18px;">
    <div class="section-title">1. Tanggal &amp; Lokasi Penempatan</div>
    <div class="form-grid">
      <div class="form-group">
        <label class="form-label">Nomor Dokumen</label>
        <input class="form-control mono" value="<?= $editId > 0 && $sourceReceipt ? e($sourceReceipt['document_number']) : 'Otomatis saat disimpan' ?>" disabled>
      </div>
      <div class="form-group">
        <label class="form-label">Tanggal Serah Terima *</label>
        <input class="form-control" type="date" name="handover_date" value="<?= e($val('handover_date', date('Y-m-d'))) ?>">
      </div>
      <div class="form-group">
        <label class="form-label">Lokasi / Unit Penempatan</label>
        <select class="form-control" name="location">
          <option value="">-- Pilih Lokasi / Site --</option>
          <?php foreach ($siteOptions as $s): ?>
            <option value="<?= e($s) ?>" <?= $curLoc === $s ? 'selected' : '' ?>><?= e($s) ?></option>
          <?php endforeach; ?>
          <?php if ($curLoc !== '' && !in_array($curLoc, $siteOptions, true)): ?>
            <option value="<?= e($curLoc) ?>" selected><?= e($curLoc) ?></option>
          <?php endif; ?>
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Keperluan (Opsional)</label>
        <input class="form-control" name="purpose" value="<?= e($val('purpose')) ?>" placeholder="Contoh: Operasional klinik">
      </div>
    </div>
  </div>

  <div class="form-grid" style="margin-bottom:18px;">
    <!-- Yang Menyerahkan -->
    <div class="glass-card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px;flex-wrap:wrap;">
        <div class="section-title" style="margin:0;">2A. Yang Menyerahkan</div>
        <label style="display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:600;color:#3B82F6;cursor:pointer;">
          <input type="checkbox" id="chkSenderManual" name="handover_manual_print" value="1" <?= $isSenderManual ? 'checked' : '' ?> onchange="toggleManualBox('sender', this.checked)">
          Tulis Manual di Cetak
        </label>
      </div>
      <div id="senderManualNote" style="display:<?= $isSenderManual ? 'block' : 'none' ?>;border:1px dashed rgba(59,130,246,0.5);border-radius:10px;padding:12px;font-size:12.5px;color:var(--muted);">
        Kolom Nama, Jabatan, Site, dan Tanda Tangan <strong>Yang Menyerahkan</strong> akan dikosongkan dengan garis titik-titik rapi pada hasil cetak.
      </div>
      <div id="senderFields" style="display:<?= $isSenderManual ? 'none' : 'block' ?>;">
        <div class="form-group">
          <label class="form-label">Ambil Cepat dari Master (Opsional)</label>
          <select id="quickSender" class="form-control" data-search="1">
            <option value="">-- Pilih dari sistem --</option>
            <?php foreach ($employees as $emp): ?>
              <option value="<?= $emp['id'] ?>" data-name="<?= e($emp['name']) ?>" data-pos="<?= e($emp['position']) ?>" data-dept="<?= e($emp['department']) ?>">
                <?= e($emp['name']) ?><?= $emp['department'] ? ' (' . e($emp['department']) . ')' : '' ?>
              </option>
            <?php endforeach; ?>
          </select>
        </div>
        <div class="form-group"><label class="form-label">Nama Lengkap *</label><input id="senderName" class="form-control" name="handover_by_name" value="<?= e($val('handover_by_name', '')) ?>" placeholder="Ketik nama yang menyerahkan"></div>
        <div class="form-grid">
          <div class="form-group"><label class="form-label">Jabatan</label><input id="senderPos" class="form-control" name="handover_by_position" value="<?= e($val('handover_by_position', '')) ?>"></div>
          <div class="form-group">
            <label class="form-label">Site</label>
            <select id="senderDept" class="form-control" name="handover_by_department">
              <option value="">-- Pilih Site --</option>
              <?php foreach ($siteOptions as $s): ?>
                <option value="<?= e($s) ?>" <?= $val('handover_by_department') === $s ? 'selected' : '' ?>><?= e($s) ?></option>
              <?php endforeach; ?>
            </select>
          </div>
        </div>
      </div>
    </div>

    <!-- Yang Menerima -->
    <div class="glass-card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px;flex-wrap:wrap;">
        <div class="section-title" style="margin:0;">2B. Yang Menerima</div>
        <label style="display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:600;color:#3B82F6;cursor:pointer;">
          <input type="checkbox" id="chkRecManual" name="receiver_manual_print" value="1" <?= $isRecManual ? 'checked' : '' ?> onchange="toggleManualBox('rec', this.checked)">
          Tulis Manual di Cetak
        </label>
      </div>
      <div id="recManualNote" style="display:<?= $isRecManual ? 'block' : 'none' ?>;border:1px dashed rgba(59,130,246,0.5);border-radius:10px;padding:12px;font-size:12.5px;color:var(--muted);">
        Kolom Nama, Site, Kontak, dan Tanda Tangan <strong>Yang Menerima</strong> akan dikosongkan dengan garis titik-titik rapi pada hasil cetak.
      </div>
      <div id="recFields" style="display:<?= $isRecManual ? 'none' : 'block' ?>;">
        <input type="hidden" name="receiver_id" id="receiverId" value="<?= e($val('receiver_id')) ?>">
        <div class="form-group">
          <label class="form-label">Ambil Cepat dari Master Penerima (Opsional)</label>
          <select id="quickReceiver" class="form-control" data-search="1">
            <option value="">-- Pilih dari sistem --</option>
            <?php foreach ($employees as $emp): ?>
              <option value="<?= $emp['id'] ?>" data-nik="<?= e($emp['nik']) ?>" data-name="<?= e($emp['name']) ?>" data-pos="<?= e($emp['position']) ?>" data-dept="<?= e($emp['department']) ?>" data-contact="<?= e($emp['contact']) ?>">
                <?= e($emp['name']) ?><?= $emp['department'] ? ' (' . e($emp['department']) . ')' : '' ?>
              </option>
            <?php endforeach; ?>
          </select>
        </div>
        <div class="form-group"><label class="form-label">Nama Lengkap *</label><input id="recName" class="form-control" name="receiver_name" value="<?= e($val('receiver_name')) ?>" placeholder="Ketik nama yang menerima"></div>
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Site</label>
            <select id="recDept" class="form-control" name="receiver_department">
              <option value="">-- Pilih Site --</option>
              <?php foreach ($siteOptions as $s): ?>
                <option value="<?= e($s) ?>" <?= $val('receiver_department') === $s ? 'selected' : '' ?>><?= e($s) ?></option>
              <?php endforeach; ?>
            </select>
          </div>
          <div class="form-group"><label class="form-label">Kontak</label><input id="recContact" class="form-control" name="receiver_contact" value="<?= e($val('receiver_contact')) ?>" placeholder="08xx..."></div>
        </div>
      </div>
    </div>
  </div>

  <div class="glass-card" style="margin-bottom:18px;">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
      <div class="section-title" style="margin:0;">3. Daftar Barang / Aset (<?= count($assets) ?> di Master)</div>
      <button type="button" class="btn btn-ghost btn-sm" onclick="addItemRow()">+ Tambah Baris</button>
    </div>
    <div id="itemsContainer"></div>
  </div>

  <div class="glass-card" style="margin-bottom:18px;">
    <div class="section-title">4. Catatan Tambahan &amp; Mengetahui</div>
    <div class="form-group">
      <label class="form-label">Catatan Tambahan (Opsional)</label>
      <textarea class="form-control" name="notes" rows="2"><?= e($val('notes')) ?></textarea>
    </div>
    <label style="display:flex;align-items:center;gap:8px;font-size:13px;margin-bottom:12px;cursor:pointer;">
      <input type="checkbox" name="show_mengetahui" value="1" <?= (!isset($sourceReceipt['show_mengetahui']) || !empty($sourceReceipt['show_mengetahui'])) ? 'checked' : '' ?>>
      Tampilkan kolom "Mengetahui" di dokumen cetak
    </label>
    <div class="form-grid">
      <div class="form-group">
        <label class="form-label">Nama Pejabat Mengetahui</label>
        <input class="form-control" name="mengetahui_name" value="<?= e($sourceReceipt['signatures']['mengetahui']['signer_name'] ?? ($settings['default_mengetahui_name'] ?? '')) ?>">
      </div>
      <div class="form-group">
        <label class="form-label">Jabatan Mengetahui</label>
        <input class="form-control" name="mengetahui_position" value="<?= e($sourceReceipt['signatures']['mengetahui']['signer_position'] ?? ($settings['default_mengetahui_position'] ?? '')) ?>">
      </div>
    </div>
  </div>

  <div style="display:flex;gap:10px;justify-content:flex-end;">
    <button class="btn btn-ghost" type="submit" name="submit_mode" value="draft">Simpan Draft</button>
    <button class="btn btn-primary" type="submit" name="submit_mode" value="publish"><?= $editId > 0 ? 'Simpan & Cetak' : 'Terbitkan & Cetak' ?></button>
  </div>
</form>

<script>
const MASTER_ASSETS = <?= json_encode($assets, JSON_UNESCAPED_UNICODE) ?>;
const MASTER_CATEGORIES = <?= json_encode(array_map(fn($c) => $c['name'], $categories), JSON_UNESCAPED_UNICODE) ?>;
const INITIAL_ITEMS = <?= json_encode($sourceReceipt['items'] ?? [['asset_code' => '', 'asset_name' => '', 'category' => 'Alat Medis', 'brand' => '', 'serial_number' => '', 'quantity' => 1, 'condition_out' => 'Baik', 'accessories' => '', 'notes' => '']], JSON_UNESCAPED_UNICODE) ?>;

function toggleManualBox(who, checked) {
  document.getElementById(who + 'ManualNote').style.display = checked ? 'block' : 'none';
  document.getElementById(who + 'Fields').style.display = checked ? 'none' : 'block';
}

function validateReceiptForm(form) {
  var errs = [];
  if (!form.handover_date.value) errs.push('Tanggal Serah Terima wajib diisi.');
  var sMan = document.getElementById('chkSenderManual').checked;
  var rMan = document.getElementById('chkRecManual').checked;
  if (!sMan && !(form.handover_by_name.value || '').trim()) {
    errs.push('Nama Yang Menyerahkan wajib diisi, atau centang "Tulis Manual di Cetak".');
  }
  if (!rMan && !(form.receiver_name.value || '').trim()) {
    errs.push('Nama Yang Menerima wajib diisi, atau centang "Tulis Manual di Cetak".');
  }
  var nameInputs = form.querySelectorAll('input[name^="item_name["]');
  var validCount = 0;
  nameInputs.forEach(function (inp) {
    if ((inp.value || '').trim() !== '') validCount++;
  });
  if (validCount === 0) {
    errs.push('Minimal harus ada 1 baris barang dengan Nama Barang yang terisi.');
  }
  if (errs.length > 0) {
    window.ttaAlert({
      type: 'warning',
      title: 'Data Belum Lengkap',
      message: 'Mohon periksa isian berikut sebelum menyimpan tanda terima:',
      details: errs
    });
    return false;
  }
  return true;
}

<?php if ($error): ?>
document.addEventListener('DOMContentLoaded', function () {
  window.ttaAlert({ type: 'error', title: 'Gagal Menyimpan', message: <?= json_encode($error, JSON_UNESCAPED_UNICODE) ?> });
});
<?php endif; ?>

document.getElementById('quickSender').addEventListener('change', function () {
  var opt = this.options[this.selectedIndex];
  if (!opt.value) return;
  document.getElementById('senderName').value = opt.dataset.name || '';
  document.getElementById('senderPos').value = opt.dataset.pos || '';
  var dept = document.getElementById('senderDept');
  if (dept) { dept.value = opt.dataset.dept || ''; dept.dispatchEvent(new Event('change')); }
});

document.getElementById('quickReceiver').addEventListener('change', function () {
  var opt = this.options[this.selectedIndex];
  document.getElementById('receiverId').value = opt.value || '';
  if (!opt.value) return;
  document.getElementById('recName').value = opt.dataset.name || '';
  document.getElementById('recContact').value = opt.dataset.contact || '';
  var dept = document.getElementById('recDept');
  if (dept) { dept.value = opt.dataset.dept || ''; dept.dispatchEvent(new Event('change')); }
});

let rowIndex = 0;
function esc(v) { return String(v == null ? '' : v).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;'); }

function addItemRow(data = {}) {
  const idx = rowIndex++;
  const wrap = document.createElement('div');
  wrap.className = 'glass-card';
  wrap.style.marginBottom = '12px';
  wrap.style.padding = '14px';

  const assetOpts = MASTER_ASSETS.map(a => {
    const label = [a.name, a.brand || 'Tanpa merek'].filter(Boolean).join(' · ');
    const sel = data.asset_id && String(data.asset_id) === String(a.id) ? 'selected' : '';
    return `<option value="${esc(a.id)}" ${sel}>${esc(label)}</option>`;
  }).join('');

  const catList = MASTER_CATEGORIES.slice();
  if (data.category && catList.indexOf(data.category) === -1) catList.push(data.category);
  const catOpts = catList.map(c => `<option value="${esc(c)}" ${(data.category||'')===c?'selected':''}>${esc(c)}</option>`).join('');

  wrap.innerHTML = `
    <input type="hidden" name="item_asset_id[${idx}]" value="${esc(data.asset_id || '')}">
    <input type="hidden" name="item_code[${idx}]" value="${esc(data.asset_code || '')}">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;flex-wrap:wrap;">
      <strong style="font-size:12.5px;color:#3B82F6;">Item #${idx + 1}</strong>
      <div style="display:flex;align-items:center;gap:8px;">
        <div style="min-width:230px;">
          <select class="form-control" data-search="1" onchange="fillAssetFromSelect(this, ${idx})" style="padding:6px 10px;font-size:12px;">
            <option value="">Pilih dari Master Aset...</option>
            ${assetOpts}
          </select>
        </div>
        <button type="button" class="btn btn-danger btn-sm" onclick="if(document.querySelectorAll('#itemsContainer > .glass-card').length > 1) this.closest('.glass-card').remove();">Hapus</button>
      </div>
    </div>
    <div class="form-grid">
      <div><label class="form-label">Nama Barang *</label><input class="form-control" name="item_name[${idx}]" value="${esc(data.asset_name || '')}" placeholder="Nama barang"></div>
      <div><label class="form-label">Kategori</label>
        <select class="form-control" name="item_category[${idx}]">
          <option value="">-- Kategori --</option>
          ${catOpts}
        </select>
      </div>
      <div><label class="form-label">Merek</label><input class="form-control" name="item_brand[${idx}]" value="${esc(data.brand || '')}" placeholder="Merek"></div>
      <div><label class="form-label">Jumlah</label><input class="form-control" type="number" min="1" name="item_qty[${idx}]" value="${esc(data.quantity || 1)}"></div>
      <div><label class="form-label">No. Seri (Opsional)</label><input class="form-control mono" name="item_serial[${idx}]" value="${esc(data.serial_number || '')}"></div>
      <div><label class="form-label">Kondisi</label>
        <select class="form-control" name="item_condition[${idx}]">
          ${['Baru','Baik','Rusak ringan','Rusak'].map(c => `<option ${(data.condition_out||'Baik')===c?'selected':''}>${c}</option>`).join('')}
        </select>
      </div>
      <div><label class="form-label">Kelengkapan</label><input class="form-control" name="item_accessories[${idx}]" value="${esc(data.accessories || '')}"></div>
      <div><label class="form-label">Keterangan</label><input class="form-control" name="item_notes[${idx}]" value="${esc(data.notes || '')}"></div>
    </div>`;
  document.getElementById('itemsContainer').appendChild(wrap);
  if (window.initCustomSelects) window.initCustomSelects(wrap);
}

function fillAssetFromSelect(sel, idx) {
  const hit = MASTER_ASSETS.find(a => String(a.id) === String(sel.value));
  if (!hit) return;
  const card = sel.closest('.glass-card');
  card.querySelector(`[name="item_asset_id[${idx}]"]`).value = hit.id || '';
  card.querySelector(`[name="item_code[${idx}]"]`).value = hit.code || '';
  card.querySelector(`[name="item_name[${idx}]"]`).value = hit.name || '';
  card.querySelector(`[name="item_brand[${idx}]"]`).value = hit.brand || '';
  const catSel = card.querySelector(`[name="item_category[${idx}]"]`);
  if (catSel) { catSel.value = hit.category || ''; catSel.dispatchEvent(new Event('change')); }
}

INITIAL_ITEMS.forEach(item => addItemRow(item));
</script>
<?php
$content = ob_get_clean();
require __DIR__ . '/../views/layout.php';
