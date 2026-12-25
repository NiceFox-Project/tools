import {
  DEFAULT_BEHAVIOR,
  DEFAULT_MATERIAL,
  createId,
  type AiStyle,
  type MaterialProps,
  type PrimitiveKind,
  type SceneDocument,
  type SceneNode,
  type ScenePart,
  DEFAULT_ENVIRONMENT,
} from '../types/scene';

function mat(color: string, overrides: Partial<MaterialProps> = {}): MaterialProps {
  return {
    ...DEFAULT_MATERIAL,
    color,
    ...overrides,
  };
}

function part(
  name: string,
  primitive: PrimitiveKind,
  position: [number, number, number],
  scale: [number, number, number],
  material: MaterialProps,
  rotation: [number, number, number] = [0, 0, 0],
  args?: number[]
): ScenePart {
  return {
    id: createId('part'),
    name,
    primitive,
    args,
    position,
    rotation,
    scale,
    material,
    visible: true,
  };
}

function styleFlags(style: AiStyle): { flatShading: boolean; roughness: number; blocky: boolean } {
  switch (style) {
    case 'low-poly':
      return { flatShading: true, roughness: 0.78, blocky: false };
    case 'blocky':
      return { flatShading: true, roughness: 0.65, blocky: true };
    case 'realistic':
      return { flatShading: false, roughness: 0.48, blocky: false };
    case 'stylized':
    default:
      return { flatShading: false, roughness: 0.58, blocky: false };
  }
}

export function createPrimitiveNode(
  primitive: PrimitiveKind,
  position: [number, number, number] = [0, 0.5, 0],
  customName?: string,
  color = '#f97316'
): SceneNode {
  const defaultNames: Record<PrimitiveKind, string> = {
    box: 'Kotak (Cube)',
    sphere: 'Bola (Sphere)',
    cylinder: 'Silinder',
    cone: 'Kerucut (Cone)',
    torus: 'Donat (Torus)',
    plane: 'Bidang (Plane)',
    capsule: 'Kapsul',
    dodecahedron: 'Kristal Dodeca',
    octahedron: 'Oktahedron',
    icosahedron: 'Ikosahedron',
  };

  const rotation: [number, number, number] = primitive === 'plane' ? [-90, 0, 0] : [0, 0, 0];
  const scale: [number, number, number] = primitive === 'plane' ? [4, 4, 1] : [1, 1, 1];
  const adjustedPos: [number, number, number] =
    primitive === 'plane' ? [position[0], 0.02, position[2]] : position;

  return {
    id: createId('obj'),
    name: customName ?? defaultNames[primitive],
    kind: 'primitive',
    category: 'primitive',
    tag: 'Prop',
    primitive,
    position: adjustedPos,
    rotation,
    scale,
    visible: true,
    material: mat(color),
    behavior: { ...DEFAULT_BEHAVIOR },
  };
}

export function buildHumanoid(
  position: [number, number, number] = [0, 0, 0],
  options: { name?: string; primaryColor?: string; style?: AiStyle; category?: 'ai' | 'preset' } = {}
): SceneNode {
  const style = options.style ?? 'stylized';
  const sf = styleFlags(style);
  const shirt = options.primaryColor ?? '#3b82f6';
  const skin = '#f1c29b';
  const pants = '#1e293b';
  const hair = '#2d1e15';
  const shoes = '#0f172a';
  const headPrim: PrimitiveKind = sf.blocky ? 'box' : 'sphere';
  const limbPrim: PrimitiveKind = sf.blocky ? 'box' : 'capsule';

  const parts: ScenePart[] = [
    part('Kepala', headPrim, [0, 1.62, 0], sf.blocky ? [0.42, 0.42, 0.42] : [0.23, 0.25, 0.23], mat(skin, { flatShading: sf.flatShading, roughness: sf.roughness })),
    part('Rambut', sf.blocky ? 'box' : 'sphere', [0, 1.72, -0.02], sf.blocky ? [0.44, 0.22, 0.44] : [0.24, 0.18, 0.24], mat(hair, { flatShading: sf.flatShading, roughness: 0.85 })),
    part('Mata Kiri', 'sphere', [-0.08, 1.64, 0.2], [0.032, 0.032, 0.02], mat('#111827', { roughness: 0.2 })),
    part('Mata Kanan', 'sphere', [0.08, 1.64, 0.2], [0.032, 0.032, 0.02], mat('#111827', { roughness: 0.2 })),
    part('Leher', 'cylinder', [0, 1.38, 0], [0.09, 0.14, 0.09], mat(skin, { flatShading: sf.flatShading })),
    part('Badan (Torso)', 'box', [0, 1.07, 0], [0.52, 0.56, 0.26], mat(shirt, { flatShading: sf.flatShading, roughness: sf.roughness })),
    part('Pinggang', 'box', [0, 0.74, 0], [0.46, 0.16, 0.24], mat(pants, { flatShading: sf.flatShading })),
    part('Lengan Kiri', limbPrim, [-0.36, 1.06, 0], sf.blocky ? [0.16, 0.54, 0.16] : [0.09, 0.36, 0.09], mat(shirt, { flatShading: sf.flatShading, roughness: sf.roughness }), [0, 0, 8]),
    part('Tangan Kiri', 'sphere', [-0.41, 0.76, 0], [0.075, 0.085, 0.075], mat(skin, { flatShading: sf.flatShading })),
    part('Lengan Kanan', limbPrim, [0.36, 1.06, 0], sf.blocky ? [0.16, 0.54, 0.16] : [0.09, 0.36, 0.09], mat(shirt, { flatShading: sf.flatShading, roughness: sf.roughness }), [0, 0, -8]),
    part('Tangan Kanan', 'sphere', [0.41, 0.76, 0], [0.075, 0.085, 0.075], mat(skin, { flatShading: sf.flatShading })),
    part('Kaki Kiri', limbPrim, [-0.14, 0.42, 0], sf.blocky ? [0.19, 0.58, 0.19] : [0.105, 0.42, 0.105], mat(pants, { flatShading: sf.flatShading })),
    part('Sepatu Kiri', 'box', [-0.14, 0.06, 0.05], [0.18, 0.12, 0.28], mat(shoes, { roughness: 0.5 })),
    part('Kaki Kanan', limbPrim, [0.14, 0.42, 0], sf.blocky ? [0.19, 0.58, 0.19] : [0.105, 0.42, 0.105], mat(pants, { flatShading: sf.flatShading })),
    part('Sepatu Kanan', 'box', [0.14, 0.06, 0.05], [0.18, 0.12, 0.28], mat(shoes, { roughness: 0.5 })),
  ];

  return {
    id: createId('obj'),
    name: options.name ?? 'Karakter Manusia',
    kind: 'group',
    category: options.category ?? 'preset',
    tag: 'Player',
    parts,
    position,
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    visible: true,
    material: mat(shirt, { flatShading: sf.flatShading, roughness: sf.roughness }),
    behavior: { ...DEFAULT_BEHAVIOR, role: 'player', speed: 4.5, jumpForce: 6.5 },
  };
}

export function buildRobot(
  position: [number, number, number] = [0, 0, 0],
  options: { name?: string; primaryColor?: string; style?: AiStyle; category?: 'ai' | 'preset' } = {}
): SceneNode {
  const style = options.style ?? 'stylized';
  const sf = styleFlags(style);
  const armor = options.primaryColor ?? '#f97316';
  const frame = '#334155';
  const visor = '#38bdf8';

  const parts: ScenePart[] = [
    part('Kepala Robot', 'box', [0, 1.66, 0], [0.46, 0.36, 0.4], mat(armor, { metalness: 0.55, roughness: 0.32, flatShading: sf.flatShading })),
    part('Visor LED', 'box', [0, 1.67, 0.21], [0.34, 0.11, 0.04], mat(visor, { emissive: visor, emissiveIntensity: 1.4, roughness: 0.15 })),
    part('Antena', 'cylinder', [0.16, 1.96, 0], [0.025, 0.24, 0.025], mat('#94a3b8', { metalness: 0.8, roughness: 0.25 })),
    part('Lampu Antena', 'sphere', [0.16, 2.09, 0], [0.055, 0.055, 0.055], mat('#ef4444', { emissive: '#ef4444', emissiveIntensity: 1.6 })),
    part('Badan Mech', 'box', [0, 1.12, 0], [0.68, 0.64, 0.42], mat(armor, { metalness: 0.55, roughness: 0.35, flatShading: sf.flatShading })),
    part('Inti Energi', 'cylinder', [0, 1.18, 0.22], [0.12, 0.05, 0.12], mat(visor, { emissive: visor, emissiveIntensity: 1.7 }), [90, 0, 0]),
    part('Bahu Kiri', 'sphere', [-0.46, 1.32, 0], [0.16, 0.16, 0.16], mat(frame, { metalness: 0.7, roughness: 0.35 })),
    part('Lengan Kiri', 'box', [-0.48, 0.96, 0], [0.18, 0.54, 0.18], mat(armor, { metalness: 0.5, roughness: 0.35 })),
    part('Bahu Kanan', 'sphere', [0.46, 1.32, 0], [0.16, 0.16, 0.16], mat(frame, { metalness: 0.7, roughness: 0.35 })),
    part('Lengan Kanan', 'box', [0.48, 0.96, 0], [0.18, 0.54, 0.18], mat(armor, { metalness: 0.5, roughness: 0.35 })),
    part('Pinggang', 'box', [0, 0.72, 0], [0.48, 0.18, 0.3], mat(frame, { metalness: 0.75, roughness: 0.35 })),
    part('Kaki Kiri', 'box', [-0.2, 0.38, 0], [0.22, 0.58, 0.24], mat(frame, { metalness: 0.65, roughness: 0.4 })),
    part('Telapak Kiri', 'box', [-0.2, 0.07, 0.06], [0.25, 0.14, 0.36], mat(armor, { metalness: 0.5, roughness: 0.35 })),
    part('Kaki Kanan', 'box', [0.2, 0.38, 0], [0.22, 0.58, 0.24], mat(frame, { metalness: 0.65, roughness: 0.4 })),
    part('Telapak Kanan', 'box', [0.2, 0.07, 0.06], [0.25, 0.14, 0.36], mat(armor, { metalness: 0.5, roughness: 0.35 })),
  ];

  return {
    id: createId('obj'),
    name: options.name ?? 'Robot Tempur',
    kind: 'group',
    category: options.category ?? 'preset',
    tag: 'NPC',
    parts,
    position,
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    visible: true,
    material: mat(armor, { metalness: 0.55, roughness: 0.35 }),
    behavior: { ...DEFAULT_BEHAVIOR, role: 'static' },
  };
}

export function buildPineTree(
  position: [number, number, number] = [0, 0, 0],
  options: { name?: string; primaryColor?: string; style?: AiStyle; category?: 'ai' | 'preset' } = {}
): SceneNode {
  const style = options.style ?? 'low-poly';
  const sf = styleFlags(style);
  const foliage = options.primaryColor ?? '#22c55e';
  const foliagePrim: PrimitiveKind = sf.blocky ? 'box' : 'cone';

  const parts: ScenePart[] = [
    part('Batang', 'cylinder', [0, 0.75, 0], [0.22, 1.5, 0.22], mat('#7c4a2d', { flatShading: sf.flatShading, roughness: 0.9 })),
    part('Daun Bawah', foliagePrim, [0, 1.65, 0], sf.blocky ? [1.7, 0.7, 1.7] : [1.05, 1.35, 1.05], mat(foliage, { flatShading: true, roughness: 0.8 })),
    part('Daun Tengah', foliagePrim, [0, 2.45, 0], sf.blocky ? [1.25, 0.65, 1.25] : [0.8, 1.2, 0.8], mat(foliage, { flatShading: true, roughness: 0.8 })),
    part('Daun Puncak', foliagePrim, [0, 3.15, 0], sf.blocky ? [0.75, 0.6, 0.75] : [0.52, 0.95, 0.52], mat(foliage, { flatShading: true, roughness: 0.8 })),
  ];

  return {
    id: createId('obj'),
    name: options.name ?? 'Pohon Cemara',
    kind: 'group',
    category: options.category ?? 'preset',
    tag: 'Environment',
    parts,
    position,
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    visible: true,
    material: mat(foliage, { flatShading: true }),
    behavior: { ...DEFAULT_BEHAVIOR },
  };
}

export function buildHouse(
  position: [number, number, number] = [0, 0, 0],
  options: { name?: string; primaryColor?: string; style?: AiStyle; category?: 'ai' | 'preset' } = {}
): SceneNode {
  const style = options.style ?? 'stylized';
  const sf = styleFlags(style);
  const roof = options.primaryColor ?? '#dc2626';

  const parts: ScenePart[] = [
    part('Fondasi', 'box', [0, 0.12, 0], [2.8, 0.24, 2.4], mat('#64748b', { roughness: 0.9 })),
    part('Dinding Utama', 'box', [0, 1.05, 0], [2.5, 1.65, 2.1], mat('#f1e8d6', { flatShading: sf.flatShading, roughness: 0.85 })),
    part('Atap', 'cone', [0, 2.45, 0], [2.15, 1.35, 2.15], mat(roof, { flatShading: true, roughness: 0.75 }), [0, 45, 0], [4]),
    part('Pintu', 'box', [0, 0.68, 1.06], [0.55, 0.95, 0.08], mat('#78350f', { roughness: 0.8 })),
    part('Jendela Kiri', 'box', [-0.72, 1.15, 1.06], [0.46, 0.46, 0.07], mat('#fde047', { emissive: '#facc15', emissiveIntensity: 0.45, roughness: 0.2 })),
    part('Jendela Kanan', 'box', [0.72, 1.15, 1.06], [0.46, 0.46, 0.07], mat('#fde047', { emissive: '#facc15', emissiveIntensity: 0.45, roughness: 0.2 })),
    part('Cerobong', 'box', [0.72, 2.65, -0.45], [0.34, 0.85, 0.34], mat('#475569', { roughness: 0.85 })),
  ];

  return {
    id: createId('obj'),
    name: options.name ?? 'Rumah Kayu',
    kind: 'group',
    category: options.category ?? 'preset',
    tag: 'Building',
    parts,
    position,
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    visible: true,
    material: mat(roof),
    behavior: { ...DEFAULT_BEHAVIOR },
  };
}

export function buildCar(
  position: [number, number, number] = [0, 0, 0],
  options: { name?: string; primaryColor?: string; style?: AiStyle; category?: 'ai' | 'preset' } = {}
): SceneNode {
  const body = options.primaryColor ?? '#ef4444';
  const tireMat = mat('#111827', { roughness: 0.9 });
  const rimMat = mat('#cbd5e1', { metalness: 0.85, roughness: 0.2 });

  const parts: ScenePart[] = [
    part('Bodi Bawah', 'box', [0, 0.5, 0], [1.45, 0.46, 2.9], mat(body, { metalness: 0.45, roughness: 0.28 })),
    part('Kabin Atas', 'box', [0, 0.92, -0.15], [1.26, 0.42, 1.45], mat(body, { metalness: 0.45, roughness: 0.28 })),
    part('Kaca Depan', 'box', [0, 0.92, 0.58], [1.14, 0.3, 0.08], mat('#38bdf8', { metalness: 0.2, roughness: 0.1, opacity: 0.78 })),
    part('Kaca Belakang', 'box', [0, 0.92, -0.88], [1.14, 0.3, 0.08], mat('#38bdf8', { metalness: 0.2, roughness: 0.1, opacity: 0.78 })),
    part('Lampu Depan Kiri', 'box', [-0.46, 0.52, 1.46], [0.28, 0.14, 0.05], mat('#fef08a', { emissive: '#fde047', emissiveIntensity: 1.3 })),
    part('Lampu Depan Kanan', 'box', [0.46, 0.52, 1.46], [0.28, 0.14, 0.05], mat('#fef08a', { emissive: '#fde047', emissiveIntensity: 1.3 })),
    part('Lampu Belakang Kiri', 'box', [-0.46, 0.52, -1.46], [0.28, 0.12, 0.05], mat('#f87171', { emissive: '#ef4444', emissiveIntensity: 1.2 })),
    part('Lampu Belakang Kanan', 'box', [0.46, 0.52, -1.46], [0.28, 0.12, 0.05], mat('#f87171', { emissive: '#ef4444', emissiveIntensity: 1.2 })),
    part('Roda Depan Kiri', 'cylinder', [-0.78, 0.28, 0.88], [0.28, 0.24, 0.28], tireMat, [0, 0, 90]),
    part('Roda Depan Kanan', 'cylinder', [0.78, 0.28, 0.88], [0.28, 0.24, 0.28], tireMat, [0, 0, 90]),
    part('Roda Belakang Kiri', 'cylinder', [-0.78, 0.28, -0.88], [0.28, 0.24, 0.28], tireMat, [0, 0, 90]),
    part('Roda Belakang Kanan', 'cylinder', [0.78, 0.28, -0.88], [0.28, 0.24, 0.28], tireMat, [0, 0, 90]),
    part('Velg DK', 'cylinder', [-0.91, 0.28, 0.88], [0.14, 0.04, 0.14], rimMat, [0, 0, 90]),
    part('Velg DKa', 'cylinder', [0.91, 0.28, 0.88], [0.14, 0.04, 0.14], rimMat, [0, 0, 90]),
    part('Velg BK', 'cylinder', [-0.91, 0.28, -0.88], [0.14, 0.04, 0.14], rimMat, [0, 0, 90]),
    part('Velg BKa', 'cylinder', [0.91, 0.28, -0.88], [0.14, 0.04, 0.14], rimMat, [0, 0, 90]),
  ];

  return {
    id: createId('obj'),
    name: options.name ?? 'Mobil Sport',
    kind: 'group',
    category: options.category ?? 'preset',
    tag: 'Vehicle',
    parts,
    position,
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    visible: true,
    material: mat(body, { metalness: 0.45, roughness: 0.28 }),
    behavior: { ...DEFAULT_BEHAVIOR, role: 'patrol', speed: 2.2, range: 3.5 },
  };
}

export function buildSword(
  position: [number, number, number] = [0, 0, 0],
  options: { name?: string; primaryColor?: string; style?: AiStyle; category?: 'ai' | 'preset' } = {}
): SceneNode {
  const glow = options.primaryColor ?? '#38bdf8';
  const parts: ScenePart[] = [
    part('Bilah Pedang', 'box', [0, 1.35, 0], [0.16, 1.45, 0.05], mat('#e2e8f0', { metalness: 0.9, roughness: 0.18, emissive: glow, emissiveIntensity: 0.2 })),
    part('Ujung Pedang', 'cone', [0, 2.2, 0], [0.11, 0.28, 0.05], mat('#e2e8f0', { metalness: 0.9, roughness: 0.18 }), [0, 45, 0], [4]),
    part('Pelindung (Guard)', 'box', [0, 0.6, 0], [0.58, 0.09, 0.14], mat('#eab308', { metalness: 0.85, roughness: 0.28 })),
    part('Pegangan', 'cylinder', [0, 0.34, 0], [0.055, 0.44, 0.055], mat('#451a03', { roughness: 0.85 })),
    part('Permata Gagang', 'octahedron', [0, 0.08, 0], [0.09, 0.11, 0.09], mat(glow, { emissive: glow, emissiveIntensity: 1.5, roughness: 0.15 })),
  ];
  return {
    id: createId('obj'),
    name: options.name ?? 'Pedang Fantasi',
    kind: 'group',
    category: options.category ?? 'preset',
    tag: 'Weapon',
    parts,
    position,
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    visible: true,
    material: mat(glow),
    behavior: { ...DEFAULT_BEHAVIOR, role: 'spin', speed: 1.2 },
  };
}

export function buildCrystal(
  position: [number, number, number] = [0, 0, 0],
  options: { name?: string; primaryColor?: string; style?: AiStyle; category?: 'ai' | 'preset' } = {}
): SceneNode {
  const color = options.primaryColor ?? '#a855f7';
  const crystalMat = mat(color, {
    metalness: 0.15,
    roughness: 0.12,
    emissive: color,
    emissiveIntensity: 0.65,
    opacity: 0.88,
    flatShading: true,
  });

  const parts: ScenePart[] = [
    part('Kristal Utama', 'octahedron', [0, 1.05, 0], [0.45, 0.98, 0.45], crystalMat),
    part('Pecahan Kiri', 'octahedron', [-0.42, 0.62, 0.15], [0.22, 0.56, 0.22], crystalMat, [12, 0, 24]),
    part('Pecahan Kanan', 'octahedron', [0.44, 0.55, -0.18], [0.2, 0.5, 0.2], crystalMat, [-10, 0, -28]),
    part('Dasar Batu', 'dodecahedron', [0, 0.16, 0], [0.65, 0.22, 0.65], mat('#334155', { flatShading: true, roughness: 0.9 })),
  ];
  return {
    id: createId('obj'),
    name: options.name ?? 'Kristal Ajaib',
    kind: 'group',
    category: options.category ?? 'preset',
    tag: 'Prop',
    parts,
    position,
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    visible: true,
    material: crystalMat,
    behavior: { ...DEFAULT_BEHAVIOR, role: 'float', speed: 1.8, range: 0.22 },
  };
}

export function buildChair(
  position: [number, number, number] = [0, 0, 0],
  options: { name?: string; primaryColor?: string; style?: AiStyle; category?: 'ai' | 'preset' } = {}
): SceneNode {
  const wood = options.primaryColor ?? '#b45309';
  const parts: ScenePart[] = [
    part('Dudukan', 'box', [0, 0.52, 0], [0.7, 0.08, 0.7], mat(wood, { roughness: 0.75 })),
    part('Sandaran', 'box', [0, 0.96, -0.31], [0.7, 0.8, 0.08], mat(wood, { roughness: 0.75 })),
    part('Kaki DK', 'box', [-0.28, 0.25, 0.28], [0.08, 0.5, 0.08], mat(wood, { roughness: 0.8 })),
    part('Kaki DKa', 'box', [0.28, 0.25, 0.28], [0.08, 0.5, 0.08], mat(wood, { roughness: 0.8 })),
    part('Kaki BK', 'box', [-0.28, 0.25, -0.28], [0.08, 0.5, 0.08], mat(wood, { roughness: 0.8 })),
    part('Kaki BKa', 'box', [0.28, 0.25, -0.28], [0.08, 0.5, 0.08], mat(wood, { roughness: 0.8 })),
  ];
  return {
    id: createId('obj'),
    name: options.name ?? 'Kursi Kayu',
    kind: 'group',
    category: options.category ?? 'preset',
    tag: 'Furniture',
    parts,
    position,
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    visible: true,
    material: mat(wood),
    behavior: { ...DEFAULT_BEHAVIOR },
  };
}

export function buildTable(
  position: [number, number, number] = [0, 0, 0],
  options: { name?: string; primaryColor?: string; style?: AiStyle; category?: 'ai' | 'preset' } = {}
): SceneNode {
  const wood = options.primaryColor ?? '#92400e';
  const parts: ScenePart[] = [
    part('Daun Meja', 'box', [0, 0.82, 0], [1.9, 0.1, 1.15], mat(wood, { roughness: 0.68 })),
    part('Kaki DK', 'box', [-0.82, 0.4, 0.45], [0.1, 0.8, 0.1], mat(wood, { roughness: 0.8 })),
    part('Kaki DKa', 'box', [0.82, 0.4, 0.45], [0.1, 0.8, 0.1], mat(wood, { roughness: 0.8 })),
    part('Kaki BK', 'box', [-0.82, 0.4, -0.45], [0.1, 0.8, 0.1], mat(wood, { roughness: 0.8 })),
    part('Kaki BKa', 'box', [0.82, 0.4, -0.45], [0.1, 0.8, 0.1], mat(wood, { roughness: 0.8 })),
  ];
  return {
    id: createId('obj'),
    name: options.name ?? 'Meja Kayu',
    kind: 'group',
    category: options.category ?? 'preset',
    tag: 'Furniture',
    parts,
    position,
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    visible: true,
    material: mat(wood),
    behavior: { ...DEFAULT_BEHAVIOR },
  };
}

export function buildRocket(
  position: [number, number, number] = [0, 0, 0],
  options: { name?: string; primaryColor?: string; style?: AiStyle; category?: 'ai' | 'preset' } = {}
): SceneNode {
  const accent = options.primaryColor ?? '#ef4444';
  const parts: ScenePart[] = [
    part('Tabung Roket', 'cylinder', [0, 1.35, 0], [0.42, 1.85, 0.42], mat('#f8fafc', { metalness: 0.35, roughness: 0.32 })),
    part('Moncong Atas', 'cone', [0, 2.68, 0], [0.42, 0.85, 0.42], mat(accent, { metalness: 0.35, roughness: 0.3 })),
    part('Jendela Bulat', 'cylinder', [0, 1.65, 0.39], [0.16, 0.08, 0.16], mat('#38bdf8', { emissive: '#0ea5e9', emissiveIntensity: 0.9 }), [90, 0, 0]),
    part('Sirip 1', 'box', [-0.46, 0.65, 0], [0.3, 0.55, 0.08], mat(accent, { roughness: 0.4 }), [0, 0, -18]),
    part('Sirip 2', 'box', [0.46, 0.65, 0], [0.3, 0.55, 0.08], mat(accent, { roughness: 0.4 }), [0, 0, 18]),
    part('Sirip 3', 'box', [0, 0.65, -0.46], [0.08, 0.55, 0.3], mat(accent, { roughness: 0.4 }), [18, 0, 0]),
    part('Nozzle Mesin', 'cylinder', [0, 0.32, 0], [0.28, 0.28, 0.28], mat('#334155', { metalness: 0.8, roughness: 0.35 })),
    part('Api Roket', 'cone', [0, 0.02, 0], [0.22, 0.52, 0.22], mat('#f97316', { emissive: '#f97316', emissiveIntensity: 2.0 }), [180, 0, 0]),
  ];
  return {
    id: createId('obj'),
    name: options.name ?? 'Roket Luar Angkasa',
    kind: 'group',
    category: options.category ?? 'preset',
    tag: 'Vehicle',
    parts,
    position,
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    visible: true,
    material: mat(accent),
    behavior: { ...DEFAULT_BEHAVIOR, role: 'float', speed: 2.4, range: 0.3 },
  };
}

export function buildCrate(
  position: [number, number, number] = [0, 0.5, 0],
  options: { name?: string; primaryColor?: string; category?: 'ai' | 'preset' } = {}
): SceneNode {
  const color = options.primaryColor ?? '#d97706';
  const parts: ScenePart[] = [
    part('Kotak Inti', 'box', [0, 0, 0], [0.92, 0.92, 0.92], mat(color, { roughness: 0.82 })),
    part('Frame Atas', 'box', [0, 0.46, 0], [1.0, 0.1, 1.0], mat('#78350f', { roughness: 0.85 })),
    part('Frame Bawah', 'box', [0, -0.46, 0], [1.0, 0.1, 1.0], mat('#78350f', { roughness: 0.85 })),
    part('Palang Silang', 'box', [0, 0, 0.47], [0.12, 1.05, 0.06], mat('#92400e', { roughness: 0.8 }), [0, 0, 45]),
    part('Palang Silang B', 'box', [0, 0, -0.47], [0.12, 1.05, 0.06], mat('#92400e', { roughness: 0.8 }), [0, 0, -45]),
  ];
  return {
    id: createId('obj'),
    name: options.name ?? 'Peti Kayu (Crate)',
    kind: 'group',
    category: options.category ?? 'preset',
    tag: 'Prop',
    parts,
    position,
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    visible: true,
    material: mat(color),
    behavior: { ...DEFAULT_BEHAVIOR, role: 'physics', bounce: 0.3 },
  };
}

export function buildPet(
  position: [number, number, number] = [0, 0, 0],
  options: { name?: string; primaryColor?: string; style?: AiStyle; category?: 'ai' | 'preset' } = {}
): SceneNode {
  const fur = options.primaryColor ?? '#f97316';
  const parts: ScenePart[] = [
    part('Tubuh', 'box', [0, 0.42, 0], [0.44, 0.36, 0.78], mat(fur, { roughness: 0.82 })),
    part('Kepala', 'sphere', [0, 0.66, 0.42], [0.24, 0.22, 0.22], mat(fur, { roughness: 0.82 })),
    part('Telinga Kiri', 'cone', [-0.14, 0.88, 0.4], [0.09, 0.18, 0.09], mat(fur, { roughness: 0.82 })),
    part('Telinga Kanan', 'cone', [0.14, 0.88, 0.4], [0.09, 0.18, 0.09], mat(fur, { roughness: 0.82 })),
    part('Mata Kiri', 'sphere', [-0.09, 0.68, 0.61], [0.032, 0.032, 0.02], mat('#0f172a', { roughness: 0.15 })),
    part('Mata Kanan', 'sphere', [0.09, 0.68, 0.61], [0.032, 0.032, 0.02], mat('#0f172a', { roughness: 0.15 })),
    part('Ekor', 'cylinder', [0, 0.58, -0.48], [0.05, 0.45, 0.05], mat(fur, { roughness: 0.82 }), [-40, 0, 0]),
    part('Kaki DK', 'cylinder', [-0.14, 0.14, 0.26], [0.07, 0.28, 0.07], mat('#fff7ed')),
    part('Kaki DKa', 'cylinder', [0.14, 0.14, 0.26], [0.07, 0.28, 0.07], mat('#fff7ed')),
    part('Kaki BK', 'cylinder', [-0.14, 0.14, -0.26], [0.07, 0.28, 0.07], mat('#fff7ed')),
    part('Kaki BKa', 'cylinder', [0.14, 0.14, -0.26], [0.07, 0.28, 0.07], mat('#fff7ed')),
  ];
  return {
    id: createId('obj'),
    name: options.name ?? 'Rubah / Kucing Mini',
    kind: 'group',
    category: options.category ?? 'preset',
    tag: 'NPC',
    parts,
    position,
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    visible: true,
    material: mat(fur),
    behavior: { ...DEFAULT_BEHAVIOR, role: 'patrol', speed: 1.6, range: 2.2 },
  };
}

export function buildPlatform(position: [number, number, number] = [0, 0.25, 0]): SceneNode {
  return {
    ...createPrimitiveNode('box', position, 'Platform Game', '#334155'),
    scale: [4, 0.5, 4],
    tag: 'Obstacle',
    material: mat('#334155', { roughness: 0.8, metalness: 0.15 }),
  };
}

export function buildRamp(position: [number, number, number] = [0, 0.5, 0]): SceneNode {
  return {
    ...createPrimitiveNode('box', position, 'Tanjakan (Ramp)', '#475569'),
    scale: [2.8, 0.25, 4],
    rotation: [18, 0, 0],
    tag: 'Obstacle',
    material: mat('#475569', { roughness: 0.78 }),
  };
}

export interface AssetPresetItem {
  id: string;
  label: string;
  category: 'Karakter' | 'Lingkungan' | 'Properti' | 'Game';
  accent: string;
  create: (pos?: [number, number, number]) => SceneNode;
}

export const ASSET_PRESETS: AssetPresetItem[] = [
  { id: 'humanoid', label: 'Manusia', category: 'Karakter', accent: '#3b82f6', create: (p) => buildHumanoid(p) },
  { id: 'robot', label: 'Robot', category: 'Karakter', accent: '#f97316', create: (p) => buildRobot(p) },
  { id: 'pet', label: 'Rubah / Kucing', category: 'Karakter', accent: '#fb923c', create: (p) => buildPet(p) },
  { id: 'tree', label: 'Pohon Cemara', category: 'Lingkungan', accent: '#22c55e', create: (p) => buildPineTree(p) },
  { id: 'house', label: 'Rumah Kayu', category: 'Lingkungan', accent: '#dc2626', create: (p) => buildHouse(p) },
  { id: 'car', label: 'Mobil Sport', category: 'Game', accent: '#ef4444', create: (p) => buildCar(p) },
  { id: 'rocket', label: 'Roket', category: 'Game', accent: '#ef4444', create: (p) => buildRocket(p) },
  { id: 'sword', label: 'Pedang', category: 'Properti', accent: '#38bdf8', create: (p) => buildSword(p) },
  { id: 'crystal', label: 'Kristal Ajaib', category: 'Properti', accent: '#a855f7', create: (p) => buildCrystal(p) },
  { id: 'crate', label: 'Peti Kayu', category: 'Game', accent: '#d97706', create: (p) => buildCrate(p) },
  { id: 'chair', label: 'Kursi Kayu', category: 'Properti', accent: '#b45309', create: (p) => buildChair(p) },
  { id: 'table', label: 'Meja Kayu', category: 'Properti', accent: '#92400e', create: (p) => buildTable(p) },
  { id: 'platform', label: 'Platform', category: 'Game', accent: '#334155', create: (p) => buildPlatform(p) },
  { id: 'ramp', label: 'Ramp', category: 'Game', accent: '#475569', create: (p) => buildRamp(p) },
];

export function createStarterScene(): SceneDocument {
  return {
    version: 1,
    id: createId('proj'),
    name: 'Proyek Pertama NiceFox',
    updatedAt: new Date().toISOString(),
    environment: { ...DEFAULT_ENVIRONMENT },
    objects: [
      buildHumanoid([0, 0, 0], { name: 'Karakter Utama', primaryColor: '#3b82f6', style: 'stylized', category: 'preset' }),
      buildPineTree([-3.4, 0, -2.2], { name: 'Pohon Cemara A', primaryColor: '#22c55e', style: 'low-poly', category: 'preset' }),
      buildPineTree([3.8, 0, -3.0], { name: 'Pohon Cemara B', primaryColor: '#16a34a', style: 'low-poly', category: 'preset' }),
      buildCrate([2.3, 0.5, 0.9], { name: 'Peti Fisika', primaryColor: '#d97706', category: 'preset' }),
      buildCrystal([-2.5, 0, 1.5], { name: 'Kristal Energi', primaryColor: '#a855f7', style: 'low-poly', category: 'preset' }),
    ],
  };
}
