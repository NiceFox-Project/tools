import * as THREE from 'three';
import type { MaterialProps, PrimitiveKind, SceneNode, ScenePart } from '../types/scene';

const DEG2RAD = Math.PI / 180;

export function createGeometry(primitive: PrimitiveKind, args?: number[]): THREE.BufferGeometry {
  switch (primitive) {
    case 'box':
      return new THREE.BoxGeometry(args?.[0] ?? 1, args?.[1] ?? 1, args?.[2] ?? 1);
    case 'sphere':
      return new THREE.SphereGeometry(args?.[0] ?? 0.5, args?.[1] ?? 24, args?.[2] ?? 18);
    case 'cylinder':
      return new THREE.CylinderGeometry(
        args?.[0] ?? 0.5,
        args?.[1] ?? args?.[0] ?? 0.5,
        args?.[2] ?? 1,
        args?.[3] ?? 20
      );
    case 'cone':
      return new THREE.ConeGeometry(args?.[0] ?? 0.5, args?.[1] ?? 1, args?.[0] === 4 ? 4 : 20);
    case 'torus':
      return new THREE.TorusGeometry(0.42, 0.16, 16, 36);
    case 'plane':
      return new THREE.PlaneGeometry(1, 1);
    case 'capsule':
      return new THREE.CapsuleGeometry(0.45, 0.8, 8, 16);
    case 'dodecahedron':
      return new THREE.DodecahedronGeometry(0.55, 0);
    case 'octahedron':
      return new THREE.OctahedronGeometry(0.55, 0);
    case 'icosahedron':
      return new THREE.IcosahedronGeometry(0.55, 0);
    default:
      return new THREE.BoxGeometry(1, 1, 1);
  }
}

export function applyMaterialProps(mat: THREE.MeshStandardMaterial, props: MaterialProps): void {
  mat.color.set(props.color);
  mat.metalness = props.metalness;
  mat.roughness = props.roughness;
  mat.emissive.set(props.emissive || '#000000');
  mat.emissiveIntensity = props.emissiveIntensity;
  mat.wireframe = props.wireframe;
  mat.flatShading = Boolean(props.flatShading);
  mat.transparent = props.opacity < 0.999;
  mat.opacity = props.opacity;
  mat.needsUpdate = true;
}

export function createStandardMaterial(props: MaterialProps): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color: props.color,
    metalness: props.metalness,
    roughness: props.roughness,
    emissive: props.emissive || '#000000',
    emissiveIntensity: props.emissiveIntensity,
    wireframe: props.wireframe,
    flatShading: Boolean(props.flatShading),
    transparent: props.opacity < 0.999,
    opacity: props.opacity,
    side: THREE.DoubleSide,
  });
  return mat;
}

function buildPartMesh(part: ScenePart, nodeId: string): THREE.Mesh {
  const geo = createGeometry(part.primitive, part.args);
  const mat = createStandardMaterial(part.material);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = part.name;
  mesh.position.set(part.position[0], part.position[1], part.position[2]);
  mesh.rotation.set(part.rotation[0] * DEG2RAD, part.rotation[1] * DEG2RAD, part.rotation[2] * DEG2RAD);
  mesh.scale.set(part.scale[0], part.scale[1], part.scale[2]);
  mesh.visible = part.visible;
  mesh.castShadow = part.material.castShadow;
  mesh.receiveShadow = part.material.receiveShadow;
  mesh.userData = { nodeId, partId: part.id };
  return mesh;
}

export function buildThreeObject(
  node: SceneNode,
  importedCache?: Map<string, THREE.Object3D>
): THREE.Object3D {
  let obj: THREE.Object3D;

  if (node.kind === 'primitive') {
    const geo = createGeometry(node.primitive ?? 'box', node.primitiveArgs);
    const mat = createStandardMaterial(node.material);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = node.material.castShadow;
    mesh.receiveShadow = node.material.receiveShadow;
    obj = mesh;
  } else if (node.kind === 'imported-glb' && importedCache?.has(node.id)) {
    const clone = importedCache.get(node.id)!.clone(true);
    clone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = node.material.castShadow;
        child.receiveShadow = node.material.receiveShadow;
        child.userData = { ...child.userData, nodeId: node.id };
      }
    });
    obj = clone;
  } else {
    const group = new THREE.Group();
    if (node.parts && node.parts.length > 0) {
      for (const p of node.parts) {
        group.add(buildPartMesh(p, node.id));
      }
    } else {
      // Fallback visual placeholder for imported GLB missing in memory after reload
      const placeholder = new THREE.Mesh(
        new THREE.BoxGeometry(1, 1, 1),
        createStandardMaterial({ ...node.material, color: '#64748b', wireframe: true })
      );
      placeholder.userData = { nodeId: node.id };
      group.add(placeholder);
    }
    obj = group;
  }

  obj.name = node.name;
  obj.position.set(node.position[0], node.position[1], node.position[2]);
  obj.rotation.set(node.rotation[0] * DEG2RAD, node.rotation[1] * DEG2RAD, node.rotation[2] * DEG2RAD);
  obj.scale.set(node.scale[0], node.scale[1], node.scale[2]);
  obj.visible = node.visible;
  obj.userData = { ...obj.userData, nodeId: node.id };
  return obj;
}

export function disposeThreeObject(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.geometry?.dispose();
      if (Array.isArray(child.material)) {
        child.material.forEach((m) => m.dispose());
      } else {
        child.material?.dispose();
      }
    }
  });
}

export function computeGroundOffsetY(obj: THREE.Object3D): number {
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  if (!isFinite(box.min.y)) return 0;
  return obj.position.y - box.min.y;
}
