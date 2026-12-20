<?php
// Utilitas Keamanan: CSRF Token, Escape Output, dan Manajemen Sesi
declare(strict_types=1);

class Security
{
    public static function startSession(): void
    {
        if (session_status() === PHP_SESSION_NONE) {
            session_set_cookie_params([
                'httponly' => true,
                'samesite' => 'Lax',
                'path' => '/',
            ]);
            session_start();
        }
    }

    public static function csrfToken(): string
    {
        self::startSession();
        if (empty($_SESSION['csrf_token'])) {
            $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
        }
        return $_SESSION['csrf_token'];
    }

    public static function csrfField(): string
    {
        return '<input type="hidden" name="csrf_token" value="' . e(self::csrfToken()) . '">';
    }

    public static function verifyCsrf(): void
    {
        self::startSession();
        $token = $_POST['csrf_token'] ?? $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
        if (!is_string($token) || empty($_SESSION['csrf_token']) || !hash_equals($_SESSION['csrf_token'], $token)) {
            http_response_code(403);
            exit('Permintaan ditolak: token CSRF tidak valid. Muat ulang halaman dan coba lagi.');
        }
    }

    public static function isLoggedIn(): bool
    {
        self::startSession();
        if (!SettingModel::getBool('require_login', true)) {
            return true;
        }
        return !empty($_SESSION['user_id']);
    }

    public static function requireAuth(): void
    {
        if (!self::isLoggedIn()) {
            redirect('index.php?page=login');
        }
    }

    public static function currentActor(): string
    {
        self::startSession();
        return $_SESSION['username'] ?? 'admin';
    }
}

function e(?string $value): string
{
    return htmlspecialchars((string)$value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}
