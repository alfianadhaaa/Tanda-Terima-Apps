import React, { useState } from 'react';
import { Database, Save, KeyRound, PackageCheck, Upload, FileText, RectangleVertical, RectangleHorizontal } from 'lucide-react';
import { ActivityLog, AppSettings } from '../types';
import { formatDateTimeID } from '../lib/format';
import { SignatureCanvas } from './SignatureCanvas';
import { CustomSelect } from './CustomSelect';
import { AlertModalOptions } from './AlertModal';
import { apiFetch, downloadAuthorizedFile } from '../lib/api';

interface SettingsViewProps {
  settings: AppSettings;
  logs: ActivityLog[];
  onSaved: (next: AppSettings) => void;
  onToast: (type: 'success' | 'error', msg: string) => void;
  onAlert: (opts: AlertModalOptions) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  logs,
  onSaved,
  onToast,
  onAlert,
}) => {
  const [form, setForm] = useState<AppSettings>(settings);
  const [saving, setSaving] = useState(false);

  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [passLoading, setPassLoading] = useState(false);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: string[] = [];
    if (!form.company_name.trim()) errors.push('Nama perusahaan wajib diisi.');
    if (!form.document_title.trim()) errors.push('Judul dokumen cetak wajib diisi.');
    if (!form.number_format.trim() || !form.number_format.includes('{URUT')) {
      errors.push('Format nomor dokumen wajib mengandung placeholder {URUT} atau {URUT:3}.');
    }
    if (errors.length > 0) {
      onAlert({
        type: 'warning',
        title: 'Validasi Pengaturan',
        message: 'Mohon periksa kembali isian berikut sebelum menyimpan:',
        details: errors,
      });
      return;
    }
    setSaving(true);
    try {
      const updated = await apiFetch<AppSettings>('/api/settings', {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      onSaved(updated);
      onToast('success', 'Pengaturan aplikasi berhasil disimpan.');
    } catch (err: any) {
      onAlert({
        type: 'error',
        title: 'Gagal Menyimpan Pengaturan',
        message: err.message || 'Gagal menyimpan pengaturan.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleLogoFile = (file: File | undefined) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      onAlert({
        type: 'warning',
        title: 'Ukuran File Terlalu Besar',
        message: 'Ukuran file logo maksimal 2MB. Silakan pilih file gambar yang lebih kecil.',
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, logo_url: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: string[] = [];
    if (form.require_login && !currPass.trim()) {
      errors.push('Kata sandi saat ini wajib diisi.');
    }
    if (newPass.length < 6) {
      errors.push('Kata sandi baru harus terdiri dari minimal 6 karakter.');
    }
    if (errors.length > 0) {
      onAlert({
        type: 'warning',
        title: 'Validasi Kata Sandi',
        message: 'Periksa isian kata sandi berikut:',
        details: errors,
      });
      return;
    }
    setPassLoading(true);
    try {
      await apiFetch('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ current_password: currPass, new_password: newPass }),
      });
      setCurrPass('');
      setNewPass('');
      onAlert({
        type: 'success',
        title: 'Kata Sandi Diperbarui',
        message: 'Kata sandi admin berhasil diubah.',
      });
    } catch (err: any) {
      onAlert({
        type: 'error',
        title: 'Gagal Mengganti Kata Sandi',
        message: err.message || 'Kata sandi saat ini tidak sesuai.',
      });
    } finally {
      setPassLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 animate-enter">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Pengaturan &amp; Utilitas
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Identitas perusahaan, format penomoran, judul &amp; catatan cetakan, tanda tangan tetap, backup SQL, dan paket Laragon PHP.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              downloadAuthorizedFile(
                '/api/backup.sql',
                `backup-ttm-whs-${new Date().toISOString().slice(0, 10)}.sql`
              )
            }
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold bg-slate-200/80 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            <Database className="w-4 h-4" />
            Backup Database (.sql)
          </button>
          <button
            type="button"
            onClick={() =>
              downloadAuthorizedFile(
                '/api/laragon-package.zip',
                'tanda-terima-aset-laragon-php8.zip'
              )
            }
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold bg-[#1F4EAA] hover:bg-[#2A61CC] text-white transition-all hover:shadow-lg hover:shadow-[#1F4EAA]/25 whitespace-nowrap shrink-0"
          >
            <PackageCheck className="w-4 h-4" />
            Unduh Paket Laragon PHP 8 (.zip)
          </button>
        </div>
      </div>

      {/* Form Pengaturan Utama */}
      <form onSubmit={handleSaveSettings} noValidate className="glass-panel rounded-2xl p-6 space-y-6 animate-enter-d1">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Nama Perusahaan
            </label>
            <input
              value={form.company_name}
              onChange={(e) => setForm({ ...form, company_name: e.target.value })}
              className="w-full rounded-xl ui-input px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Logo Perusahaan (PNG/JPG)
            </label>
            <div className="flex items-center gap-3">
              <div className="h-10 px-3 bg-white rounded-xl border border-slate-200 flex items-center justify-center shrink-0">
                <img
                  src={form.logo_url || '/assets/img/logo.png'}
                  alt="Preview Logo"
                  className="h-6 object-contain"
                />
              </div>
              <label className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-slate-200/80 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-800 dark:text-slate-200">
                <Upload className="w-3.5 h-3.5" />
                Ganti Logo
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  className="hidden"
                  onChange={(e) => handleLogoFile(e.target.files?.[0])}
                />
              </label>
            </div>
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Alamat Perusahaan (Header Dokumen Cetak)
            </label>
            <input
              value={form.company_address}
              onChange={(e) => setForm({ ...form, company_address: e.target.value })}
              className="w-full rounded-xl ui-input px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-5 border-t border-slate-200 dark:border-white/10">
          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Judul Dokumen Cetak
            </label>
            <input
              value={form.document_title}
              onChange={(e) => setForm({ ...form, document_title: e.target.value })}
              className="w-full rounded-xl ui-input px-3 py-2 text-sm font-semibold"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Format Nomor Dokumen ({'{URUT:3}'}, {'{BULAN_ROMAWI}'}, {'{TAHUN}'})
            </label>
            <input
              value={form.number_format}
              onChange={(e) => setForm({ ...form, number_format: e.target.value })}
              className="w-full rounded-xl ui-input px-3 py-2 text-sm font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Ukuran Kertas Default
            </label>
            <CustomSelect
              value={form.default_paper_size}
              onChange={(val) => setForm({ ...form, default_paper_size: val as 'A4' | 'A5' })}
              options={[
                { value: 'A4', label: 'A4 (210 x 297 mm)', icon: <FileText className="w-3.5 h-3.5" /> },
                { value: 'A5', label: 'A5 (148 x 210 mm)', icon: <FileText className="w-3.5 h-3.5" /> },
              ]}
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Orientasi Default
            </label>
            <CustomSelect
              value={form.default_orientation}
              onChange={(val) =>
                setForm({ ...form, default_orientation: val as 'portrait' | 'landscape' })
              }
              options={[
                { value: 'portrait', label: 'Portrait', icon: <RectangleVertical className="w-3.5 h-3.5" /> },
                { value: 'landscape', label: 'Landscape', icon: <RectangleHorizontal className="w-3.5 h-3.5" /> },
              ]}
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Penandatangan Mengetahui
            </label>
            <input
              value={form.mengetahui_name}
              onChange={(e) => setForm({ ...form, mengetahui_name: e.target.value })}
              className="w-full rounded-xl ui-input px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Jabatan Mengetahui
            </label>
            <input
              value={form.mengetahui_position}
              onChange={(e) => setForm({ ...form, mengetahui_position: e.target.value })}
              className="w-full rounded-xl ui-input px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
            Catatan Resmi pada Dokumen Cetak (per baris)
          </label>
          <textarea
            rows={4}
            value={form.document_notes}
            onChange={(e) => setForm({ ...form, document_notes: e.target.value })}
            className="w-full rounded-xl ui-input px-3 py-2 text-xs leading-relaxed"
          />
        </div>

        <div>
          <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
            Teks Footer Cetakan
          </label>
          <input
            value={form.footer_text}
            onChange={(e) => setForm({ ...form, footer_text: e.target.value })}
            className="w-full rounded-xl ui-input px-3 py-2 text-sm"
          />
        </div>

        {/* Tanda Tangan Tetap Penyerah */}
        <div className="pt-5 border-t border-slate-200 dark:border-white/10 grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Opsional Default Penyerah &amp; Keamanan
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Nama Penyerah Default (kosongkan untuk manual)
                </label>
                <input
                  value={form.fixed_penyerah_name}
                  onChange={(e) => setForm({ ...form, fixed_penyerah_name: e.target.value })}
                  className="w-full rounded-xl ui-input px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Jabatan Default
                </label>
                <input
                  value={form.fixed_penyerah_position}
                  onChange={(e) => setForm({ ...form, fixed_penyerah_position: e.target.value })}
                  className="w-full rounded-xl ui-input px-3 py-2 text-xs"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={form.duplicate_watermark}
                onChange={(e) => setForm({ ...form, duplicate_watermark: e.target.checked })}
                className="accent-[#1F4EAA]"
              />
              Tampilkan cap &ldquo;DUPLIKAT / SALINAN&rdquo; otomatis saat mencetak ulang dokumen
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={form.require_login}
                onChange={(e) => setForm({ ...form, require_login: e.target.checked })}
                className="accent-[#1F4EAA]"
              />
              Wajibkan login admin (matikan untuk mode akses langsung tanpa login)
            </label>
          </div>

          <div>
            <SignatureCanvas
              label="Simpan Tanda Tangan Tetap Penyerah (Opsional)"
              value={form.fixed_penyerah_signature || null}
              onChange={(val) => setForm({ ...form, fixed_penyerah_signature: val || '' })}
            />
          </div>
        </div>

        <div className="flex justify-end pt-4 border-t border-slate-200 dark:border-white/10">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-semibold bg-[#1F4EAA] hover:bg-[#2A61CC] text-white transition-colors"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
          </button>
        </div>
      </form>

      {/* Ganti Kata Sandi + Panduan */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form onSubmit={handleChangePassword} noValidate className="glass-panel rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-slate-900 dark:text-white font-semibold text-sm">
            <KeyRound className="w-4 h-4 text-[#1F4EAA] dark:text-sky-400" />
            Ganti Kata Sandi Admin
          </div>
          <div className="space-y-3">
            {form.require_login && (
              <input
                type="password"
                value={currPass}
                onChange={(e) => setCurrPass(e.target.value)}
                placeholder="Kata sandi saat ini"
                className="w-full rounded-xl ui-input px-3 py-2 text-xs"
              />
            )}
            <input
              type="password"
              required
              minLength={6}
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              placeholder="Kata sandi baru (minimal 6 karakter)"
              className="w-full rounded-xl ui-input px-3 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={passLoading}
              className="px-5 py-2 rounded-full text-xs font-semibold bg-slate-200 hover:bg-slate-300 dark:bg-white/10 dark:hover:bg-white/15 text-slate-800 dark:text-white"
            >
              Perbarui Kata Sandi
            </button>
          </div>
        </form>

        <div className="glass-panel rounded-2xl p-6 space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Panduan Singkat Laragon &amp; Restore Database
          </h3>
          <p>
            1. Unduh <strong>Paket Laragon PHP 8 (.zip)</strong> lalu ekstrak ke{' '}
            <span className="font-mono text-[#1F4EAA] dark:text-sky-300">
              C:\laragon\www\tanda-terima-aset\
            </span>
            .
          </p>
          <p>
            2. Import <span className="font-mono text-[#1F4EAA] dark:text-sky-300">database.sql</span>{' '}
            di phpMyAdmin atau HeidiSQL, lalu periksa koneksi di{' '}
            <span className="font-mono">config.php</span>.
          </p>
          <p>
            3. Buka <span className="font-mono text-[#1F4EAA] dark:text-sky-300">http://tanda-terima-aset.test</span>{' '}
            dan masuk dengan <strong>admin / admin123</strong>.
          </p>
        </div>
      </div>

      {/* Log Aktivitas */}
      <div className="glass-panel rounded-2xl p-5">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-4">
          Log Aktivitas Ringkas
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[#1F4EAA] text-white text-left">
                <th className="py-2.5 px-3 rounded-tl-lg">Waktu</th>
                <th className="py-2.5 px-3">Aksi</th>
                <th className="py-2.5 px-3">Detail</th>
                <th className="py-2.5 px-3 rounded-tr-lg">Oleh</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-white/5">
              {logs.map((l) => (
                <tr key={l.id} className="hover:bg-[#1F4EAA]/5 dark:hover:bg-white/5">
                  <td className="py-2.5 px-3 font-mono-num text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {formatDateTimeID(l.created_at)}
                  </td>
                  <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                    {l.action}
                  </td>
                  <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">{l.detail}</td>
                  <td className="py-2.5 px-3 text-slate-500 dark:text-slate-400">{l.actor}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
