import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { clone as cloneModel } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { SceneNode } from '../types/scene';

/** Model GLB yang sudah diparse, dipakai buildThreeObject. */
export const assets = new Map<string, THREE.Object3D>();

const store = <T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    const open = indexedDB.open('nicefox', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('glb');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction('glb', mode);
      const request = run(tx.objectStore('glb'));
      tx.oncomplete = () => { open.result.close(); resolve(request.result); };
      tx.onabort = () => { open.result.close(); reject(tx.error); };
    };
  });
const read = (id: string) => store<ArrayBuffer | undefined>('readonly', (s) => s.get(id));

const parse = async (id: string, data: ArrayBuffer) => {
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data, '');
  // Samakan ukuran: sisi terpanjang 2 unit, alasnya di lantai.
  const box = new THREE.Box3().setFromObject(gltf.scene);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const k = 2 / (Math.max(size.x, size.y, size.z) || 1);
  const fit = new THREE.Group();
  fit.scale.setScalar(k);
  fit.position.set(-center.x * k, -box.min.y * k, -center.z * k);
  fit.add(gltf.scene);
  const model = new THREE.Group().add(fit);
  // meshBuilder memanggil clone(true); model bertulang harus disalin lewat SkeletonUtils.
  const holder = new THREE.Group();
  holder.clone = (() => cloneModel(model)) as typeof holder.clone;
  assets.set(id, holder);
};

export const addAsset = async (id: string, data: ArrayBuffer) => {
  await parse(id, data); // gagal parse berarti tidak disimpan
  await store('readwrite', (s) => s.put(data, id));
};

/** Muat model yang belum ada di memori. true kalau ada yang baru. */
export const loadAssets = async (nodes: SceneNode[]) => {
  let added = false;
  for (const n of nodes) {
    if (n.kind !== 'imported-glb' || assets.has(n.id)) continue;
    try {
      const data = await read(n.id);
      if (data) { await parse(n.id, data); added = true; }
    } catch { /* biarkan jadi kotak pengganti */ }
  }
  return added;
};

const toBase64 = (data: ArrayBuffer) => new Promise<string>((resolve) => {
  const reader = new FileReader();
  reader.onload = () => resolve((reader.result as string).split(',')[1]);
  reader.readAsDataURL(new Blob([data]));
});

/** Data GLB untuk disertakan di file proyek .json. */
export const exportAssets = async (nodes: SceneNode[]) => {
  const out: Record<string, string> = {};
  for (const n of nodes) {
    const data = n.kind === 'imported-glb' ? await read(n.id) : undefined;
    if (data) out[n.id] = await toBase64(data);
  }
  return out;
};

export const importAssets = async (files: Record<string, string>) => {
  for (const [id, base64] of Object.entries(files)) {
    const response = await fetch(`data:application/octet-stream;base64,${base64}`);
    await addAsset(id, await response.arrayBuffer());
  }
};
