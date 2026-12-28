import { useState } from 'react';
import Viewport from './ui/Viewport';
import { loadActiveScene } from './engine/storage';
import { DEFAULT_BEHAVIOR, DEFAULT_ENVIRONMENT, DEFAULT_MATERIAL, type SceneDocument } from './types/scene';

const sample: SceneDocument = {
  version: 1, id: 'contoh', name: 'Scene baru', updatedAt: new Date().toISOString(), environment: DEFAULT_ENVIRONMENT,
  objects: [{ id: 'kubus', name: 'Kubus', kind: 'primitive', category: 'primitive', tag: '', primitive: 'box',
    position: [0, 0.5, 0], rotation: [0, 0, 0], scale: [1, 1, 1], visible: true, material: DEFAULT_MATERIAL, behavior: DEFAULT_BEHAVIOR }],
};

export default function App() {
  const [doc] = useState(() => loadActiveScene() ?? sample);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [treeOpen, setTreeOpen] = useState(false);
  const selected = doc.objects.find((o) => o.id === selectedId);

  return (
    <div className="app">
      <header className="top">
        NiceFox <small>{doc.name}</small>
        <button className="toggle" aria-expanded={treeOpen} onClick={() => setTreeOpen(!treeOpen)}>Hierarki</button>
      </header>
      <aside className={`panel tree${treeOpen ? ' open' : ''}`}>
        <h2>Hierarki</h2>
        <p>{doc.objects.length} objek. Daftarnya dibuat di tahap 3.</p>
      </aside>
      <Viewport doc={doc} selectedId={selectedId} onSelect={setSelectedId} />
      {selected && (
        <aside className="panel inspect">
          <h2>{selected.name}</h2>
          <p>Pengaturan objek dibuat di tahap 4.</p>
        </aside>
      )}
    </div>
  );
}
