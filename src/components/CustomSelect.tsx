import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check, Search } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
  sublabel?: string;
  icon?: React.ReactNode;
  dividerBefore?: boolean;
  danger?: boolean;
}

interface CustomSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  className?: string;
  buttonClassName?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  align?: 'left' | 'right';
}

export const CustomSelect: React.FC<CustomSelectProps> = ({
  value,
  onChange,
  options,
  placeholder = 'Pilih opsi...',
  className = '',
  buttonClassName = '',
  searchable = false,
  searchPlaceholder = 'Cari...',
  align = 'left',
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [coords, setCoords] = useState<{ top: number; left: number; width: number; openUp: boolean }>({
    top: 0,
    left: 0,
    width: 220,
    openUp: false,
  });

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const selected = useMemo(
    () => options.find((o) => o.value === value) || null,
    [options, value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        (o.sublabel && o.sublabel.toLowerCase().includes(q))
    );
  }, [options, query]);

  const updatePosition = () => {
    const btn = triggerRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const menuWidth = Math.max(rect.width, 220);
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < 250 && rect.top > spaceBelow;
    let left = align === 'right' ? rect.right - menuWidth : rect.left;
    left = Math.max(10, Math.min(left, window.innerWidth - menuWidth - 10));
    setCoords({
      top: openUp ? rect.top - 6 : rect.bottom + 6,
      left,
      width: menuWidth,
      openUp,
    });
  };

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    updatePosition();
    const onOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onScrollOrResize = () => updatePosition();

    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [open]);

  return (
    <div className={`relative ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={`w-full rounded-xl ui-input px-3 py-2 text-xs flex items-center justify-between gap-2 text-left transition-colors ${buttonClassName}`}
      >
        <span className="flex items-center gap-2 min-w-0 truncate">
          {selected?.icon && (
            <span className="shrink-0 text-slate-500 dark:text-slate-400">{selected.icon}</span>
          )}
          <span
            className={`truncate ${
              selected ? 'text-slate-900 dark:text-white font-medium' : 'text-slate-400 dark:text-slate-500'
            }`}
          >
            {selected ? selected.label : placeholder}
          </span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 text-slate-400 transition-transform duration-200 ${
            open ? 'rotate-180 text-[#1F4EAA] dark:text-sky-400' : ''
          }`}
        />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            style={{
              position: 'fixed',
              left: `${coords.left}px`,
              width: `${coords.width}px`,
              ...(coords.openUp
                ? { bottom: `${window.innerHeight - coords.top}px` }
                : { top: `${coords.top}px` }),
              zIndex: 9999,
            }}
            className="rounded-xl overflow-hidden shadow-2xl border border-slate-200/90 dark:border-white/12 bg-white dark:bg-[#0E1A33] text-slate-800 dark:text-slate-100 backdrop-blur-xl animate-in fade-in duration-100"
          >
            {searchable && (
              <div className="p-2 border-b border-slate-200/80 dark:border-white/10">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                  <input
                    autoFocus
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={searchPlaceholder}
                    className="w-full rounded-lg ui-input pl-8 pr-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
            )}

            <div className="max-h-64 overflow-y-auto py-1">
              {filtered.length === 0 ? (
                <div className="px-3.5 py-3 text-xs text-slate-400 dark:text-slate-500 text-center">
                  Tidak ada pilihan cocok
                </div>
              ) : (
                filtered.map((opt) => {
                  const isActive = opt.value === value;
                  return (
                    <React.Fragment key={opt.value + opt.label}>
                      {opt.dividerBefore && (
                        <div className="my-1 border-t border-slate-200/80 dark:border-white/10" />
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          onChange(opt.value);
                          setOpen(false);
                        }}
                        className={`w-full px-3.5 py-2.5 text-left text-xs flex items-center justify-between gap-2.5 transition-colors ${
                          opt.danger
                            ? 'text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15'
                            : isActive
                              ? 'bg-slate-200/80 dark:bg-[#1F4EAA]/35 text-slate-900 dark:text-white font-semibold'
                              : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          {opt.icon && (
                            <span
                              className={`shrink-0 ${
                                isActive
                                  ? 'text-[#1F4EAA] dark:text-sky-300'
                                  : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {opt.icon}
                            </span>
                          )}
                          <span className="min-w-0">
                            <span className="block truncate">{opt.label}</span>
                            {opt.sublabel && (
                              <span className="block text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                                {opt.sublabel}
                              </span>
                            )}
                          </span>
                        </span>
                        {isActive && (
                          <Check className="w-3.5 h-3.5 shrink-0 text-[#1F4EAA] dark:text-sky-300" />
                        )}
                      </button>
                    </React.Fragment>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
