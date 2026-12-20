import React, { useMemo, useState } from 'react';
import {
  Plus,
  Trash2,
  X,
  AlertTriangle,
  UserCheck,
  UserPlus,
  Package,
  Tag,
  ShieldCheck,
  XCircle,
  MapPin,
  PenLine,
  FileEdit,
} from 'lucide-react';
import {
  AppSettings,
  Asset,
  AssetCondition,
  Category,
  Department,
  Employee,
  Receipt,
  SignatureMode,
} from '../types';
import { getTodayJakarta } from '../lib/format';
import { SignatureCanvas } from './SignatureCanvas';
import { CustomSelect } from './CustomSelect';
import { AlertModalOptions } from './AlertModal';
import { apiFetch } from '../lib/api';

const FIXED_SITES = ['TB. Simatupang', 'Cideng', 'BSD', 'Puri', 'Kelapa Gading'];

interface ReceiptFormModalProps {
  mode: 'create' | 'edit' | 'duplicate';
  initialReceipt?: Receipt | null;
  assets: Asset[];
  employees: Employee[];
  categories: Category[];
  departments: Department[];
  settings: AppSettings;
  onClose: () => void;
  onSaved: (saved: Receipt, openPrint: boolean) => void;
  onAlert: (opts: AlertModalOptions) => void;
}

interface ItemRow {
  asset_id: number | null;
  asset_code: string;
  asset_name: string;
  category: string;
  brand: string;
  serial_number: string;
  quantity: number;
  condition_out: AssetCondition;
  accessories: string;
  notes: string;
  photo_data: string | null;
}

const emptyItem = (): ItemRow => ({
  asset_id: null,
  asset_code: '',
  asset_name: '',
  category: '',
  brand: '',
  serial_number: '',
  quantity: 1,
  condition_out: 'Baik',
  accessories: '',
  notes: '',
  photo_data: null,
});

export const ReceiptFormModal: React.FC<ReceiptFormModalProps> = ({
  mode,
  initialReceipt,
  assets,
  employees,
  categories,
  departments,
  settings,
  onClose,
  onSaved,
  onAlert,
}) => {
  const isEdit = mode === 'edit' && Boolean(initialReceipt);
  const src = initialReceipt;

  const [handoverDate, setHandoverDate] = useState<string>(
    mode === 'edit' && src ? src.handover_date : getTodayJakarta()
  );

  // Pilihan tulis manual langsung pada hasil cetak
  const [handoverManualPrint, setHandoverManualPrint] = useState<boolean>(
    Boolean(src?.handover_manual_print)
  );
  const [receiverManualPrint, setReceiverManualPrint] = useState<boolean>(
    Boolean(src?.receiver_manual_print)
  );

  // Fleksibel: bisa ditulis di form, dipilih dari Master Sistem, atau dikosongkan untuk tulis manual di cetak
  const [selectedSenderId, setSelectedSenderId] = useState('');
  const [penyerahName, setPenyerahName] = useState(
    src?.handover_manual_print ? '' : (src?.handover_by_name || settings.fixed_penyerah_name || '')
  );
  const [penyerahPos, setPenyerahPos] = useState(
    src?.handover_manual_print ? '' : (src?.handover_by_position || settings.fixed_penyerah_position || '')
  );
  const [penyerahSite, setPenyerahSite] = useState(
    src?.handover_manual_print ? '' : (src?.handover_by_department || settings.fixed_penyerah_department || '')
  );

  const [receiverId, setReceiverId] = useState<number | null>(
    src?.receiver_manual_print ? null : (src?.receiver_id ?? null)
  );
  const [receiverName, setReceiverName] = useState(
    src?.receiver_manual_print ? '' : (src?.receiver_name || '')
  );
  const [receiverNik, setReceiverNik] = useState(
    src?.receiver_manual_print ? '' : (src?.receiver_nik || '')
  );
  const [receiverPos, setReceiverPos] = useState(
    src?.receiver_manual_print ? '' : (src?.receiver_position || '')
  );
  const [receiverSite, setReceiverSite] = useState(
    src?.receiver_manual_print ? '' : (src?.receiver_department || '')
  );
  const [receiverContact, setReceiverContact] = useState(
    src?.receiver_manual_print ? '' : (src?.receiver_contact || '')
  );

  const [location, setLocation] = useState(src?.location || '');
  const [purpose, setPurpose] = useState(src?.purpose || '');
  const [notes, setNotes] = useState(src?.notes || '');
  const [showMengetahui, setShowMengetahui] = useState(src ? src.show_mengetahui : true);

  const [items, setItems] = useState<ItemRow[]>(() => {
    if (src && src.items.length > 0) {
      return src.items.map((it) => ({
        asset_id: it.asset_id,
        asset_code: it.asset_code,
        asset_name: it.asset_name,
        category: it.category,
        brand: it.brand,
        serial_number: it.serial_number,
        quantity: it.quantity,
        condition_out: it.condition_out,
        accessories: it.accessories,
        notes: it.notes,
        photo_data: it.photo_data,
      }));
    }
    return [emptyItem()];
  });

  const [sigModes, setSigModes] = useState<Record<'penyerah' | 'penerima' | 'mengetahui', SignatureMode>>({
    penyerah: src?.signatures?.penyerah?.mode || 'basah',
    penerima: src?.signatures?.penerima?.mode || 'basah',
    mengetahui: src?.signatures?.mengetahui?.mode || 'basah',
  });
  const [sigData, setSigData] = useState<Record<'penyerah' | 'penerima' | 'mengetahui', string | null>>({
    penyerah: src?.signatures?.penyerah?.signature_data || null,
    penerima: src?.signatures?.penerima?.signature_data || null,
    mengetahui: src?.signatures?.mengetahui?.signature_data || null,
  });

  const [saving, setSaving] = useState(false);

  const siteList = useMemo(() => {
    const set = new Set<string>(FIXED_SITES);
    departments.forEach((d) => {
      if (d.name && d.name.trim()) set.add(d.name.trim());
    });
    return Array.from(set);
  }, [departments]);

  const locationOptions = useMemo(() => {
    const list = [...siteList];
    if (location && !list.includes(location)) {
      list.unshift(location);
    }
    return [
      ...list.map((name) => ({
        value: name,
        label: name,
        icon: <MapPin className="w-3.5 h-3.5" />,
      })),
      ...(location
        ? [{ value: '', label: 'Kosongkan Lokasi', dividerBefore: true, icon: <XCircle className="w-3.5 h-3.5" /> }]
        : []),
    ];
  }, [siteList, location]);

  const handleQuickFillPenyerah = (val: string) => {
    setSelectedSenderId(val);
    if (!val) {
      setPenyerahName('');
      setPenyerahPos('');
      setPenyerahSite('');
      return;
    }
    const found = employees.find((e) => String(e.id) === val);
    if (found) {
      setPenyerahName(found.name);
      setPenyerahPos(found.position || '');
      setPenyerahSite(found.department || '');
    }
  };

  const handleQuickFillPenerima = (val: string) => {
    if (!val) {
      setReceiverId(null);
      setReceiverName('');
      setReceiverNik('');
      setReceiverPos('');
      setReceiverSite('');
      setReceiverContact('');
      return;
    }
    const found = employees.find((e) => String(e.id) === val);
    if (found) {
      setReceiverId(found.id);
      setReceiverName(found.name);
      setReceiverNik(found.nik || '');
      setReceiverPos(found.position || '');
      setReceiverSite(found.department || '');
      setReceiverContact(found.contact || '');
    }
  };

  const updateItem = (idx: number, patch: Partial<ItemRow>) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  };

  const handleSelectMasterAsset = (idx: number, assetIdStr: string) => {
    if (!assetIdStr) {
      updateItem(idx, { asset_id: null, asset_code: '' });
      return;
    }
    const match = assets.find((a) => String(a.id) === assetIdStr);
    if (match) {
      updateItem(idx, {
        asset_id: match.id,
        asset_code: match.code || '',
        asset_name: match.name,
        category: match.category,
        brand: match.brand,
        serial_number: match.serial_number || '',
        condition_out: match.condition_status || 'Baik',
      });
    }
  };

  const submitForm = async (isDraft: boolean, openPrint: boolean) => {
    const errors: string[] = [];
    if (!handoverDate) {
      errors.push('Tanggal Serah Terima wajib diisi.');
    }
    if (!handoverManualPrint && !penyerahName.trim()) {
      errors.push('Nama Yang Menyerahkan wajib diisi, atau pilih opsi "Tulis Manual di Cetak".');
    }
    if (!receiverManualPrint && !receiverName.trim()) {
      errors.push('Nama Yang Menerima wajib diisi, atau pilih opsi "Tulis Manual di Cetak".');
    }

    const filledItems = items.filter((it) => it.asset_name.trim() !== '');
    if (filledItems.length === 0) {
      errors.push('Minimal harus ada 1 baris barang dengan Nama Barang yang terisi.');
    } else {
      items.forEach((it, idx) => {
        const hasAnyContent =
          it.asset_name.trim() || it.brand.trim() || it.serial_number.trim() || it.accessories.trim();
        if (hasAnyContent && !it.asset_name.trim()) {
          errors.push(`Baris barang ke-${idx + 1}: Nama Barang wajib diisi.`);
        }
        if (it.asset_name.trim() && (!Number.isFinite(it.quantity) || it.quantity < 1)) {
          errors.push(`Baris barang ke-${idx + 1}: Jumlah minimal 1.`);
        }
      });
    }

    if (errors.length > 0) {
      onAlert({
        type: 'warning',
        title: 'Data Belum Lengkap',
        message: 'Mohon perbaiki beberapa isian berikut sebelum menyimpan tanda terima:',
        details: errors,
      });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        is_draft: isDraft,
        handover_date: handoverDate,
        handover_manual_print: handoverManualPrint,
        handover_by_name: handoverManualPrint ? '' : penyerahName.trim(),
        handover_by_position: handoverManualPrint ? '' : penyerahPos.trim(),
        handover_by_department: handoverManualPrint ? '' : penyerahSite.trim(),
        receiver_manual_print: receiverManualPrint,
        receiver_id: receiverManualPrint ? null : receiverId,
        receiver_name: receiverManualPrint ? '' : receiverName.trim(),
        receiver_nik: receiverManualPrint ? '' : receiverNik.trim(),
        receiver_position: receiverManualPrint ? '' : receiverPos.trim(),
        receiver_department: receiverManualPrint ? '' : receiverSite.trim(),
        receiver_contact: receiverManualPrint ? '' : receiverContact.trim(),
        location: location.trim(),
        purpose: purpose.trim(),
        notes: notes.trim(),
        revision_notes: '',
        show_mengetahui: showMengetahui,
        items: filledItems,
        signatures: {
          penyerah: {
            mode: handoverManualPrint ? 'basah' : sigModes.penyerah,
            signer_name: handoverManualPrint ? '' : penyerahName.trim(),
            signer_position: handoverManualPrint ? '' : penyerahPos.trim(),
            signature_data:
              !handoverManualPrint && sigModes.penyerah === 'digital' ? sigData.penyerah : null,
          },
          penerima: {
            mode: receiverManualPrint ? 'basah' : sigModes.penerima,
            signer_name: receiverManualPrint ? '' : receiverName.trim(),
            signer_position: receiverManualPrint ? '' : receiverPos.trim(),
            signature_data:
              !receiverManualPrint && sigModes.penerima === 'digital' ? sigData.penerima : null,
          },
          mengetahui: {
            mode: sigModes.mengetahui,
            signer_name: settings.mengetahui_name,
            signer_position: settings.mengetahui_position,
            signature_data: sigModes.mengetahui === 'digital' ? sigData.mengetahui : null,
          },
        },
      };

      const saved: Receipt = isEdit
        ? await apiFetch(`/api/receipts/${initialReceipt!.id}`, {
            method: 'PUT',
            body: JSON.stringify(payload),
          })
        : await apiFetch('/api/receipts', {
            method: 'POST',
            body: JSON.stringify(payload),
          });
      onSaved(saved, openPrint);
    } catch (err: any) {
      onAlert({
        type: 'error',
        title: 'Gagal Menyimpan Tanda Terima',
        message: err.message || 'Terjadi kesalahan saat menyimpan dokumen. Silakan coba lagi.',
      });
    } finally {
      setSaving(false);
    }
  };

  const employeeOptions = [
    ...employees.map((emp) => ({
      value: String(emp.id),
      label: emp.name,
      sublabel: [emp.position, emp.department, emp.contact].filter(Boolean).join(' · ') || undefined,
      icon: <UserCheck className="w-3.5 h-3.5" />,
    })),
    {
      value: '',
      label: 'Ketik Manual / Kosongkan',
      dividerBefore: true,
      icon: <UserPlus className="w-3.5 h-3.5" />,
    },
  ];

  const masterAssetOptions = [
    ...assets.map((a) => ({
      value: String(a.id),
      label: a.name,
      sublabel: [a.brand || 'Tanpa merek', a.category].filter(Boolean).join(' · ') || undefined,
      icon: <Package className="w-3.5 h-3.5" />,
    })),
    {
      value: '',
      label: 'Input Manual Bebas',
      dividerBefore: true,
      icon: <XCircle className="w-3.5 h-3.5" />,
    },
  ];

  const conditionOptions: { value: AssetCondition; label: string; icon: React.ReactNode }[] = [
    { value: 'Baru', label: 'Baru', icon: <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> },
    { value: 'Baik', label: 'Baik', icon: <ShieldCheck className="w-3.5 h-3.5 text-sky-500" /> },
    { value: 'Rusak ringan', label: 'Rusak ringan', icon: <AlertTriangle className="w-3.5 h-3.5 text-amber-500" /> },
    { value: 'Rusak', label: 'Rusak', icon: <AlertTriangle className="w-3.5 h-3.5 text-rose-500" /> },
  ];

  const buildSiteOptions = (current: string) => [
    ...siteList.map((name) => ({
      value: name,
      label: name,
      icon: <MapPin className="w-3.5 h-3.5" />,
    })),
    ...(current && !siteList.includes(current)
      ? [{ value: current, label: current, icon: <MapPin className="w-3.5 h-3.5" /> }]
      : []),
    ...(current
      ? [{ value: '', label: 'Kosongkan', dividerBefore: true, icon: <XCircle className="w-3.5 h-3.5" /> }]
      : []),
  ];

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/75 backdrop-blur-sm overflow-y-auto p-3 sm:p-4 md:p-6">
      <div className="max-w-5xl mx-auto glass-panel rounded-2xl p-5 sm:p-6 md:p-8 shadow-2xl animate-enter">
        <div className="flex items-start justify-between gap-4 pb-5 mb-6 border-b border-slate-200 dark:border-white/10">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              {isEdit
                ? `Ubah Tanda Terima (${initialReceipt?.document_number})`
                : mode === 'duplicate'
                  ? 'Duplikat Tanda Terima'
                  : 'Buat Tanda Terima Baru'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Nomor dokumen otomatis terbit. Nama pihak dapat diisi sekarang atau dikosongkan untuk ditulis tangan saat dicetak.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 transition-colors"
            aria-label="Tutup form"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-7">
          {/* 1. Tanggal & Lokasi */}
          <section>
            <h3 className="text-sm font-semibold text-[#1F4EAA] dark:text-sky-300 tracking-wide mb-3.5">
              1. Tanggal &amp; Lokasi Penempatan
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                  Tanggal Serah Terima <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  value={handoverDate}
                  onChange={(e) => setHandoverDate(e.target.value)}
                  className="w-full rounded-xl ui-input px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                  Lokasi / Unit Penempatan
                </label>
                <CustomSelect
                  value={location}
                  onChange={setLocation}
                  placeholder="Pilih lokasi / site..."
                  options={locationOptions}
                  searchable
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                  Keperluan (Opsional)
                </label>
                <input
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  placeholder="Contoh: Operasional klinik"
                  className="w-full rounded-xl ui-input px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                  Keterangan Tambahan
                </label>
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Opsional"
                  className="w-full rounded-xl ui-input px-3 py-2 text-sm"
                />
              </div>
            </div>
          </section>

          {/* 2. Yang Menyerahkan & Yang Menerima */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-6 border-t border-slate-200 dark:border-white/10">
            {/* 2A. Yang Menyerahkan */}
            <div className="rounded-2xl glass-panel-subtle p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#1F4EAA] dark:text-sky-300">
                  2A. Yang Menyerahkan
                </h3>
                <div className="inline-flex p-0.5 rounded-lg bg-slate-200/80 dark:bg-slate-900 border border-slate-300/60 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => setHandoverManualPrint(false)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
                      !handoverManualPrint
                        ? 'bg-[#1F4EAA] text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <FileEdit className="w-3 h-3" />
                    Isi di Form
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setHandoverManualPrint(true);
                      setSigModes((m) => ({ ...m, penyerah: 'basah' }));
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
                      handoverManualPrint
                        ? 'bg-[#1F4EAA] text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <PenLine className="w-3 h-3" />
                    Tulis Manual di Cetak
                  </button>
                </div>
              </div>

              {handoverManualPrint ? (
                <div className="rounded-xl border border-dashed border-[#1F4EAA]/40 dark:border-sky-400/35 bg-[#1F4EAA]/[0.05] dark:bg-sky-500/[0.06] p-4 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                  <div className="font-semibold text-[#1F4EAA] dark:text-sky-300 flex items-center gap-1.5">
                    <PenLine className="w-3.5 h-3.5" />
                    Mode Tulis Tangan Aktif
                  </div>
                  <p className="leading-relaxed">
                    Kolom <strong>Yang Menyerahkan</strong> (Nama, Jabatan, Site, dan Tanda Tangan) akan dikosongkan dengan garis titik-titik rapi pada hasil cetak untuk diisi manual dengan pulpen.
                  </p>
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                      Ambil Cepat dari Master (Opsional)
                    </label>
                    <CustomSelect
                      value={selectedSenderId}
                      onChange={handleQuickFillPenyerah}
                      placeholder="Pilih dari daftar penerima..."
                      options={employeeOptions}
                      searchable
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Nama Lengkap <span className="text-rose-500">*</span>
                    </label>
                    <input
                      value={penyerahName}
                      onChange={(e) => {
                        setPenyerahName(e.target.value);
                        setSelectedSenderId('');
                      }}
                      placeholder="Ketik nama yang menyerahkan..."
                      className="w-full rounded-xl ui-input px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                        Jabatan (Opsional)
                      </label>
                      <input
                        value={penyerahPos}
                        onChange={(e) => setPenyerahPos(e.target.value)}
                        placeholder="Warehouse Officer"
                        className="w-full rounded-xl ui-input px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                        Site (Opsional)
                      </label>
                      <CustomSelect
                        value={penyerahSite}
                        onChange={setPenyerahSite}
                        placeholder="Pilih site..."
                        options={buildSiteOptions(penyerahSite)}
                        searchable
                      />
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* 2B. Yang Menerima */}
            <div className="rounded-2xl glass-panel-subtle p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#1F4EAA] dark:text-sky-300">
                  2B. Yang Menerima
                </h3>
                <div className="inline-flex p-0.5 rounded-lg bg-slate-200/80 dark:bg-slate-900 border border-slate-300/60 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => setReceiverManualPrint(false)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
                      !receiverManualPrint
                        ? 'bg-[#1F4EAA] text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <FileEdit className="w-3 h-3" />
                    Isi di Form
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReceiverManualPrint(true);
                      setSigModes((m) => ({ ...m, penerima: 'basah' }));
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
                      receiverManualPrint
                        ? 'bg-[#1F4EAA] text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <PenLine className="w-3 h-3" />
                    Tulis Manual di Cetak
                  </button>
                </div>
              </div>

              {receiverManualPrint ? (
                <div className="rounded-xl border border-dashed border-[#1F4EAA]/40 dark:border-sky-400/35 bg-[#1F4EAA]/[0.05] dark:bg-sky-500/[0.06] p-4 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                  <div className="font-semibold text-[#1F4EAA] dark:text-sky-300 flex items-center gap-1.5">
                    <PenLine className="w-3.5 h-3.5" />
                    Mode Tulis Tangan Aktif
                  </div>
                  <p className="leading-relaxed">
                    Kolom <strong>Yang Menerima</strong> (Nama, Site, Kontak, dan Tanda Tangan) akan dikosongkan dengan garis titik-titik rapi pada hasil cetak untuk diisi manual dengan pulpen.
                  </p>
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                      Ambil Cepat dari Master Penerima (Opsional)
                    </label>
                    <CustomSelect
                      value={receiverId ? String(receiverId) : ''}
                      onChange={handleQuickFillPenerima}
                      placeholder="Pilih dari daftar penerima..."
                      options={employeeOptions}
                      searchable
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Nama Lengkap <span className="text-rose-500">*</span>
                    </label>
                    <input
                      value={receiverName}
                      onChange={(e) => {
                        setReceiverName(e.target.value);
                        setReceiverId(null);
                      }}
                      placeholder="Ketik nama yang menerima..."
                      className="w-full rounded-xl ui-input px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                        Jabatan (Opsional)
                      </label>
                      <input
                        value={receiverPos}
                        onChange={(e) => setReceiverPos(e.target.value)}
                        placeholder="Jabatan penerima"
                        className="w-full rounded-xl ui-input px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                        Site (Opsional)
                      </label>
                      <CustomSelect
                        value={receiverSite}
                        onChange={setReceiverSite}
                        placeholder="Pilih site..."
                        options={buildSiteOptions(receiverSite)}
                        searchable
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Kontak (Opsional)
                    </label>
                    <input
                      value={receiverContact}
                      onChange={(e) => setReceiverContact(e.target.value)}
                      placeholder="08xx..."
                      className="w-full rounded-xl ui-input px-3 py-2 text-sm"
                    />
                  </div>
                </>
              )}
            </div>
          </section>

          {/* 3. Daftar Barang */}
          <section className="pt-6 border-t border-slate-200 dark:border-white/10">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-sm font-semibold text-[#1F4EAA] dark:text-sky-300 tracking-wide">
                  3. Daftar Barang / Aset
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Pilih dari Master Aset ({assets.length} item tersedia) atau ketik manual langsung.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setItems((prev) => [...prev, emptyItem()])}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-slate-200/80 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-800 dark:text-white transition-colors"
              >
                <Plus className="w-4 h-4" />
                Tambah Baris
              </button>
            </div>

            <div className="space-y-3">
              {items.map((it, idx) => (
                <div key={idx} className="rounded-xl glass-panel-subtle p-3.5 space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
                    <div className="md:col-span-3">
                      <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                        Pilih dari Master Aset
                      </label>
                      <CustomSelect
                        value={it.asset_id ? String(it.asset_id) : ''}
                        onChange={(val) => handleSelectMasterAsset(idx, val)}
                        placeholder="Cari aset medis..."
                        options={masterAssetOptions}
                        searchable
                      />
                    </div>
                    <div className="md:col-span-3">
                      <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                        Nama Barang <span className="text-rose-500">*</span>
                      </label>
                      <input
                        value={it.asset_name}
                        onChange={(e) => updateItem(idx, { asset_name: e.target.value })}
                        placeholder="Ketik atau pilih aset..."
                        className="w-full rounded-xl ui-input px-3 py-2 text-xs"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                        Kategori
                      </label>
                      <CustomSelect
                        value={it.category}
                        onChange={(val) => updateItem(idx, { category: val })}
                        placeholder="Kategori..."
                        options={[
                          ...categories.map((c) => ({
                            value: c.name,
                            label: c.name,
                            icon: <Tag className="w-3.5 h-3.5" />,
                          })),
                          ...(it.category && !categories.some((c) => c.name === it.category)
                            ? [{ value: it.category, label: it.category, icon: <Tag className="w-3.5 h-3.5" /> }]
                            : []),
                          ...(it.category
                            ? [{ value: '', label: 'Kosongkan', dividerBefore: true, icon: <XCircle className="w-3.5 h-3.5" /> }]
                            : []),
                        ]}
                        searchable
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                        Merek
                      </label>
                      <input
                        value={it.brand}
                        onChange={(e) => updateItem(idx, { brand: e.target.value })}
                        placeholder="Merek barang"
                        className="w-full rounded-xl ui-input px-3 py-2 text-xs"
                      />
                    </div>
                    <div className="md:col-span-1">
                      <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                        Jumlah
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={it.quantity}
                        onChange={(e) =>
                          updateItem(idx, { quantity: Math.max(1, parseInt(e.target.value, 10) || 1) })
                        }
                        className="w-full rounded-xl ui-input px-2.5 py-2 text-xs font-mono"
                      />
                    </div>
                    <div className="md:col-span-1 flex justify-end">
                      <button
                        type="button"
                        disabled={items.length <= 1}
                        onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/15 disabled:opacity-30 transition-colors"
                        title="Hapus baris"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                    <div className="md:col-span-3">
                      <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                        No. Seri (Opsional)
                      </label>
                      <input
                        value={it.serial_number}
                        onChange={(e) => updateItem(idx, { serial_number: e.target.value })}
                        placeholder="SN jika ada"
                        className="w-full rounded-xl ui-input px-3 py-2 text-xs font-mono"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                        Kondisi
                      </label>
                      <CustomSelect
                        value={it.condition_out}
                        onChange={(val) => updateItem(idx, { condition_out: val as AssetCondition })}
                        options={conditionOptions}
                      />
                    </div>
                    <div className="md:col-span-4">
                      <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                        Kelengkapan (Opsional)
                      </label>
                      <input
                        value={it.accessories}
                        onChange={(e) => updateItem(idx, { accessories: e.target.value })}
                        placeholder="Kabel, charger, tas, dll."
                        className="w-full rounded-xl ui-input px-3 py-2 text-xs"
                      />
                    </div>
                    <div className="md:col-span-3">
                      <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                        Catatan Baris (Opsional)
                      </label>
                      <input
                        value={it.notes}
                        onChange={(e) => updateItem(idx, { notes: e.target.value })}
                        placeholder="Keterangan singkat"
                        className="w-full rounded-xl ui-input px-3 py-2 text-xs"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 4. Tanda Tangan */}
          <section className="pt-6 border-t border-slate-200 dark:border-white/10">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <div>
                <h3 className="text-sm font-semibold text-[#1F4EAA] dark:text-sky-300 tracking-wide">
                  4. Tanda Tangan
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Pilih Basah (kosong untuk tanda tangan pulpen) atau Digital langsung di layar.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showMengetahui}
                  onChange={(e) => setShowMengetahui(e.target.checked)}
                  className="accent-[#1F4EAA]"
                />
                Sertakan kolom &ldquo;Mengetahui&rdquo;
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {(['penyerah', 'penerima', 'mengetahui'] as const).map((role) => {
                if (role === 'mengetahui' && !showMengetahui) return null;
                const isManualRole =
                  (role === 'penyerah' && handoverManualPrint) ||
                  (role === 'penerima' && receiverManualPrint);
                const title =
                  role === 'penyerah'
                    ? 'Yang Menyerahkan'
                    : role === 'penerima'
                      ? 'Yang Menerima'
                      : 'Mengetahui';
                return (
                  <div key={role} className="rounded-xl glass-panel-subtle p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-900 dark:text-white">
                        {title}
                      </span>
                      {role === 'penyerah' && !isManualRole && settings.fixed_penyerah_signature && (
                        <button
                          type="button"
                          onClick={() => {
                            setSigModes((m) => ({ ...m, penyerah: 'digital' }));
                            setSigData((d) => ({
                              ...d,
                              penyerah: settings.fixed_penyerah_signature,
                            }));
                          }}
                          className="text-[11px] text-[#1F4EAA] dark:text-sky-300 underline"
                        >
                          Pakai TTD Tersimpan
                        </button>
                      )}
                    </div>

                    {isManualRole ? (
                      <div className="h-[115px] rounded-xl border border-dashed border-[#1F4EAA]/40 dark:border-sky-400/35 bg-[#1F4EAA]/[0.04] flex flex-col items-center justify-center text-xs text-slate-600 dark:text-slate-300 text-center px-4 gap-1.5">
                        <PenLine className="w-4 h-4 text-[#1F4EAA] dark:text-sky-400" />
                        <span>Area nama &amp; tanda tangan dikosongkan untuk ditulis manual pada hasil cetak.</span>
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 border border-slate-300/60 dark:border-white/10">
                          {(['basah', 'digital'] as SignatureMode[]).map((m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() => setSigModes((prev) => ({ ...prev, [role]: m }))}
                              className={`py-1.5 rounded-md text-xs font-semibold transition-colors ${
                                sigModes[role] === m
                                  ? 'bg-[#1F4EAA] text-white'
                                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                              }`}
                            >
                              {m === 'basah' ? 'Basah' : 'Digital'}
                            </button>
                          ))}
                        </div>

                        {sigModes[role] === 'digital' ? (
                          <SignatureCanvas
                            value={sigData[role]}
                            onChange={(val) => setSigData((prev) => ({ ...prev, [role]: val }))}
                          />
                        ) : (
                          <div className="h-[115px] rounded-xl border border-dashed border-slate-300 dark:border-white/15 flex items-center justify-center text-xs text-slate-500 dark:text-slate-400 text-center px-4">
                            Area dikosongkan pada dokumen cetak untuk tanda tangan basah.
                          </div>
                        )}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Footer Tombol Aksi */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-6 mt-8 border-t border-slate-200 dark:border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-full text-xs font-semibold bg-slate-200/80 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-slate-700 dark:text-slate-300 transition-colors"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => submitForm(true, false)}
            className="px-5 py-2.5 rounded-full text-xs font-semibold bg-slate-200 hover:bg-slate-300 dark:bg-white/10 dark:hover:bg-white/15 text-slate-900 dark:text-white transition-colors disabled:opacity-50"
          >
            Simpan Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => submitForm(false, true)}
            className="px-6 py-2.5 rounded-full text-xs font-semibold bg-[#1F4EAA] hover:bg-[#2A61CC] text-white transition-colors disabled:opacity-50"
          >
            {saving ? 'Menyimpan...' : 'Terbitkan & Cetak'}
          </button>
        </div>
      </div>
    </div>
  );
};
