export type Vec3 = [number, number, number];

export type PrimitiveKind =
  | 'box'
  | 'sphere'
  | 'cylinder'
  | 'cone'
  | 'torus'
  | 'plane'
  | 'capsule'
  | 'dodecahedron'
  | 'octahedron'
  | 'icosahedron';

export type NodeKind = 'primitive' | 'group' | 'imported-glb';

export type TransformMode = 'translate' | 'rotate' | 'scale';
export type TransformSpace = 'local' | 'world';
export type EditorMode = 'design' | 'play';

export type ObjectRole = 'static' | 'player' | 'physics' | 'spin' | 'float' | 'patrol';

export type AiStyle = 'low-poly' | 'stylized' | 'blocky' | 'realistic';
export type AiProviderMode = 'demo' | 'custom-http';

export interface MaterialProps {
  color: string;
  metalness: number;
  roughness: number;
  emissive: string;
  emissiveIntensity: number;
  opacity: number;
  wireframe: boolean;
  flatShading?: boolean;
  castShadow: boolean;
  receiveShadow: boolean;
}

export interface BehaviorProps {
  enabled: boolean;
  role: ObjectRole;
  speed: number;
  jumpForce: number;
  bounce: number;
  range: number;
}

export interface ScenePart {
  id: string;
  name: string;
  primitive: PrimitiveKind;
  /** Optional geometry dimensions/segments depending on primitive */
  args?: number[];
  position: Vec3;
  rotation: Vec3; // degrees
  scale: Vec3;
  material: MaterialProps;
  visible: boolean;
}

export interface SceneNode {
  id: string;
  name: string;
  kind: NodeKind;
  category: 'primitive' | 'ai' | 'preset' | 'imported';
  tag: string;
  primitive?: PrimitiveKind;
  primitiveArgs?: number[];
  /** Multi-part editable children (used for AI models & presets like humanoid, robot, tree, house) */
  parts?: ScenePart[];
  /** For imported GLB runtime models (stored in memory; serialized reference only if large) */
  externalUrl?: string;
  externalFileName?: string;
  /** Metadata if created by AI generator */
  aiPrompt?: string;
  aiStyle?: AiStyle;
  position: Vec3;
  rotation: Vec3; // degrees
  scale: Vec3;
  visible: boolean;
  locked?: boolean;
  material: MaterialProps;
  behavior: BehaviorProps;
}

export interface SceneEnvironment {
  backgroundColor: string;
  showGrid: boolean;
  showFloor: boolean;
  floorColor: string;
  shadows: boolean;
  ambientIntensity: number;
  sunIntensity: number;
  sunColor: string;
  fogEnabled: boolean;
}

export interface SceneDocument {
  version: number;
  id: string;
  name: string;
  updatedAt: string;
  preferredEngineId?: string;
  environment: SceneEnvironment;
  objects: SceneNode[];
}

export interface SavedProjectMeta {
  id: string;
  name: string;
  updatedAt: string;
  objectCount: number;
}

export interface AiGenerationRecord {
  id: string;
  prompt: string;
  style: AiStyle;
  provider: AiProviderMode;
  detectedType: string;
  primaryColor: string;
  createdAt: string;
  nodeSnapshot?: SceneNode;
}

export interface AiProviderConfig {
  mode: AiProviderMode;
  endpointUrl: string;
  apiKey: string;
  providerLabel: string;
  extraHeadersJson: string;
}

export interface ConsoleEntry {
  id: string;
  level: 'info' | 'success' | 'warn' | 'error';
  message: string;
  timestamp: string;
}

export const DEFAULT_MATERIAL: MaterialProps = {
  color: '#f97316',
  metalness: 0.15,
  roughness: 0.65,
  emissive: '#000000',
  emissiveIntensity: 0,
  opacity: 1,
  wireframe: false,
  flatShading: false,
  castShadow: true,
  receiveShadow: true,
};

export const DEFAULT_BEHAVIOR: BehaviorProps = {
  enabled: true,
  role: 'static',
  speed: 4.5,
  jumpForce: 6.5,
  bounce: 0.35,
  range: 2.5,
};

export const DEFAULT_ENVIRONMENT: SceneEnvironment = {
  backgroundColor: '#12151e',
  showGrid: true,
  showFloor: true,
  floorColor: '#1a1e2a',
  shadows: true,
  ambientIntensity: 0.75,
  sunIntensity: 1.65,
  sunColor: '#fff5e6',
  fogEnabled: true,
};

export function createId(prefix = 'obj'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
