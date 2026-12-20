import { Receipt } from '../types';

export function formatDateID(dateStr: string | null | undefined): string {
  if (!dateStr) return '-';
  const clean = dateStr.slice(0, 10);
  const parts = clean.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatDateTimeID(isoStr: string | null | undefined): string {
  if (!isoStr) return '-';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return isoStr;
  return (
    new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d) + ' WIB'
  );
}

export function getTodayJakarta(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function getStatusTextClass(status: string): string {
  switch (status) {
    case 'Diterbitkan':
    case 'Tersedia':
      return 'text-emerald-600 dark:text-emerald-400';
    case 'Digunakan':
      return 'text-sky-600 dark:text-sky-400';
    case 'Rusak':
      return 'text-rose-600 dark:text-rose-400';
    case 'Dibatalkan':
      return 'text-slate-400 dark:text-slate-500 line-through';
    default:
      return 'text-amber-600 dark:text-amber-300';
  }
}

export function buildReceiptQrPayload(receipt: Receipt): string {
  const fromText =
    receipt.handover_manual_print && !receipt.handover_by_name
      ? '(Tulis Manual)'
      : receipt.handover_by_name || '-';
  const toText =
    receipt.receiver_manual_print && !receipt.receiver_name
      ? '(Tulis Manual)'
      : `${receipt.receiver_name || '-'}${receipt.receiver_nik ? ` (${receipt.receiver_nik})` : ''}`;
  const lines = [
    `No: ${receipt.document_number}`,
    `Tgl: ${formatDateID(receipt.handover_date)}`,
    `Dari: ${fromText}`,
    `Ke: ${toText}`,
    `Barang (${receipt.items.length}):`,
  ];
  receipt.items.forEach((it, idx) => {
    const codePart = it.asset_code ? `[${it.asset_code}] ` : '';
    const snPart = it.serial_number ? ` SN:${it.serial_number}` : '';
    lines.push(`${idx + 1}. ${codePart}${it.asset_name} x${it.quantity} (${it.condition_out})${snPart}`);
  });
  return lines.join('\n');
}

export function downloadCSV(
  filename: string,
  headers: string[],
  rows: (string | number | null | undefined)[][]
): void {
  const escapeCell = (val: string | number | null | undefined) => {
    const s = val === null || val === undefined ? '' : String(val);
    if (/[",\n\r;]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csv = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(',')),
  ].join('\r\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let current = '';
  let inQuotes = false;
  const clean = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',' || ch === ';') {
        row.push(current.trim());
        current = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(current.trim());
        rows.push(row);
        row = [];
        current = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(current.trim());
        rows.push(row);
        row = [];
        current = '';
      } else {
        current += ch;
      }
    }
  }
  if (current.length > 0 || row.length > 0) {
    row.push(current.trim());
    rows.push(row);
  }
  return rows.filter((r) => r.some((cell) => cell !== ''));
}
