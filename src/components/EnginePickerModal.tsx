import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Check,
  Cpu,
  Gauge,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ENGINE_CATALOG,
  ENGINE_SORT_OPTIONS,
  formatRuntimeSize,
  sortEngines,
  type EngineCategory,
  type EngineSortKey,
} from '../engine/engineCatalog';

interface EnginePickerModalProps {
  open: boolean;
  selectedEngineId: string;
  onSelect: (engineId: string) => void;
  onClose: () => void;
}

const CATEGORY_TABS: Array<{ id: 'all' | EngineCategory; label: string }> = [
  { id: 'all', label: 'Semua' },
  { id: 'web', label: 'Web 3D' },
  { id: 'game-engine', label: 'Game Engine' },
  { id: 'dcc', label: 'Studio / DCC' },
];

export const EnginePickerModal: React.FC<EnginePickerModalProps> = ({
  open,
  selectedEngineId,
  onSelect,
  onClose,
}) => {
  const [category, setCategory] = useState<'all' | EngineCategory>('all');
  const [sortBy, setSortBy] = useState<EngineSortKey>('lightest');

  const engines = useMemo(() => {
    const filtered =
      category === 'all'
        ? ENGINE_CATALOG
        : ENGINE_CATALOG.filter((e) => e.category === category);
    return sortEngines(filtered, sortBy);
  }, [category, sortBy]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-5 backdrop-blur-xs">
      <div className="flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#151821] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500/20 text-orange-400">
              <Cpu className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">
                Pilih Library &amp; Engine 3D Target
              </h2>
              <p className="text-[11px] text-slate-400">
                Bandingkan berdasarkan bobot render, ukuran runtime, dan kualitas tampilan.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
            title="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Filter & Sort bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#11141c] px-4 py-2.5 sm:px-5">
          <div className="flex flex-wrap items-center gap-1">
            {CATEGORY_TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setCategory(tab.id)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                  category === tab.id
                    ? 'bg-orange-500/20 text-orange-300 ring-1 ring-orange-500/40'
                    : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as EngineSortKey)}
              className="studio-input px-2.5 py-1 text-[11px] font-medium"
            >
              {ENGINE_SORT_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  Urutkan: {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Grid of Engine Cards */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {engines.map((engine) => {
              const active = engine.id === selectedEngineId;
              return (
                <div
                  key={engine.id}
                  onClick={() => {
                    onSelect(engine.id);
                    onClose();
                  }}
                  className={`group flex cursor-pointer flex-col justify-between rounded-xl border p-3.5 transition ${
                    active
                      ? 'border-orange-500/60 bg-orange-500/10 ring-1 ring-orange-500/30'
                      : 'border-white/10 bg-[#0f1219] hover:border-white/25 hover:bg-[#171b26]'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: engine.accent }}
                        />
                        <h3 className="truncate text-xs font-bold text-white">
                          {engine.name}
                        </h3>
                      </div>
                      <span className="shrink-0 rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9px] text-slate-300">
                        {formatRuntimeSize(engine.bundleSizeKb)}
                      </span>
                    </div>

                    <p className="text-[11px] leading-snug text-slate-300">
                      {engine.tagline}
                    </p>

                    {/* Score Bars */}
                    <div className="space-y-1.5 pt-1 text-[10px]">
                      <ScoreBar
                        icon={<Gauge className="h-2.5 w-2.5 text-emerald-400" />}
                        label="Ringan Render"
                        value={engine.lightnessScore}
                        barClass="bg-emerald-500"
                      />
                      <ScoreBar
                        icon={<Sparkles className="h-2.5 w-2.5 text-amber-400" />}
                        label="Tampilan Visual"
                        value={engine.visualScore}
                        barClass="bg-amber-500"
                      />
                    </div>

                    <div className="flex flex-wrap gap-1 pt-1">
                      {engine.bestFor.map((tag) => (
                        <span
                          key={tag}
                          className="rounded border border-white/10 bg-white/5 px-1.5 py-0.5 text-[9px] text-slate-400"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-white/5 pt-2.5 text-[10px]">
                    <span className="text-slate-500">
                      Export: <strong className="uppercase text-slate-300">.{engine.recommendedExport}</strong>
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        active ? 'text-orange-400' : 'text-slate-400 group-hover:text-white'
                      }`}
                    >
                      {active ? (
                        <>
                          <Check className="h-3 w-3" /> Aktif
                        </>
                      ) : (
                        'Pilih →'
                      )}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

const ScoreBar: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: number;
  barClass: string;
}> = ({ icon, label, value, barClass }) => (
  <div className="space-y-0.5">
    <div className="flex items-center justify-between text-slate-400">
      <span className="flex items-center gap-1">
        {icon}
        {label}
      </span>
      <span className="font-mono text-slate-300">{value}</span>
    </div>
    <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
      <div className={`h-full rounded-full ${barClass}`} style={{ width: `${value}%` }} />
    </div>
  </div>
);
