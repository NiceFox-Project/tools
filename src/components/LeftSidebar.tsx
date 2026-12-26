import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Box,
  ChevronDown,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  History,
  Layers,
  Plus,
  Search,
  Settings2,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import { estimateNodeTriangles } from '../engine/engineCatalog';
import type {
  AiGenerationRecord,
  AiProviderConfig,
  AiStyle,
  SceneNode,
} from '../types/scene';

interface LeftSidebarProps {
  objects: SceneNode[];
  selectedId: string | null;
  selectedPartId?: string | null;
  onSelect: (id: string | null, partId?: string | null) => void;
  onToggleVisible: (id: string) => void;
  onTogglePartVisible?: (nodeId: string, partId: string) => void;
  onAddPartToNode?: (nodeId: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  aiConfig: AiProviderConfig;
  onChangeAiConfig: (cfg: AiProviderConfig) => void;
  aiHistory: AiGenerationRecord[];
  onGenerateAi: (prompt: string, style: AiStyle) => Promise<void>;
  onReuseAiRecord: (record: AiGenerationRecord) => void;
  isGenerating: boolean;
  genProgress: { percent: number; stage: string };
  onClose?: () => void;
}

const QUICK_PROMPTS = [
  'Karakter manusia baju biru',
  'Robot tempur warna oranye',
  'Pohon sakura warna pink',
  'Rumah kayu atap merah',
  'Mobil sport biru',
  'Pedang fantasi cyan',
  'Kristal ajaib ungu',
  'Roket luar angkasa',
];

const STYLES: Array<{ id: AiStyle; label: string }> = [
  { id: 'stylized', label: 'Stylized' },
  { id: 'low-poly', label: 'Low-Poly' },
  { id: 'blocky', label: 'Blocky' },
  { id: 'realistic', label: 'Realistic' },
];

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  objects,
  selectedId,
  selectedPartId = null,
  onSelect,
  onToggleVisible,
  onTogglePartVisible,
  onAddPartToNode,
  onDuplicate,
  onDelete,
  aiConfig,
  onChangeAiConfig,
  aiHistory,
  onGenerateAi,
  onReuseAiRecord,
  isGenerating,
  genProgress,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'scene' | 'ai'>('scene');
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<'order' | 'name' | 'weight' | 'parts'>('order');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [prompt, setPrompt] = useState('');
  const [style, setStyle] = useState<AiStyle>('stylized');
  const [showSettings, setShowSettings] = useState(false);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const filteredObjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = objects.filter((o) => {
      if (!q) return true;
      if (o.name.toLowerCase().includes(q)) return true;
      return Boolean(o.parts?.some((p) => p.name.toLowerCase().includes(q)));
    });
    if (sortKey === 'name') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (sortKey === 'weight') {
      return [...list].sort((a, b) => estimateNodeTriangles(b) - estimateNodeTriangles(a));
    }
    if (sortKey === 'parts') {
      return [...list].sort((a, b) => (b.parts?.length ?? 1) - (a.parts?.length ?? 1));
    }
    return list;
  }, [objects, search, sortKey]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isGenerating) return;
    await onGenerateAi(prompt.trim(), style);
  };

  return (
    <aside className="flex h-full w-[min(320px,88vw)] lg:w-72 xl:w-80 2xl:w-[340px] shrink-0 flex-col border-r border-white/10 bg-[#151821]">
      {/* Tab switcher */}
      <div className="flex items-center border-b border-white/10 p-1.5 gap-1">
        <div className="grid flex-1 grid-cols-2 gap-1">
          <button
            onClick={() => setActiveTab('ai')}
            className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition ${
              activeTab === 'ai'
                ? 'bg-orange-500/20 text-orange-300 ring-1 ring-orange-500/40'
                : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            AI Generate
          </button>
          <button
            onClick={() => setActiveTab('scene')}
            className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition ${
              activeTab === 'scene'
                ? 'bg-white/10 text-white'
                : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Scene ({objects.length})
          </button>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="lg:hidden rounded-md p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
            title="Tutup panel"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {activeTab === 'scene' ? (
        <div className="flex flex-1 flex-col overflow-hidden">
          <div className="p-2.5 border-b border-white/5 space-y-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari objek / layer..."
                className="studio-input w-full py-1.5 pl-8 pr-2.5 text-xs"
              />
            </div>
            <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
              <span className="inline-flex items-center gap-1">
                <ArrowUpDown className="h-3 w-3 text-slate-500" />
                Urutkan
              </span>
              <select
                value={sortKey}
                onChange={(e) => setSortKey(e.target.value as 'order' | 'name' | 'weight' | 'parts')}
                className="studio-input px-2 py-0.5 text-[10px] font-medium"
              >
                <option value="order">Urutan Layer</option>
                <option value="weight">Berat Render (Tris)</option>
                <option value="parts">Jumlah Bagian</option>
                <option value="name">Nama (A–Z)</option>
              </select>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5">
            {filteredObjects.length === 0 ? (
              <div className="px-3 py-8 text-center text-xs text-slate-500 space-y-1">
                <p className="font-medium text-slate-400">Scene kosong</p>
                <p className="text-[11px]">Tambahkan objek dari tombol <strong className="text-slate-300">Tambah</strong>, <strong className="text-slate-300">Asset Library</strong>, atau <strong className="text-slate-300">AI Generate</strong>.</p>
              </div>
            ) : (
              filteredObjects.map((obj) => {
                const isSelected = obj.id === selectedId && !selectedPartId;
                const hasParts = Boolean(obj.parts && obj.parts.length > 0);
                const isExpanded = Boolean(expandedIds[obj.id]);
                const tris = estimateNodeTriangles(obj);

                return (
                  <div key={obj.id} className="space-y-0.5">
                    <div
                      onClick={() => onSelect(obj.id, null)}
                      className={`group flex cursor-pointer items-center gap-1.5 rounded-lg px-1.5 py-1.5 text-xs transition ${
                        isSelected
                          ? 'bg-orange-500/20 text-orange-100 ring-1 ring-orange-500/40'
                          : obj.id === selectedId
                          ? 'bg-white/5 text-slate-100'
                          : 'text-slate-300 hover:bg-white/5'
                      }`}
                    >
                      {/* Expand / collapse chevron for grouped layers */}
                      {hasParts ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleExpand(obj.id);
                          }}
                          className="flex h-4 w-4 shrink-0 items-center justify-center rounded text-slate-400 hover:bg-white/10 hover:text-white"
                          title={isExpanded ? 'Tutup layer anak' : 'Buka layer anak'}
                        >
                          {isExpanded ? (
                            <ChevronDown className="h-3 w-3" />
                          ) : (
                            <ChevronRight className="h-3 w-3" />
                          )}
                        </button>
                      ) : (
                        <span className="h-4 w-4 shrink-0" />
                      )}

                      {obj.category === 'ai' ? (
                        <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                      ) : (
                        <Box className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      )}

                      <div className="min-w-0 flex-1">
                        <div className={`truncate font-medium ${!obj.visible ? 'opacity-45 line-through' : ''}`}>
                          {obj.name}
                        </div>
                        <div className="flex items-center gap-1.5 text-[9px] text-slate-500">
                          <span>{hasParts ? `${obj.parts?.length} layer` : obj.tag}</span>
                          <span>· {tris.toLocaleString('id-ID')} tris</span>
                          {obj.behavior.role !== 'static' && (
                            <span className="rounded bg-emerald-500/15 px-1 text-emerald-400">
                              {obj.behavior.role}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-0.5 opacity-60 group-hover:opacity-100">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleVisible(obj.id);
                          }}
                          className="rounded p-1 hover:bg-white/10"
                          title={obj.visible ? 'Sembunyikan' : 'Tampilkan'}
                        >
                          {obj.visible ? (
                            <Eye className="h-3 w-3 text-slate-400" />
                          ) : (
                            <EyeOff className="h-3 w-3 text-slate-500" />
                          )}
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onDuplicate(obj.id);
                          }}
                          className="rounded p-1 hover:bg-white/10"
                          title="Duplikat"
                        >
                          <Copy className="h-3 w-3 text-slate-400" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onDelete(obj.id);
                          }}
                          className="rounded p-1 hover:bg-rose-500/20 hover:text-rose-300"
                          title="Hapus"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>

                    {/* Stacked nested child layers */}
                    {hasParts && isExpanded && (
                      <div className="ml-4 space-y-0.5 border-l border-white/10 pl-2">
                        {obj.parts!.map((p) => {
                          const partSelected = obj.id === selectedId && selectedPartId === p.id;
                          return (
                            <div
                              key={p.id}
                              onClick={() => onSelect(obj.id, p.id)}
                              className={`group flex cursor-pointer items-center justify-between gap-1.5 rounded-md px-2 py-1 text-[11px] transition ${
                                partSelected
                                  ? 'bg-orange-500/25 text-orange-100 ring-1 ring-orange-500/40'
                                  : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                              }`}
                            >
                              <div className="flex min-w-0 items-center gap-1.5">
                                <span
                                  className="h-2 w-2 shrink-0 rounded-full ring-1 ring-white/20"
                                  style={{ backgroundColor: p.material.color }}
                                />
                                <span className={`truncate ${!p.visible ? 'opacity-45 line-through' : ''}`}>
                                  {p.name}
                                </span>
                              </div>
                              {onTogglePartVisible && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onTogglePartVisible(obj.id, p.id);
                                  }}
                                  className="rounded p-0.5 opacity-60 hover:bg-white/10 group-hover:opacity-100"
                                  title={p.visible ? 'Sembunyikan bagian' : 'Tampilkan bagian'}
                                >
                                  {p.visible ? (
                                    <Eye className="h-2.5 w-2.5" />
                                  ) : (
                                    <EyeOff className="h-2.5 w-2.5" />
                                  )}
                                </button>
                              )}
                            </div>
                          );
                        })}

                        {onAddPartToNode && (
                          <button
                            onClick={() => onAddPartToNode(obj.id)}
                            className="flex w-full items-center gap-1 rounded-md px-2 py-1 text-[10px] font-medium text-orange-300/80 hover:bg-orange-500/15 hover:text-orange-200"
                          >
                            <Plus className="h-3 w-3" />
                            Tambah Bagian ke Layer
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-1 flex-col overflow-y-auto p-3 space-y-4">
          {/* Provider badge & toggle */}
          <div className="rounded-lg border border-white/10 bg-[#0f1219] p-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Engine AI
                </div>
                <div className="truncate text-xs font-medium text-slate-200">
                  {aiConfig.mode === 'demo' ? 'Mode Demo (Tanpa API Key)' : 'Custom API Eksternal'}
                </div>
              </div>
              <button
                onClick={() => setShowSettings((v) => !v)}
                className={`rounded-md p-1.5 transition ${
                  showSettings ? 'bg-orange-500/20 text-orange-300' : 'text-slate-400 hover:bg-white/10'
                }`}
                title="Pengaturan Provider AI"
              >
                <Settings2 className="h-3.5 w-3.5" />
              </button>
            </div>

            {showSettings && (
              <div className="mt-3 space-y-2.5 border-t border-white/10 pt-2.5 text-xs">
                <div className="grid grid-cols-2 gap-1 rounded-md bg-black/30 p-0.5">
                  <button
                    type="button"
                    onClick={() => onChangeAiConfig({ ...aiConfig, mode: 'demo' })}
                    className={`rounded py-1 text-[11px] font-medium ${
                      aiConfig.mode === 'demo' ? 'bg-orange-500 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Demo Lokal
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeAiConfig({ ...aiConfig, mode: 'custom-http' })}
                    className={`rounded py-1 text-[11px] font-medium ${
                      aiConfig.mode === 'custom-http' ? 'bg-orange-500 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    API Sendiri
                  </button>
                </div>

                {aiConfig.mode === 'custom-http' ? (
                  <>
                    <div>
                      <label className="mb-1 block text-[10px] text-slate-400">
                        Endpoint URL (POST JSON → .glb / modelUrl)
                      </label>
                      <input
                        value={aiConfig.endpointUrl}
                        onChange={(e) => onChangeAiConfig({ ...aiConfig, endpointUrl: e.target.value })}
                        placeholder="https://api-proxy-kamu.com/generate"
                        className="studio-input w-full px-2 py-1.5 text-[11px]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] text-slate-400">
                        API Key (disimpan lokal di browser)
                      </label>
                      <input
                        type="password"
                        value={aiConfig.apiKey}
                        onChange={(e) => onChangeAiConfig({ ...aiConfig, apiKey: e.target.value })}
                        placeholder="Bearer token opsional..."
                        className="studio-input w-full px-2 py-1.5 text-[11px]"
                      />
                    </div>
                    <p className="text-[10px] leading-relaxed text-slate-500">
                      Cocok dihubungkan ke backend/proxy Meshy, Tripo3D, Replicate, atau Hugging Face Space.
                    </p>
                  </>
                ) : (
                  <p className="text-[10px] leading-relaxed text-slate-400">
                    Langsung menghasilkan model 3D multi-bagian (manusia, robot, pohon, rumah, mobil, dll.)
                    yang bisa diubah posisi, rotasi tiap anggota tubuh, warna, dan di-export ke `.glb`.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Prompt Form */}
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="mb-1.5 block text-[11px] font-medium text-slate-300">
                Deskripsi Model 3D
              </label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                rows={3}
                placeholder="Contoh: 3D model manusia berdiri pakai baju merah..."
                className="studio-input w-full resize-none px-2.5 py-2 text-xs leading-relaxed"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-medium text-slate-300">
                Gaya Visual
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {STYLES.map((s) => (
                  <button
                    type="button"
                    key={s.id}
                    onClick={() => setStyle(s.id)}
                    className={`rounded-md border px-2 py-1.5 text-[11px] font-medium transition ${
                      style === s.id
                        ? 'border-orange-500/60 bg-orange-500/20 text-orange-200'
                        : 'border-white/10 bg-[#0f1219] text-slate-400 hover:border-white/20 hover:text-slate-200'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={!prompt.trim() || isGenerating}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-orange-500 to-amber-500 py-2.5 text-xs font-semibold text-white shadow-lg shadow-orange-500/20 transition hover:from-orange-400 hover:to-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Wand2 className={`h-3.5 w-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
              {isGenerating ? 'Generating...' : 'Generate 3D Model'}
            </button>

            {isGenerating && (
              <div className="space-y-1.5 rounded-lg border border-orange-500/30 bg-orange-500/10 p-2.5">
                <div className="flex items-center justify-between text-[10px] text-orange-200">
                  <span>{genProgress.stage}</span>
                  <span className="font-mono">{genProgress.percent}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/40">
                  <div
                    className="h-full bg-gradient-to-r from-orange-500 to-amber-400 transition-all duration-300"
                    style={{ width: `${genProgress.percent}%` }}
                  />
                </div>
              </div>
            )}
          </form>

          {/* Quick Prompt Ideas */}
          <div className="space-y-1.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Ide Cepat
            </div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((idea) => (
                <button
                  key={idea}
                  type="button"
                  onClick={() => setPrompt(idea)}
                  className="rounded-full border border-white/10 bg-[#0f1219] px-2.5 py-1 text-[10px] text-slate-300 transition hover:border-orange-500/40 hover:bg-orange-500/10 hover:text-orange-200"
                >
                  {idea}
                </button>
              ))}
            </div>
          </div>

          {/* Generation History */}
          {aiHistory.length > 0 && (
            <div className="space-y-1.5 border-t border-white/10 pt-3">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                <History className="h-3 w-3" />
                Riwayat Generate (Lokal)
              </div>
              <div className="space-y-1">
                {aiHistory.slice(0, 8).map((rec) => (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => onReuseAiRecord(rec)}
                    className="flex w-full items-center gap-2 rounded-lg border border-white/5 bg-[#0f1219] px-2.5 py-1.5 text-left transition hover:border-orange-500/40 hover:bg-white/5"
                    title="Klik untuk tambahkan ulang ke scene"
                  >
                    <span
                      className="h-3 w-3 shrink-0 rounded-full ring-1 ring-white/20"
                      style={{ backgroundColor: rec.primaryColor }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[11px] font-medium text-slate-200">{rec.prompt}</div>
                      <div className="text-[9px] text-slate-500">
                        {rec.detectedType} · {rec.style}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </aside>
  );
};
