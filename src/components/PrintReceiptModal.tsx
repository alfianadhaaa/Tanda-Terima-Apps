import React, { useMemo, useState } from 'react';
import { Printer, X, Info } from 'lucide-react';
import { AppSettings, Receipt } from '../types';
import { buildReceiptQrPayload, formatDateID, formatDateTimeID } from '../lib/format';
import { QrCodeSvg } from './QrCodeSvg';
import { apiFetch } from '../lib/api';

interface PrintReceiptModalProps {
  receipt: Receipt;
  settings: AppSettings;
  onClose: () => void;
  onPrinted: () => void;
}

export const PrintReceiptModal: React.FC<PrintReceiptModalProps> = ({
  receipt,
  settings,
  onClose,
  onPrinted,
}) => {
  const [paper, setPaper] = useState<'A4' | 'A5'>(settings.default_paper_size || 'A4');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>(
    settings.default_orientation || 'portrait'
  );
  const [showDuplicate, setShowDuplicate] = useState<boolean>(
    settings.duplicate_watermark && (receipt.print_count || 0) > 0
  );

  const docTitle = settings.document_title || 'TANDA TERIMA WAREHOUSE ASET';
  const isCompact = paper === 'A5';
  const qrPayload = useMemo(() => buildReceiptQrPayload(receipt), [receipt]);
  const noteLines = useMemo(
    () =>
      (settings.document_notes || '')
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean),
    [settings.document_notes]
  );

  const sheetWidthClass =
    paper === 'A4'
      ? orientation === 'portrait'
        ? 'max-w-[210mm]'
        : 'max-w-[297mm]'
      : orientation === 'portrait'
        ? 'max-w-[148mm]'
        : 'max-w-[210mm]';

  const handlePrint = async () => {
    try {
      await apiFetch(`/api/receipts/${receipt.id}/print`, { method: 'POST' });
      onPrinted();
    } catch {
      // lanjutkan dialog cetak browser
    }
    window.print();
  };

  const signatureRoles: { key: 'penyerah' | 'penerima' | 'mengetahui'; label: string }[] = [
    { key: 'penyerah', label: 'Yang Menyerahkan,' },
    { key: 'penerima', label: 'Yang Menerima,' },
  ];
  if (receipt.show_mengetahui) {
    signatureRoles.push({ key: 'mengetahui', label: 'Mengetahui,' });
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 overflow-y-auto print-only-container">
      <style>{`@page { size: ${paper} ${orientation}; margin: ${isCompact ? '7mm' : '9mm'}; }`}</style>

      {/* Toolbar Pratinjau */}
      <div className="no-print sticky top-0 z-20 bg-[#071128]/95 backdrop-blur-md border-b border-white/10 px-6 py-3.5">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-white/10 hover:bg-white/15 text-slate-200 transition-colors"
            >
              <X className="w-4 h-4" />
              Tutup
            </button>
            <div className="flex items-center gap-1 bg-slate-900/80 p-1 rounded-lg border border-white/10">
              {(['A4', 'A5'] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setPaper(sz)}
                  className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                    paper === sz ? 'bg-[#1F4EAA] text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1 bg-slate-900/80 p-1 rounded-lg border border-white/10">
              {(['portrait', 'landscape'] as const).map((or) => (
                <button
                  key={or}
                  type="button"
                  onClick={() => setOrientation(or)}
                  className={`px-3 py-1 rounded-md text-xs font-semibold capitalize transition-colors ${
                    orientation === or ? 'bg-[#1F4EAA] text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {or}
                </button>
              ))}
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer ml-1">
              <input
                type="checkbox"
                checked={showDuplicate}
                onChange={(e) => setShowDuplicate(e.target.checked)}
                className="rounded border-slate-500 accent-[#1F4EAA]"
              />
              Cap Duplikat/Salinan
            </label>
          </div>

          <div className="flex items-center gap-4">
            <span className="hidden lg:inline-flex items-center gap-1.5 text-xs text-slate-400">
              <Info className="w-3.5 h-3.5 text-sky-400" />
              Pilih &ldquo;Simpan sebagai PDF&rdquo; di dialog cetak untuk ekspor PDF.
            </span>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold bg-[#1F4EAA] hover:bg-[#2A61CC] text-white transition-colors"
            >
              <Printer className="w-4 h-4" />
              Cetak / Simpan PDF
            </button>
          </div>
        </div>
      </div>

      {/* Lembar Dokumen Putih Formal */}
      <div className="py-6 px-4 print:p-0">
        <div
          className={`print-sheet relative mx-auto bg-white text-slate-900 shadow-2xl flex flex-col ${sheetWidthClass} ${
            paper === 'A4'
              ? orientation === 'portrait'
                ? 'min-h-[276mm]'
                : 'min-h-[189mm]'
              : ''
          } ${
            isCompact ? 'p-[7mm] text-[8.5px] leading-tight' : 'p-[9mm] text-[9.5px] leading-snug'
          }`}
        >
          {showDuplicate && (
            <div
              aria-hidden="true"
              className="pointer-events-none fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-24 border-4 border-slate-400/25 px-6 py-2 text-4xl font-extrabold tracking-widest text-slate-400/25 select-none"
            >
              DUPLIKAT / SALINAN
            </div>
          )}

          {/* Kop Perusahaan + QR Detail Barang */}
          <div className="flex items-start justify-between gap-3 border-b-2 border-[#1F4EAA] pb-2 mb-2.5">
            <div className="space-y-0.5">
              <img
                src={settings.logo_url || '/assets/img/logo.png'}
                alt="Logo Perusahaan"
                className={isCompact ? 'h-5 object-contain' : 'h-6 object-contain'}
                referrerPolicy="no-referrer"
              />
              <div className={`font-bold text-slate-900 ${isCompact ? 'text-[10px]' : 'text-[11px]'}`}>
                {settings.company_name}
              </div>
              <div className="text-[8.5px] text-slate-600 leading-tight max-w-md">
                {settings.company_address}
              </div>
            </div>
            <div className="shrink-0 text-right flex flex-col items-end">
              <QrCodeSvg value={qrPayload} size={isCompact ? 54 : 68} />
              <div className="text-[7px] font-mono text-slate-500 mt-0.5">
                Scan untuk detail &amp; daftar barang
              </div>
            </div>
          </div>

          {/* Judul Dokumen */}
          <div className="text-center mb-2.5">
            <h1
              className={`font-extrabold tracking-wide text-slate-900 ${
                isCompact ? 'text-xs' : 'text-sm'
              }`}
            >
              {docTitle}
            </h1>
            <div className="font-mono text-[9.5px] font-semibold text-slate-800 mt-0.5">
              Nomor: {receipt.document_number}
            </div>
            <div className="text-[9px] text-slate-600">
              Tanggal Serah Terima:{' '}
              <span className="font-semibold text-slate-900">
                {formatDateID(receipt.handover_date)}
              </span>
            </div>
          </div>

          {/* Informasi Kedua Pihak */}
          <div className="grid grid-cols-2 gap-2 mb-2.5">
            <div className="border border-slate-300 px-2.5 py-2">
              <div className="font-bold text-[#1F4EAA] text-[8.5px] tracking-wide mb-1">
                YANG MENYERAHKAN
              </div>
              {receipt.handover_manual_print || !receipt.handover_by_name ? (
                <div className="space-y-1 leading-tight text-slate-700 pt-0.5">
                  <div className="flex items-end gap-1.5">
                    <span className="text-slate-500 shrink-0 w-11">Nama</span>
                    <span>:</span>
                    <span className="flex-1 border-b border-dotted border-slate-500 h-3" />
                  </div>
                  <div className="flex items-end gap-1.5">
                    <span className="text-slate-500 shrink-0 w-11">Jabatan</span>
                    <span>:</span>
                    <span className="flex-1 border-b border-dotted border-slate-500 h-3" />
                  </div>
                  <div className="flex items-end gap-1.5">
                    <span className="text-slate-500 shrink-0 w-11">Site</span>
                    <span>:</span>
                    <span className="flex-1 border-b border-dotted border-slate-500 h-3" />
                  </div>
                </div>
              ) : (
                <div className="space-y-0.5 leading-tight">
                  <div>
                    <span className="text-slate-500">Nama:</span>{' '}
                    <span className="font-semibold">{receipt.handover_by_name}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Jabatan:</span> {receipt.handover_by_position || '-'}
                  </div>
                  <div>
                    <span className="text-slate-500">Site / Divisi:</span>{' '}
                    {receipt.handover_by_department || '-'}
                  </div>
                </div>
              )}
            </div>

            <div className="border border-slate-300 px-2.5 py-2">
              <div className="font-bold text-[#1F4EAA] text-[8.5px] tracking-wide mb-1">
                YANG MENERIMA
              </div>
              {receipt.receiver_manual_print || !receipt.receiver_name ? (
                <div className="space-y-1 leading-tight text-slate-700 pt-0.5">
                  <div className="flex items-end gap-1.5">
                    <span className="text-slate-500 shrink-0 w-11">Nama</span>
                    <span>:</span>
                    <span className="flex-1 border-b border-dotted border-slate-500 h-3" />
                  </div>
                  <div className="flex items-end gap-1.5">
                    <span className="text-slate-500 shrink-0 w-11">Site</span>
                    <span>:</span>
                    <span className="flex-1 border-b border-dotted border-slate-500 h-3" />
                  </div>
                  <div className="flex items-end gap-1.5">
                    <span className="text-slate-500 shrink-0 w-11">Kontak</span>
                    <span>:</span>
                    <span className="flex-1 border-b border-dotted border-slate-500 h-3" />
                  </div>
                </div>
              ) : (
                <div className="space-y-0.5 leading-tight">
                  <div>
                    <span className="text-slate-500">Nama:</span>{' '}
                    <span className="font-semibold">{receipt.receiver_name}</span>
                    {receipt.receiver_nik ? ` (${receipt.receiver_nik})` : ''}
                  </div>
                  <div>
                    <span className="text-slate-500">Site:</span>{' '}
                    {receipt.receiver_department || '-'}
                    {receipt.receiver_position ? ` (${receipt.receiver_position})` : ''}
                  </div>
                  <div>
                    <span className="text-slate-500">Kontak / Lokasi:</span>{' '}
                    {receipt.receiver_contact || '-'} · {receipt.location || '-'}
                  </div>
                </div>
              )}
            </div>
          </div>

          {(receipt.purpose || (receipt.location && (receipt.receiver_manual_print || !receipt.receiver_name))) && (
            <div className="mb-2 flex flex-wrap gap-x-5 gap-y-0.5 text-[9px] text-slate-700">
              {receipt.location && (receipt.receiver_manual_print || !receipt.receiver_name) && (
                <div>
                  <span className="font-semibold">Lokasi / Unit Penempatan:</span> {receipt.location}
                </div>
              )}
              {receipt.purpose && (
                <div>
                  <span className="font-semibold">Keperluan:</span> {receipt.purpose}
                </div>
              )}
            </div>
          )}

          {/* Tabel Barang */}
          <table className={`mb-2.5 border border-slate-300 ${isCompact ? 'text-[8px]' : 'text-[8.5px]'} leading-tight`}>
            <thead>
              <tr className="bg-slate-100 text-slate-900">
                <th className="border border-slate-300 px-1.5 py-1 text-center w-7">No</th>
                <th className="border border-slate-300 px-1.5 py-1 text-left">Nama Barang</th>
                <th className="border border-slate-300 px-1.5 py-1 text-left">Merek</th>
                <th className="border border-slate-300 px-1.5 py-1 text-center w-9">Jml</th>
                <th className="border border-slate-300 px-1.5 py-1 text-left">Kondisi</th>
                <th className="border border-slate-300 px-1.5 py-1 text-left">Kelengkapan / Ket.</th>
              </tr>
            </thead>
            <tbody>
              {receipt.items.map((it, idx) => (
                <tr key={it.id || idx}>
                  <td className="border border-slate-300 px-1.5 py-1 text-center font-mono">
                    {idx + 1}
                  </td>
                  <td className="border border-slate-300 px-1.5 py-1 font-medium text-slate-900">
                    {it.asset_name}
                  </td>
                  <td className="border border-slate-300 px-1.5 py-1 text-slate-700">
                    {it.brand || '-'}
                  </td>
                  <td className="border border-slate-300 px-1.5 py-1 text-center font-mono">
                    {it.quantity}
                  </td>
                  <td className="border border-slate-300 px-1.5 py-1">{it.condition_out}</td>
                  <td className="border border-slate-300 px-1.5 py-1">
                    {[it.accessories, it.notes].filter(Boolean).join(' — ') || '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Catatan Resmi Dokumen (menggantikan Ketentuan) */}
          <div className="border border-slate-300 px-2.5 py-1.5 mb-3 text-[8.5px] text-slate-800 leading-snug">
            <div className="font-bold text-slate-900 mb-0.5">Catatan :</div>
            <div className="space-y-0.5">
              {noteLines.map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </div>
            {receipt.notes && (
              <div className="mt-1 pt-1 border-t border-slate-200 text-slate-700">
                <span className="font-semibold text-slate-900">Keterangan Tambahan: </span>
                {receipt.notes}
              </div>
            )}
          </div>

          {/* Blok Tanda Tangan */}
          <div
            className="signature-block grid gap-3 text-center mt-3 text-[9px]"
            style={{ gridTemplateColumns: `repeat(${signatureRoles.length}, minmax(0, 1fr))` }}
          >
            {signatureRoles.map(({ key, label }) => {
              const sig = receipt.signatures?.[key];
              const isManualParty =
                (key === 'penyerah' && (receipt.handover_manual_print || !receipt.handover_by_name)) ||
                (key === 'penerima' && (receipt.receiver_manual_print || !receipt.receiver_name));
              const resolvedName =
                sig?.signer_name ||
                (key === 'penyerah'
                  ? receipt.handover_by_name
                  : key === 'penerima'
                    ? receipt.receiver_name
                    : settings.mengetahui_name);
              const resolvedPos =
                sig?.signer_position ||
                (key === 'penyerah'
                  ? receipt.handover_by_position
                  : key === 'penerima'
                    ? receipt.receiver_position
                    : settings.mengetahui_position);

              return (
                <div key={key} className="flex flex-col items-center">
                  <div className="text-slate-700">{label}</div>
                  <div className={`${isCompact ? 'h-11' : 'h-13'} w-full flex items-center justify-center my-1`}>
                    {!isManualParty && sig?.mode === 'digital' && sig.signature_data ? (
                      <img
                        src={sig.signature_data}
                        alt={`Tanda tangan ${key}`}
                        className="max-h-full max-w-[120px] object-contain"
                      />
                    ) : null}
                  </div>
                  {isManualParty ? (
                    <div className="w-36 max-w-full border-b border-dotted border-slate-700 h-2" />
                  ) : (
                    <>
                      <div className="font-bold text-slate-900 underline underline-offset-2">
                        {resolvedName}
                      </div>
                      <div className="text-[8.5px] text-slate-600">{resolvedPos}</div>
                    </>
                  )}
                </div>
              );
            })}
          </div>

          {/* Footer Dokumen */}
          <div className={paper === 'A4' ? 'mt-auto pt-6' : 'mt-4'}>
            <div className="pt-1.5 border-t border-slate-300 flex flex-wrap items-center justify-between gap-2 text-[8px] text-slate-500">
              <span>{settings.footer_text}</span>
              <span className="font-mono">
                {receipt.document_number} · Dicetak: {formatDateTimeID(new Date().toISOString())}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
