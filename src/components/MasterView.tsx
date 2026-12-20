import React, { useMemo, useState } from 'react';
import {
  Plus,
  Upload,
  Download,
  Trash2,
  Pencil,
  Search,
  Package,
  MapPin,
  Tag,
  XCircle,
  X,
  Save,
} from 'lucide-react';
import { Asset, Category, Department, Employee } from '../types';
import { downloadCSV, parseCSV } from '../lib/format';
import { CustomSelect } from './CustomSelect';
import { AlertModalOptions } from './AlertModal';
import { apiFetch } from '../lib/api';

const FIXED_SITES = ['TB. Simatupang', 'Cideng', 'BSD', 'Puri', 'Kelapa Gading'];

interface MasterViewProps {
  initialTab: 'assets' | 'employees';
  assets: Asset[];
  employees: Employee[];
  categories: Category[];
  departments: Department[];
  onRefresh: () => Promise<void>;
  onToast: (type: 'success' | 'error', msg: string) => void;
  onAlert: (opts: AlertModalOptions) => void;
}

export const MasterView: React.FC<MasterViewProps> = ({
  initialTab,
  assets,
  employees,
  categories,
  departments,
  onRefresh,
  onToast,
  onAlert,
}) => {
  const [tab, setTab] = useState<'assets' | 'employees' | 'categories' | 'departments'>(initialTab);
  const [search, setSearch] = useState('');

  // Form Tambah Aset
  const [aName, setAName] = useState('');
  const [aCat, setACat] = useState('Alat Medis');
  const [aBrand, setABrand] = useState('');

  // Form Tambah Penerima
  const [eName, setEName] = useState('');
  const [ePosition, setEPosition] = useState('');
  const [eSite, setESite] = useState('');
  const [eContact, setEContact] = useState('');

  // Form Tambah Kategori / Site
  const [metaCode, setMetaCode] = useState('');
  const [metaName, setMetaName] = useState('');

  // Modal Edit Aset
  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);
  const [eaName, setEaName] = useState('');
  const [eaCat, setEaCat] = useState('');
  const [eaBrand, setEaBrand] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Modal Edit Penerima
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [eeName, setEeName] = useState('');
  const [eePosition, setEePosition] = useState('');
  const [eeSite, setEeSite] = useState('');
  const [eeContact, setEeContact] = useState('');

  // Modal Edit Kategori / Site
  const [editingMeta, setEditingMeta] = useState<{
    kind: 'categories' | 'departments';
    id: number;
    code: string;
    name: string;
  } | null>(null);

  const siteList = useMemo(() => {
    const set = new Set<string>(FIXED_SITES);
    departments.forEach((d) => {
      if (d.name && d.name.trim()) set.add(d.name.trim());
    });
    return Array.from(set);
  }, [departments]);

  const buildCategoryOptions = (current: string) => [
    ...categories.map((c) => ({
      value: c.name,
      label: c.name,
      icon: <Tag className="w-3.5 h-3.5" />,
    })),
    ...(current && !categories.some((c) => c.name === current)
      ? [{ value: current, label: current, icon: <Tag className="w-3.5 h-3.5" /> }]
      : []),
    ...(current
      ? [{ value: '', label: 'Kosongkan Kategori', dividerBefore: true, icon: <XCircle className="w-3.5 h-3.5" /> }]
      : []),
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
      ? [{ value: '', label: 'Kosongkan Site', dividerBefore: true, icon: <XCircle className="w-3.5 h-3.5" /> }]
      : []),
  ];

  // --- CRUD MASTER ASET ---
  const handleAddAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = aName.trim().replace(/\s+/g, ' ');
    if (cleanName.length < 2) {
      onAlert({
        type: 'warning',
        title: 'Validasi Master Aset',
        message: 'Nama aset wajib diisi minimal 2 karakter.',
      });
      return;
    }
    try {
      await apiFetch('/api/assets', {
        method: 'POST',
        body: JSON.stringify({
          name: cleanName,
          category: aCat,
          brand: aBrand.trim(),
        }),
      });
      setAName('');
      setABrand('');
      await onRefresh();
      onToast('success', 'Aset baru berhasil ditambahkan.');
    } catch (err: any) {
      onAlert({
        type: 'error',
        title: 'Gagal Menambah Aset',
        message: err.message || 'Terjadi kesalahan saat menyimpan aset.',
      });
    }
  };

  const openEditAsset = (a: Asset) => {
    setEditingAsset(a);
    setEaName(a.name);
    setEaCat(a.category || '');
    setEaBrand(a.brand || '');
  };

  const handleSaveEditAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAsset) return;
    const cleanName = eaName.trim().replace(/\s+/g, ' ');
    if (cleanName.length < 2) {
      onAlert({
        type: 'warning',
        title: 'Validasi Master Aset',
        message: 'Nama aset wajib diisi minimal 2 karakter.',
      });
      return;
    }
    setSavingEdit(true);
    try {
      await apiFetch(`/api/assets/${editingAsset.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: cleanName,
          category: eaCat,
          brand: eaBrand.trim(),
        }),
      });
      setEditingAsset(null);
      await onRefresh();
      onToast('success', 'Perubahan aset berhasil disimpan.');
    } catch (err: any) {
      onAlert({
        type: 'error',
        title: 'Gagal Mengubah Aset',
        message: err.message || 'Tidak dapat memperbarui data aset.',
      });
    } finally {
      setSavingEdit(false);
    }
  };

  const confirmDeleteAsset = (a: Asset) => {
    onAlert({
      type: 'confirm',
      title: 'Hapus Master Aset?',
      message: `Anda yakin ingin menghapus "${a.name}"${a.brand ? ` (${a.brand})` : ''} dari Master Aset?`,
      confirmText: 'Ya, Hapus',
      onConfirm: async () => {
        try {
          await apiFetch(`/api/assets/${a.id}`, { method: 'DELETE' });
          await onRefresh();
          onToast('success', 'Aset berhasil dihapus.');
        } catch (err: any) {
          onAlert({ type: 'error', title: 'Gagal Menghapus Aset', message: err.message });
        }
      },
    });
  };

  const handleImportAssets = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const rows = parseCSV(text);
      if (rows.length <= 1) {
        onAlert({
          type: 'warning',
          title: 'File CSV Kosong',
          message: 'File CSV tidak berisi baris data untuk diimpor.',
        });
        return;
      }
      const header = rows[0].map((h) => h.toUpperCase());
      const isTwoColNameBrand = header.length === 2 || header[1]?.includes('MERK') || header[1]?.includes('BRAND');
      const bodyRows = rows.slice(1).map((r) =>
        isTwoColNameBrand
          ? { name: r[0] || '', category: 'Alat Medis', brand: r[1] || '' }
          : { name: r[0] || '', category: r[1] || 'Alat Medis', brand: r[2] || '' }
      );
      const res = await apiFetch<{ added: number; skipped?: number }>('/api/assets/import', {
        method: 'POST',
        body: JSON.stringify({ rows: bodyRows }),
      });
      await onRefresh();
      onAlert({
        type: 'success',
        title: 'Impor CSV Selesai',
        message: `Berhasil menambahkan ${res.added} aset baru${res.skipped ? ` (${res.skipped} duplikat dilewati)` : ''}.`,
      });
    } catch (err: any) {
      onAlert({ type: 'error', title: 'Gagal Impor CSV', message: err.message });
    }
  };

  // --- CRUD MASTER PENERIMA ---
  const validateContact = (contact: string) =>
    !contact || /^[0-9+\-\s()@._a-zA-Z]{5,60}$/.test(contact);

  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = eName.trim();
    const cleanContact = eContact.trim();
    const errors: string[] = [];
    if (cleanName.length < 2) errors.push('Nama penerima wajib diisi minimal 2 karakter.');
    if (!validateContact(cleanContact)) errors.push('Format kontak tidak valid (gunakan nomor HP atau email).');
    if (errors.length > 0) {
      onAlert({
        type: 'warning',
        title: 'Validasi Master Penerima',
        message: 'Mohon periksa isian data penerima berikut:',
        details: errors,
      });
      return;
    }
    try {
      await apiFetch('/api/employees', {
        method: 'POST',
        body: JSON.stringify({
          name: cleanName,
          position: ePosition.trim(),
          department: eSite,
          contact: cleanContact,
        }),
      });
      setEName('');
      setEPosition('');
      setESite('');
      setEContact('');
      await onRefresh();
      onToast('success', 'Penerima baru berhasil disimpan.');
    } catch (err: any) {
      onAlert({ type: 'error', title: 'Gagal Menambah Penerima', message: err.message });
    }
  };

  const openEditEmployee = (emp: Employee) => {
    setEditingEmployee(emp);
    setEeName(emp.name);
    setEePosition(emp.position || '');
    setEeSite(emp.department || '');
    setEeContact(emp.contact || '');
  };

  const handleSaveEditEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEmployee) return;
    const cleanName = eeName.trim();
    const cleanContact = eeContact.trim();
    const errors: string[] = [];
    if (cleanName.length < 2) errors.push('Nama penerima wajib diisi minimal 2 karakter.');
    if (!validateContact(cleanContact)) errors.push('Format kontak tidak valid (gunakan nomor HP atau email).');
    if (errors.length > 0) {
      onAlert({
        type: 'warning',
        title: 'Validasi Master Penerima',
        message: 'Mohon periksa isian data penerima berikut:',
        details: errors,
      });
      return;
    }
    setSavingEdit(true);
    try {
      await apiFetch(`/api/employees/${editingEmployee.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: cleanName,
          position: eePosition.trim(),
          department: eeSite,
          contact: cleanContact,
        }),
      });
      setEditingEmployee(null);
      await onRefresh();
      onToast('success', 'Perubahan data penerima berhasil disimpan.');
    } catch (err: any) {
      onAlert({ type: 'error', title: 'Gagal Mengubah Penerima', message: err.message });
    } finally {
      setSavingEdit(false);
    }
  };

  const confirmDeleteEmployee = (emp: Employee) => {
    onAlert({
      type: 'confirm',
      title: 'Hapus Data Penerima?',
      message: `Anda yakin ingin menghapus "${emp.name}" dari Master Penerima?`,
      confirmText: 'Ya, Hapus',
      onConfirm: async () => {
        try {
          await apiFetch(`/api/employees/${emp.id}`, { method: 'DELETE' });
          await onRefresh();
          onToast('success', 'Data penerima berhasil dihapus.');
        } catch (err: any) {
          onAlert({ type: 'error', title: 'Gagal Menghapus Penerima', message: err.message });
        }
      },
    });
  };

  const handleImportEmployees = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const rows = parseCSV(text);
      if (rows.length <= 1) {
        onAlert({
          type: 'warning',
          title: 'File CSV Kosong',
          message: 'File CSV tidak berisi baris data penerima.',
        });
        return;
      }
      const header = rows[0].map((h) => h.toUpperCase());
      const hasPositionCol = header.some((h) => h.includes('JABATAN') || h.includes('POSITION'));
      const bodyRows = rows.slice(1).map((r) =>
        hasPositionCol || r.length >= 4
          ? { name: r[0] || '', position: r[1] || '', department: r[2] || '', contact: r[3] || '' }
          : { name: r[0] || '', position: '', department: r[1] || '', contact: r[2] || '' }
      );
      const res = await apiFetch<{ added: number }>('/api/employees/import', {
        method: 'POST',
        body: JSON.stringify({ rows: bodyRows }),
      });
      await onRefresh();
      onAlert({
        type: 'success',
        title: 'Impor CSV Selesai',
        message: `Berhasil mengimpor ${res.added} data penerima baru.`,
      });
    } catch (err: any) {
      onAlert({ type: 'error', title: 'Gagal Impor CSV', message: err.message });
    }
  };

  // --- CRUD KATEGORI & SITE ---
  const handleAddMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    const label = tab === 'categories' ? 'Kategori' : 'Site';
    if (metaName.trim().length < 2) {
      onAlert({
        type: 'warning',
        title: `Validasi Master ${label}`,
        message: `Nama ${label.toLowerCase()} wajib diisi minimal 2 karakter.`,
      });
      return;
    }
    const endpoint = tab === 'categories' ? '/api/categories' : '/api/departments';
    try {
      await apiFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify({ code: metaCode.trim(), name: metaName.trim() }),
      });
      setMetaCode('');
      setMetaName('');
      await onRefresh();
      onToast('success', `${label} baru berhasil ditambahkan.`);
    } catch (err: any) {
      onAlert({ type: 'error', title: `Gagal Menambah ${label}`, message: err.message });
    }
  };

  const handleSaveEditMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMeta) return;
    const label = editingMeta.kind === 'categories' ? 'Kategori' : 'Site';
    if (editingMeta.name.trim().length < 2) {
      onAlert({
        type: 'warning',
        title: `Validasi Master ${label}`,
        message: `Nama ${label.toLowerCase()} wajib diisi minimal 2 karakter.`,
      });
      return;
    }
    setSavingEdit(true);
    try {
      await apiFetch(
        `/${editingMeta.kind === 'categories' ? 'api/categories' : 'api/departments'}/${editingMeta.id}`,
        {
          method: 'PUT',
          body: JSON.stringify({ code: editingMeta.code.trim(), name: editingMeta.name.trim() }),
        }
      );
      setEditingMeta(null);
      await onRefresh();
      onToast('success', `Data ${label.toLowerCase()} berhasil diperbarui.`);
    } catch (err: any) {
      onAlert({ type: 'error', title: `Gagal Mengubah ${label}`, message: err.message });
    } finally {
      setSavingEdit(false);
    }
  };

  const confirmDeleteMeta = (kind: 'categories' | 'departments', item: { id: number; name: string }) => {
    const label = kind === 'categories' ? 'Kategori' : 'Site';
    onAlert({
      type: 'confirm',
      title: `Hapus ${label}?`,
      message: `Anda yakin ingin menghapus ${label.toLowerCase()} "${item.name}"?`,
      confirmText: 'Ya, Hapus',
      onConfirm: async () => {
        try {
          await apiFetch(`/${kind === 'categories' ? 'api/categories' : 'api/departments'}/${item.id}`, {
            method: 'DELETE',
          });
          await onRefresh();
          onToast('success', `${label} berhasil dihapus.`);
        } catch (err: any) {
          onAlert({ type: 'error', title: `Gagal Menghapus ${label}`, message: err.message });
        }
      },
    });
  };

  const filteredAssets = assets.filter(
    (a) =>
      !search ||
      a.name.toLowerCase().includes(search.toLowerCase()) ||
      a.category.toLowerCase().includes(search.toLowerCase()) ||
      a.brand.toLowerCase().includes(search.toLowerCase())
  );

  const filteredEmployees = employees.filter(
    (e) =>
      !search ||
      e.name.toLowerCase().includes(search.toLowerCase()) ||
      (e.position || '').toLowerCase().includes(search.toLowerCase()) ||
      e.department.toLowerCase().includes(search.toLowerCase()) ||
      e.contact.toLowerCase().includes(search.toLowerCase())
  );

  const metaItems = (tab === 'categories' ? categories : departments).filter(
    (m) =>
      !search ||
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.code.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 animate-enter">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Master Data
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Kelola tambah, ubah, dan hapus data aset, penerima, kategori, serta site.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-900/80 border border-slate-300/60 dark:border-white/10 overflow-x-auto max-w-full">
          {[
            { id: 'assets', label: `Master Aset (${assets.length})` },
            { id: 'employees', label: `Penerima (${employees.length})` },
            { id: 'categories', label: 'Kategori' },
            { id: 'departments', label: 'Site' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id as any);
                setSearch('');
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                tab === t.id
                  ? 'bg-[#1F4EAA] text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB: MASTER ASET */}
      {tab === 'assets' && (
        <div className="space-y-5 animate-enter-d1">
          <form onSubmit={handleAddAsset} noValidate className="glass-panel rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Tambah Aset Baru
              </h2>
              <div className="flex items-center gap-2">
                <label className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-slate-200/80 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-800 dark:text-slate-200 transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  Impor CSV
                  <input
                    type="file"
                    accept=".csv"
                    className="hidden"
                    onChange={(e) => {
                      handleImportAssets(e.target.files?.[0]);
                      e.currentTarget.value = '';
                    }}
                  />
                </label>
                <button
                  type="button"
                  onClick={() =>
                    downloadCSV(
                      'master-aset.csv',
                      ['Nama Aset', 'Kategori', 'Merek'],
                      assets.map((a) => [a.name, a.category, a.brand])
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-slate-200/80 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-800 dark:text-slate-200 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Ekspor CSV
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Nama Aset <span className="text-rose-500">*</span>
                </label>
                <input
                  value={aName}
                  onChange={(e) => setAName(e.target.value)}
                  placeholder="Contoh: TENSI DIGITAL"
                  className="w-full rounded-xl ui-input px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Kategori
                </label>
                <CustomSelect
                  value={aCat}
                  onChange={setACat}
                  placeholder="Pilih kategori..."
                  options={buildCategoryOptions(aCat)}
                  searchable
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Merek
                </label>
                <input
                  value={aBrand}
                  onChange={(e) => setABrand(e.target.value)}
                  placeholder="Contoh: OMRON / GEA / ABN"
                  className="w-full rounded-xl ui-input px-3 py-2 text-xs"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#1F4EAA] hover:bg-[#2A61CC] text-white h-[36px] transition-colors"
              >
                <Plus className="w-4 h-4" />
                Simpan Aset
              </button>
            </div>
          </form>

          <div className="glass-panel rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative w-full sm:max-w-xs">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama aset, kategori, atau merek..."
                  className="w-full rounded-xl ui-input pl-9 pr-3 py-2 text-xs"
                />
              </div>
              <span className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
                {filteredAssets.length} item
              </span>
            </div>

            {/* Mobile Card List */}
            <div className="sm:hidden divide-y divide-slate-200/80 dark:divide-white/8">
              {filteredAssets.map((a) => (
                <div key={a.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-medium text-sm text-slate-900 dark:text-white truncate">
                      {a.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {[a.category, a.brand].filter(Boolean).join(' · ') || '-'}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditAsset(a)}
                      className="p-2 rounded-lg text-[#1F4EAA] dark:text-sky-400 hover:bg-[#1F4EAA]/10"
                      aria-label="Ubah aset"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => confirmDeleteAsset(a)}
                      className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/15"
                      aria-label="Hapus aset"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden sm:block overflow-x-auto max-h-[540px] overflow-y-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 z-10">
                  <tr className="bg-[#1F4EAA] text-white text-left text-xs">
                    <th className="py-2.5 px-3 rounded-tl-lg">Nama Aset</th>
                    <th className="py-2.5 px-3">Kategori</th>
                    <th className="py-2.5 px-3">Merek</th>
                    <th className="py-2.5 px-3 rounded-tr-lg text-right w-28">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80 dark:divide-white/5">
                  {filteredAssets.map((a) => (
                    <tr key={a.id} className="hover:bg-[#1F4EAA]/5 dark:hover:bg-white/5 transition-colors">
                      <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-white">
                        <div className="flex items-center gap-2">
                          <Package className="w-3.5 h-3.5 text-[#1F4EAA] dark:text-sky-400 shrink-0" />
                          <span>{a.name}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-xs text-slate-600 dark:text-slate-300">
                        {a.category || '-'}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-slate-600 dark:text-slate-300">
                        {a.brand || '-'}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditAsset(a)}
                            className="p-1.5 rounded-lg text-[#1F4EAA] dark:text-sky-400 hover:bg-[#1F4EAA]/12 transition-colors"
                            title="Ubah aset"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => confirmDeleteAsset(a)}
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/15 transition-colors"
                            title="Hapus aset"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredAssets.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                        Tidak ada aset yang sesuai dengan pencarian.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: MASTER PENERIMA */}
      {tab === 'employees' && (
        <div className="space-y-5 animate-enter-d1">
          <form onSubmit={handleAddEmployee} noValidate className="glass-panel rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Tambah Penerima
              </h2>
              <div className="flex items-center gap-2">
                <label className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-slate-200/80 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-800 dark:text-slate-200 transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  Impor CSV
                  <input
                    type="file"
                    accept=".csv"
                    className="hidden"
                    onChange={(e) => {
                      handleImportEmployees(e.target.files?.[0]);
                      e.currentTarget.value = '';
                    }}
                  />
                </label>
                <button
                  type="button"
                  onClick={() =>
                    downloadCSV(
                      'master-penerima.csv',
                      ['Nama', 'Jabatan', 'Site', 'Kontak'],
                      employees.map((e) => [e.name, e.position || '', e.department, e.contact])
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-slate-200/80 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-800 dark:text-slate-200 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Ekspor CSV
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Nama <span className="text-rose-500">*</span>
                </label>
                <input
                  value={eName}
                  onChange={(e) => setEName(e.target.value)}
                  placeholder="Nama lengkap penerima"
                  className="w-full rounded-xl ui-input px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Jabatan
                </label>
                <input
                  value={ePosition}
                  onChange={(e) => setEPosition(e.target.value)}
                  placeholder="Contoh: Warehouse Asset Officer"
                  className="w-full rounded-xl ui-input px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Site
                </label>
                <CustomSelect
                  value={eSite}
                  onChange={setESite}
                  placeholder="Pilih site..."
                  options={buildSiteOptions(eSite)}
                  searchable
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Kontak
                </label>
                <input
                  value={eContact}
                  onChange={(e) => setEContact(e.target.value)}
                  placeholder="No. HP / WhatsApp"
                  className="w-full rounded-xl ui-input px-3 py-2 text-xs"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#1F4EAA] hover:bg-[#2A61CC] text-white h-[36px] transition-colors"
              >
                <Plus className="w-4 h-4" />
                Simpan Penerima
              </button>
            </div>
          </form>

          <div className="glass-panel rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative w-full sm:max-w-xs">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama, jabatan, site, atau kontak..."
                  className="w-full rounded-xl ui-input pl-9 pr-3 py-2 text-xs"
                />
              </div>
              <span className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
                {filteredEmployees.length} penerima
              </span>
            </div>

            {/* Mobile Card List */}
            <div className="sm:hidden divide-y divide-slate-200/80 dark:divide-white/8">
              {filteredEmployees.map((emp) => (
                <div key={emp.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-medium text-sm text-slate-900 dark:text-white truncate">
                      {emp.name}
                    </div>
                    {emp.position && (
                      <div className="text-xs text-[#1F4EAA] dark:text-sky-300 truncate mt-0.5">
                        {emp.position}
                      </div>
                    )}
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {[emp.department, emp.contact].filter(Boolean).join(' · ') || '-'}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditEmployee(emp)}
                      className="p-2 rounded-lg text-[#1F4EAA] dark:text-sky-400 hover:bg-[#1F4EAA]/10"
                      aria-label="Ubah penerima"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => confirmDeleteEmployee(emp)}
                      className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/15"
                      aria-label="Hapus penerima"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-[#1F4EAA] text-white text-left text-xs">
                    <th className="py-2.5 px-3 rounded-tl-lg">Nama</th>
                    <th className="py-2.5 px-3">Jabatan</th>
                    <th className="py-2.5 px-3">Site</th>
                    <th className="py-2.5 px-3">Kontak</th>
                    <th className="py-2.5 px-3 rounded-tr-lg text-right w-28">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80 dark:divide-white/5">
                  {filteredEmployees.map((emp) => (
                    <tr key={emp.id} className="hover:bg-[#1F4EAA]/5 dark:hover:bg-white/5 transition-colors">
                      <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-white">
                        {emp.name}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-slate-600 dark:text-slate-300">
                        {emp.position || '-'}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-slate-600 dark:text-slate-300">
                        {emp.department || '-'}
                      </td>
                      <td className="py-2.5 px-3 font-mono-num text-xs text-slate-600 dark:text-slate-300">
                        {emp.contact || '-'}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditEmployee(emp)}
                            className="p-1.5 rounded-lg text-[#1F4EAA] dark:text-sky-400 hover:bg-[#1F4EAA]/12 transition-colors"
                            title="Ubah penerima"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => confirmDeleteEmployee(emp)}
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/15 transition-colors"
                            title="Hapus penerima"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredEmployees.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                        Tidak ada penerima yang sesuai dengan pencarian.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: KATEGORI & SITE */}
      {(tab === 'categories' || tab === 'departments') && (
        <div className="glass-panel rounded-2xl p-5 space-y-5 animate-enter-d1">
          <form onSubmit={handleAddMeta} noValidate className="flex flex-wrap gap-3 items-center">
            <input
              value={metaCode}
              onChange={(e) => setMetaCode(e.target.value)}
              placeholder={tab === 'categories' ? 'Kode (mis. MED)' : 'Kode (mis. TBS)'}
              className="w-36 rounded-xl ui-input px-3 py-2 text-xs font-mono"
            />
            <input
              value={metaName}
              onChange={(e) => setMetaName(e.target.value)}
              placeholder={tab === 'categories' ? 'Nama Kategori *' : 'Nama Site *'}
              className="flex-1 min-w-[200px] rounded-xl ui-input px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-semibold bg-[#1F4EAA] hover:bg-[#2A61CC] text-white transition-colors"
            >
              <Plus className="w-4 h-4" />
              Tambah
            </button>
          </form>

          <div className="relative w-full sm:max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Cari ${tab === 'categories' ? 'kategori' : 'site'}...`}
              className="w-full rounded-xl ui-input pl-9 pr-3 py-2 text-xs"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#1F4EAA] text-white text-left text-xs">
                  <th className="py-2.5 px-3 rounded-tl-lg w-28">Kode</th>
                  <th className="py-2.5 px-3">Nama</th>
                  <th className="py-2.5 px-3 rounded-tr-lg text-right w-28">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-white/5">
                {metaItems.map((item) => (
                  <tr key={item.id} className="hover:bg-[#1F4EAA]/5 dark:hover:bg-white/5 transition-colors">
                    <td className="py-2.5 px-3 font-mono-num text-xs text-slate-600 dark:text-slate-300">
                      {item.code}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-white">
                      {item.name}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setEditingMeta({
                              kind: tab,
                              id: item.id,
                              code: item.code,
                              name: item.name,
                            })
                          }
                          className="p-1.5 rounded-lg text-[#1F4EAA] dark:text-sky-400 hover:bg-[#1F4EAA]/12 transition-colors"
                          title="Ubah"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => confirmDeleteMeta(tab, item)}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/15 transition-colors"
                          title="Hapus"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {metaItems.length === 0 && (
                  <tr>
                    <td colSpan={3} className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                      Tidak ada data yang cocok.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL EDIT ASET */}
      {editingAsset && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setEditingAsset(null)}
        >
          <form
            onSubmit={handleSaveEditAsset}
            noValidate
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0e1526] border border-slate-200 dark:border-white/12 shadow-2xl p-6 space-y-4 animate-pop-in"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Ubah Data Aset</h3>
              <button
                type="button"
                onClick={() => setEditingAsset(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Nama Aset <span className="text-rose-500">*</span>
                </label>
                <input
                  value={eaName}
                  onChange={(e) => setEaName(e.target.value)}
                  className="w-full rounded-xl ui-input px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Kategori
                </label>
                <CustomSelect
                  value={eaCat}
                  onChange={setEaCat}
                  placeholder="Pilih kategori..."
                  options={buildCategoryOptions(eaCat)}
                  searchable
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Merek
                </label>
                <input
                  value={eaBrand}
                  onChange={(e) => setEaBrand(e.target.value)}
                  className="w-full rounded-xl ui-input px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingAsset(null)}
                className="px-4 py-2 rounded-full text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-slate-200"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-semibold bg-[#1F4EAA] hover:bg-[#2A61CC] text-white disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                {savingEdit ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL EDIT PENERIMA */}
      {editingEmployee && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setEditingEmployee(null)}
        >
          <form
            onSubmit={handleSaveEditEmployee}
            noValidate
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0e1526] border border-slate-200 dark:border-white/12 shadow-2xl p-6 space-y-4 animate-pop-in"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Ubah Data Penerima</h3>
              <button
                type="button"
                onClick={() => setEditingEmployee(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Nama <span className="text-rose-500">*</span>
                </label>
                <input
                  value={eeName}
                  onChange={(e) => setEeName(e.target.value)}
                  className="w-full rounded-xl ui-input px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Jabatan
                </label>
                <input
                  value={eePosition}
                  onChange={(e) => setEePosition(e.target.value)}
                  placeholder="Contoh: Warehouse Asset Officer"
                  className="w-full rounded-xl ui-input px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Site
                </label>
                <CustomSelect
                  value={eeSite}
                  onChange={setEeSite}
                  placeholder="Pilih site..."
                  options={buildSiteOptions(eeSite)}
                  searchable
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Kontak
                </label>
                <input
                  value={eeContact}
                  onChange={(e) => setEeContact(e.target.value)}
                  className="w-full rounded-xl ui-input px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingEmployee(null)}
                className="px-4 py-2 rounded-full text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-slate-200"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-semibold bg-[#1F4EAA] hover:bg-[#2A61CC] text-white disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                {savingEdit ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL EDIT KATEGORI / SITE */}
      {editingMeta && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setEditingMeta(null)}
        >
          <form
            onSubmit={handleSaveEditMeta}
            noValidate
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0e1526] border border-slate-200 dark:border-white/12 shadow-2xl p-6 space-y-4 animate-pop-in"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Ubah {editingMeta.kind === 'categories' ? 'Kategori' : 'Site'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingMeta(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Kode
                </label>
                <input
                  value={editingMeta.code}
                  onChange={(e) => setEditingMeta({ ...editingMeta, code: e.target.value })}
                  className="w-full rounded-xl ui-input px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Nama <span className="text-rose-500">*</span>
                </label>
                <input
                  value={editingMeta.name}
                  onChange={(e) => setEditingMeta({ ...editingMeta, name: e.target.value })}
                  className="w-full rounded-xl ui-input px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingMeta(null)}
                className="px-4 py-2 rounded-full text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-slate-200"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-semibold bg-[#1F4EAA] hover:bg-[#2A61CC] text-white disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                {savingEdit ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
