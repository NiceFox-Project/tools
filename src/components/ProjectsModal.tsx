import React from 'react';
import {
  Download,
  FilePlus2,
  FolderOpen,
  HardDrive,
  Trash2,
  X,
} from 'lucide-react';
import { formatBytes, type StorageStats } from '../engine/storage';
import type { SavedProjectMeta } from '../types/scene';

interface ProjectsModalProps {
  open: boolean;
  onClose: () => void;
  projects: SavedProjectMeta[];
  activeProjectId: string;
  storageStats: StorageStats;
  onNewProject: () => void;
  onSaveCurrentSlot: () => void;
  onLoadProject: (id: string) => void;
  onDeleteProject: (id: string) => void;
  onExportCurrentJson: () => void;
}

export const ProjectsModal: React.FC<ProjectsModalProps> = ({
  open,
  onClose,
  projects,
  activeProjectId,
  storageStats,
  onNewProject,
  onSaveCurrentSlot,
  onLoadProject,
  onDeleteProject,
  onExportCurrentJson,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#151821] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <FolderOpen className="h-4 w-4 text-orange-400" />
            <h2 className="text-sm font-semibold text-white">Proyek Lokal (localStorage)</h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="rounded-xl border border-white/10 bg-[#0f1219] p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-slate-300">
                <HardDrive className="h-3.5 w-3.5 text-orange-400" />
                Penggunaan localStorage Browser
              </span>
              <span className="font-mono text-[11px] text-slate-200">
                {formatBytes(storageStats.usedBytes)} / ~{formatBytes(storageStats.limitEstimateBytes)}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full transition-all ${
                  storageStats.percent > 80 ? 'bg-rose-500' : 'bg-gradient-to-r from-orange-500 to-amber-400'
                }`}
                style={{ width: `${Math.max(2, storageStats.percent)}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Semua proyek disimpan sementara di perangkat/browser kamu tanpa database.
              Untuk menyimpan permanen di folder PC, gunakan tombol <strong className="text-slate-200">Download .GLB / .JSON</strong>.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={onSaveCurrentSlot}
              className="flex items-center gap-1.5 rounded-lg bg-orange-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-orange-400"
            >
              Simpan Slot Sekarang
            </button>
            <button
              onClick={onNewProject}
              className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#1c202c] px-3 py-1.5 text-xs text-slate-200 hover:bg-white/10"
            >
              <FilePlus2 className="h-3.5 w-3.5 text-emerald-400" />
              Scene Kosong Baru
            </button>
            <button
              onClick={onExportCurrentJson}
              className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#1c202c] px-3 py-1.5 text-xs text-slate-200 hover:bg-white/10"
            >
              <Download className="h-3.5 w-3.5 text-sky-400" />
              Backup .JSON
            </button>
          </div>

          <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
            {projects.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/10 py-8 text-center text-xs text-slate-500">
                Belum ada slot proyek tersimpan. Klik &ldquo;Simpan Slot Sekarang&rdquo; untuk menyimpan snapshot scene ini.
              </div>
            ) : (
              projects.map((p) => {
                const isActive = p.id === activeProjectId;
                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 transition ${
                      isActive
                        ? 'border-orange-500/40 bg-orange-500/10'
                        : 'border-white/10 bg-[#0f1219] hover:border-white/20'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-xs font-semibold text-white">{p.name}</span>
                        {isActive && (
                          <span className="rounded bg-orange-500/25 px-1.5 py-0.5 text-[9px] font-medium text-orange-200">
                            Aktif
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {p.objectCount} objek · {new Date(p.updatedAt).toLocaleString('id-ID')}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => onLoadProject(p.id)}
                        className="rounded-md bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-orange-500"
                      >
                        Buka
                      </button>
                      <button
                        onClick={() => onDeleteProject(p.id)}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
                        title="Hapus dari localStorage"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
