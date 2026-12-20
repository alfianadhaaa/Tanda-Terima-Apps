import React, { useMemo, useState } from 'react';
import { X, Printer, Pencil, Copy, Trash2 } from 'lucide-react';
import { Receipt } from '../types';
import { buildReceiptQrPayload, formatDateID, getStatusTextClass } from '../lib/format';
import { QrCodeSvg } from './QrCodeSvg';

interface ReceiptDetailModalProps {
  receipt: Receipt;
  onClose: () => void;
  onPrint: (r: Receipt) => void;
  onEdit: (r: Receipt) => void;
  onDuplicate: (r: Receipt) => void;
  onDelete: (id: number) => Promise<void>;
}

export const ReceiptDetailModal: React.FC<ReceiptDetailModalProps> = ({
  receipt,
  onClose,
  onPrint,
  onEdit,
  onDuplicate,
  onDelete,
}) => {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const qrPayload = useMemo(() => buildReceiptQrPayload(receipt), [receipt]);

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      await onDelete(receipt.id);
      onClose();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 bg-slate-950/75 backdrop-blur-sm overflow-y-auto p-4 md:p-6 flex items-start justify-center"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl glass-panel rounded-2xl p-5 sm:p-7 shadow-2xl my-4 sm:my-6 space-y-6 animate-enter"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Detail */}
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-white/10">
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="font-mono-num text-xl font-bold text-slate-900 dark:text-white">
                {receipt.document_number}
              </h2>
              <span className="text-slate-400">·</span>
              <span className={`text-xs font-semibold ${getStatusTextClass(receipt.status)}`}>
                {receipt.status}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Tanggal Serah Terima: <span className="font-mono-num">{formatDateID(receipt.handover_date)}</span>
              {receipt.location ? ` · Lokasi: ${receipt.location}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 transition-colors"
            aria-label="Tutup detail"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Info Pihak & QR Detail */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-5 glass-panel-subtle rounded-xl p-4 space-y-1 text-xs">
            <div className="font-bold text-[#1F4EAA] dark:text-sky-400 mb-1.5">
              Yang Menyerahkan
            </div>
            {receipt.handover_manual_print || !receipt.handover_by_name ? (
              <div className="text-slate-500 dark:text-slate-400 italic">
                Ditulis manual pada hasil cetak
              </div>
            ) : (
              <>
                <div className="font-semibold text-sm text-slate-900 dark:text-white">
                  {receipt.handover_by_name}
                </div>
                <div className="text-slate-600 dark:text-slate-300">
                  {receipt.handover_by_position || '-'}
                </div>
                <div className="text-slate-500 dark:text-slate-400">
                  {receipt.handover_by_department || '-'}
                </div>
              </>
            )}
          </div>

          <div className="md:col-span-5 glass-panel-subtle rounded-xl p-4 space-y-1 text-xs">
            <div className="font-bold text-[#1F4EAA] dark:text-sky-400 mb-1.5">
              Yang Menerima
            </div>
            {receipt.receiver_manual_print || !receipt.receiver_name ? (
              <div className="text-slate-500 dark:text-slate-400 italic">
                Ditulis manual pada hasil cetak
              </div>
            ) : (
              <>
                <div className="font-semibold text-sm text-slate-900 dark:text-white">
                  {receipt.receiver_name}
                  {receipt.receiver_nik ? (
                    <span className="font-mono-num text-xs font-normal text-slate-500 dark:text-slate-400">
                      {' '}({receipt.receiver_nik})
                    </span>
                  ) : null}
                </div>
                <div className="text-slate-600 dark:text-slate-300">
                  {[receipt.receiver_position, receipt.receiver_department].filter(Boolean).join(' · ') || '-'}
                </div>
                <div className="text-slate-500 dark:text-slate-400 font-mono-num">
                  {receipt.receiver_contact || '-'}
                </div>
              </>
            )}
          </div>

          <div className="md:col-span-2 glass-panel-subtle rounded-xl p-3 flex flex-col items-center justify-center text-center">
            <div className="bg-white p-1.5 rounded-lg border border-slate-200">
              <QrCodeSvg value={qrPayload} size={74} />
            </div>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-1.5 leading-tight">
              QR Memuat List Barang
            </span>
          </div>
        </div>

        {(receipt.purpose || receipt.notes) && (
          <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
            {receipt.purpose && (
              <div>
                <span className="font-semibold text-slate-800 dark:text-slate-100">Keperluan: </span>
                {receipt.purpose}
              </div>
            )}
            {receipt.notes && (
              <div>
                <span className="font-semibold text-slate-800 dark:text-slate-100">Memo Tambahan: </span>
                {receipt.notes}
              </div>
            )}
          </div>
        )}

        {/* Daftar Barang */}
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-white/10">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[#1F4EAA] text-white text-left">
                <th className="py-2.5 px-3 w-10 text-center">No</th>
                <th className="py-2.5 px-3">Kode Aset</th>
                <th className="py-2.5 px-3">Nama Barang & Merek</th>
                <th className="py-2.5 px-3">No. Seri</th>
                <th className="py-2.5 px-3 text-center">Jml</th>
                <th className="py-2.5 px-3">Kondisi</th>
                <th className="py-2.5 px-3">Kelengkapan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-white/10">
              {receipt.items.map((it, idx) => (
                <tr key={it.id || idx}>
                  <td className="py-2.5 px-3 text-center font-mono-num text-slate-500 dark:text-slate-400">
                    {idx + 1}
                  </td>
                  <td className="py-2.5 px-3 font-mono-num text-slate-700 dark:text-slate-200">
                    {it.asset_code || '-'}
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="font-semibold text-slate-900 dark:text-white">{it.asset_name}</div>
                    {(it.brand || it.category) && (
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {[it.brand, it.category].filter(Boolean).join(' · ')}
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 px-3 font-mono-num text-slate-600 dark:text-slate-300">
                    {it.serial_number || '-'}
                  </td>
                  <td className="py-2.5 px-3 text-center font-mono-num font-semibold text-slate-900 dark:text-white">
                    {it.quantity}
                  </td>
                  <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">{it.condition_out}</td>
                  <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">
                    {[it.accessories, it.notes].filter(Boolean).join(' — ') || '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Konfirmasi Hapus Inline */}
        {confirmDelete ? (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs text-rose-700 dark:text-rose-200">
              Yakin membatalkan dokumen <strong>{receipt.document_number}</strong>? Nomor urut tidak akan dipakai ulang dan aset dikembalikan ke Tersedia.
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-4 py-2 rounded-full text-xs font-semibold bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-slate-200"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-full text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white disabled:opacity-50"
              >
                {deleting ? 'Membatalkan...' : 'Ya, Batalkan Dokumen'}
              </button>
            </div>
          </div>
        ) : (
          /* Baris Tombol Aksi Modal */
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-white/10">
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold text-rose-600 dark:text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Batalkan / Hapus
            </button>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onDuplicate(receipt);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-700 dark:text-slate-200 transition-colors"
              >
                <Copy className="w-3.5 h-3.5" />
                Duplikat
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(receipt);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-700 dark:text-slate-200 transition-colors"
              >
                <Pencil className="w-3.5 h-3.5" />
                Ubah
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onPrint(receipt);
                }}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-semibold bg-[#1F4EAA] hover:bg-[#2A61CC] text-white transition-colors"
              >
                <Printer className="w-4 h-4" />
                Cetak / Simpan PDF
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
