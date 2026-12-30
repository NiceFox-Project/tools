import * as THREE from 'three';
import type { SceneNode, Vec3 } from '../types/scene';

declare module '../types/scene' {
  interface SceneNode { parentId?: string | null }
}

type Trs = Pick<SceneNode, 'position' | 'rotation' | 'scale'>;
const { degToRad, radToDeg } = THREE.MathUtils;
const round = (n: number) => Math.round(n * 1000) / 1000;

const matrix = (t: Trs) => new THREE.Matrix4().compose(
  new THREE.Vector3(...t.position),
  new THREE.Quaternion().setFromEuler(new THREE.Euler(degToRad(t.rotation[0]), degToRad(t.rotation[1]), degToRad(t.rotation[2]))),
  new THREE.Vector3(...t.scale));

const trs = (m: THREE.Matrix4): Trs => {
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  m.decompose(p, q, s);
  const e = new THREE.Euler().setFromQuaternion(q);
  return {
    position: p.toArray().map(round) as Vec3,
    rotation: [e.x, e.y, e.z].map((a) => round(radToDeg(a))) as Vec3,
    scale: s.toArray().map(round) as Vec3,
  };
};

const parentOf = (all: SceneNode[], n: SceneNode) => all.find((o) => o.id === n.parentId);
const chain = (all: SceneNode[], n: SceneNode): SceneNode[] => {
  const p = parentOf(all, n);
  return p ? [...chain(all, p), n] : [n];
};
const worldMatrix = (all: SceneNode[], n: SceneNode) => chain(all, n).reduce((m, x) => m.multiply(matrix(x)), new THREE.Matrix4());

/** Daftar datar dalam koordinat dunia untuk Viewport; objek tersembunyi (atau induknya) dibuang. */
export const flatten = (all: SceneNode[]) => all
  .filter((n) => chain(all, n).every((x) => x.visible !== false))
  .map((n) => (parentOf(all, n) ? { ...n, ...trs(worldMatrix(all, n)) } : n));

export const toLocal = (all: SceneNode[], parentId: string | null | undefined, world: Trs): Trs => {
  const p = all.find((o) => o.id === parentId);
  return p ? trs(worldMatrix(all, p).invert().multiply(matrix(world))) : world;
};

/** id objek beserta semua keturunannya. */
export const subtree = (all: SceneNode[], id: string): string[] =>
  [id, ...all.filter((o) => o.parentId === id).flatMap((o) => subtree(all, o.id))];

/** Ganti induk tanpa memindahkan objek di layar. Menolak kalau membentuk lingkaran. */
export const reparent = (all: SceneNode[], id: string, parentId: string | null) => {
  const node = all.find((o) => o.id === id);
  if (!node || (parentId && subtree(all, id).includes(parentId))) return all;
  const local = toLocal(all, parentId, trs(worldMatrix(all, node)));
  return all.map((o) => (o === node ? { ...o, ...local, parentId } : o));
};
