<?php
// Model Master Data: Aset, Penerima, Kategori, Site (Full CRUD + Validasi)
declare(strict_types=1);

class MasterModel
{
    public const FIXED_SITES = ['TB. Simatupang', 'Cideng', 'BSD', 'Puri', 'Kelapa Gading'];

    public static function assets(): array
    {
        $pdo = Database::getConnection();
        return $pdo->query('SELECT * FROM assets WHERE deleted_at IS NULL ORDER BY name ASC, brand ASC')->fetchAll();
    }

    public static function saveAsset(array $d, ?int $id = null): void
    {
        $pdo = Database::getConnection();
        $name = preg_replace('/\s+/', ' ', trim((string)($d['name'] ?? '')));
        $brand = preg_replace('/\s+/', ' ', trim((string)($d['brand'] ?? '')));
        $category = trim((string)($d['category'] ?? ''));

        if (mb_strlen($name) < 2) {
            throw new RuntimeException('Nama aset wajib diisi minimal 2 karakter.');
        }

        // Cek duplikat kombinasi nama + merek
        if ($id) {
            $dup = $pdo->prepare('SELECT id FROM assets WHERE deleted_at IS NULL AND id <> ? AND LOWER(TRIM(name)) = LOWER(?) AND LOWER(TRIM(COALESCE(brand, ""))) = LOWER(?) LIMIT 1');
            $dup->execute([$id, $name, $brand]);
        } else {
            $dup = $pdo->prepare('SELECT id FROM assets WHERE deleted_at IS NULL AND LOWER(TRIM(name)) = LOWER(?) AND LOWER(TRIM(COALESCE(brand, ""))) = LOWER(?) LIMIT 1');
            $dup->execute([$name, $brand]);
        }
        if ($dup->fetch()) {
            throw new RuntimeException('Aset "' . $name . '"' . ($brand !== '' ? ' merek "' . $brand . '"' : '') . ' sudah terdaftar.');
        }

        if ($id) {
            $stmt = $pdo->prepare('UPDATE assets SET name = ?, category = ?, brand = ? WHERE id = ?');
            $stmt->execute([$name, $category, $brand, $id]);
        } else {
            $code = trim((string)($d['code'] ?? ''));
            if ($code === '') {
                $nextNum = (int)$pdo->query('SELECT COALESCE(MAX(id), 0) + 1 FROM assets')->fetchColumn();
                $code = sprintf('MED-%03d', $nextNum);
            }
            $stmt = $pdo->prepare('INSERT INTO assets (code, name, category, brand, serial_number, condition_status, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
            $stmt->execute([
                $code,
                $name,
                $category,
                $brand,
                trim((string)($d['serial_number'] ?? '')),
                $d['condition_status'] ?? 'Baik',
                $d['status'] ?? 'Tersedia',
                trim((string)($d['notes'] ?? '')),
            ]);
        }
    }

    public static function deleteAsset(int $id): void
    {
        $pdo = Database::getConnection();
        $stmt = $pdo->prepare('UPDATE assets SET deleted_at = NOW() WHERE id = ?');
        $stmt->execute([$id]);
    }

    public static function employees(): array
    {
        $pdo = Database::getConnection();
        return $pdo->query('SELECT * FROM employees WHERE deleted_at IS NULL ORDER BY name ASC')->fetchAll();
    }

    public static function saveEmployee(array $d, ?int $id = null): void
    {
        $pdo = Database::getConnection();
        $name = trim((string)($d['name'] ?? ''));
        $position = trim((string)($d['position'] ?? ''));
        $department = trim((string)($d['department'] ?? ''));
        $contact = trim((string)($d['contact'] ?? ''));

        if (mb_strlen($name) < 2) {
            throw new RuntimeException('Nama penerima wajib diisi minimal 2 karakter.');
        }
        if ($contact !== '' && !preg_match('/^[0-9+\-\s()@._a-zA-Z]{5,60}$/', $contact)) {
            throw new RuntimeException('Format kontak tidak valid.');
        }

        if ($id) {
            $stmt = $pdo->prepare('UPDATE employees SET name = ?, position = ?, department = ?, contact = ? WHERE id = ?');
            $stmt->execute([$name, $position, $department, $contact, $id]);
        } else {
            $stmt = $pdo->prepare('INSERT INTO employees (nik, name, position, department, contact) VALUES (?, ?, ?, ?, ?)');
            $stmt->execute([trim((string)($d['nik'] ?? '')), $name, $position, $department, $contact]);
        }
    }

    public static function deleteEmployee(int $id): void
    {
        $pdo = Database::getConnection();
        $stmt = $pdo->prepare('UPDATE employees SET deleted_at = NOW() WHERE id = ?');
        $stmt->execute([$id]);
    }

    public static function categories(): array
    {
        return Database::getConnection()->query('SELECT * FROM categories WHERE deleted_at IS NULL ORDER BY name ASC')->fetchAll();
    }

    public static function saveCategory(string $name, ?int $id = null): void
    {
        $pdo = Database::getConnection();
        $clean = trim($name);
        if (mb_strlen($clean) < 2) {
            throw new RuntimeException('Nama kategori wajib diisi minimal 2 karakter.');
        }
        if ($id) {
            $dup = $pdo->prepare('SELECT id FROM categories WHERE deleted_at IS NULL AND id <> ? AND LOWER(name) = LOWER(?) LIMIT 1');
            $dup->execute([$id, $clean]);
            if ($dup->fetch()) throw new RuntimeException('Kategori "' . $clean . '" sudah ada.');
            $pdo->prepare('UPDATE categories SET name = ? WHERE id = ?')->execute([$clean, $id]);
        } else {
            $dup = $pdo->prepare('SELECT id FROM categories WHERE deleted_at IS NULL AND LOWER(name) = LOWER(?) LIMIT 1');
            $dup->execute([$clean]);
            if ($dup->fetch()) throw new RuntimeException('Kategori "' . $clean . '" sudah ada.');
            $pdo->prepare('INSERT INTO categories (name) VALUES (?)')->execute([$clean]);
        }
    }

    public static function deleteCategory(int $id): void
    {
        Database::getConnection()->prepare('UPDATE categories SET deleted_at = NOW() WHERE id = ?')->execute([$id]);
    }

    public static function departments(): array
    {
        return Database::getConnection()->query('SELECT * FROM departments WHERE deleted_at IS NULL ORDER BY name ASC')->fetchAll();
    }

    public static function saveDepartment(string $name, ?int $id = null): void
    {
        $pdo = Database::getConnection();
        $clean = trim($name);
        if (mb_strlen($clean) < 2) {
            throw new RuntimeException('Nama site wajib diisi minimal 2 karakter.');
        }
        if ($id) {
            $dup = $pdo->prepare('SELECT id FROM departments WHERE deleted_at IS NULL AND id <> ? AND LOWER(name) = LOWER(?) LIMIT 1');
            $dup->execute([$id, $clean]);
            if ($dup->fetch()) throw new RuntimeException('Site "' . $clean . '" sudah ada.');
            $pdo->prepare('UPDATE departments SET name = ? WHERE id = ?')->execute([$clean, $id]);
        } else {
            $dup = $pdo->prepare('SELECT id FROM departments WHERE deleted_at IS NULL AND LOWER(name) = LOWER(?) LIMIT 1');
            $dup->execute([$clean]);
            if ($dup->fetch()) throw new RuntimeException('Site "' . $clean . '" sudah ada.');
            $pdo->prepare('INSERT INTO departments (name) VALUES (?)')->execute([$clean]);
        }
    }

    public static function deleteDepartment(int $id): void
    {
        Database::getConnection()->prepare('UPDATE departments SET deleted_at = NOW() WHERE id = ?')->execute([$id]);
    }

    public static function siteOptions(): array
    {
        $names = self::FIXED_SITES;
        foreach (self::departments() as $d) {
            $nm = trim((string)($d['name'] ?? ''));
            if ($nm !== '' && !in_array($nm, $names, true)) {
                $names[] = $nm;
            }
        }
        return $names;
    }
}
