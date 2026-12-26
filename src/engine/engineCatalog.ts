import type { PrimitiveKind, SceneNode } from '../types/scene';

export type EngineCategory = 'web' | 'game-engine' | 'dcc';
export type EngineSortKey = 'lightest' | 'visual' | 'ease' | 'webxr' | 'name';

export interface EngineProfile {
  id: string;
  name: string;
  shortName: string;
  category: EngineCategory;
  tagline: string;
  runtime: string;
  /** Approximate gzipped web runtime size in KB (0 or high for native engines) */
  bundleSizeKb: number;
  /** 1–100: higher = lighter / faster to render on low-end devices */
  lightnessScore: number;
  /** 1–100: visual fidelity & shader/lighting capability */
  visualScore: number;
  /** 1–100: beginner friendliness */
  easeScore: number;
  /** 1–100: VR / AR / WebXR readiness */
  webxrScore: number;
  recommendedExport: 'glb' | 'obj' | 'json';
  accent: string;
  bestFor: string[];
  description: string;
}

export const ENGINE_CATALOG: EngineProfile[] = [
  {
    id: 'threejs',
    name: 'Three.js',
    shortName: 'Three.js',
    category: 'web',
    tagline: 'Standar emas 3D web — ringan, fleksibel, ekosistem besar',
    runtime: 'WebGL2 / WebGPU',
    bundleSizeKb: 165,
    lightnessScore: 90,
    visualScore: 90,
    easeScore: 80,
    webxrScore: 88,
    recommendedExport: 'glb',
    accent: '#f97316',
    bestFor: ['Web 3D', 'Editor', 'Visualisasi Produk'],
    description:
      'Engine aktif saat ini di viewport NiceFox 3D Studio. Cocok untuk aplikasi desain 3D, konfigurator produk, dan game web ringan.',
  },
  {
    id: 'babylonjs',
    name: 'Babylon.js',
    shortName: 'Babylon',
    category: 'web',
    tagline: 'Game engine web lengkap dengan PBR, physics & editor',
    runtime: 'WebGL2 / WebGPU',
    bundleSizeKb: 420,
    lightnessScore: 68,
    visualScore: 95,
    easeScore: 76,
    webxrScore: 96,
    recommendedExport: 'glb',
    accent: '#a855f7',
    bestFor: ['Game Web 3D', 'WebXR', 'PBR Realistis'],
    description:
      'Menyediakan rendering PBR kelas atas, Bayangan dinamis, particle system, dan dukungan WebXR yang sangat matang.',
  },
  {
    id: 'playcanvas',
    name: 'PlayCanvas',
    shortName: 'PlayCanvas',
    category: 'web',
    tagline: 'Engine game web ultra-ringan & sangat cepat di mobile',
    runtime: 'WebGL2 / WebGPU',
    bundleSizeKb: 145,
    lightnessScore: 94,
    visualScore: 86,
    easeScore: 74,
    webxrScore: 84,
    recommendedExport: 'glb',
    accent: '#ef4444',
    bestFor: ['Game Mobile Web', 'Performa Tinggi', 'Multiplayer'],
    description:
      'Salah satu engine 3D web teringan dan tercepat untuk smartphone, sangat cocok untuk game HTML5 dan iklan interaktif.',
  },
  {
    id: 'r3f',
    name: 'React Three Fiber',
    shortName: 'R3F',
    category: 'web',
    tagline: 'Three.js deklaratif untuk aplikasi React modern',
    runtime: 'WebGL2 / WebGPU',
    bundleSizeKb: 210,
    lightnessScore: 82,
    visualScore: 90,
    easeScore: 86,
    webxrScore: 82,
    recommendedExport: 'glb',
    accent: '#38bdf8',
    bestFor: ['Web App React', 'UI 3D', 'Portofolio'],
    description:
      'Memungkinkan membangun scene 3D seperti komponen React dengan ekosistem drei, postprocessing, dan physics siap pakai.',
  },
  {
    id: 'aframe',
    name: 'A-Frame (WebXR)',
    shortName: 'A-Frame',
    category: 'web',
    tagline: 'Termudah untuk VR / AR berbasis HTML tags',
    runtime: 'WebXR / WebGL',
    bundleSizeKb: 280,
    lightnessScore: 78,
    visualScore: 72,
    easeScore: 96,
    webxrScore: 98,
    recommendedExport: 'glb',
    accent: '#ec4899',
    bestFor: ['VR / AR', 'Prototipe Cepat', 'Edukasi'],
    description:
      'Dibangun di atas Three.js dengan sintaks HTML deklaratif sehingga sangat ramah pemula untuk pengalaman VR & AR.',
  },
  {
    id: 'model-viewer',
    name: 'Google Model-Viewer',
    shortName: 'Model-Viewer',
    category: 'web',
    tagline: 'Penampil 3D & AR super ringan untuk website & e-commerce',
    runtime: 'Web Component',
    bundleSizeKb: 95,
    lightnessScore: 98,
    visualScore: 82,
    easeScore: 98,
    webxrScore: 92,
    recommendedExport: 'glb',
    accent: '#22c55e',
    bestFor: ['Showcase', 'AR Mobile', 'Super Ringan'],
    description:
      'Ukuran paling kecil untuk menampilkan file .glb hasil desain kamu di website atau AR HP hanya dengan satu tag HTML.',
  },
  {
    id: 'godot',
    name: 'Godot Engine 4',
    shortName: 'Godot 4',
    category: 'game-engine',
    tagline: 'Game engine open-source dengan node hierarchy rapi',
    runtime: 'Vulkan / OpenGL / Web',
    bundleSizeKb: 18500,
    lightnessScore: 60,
    visualScore: 88,
    easeScore: 85,
    webxrScore: 76,
    recommendedExport: 'glb',
    accent: '#60a5fa',
    bestFor: ['Game Indie', 'Desktop & Mobile', 'Open-Source'],
    description:
      'Mendukung import file .glb langsung dengan struktur hierarki node & material yang sangat cocok untuk workflow studio ini.',
  },
  {
    id: 'unity',
    name: 'Unity Engine',
    shortName: 'Unity',
    category: 'game-engine',
    tagline: 'Standar industri untuk game mobile, PC & VR',
    runtime: 'DirectX / Metal / WebGL',
    bundleSizeKb: 24000,
    lightnessScore: 52,
    visualScore: 94,
    easeScore: 75,
    webxrScore: 90,
    recommendedExport: 'glb',
    accent: '#cbd5e1',
    bestFor: ['Game Mobile', 'VR/AR', 'Produksi Tim'],
    description:
      'Export scene atau objek ke .glb (atau .obj) lalu import ke Unity menggunakan glTFast untuk menjaga material & skala.',
  },
  {
    id: 'unreal',
    name: 'Unreal Engine 5',
    shortName: 'Unreal 5',
    category: 'game-engine',
    tagline: 'Kualitas visual fotorealistis maksimal (Lumen & Nanite)',
    runtime: 'DirectX 12 / Vulkan',
    bundleSizeKb: 45000,
    lightnessScore: 30,
    visualScore: 100,
    easeScore: 55,
    webxrScore: 85,
    recommendedExport: 'glb',
    accent: '#818cf8',
    bestFor: ['Visual AAA', 'Sinematik', 'Arsitektur'],
    description:
      'Pilihan terbaik jika prioritas utama adalah tampilan visual fotorealistis dengan pencahayaan sinematik kelas film.',
  },
  {
    id: 'blender',
    name: 'Blender (DCC)',
    shortName: 'Blender',
    category: 'dcc',
    tagline: 'Lanjutkan sculpting, rigging & rendering Cycles',
    runtime: 'Desktop (OpenGL / Vulkan)',
    bundleSizeKb: 0,
    lightnessScore: 65,
    visualScore: 98,
    easeScore: 68,
    webxrScore: 40,
    recommendedExport: 'obj',
    accent: '#fb923c',
    bestFor: ['Sculpting', 'Rigging', 'Render Animasi'],
    description:
      'Cocok untuk tahap finishing model: export .glb atau .obj dari sini lalu buka di Blender untuk sculpting, UV, atau animasi.',
  },
];

export const ENGINE_SORT_OPTIONS: Array<{ id: EngineSortKey; label: string }> = [
  { id: 'lightest', label: 'Paling Ringan (Render & Ukuran)' },
  { id: 'visual', label: 'Tampilan Terbaik (Visual)' },
  { id: 'ease', label: 'Paling Mudah Dipakai' },
  { id: 'webxr', label: 'Dukungan VR / WebXR' },
  { id: 'name', label: 'Nama (A–Z)' },
];

export function sortEngines(list: EngineProfile[], sortBy: EngineSortKey): EngineProfile[] {
  const copy = [...list];
  switch (sortBy) {
    case 'lightest':
      return copy.sort((a, b) => b.lightnessScore - a.lightnessScore || a.bundleSizeKb - b.bundleSizeKb);
    case 'visual':
      return copy.sort((a, b) => b.visualScore - a.visualScore);
    case 'ease':
      return copy.sort((a, b) => b.easeScore - a.easeScore);
    case 'webxr':
      return copy.sort((a, b) => b.webxrScore - a.webxrScore);
    case 'name':
      return copy.sort((a, b) => a.name.localeCompare(b.name));
    default:
      return copy;
  }
}

export function getEngineById(id?: string): EngineProfile {
  return ENGINE_CATALOG.find((e) => e.id === id) ?? ENGINE_CATALOG[0];
}

export function formatRuntimeSize(kb: number): string {
  if (kb === 0) return 'Desktop App';
  if (kb < 1000) return `~${kb} KB`;
  return `~${(kb / 1000).toFixed(1)} MB`;
}

const PRIMITIVE_TRIS: Record<PrimitiveKind, number> = {
  box: 12,
  plane: 2,
  sphere: 864,
  cylinder: 80,
  cone: 40,
  torus: 1152,
  capsule: 512,
  dodecahedron: 36,
  octahedron: 8,
  icosahedron: 20,
};

export function estimateNodeTriangles(node: SceneNode): number {
  if (node.kind === 'primitive') {
    return PRIMITIVE_TRIS[node.primitive ?? 'box'] ?? 12;
  }
  if (node.kind === 'imported-glb') {
    return 2500; // heuristic estimate for imported meshes
  }
  if (node.parts && node.parts.length > 0) {
    return node.parts.reduce((sum, p) => sum + (PRIMITIVE_TRIS[p.primitive] ?? 12), 0);
  }
  return 0;
}
