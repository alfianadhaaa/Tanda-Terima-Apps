import React, { useEffect } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Info,
  X,
} from 'lucide-react';

export type AlertType = 'error' | 'warning' | 'success' | 'info' | 'confirm';

export interface AlertModalOptions {
  type?: AlertType;
  title: string;
  message: string;
  details?: string[];
  confirmText?: string;
  cancelText?: string;
  onConfirm?: () => void | Promise<void>;
}

interface AlertModalProps extends AlertModalOptions {
  open: boolean;
  loading?: boolean;
  onClose: () => void;
  onConfirmAction: () => void;
}

export const AlertModal: React.FC<AlertModalProps> = ({
  open,
  type = 'info',
  title,
  message,
  details,
  confirmText,
  cancelText = 'Batal',
  loading = false,
  onClose,
  onConfirmAction,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, loading, onClose]);

  if (!open) return null;

  const isConfirm = type === 'confirm';

  const config = {
    error: {
      icon: AlertCircle,
      iconWrap: 'bg-rose-500/15 text-rose-500 dark:text-rose-400 border-rose-500/30',
      btn: 'bg-rose-600 hover:bg-rose-500 text-white',
      defaultConfirm: 'Mengerti',
    },
    warning: {
      icon: AlertTriangle,
      iconWrap: 'bg-amber-500/15 text-amber-500 dark:text-amber-400 border-amber-500/30',
      btn: 'bg-amber-500 hover:bg-amber-400 text-slate-950',
      defaultConfirm: 'Mengerti',
    },
    success: {
      icon: CheckCircle2,
      iconWrap: 'bg-emerald-500/15 text-emerald-500 dark:text-emerald-400 border-emerald-500/30',
      btn: 'bg-emerald-600 hover:bg-emerald-500 text-white',
      defaultConfirm: 'Oke',
    },
    info: {
      icon: Info,
      iconWrap: 'bg-[#1F4EAA]/15 text-[#1F4EAA] dark:text-sky-400 border-[#1F4EAA]/30',
      btn: 'bg-[#1F4EAA] hover:bg-[#2A61CC] text-white',
      defaultConfirm: 'Oke',
    },
    confirm: {
      icon: HelpCircle,
      iconWrap: 'bg-rose-500/15 text-rose-500 dark:text-rose-400 border-rose-500/30',
      btn: 'bg-rose-600 hover:bg-rose-500 text-white',
      defaultConfirm: 'Ya, Lanjutkan',
    },
  }[type];

  const Icon = config.icon;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm animate-fade-in"
      onClick={() => !loading && onClose()}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="tta-alert-title"
      aria-describedby="tta-alert-desc"
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0e1526] border border-slate-200 dark:border-white/12 shadow-2xl p-6 space-y-5 animate-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-4">
          <div
            className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${config.iconWrap}`}
          >
            <Icon className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <h3
              id="tta-alert-title"
              className="text-base font-bold text-slate-900 dark:text-white leading-snug"
            >
              {title}
            </h3>
            <p
              id="tta-alert-desc"
              className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed"
            >
              {message}
            </p>
          </div>
          {!loading && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors shrink-0"
              aria-label="Tutup peringatan"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {details && details.length > 0 && (
          <div className="rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 px-4 py-3 max-h-44 overflow-y-auto">
            <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-200 list-disc pl-4">
              {details.map((line, i) => (
                <li key={i} className="leading-relaxed">
                  {line}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-1">
          {isConfirm && (
            <button
              type="button"
              disabled={loading}
              onClick={onClose}
              className="px-4 py-2 rounded-full text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-700 dark:text-slate-200 transition-colors disabled:opacity-50"
            >
              {cancelText}
            </button>
          )}
          <button
            type="button"
            disabled={loading}
            onClick={onConfirmAction}
            className={`px-5 py-2 rounded-full text-xs font-semibold transition-all active:scale-[0.98] disabled:opacity-50 ${config.btn}`}
          >
            {loading ? 'Memproses...' : confirmText || config.defaultConfirm}
          </button>
        </div>
      </div>
    </div>
  );
};
