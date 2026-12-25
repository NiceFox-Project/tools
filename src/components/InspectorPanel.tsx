import React from 'react';
import {
  AlignVerticalJustifyEnd,
  Copy,
  Download,
  Focus,
  Gamepad2,
  Palette,
  RotateCcw,
  Sliders,
  Sparkles,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import type {
  BehaviorProps,
  MaterialProps,
  ObjectRole,
  SceneEnvironment,
  SceneNode,
  Vec3,
} from '../types/scene';

interface InspectorPanelProps {
  selectedNode: SceneNode | null;
  selectedPartId: string | null;
  environment: SceneEnvironment;
  onSelectPart: (partId: string | null) => void;
  onUpdateNode: (nodeId: string, updater: (node: SceneNode) => SceneNode) => void;
  onUpdateEnvironment: (patch: Partial<SceneEnvironment>) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onFocus: () => void;
  onDropToGround: () => void;
  onExportSelectedGlb: () => void;
  onClose?: () => void;
}

const SWATCHES = [
  '#f97316',
  '#ef4444',
  '#eab308',
  '#22c55e',
  '#06b6d4',
  '#3b82f6',
  '#a855f7',
  '#ec4899',
  '#f8fafc',
  '#64748b',
  '#334155',
  '#0f172a',
];

const ROLE_OPTIONS: Array<{ value: ObjectRole; label: string; desc: string }> = [
  { value: 'static', label: 'Static', desc: 'Diam di tempat' },
  { value: 'player', label: 'Player (WASD)', desc: 'Dapat dikontrol + lompat' },
  { value: 'physics', label: 'Physics (Gravitasi)', desc: 'Jatuh & memantul di lantai' },
  { value: 'spin', label: 'Auto-Rotate', desc: 'Berputar terus menerus' },
  { value: 'float', label: 'Floating', desc: 'Melayang naik-turun' },
  { value: 'patrol', label: 'Patrol', desc: 'Bolak-balik otomatis' },
];

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  selectedNode,
  selectedPartId,
  environment,
  onSelectPart,
  onUpdateNode,
  onUpdateEnvironment,
  onDuplicate,
  onDelete,
  onFocus,
  onDropToGround,
  onExportSelectedGlb,
  onClose,
}) => {
  if (!selectedNode) {
    return (
      <aside className="flex h-full w-[min(320px,88vw)] lg:w-72 xl:w-80 2xl:w-[340px] shrink-0 flex-col border-l border-white/10 bg-[#151821] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-white/10 px-3 py-2.5">
          <div className="flex items-center gap-2">
            <Sun className="h-3.5 w-3.5 text-orange-400" />
            <span className="text-xs font-semibold text-white">Environment Scene</span>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="lg:hidden rounded-md p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              title="Tutup Inspector"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="p-3 space-y-4 text-xs">
          <p className="rounded-lg border border-white/5 bg-[#0f1219] p-2.5 text-[11px] leading-relaxed text-slate-400">
            Pilih objek di viewport atau Scene Hierarchy untuk mengubah posisi, rotasi, warna, dan perilaku game engine.
          </p>

          <div className="space-y-3">
            <ColorRow
              label="Warna Latar"
              value={environment.backgroundColor}
              onChange={(v) => onUpdateEnvironment({ backgroundColor: v })}
            />
            <ColorRow
              label="Warna Lantai"
              value={environment.floorColor}
              onChange={(v) => onUpdateEnvironment({ floorColor: v })}
            />
            <ColorRow
              label="Warna Matahari"
              value={environment.sunColor}
              onChange={(v) => onUpdateEnvironment({ sunColor: v })}
            />

            <SliderRow
              label="Ambient Light"
              min={0}
              max={2}
              step={0.05}
              value={environment.ambientIntensity}
              onChange={(v) => onUpdateEnvironment({ ambientIntensity: v })}
            />
            <SliderRow
              label="Sun Intensity"
              min={0}
              max={3.5}
              step={0.05}
              value={environment.sunIntensity}
              onChange={(v) => onUpdateEnvironment({ sunIntensity: v })}
            />
          </div>

          <div className="space-y-2 border-t border-white/10 pt-3">
            <ToggleRow
              label="Tampilkan Grid"
              checked={environment.showGrid}
              onChange={(v) => onUpdateEnvironment({ showGrid: v })}
            />
            <ToggleRow
              label="Tampilkan Lantai"
              checked={environment.showFloor}
              onChange={(v) => onUpdateEnvironment({ showFloor: v })}
            />
            <ToggleRow
              label="Bayangan (Shadows)"
              checked={environment.shadows}
              onChange={(v) => onUpdateEnvironment({ shadows: v })}
            />
            <ToggleRow
              label="Kabut Jarak (Fog)"
              checked={environment.fogEnabled}
              onChange={(v) => onUpdateEnvironment({ fogEnabled: v })}
            />
          </div>
        </div>
      </aside>
    );
  }

  const activePart = selectedPartId
    ? selectedNode.parts?.find((p) => p.id === selectedPartId) ?? null
    : null;

  const targetTransform = activePart
    ? {
        position: activePart.position,
        rotation: activePart.rotation,
        scale: activePart.scale,
      }
    : {
        position: selectedNode.position,
        rotation: selectedNode.rotation,
        scale: selectedNode.scale,
      };

  const targetMaterial: MaterialProps = activePart ? activePart.material : selectedNode.material;

  const updateTransform = (key: 'position' | 'rotation' | 'scale', axis: 0 | 1 | 2, val: number) => {
    const safe = Number.isFinite(val) ? val : 0;
    onUpdateNode(selectedNode.id, (node) => {
      if (activePart && node.parts) {
        return {
          ...node,
          parts: node.parts.map((p) => {
            if (p.id !== activePart.id) return p;
            const vec: Vec3 = [...p[key]];
            vec[axis] = safe;
            return { ...p, [key]: vec };
          }),
        };
      }
      const vec: Vec3 = [...node[key]];
      vec[axis] = safe;
      return { ...node, [key]: vec };
    });
  };

  const updateMaterial = (patch: Partial<MaterialProps>) => {
    onUpdateNode(selectedNode.id, (node) => {
      if (activePart && node.parts) {
        return {
          ...node,
          parts: node.parts.map((p) =>
            p.id === activePart.id ? { ...p, material: { ...p.material, ...patch } } : p
          ),
        };
      }
      // If editing whole group color, tint non-glass/eye parts uniformly only when user explicitly changes color
      if (node.kind === 'group' && node.parts && patch.flatShading !== undefined) {
        return {
          ...node,
          material: { ...node.material, ...patch },
          parts: node.parts.map((p) => ({ ...p, material: { ...p.material, ...patch } })),
        };
      }
      if (node.kind === 'group' && node.parts && patch.wireframe !== undefined) {
        return {
          ...node,
          material: { ...node.material, ...patch },
          parts: node.parts.map((p) => ({ ...p, material: { ...p.material, ...patch } })),
        };
      }
      return {
        ...node,
        material: { ...node.material, ...patch },
      };
    });
  };

  const updateBehavior = (patch: Partial<BehaviorProps>) => {
    onUpdateNode(selectedNode.id, (node) => ({
      ...node,
      behavior: { ...node.behavior, ...patch },
    }));
  };

  return (
    <aside className="flex h-full w-[min(320px,88vw)] lg:w-72 xl:w-80 2xl:w-[340px] shrink-0 flex-col border-l border-white/10 bg-[#151821] overflow-y-auto">
      {/* Header */}
      <div className="border-b border-white/10 p-3 space-y-2">
        <div className="flex items-center gap-1.5">
          <input
            value={selectedNode.name}
            onChange={(e) =>
              onUpdateNode(selectedNode.id, (n) => ({ ...n, name: e.target.value }))
            }
            className="studio-input min-w-0 flex-1 px-2 py-1 text-xs font-semibold"
          />
          <select
            value={selectedNode.tag}
            onChange={(e) =>
              onUpdateNode(selectedNode.id, (n) => ({ ...n, tag: e.target.value }))
            }
            className="studio-input px-1.5 py-1 text-[10px]"
          >
            {['Prop', 'Player', 'NPC', 'Environment', 'Building', 'Vehicle', 'Weapon', 'Obstacle', 'AI'].map(
              (tag) => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              )
            )}
          </select>
          {onClose && (
            <button
              onClick={onClose}
              className="lg:hidden rounded-md p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              title="Tutup Inspector"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {selectedNode.aiPrompt && (
          <div className="flex items-start gap-1.5 rounded-md bg-amber-500/10 px-2 py-1.5 text-[10px] text-amber-200/90 border border-amber-500/20">
            <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-amber-400" />
            <span className="line-clamp-2">&ldquo;{selectedNode.aiPrompt}&rdquo;</span>
          </div>
        )}

        {/* Quick actions */}
        <div className="grid grid-cols-4 gap-1">
          <button
            onClick={onDropToGround}
            className="flex flex-col items-center gap-0.5 rounded-md border border-white/10 bg-[#0f1219] py-1.5 text-[9px] text-slate-300 hover:border-orange-500/40 hover:text-white"
            title="Turunkan ke lantai (Y = 0)"
          >
            <AlignVerticalJustifyEnd className="h-3 w-3 text-orange-400" />
            Lantai
          </button>
          <button
            onClick={onFocus}
            className="flex flex-col items-center gap-0.5 rounded-md border border-white/10 bg-[#0f1219] py-1.5 text-[9px] text-slate-300 hover:border-white/25 hover:text-white"
            title="Fokus kamera"
          >
            <Focus className="h-3 w-3 text-sky-400" />
            Fokus
          </button>
          <button
            onClick={() => onDuplicate(selectedNode.id)}
            className="flex flex-col items-center gap-0.5 rounded-md border border-white/10 bg-[#0f1219] py-1.5 text-[9px] text-slate-300 hover:border-white/25 hover:text-white"
            title="Duplikat"
          >
            <Copy className="h-3 w-3 text-slate-300" />
            Salin
          </button>
          <button
            onClick={() => onDelete(selectedNode.id)}
            className="flex flex-col items-center gap-0.5 rounded-md border border-white/10 bg-[#0f1219] py-1.5 text-[9px] text-rose-300 hover:border-rose-500/40 hover:bg-rose-500/15"
            title="Hapus objek"
          >
            <Trash2 className="h-3 w-3" />
            Hapus
          </button>
        </div>
      </div>

      {/* Multi-part pose selector */}
      {selectedNode.parts && selectedNode.parts.length > 0 && (
        <section className="border-b border-white/10 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Bagian Model ({selectedNode.parts.length})
            </span>
            {activePart && (
              <button
                onClick={() => onSelectPart(null)}
                className="text-[10px] font-medium text-orange-400 hover:underline"
              >
                Kembali ke Grup
              </button>
            )}
          </div>
          <div className="flex max-h-28 flex-wrap gap-1 overflow-y-auto pr-1">
            {selectedNode.parts.map((p) => {
              const active = p.id === selectedPartId;
              return (
                <button
                  key={p.id}
                  onClick={() => onSelectPart(active ? null : p.id)}
                  className={`rounded-md px-2 py-1 text-[10px] font-medium transition ${
                    active
                      ? 'bg-orange-500 text-white'
                      : 'bg-[#0f1219] text-slate-300 ring-1 ring-white/10 hover:ring-orange-500/40'
                  }`}
                >
                  {p.name}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Transform */}
      <section className="border-b border-white/10 p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            <Sliders className="h-3 w-3 text-orange-400" />
            Transform {activePart ? `· ${activePart.name}` : ''}
          </span>
          <button
            onClick={() =>
              onUpdateNode(selectedNode.id, (node) => {
                if (activePart && node.parts) {
                  return node;
                }
                return { ...node, position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] };
              })
            }
            className="flex items-center gap-0.5 text-[10px] text-slate-400 hover:text-white"
            title="Reset Transform"
          >
            <RotateCcw className="h-2.5 w-2.5" /> Reset
          </button>
        </div>

        <Vec3Row
          label="Posisi"
          values={targetTransform.position}
          step={0.1}
          onChange={(axis, val) => updateTransform('position', axis, val)}
        />
        <Vec3Row
          label="Rotasi (°)"
          values={targetTransform.rotation}
          step={1}
          onChange={(axis, val) => updateTransform('rotation', axis, val)}
        />
        <Vec3Row
          label="Skala"
          values={targetTransform.scale}
          step={0.1}
          onChange={(axis, val) => updateTransform('scale', axis, Math.max(0.05, val))}
        />
      </section>

      {/* Material */}
      <section className="border-b border-white/10 p-3 space-y-2.5">
        <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          <Palette className="h-3 w-3 text-orange-400" />
          Material {activePart ? `· ${activePart.name}` : ''}
        </div>

        {selectedNode.kind === 'group' && !activePart && (
          <p className="rounded bg-white/5 px-2 py-1 text-[10px] text-slate-400">
            Tip: pilih salah satu <strong className="text-slate-200">Bagian Model</strong> di atas untuk ganti warna spesifik (mis. baju, kepala, atau atap).
          </p>
        )}

        <ColorRow
          label="Warna"
          value={targetMaterial.color}
          onChange={(color) => {
            if (selectedNode.kind === 'group' && !activePart) {
              onUpdateNode(selectedNode.id, (n) => ({
                ...n,
                material: { ...n.material, color },
                parts: n.parts?.map((p, idx) =>
                  idx === 0 || p.name.toLowerCase().includes('badan') || p.name.toLowerCase().includes('bodi') || p.name.toLowerCase().includes('atap') || p.name.toLowerCase().includes('daun')
                    ? { ...p, material: { ...p.material, color } }
                    : p
                ),
              }));
            } else {
              updateMaterial({ color });
            }
          }}
        />

        <div className="grid grid-cols-6 gap-1">
          {SWATCHES.map((swatch) => (
            <button
              key={swatch}
              onClick={() => updateMaterial({ color: swatch })}
              className="h-5 rounded border border-white/15 transition hover:scale-110"
              style={{ backgroundColor: swatch }}
              title={swatch}
            />
          ))}
        </div>

        <SliderRow
          label="Metalness"
          min={0}
          max={1}
          step={0.02}
          value={targetMaterial.metalness}
          onChange={(v) => updateMaterial({ metalness: v })}
        />
        <SliderRow
          label="Roughness"
          min={0}
          max={1}
          step={0.02}
          value={targetMaterial.roughness}
          onChange={(v) => updateMaterial({ roughness: v })}
        />
        <SliderRow
          label="Opacity"
          min={0.1}
          max={1}
          step={0.02}
          value={targetMaterial.opacity}
          onChange={(v) => updateMaterial({ opacity: v })}
        />
        <div className="flex items-center justify-between pt-1">
          <ToggleRow
            label="Wireframe"
            checked={targetMaterial.wireframe}
            onChange={(v) => updateMaterial({ wireframe: v })}
          />
        </div>
        <ToggleRow
          label="Flat Shading (Low-Poly)"
          checked={Boolean(targetMaterial.flatShading)}
          onChange={(v) => updateMaterial({ flatShading: v })}
        />
      </section>

      {/* Game Engine Behavior */}
      <section className="p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            <Gamepad2 className="h-3 w-3 text-emerald-400" />
            Game Behavior
          </span>
          <input
            type="checkbox"
            checked={selectedNode.behavior.enabled}
            onChange={(e) => updateBehavior({ enabled: e.target.checked })}
            className="accent-emerald-500"
          />
        </div>

        <select
          value={selectedNode.behavior.role}
          onChange={(e) => updateBehavior({ role: e.target.value as ObjectRole })}
          className="studio-input w-full px-2 py-1.5 text-xs"
        >
          {ROLE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label} — {opt.desc}
            </option>
          ))}
        </select>

        {selectedNode.behavior.role !== 'static' && (
          <div className="space-y-2 pt-1">
            <SliderRow
              label="Kecepatan"
              min={0.5}
              max={12}
              step={0.5}
              value={selectedNode.behavior.speed}
              onChange={(v) => updateBehavior({ speed: v })}
            />
            {selectedNode.behavior.role === 'player' && (
              <SliderRow
                label="Kekuatan Lompat"
                min={2}
                max={14}
                step={0.5}
                value={selectedNode.behavior.jumpForce}
                onChange={(v) => updateBehavior({ jumpForce: v })}
              />
            )}
            {selectedNode.behavior.role === 'physics' && (
              <SliderRow
                label="Pantulan (Bounce)"
                min={0}
                max={0.95}
                step={0.05}
                value={selectedNode.behavior.bounce}
                onChange={(v) => updateBehavior({ bounce: v })}
              />
            )}
            {(selectedNode.behavior.role === 'float' || selectedNode.behavior.role === 'patrol') && (
              <SliderRow
                label="Jarak Gerak"
                min={0.1}
                max={6}
                step={0.1}
                value={selectedNode.behavior.range}
                onChange={(v) => updateBehavior({ range: v })}
              />
            )}
          </div>
        )}

        <button
          onClick={onExportSelectedGlb}
          className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-[#0f1219] py-2 text-xs font-medium text-slate-200 transition hover:border-orange-500/40 hover:bg-orange-500/15 hover:text-orange-200"
        >
          <Download className="h-3.5 w-3.5 text-orange-400" />
          Export Objek Ini (.GLB)
        </button>
      </section>
    </aside>
  );
};

const Vec3Row: React.FC<{
  label: string;
  values: Vec3;
  step: number;
  onChange: (axis: 0 | 1 | 2, val: number) => void;
}> = ({ label, values, step, onChange }) => {
  const axes: Array<{ idx: 0 | 1 | 2; tag: string; color: string }> = [
    { idx: 0, tag: 'X', color: 'text-rose-400' },
    { idx: 1, tag: 'Y', color: 'text-emerald-400' },
    { idx: 2, tag: 'Z', color: 'text-sky-400' },
  ];
  return (
    <div className="space-y-1">
      <span className="text-[11px] text-slate-400">{label}</span>
      <div className="grid grid-cols-3 gap-1">
        {axes.map(({ idx, tag, color }) => (
          <div key={tag} className="relative flex items-center">
            <span className={`pointer-events-none absolute left-1.5 font-mono text-[10px] font-bold ${color}`}>
              {tag}
            </span>
            <input
              type="number"
              step={step}
              value={Number(values[idx].toFixed(2))}
              onChange={(e) => onChange(idx, parseFloat(e.target.value))}
              className="studio-input w-full py-1 pl-5 pr-1 font-mono text-[11px]"
            />
          </div>
        ))}
      </div>
    </div>
  );
};

const SliderRow: React.FC<{
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (val: number) => void;
}> = ({ label, min, max, step, value, onChange }) => (
  <div className="space-y-1">
    <div className="flex items-center justify-between text-[11px]">
      <span className="text-slate-400">{label}</span>
      <span className="font-mono text-[10px] text-slate-200">{value.toFixed(2)}</span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="studio-range w-full"
    />
  </div>
);

const ColorRow: React.FC<{
  label: string;
  value: string;
  onChange: (hex: string) => void;
}> = ({ label, value, onChange }) => (
  <div className="flex items-center justify-between gap-2">
    <span className="text-[11px] text-slate-400">{label}</span>
    <div className="flex items-center gap-1.5">
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-6 w-7 cursor-pointer rounded border border-white/15 bg-transparent"
      />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="studio-input w-20 px-1.5 py-1 font-mono text-[10px]"
      />
    </div>
  </div>
);

const ToggleRow: React.FC<{
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}> = ({ label, checked, onChange }) => (
  <label className="flex w-full cursor-pointer items-center justify-between text-[11px] text-slate-300">
    <span>{label}</span>
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className="h-3.5 w-3.5 accent-orange-500"
    />
  </label>
);
