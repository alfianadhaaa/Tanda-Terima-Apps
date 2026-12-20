<?php
// Layout Utama Aplikasi Laragon PHP 8.x (Animated Collapsible Sidebar + Dual Theme Terang/Gelap)
declare(strict_types=1);
$activePage = $_GET['page'] ?? 'dashboard';
$flash = getFlash();
$logoUrl = SettingModel::get('logo_url', 'assets/img/logo.png');
$requireLogin = SettingModel::getBool('require_login', true);
?>
<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title><?= e($pageTitle ?? APP_NAME) ?> — <?= e(APP_NAME) ?></title>
  <script>
    (function(){
      try {
        var t = localStorage.getItem('tta_theme') || 'dark';
        document.documentElement.setAttribute('data-theme', t === 'light' ? 'light' : 'dark');
      } catch (e) {}
    })();
  </script>
  <link rel="stylesheet" href="assets/css/app.css">
</head>
<body>
<div class="app-shell">
  <aside id="appSidebar" class="sidebar no-print">
    <button type="button" id="sidebarToggleBtn" class="sidebar-toggle" title="Tutup / Buka Sidebar" aria-label="Toggle Sidebar">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>
    </button>

    <div class="brand-box">
      <img class="brand-full" src="<?= e($logoUrl) ?>" alt="Logo">
      <img class="brand-mini" src="assets/img/logo-mark.png" alt="Logo">
    </div>
    <div class="brand-caption">Tanda Terima Aset</div>

    <nav class="nav-menu">
      <a class="nav-link <?= $activePage === 'dashboard' ? 'active' : '' ?>" href="index.php?page=dashboard" title="Dashboard">
        <span class="nav-icon">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>
        </span>
        <span class="nav-label">Dashboard</span>
      </a>
      <a class="nav-link <?= in_array($activePage, ['receipts', 'receipt_form'], true) ? 'active' : '' ?>" href="index.php?page=receipts" title="Tanda Terima">
        <span class="nav-icon">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
        </span>
        <span class="nav-label">Tanda Terima</span>
      </a>
      <a class="nav-link <?= $activePage === 'assets' ? 'active' : '' ?>" href="index.php?page=assets" title="Master Aset">
        <span class="nav-icon">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>
        </span>
        <span class="nav-label">Master Aset</span>
      </a>
      <a class="nav-link <?= $activePage === 'employees' ? 'active' : '' ?>" href="index.php?page=employees" title="Penerima">
        <span class="nav-icon">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
        </span>
        <span class="nav-label">Penerima</span>
      </a>
    </nav>

    <div class="sidebar-divider"></div>

    <div class="sidebar-footer">
      <button type="button" id="themeToggleBtn" class="nav-link" title="Ganti Tema Terang / Gelap">
        <span class="nav-icon" id="themeIcon">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
        </span>
        <span class="nav-label" id="themeLabel">Mode Terang</span>
      </button>

      <a class="nav-link <?= $activePage === 'settings' ? 'active' : '' ?>" href="index.php?page=settings" title="Pengaturan">
        <span class="nav-icon">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
        </span>
        <span class="nav-label">Pengaturan</span>
      </a>

      <?php if ($requireLogin): ?>
        <a class="nav-link" href="index.php?page=logout" title="Keluar">
          <span class="nav-icon">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
          </span>
          <span class="nav-label">Keluar</span>
        </a>
      <?php endif; ?>
    </div>
  </aside>

  <main class="main-area">
    <?php if ($flash): ?>
      <div class="toast <?= $flash['type'] === 'error' ? 'toast-error' : 'toast-success' ?>">
        <?= e($flash['message']) ?>
      </div>
    <?php endif; ?>
    <?= $content ?? '' ?>
  </main>
</div>

<!-- Popup Alert & Konfirmasi Kustom (Offline, tanpa window.alert/confirm) -->
<div id="ttaAlertBackdrop" class="tta-alert-backdrop" role="alertdialog" aria-modal="true" style="display:none;">
  <div class="tta-alert-card">
    <div style="display:flex;gap:14px;align-items:flex-start;">
      <div id="ttaAlertIcon" class="tta-alert-icon">!</div>
      <div style="flex:1;min-width:0;">
        <h3 id="ttaAlertTitle" style="margin:0;font-size:16px;font-weight:700;">Peringatan</h3>
        <p id="ttaAlertMessage" style="margin:6px 0 0;font-size:13.5px;color:var(--muted);line-height:1.5;"></p>
      </div>
    </div>
    <ul id="ttaAlertDetails" style="display:none;margin:14px 0 0;padding:12px 16px 12px 30px;border-radius:12px;background:rgba(148,163,184,0.1);font-size:12.5px;line-height:1.6;"></ul>
    <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:18px;">
      <button type="button" id="ttaAlertCancelBtn" class="btn btn-ghost btn-sm" style="display:none;">Batal</button>
      <button type="button" id="ttaAlertOkBtn" class="btn btn-primary btn-sm">Mengerti</button>
    </div>
  </div>
</div>

<script>
(function () {
  var sidebar = document.getElementById('appSidebar');
  var toggleBtn = document.getElementById('sidebarToggleBtn');
  var themeBtn = document.getElementById('themeToggleBtn');
  var themeLabel = document.getElementById('themeLabel');
  var themeIcon = document.getElementById('themeIcon');

  try {
    if (localStorage.getItem('tta_sidebar_collapsed') === '1') {
      sidebar.classList.add('collapsed');
    }
  } catch (e) {}

  if (toggleBtn) {
    toggleBtn.addEventListener('click', function () {
      sidebar.classList.toggle('collapsed');
      try {
        localStorage.setItem('tta_sidebar_collapsed', sidebar.classList.contains('collapsed') ? '1' : '0');
      } catch (e) {}
    });
  }

  function syncThemeUI() {
    var current = document.documentElement.getAttribute('data-theme') || 'dark';
    if (current === 'light') {
      themeLabel.textContent = 'Mode Gelap';
      themeIcon.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
    } else {
      themeLabel.textContent = 'Mode Terang';
      themeIcon.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>';
    }
  }
  syncThemeUI();

  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var current = document.documentElement.getAttribute('data-theme') || 'dark';
      var next = current === 'light' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem('tta_theme', next); } catch (e) {}
      syncThemeUI();
    });
  }

  // Popup Alert & Konfirmasi global
  var backdrop = document.getElementById('ttaAlertBackdrop');
  var iconEl = document.getElementById('ttaAlertIcon');
  var titleEl = document.getElementById('ttaAlertTitle');
  var msgEl = document.getElementById('ttaAlertMessage');
  var listEl = document.getElementById('ttaAlertDetails');
  var okBtn = document.getElementById('ttaAlertOkBtn');
  var cancelBtn = document.getElementById('ttaAlertCancelBtn');
  var activeCb = null;

  function closePopup() {
    backdrop.style.display = 'none';
    activeCb = null;
  }

  window.ttaAlert = function (opts) {
    opts = opts || {};
    var type = opts.type || 'warning';
    titleEl.textContent = opts.title || 'Peringatan';
    msgEl.textContent = opts.message || '';
    iconEl.className = 'tta-alert-icon tta-alert-' + type;
    iconEl.textContent = type === 'success' ? '✓' : (type === 'confirm' ? '?' : '!');
    if (Array.isArray(opts.details) && opts.details.length > 0) {
      listEl.innerHTML = '';
      opts.details.forEach(function (d) {
        var li = document.createElement('li');
        li.textContent = d;
        listEl.appendChild(li);
      });
      listEl.style.display = 'block';
    } else {
      listEl.style.display = 'none';
    }
    cancelBtn.style.display = type === 'confirm' ? 'inline-flex' : 'none';
    okBtn.textContent = opts.confirmText || (type === 'confirm' ? 'Ya, Lanjutkan' : 'Mengerti');
    okBtn.className = 'btn btn-sm ' + (type === 'confirm' || type === 'error' ? 'btn-danger' : 'btn-primary');
    activeCb = opts.onConfirm || null;
    backdrop.style.display = 'flex';
  };

  window.ttaConfirmForm = function (formEl, title, message) {
    window.ttaAlert({
      type: 'confirm',
      title: title || 'Konfirmasi Hapus',
      message: message || 'Anda yakin ingin menghapus data ini?',
      confirmText: 'Ya, Hapus',
      onConfirm: function () { formEl.submit(); }
    });
    return false;
  };

  okBtn.addEventListener('click', function () {
    var cb = activeCb;
    closePopup();
    if (typeof cb === 'function') cb();
  });
  cancelBtn.addEventListener('click', closePopup);
  backdrop.addEventListener('click', function (e) { if (e.target === backdrop) closePopup(); });
})();
</script>
<script src="assets/js/custom-select.js"></script>
</body>
</html>
