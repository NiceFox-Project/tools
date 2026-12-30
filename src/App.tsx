import { useEffect, useMemo, useState } from 'react';
import Viewport from './ui/Viewport';
import Hierarchy from './ui/Hierarchy';
import Inspector from './ui/Inspector';
import './ui/panels.css';
import { flatten, reparent, subtree, toLocal } from './ui/tree';
import FileMenu from './ui/FileMenu';
import { loadScene, saveScene } from './ui/persist';
import { DEFAULT_BEHAVIOR, DEFAULT_ENVIRONMENT, DEFAULT_MATERIAL, createId, type PrimitiveKind, type SceneDocument, type SceneNode, type TransformMode, type Vec3 } from './types/scene';

const sample: SceneDocument = {
  version: 1, id: 'contoh', name: 'Scene baru', updatedAt: new Date().toISOString(), environment: DEFAULT_ENVIRONMENT,
  objects: [{ id: 'kubus', name: 'Kubus', kind: 'primitive', category: 'primitive', tag: '', primitive: 'box',
    position: [0, 0.5, 0], rotation: [0, 0, 0], scale: [1, 1, 1], visible: true, material: DEFAULT_MATERIAL, behavior: DEFAULT_BEHAVIOR }],
};

export default function App() {
  const [history, setHistory] = useState(() => ({ past: [] as SceneDocument[], doc: loadScene() ?? sample, future: [] as SceneDocument[] }));
  const doc = history.doc;
  Object.assign(window, { __doc: doc }); // dipakai tests/e2e.py
  const shown = useMemo(() => ({ ...doc, objects: flatten(doc.objects) }), [doc]);
  const [mode, setMode] = useState<TransformMode>('translate');
  const commit = (objects: SceneNode[]) =>
    setHistory((h) => ({ past: [...h.past.slice(-49), h.doc], doc: { ...h.doc, objects }, future: [] }));
  const undo = () => setHistory((h) => h.past.length
    ? { past: h.past.slice(0, -1), doc: h.past[h.past.length - 1], future: [h.doc, ...h.future] } : h);
  const redo = () => setHistory((h) => h.future.length
    ? { past: [...h.past, h.doc], doc: h.future[0], future: h.future.slice(1) } : h);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [treeOpen, setTreeOpen] = useState(false);
  const selected = doc.objects.find((o) => o.id === selectedId);
  useEffect(() => saveScene(doc), [doc]);
  const load = (next: SceneDocument) => {
    setHistory((h) => ({ past: [...h.past.slice(-49), h.doc], doc: next, future: [] }));
    setSelectedId(null);
  };

  const add = (primitive: PrimitiveKind, base: string) => {
    let name = base;
    for (let n = 2; doc.objects.some((o) => o.name === name); n++) name = `${base} ${n}`;
    const spot = (i: number): Vec3 => [(i % 3) * 1.2 - 1.2, 0.5, 1.5 + Math.floor(i / 3) * 1.2];
    let i = 0;
    while (doc.objects.some((o) => Math.hypot(o.position[0] - spot(i)[0], o.position[2] - spot(i)[2]) < 0.6)) i++;
    const node: SceneNode = { ...sample.objects[0], id: createId(), name, primitive, position: spot(i) };
    commit([...doc.objects, node]);
    setSelectedId(node.id);
  };
  const change = (id: string, patch: Partial<SceneNode>) => commit(doc.objects.map((o) => (o.id === id ? { ...o, ...patch } : o)));
  const rename = (id: string, value: string) => {
    const name = value.trim();
    if (name && doc.objects.some((o) => o.id === id && o.name !== name)) change(id, { name });
  };
  const toggle = (id: string) => change(id, { visible: doc.objects.find((o) => o.id === id)?.visible === false });
  const transform = (id: string, patch: Pick<SceneNode, 'position' | 'rotation' | 'scale'>) => {
    const node = doc.objects.find((o) => o.id === id);
    const world = shown.objects.find((o) => o.id === id);
    const same = (a: Vec3, b: Vec3) => a.every((v, i) => Math.abs(v - b[i]) < 0.002);
    if (node && world && !(same(world.position, patch.position) && same(world.rotation, patch.rotation) && same(world.scale, patch.scale))) change(id, toLocal(doc.objects, node.parentId, patch));
  };
  const remove = () => {
    if (!selected) return;
    const gone = subtree(doc.objects, selected.id);
    commit(doc.objects.filter((o) => !gone.includes(o.id)));
    setSelectedId(null);
  };

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); (e.shiftKey ? redo : undo)(); }
      else if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); redo(); }
      else if (k === 'delete') remove();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  return (
    <div className="app">
      <header className="top">
        NiceFox <small>{doc.name}</small>
        <FileMenu doc={doc} onLoad={load} />
        <button className="toggle" aria-expanded={treeOpen} onClick={() => setTreeOpen(!treeOpen)}>Hierarki</button>
      </header>
      <aside className={`panel tree${treeOpen ? ' open' : ''}`}>
        <h2>Hierarki</h2>
        <Hierarchy objects={doc.objects} selectedId={selectedId} onSelect={setSelectedId} onRename={rename} onToggle={toggle}
          onReparent={(id, parentId) => commit(reparent(doc.objects, id, parentId))} />
      </aside>
      <Viewport doc={shown} selectedId={selectedId} onSelect={setSelectedId} mode={mode} onTransform={transform} />
      <nav className="bar" aria-label="Toolbar">
        {([['translate', 'Geser'], ['rotate', 'Putar'], ['scale', 'Skala']] as const).map(([m, label]) => (
          <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>{label}</button>
        ))}
        <button onClick={undo} disabled={!history.past.length}>Undo</button>
        <button onClick={redo} disabled={!history.future.length}>Redo</button>
        <button onClick={() => add('box', 'Kubus')}>+ Kubus</button>
        <button onClick={() => add('sphere', 'Bola')}>+ Bola</button>
        <button onClick={() => add('cylinder', 'Silinder')}>+ Silinder</button>
        <button onClick={remove} disabled={!selected}>Hapus</button>
      </nav>
      {selected && (
        <aside className="panel inspect">
          <Inspector key={selected.id} node={selected} onChange={(patch) => change(selected.id, patch)} />
        </aside>
      )}
    </div>
  );
}
