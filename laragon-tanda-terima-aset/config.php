<?php
// Konfigurasi Utama Aplikasi Tanda Terima Aset (Laragon PHP 8.x + MySQL)
declare(strict_types=1);

date_default_timezone_set('Asia/Jakarta');

define('APP_NAME', 'Tanda Terima Aset');
define('BASE_PATH', __DIR__);
define('UPLOAD_DIR', __DIR__ . '/uploads');
define('STORAGE_DIR', __DIR__ . '/storage');

// Sesuaikan konfigurasi database Laragon Anda di sini
define('DB_HOST', '127.0.0.1');
define('DB_PORT', '3306');
define('DB_NAME', 'tanda_terima_aset');
define('DB_USER', 'root');
define('DB_PASS', '');
define('DB_CHARSET', 'utf8mb4');

// URL dasar aplikasi (otomatis mendeteksi http://tanda-terima-aset.test atau http://localhost/tanda-terima-aset)
if (!defined('BASE_URL')) {
    $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
    $host = $_SERVER['HTTP_HOST'] ?? 'localhost';
    $scriptDir = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '')), '/');
    define('BASE_URL', $scheme . '://' . $host . ($scriptDir === '' ? '' : $scriptDir));
}
