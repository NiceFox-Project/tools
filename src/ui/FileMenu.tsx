import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { OBJExporter } from 'three/examples/jsm/exporters/OBJExporter.js';
import { buildThreeObject } from '../engine/meshBuilder';
import { flatten } from './tree';
import { isScene } from './persist';
import './menu.css';
import type { SceneDocument } from '../types/scene';

const download = (data: BlobPart, name: string) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([data]));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

/** Scene three.js dengan susunan parent/child, tanpa objek tersembunyi. */
const build = (doc: SceneDocument) => {
  const root = new THREE.Group();
  const shown = new Set(flatten(doc.objects).map((n) => n.id));
  const nodes = doc.objects.filter((n) => shown.has(n.id));
  const made = new Map(nodes.map((n) => [n.id, Object.assign(buildThreeObject(n), { name: n.name })]));
  nodes.forEach((n) => (made.get(n.parentId ?? '') ?? root).add(made.get(n.id)!));
  root.updateMatrixWorld(true);
  return root;
};

export default function FileMenu({ doc, onLoad }: { doc: SceneDocument; onLoad: (d: SceneDocument) => void }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const base = doc.name.replace(/[^\w-]+/g, '-') || 'scene';

  useEffect(() => {
    const outside = (e: PointerEvent) => { if (!(e.target as Element).closest('.menu, .file')) setOpen(false); };
    window.addEventListener('pointerdown', outside, true);
    return () => window.removeEventListener('pointerdown', outside, true);
  }, []);

  const run = (task: () => unknown) => async () => {
    setError('');
    try { await task(); setOpen(false); } catch { setError('Gagal. Coba lagi.'); }
  };
  const load = async (file?: File) => {
    if (!file) return;
    try {
      const d = JSON.parse(await file.text());
      if (!isScene(d)) throw new Error('invalid');
      onLoad(d);
      setOpen(false);
    } catch { setError('File bukan proyek NiceFox yang valid.'); }
  };

  return (
    <>
      <button className="file" aria-expanded={open} onClick={() => { setOpen(!open); setError(''); }}>File</button>
      {open && (
        <div className="menu">
          <button onClick={run(() => onLoad({ ...doc, name: 'Scene baru', objects: [] }))}>Scene baru</button>
          <label>Buka proyek (.json)
            <input type="file" accept=".json,application/json" hidden onChange={(e) => { load(e.target.files?.[0]); e.target.value = ''; }} />
          </label>
          <button onClick={run(() => download(JSON.stringify(doc, null, 2), `${base}.json`))}>Simpan proyek (.json)</button>
          <button onClick={run(async () => download(await new GLTFExporter().parseAsync(build(doc), { binary: true }) as ArrayBuffer, `${base}.glb`))}>Ekspor .glb</button>
          <button onClick={run(() => download(new OBJExporter().parse(build(doc)), `${base}.obj`))}>Ekspor .obj</button>
          {error && <p role="alert">{error}</p>}
        </div>
      )}
    </>
  );
}
