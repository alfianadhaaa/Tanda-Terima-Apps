import React, { useMemo, useState } from 'react';
import { Plus, Search, Download, ArrowUpDown, RotateCcw, FileText } from 'lucide-react';
import { Receipt } from '../types';
import { downloadCSV, formatDateID, getStatusTextClass } from '../lib/format';

interface ReceiptsViewProps {
  receipts: Receipt[];
  onCreateNew: () => void;
  onSelectReceipt: (r: Receipt) => void;
}

export const ReceiptsView: React.FC<ReceiptsViewProps> = ({
  receipts,
  onCreateNew,
  onSelectReceipt,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Diterbitkan' | 'Draft'>('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortKey, setSortKey] = useState<'id' | 'date' | 'number' | 'receiver'>('id');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const perPage = 10;

  const hasFilters = Boolean(search || statusFilter !== 'ALL' || dateFrom || dateTo);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = receipts.filter((r) => {
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (dateFrom && r.handover_date < dateFrom) return false;
      if (dateTo && r.handover_date > dateTo) return false;
      if (q) {
        const hitHeader =
          r.document_number.toLowerCase().includes(q) ||
          r.handover_by_name.toLowerCase().includes(q) ||
          r.receiver_name.toLowerCase().includes(q) ||
          r.receiver_department.toLowerCase().includes(q) ||
          r.location.toLowerCase().includes(q);
        const hitItem = r.items.some(
          (it) =>
            it.asset_name.toLowerCase().includes(q) ||
            it.asset_code.toLowerCase().includes(q) ||
            it.serial_number.toLowerCase().includes(q)
        );
        if (!hitHeader && !hitItem) return false;
      }
      return true;
    });

    const dir = sortDir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      if (sortKey === 'date') return a.handover_date.localeCompare(b.handover_date) * dir;
      if (sortKey === 'number') return a.document_number.localeCompare(b.document_number) * dir;
      if (sortKey === 'receiver') return a.receiver_name.localeCompare(b.receiver_name) * dir;
      return (a.id - b.id) * dir;
    });
  }, [receipts, search, statusFilter, dateFrom, dateTo, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const paged = filtered.slice((page - 1) * perPage, page * perPage);

  const toggleSort = (key: 'id' | 'date' | 'number' | 'receiver') => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('ALL');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  const handleExportCsv = () => {
    downloadCSV(
      `daftar-tanda-terima-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Nomor Dokumen',
        'Tanggal Serah',
        'Yang Menyerahkan',
        'Yang Menerima',
        'Site',
        'Lokasi',
        'Daftar Barang',
        'Status',
      ],
      filtered.map((r) => [
        r.document_number,
        formatDateID(r.handover_date),
        r.handover_by_name,
        r.receiver_name,
        r.receiver_department,
        r.location,
        r.items.map((it) => `${it.asset_code || '-'} ${it.asset_name} (${it.quantity})`).join('; '),
        r.status,
      ])
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4 animate-enter">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Daftar Tanda Terima
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Klik baris dokumen untuk membuka detail barang, QR Code, dan menu aksi.
          </p>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold bg-slate-200/80 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-800 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            Ekspor CSV
          </button>
          <button
            type="button"
            onClick={onCreateNew}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold bg-[#1F4EAA] hover:bg-[#2A61CC] text-white transition-all hover:shadow-lg hover:shadow-[#1F4EAA]/25 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Buat Tanda Terima
          </button>
        </div>
      </div>

      {/* Filter Bento Bar */}
      <div className="glass-panel rounded-2xl p-4 space-y-3 animate-enter-d1">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Segmented Control Status */}
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900/80 border border-slate-200/80 dark:border-white/10">
            {([
              { value: 'ALL', label: 'Semua' },
              { value: 'Diterbitkan', label: 'Diterbitkan' },
              { value: 'Draft', label: 'Draft' },
            ] as const).map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.value);
                  setPage(1);
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === tab.value
                    ? 'bg-[#1F4EAA] text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono-num">{filtered.length} dokumen</span>
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1F4EAA] dark:text-sky-300 hover:underline"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-6">
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Pencarian Cepat
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Nomor dokumen, penyerah, penerima, barang, no. seri..."
                className="w-full rounded-xl ui-input pl-9 pr-3 py-2 text-xs"
              />
            </div>
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Dari Tanggal
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl ui-input px-3 py-2 text-xs"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Sampai Tanggal
            </label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl ui-input px-3 py-2 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Daftar Dokumen: Mobile Card List + Desktop Table */}
      <div className="glass-panel rounded-2xl p-4 sm:p-5 animate-enter-d2">
        {/* Mobile Card View */}
        <div className="md:hidden divide-y divide-slate-200/80 dark:divide-white/8">
          {paged.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <FileText className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Belum ada dokumen tanda terima yang sesuai filter.
              </p>
              <button
                type="button"
                onClick={onCreateNew}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#1F4EAA] text-white"
              >
                <Plus className="w-3.5 h-3.5" />
                Buat Tanda Terima
              </button>
            </div>
          ) : (
            paged.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => onSelectReceipt(r)}
                className="w-full py-3.5 text-left space-y-1.5 active:bg-slate-100 dark:active:bg-white/5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-num text-xs font-bold text-[#1F4EAA] dark:text-sky-300">
                    {r.document_number}
                  </span>
                  <span className={`text-xs font-semibold ${getStatusTextClass(r.status)}`}>
                    {r.status}
                  </span>
                </div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  {r.receiver_manual_print || !r.receiver_name ? (
                    <span className="italic text-slate-500 dark:text-slate-400">Ditulis Manual</span>
                  ) : (
                    r.receiver_name
                  )}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap gap-x-2">
                  <span className="font-mono-num">{formatDateID(r.handover_date)}</span>
                  <span>·</span>
                  <span>
                    Dari{' '}
                    {r.handover_manual_print || !r.handover_by_name
                      ? 'Ditulis Manual'
                      : r.handover_by_name}
                  </span>
                  <span>·</span>
                  <span>{r.items[0]?.asset_name || '-'}</span>
                  {r.items.length > 1 && <span>(+{r.items.length - 1})</span>}
                </div>
              </button>
            ))
          )}
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#1F4EAA] text-white text-left text-xs">
                <th className="py-3 px-3 rounded-tl-lg font-semibold">
                  <button
                    type="button"
                    onClick={() => toggleSort('number')}
                    className="inline-flex items-center gap-1 hover:opacity-90"
                  >
                    Nomor Dokumen <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-3 font-semibold">
                  <button
                    type="button"
                    onClick={() => toggleSort('date')}
                    className="inline-flex items-center gap-1 hover:opacity-90"
                  >
                    Tanggal <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-3 font-semibold">Yang Menyerahkan</th>
                <th className="py-3 px-3 font-semibold">
                  <button
                    type="button"
                    onClick={() => toggleSort('receiver')}
                    className="inline-flex items-center gap-1 hover:opacity-90"
                  >
                    Yang Menerima <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-3 font-semibold">Barang / Aset</th>
                <th className="py-3 px-3 rounded-tr-lg font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 dark:divide-white/5">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                    Belum ada dokumen tanda terima yang sesuai filter.
                  </td>
                </tr>
              ) : (
                paged.map((r) => (
                  <tr
                    key={r.id}
                    onClick={() => onSelectReceipt(r)}
                    className="cursor-pointer hover:bg-[#1F4EAA]/6 dark:hover:bg-white/5 transition-colors"
                  >
                    <td className="py-3 px-3 font-mono-num text-xs font-semibold text-[#1F4EAA] dark:text-sky-300">
                      {r.document_number}
                    </td>
                    <td className="py-3 px-3 font-mono-num text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {formatDateID(r.handover_date)}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-700 dark:text-slate-300">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {r.handover_manual_print || !r.handover_by_name ? (
                          <span className="italic text-slate-500 dark:text-slate-400">Ditulis Manual</span>
                        ) : (
                          r.handover_by_name
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {r.handover_by_department || '-'}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-medium text-xs text-slate-900 dark:text-white">
                        {r.receiver_manual_print || !r.receiver_name ? (
                          <span className="italic text-slate-500 dark:text-slate-400">Ditulis Manual</span>
                        ) : (
                          r.receiver_name
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {[r.receiver_department, r.location].filter(Boolean).join(' · ') || '-'}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-700 dark:text-slate-300">
                      <div className="font-medium">{r.items[0]?.asset_name || '-'}</div>
                      {r.items.length > 1 && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          +{r.items.length - 1} barang lainnya
                        </div>
                      )}
                    </td>
                    <td className={`py-3 px-3 text-xs font-semibold ${getStatusTextClass(r.status)}`}>
                      {r.status}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 mt-4 border-t border-slate-200/80 dark:border-white/10 text-xs text-slate-500 dark:text-slate-400">
            <span>
              Menampilkan {(page - 1) * perPage + 1}–{Math.min(page * perPage, filtered.length)} dari{' '}
              {filtered.length} dokumen
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 disabled:opacity-40 text-slate-800 dark:text-white"
              >
                Sebelumnya
              </button>
              <span className="font-mono-num">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 disabled:opacity-40 text-slate-800 dark:text-white"
              >
                Berikutnya
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
