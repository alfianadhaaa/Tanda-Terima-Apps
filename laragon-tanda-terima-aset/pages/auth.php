<?php
// Halaman Login & Logout Admin
declare(strict_types=1);

if ($page === 'logout') {
    Security::startSession();
    session_destroy();
    redirect('index.php?page=login');
}

if (Security::isLoggedIn()) {
    redirect('index.php?page=dashboard');
}

$error = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    Security::verifyCsrf();
    $username = trim($_POST['username'] ?? '');
    $password = $_POST['password'] ?? '';
    $pdo = Database::getConnection();
    $stmt = $pdo->prepare('SELECT * FROM users WHERE username = ? LIMIT 1');
    $stmt->execute([$username]);
    $user = $stmt->fetch();
    if ($user && password_verify($password, $user['password_hash'])) {
        session_regenerate_id(true);
        $_SESSION['user_id'] = $user['id'];
        $_SESSION['username'] = $user['username'];
        addActivityLog('Login', 'Admin masuk ke aplikasi.');
        redirect('index.php?page=dashboard');
    } else {
        $error = 'Username atau kata sandi salah.';
    }
}
$logoUrl = SettingModel::get('logo_url', 'assets/img/logo.png');
?>
<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Masuk — <?= e(APP_NAME) ?></title>
  <script>try{document.documentElement.setAttribute('data-theme',localStorage.getItem('tta_theme')==='light'?'light':'dark');}catch(e){}</script>
  <link rel="stylesheet" href="assets/css/app.css">
</head>
<body style="display:flex;align-items:center;justify-content:center;padding:24px;">
  <div class="glass-card" style="width:100%;max-width:400px;padding:28px;">
    <div class="brand-box" style="margin-bottom:20px;">
      <img src="<?= e($logoUrl) ?>" alt="Logo">
    </div>
    <h1 style="margin:0 0 6px;font-size:20px;">Masuk ke Sistem</h1>
    <p style="margin:0 0 20px;font-size:13px;color:var(--muted);">Pengelolaan Serah Terima Warehouse Aset</p>
    <?php if ($error): ?>
      <div class="toast toast-error"><?= e($error) ?></div>
    <?php endif; ?>
    <form method="post">
      <?= Security::csrfField() ?>
      <div class="form-group">
        <label class="form-label">Username</label>
        <input class="form-control" name="username" value="admin" required autofocus>
      </div>
      <div class="form-group" style="margin-bottom:20px;">
        <label class="form-label">Kata Sandi</label>
        <input class="form-control" type="password" name="password" required>
      </div>
      <button class="btn btn-primary" type="submit" style="width:100%;justify-content:center;">Masuk</button>
    </form>
    <p style="margin:14px 0 0;font-size:12px;color:#94A3B8;text-align:center;">
      Default awal: admin / admin123 (dapat dimatikan di Pengaturan)
    </p>
  </div>
</body>
</html>
