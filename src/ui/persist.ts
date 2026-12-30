import { loadActiveScene } from '../engine/storage';
import type { SceneDocument } from '../types/scene';

// Kunci baru supaya data versi lama tidak ditimpa.
const KEY = 'nicefox3d_scene_v2';

export const isScene = (d: any): d is SceneDocument => {
  if (!d?.environment || !Array.isArray(d.objects)) return false;
  const byId = new Map<string, any>(d.objects.map((o: any) => [o?.id, o]));
  return d.objects.every((o: any) => {
    if (typeof o?.id !== 'string' || ![o.position, o.rotation, o.scale].every((v) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite))) return false;
    if (o.kind === 'primitive' && !o.material) return false;
    // Tolak parent yang membentuk lingkaran.
    const seen = new Set([o.id]);
    for (let p = byId.get(o.parentId); p; p = byId.get(p.parentId)) {
      if (seen.has(p.id)) return false;
      seen.add(p.id);
    }
    return true;
  });
};

export const loadScene = (): SceneDocument | null => {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (isScene(d)) return d;
  } catch { /* data rusak: lanjut ke cadangan */ }
  return loadActiveScene();
};

export const saveScene = (doc: SceneDocument) => {
  try { localStorage.setItem(KEY, JSON.stringify(doc)); } catch { /* penyimpanan penuh */ }
};
