import { useCallback, useEffect, useRef, useState } from 'react';
import type * as THREE from 'three';
import { BottomDrawer } from './components/BottomDrawer';
import { EnginePickerModal } from './components/EnginePickerModal';
import { InspectorPanel } from './components/InspectorPanel';
import { LeftSidebar } from './components/LeftSidebar';
import { ProjectsModal } from './components/ProjectsModal';
import { TopBar } from './components/TopBar';
import { Viewport3D, type Viewport3DHandle } from './components/Viewport3D';
import { generate3DAsset } from './engine/aiGenerator';
import { getEngineById } from './engine/engineCatalog';
import {
  exportNodesToGlb,
  exportNodesToObj,
  exportSceneToJson,
  importSceneJsonFile,
  parseGlbArrayBuffer,
} from './engine/exporters';
import {
  createPrimitiveNode,
  createStarterScene,
  type AssetPresetItem,
} from './engine/proceduralAssets';
import {
  deleteProjectSlot,
  getLocalStorageStats,
  listSavedProjects,
  loadActiveScene,
  loadAiConfig,
  loadAiHistory,
  loadProjectSlot,
  saveActiveScene,
  saveAiConfig,
  saveAiHistory,
  saveProjectSlot,
} from './engine/storage';
import {
  DEFAULT_ENVIRONMENT,
  DEFAULT_MATERIAL,
  createId,
  type AiGenerationRecord,
  type AiProviderConfig,
  type AiStyle,
  type ConsoleEntry,
  type EditorMode,
  type PrimitiveKind,
  type SavedProjectMeta,
  type SceneDocument,
  type SceneEnvironment,
  type SceneNode,
  type TransformMode,
  type TransformSpace,
  type Vec3,
} from './types/scene';

function timeNow(): string {
  return new Date().toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function cloneDoc(doc: SceneDocument): SceneDocument {
  return JSON.parse(JSON.stringify(doc)) as SceneDocument;
}

export default function App() {
  const viewportRef = useRef<Viewport3DHandle>(null);
  const importedCacheRef = useRef<Map<string, THREE.Object3D>>(new Map());
  const saveTimerRef = useRef<number | null>(null);

  const [doc, setDoc] = useState<SceneDocument>(() => loadActiveScene() ?? createStarterScene());
  const [undoStack, setUndoStack] = useState<SceneDocument[]>([]);
  const [redoStack, setRedoStack] = useState<SceneDocument[]>([]);

  const [selectedId, setSelectedId] = useState<string | null>(() => {
    const initial = loadActiveScene() ?? createStarterScene();
    return initial.objects[0]?.id ?? null;
  });
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);

  const [transformMode, setTransformMode] = useState<TransformMode>('translate');
  const [transformSpace, setTransformSpace] = useState<TransformSpace>('world');
  const [snapEnabled, setSnapEnabled] = useState(false);
  const [editorMode, setEditorMode] = useState<EditorMode>('design');

  const [aiConfig, setAiConfig] = useState<AiProviderConfig>(() => loadAiConfig());
  const [aiHistory, setAiHistory] = useState<AiGenerationRecord[]>(() => loadAiHistory());
  const [isGenerating, setIsGenerating] = useState(false);
  const [genProgress, setGenProgress] = useState({ percent: 0, stage: '' });

  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error'>('saved');
  const [lastSavedText, setLastSavedText] = useState('Tersimpan lokal');
  const [projectsOpen, setProjectsOpen] = useState(false);
  const [enginePickerOpen, setEnginePickerOpen] = useState(false);
  const [leftDrawerOpen, setLeftDrawerOpen] = useState(false);
  const [rightDrawerOpen, setRightDrawerOpen] = useState(false);
  const [savedProjects, setSavedProjects] = useState<SavedProjectMeta[]>(() => listSavedProjects());

  const [logs, setLogs] = useState<ConsoleEntry[]>([
    {
      id: createId('log'),
      level: 'success',
      message: 'NiceFox 3D Studio siap. Proyek otomatis tersimpan di localStorage browser.',
      timestamp: timeNow(),
    },
    {
      id: createId('log'),
      level: 'info',
      message: 'Tips: Shift+Klik bagian tubuh karakter atau pilih di Inspector untuk atur pose!',
      timestamp: timeNow(),
    },
  ]);

  const addLog = useCallback((level: ConsoleEntry['level'], message: string) => {
    setLogs((prev) => [
      { id: createId('log'), level, message, timestamp: timeNow() },
      ...prev.slice(0, 80),
    ]);
  }, []);

  // Auto-save active scene to localStorage (debounced)
  useEffect(() => {
    if (editorMode === 'play') return;
    setSaveStatus('saving');
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      const res = saveActiveScene(doc);
      if (res.ok) {
        setSaveStatus('saved');
        setLastSavedText(`Auto-save ${new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`);
      } else {
        setSaveStatus('error');
        addLog('warn', `Auto-save localStorage gagal: ${res.error}`);
      }
    }, 500);
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [doc, editorMode, addLog]);

  // Persist AI config & history
  useEffect(() => {
    saveAiConfig(aiConfig);
  }, [aiConfig]);

  useEffect(() => {
    saveAiHistory(aiHistory);
  }, [aiHistory]);

  const commitDoc = useCallback((updater: (prev: SceneDocument) => SceneDocument) => {
    setDoc((prev) => {
      const next = updater(prev);
      setUndoStack((u) => [...u.slice(-24), cloneDoc(prev)]);
      setRedoStack([]);
      return next;
    });
  }, []);

  const handleUndo = useCallback(() => {
    setUndoStack((u) => {
      if (u.length === 0) return u;
      const previous = u[u.length - 1];
      setDoc((current) => {
        setRedoStack((r) => [...r.slice(-24), cloneDoc(current)]);
        return previous;
      });
      addLog('info', 'Undo diterapkan.');
      return u.slice(0, -1);
    });
  }, [addLog]);

  const handleRedo = useCallback(() => {
    setRedoStack((r) => {
      if (r.length === 0) return r;
      const next = r[r.length - 1];
      setDoc((current) => {
        setUndoStack((u) => [...u.slice(-24), cloneDoc(current)]);
        return next;
      });
      addLog('info', 'Redo diterapkan.');
      return r.slice(0, -1);
    });
  }, [addLog]);

  const handleSaveSlot = useCallback(() => {
    const res = saveProjectSlot(doc);
    if (res.ok) {
      setSavedProjects(listSavedProjects());
      setSaveStatus('saved');
      setLastSavedText('Tersimpan lokal');
      addLog('success', `Proyek "${doc.name}" disimpan ke slot localStorage.`);
    } else {
      setSaveStatus('error');
      addLog('error', `Gagal menyimpan proyek: ${res.error}`);
    }
  }, [doc, addLog]);

  const handleDeleteNode = useCallback(
    (id: string) => {
      commitDoc((prev) => ({
        ...prev,
        objects: prev.objects.filter((o) => o.id !== id),
      }));
      importedCacheRef.current.delete(id);
      if (selectedId === id) {
        setSelectedId(null);
        setSelectedPartId(null);
      }
      addLog('info', 'Objek dihapus dari scene.');
    },
    [commitDoc, selectedId, addLog]
  );

  const handleDuplicateNode = useCallback(
    (id: string) => {
      let newId = '';
      commitDoc((prev) => {
        const target = prev.objects.find((o) => o.id === id);
        if (!target) return prev;
        const copy: SceneNode = JSON.parse(JSON.stringify(target)) as SceneNode;
        copy.id = createId('obj');
        copy.name = `${target.name} Copy`;
        copy.position = [copy.position[0] + 1.2, copy.position[1], copy.position[2] + 0.5];
        if (copy.parts) {
          copy.parts = copy.parts.map((p) => ({ ...p, id: createId('part') }));
        }
        const cached = importedCacheRef.current.get(id);
        if (cached) importedCacheRef.current.set(copy.id, cached.clone(true));
        newId = copy.id;
        return { ...prev, objects: [...prev.objects, copy] };
      });
      if (newId) {
        setSelectedId(newId);
        setSelectedPartId(null);
        addLog('info', 'Objek berhasil diduplikat.');
      }
    },
    [commitDoc, addLog]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSaveSlot();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) {
        e.preventDefault();
        handleRedo();
        return;
      }

      if (editorMode === 'play') return;

      const key = e.key.toLowerCase();
      if (key === 'w') setTransformMode('translate');
      else if (key === 'e') setTransformMode('rotate');
      else if (key === 'r') setTransformMode('scale');
      else if (key === 'f') viewportRef.current?.focusSelected();
      else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        handleDeleteNode(selectedId);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editorMode, selectedId, handleDeleteNode, handleSaveSlot, handleUndo, handleRedo]);

  const handleAddPrimitive = (kind: PrimitiveKind) => {
    const offset = (doc.objects.length % 5) * 0.7 - 1.4;
    const node = createPrimitiveNode(kind, [offset, kind === 'plane' ? 0.02 : 0.6, 0]);
    commitDoc((prev) => ({ ...prev, objects: [...prev.objects, node] }));
    setSelectedId(node.id);
    setSelectedPartId(null);
    addLog('info', `Menambahkan primitif: ${node.name}`);
  };

  const handleAddPreset = (preset: AssetPresetItem) => {
    const spread = (doc.objects.length % 6) * 0.9 - 1.8;
    const node = preset.create([spread, 0, (Math.random() - 0.5) * 1.6]);
    commitDoc((prev) => ({ ...prev, objects: [...prev.objects, node] }));
    setSelectedId(node.id);
    setSelectedPartId(null);
    addLog('success', `Asset "${node.name}" ditambahkan ke scene.`);
  };

  const handleUpdateNode = (nodeId: string, updater: (node: SceneNode) => SceneNode) => {
    setDoc((prev) => ({
      ...prev,
      objects: prev.objects.map((o) => (o.id === nodeId ? updater(o) : o)),
    }));
  };

  const handleTransformCommit = (
    nodeId: string,
    partId: string | null,
    transform: { position: Vec3; rotation: Vec3; scale: Vec3 }
  ) => {
    commitDoc((prev) => ({
      ...prev,
      objects: prev.objects.map((node) => {
        if (node.id !== nodeId) return node;
        if (partId && node.parts) {
          return {
            ...node,
            parts: node.parts.map((p) => (p.id === partId ? { ...p, ...transform } : p)),
          };
        }
        return { ...node, ...transform };
      }),
    }));
  };

  const handleUpdateEnvironment = (patch: Partial<SceneEnvironment>) => {
    setDoc((prev) => ({ ...prev, environment: { ...prev.environment, ...patch } }));
  };

  const handleGenerateAi = async (prompt: string, style: AiStyle) => {
    setIsGenerating(true);
    setGenProgress({ percent: 8, stage: 'Menyiapkan generator...' });
    try {
      const offsetX = ((doc.objects.length % 5) - 2) * 1.25;
      const result = await generate3DAsset({
        prompt,
        style,
        position: [offsetX, 0, 0.4],
        config: aiConfig,
        onProgress: (percent, stage) => setGenProgress({ percent, stage }),
      });

      let finalNode = result.node;
      if (result.glbBuffer) {
        const parsed = await parseGlbArrayBuffer(
          result.glbBuffer,
          result.node.externalFileName ?? 'ai_model.glb',
          result.node
        );
        importedCacheRef.current.set(parsed.node.id, parsed.object);
        finalNode = parsed.node;
      }

      commitDoc((prev) => ({ ...prev, objects: [...prev.objects, finalNode] }));
      setSelectedId(finalNode.id);
      setSelectedPartId(null);

      setAiHistory((prev) => [
        {
          id: createId('gen'),
          prompt,
          style,
          provider: result.usedProvider,
          detectedType: result.detectedType,
          primaryColor: result.primaryColor,
          createdAt: new Date().toISOString(),
          nodeSnapshot: finalNode.kind === 'imported-glb' ? undefined : (JSON.parse(JSON.stringify(finalNode)) as SceneNode),
        },
        ...prev.slice(0, 14),
      ]);

      addLog(
        'success',
        `AI (${result.usedProvider === 'demo' ? 'Demo' : 'API'}) menghasilkan "${finalNode.name}" [${result.detectedType}].`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal generate model 3D.';
      addLog('error', msg);
    } finally {
      window.setTimeout(() => setIsGenerating(false), 300);
    }
  };

  const handleReuseAiRecord = (rec: AiGenerationRecord) => {
    if (rec.nodeSnapshot) {
      const clone: SceneNode = JSON.parse(JSON.stringify(rec.nodeSnapshot)) as SceneNode;
      clone.id = createId('obj');
      clone.position = [clone.position[0] + 1.1, clone.position[1], clone.position[2] + 0.6];
      if (clone.parts) {
        clone.parts = clone.parts.map((p) => ({ ...p, id: createId('part') }));
      }
      commitDoc((prev) => ({ ...prev, objects: [...prev.objects, clone] }));
      setSelectedId(clone.id);
      setSelectedPartId(null);
      addLog('info', `Menambahkan ulang hasil AI: "${clone.name}".`);
    } else {
      void handleGenerateAi(rec.prompt, rec.style);
    }
  };

  const handleImportFiles = async (files: FileList) => {
    for (const file of Array.from(files)) {
      const lower = file.name.toLowerCase();
      try {
        if (lower.endsWith('.json')) {
          const importedDoc = await importSceneJsonFile(file);
          setDoc(importedDoc);
          setSelectedId(importedDoc.objects[0]?.id ?? null);
          setSelectedPartId(null);
          addLog('success', `Proyek JSON "${file.name}" berhasil dimuat (${importedDoc.objects.length} objek).`);
        } else if (lower.endsWith('.glb') || lower.endsWith('.gltf')) {
          const buffer = await file.arrayBuffer();
          const { node, object } = await parseGlbArrayBuffer(buffer, file.name);
          importedCacheRef.current.set(node.id, object);
          commitDoc((prev) => ({ ...prev, objects: [...prev.objects, node] }));
          setSelectedId(node.id);
          setSelectedPartId(null);
          addLog(
            'success',
            `Model 3D "${file.name}" dimuat! (Catatan: file GLB besar tidak disimpan di localStorage — gunakan Export .GLB setelah selesai.)`
          );
        } else {
          addLog('warn', `Format "${file.name}" belum didukung. Gunakan .glb, .gltf, atau .json.`);
        }
      } catch (err) {
        addLog('error', `Gagal impor "${file.name}": ${err instanceof Error ? err.message : 'Error tidak dikenal'}`);
      }
    }
  };

  const handleExportGlb = async () => {
    try {
      const file = await exportNodesToGlb(doc.objects, doc.name, importedCacheRef.current);
      addLog('success', `Scene berhasil di-export ke ${file}`);
    } catch (err) {
      addLog('error', `Gagal export GLB: ${err instanceof Error ? err.message : 'Error'}`);
    }
  };

  const handleExportSelectedGlb = async () => {
    const target = doc.objects.find((o) => o.id === selectedId);
    if (!target) return;
    try {
      const file = await exportNodesToGlb([target], target.name, importedCacheRef.current);
      addLog('success', `Objek "${target.name}" di-export ke ${file}`);
    } catch (err) {
      addLog('error', `Gagal export objek GLB: ${err instanceof Error ? err.message : 'Error'}`);
    }
  };

  const handleExportObj = () => {
    try {
      const file = exportNodesToObj(doc.objects, doc.name, importedCacheRef.current);
      addLog('success', `Scene berhasil di-export ke ${file}`);
    } catch (err) {
      addLog('error', `Gagal export OBJ: ${err instanceof Error ? err.message : 'Error'}`);
    }
  };

  const handleExportJson = () => {
    const file = exportSceneToJson(doc);
    addLog('success', `Backup proyek disimpan ke ${file}`);
  };

  const handleDropToGround = () => {
    if (!selectedId) return;
    const newY = viewportRef.current?.dropSelectedToGround();
    if (newY === null || newY === undefined) return;
    commitDoc((prev) => ({
      ...prev,
      objects: prev.objects.map((o) =>
        o.id === selectedId ? { ...o, position: [o.position[0], newY, o.position[2]] } : o
      ),
    }));
    addLog('info', `Objek diturunkan tepat ke permukaan lantai (Y=${newY}).`);
  };

  const handleNewProject = () => {
    const blank: SceneDocument = {
      version: 1,
      id: createId('proj'),
      name: 'Scene Kosong Baru',
      updatedAt: new Date().toISOString(),
      environment: { ...DEFAULT_ENVIRONMENT },
      objects: [],
    };
    setDoc(blank);
    setUndoStack([]);
    setRedoStack([]);
    setSelectedId(null);
    setSelectedPartId(null);
    setProjectsOpen(false);
    addLog('info', 'Membuat scene kosong baru.');
  };

  const handleLoadProject = (id: string) => {
    const loaded = loadProjectSlot(id);
    if (!loaded) {
      addLog('error', 'Slot proyek tidak ditemukan di localStorage.');
      return;
    }
    setDoc(loaded);
    setUndoStack([]);
    setRedoStack([]);
    setSelectedId(loaded.objects[0]?.id ?? null);
    setSelectedPartId(null);
    setProjectsOpen(false);
    addLog('success', `Proyek "${loaded.name}" dibuka dari localStorage.`);
  };

  const handleDeleteProject = (id: string) => {
    deleteProjectSlot(id);
    setSavedProjects(listSavedProjects());
    addLog('info', 'Slot proyek dihapus dari localStorage.');
  };

  const selectedNode = doc.objects.find((o) => o.id === selectedId) ?? null;
  const activeEngine = getEngineById(doc.preferredEngineId);

  const handleTogglePartVisible = (nodeId: string, partId: string) => {
    handleUpdateNode(nodeId, (node) => ({
      ...node,
      parts: node.parts?.map((p) => (p.id === partId ? { ...p, visible: !p.visible } : p)),
    }));
  };

  const handleAddPartToNode = (nodeId: string) => {
    let createdPartId = '';
    commitDoc((prev) => ({
      ...prev,
      objects: prev.objects.map((node) => {
        if (node.id !== nodeId) return node;
        const count = (node.parts?.length ?? 0) + 1;
        const newPartId = createId('part');
        createdPartId = newPartId;
        const newPart = {
          id: newPartId,
          name: `Bagian ${count}`,
          primitive: 'box' as const,
          position: [0, 0.5 + (count % 3) * 0.35, 0] as Vec3,
          rotation: [0, 0, 0] as Vec3,
          scale: [0.4, 0.4, 0.4] as Vec3,
          material: { ...DEFAULT_MATERIAL, color: node.material.color },
          visible: true,
        };
        return {
          ...node,
          kind: 'group',
          parts: [...(node.parts ?? []), newPart],
        };
      }),
    }));
    if (createdPartId) {
      setSelectedId(nodeId);
      setSelectedPartId(createdPartId);
      addLog('success', 'Bagian baru ditambahkan ke layer grup.');
    }
  };

  return (
    <div className="flex h-dvh w-screen flex-col overflow-hidden bg-[#0e1015] text-slate-100">
      <TopBar
        projectName={doc.name}
        onRenameProject={(name) => setDoc((prev) => ({ ...prev, name }))}
        editorMode={editorMode}
        onTogglePlay={() => {
          setEditorMode((prev) => {
            const next = prev === 'design' ? 'play' : 'design';
            addLog(
              next === 'play' ? 'success' : 'info',
              next === 'play'
                ? 'Play Mode dimulai! Gunakan WASD untuk menggerakkan objek Player dan Space untuk lompat.'
                : 'Play Mode dihentikan. Posisi scene dikembalikan ke kondisi editor.'
            );
            return next;
          });
        }}
        transformMode={transformMode}
        onChangeTransformMode={setTransformMode}
        transformSpace={transformSpace}
        onToggleSpace={() => setTransformSpace((s) => (s === 'world' ? 'local' : 'world'))}
        snapEnabled={snapEnabled}
        onToggleSnap={() => setSnapEnabled((s) => !s)}
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        saveStatus={saveStatus}
        lastSavedText={lastSavedText}
        onSaveProject={handleSaveSlot}
        onOpenProjects={() => {
          setSavedProjects(listSavedProjects());
          setProjectsOpen(true);
        }}
        onAddPrimitive={handleAddPrimitive}
        onExportGlb={() => void handleExportGlb()}
        onExportObj={handleExportObj}
        onExportJson={handleExportJson}
        onImportFiles={(files) => void handleImportFiles(files)}
        onToggleLeftDrawer={() => {
          setLeftDrawerOpen((v) => !v);
          setRightDrawerOpen(false);
        }}
        onToggleRightDrawer={() => {
          setRightDrawerOpen((v) => !v);
          setLeftDrawerOpen(false);
        }}
        leftDrawerOpen={leftDrawerOpen}
        rightDrawerOpen={rightDrawerOpen}
        activeEngineName={activeEngine.shortName}
        onOpenEnginePicker={() => setEnginePickerOpen(true)}
      />

      {/* Main responsive workspace: 3-pane on lg+, slide-over drawers on mobile & tablet */}
      <div className="relative flex flex-1 min-h-0 overflow-hidden">
        {/* Mobile/Tablet Backdrop */}
        {(leftDrawerOpen || rightDrawerOpen) && (
          <div
            className="fixed inset-0 z-30 bg-black/55 backdrop-blur-[1px] lg:hidden"
            onClick={() => {
              setLeftDrawerOpen(false);
              setRightDrawerOpen(false);
            }}
          />
        )}

        {/* Left Sidebar (Scene Hierarchy & AI Generate) */}
        <div
          className={`fixed inset-y-0 left-0 z-40 transition-transform duration-200 ease-out lg:static lg:z-auto lg:translate-x-0 ${
            leftDrawerOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
          }`}
        >
          <LeftSidebar
            objects={doc.objects}
            selectedId={selectedId}
            selectedPartId={selectedPartId}
            onSelect={(id, partId = null) => {
              setSelectedId(id);
              setSelectedPartId(partId ?? null);
            }}
            onToggleVisible={(id) =>
              handleUpdateNode(id, (n) => ({ ...n, visible: !n.visible }))
            }
            onTogglePartVisible={handleTogglePartVisible}
            onAddPartToNode={handleAddPartToNode}
            onDuplicate={handleDuplicateNode}
            onDelete={handleDeleteNode}
            aiConfig={aiConfig}
            onChangeAiConfig={setAiConfig}
            aiHistory={aiHistory}
            onGenerateAi={handleGenerateAi}
            onReuseAiRecord={handleReuseAiRecord}
            isGenerating={isGenerating}
            genProgress={genProgress}
            onClose={() => setLeftDrawerOpen(false)}
          />
        </div>

        {/* Center Viewport & Bottom Drawer */}
        <div className="flex flex-1 flex-col min-w-0 min-h-0">
          <Viewport3D
            ref={viewportRef}
            objects={doc.objects}
            environment={doc.environment}
            selectedId={selectedId}
            selectedPartId={selectedPartId}
            transformMode={transformMode}
            transformSpace={transformSpace}
            snapEnabled={snapEnabled}
            editorMode={editorMode}
            importedCache={importedCacheRef.current}
            onSelect={(nodeId, partId = null) => {
              setSelectedId(nodeId);
              setSelectedPartId(partId ?? null);
            }}
            onTransformCommit={handleTransformCommit}
            onDropFiles={(files) => void handleImportFiles(files)}
            onToggleEnvironment={handleUpdateEnvironment}
            onStopPlay={() => setEditorMode('design')}
            onLog={addLog}
          />

          <BottomDrawer
            logs={logs}
            onClearLogs={() => setLogs([])}
            onAddPreset={handleAddPreset}
          />
        </div>

        {/* Right Sidebar (Inspector) */}
        <div
          className={`fixed inset-y-0 right-0 z-40 transition-transform duration-200 ease-out lg:static lg:z-auto lg:translate-x-0 ${
            rightDrawerOpen ? 'translate-x-0 shadow-2xl' : 'translate-x-full'
          }`}
        >
          <InspectorPanel
            selectedNode={selectedNode}
            selectedPartId={selectedPartId}
            environment={doc.environment}
            onSelectPart={setSelectedPartId}
            onUpdateNode={handleUpdateNode}
            onUpdateEnvironment={handleUpdateEnvironment}
            onDuplicate={handleDuplicateNode}
            onDelete={handleDeleteNode}
            onFocus={() => viewportRef.current?.focusSelected()}
            onDropToGround={handleDropToGround}
            onExportSelectedGlb={() => void handleExportSelectedGlb()}
            onClose={() => setRightDrawerOpen(false)}
          />
        </div>
      </div>

      <EnginePickerModal
        open={enginePickerOpen}
        selectedEngineId={activeEngine.id}
        onSelect={(engineId) => {
          const eng = getEngineById(engineId);
          setDoc((prev) => ({ ...prev, preferredEngineId: eng.id }));
          addLog('success', `Target engine diubah ke ${eng.name} (rekomendasi export: .${eng.recommendedExport}).`);
        }}
        onClose={() => setEnginePickerOpen(false)}
      />

      <ProjectsModal
        open={projectsOpen}
        onClose={() => setProjectsOpen(false)}
        projects={savedProjects}
        activeProjectId={doc.id}
        storageStats={getLocalStorageStats()}
        onNewProject={handleNewProject}
        onSaveCurrentSlot={handleSaveSlot}
        onLoadProject={handleLoadProject}
        onDeleteProject={handleDeleteProject}
        onExportCurrentJson={handleExportJson}
      />
    </div>
  );
}
