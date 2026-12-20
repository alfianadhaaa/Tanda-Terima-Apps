<?php
// Model Tanda Terima (CRUD, Penomoran Transaksional TTM/WHS, Deteksi Konflik Aset)
declare(strict_types=1);

class ReceiptModel
{
    public static function list(array $filters = []): array
    {
        $pdo = Database::getConnection();
        $where = ['r.deleted_at IS NULL'];
        $params = [];

        if (!empty($filters['search'])) {
            $q = '%' . trim($filters['search']) . '%';
            $where[] = '(r.document_number LIKE ? OR r.handover_by_name LIKE ? OR r.receiver_name LIKE ? OR r.receiver_department LIKE ? OR r.location LIKE ? OR EXISTS (SELECT 1 FROM receipt_items ri WHERE ri.receipt_id = r.id AND (ri.asset_name LIKE ? OR ri.asset_code LIKE ? OR ri.serial_number LIKE ?)))';
            array_push($params, $q, $q, $q, $q, $q, $q, $q, $q);
        }
        if (!empty($filters['status']) && $filters['status'] !== 'ALL') {
            $where[] = 'r.status = ?';
            $params[] = $filters['status'];
        }
        if (!empty($filters['date_from'])) {
            $where[] = 'r.handover_date >= ?';
            $params[] = $filters['date_from'];
        }
        if (!empty($filters['date_to'])) {
            $where[] = 'r.handover_date <= ?';
            $params[] = $filters['date_to'];
        }

        $sql = 'SELECT r.*, (SELECT COUNT(*) FROM receipt_items ri WHERE ri.receipt_id = r.id) AS item_count
                FROM receipts r
                WHERE ' . implode(' AND ', $where) . '
                ORDER BY r.id DESC';
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $rows = $stmt->fetchAll();

        if (!empty($rows)) {
            $ids = array_map(fn($r) => (int)$r['id'], $rows);
            $placeholders = implode(',', array_fill(0, count($ids), '?'));
            $itStmt = $pdo->prepare("SELECT * FROM receipt_items WHERE receipt_id IN ($placeholders) ORDER BY id ASC");
            $itStmt->execute($ids);
            $grouped = [];
            foreach ($itStmt->fetchAll() as $it) {
                $grouped[(int)$it['receipt_id']][] = $it;
            }
            foreach ($rows as &$r) {
                $r['items'] = $grouped[(int)$r['id']] ?? [];
            }
        }
        return $rows;
    }

    public static function find(int $id): ?array
    {
        $pdo = Database::getConnection();
        $stmt = $pdo->prepare('SELECT * FROM receipts WHERE id = ? AND deleted_at IS NULL');
        $stmt->execute([$id]);
        $receipt = $stmt->fetch();
        if (!$receipt) {
            return null;
        }

        $itStmt = $pdo->prepare('SELECT * FROM receipt_items WHERE receipt_id = ? ORDER BY id ASC');
        $itStmt->execute([$id]);
        $receipt['items'] = $itStmt->fetchAll();

        $sigStmt = $pdo->prepare('SELECT * FROM receipt_signatures WHERE receipt_id = ?');
        $sigStmt->execute([$id]);
        $sigs = [];
        foreach ($sigStmt->fetchAll() as $s) {
            $sigs[$s['role']] = $s;
        }
        $receipt['signatures'] = $sigs;
        return $receipt;
    }

    public static function findConflict(array $items, ?int $excludeReceiptId = null): ?string
    {
        $pdo = Database::getConnection();
        foreach ($items as $item) {
            $serial = trim((string)($item['serial_number'] ?? ''));
            if ($serial === '') {
                continue;
            }
            $sql = "SELECT r.document_number, r.receiver_name, r.status, ri.asset_name
                    FROM receipt_items ri
                    JOIN receipts r ON r.id = ri.receipt_id
                    WHERE r.deleted_at IS NULL
                      AND r.status = 'Diterbitkan'
                      AND UPPER(ri.serial_number) = UPPER(?)";
            $params = [$serial];
            if ($excludeReceiptId !== null) {
                $sql .= ' AND r.id <> ?';
                $params[] = $excludeReceiptId;
            }
            $sql .= ' LIMIT 1';

            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
            $hit = $stmt->fetch();
            if ($hit) {
                return sprintf(
                    'Nomor seri %s ("%s") sudah aktif pada dokumen %s (%s).',
                    $serial,
                    $item['asset_name'] ?: $hit['asset_name'],
                    $hit['document_number'],
                    $hit['receiver_name']
                );
            }
        }
        return null;
    }

    private static function hasManualColumns(PDO $pdo): bool
    {
        static $cached = null;
        if ($cached !== null) return $cached;
        try {
            $col = $pdo->query("SHOW COLUMNS FROM receipts LIKE 'handover_manual_print'")->fetch();
            $cached = (bool)$col;
        } catch (Throwable $e) {
            $cached = false;
        }
        return $cached;
    }

    public static function create(array $data, array $items, array $signatures): int
    {
        $pdo = Database::getConnection();
        $isDraft = !empty($data['is_draft']);
        $handoverManual = !empty($data['handover_manual_print']);
        $receiverManual = !empty($data['receiver_manual_print']);

        if (!$handoverManual && trim((string)($data['handover_by_name'] ?? '')) === '') {
            throw new RuntimeException('Nama yang menyerahkan wajib diisi (atau pilih Tulis Manual di Cetak).');
        }
        if (!$receiverManual && trim((string)($data['receiver_name'] ?? '')) === '') {
            throw new RuntimeException('Nama yang menerima wajib diisi (atau pilih Tulis Manual di Cetak).');
        }

        if (!$isDraft) {
            $conflict = self::findConflict($items);
            if ($conflict !== null) {
                throw new RuntimeException($conflict);
            }
        }

        $pdo->beginTransaction();
        try {
            $yearNum = (int)substr($data['handover_date'], 0, 4);
            $cStmt = $pdo->prepare("SELECT id, last_number FROM number_counters WHERE doc_type = 'TTM' AND year_num = ? FOR UPDATE");
            $cStmt->execute([$yearNum]);
            $counter = $cStmt->fetch();
            if (!$counter) {
                $pdo->prepare("INSERT INTO number_counters (doc_type, year_num, last_number) VALUES ('TTM', ?, 1)")->execute([$yearNum]);
                $seq = 1;
            } else {
                $seq = (int)$counter['last_number'] + 1;
                $pdo->prepare('UPDATE number_counters SET last_number = ? WHERE id = ?')->execute([$seq, $counter['id']]);
            }

            $settings = SettingModel::all();
            $docNumber = formatDocumentNumber($seq, $data['handover_date'], $settings);
            $status = $isDraft ? 'Draft' : 'Diterbitkan';

            if (self::hasManualColumns($pdo)) {
                $ins = $pdo->prepare(
                    'INSERT INTO receipts (
                        document_number, handover_date, status,
                        handover_by_name, handover_by_position, handover_by_department, handover_manual_print,
                        receiver_id, receiver_name, receiver_nik, receiver_position, receiver_department, receiver_contact, receiver_manual_print,
                        location, purpose, notes, show_mengetahui
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
                );
                $ins->execute([
                    $docNumber,
                    $data['handover_date'],
                    $status,
                    $handoverManual ? '' : trim($data['handover_by_name']),
                    $handoverManual ? '' : trim($data['handover_by_position'] ?? ''),
                    $handoverManual ? '' : trim($data['handover_by_department'] ?? ''),
                    $handoverManual ? 1 : 0,
                    !$receiverManual && !empty($data['receiver_id']) ? (int)$data['receiver_id'] : null,
                    $receiverManual ? '' : trim($data['receiver_name']),
                    $receiverManual ? '' : trim($data['receiver_nik'] ?? ''),
                    $receiverManual ? '' : trim($data['receiver_position'] ?? ''),
                    $receiverManual ? '' : trim($data['receiver_department'] ?? ''),
                    $receiverManual ? '' : trim($data['receiver_contact'] ?? ''),
                    $receiverManual ? 1 : 0,
                    trim($data['location'] ?? ''),
                    trim($data['purpose'] ?? ''),
                    trim($data['notes'] ?? ''),
                    !empty($data['show_mengetahui']) ? 1 : 0,
                ]);
            } else {
                $ins = $pdo->prepare(
                    'INSERT INTO receipts (
                        document_number, handover_date, status,
                        handover_by_name, handover_by_position, handover_by_department,
                        receiver_id, receiver_name, receiver_nik, receiver_position, receiver_department, receiver_contact,
                        location, purpose, notes, show_mengetahui
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
                );
                $ins->execute([
                    $docNumber,
                    $data['handover_date'],
                    $status,
                    $handoverManual ? '' : trim($data['handover_by_name']),
                    $handoverManual ? '' : trim($data['handover_by_position'] ?? ''),
                    $handoverManual ? '' : trim($data['handover_by_department'] ?? ''),
                    !$receiverManual && !empty($data['receiver_id']) ? (int)$data['receiver_id'] : null,
                    $receiverManual ? '' : trim($data['receiver_name']),
                    $receiverManual ? '' : trim($data['receiver_nik'] ?? ''),
                    $receiverManual ? '' : trim($data['receiver_position'] ?? ''),
                    $receiverManual ? '' : trim($data['receiver_department'] ?? ''),
                    $receiverManual ? '' : trim($data['receiver_contact'] ?? ''),
                    trim($data['location'] ?? ''),
                    trim($data['purpose'] ?? ''),
                    trim($data['notes'] ?? ''),
                    !empty($data['show_mengetahui']) ? 1 : 0,
                ]);
            }
            $receiptId = (int)$pdo->lastInsertId();

            self::syncItemsAndSignatures($pdo, $receiptId, $items, $signatures, $isDraft);

            $pdo->commit();
            addActivityLog('Buat Dokumen', "Menerbitkan {$docNumber}" . ($receiverManual ? ' (penerima tulis manual)' : ' untuk ' . trim($data['receiver_name'])));
            return $receiptId;
        } catch (Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }
    }

    public static function update(int $id, array $data, array $items, array $signatures): void
    {
        $pdo = Database::getConnection();
        $existing = self::find($id);
        if (!$existing) {
            throw new RuntimeException('Dokumen tidak ditemukan.');
        }

        $isDraft = !empty($data['is_draft']);
        $handoverManual = !empty($data['handover_manual_print']);
        $receiverManual = !empty($data['receiver_manual_print']);

        if (!$handoverManual && trim((string)($data['handover_by_name'] ?? '')) === '') {
            throw new RuntimeException('Nama yang menyerahkan wajib diisi (atau pilih Tulis Manual di Cetak).');
        }
        if (!$receiverManual && trim((string)($data['receiver_name'] ?? '')) === '') {
            throw new RuntimeException('Nama yang menerima wajib diisi (atau pilih Tulis Manual di Cetak).');
        }

        if (!$isDraft) {
            $conflict = self::findConflict($items, $id);
            if ($conflict !== null) {
                throw new RuntimeException($conflict);
            }
        }

        $pdo->beginTransaction();
        try {
            $resetAsset = $pdo->prepare("UPDATE assets SET status = 'Tersedia' WHERE id = ?");
            foreach ($existing['items'] as $oldIt) {
                if (!empty($oldIt['asset_id'])) {
                    $resetAsset->execute([(int)$oldIt['asset_id']]);
                }
            }

            $status = $isDraft ? 'Draft' : 'Diterbitkan';
            if (self::hasManualColumns($pdo)) {
                $upd = $pdo->prepare(
                    'UPDATE receipts SET
                        handover_date = ?, status = ?,
                        handover_by_name = ?, handover_by_position = ?, handover_by_department = ?, handover_manual_print = ?,
                        receiver_id = ?, receiver_name = ?, receiver_nik = ?, receiver_position = ?, receiver_department = ?, receiver_contact = ?, receiver_manual_print = ?,
                        location = ?, purpose = ?, notes = ?, show_mengetahui = ?
                     WHERE id = ?'
                );
                $upd->execute([
                    $data['handover_date'],
                    $status,
                    $handoverManual ? '' : trim($data['handover_by_name']),
                    $handoverManual ? '' : trim($data['handover_by_position'] ?? ''),
                    $handoverManual ? '' : trim($data['handover_by_department'] ?? ''),
                    $handoverManual ? 1 : 0,
                    !$receiverManual && !empty($data['receiver_id']) ? (int)$data['receiver_id'] : null,
                    $receiverManual ? '' : trim($data['receiver_name']),
                    $receiverManual ? '' : trim($data['receiver_nik'] ?? ''),
                    $receiverManual ? '' : trim($data['receiver_position'] ?? ''),
                    $receiverManual ? '' : trim($data['receiver_department'] ?? ''),
                    $receiverManual ? '' : trim($data['receiver_contact'] ?? ''),
                    $receiverManual ? 1 : 0,
                    trim($data['location'] ?? ''),
                    trim($data['purpose'] ?? ''),
                    trim($data['notes'] ?? ''),
                    !empty($data['show_mengetahui']) ? 1 : 0,
                    $id,
                ]);
            } else {
                $upd = $pdo->prepare(
                    'UPDATE receipts SET
                        handover_date = ?, status = ?,
                        handover_by_name = ?, handover_by_position = ?, handover_by_department = ?,
                        receiver_id = ?, receiver_name = ?, receiver_nik = ?, receiver_position = ?, receiver_department = ?, receiver_contact = ?,
                        location = ?, purpose = ?, notes = ?, show_mengetahui = ?
                     WHERE id = ?'
                );
                $upd->execute([
                    $data['handover_date'],
                    $status,
                    $handoverManual ? '' : trim($data['handover_by_name']),
                    $handoverManual ? '' : trim($data['handover_by_position'] ?? ''),
                    $handoverManual ? '' : trim($data['handover_by_department'] ?? ''),
                    !$receiverManual && !empty($data['receiver_id']) ? (int)$data['receiver_id'] : null,
                    $receiverManual ? '' : trim($data['receiver_name']),
                    $receiverManual ? '' : trim($data['receiver_nik'] ?? ''),
                    $receiverManual ? '' : trim($data['receiver_position'] ?? ''),
                    $receiverManual ? '' : trim($data['receiver_department'] ?? ''),
                    $receiverManual ? '' : trim($data['receiver_contact'] ?? ''),
                    trim($data['location'] ?? ''),
                    trim($data['purpose'] ?? ''),
                    trim($data['notes'] ?? ''),
                    !empty($data['show_mengetahui']) ? 1 : 0,
                    $id,
                ]);
            }

            $pdo->prepare('DELETE FROM receipt_items WHERE receipt_id = ?')->execute([$id]);
            $pdo->prepare('DELETE FROM receipt_signatures WHERE receipt_id = ?')->execute([$id]);
            self::syncItemsAndSignatures($pdo, $id, $items, $signatures, $isDraft);

            $pdo->commit();
            addActivityLog('Ubah Dokumen', "Memperbarui {$existing['document_number']} ({$status})");
        } catch (Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }
    }

    private static function syncItemsAndSignatures(PDO $pdo, int $receiptId, array $items, array $signatures, bool $isDraft): void
    {
        $itStmt = $pdo->prepare(
            'INSERT INTO receipt_items (
                receipt_id, asset_id, asset_code, asset_name, category, brand, serial_number,
                quantity, condition_out, accessories, notes, photo_path
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $assetLookup = $pdo->prepare('SELECT id FROM assets WHERE UPPER(code) = UPPER(?) AND deleted_at IS NULL LIMIT 1');
        $assetUpdate = $pdo->prepare("UPDATE assets SET status = 'Digunakan', condition_status = ? WHERE id = ?");

        foreach ($items as $it) {
            $assetId = !empty($it['asset_id']) ? (int)$it['asset_id'] : null;
            if (!$assetId && !empty($it['asset_code'])) {
                $assetLookup->execute([trim($it['asset_code'])]);
                $found = $assetLookup->fetch();
                if ($found) {
                    $assetId = (int)$found['id'];
                }
            }
            if (!$isDraft && $assetId) {
                $assetUpdate->execute([
                    $it['condition_out'] ?? 'Baik',
                    $assetId,
                ]);
            }
            $itStmt->execute([
                $receiptId,
                $assetId,
                trim($it['asset_code'] ?? ''),
                trim($it['asset_name']),
                trim($it['category'] ?? ''),
                trim($it['brand'] ?? ''),
                trim($it['serial_number'] ?? ''),
                max(1, (int)($it['quantity'] ?? 1)),
                $it['condition_out'] ?? 'Baik',
                trim($it['accessories'] ?? ''),
                trim($it['notes'] ?? ''),
                $it['photo_path'] ?? null,
            ]);
        }

        $sigStmt = $pdo->prepare(
            'INSERT INTO receipt_signatures (receipt_id, role, mode, signer_name, signer_position, signature_data, signed_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)'
        );
        foreach (['penyerah', 'penerima', 'mengetahui'] as $role) {
            $s = $signatures[$role] ?? [];
            $mode = ($s['mode'] ?? 'basah') === 'digital' ? 'digital' : 'basah';
            $sigData = $mode === 'digital' ? ($s['signature_data'] ?? null) : null;
            $sigStmt->execute([
                $receiptId,
                $role,
                $mode,
                trim($s['signer_name'] ?? ''),
                trim($s['signer_position'] ?? ''),
                $sigData,
                $sigData ? date('Y-m-d H:i:s') : null,
            ]);
        }
    }

    public static function softDelete(int $id): void
    {
        $pdo = Database::getConnection();
        $receipt = self::find($id);
        if (!$receipt) {
            return;
        }
        $pdo->beginTransaction();
        try {
            $pdo->prepare("UPDATE receipts SET status = 'Dibatalkan', deleted_at = NOW() WHERE id = ?")->execute([$id]);
            $updAsset = $pdo->prepare("UPDATE assets SET status = 'Tersedia' WHERE id = ?");
            foreach ($receipt['items'] as $it) {
                if (!empty($it['asset_id'])) {
                    $updAsset->execute([(int)$it['asset_id']]);
                }
            }
            $pdo->commit();
            addActivityLog('Hapus Dokumen', "Membatalkan / soft-delete {$receipt['document_number']}");
        } catch (Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }
    }

    public static function incrementPrintCount(int $id): void
    {
        $pdo = Database::getConnection();
        $pdo->prepare('UPDATE receipts SET print_count = print_count + 1 WHERE id = ?')->execute([$id]);
    }
}
