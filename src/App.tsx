import React, { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  FileText,
  Package,
  Users,
  Settings,
  LogOut,
  CheckCircle2,
  AlertTriangle,
  ChevronLeft,
  Sun,
  Moon,
  Menu,
  X,
  Plus,
  Eye,
  EyeOff,
  QrCode,
  Printer,
  Hash,
} from 'lucide-react';
import {
  ActivityLog,
  AppSettings,
  Asset,
  Category,
  DashboardStats,
  Department,
  Employee,
  Receipt,
} from './types';
import { apiFetch, setAuthToken } from './lib/api';
import { DashboardView } from './components/DashboardView';
import { ReceiptsView } from './components/ReceiptsView';
import { MasterView } from './components/MasterView';
import { SettingsView } from './components/SettingsView';
import { ReceiptFormModal } from './components/ReceiptFormModal';
import { ReceiptDetailModal } from './components/ReceiptDetailModal';
import { PrintReceiptModal } from './components/PrintReceiptModal';
import { AlertModal, AlertModalOptions } from './components/AlertModal';

export type NavKey = 'dashboard' | 'receipts' | 'assets' | 'employees' | 'settings';

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('tta_theme');
    return saved === 'light' ? 'light' : 'dark';
  });
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [authChecked, setAuthChecked] = useState(false);
  const [requireLogin, setRequireLogin] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [loginLogo, setLoginLogo] = useState('/assets/img/logo.png');

  const [loginUser, setLoginUser] = useState('admin');
  const [loginPass, setLoginPass] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loginErr, setLoginErr] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeNav, setActiveNav] = useState<NavKey>('dashboard');
  const [loading, setLoading] = useState(false);

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [logs, setLogs] = useState<ActivityLog[]>([]);

  const [formState, setFormState] = useState<{
    open: boolean;
    mode: 'create' | 'edit' | 'duplicate';
    receipt: Receipt | null;
  }>({ open: false, mode: 'create', receipt: null });

  const [detailReceipt, setDetailReceipt] = useState<Receipt | null>(null);
  const [printReceipt, setPrintReceipt] = useState<Receipt | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [alertState, setAlertState] = useState<(AlertModalOptions & { open: boolean; loading?: boolean })>({
    open: false,
    type: 'info',
    title: '',
    message: '',
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('tta_theme', theme);
  }, [theme]);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4200);
  }, []);

  const showAlert = useCallback((opts: AlertModalOptions) => {
    setAlertState({ ...opts, open: true, loading: false });
  }, []);

  const closeAlert = useCallback(() => {
    setAlertState((prev) => ({ ...prev, open: false, loading: false }));
  }, []);

  const handleAlertConfirm = useCallback(async () => {
    if (alertState.onConfirm) {
      setAlertState((prev) => ({ ...prev, loading: true }));
      try {
        await alertState.onConfirm();
      } finally {
        setAlertState((prev) => ({ ...prev, open: false, loading: false }));
      }
    } else {
      closeAlert();
    }
  }, [alertState, closeAlert]);

  const loadAllData = useCallback(async () => {
    setLoading(true);
    try {
      const [dashRes, recRes, assetRes, empRes, metaRes, setRes, logRes] = await Promise.all([
        apiFetch<DashboardStats>('/api/dashboard'),
        apiFetch<Receipt[]>('/api/receipts'),
        apiFetch<Asset[]>('/api/assets'),
        apiFetch<Employee[]>('/api/employees'),
        apiFetch<{ categories: Category[]; departments: Department[] }>('/api/meta'),
        apiFetch<AppSettings>('/api/settings'),
        apiFetch<ActivityLog[]>('/api/logs'),
      ]);
      setStats(dashRes);
      setReceipts(recRes);
      setAssets(assetRes);
      setEmployees(empRes);
      setCategories(metaRes.categories);
      setDepartments(metaRes.departments);
      setSettings(setRes);
      setLogs(logRes);
    } catch (err: any) {
      if (String(err.message).includes('401') || String(err.message).includes('Sesi')) {
        setAuthenticated(false);
        setAuthToken(null);
      } else {
        showToast('error', err.message || 'Gagal memuat data.');
      }
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    (async () => {
      try {
        const status = await apiFetch<{ require_login: boolean; logo_url?: string }>('/api/auth/status');
        setRequireLogin(status.require_login);
        if (status.logo_url) setLoginLogo(status.logo_url);
        if (!status.require_login) {
          setAuthenticated(true);
        }
      } catch {
        // fallback ke form login
      } finally {
        setAuthChecked(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (authenticated) {
      loadAllData();
    }
  }, [authenticated, loadAllData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginErr('');
    setLoggingIn(true);
    try {
      const res = await apiFetch<{ token: string }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username: loginUser, password: loginPass }),
      });
      setAuthToken(res.token);
      setAuthenticated(true);
      setLoginPass('');
    } catch (err: any) {
      setLoginErr(err.message || 'Gagal masuk.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setAuthToken(null);
    setAuthenticated(false);
    setMobileMenuOpen(false);
  };

  const navigateTo = (key: NavKey) => {
    setActiveNav(key);
    setMobileMenuOpen(false);
  };

  const mainNavItems: { key: NavKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { key: 'receipts', label: 'Tanda Terima', icon: FileText },
    { key: 'assets', label: 'Master Aset', icon: Package },
    { key: 'employees', label: 'Penerima', icon: Users },
  ];

  const BackdropDecoration = () => (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-0 no-print">
      <div className="absolute inset-0 bg-grid-pattern opacity-80" />
      <div className="absolute -bottom-36 left-1/2 -translate-x-1/2 w-[780px] h-[260px] rounded-full border border-slate-400/12 dark:border-white/5" />
      <div className="absolute -bottom-24 left-1/2 -translate-x-1/2 w-[520px] h-[170px] rounded-full border border-[#1F4EAA]/15 dark:border-[#3B82F6]/15" />
    </div>
  );

  if (!authChecked) {
    return (
      <div className="min-h-screen app-backdrop flex items-center justify-center text-sm text-slate-600 dark:text-slate-300">
        Memuat aplikasi...
      </div>
    );
  }

  if (!authenticated && requireLogin) {
    return (
      <div className="min-h-screen app-backdrop relative flex items-center justify-center p-4 sm:p-6">
        <BackdropDecoration />
        <button
          type="button"
          onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          className="fixed top-4 right-4 z-20 inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold glass-panel text-slate-700 dark:text-slate-200 hover:-translate-y-0.5 transition-transform"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-[#1F4EAA]" />}
          <span>{theme === 'dark' ? 'Tema Terang' : 'Tema Gelap'}</span>
        </button>

        <div className="relative z-10 w-full max-w-4xl glass-panel rounded-3xl overflow-hidden grid grid-cols-1 md:grid-cols-12 animate-enter">
          {/* Panel Arsitektural Kiri */}
          <div className="md:col-span-5 bg-gradient-to-br from-[#1F4EAA] via-[#173D8B] to-[#0D2252] text-white p-7 sm:p-8 flex flex-col justify-between relative overflow-hidden">
            <svg
              aria-hidden="true"
              className="absolute -right-16 -bottom-16 w-64 h-64 text-white/10 pointer-events-none"
              viewBox="0 0 200 200"
              fill="none"
            >
              <circle cx="100" cy="100" r="90" stroke="currentColor" strokeWidth="1" />
              <circle cx="100" cy="100" r="65" stroke="currentColor" strokeWidth="1" />
              <circle cx="100" cy="100" r="40" stroke="currentColor" strokeWidth="1" />
            </svg>

            <div className="space-y-5 relative z-10">
              <div className="bg-white rounded-2xl px-4 py-3 inline-flex items-center justify-center shadow-sm">
                <img
                  src={loginLogo}
                  alt="Logo Perusahaan"
                  className="h-8 object-contain"
                  referrerPolicy="no-referrer"
                />
              </div>

              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white leading-snug">
                  Tanda Terima Warehouse Aset
                </h1>
                <p className="text-xs sm:text-sm text-blue-100/85 mt-2 leading-relaxed">
                  Sistem pencatatan serah terima inventaris kantor yang cepat, terstruktur, dan siap cetak.
                </p>
              </div>
            </div>

            <div className="relative z-10 mt-8 pt-6 border-t border-white/15 space-y-3 text-xs text-blue-50/90">
              <div className="flex items-center gap-2.5">
                <Hash className="w-4 h-4 text-sky-300 shrink-0" />
                <span>Penomoran otomatis berurutan per tahun</span>
              </div>
              <div className="flex items-center gap-2.5">
                <QrCode className="w-4 h-4 text-sky-300 shrink-0" />
                <span>QR Code memuat rincian barang di dokumen</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Printer className="w-4 h-4 text-sky-300 shrink-0" />
                <span>Cetakan putih formal hemat tinta (A4 / A5)</span>
              </div>
            </div>
          </div>

          {/* Panel Form Login Kanan */}
          <div className="md:col-span-7 p-7 sm:p-9 flex flex-col justify-center space-y-6">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Masuk ke Ruang Kerja
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Masukkan kredensial pengelola warehouse untuk melanjutkan.
              </p>
            </div>

            {loginErr && (
              <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                <span>{loginErr}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Username
                </label>
                <input
                  value={loginUser}
                  onChange={(e) => setLoginUser(e.target.value)}
                  required
                  autoFocus
                  className="w-full rounded-xl ui-input px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Kata Sandi
                </label>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={loginPass}
                    onChange={(e) => setLoginPass(e.target.value)}
                    required
                    placeholder="Masukkan kata sandi"
                    className="w-full rounded-xl ui-input pl-3.5 pr-10 py-2.5 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    aria-label={showPass ? 'Sembunyikan sandi' : 'Lihat sandi'}
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <button
                type="submit"
                disabled={loggingIn}
                className="w-full py-2.5 rounded-full text-sm font-semibold bg-[#1F4EAA] hover:bg-[#2A61CC] text-white transition-all duration-200 hover:shadow-lg hover:shadow-[#1F4EAA]/25 disabled:opacity-50"
              >
                {loggingIn ? 'Memeriksa...' : 'Masuk'}
              </button>
            </form>

            <div className="text-xs text-slate-500 dark:text-slate-400 pt-3 border-t border-slate-200/80 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
              <span>Akun awal:</span>
              <span className="font-mono-num text-slate-700 dark:text-slate-200">
                admin / admin123
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen app-backdrop relative flex flex-col md:flex-row">
      <BackdropDecoration />

      {/* Mobile Top Bar (Slim <15% viewport height) */}
      <header className="no-print md:hidden sticky top-0 z-30 h-14 px-4 flex items-center justify-between gap-3 bg-white/90 dark:bg-[#060E21]/90 backdrop-blur-xl border-b border-slate-200/80 dark:border-white/10">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Buka menu navigasi"
            className="w-10 h-10 -ml-1.5 rounded-xl flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="bg-white rounded-lg px-2.5 py-1 border border-slate-200/80 flex items-center shrink-0">
            <img
              src={settings?.logo_url || '/assets/img/logo.png'}
              alt="Logo"
              className="h-5 object-contain"
              referrerPolicy="no-referrer"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            aria-label="Ganti tema"
            className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-[#1F4EAA]" />}
          </button>
          <button
            type="button"
            onClick={() => setFormState({ open: true, mode: 'create', receipt: null })}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-[#1F4EAA] text-white whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Buat
          </button>
        </div>
      </header>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div
          className="no-print md:hidden fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="w-72 max-w-[85vw] h-full bg-white dark:bg-[#071128] border-r border-slate-200 dark:border-white/10 p-5 flex flex-col justify-between shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between gap-3 mb-6">
                <div className="bg-white rounded-xl px-3.5 py-2 border border-slate-200/80">
                  <img
                    src={settings?.logo_url || '/assets/img/logo.png'}
                    alt="Logo Perusahaan"
                    className="h-6 object-contain"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"
                  aria-label="Tutup menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <nav className="flex flex-col gap-1.5">
                {mainNavItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeNav === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => navigateTo(item.key)}
                      className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors min-h-[44px] ${
                        active
                          ? 'bg-[#1F4EAA] text-white font-semibold'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
                <div className="my-3 border-t border-slate-200 dark:border-white/10" />
                <button
                  type="button"
                  onClick={() => navigateTo('settings')}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors min-h-[44px] ${
                    activeNav === 'settings'
                      ? 'bg-[#1F4EAA] text-white font-semibold'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5'
                  }`}
                >
                  <Settings className="w-4 h-4 shrink-0" />
                  <span>Pengaturan</span>
                </button>
              </nav>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-white/10 space-y-3">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate">
                {settings?.company_name || 'PT Bumame Cahaya Medika'}
              </div>
              {requireLogin && (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 min-h-[44px]"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Keluar</span>
                </button>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Desktop Animated Collapsible Sidebar (Spring Morph) */}
      <aside
        data-collapsed={sidebarCollapsed ? 'true' : 'false'}
        className={`no-print hidden md:flex sticky top-0 h-screen z-20 shrink-0 sidebar-shell
          bg-white/92 dark:bg-[#060E21]/92 backdrop-blur-xl
          border-r border-slate-200/80 dark:border-white/10
          flex-col justify-between
          ${sidebarCollapsed ? 'w-[78px] px-3 py-4 shadow-lg shadow-[#1F4EAA]/5' : 'w-[254px] p-4'}`}
      >
        <button
          type="button"
          onClick={() => setSidebarCollapsed((c) => !c)}
          aria-label={sidebarCollapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
          style={{ transform: sidebarCollapsed ? 'rotate(180deg) scale(1.04)' : 'rotate(0deg)' }}
          className="sidebar-toggle-btn flex items-center justify-center w-7 h-7 rounded-full
            bg-white dark:bg-[#0B1733] border border-slate-200 dark:border-white/15
            text-slate-600 dark:text-slate-200 shadow-md
            hover:bg-[#1F4EAA] hover:text-white hover:border-[#1F4EAA]
            absolute -right-3.5 top-8 z-30"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div>
          <div
            className={`sidebar-logo-frame bg-white border border-slate-200/80 flex items-center justify-center mb-6 overflow-hidden ${
              sidebarCollapsed ? 'h-12 w-12 mx-auto rounded-2xl px-1 shadow-sm' : 'h-12 w-full rounded-xl px-4'
            }`}
          >
            {sidebarCollapsed ? (
              <img
                src="/assets/img/logo-mark.png"
                alt="Logo"
                className="h-7 w-7 object-contain animate-pop-in"
                referrerPolicy="no-referrer"
              />
            ) : (
              <img
                src={settings?.logo_url || '/assets/img/logo.png'}
                alt="Logo Perusahaan"
                className="h-6 max-w-full object-contain animate-fade-in"
                referrerPolicy="no-referrer"
              />
            )}
          </div>

          <nav className="flex flex-col gap-1.5">
            {mainNavItems.map((item) => {
              const Icon = item.icon;
              const active = activeNav === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveNav(item.key)}
                  className={`sidebar-nav-item group flex items-center rounded-xl text-xs font-medium shrink-0 ${
                    sidebarCollapsed ? 'justify-center px-0 py-3 w-12 mx-auto' : 'gap-3 px-3.5 py-2.5 w-full'
                  } ${
                    active
                      ? 'bg-[#1F4EAA] text-white font-semibold shadow-md shadow-[#1F4EAA]/28'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/90 dark:hover:bg-white/6'
                  }`}
                >
                  <Icon
                    className={`w-[18px] h-[18px] stroke-[1.8] shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:scale-110 ${
                      active ? 'text-white' : ''
                    }`}
                  />
                  <span className="sidebar-label">{item.label}</span>
                  <span
                    className="sidebar-tooltip px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xl"
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </nav>

          <div className="my-4 border-t border-slate-200/80 dark:border-white/10" />

          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => setActiveNav('settings')}
              className={`sidebar-nav-item group flex items-center rounded-xl text-xs font-medium shrink-0 ${
                sidebarCollapsed ? 'justify-center px-0 py-3 w-12 mx-auto' : 'gap-3 px-3.5 py-2.5 w-full'
              } ${
                activeNav === 'settings'
                  ? 'bg-[#1F4EAA] text-white font-semibold shadow-md shadow-[#1F4EAA]/28'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/90 dark:hover:bg-white/6'
              }`}
            >
              <Settings className="w-[18px] h-[18px] stroke-[1.8] shrink-0 transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:rotate-45" />
              <span className="sidebar-label">Pengaturan</span>
              <span className="sidebar-tooltip px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xl">
                Pengaturan
              </span>
            </button>

            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              className={`sidebar-nav-item group flex items-center rounded-xl text-xs font-medium shrink-0 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/90 dark:hover:bg-white/6 ${
                sidebarCollapsed ? 'justify-center px-0 py-3 w-12 mx-auto' : 'gap-3 px-3.5 py-2.5 w-full'
              }`}
            >
              {theme === 'dark' ? (
                <Sun className="w-[18px] h-[18px] stroke-[1.8] text-amber-300 shrink-0 transition-transform duration-300 group-hover:rotate-45" />
              ) : (
                <Moon className="w-[18px] h-[18px] stroke-[1.8] text-[#1F4EAA] shrink-0 transition-transform duration-300 group-hover:-rotate-12" />
              )}
              <span className="sidebar-label">{theme === 'dark' ? 'Tema Terang' : 'Tema Gelap'}</span>
              <span className="sidebar-tooltip px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xl">
                {theme === 'dark' ? 'Tema Terang' : 'Tema Gelap'}
              </span>
            </button>
          </div>
        </div>

        <div className="pt-4 mt-4 border-t border-slate-200/80 dark:border-white/10 space-y-2.5">
          <div className="sidebar-label text-xs font-semibold text-slate-700 dark:text-slate-200 truncate px-1">
            {settings?.company_name || 'PT Bumame Cahaya Medika'}
          </div>
          {requireLogin ? (
            <button
              type="button"
              onClick={handleLogout}
              className={`sidebar-nav-item group inline-flex items-center justify-center rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-slate-700 dark:text-slate-300 ${
                sidebarCollapsed ? 'w-12 h-11 mx-auto' : 'w-full gap-2 px-4 py-2'
              }`}
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span className="sidebar-label">Keluar</span>
              <span className="sidebar-tooltip px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xl">
                Keluar
              </span>
            </button>
          ) : (
            <div className="sidebar-label text-[11px] text-slate-500 dark:text-slate-400 px-1">
              Mode Tanpa Login
            </div>
          )}
        </div>
      </aside>

      {/* Konten Utama */}
      <main className="no-print relative z-10 flex-1 min-w-0 p-4 sm:p-6 md:p-8">
        <div className="max-w-[1380px] mx-auto w-full">
          {toast && (
            <div
              className={`fixed top-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl border text-xs font-medium shadow-xl backdrop-blur-md animate-enter ${
                toast.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/90 dark:border-emerald-500/40 dark:text-emerald-200'
                  : 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/90 dark:border-rose-500/40 dark:text-rose-200'
              }`}
            >
              {toast.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
              )}
              <span>{toast.message}</span>
            </div>
          )}

          {loading && !stats ? (
            <div className="glass-panel rounded-2xl p-12 text-center text-sm text-slate-500 dark:text-slate-400">
              Memuat data aplikasi...
            </div>
          ) : (
            <>
              {activeNav === 'dashboard' && stats && (
                <DashboardView
                  stats={stats}
                  onCreateNew={() => setFormState({ open: true, mode: 'create', receipt: null })}
                  onSelectReceipt={(r) => setDetailReceipt(r)}
                  onNavigate={(nav) => setActiveNav(nav)}
                />
              )}

              {activeNav === 'receipts' && (
                <ReceiptsView
                  receipts={receipts}
                  onCreateNew={() => setFormState({ open: true, mode: 'create', receipt: null })}
                  onSelectReceipt={(r) => setDetailReceipt(r)}
                />
              )}

              {(activeNav === 'assets' || activeNav === 'employees') && (
                <MasterView
                  key={activeNav}
                  initialTab={activeNav}
                  assets={assets}
                  employees={employees}
                  categories={categories}
                  departments={departments}
                  onRefresh={loadAllData}
                  onToast={showToast}
                  onAlert={showAlert}
                />
              )}

              {activeNav === 'settings' && settings && (
                <SettingsView
                  settings={settings}
                  logs={logs}
                  onSaved={async (next) => {
                    setSettings(next);
                    setRequireLogin(next.require_login);
                    await loadAllData();
                  }}
                  onToast={showToast}
                  onAlert={showAlert}
                />
              )}
            </>
          )}
        </div>
      </main>

      {/* Modal Detail & Aksi */}
      {detailReceipt && (
        <ReceiptDetailModal
          receipt={detailReceipt}
          onClose={() => setDetailReceipt(null)}
          onPrint={(r) => setPrintReceipt(r)}
          onEdit={(r) => setFormState({ open: true, mode: 'edit', receipt: r })}
          onDuplicate={(r) => setFormState({ open: true, mode: 'duplicate', receipt: r })}
          onDelete={async (id) => {
            await apiFetch(`/api/receipts/${id}`, { method: 'DELETE' });
            await loadAllData();
            showToast('success', 'Dokumen dibatalkan & status aset dikembalikan ke Tersedia.');
          }}
        />
      )}

      {/* Modal Form Buat/Ubah/Duplikat Tanda Terima */}
      {formState.open && settings && (
        <ReceiptFormModal
          mode={formState.mode}
          initialReceipt={formState.receipt}
          assets={assets}
          employees={employees}
          categories={categories}
          departments={departments}
          settings={settings}
          onClose={() => setFormState({ open: false, mode: 'create', receipt: null })}
          onAlert={showAlert}
          onSaved={async (saved, openPrint) => {
            setFormState({ open: false, mode: 'create', receipt: null });
            await loadAllData();
            showToast('success', `Dokumen ${saved.document_number} berhasil disimpan.`);
            if (openPrint) setPrintReceipt(saved);
          }}
        />
      )}

      {/* Modal Pratinjau & Cetak Tanda Terima */}
      {printReceipt && settings && (
        <PrintReceiptModal
          receipt={printReceipt}
          settings={settings}
          onClose={() => setPrintReceipt(null)}
          onPrinted={() => loadAllData()}
        />
      )}

      {/* Popup Alert & Konfirmasi Global */}
      <AlertModal
        open={alertState.open}
        type={alertState.type}
        title={alertState.title}
        message={alertState.message}
        details={alertState.details}
        confirmText={alertState.confirmText}
        cancelText={alertState.cancelText}
        loading={alertState.loading}
        onClose={closeAlert}
        onConfirmAction={handleAlertConfirm}
      />
    </div>
  );
}
