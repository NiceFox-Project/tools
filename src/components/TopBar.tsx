import React, { useRef, useState } from 'react';
import {
  Box,
  ChevronDown,
  Cpu,
  Download,
  FolderOpen,
  Globe,
  HardDrive,
  Magnet,
  Maximize2,
  Move,
  PanelLeft,
  Play,
  Plus,
  Redo2,
  RotateCw,
  Save,
  SlidersHorizontal,
  Square,
  Undo2,
  Upload,
} from 'lucide-react';
import type {
  EditorMode,
  PrimitiveKind,
  TransformMode,
  TransformSpace,
} from '../types/scene';

interface TopBarProps {
  projectName: string;
  onRenameProject: (name: string) => void;
  editorMode: EditorMode;
  onTogglePlay: () => void;
  transformMode: TransformMode;
  onChangeTransformMode: (m: TransformMode) => void;
  transformSpace: TransformSpace;
  onToggleSpace: () => void;
  snapEnabled: boolean;
  onToggleSnap: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  saveStatus: 'saved' | 'saving' | 'error';
  lastSavedText: string;
  onSaveProject: () => void;
  onOpenProjects: () => void;
  onAddPrimitive: (kind: PrimitiveKind) => void;
  onExportGlb: () => void;
  onExportObj: () => void;
  onExportJson: () => void;
  onImportFiles: (files: FileList) => void;
  onToggleLeftDrawer?: () => void;
  onToggleRightDrawer?: () => void;
  leftDrawerOpen?: boolean;
  rightDrawerOpen?: boolean;
  activeEngineName?: string;
  onOpenEnginePicker?: () => void;
}

const PRIMITIVE_ITEMS: Array<{ kind: PrimitiveKind; label: string }> = [
  { kind: 'box', label: 'Kotak (Cube)' },
  { kind: 'sphere', label: 'Bola (Sphere)' },
  { kind: 'cylinder', label: 'Silinder' },
  { kind: 'cone', label: 'Kerucut (Cone)' },
  { kind: 'capsule', label: 'Kapsul' },
  { kind: 'torus', label: 'Donat (Torus)' },
  { kind: 'dodecahedron', label: 'Dodecahedron' },
  { kind: 'octahedron', label: 'Oktahedron' },
  { kind: 'plane', label: 'Bidang (Plane)' },
];

export const TopBar: React.FC<TopBarProps> = ({
  projectName,
  onRenameProject,
  editorMode,
  onTogglePlay,
  transformMode,
  onChangeTransformMode,
  transformSpace,
  onToggleSpace,
  snapEnabled,
  onToggleSnap,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  saveStatus,
  lastSavedText,
  onSaveProject,
  onOpenProjects,
  onAddPrimitive,
  onExportGlb,
  onExportObj,
  onExportJson,
  onImportFiles,
  onToggleLeftDrawer,
  onToggleRightDrawer,
  leftDrawerOpen,
  rightDrawerOpen,
  activeEngineName,
  onOpenEnginePicker,
}) => {
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <header className="relative z-30 flex h-11 sm:h-12 shrink-0 items-center justify-between gap-1.5 border-b border-white/10 bg-[#151821] px-2 sm:px-3 select-none">
      {/* Left: Drawer Toggle, Brand & Project Title */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
        {onToggleLeftDrawer && (
          <button
            onClick={onToggleLeftDrawer}
            className={`lg:hidden flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition ${
              leftDrawerOpen
                ? 'border-orange-500/50 bg-orange-500/20 text-orange-300'
                : 'border-white/10 bg-[#1c202c] text-slate-300'
            }`}
            title="AI Generate & Scene"
          >
            <PanelLeft className="h-4 w-4" />
          </button>
        )}

        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-orange-500 to-amber-600 shadow-lg shadow-orange-500/20">
          <Box className="h-4 w-4 text-white" />
        </div>
        <div className="hidden md:flex flex-col leading-none">
          <span className="text-[11px] font-bold tracking-wide text-white">
            NICEFOX <span className="text-orange-400">3D</span>
          </span>
          <span className="text-[9px] text-slate-400">Studio &amp; Engine</span>
        </div>

        <div className="h-5 w-px bg-white/10 hidden sm:block" />

        <input
          value={projectName}
          onChange={(e) => onRenameProject(e.target.value)}
          className="hidden sm:block max-w-[115px] md:max-w-[150px] xl:max-w-[200px] truncate rounded bg-transparent px-1.5 py-0.5 text-xs font-medium text-slate-200 hover:bg-white/5 focus:bg-[#0d1017] focus:outline-none focus:ring-1 focus:ring-orange-500/60"
          title="Klik untuk ganti nama proyek"
        />

        {onOpenEnginePicker && (
          <button
            onClick={onOpenEnginePicker}
            className="hidden md:inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#1c202c] px-2 py-1 text-[10px] font-semibold text-orange-300 transition hover:border-orange-500/40 hover:bg-orange-500/15"
            title="Pilih & bandingkan library / engine 3D"
          >
            <Cpu className="h-3 w-3" />
            <span>{activeEngineName ?? 'Three.js'}</span>
          </button>
        )}

        <span
          className={`hidden xl:inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] ${
            saveStatus === 'error'
              ? 'bg-rose-500/15 text-rose-300'
              : saveStatus === 'saving'
              ? 'bg-amber-500/15 text-amber-300'
              : 'bg-emerald-500/10 text-emerald-300/90'
          }`}
          title="Auto-save lokal di browser (localStorage)"
        >
          <HardDrive className="h-2.5 w-2.5" />
          {saveStatus === 'error' ? 'Storage penuh' : saveStatus === 'saving' ? 'Menyimpan...' : lastSavedText}
        </span>
      </div>

      {/* Center: Transform Tools & Play Toggle */}
      <div className="flex items-center gap-1.5">
        {/* Transform mode group */}
        <div className="hidden sm:flex items-center rounded-lg border border-white/10 bg-[#0d1017] p-0.5">
          {(
            [
              { mode: 'translate', icon: Move, label: 'Geser (W)' },
              { mode: 'rotate', icon: RotateCw, label: 'Putar (E)' },
              { mode: 'scale', icon: Maximize2, label: 'Skala (R)' },
            ] as const
          ).map(({ mode, icon: Icon, label }) => (
            <button
              key={mode}
              disabled={editorMode === 'play'}
              onClick={() => onChangeTransformMode(mode)}
              className={`rounded-md p-1.5 transition ${
                transformMode === mode && editorMode === 'design'
                  ? 'bg-orange-500 text-white shadow'
                  : 'text-slate-400 hover:bg-white/5 hover:text-white disabled:opacity-40'
              }`}
              title={label}
            >
              <Icon className="h-3.5 w-3.5" />
            </button>
          ))}
          <div className="mx-0.5 h-4 w-px bg-white/10" />
          <button
            onClick={onToggleSpace}
            className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[10px] font-medium text-slate-300 hover:bg-white/5"
            title="Ganti koordinat World / Local"
          >
            <Globe className="h-3 w-3 text-slate-400" />
            {transformSpace === 'world' ? 'World' : 'Local'}
          </button>
          <button
            onClick={onToggleSnap}
            className={`rounded-md p-1.5 transition ${
              snapEnabled ? 'bg-orange-500/20 text-orange-400' : 'text-slate-400 hover:bg-white/5'
            }`}
            title="Snap Grid"
          >
            <Magnet className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Add Primitive dropdown */}
        <div className="relative">
          <button
            disabled={editorMode === 'play'}
            onClick={() => {
              setShowAddMenu((v) => !v);
              setShowExportMenu(false);
            }}
            className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#1c202c] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-white/10 disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5 text-orange-400" />
            <span className="hidden md:inline">Tambah</span>
            <ChevronDown className="h-3 w-3 text-slate-400" />
          </button>
          {showAddMenu && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setShowAddMenu(false)} />
              <div className="absolute left-0 top-full z-20 mt-1.5 w-44 rounded-lg border border-white/10 bg-[#191d28] p-1 shadow-2xl">
                <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Bentuk Dasar
                </div>
                {PRIMITIVE_ITEMS.map((item) => (
                  <button
                    key={item.kind}
                    onClick={() => {
                      onAddPrimitive(item.kind);
                      setShowAddMenu(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs text-slate-200 hover:bg-orange-500/20 hover:text-orange-200"
                  >
                    <Box className="h-3.5 w-3.5 text-slate-400" />
                    {item.label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Play / Stop Engine */}
        <button
          onClick={onTogglePlay}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition shadow-sm ${
            editorMode === 'play'
              ? 'bg-rose-600 text-white hover:bg-rose-500'
              : 'bg-emerald-600 text-white hover:bg-emerald-500'
          }`}
          title="Jalankan / Hentikan simulasi game engine"
        >
          {editorMode === 'play' ? (
            <>
              <Square className="h-3 w-3 fill-current" />
              Stop
            </>
          ) : (
            <>
              <Play className="h-3 w-3 fill-current" />
              Play
            </>
          )}
        </button>

        {/* Undo / Redo */}
        <div className="hidden lg:flex items-center gap-0.5 ml-1">
          <button
            disabled={!canUndo || editorMode === 'play'}
            onClick={onUndo}
            className="rounded p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white disabled:opacity-30"
            title="Undo (Ctrl+Z)"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            disabled={!canRedo || editorMode === 'play'}
            onClick={onRedo}
            className="rounded p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white disabled:opacity-30"
            title="Redo (Ctrl+Y)"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Right: Storage, Import, Export */}
      <div className="flex items-center gap-1.5">
        <button
          onClick={onOpenProjects}
          className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#1c202c] px-2 py-1.5 text-xs text-slate-200 transition hover:bg-white/10"
          title="Kelola Proyek Lokal (localStorage)"
        >
          <FolderOpen className="h-3.5 w-3.5 text-slate-400" />
          <span className="hidden lg:inline">Proyek</span>
        </button>
        <button
          onClick={onSaveProject}
          className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#1c202c] px-2 py-1.5 text-xs text-slate-200 transition hover:bg-white/10"
          title="Simpan ke localStorage (Ctrl+S)"
        >
          <Save className="h-3.5 w-3.5 text-orange-400" />
          <span className="hidden lg:inline">Simpan</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".glb,.gltf,.json"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              onImportFiles(e.target.files);
              e.target.value = '';
            }
          }}
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#1c202c] px-2 py-1.5 text-xs text-slate-200 transition hover:bg-white/10"
          title="Impor file .glb / .gltf / .json"
        >
          <Upload className="h-3.5 w-3.5 text-sky-400" />
          <span className="hidden md:inline">Impor</span>
        </button>

        {/* Export dropdown */}
        <div className="relative">
          <button
            onClick={() => {
              setShowExportMenu((v) => !v);
              setShowAddMenu(false);
            }}
            className="flex items-center gap-1 rounded-lg bg-orange-500 px-2 sm:px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-orange-400"
            title="Download / Export 3D"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Download</span>
            <ChevronDown className="h-3 w-3 opacity-80" />
          </button>
          {showExportMenu && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setShowExportMenu(false)} />
              <div className="absolute right-0 top-full z-20 mt-1.5 w-56 rounded-lg border border-white/10 bg-[#191d28] p-1 shadow-2xl">
                <button
                  onClick={() => {
                    onExportGlb();
                    setShowExportMenu(false);
                  }}
                  className="flex w-full flex-col rounded-md px-2.5 py-2 text-left hover:bg-orange-500/20"
                >
                  <span className="text-xs font-semibold text-white">Export Scene .GLB</span>
                  <span className="text-[10px] text-slate-400">Standar game engine (Unity, Godot, Blender)</span>
                </button>
                <button
                  onClick={() => {
                    onExportObj();
                    setShowExportMenu(false);
                  }}
                  className="flex w-full flex-col rounded-md px-2.5 py-2 text-left hover:bg-orange-500/20"
                >
                  <span className="text-xs font-semibold text-white">Export Mesh .OBJ</span>
                  <span className="text-[10px] text-slate-400">Geometri universal untuk software 3D</span>
                </button>
                <div className="my-1 h-px bg-white/10" />
                <button
                  onClick={() => {
                    onExportJson();
                    setShowExportMenu(false);
                  }}
                  className="flex w-full flex-col rounded-md px-2.5 py-2 text-left hover:bg-orange-500/20"
                >
                  <span className="text-xs font-semibold text-sky-300">Backup Proyek .JSON</span>
                  <span className="text-[10px] text-slate-400">Simpan ke folder PC, bisa dibuka ulang</span>
                </button>
              </div>
            </>
          )}
        </div>

        {onToggleRightDrawer && (
          <button
            onClick={onToggleRightDrawer}
            className={`lg:hidden flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition ${
              rightDrawerOpen
                ? 'border-orange-500/50 bg-orange-500/20 text-orange-300'
                : 'border-white/10 bg-[#1c202c] text-slate-300'
            }`}
            title="Inspector & Properti"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>
        )}
      </div>
    </header>
  );
};
