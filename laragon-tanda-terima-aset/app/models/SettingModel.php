<?php
// Model Pengaturan Aplikasi
declare(strict_types=1);

class SettingModel
{
    private static ?array $cache = null;

    public static function all(): array
    {
        if (self::$cache === null) {
            $pdo = Database::getConnection();
            $rows = $pdo->query('SELECT setting_key, setting_value FROM settings')->fetchAll();
            $map = [];
            foreach ($rows as $row) {
                $map[$row['setting_key']] = $row['setting_value'];
            }
            self::$cache = $map;
        }
        return self::$cache;
    }

    public static function get(string $key, string $default = ''): string
    {
        $all = self::all();
        return isset($all[$key]) ? (string)$all[$key] : $default;
    }

    public static function getBool(string $key, bool $default = false): bool
    {
        $val = self::get($key, $default ? '1' : '0');
        return $val === '1' || $val === 'true';
    }

    public static function setMany(array $pairs): void
    {
        $pdo = Database::getConnection();
        $stmt = $pdo->prepare('INSERT INTO settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)');
        foreach ($pairs as $k => $v) {
            $stmt->execute([$k, (string)$v]);
        }
        self::$cache = null;
    }
}
