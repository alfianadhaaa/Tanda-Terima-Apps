<?php
// Front Controller Tanda Terima Aset (Laragon PHP 8.x + MySQL)
declare(strict_types=1);

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/app/core/Database.php';
require_once __DIR__ . '/app/core/Security.php';
require_once __DIR__ . '/app/core/Helpers.php';
require_once __DIR__ . '/app/models/SettingModel.php';
require_once __DIR__ . '/app/models/MasterModel.php';
require_once __DIR__ . '/app/models/ReceiptModel.php';

Security::startSession();

$page = $_GET['page'] ?? 'dashboard';

if ($page === 'login' || $page === 'logout') {
    require __DIR__ . '/pages/auth.php';
    exit;
}

Security::requireAuth();

$allowedPages = [
    'dashboard' => __DIR__ . '/pages/dashboard.php',
    'receipts' => __DIR__ . '/pages/receipts.php',
    'receipt_form' => __DIR__ . '/pages/receipt_form.php',
    'print_receipt' => __DIR__ . '/pages/print_receipt.php',
    'assets' => __DIR__ . '/pages/assets.php',
    'employees' => __DIR__ . '/pages/employees.php',
    'settings' => __DIR__ . '/pages/settings.php',
];

if (!isset($allowedPages[$page])) {
    $page = 'dashboard';
}

require $allowedPages[$page];
