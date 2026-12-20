import React, { useState } from 'react';
import { Plus, FileText, Package, Users, ArrowUpRight, ChevronRight } from 'lucide-react';
import { DashboardStats, Receipt } from '../types';
import { formatDateID, getStatusTextClass } from '../lib/format';
import type { NavKey } from '../App';

interface DashboardViewProps {
  stats: DashboardStats;
  onCreateNew: () => void;
  onSelectReceipt: (r: Receipt) => void;
  onNavigate?: (nav: NavKey) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  stats,
  onCreateNew,
  onSelectReceipt,
  onNavigate,
}) => {
  const maxVal = Math.max(1, ...stats.monthlySeries.map((s) => s.count));
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const activePoint =
    hoveredIdx !== null
      ? stats.monthlySeries[hoveredIdx]
      : stats.monthlySeries[stats.monthlySeries.length - 1];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 animate-enter">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Dashboard Warehouse Aset
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Ringkasan penerbitan tanda terima, katalog inventaris, dan transaksi terbaru.
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateNew}
          className="hidden sm:inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold bg-[#1F4EAA] hover:bg-[#2A61CC] text-white transition-all duration-150 hover:shadow-lg hover:shadow-[#1F4EAA]/25 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Buat Tanda Terima
        </button>
      </div>

      {/* Bento Grid Row 1: Featured Hero Bento + 3 Metric Tiles */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 animate-enter-d1">
        {/* Hero Spotlight Card */}
        <div className="lg:col-span-5 rounded-2xl p-6 bg-gradient-to-br from-[#1F4EAA] via-[#194294] to-[#0F275C] text-white relative overflow-hidden flex flex-col justify-between shadow-lg shadow-[#1F4EAA]/15">
          <svg
            aria-hidden="true"
            className="absolute -right-12 -top-12 w-52 h-52 text-white/10 pointer-events-none"
            viewBox="0 0 200 200"
            fill="none"
          >
            <circle cx="100" cy="100" r="85" stroke="currentColor" strokeWidth="1" />
            <circle cx="100" cy="100" r="56" stroke="currentColor" strokeWidth="1" />
          </svg>

          <div className="relative z-10">
            <div className="text-xs font-medium text-blue-100/80">
              Dokumen Terbit Bulan Ini
            </div>
            <div className="mt-2 flex items-baseline gap-3">
              <span className="font-display text-4xl sm:text-5xl font-bold tabular-nums tracking-tight">
                {stats.monthlyReceipts}
              </span>
              <span className="text-xs text-blue-100/80">
                dari {stats.totalIssued} total aktif
              </span>
            </div>
          </div>

          <div className="relative z-10 mt-6 pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onCreateNew}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-white text-[#1F4EAA] hover:bg-blue-50 transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Terbitkan Baru
            </button>
            <button
              type="button"
              onClick={() => onNavigate?.('receipts')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-100 hover:text-white transition-colors whitespace-nowrap"
            >
              <span>Buka Daftar Dokumen</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 3 Interactive Bento Tiles */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => onNavigate?.('receipts')}
            className="text-left glass-panel rounded-2xl p-5 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 group"
          >
            <div className="flex items-center justify-between gap-2 w-full">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Total Terbit
              </span>
              <span className="w-9 h-9 rounded-xl bg-[#1F4EAA]/10 dark:bg-[#1F4EAA]/25 text-[#1F4EAA] dark:text-sky-300 flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-4">
              <div className="font-display text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
                {stats.totalIssued}
              </div>
              <div className="mt-1 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Seluruh tanda terima</span>
                <ChevronRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-[#1F4EAA] dark:text-sky-300" />
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate?.('assets')}
            className="text-left glass-panel rounded-2xl p-5 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 group"
          >
            <div className="flex items-center justify-between gap-2 w-full">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Master Aset
              </span>
              <span className="w-9 h-9 rounded-xl bg-sky-500/10 dark:bg-sky-500/20 text-sky-600 dark:text-sky-300 flex items-center justify-center shrink-0">
                <Package className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-4">
              <div className="font-display text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
                {stats.totalAssets}
              </div>
              <div className="mt-1 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>{stats.usedAssetsCount} unit tercatat</span>
                <ChevronRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-sky-600 dark:text-sky-300" />
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate?.('employees')}
            className="text-left glass-panel rounded-2xl p-5 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 group"
          >
            <div className="flex items-center justify-between gap-2 w-full">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Penerima &amp; Site
              </span>
              <span className="w-9 h-9 rounded-xl bg-violet-500/10 dark:bg-violet-500/20 text-[#6C47FF] dark:text-violet-300 flex items-center justify-center shrink-0">
                <Users className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-4">
              <div className="font-display text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
                {stats.totalEmployees}
              </div>
              <div className="mt-1 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Daftar penerima aktif</span>
                <ChevronRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-[#6C47FF] dark:text-violet-300" />
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* Bento Grid Row 2: Grafik 6 Bulan + 5 Transaksi Terbaru */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 animate-enter-d2">
        <div className="lg:col-span-5 glass-panel rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Tren 6 Bulan Terakhir
            </h2>
            {activePoint && (
              <span className="font-mono-num text-xs font-medium text-[#1F4EAA] dark:text-sky-300">
                {activePoint.month} · {activePoint.count} dokumen
              </span>
            )}
          </div>
          <svg
            viewBox="0 0 420 205"
            className="w-full h-auto"
            role="img"
            aria-label="Grafik bulanan tanda terima"
          >
            <defs>
              <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3B82F6" />
                <stop offset="100%" stopColor="#1F4EAA" />
              </linearGradient>
              <linearGradient id="barGradActive" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#60A5FA" />
                <stop offset="100%" stopColor="#2563EB" />
              </linearGradient>
            </defs>

            {[0, 0.5, 1].map((ratio, i) => {
              const y = 160 - ratio * 125;
              const labelVal = Math.round(maxVal * ratio);
              return (
                <g key={i}>
                  <line
                    x1="34"
                    y1={y}
                    x2="405"
                    y2={y}
                    stroke="currentColor"
                    strokeOpacity={0.09}
                    strokeDasharray="3 3"
                  />
                  <text
                    x="24"
                    y={y + 4}
                    fill="currentColor"
                    fillOpacity={0.5}
                    fontSize="10"
                    textAnchor="end"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {labelVal}
                  </text>
                </g>
              );
            })}

            {stats.monthlySeries.map((item, idx) => {
              const x = 50 + idx * 58;
              const h = (item.count / maxVal) * 125;
              const barH = Math.max(6, h);
              const isHover = hoveredIdx === idx;
              return (
                <g
                  key={item.month}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="cursor-pointer"
                >
                  <rect
                    x={x - 6}
                    y="25"
                    width="42"
                    height="145"
                    fill="transparent"
                  />
                  <rect
                    x={x}
                    y={160 - barH}
                    width="30"
                    height={barH}
                    rx="8"
                    fill={isHover ? 'url(#barGradActive)' : 'url(#barGrad)'}
                    opacity={hoveredIdx === null || isHover ? 1 : 0.65}
                  />
                  <text
                    x={x + 15}
                    y={152 - barH}
                    fill="currentColor"
                    fillOpacity={isHover ? 0.95 : 0.6}
                    fontSize="10"
                    fontWeight="600"
                    textAnchor="middle"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {item.count}
                  </text>
                  <text
                    x={x + 15}
                    y="182"
                    fill="currentColor"
                    fillOpacity={isHover ? 0.95 : 0.6}
                    fontSize="10.5"
                    fontWeight={isHover ? '600' : '400'}
                    textAnchor="middle"
                  >
                    {item.month}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* 5 Transaksi Terbaru — Desktop Table + Mobile Touch Cards */}
        <div className="lg:col-span-7 glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                5 Transaksi Terbaru
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Klik baris untuk melihat detail barang dan menu aksi.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate?.('receipts')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1F4EAA] dark:text-sky-300 hover:underline whitespace-nowrap shrink-0"
            >
              <span>Semua</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Tampilan Mobile Card List */}
          <div className="sm:hidden divide-y divide-slate-200/80 dark:divide-white/8">
            {stats.recentReceipts.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                Belum ada dokumen tanda terima.
              </div>
            ) : (
              stats.recentReceipts.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => onSelectReceipt(r)}
                  className="w-full py-3.5 text-left flex items-center justify-between gap-3 active:bg-slate-100 dark:active:bg-white/5"
                >
                  <div className="min-w-0">
                    <div className="font-mono-num text-xs font-bold text-[#1F4EAA] dark:text-sky-300 truncate">
                      {r.document_number}
                    </div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white truncate mt-0.5">
                      {r.receiver_manual_print || !r.receiver_name ? (
                        <span className="italic text-slate-500 dark:text-slate-400">Ditulis Manual</span>
                      ) : (
                        r.receiver_name
                      )}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {formatDateID(r.handover_date)} · {r.items.length} item
                    </div>
                  </div>
                  <span className={`text-xs font-semibold shrink-0 ${getStatusTextClass(r.status)}`}>
                    {r.status}
                  </span>
                </button>
              ))
            )}
          </div>

          {/* Tampilan Desktop Table */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#1F4EAA] text-white text-left text-xs">
                  <th className="py-2.5 px-3 rounded-tl-lg font-semibold">Nomor Dokumen</th>
                  <th className="py-2.5 px-3 font-semibold">Tanggal</th>
                  <th className="py-2.5 px-3 font-semibold">Penyerah</th>
                  <th className="py-2.5 px-3 font-semibold">Penerima</th>
                  <th className="py-2.5 px-3 font-semibold text-center">Item</th>
                  <th className="py-2.5 px-3 rounded-tr-lg font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-white/5">
                {stats.recentReceipts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                      Belum ada dokumen tanda terima.
                    </td>
                  </tr>
                ) : (
                  stats.recentReceipts.map((r) => (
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
                        {r.handover_manual_print || !r.handover_by_name ? (
                          <span className="italic text-slate-500 dark:text-slate-400">Ditulis Manual</span>
                        ) : (
                          r.handover_by_name
                        )}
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
                          {r.receiver_department || '-'}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center font-mono-num text-xs text-slate-600 dark:text-slate-300">
                        {r.items.length}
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
        </div>
      </div>
    </div>
  );
};
