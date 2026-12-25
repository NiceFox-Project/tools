import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Package,
  Terminal,
  Trash2,
} from 'lucide-react';
import { ASSET_PRESETS, type AssetPresetItem } from '../engine/proceduralAssets';
import type { ConsoleEntry } from '../types/scene';

interface BottomDrawerProps {
  logs: ConsoleEntry[];
  onClearLogs: () => void;
  onAddPreset: (preset: AssetPresetItem) => void;
}

export const BottomDrawer: React.FC<BottomDrawerProps> = ({
  logs,
  onClearLogs,
  onAddPreset,
}) => {
  const [open, setOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerHeight >= 560 : true
  );
  const [tab, setTab] = useState<'assets' | 'console'>('assets');
  const [filter, setFilter] = useState<string>('Semua');

  const categories = ['Semua', 'Karakter', 'Lingkungan', 'Game', 'Properti'];
  const visiblePresets =
    filter === 'Semua'
      ? ASSET_PRESETS
      : ASSET_PRESETS.filter((p) => p.category === filter);

  return (
    <div
      className={`shrink-0 border-t border-white/10 bg-[#13161f] transition-all duration-200 flex flex-col pb-[env(safe-area-inset-bottom)] ${
        open ? 'h-32 sm:h-36 2xl:h-40' : 'h-8'
      }`}
    >
      <div className="flex h-8 shrink-0 items-center justify-between border-b border-white/5 px-2.5">
        <div className="flex items-center gap-1">
          <button
            onClick={() => {
              setTab('assets');
              setOpen(true);
            }}
            className={`flex items-center gap-1.5 rounded px-2 py-0.5 text-[11px] font-medium transition ${
              tab === 'assets' && open
                ? 'bg-orange-500/20 text-orange-300'
                : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
            }`}
          >
            <Package className="h-3 w-3" />
            Asset Library
          </button>
          <button
            onClick={() => {
              setTab('console');
              setOpen(true);
            }}
            className={`flex items-center gap-1.5 rounded px-2 py-0.5 text-[11px] font-medium transition ${
              tab === 'console' && open
                ? 'bg-white/10 text-white'
                : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
            }`}
          >
            <Terminal className="h-3 w-3" />
            Console ({logs.length})
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {open && tab === 'assets' && (
            <div className="hidden sm:flex items-center gap-1">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setFilter(cat)}
                  className={`rounded px-2 py-0.5 text-[10px] transition ${
                    filter === cat
                      ? 'bg-white/10 text-white'
                      : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
          {open && tab === 'console' && (
            <button
              onClick={onClearLogs}
              className="rounded p-1 text-slate-500 hover:bg-white/10 hover:text-slate-300"
              title="Bersihkan log"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          )}
          <button
            onClick={() => setOpen((v) => !v)}
            className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white"
            title={open ? 'Tutup panel bawah' : 'Buka panel bawah'}
          >
            {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="flex-1 overflow-auto p-2">
          {tab === 'assets' ? (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {visiblePresets.map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => onAddPreset(preset)}
                  className="group flex h-[84px] w-24 shrink-0 flex-col items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-[#191d28] p-2 text-center transition hover:border-orange-500/50 hover:bg-orange-500/10"
                  title={`Klik untuk menambahkan ${preset.label}`}
                >
                  <div
                    className="flex h-9 w-9 items-center justify-center rounded-lg shadow-inner ring-1 ring-white/15 transition group-hover:scale-105"
                    style={{ backgroundColor: `${preset.accent}28`, color: preset.accent }}
                  >
                    <Package className="h-4 w-4" />
                  </div>
                  <span className="w-full truncate text-[10px] font-medium text-slate-200">
                    {preset.label}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-0.5 font-mono text-[11px]">
              {logs.length === 0 ? (
                <div className="px-2 py-2 text-slate-500">Log kosong.</div>
              ) : (
                logs.map((entry) => (
                  <div key={entry.id} className="flex items-start gap-2 rounded px-1.5 py-0.5 hover:bg-white/5">
                    <span className="shrink-0 text-slate-500">[{entry.timestamp}]</span>
                    <span
                      className={
                        entry.level === 'error'
                          ? 'text-rose-400'
                          : entry.level === 'warn'
                          ? 'text-amber-300'
                          : entry.level === 'success'
                          ? 'text-emerald-400'
                          : 'text-slate-300'
                      }
                    >
                      {entry.message}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
