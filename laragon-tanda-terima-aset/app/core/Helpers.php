<?php
// Fungsi Pembantu Format Tanggal Indonesia, Penomoran Romawi, QR Payload, dan Flash Toast
declare(strict_types=1);

function redirect(string $path): never
{
    header('Location: ' . $path);
    exit;
}

function setFlash(string $type, string $message): void
{
    Security::startSession();
    $_SESSION['flash'] = ['type' => $type, 'message' => $message];
}

function getFlash(): ?array
{
    Security::startSession();
    if (!empty($_SESSION['flash'])) {
        $flash = $_SESSION['flash'];
        unset($_SESSION['flash']);
        return $flash;
    }
    return null;
}

function formatDateID(?string $date): string
{
    if (!$date) {
        return '-';
    }
    $ts = strtotime(substr($date, 0, 10));
    return $ts ? date('d/m/Y', $ts) : $date;
}

function formatDateTimeID(?string $dt): string
{
    if (!$dt) {
        return '-';
    }
    $ts = strtotime($dt);
    return $ts ? date('d/m/Y H:i', $ts) . ' WIB' : $dt;
}

function toRomanMonth(int $month): string
{
    $romans = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
    return $romans[$month] ?? 'I';
}

function formatDocumentNumber(int $seq, string $handoverDate, array $settings): string
{
    $ts = strtotime($handoverDate) ?: time();
    $year = date('Y', $ts);
    $month = (int)date('n', $ts);
    $template = $settings['number_format'] ?? '{URUT:3}/TTM/WHS/{BULAN_ROMAWI}/{TAHUN}';

    $template = preg_replace_callback('/\{URUT:(\d+)\}/', function ($m) use ($seq) {
        return str_pad((string)$seq, (int)$m[1], '0', STR_PAD_LEFT);
    }, $template);
    $template = str_replace('{URUT}', str_pad((string)$seq, 3, '0', STR_PAD_LEFT), $template);
    $template = str_replace('{BULAN_ROMAWI}', toRomanMonth($month), $template);
    $template = str_replace('{BULAN}', str_pad((string)$month, 2, '0', STR_PAD_LEFT), $template);
    $template = str_replace('{TAHUN}', $year, $template);

    return $template;
}

function buildReceiptQrPayload(array $receipt): string
{
    $items = $receipt['items'] ?? [];
    $lines = [
        'No: ' . ($receipt['document_number'] ?? '-'),
        'Tgl: ' . formatDateID($receipt['handover_date'] ?? null),
        'Dari: ' . ($receipt['handover_by_name'] ?? '-'),
        'Ke: ' . ($receipt['receiver_name'] ?? '-') . (!empty($receipt['receiver_nik']) ? ' (' . $receipt['receiver_nik'] . ')' : ''),
        'Barang (' . count($items) . '):',
    ];
    foreach ($items as $idx => $it) {
        $codePart = !empty($it['asset_code']) ? '[' . $it['asset_code'] . '] ' : '';
        $snPart = !empty($it['serial_number']) ? ' SN:' . $it['serial_number'] : '';
        $qty = (int)($it['quantity'] ?? 1);
        $cond = $it['condition_out'] ?? 'Baik';
        $lines[] = ($idx + 1) . '. ' . $codePart . ($it['asset_name'] ?? '-') . ' x' . $qty . ' (' . $cond . ')' . $snPart;
    }
    return implode("\n", $lines);
}

function addActivityLog(string $action, string $detail): void
{
    try {
        $pdo = Database::getConnection();
        $stmt = $pdo->prepare('INSERT INTO activity_logs (action, detail, actor) VALUES (?, ?, ?)');
        $stmt->execute([$action, $detail, Security::currentActor()]);
    } catch (Throwable $e) {
        // Abaikan error log agar tidak mengganggu transaksi utama
    }
}
