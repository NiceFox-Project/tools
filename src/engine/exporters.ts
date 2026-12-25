import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { OBJExporter } from 'three/examples/jsm/exporters/OBJExporter.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  DEFAULT_BEHAVIOR,
  DEFAULT_MATERIAL,
  createId,
  type SceneDocument,
  type SceneNode,
} from '../types/scene';
import { buildThreeObject, disposeThreeObject } from './meshBuilder';

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function safeFilename(name: string, ext: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return `${slug || 'nicefox_scene'}.${ext}`;
}

export function exportSceneToJson(doc: SceneDocument): string {
  const filename = safeFilename(doc.name, 'json');
  const blob = new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' });
  downloadBlob(blob, filename);
  return filename;
}

export async function exportNodesToGlb(
  nodes: SceneNode[],
  filenameBase: string,
  importedCache?: Map<string, THREE.Object3D>
): Promise<string> {
  const root = new THREE.Group();
  root.name = filenameBase;
  for (const node of nodes) {
    if (!node.visible) continue;
    root.add(buildThreeObject(node, importedCache));
  }

  const exporter = new GLTFExporter();
  const filename = safeFilename(filenameBase, 'glb');

  await new Promise<void>((resolve, reject) => {
    exporter.parse(
      root,
      (result) => {
        if (result instanceof ArrayBuffer) {
          downloadBlob(new Blob([result], { type: 'model/gltf-binary' }), filename);
          resolve();
        } else {
          const text = JSON.stringify(result, null, 2);
          downloadBlob(new Blob([text], { type: 'model/gltf+json' }), filename);
          resolve();
        }
      },
      (err) => reject(err),
      { binary: true }
    );
  });

  disposeThreeObject(root);
  return filename;
}

export function exportNodesToObj(
  nodes: SceneNode[],
  filenameBase: string,
  importedCache?: Map<string, THREE.Object3D>
): string {
  const root = new THREE.Group();
  for (const node of nodes) {
    if (!node.visible) continue;
    root.add(buildThreeObject(node, importedCache));
  }
  const exporter = new OBJExporter();
  const objText = exporter.parse(root);
  const filename = safeFilename(filenameBase, 'obj');
  downloadBlob(new Blob([objText], { type: 'text/plain;charset=utf-8' }), filename);
  disposeThreeObject(root);
  return filename;
}

export async function parseGlbArrayBuffer(
  buffer: ArrayBuffer,
  fileName: string,
  overrideNode?: SceneNode
): Promise<{ node: SceneNode; object: THREE.Object3D }> {
  const loader = new GLTFLoader();
  const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
    loader.parse(buffer, '', resolve, reject);
  });

  const model = gltf.scene;
  // Normalize large/tiny models to a pleasant ~2 unit height and sit on ground
  const box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxDim = Math.max(size.x, size.y, size.z, 0.001);
  const autoScale = maxDim > 6 || maxDim < 0.4 ? 2.2 / maxDim : 1;
  model.scale.multiplyScalar(autoScale);
  model.position.set(-center.x * autoScale, -box.min.y * autoScale, -center.z * autoScale);

  const wrapper = new THREE.Group();
  wrapper.add(model);

  const node: SceneNode = overrideNode ?? {
    id: createId('glb'),
    name: fileName.replace(/\.(glb|gltf)$/i, ''),
    kind: 'imported-glb',
    category: 'imported',
    tag: 'Imported',
    externalFileName: fileName,
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    visible: true,
    material: { ...DEFAULT_MATERIAL, color: '#ffffff' },
    behavior: { ...DEFAULT_BEHAVIOR },
  };

  wrapper.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;
      child.userData = { ...child.userData, nodeId: node.id };
    }
  });

  return { node, object: wrapper };
}

export async function importSceneJsonFile(file: File): Promise<SceneDocument> {
  const text = await file.text();
  const parsed = JSON.parse(text) as SceneDocument;
  if (!parsed || !Array.isArray(parsed.objects) || !parsed.environment) {
    throw new Error('File JSON tidak sesuai format proyek NiceFox 3D Studio.');
  }
  return parsed;
}
