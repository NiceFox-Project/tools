import {
  type AiProviderConfig,
  type AiStyle,
  type SceneNode,
  createId,
} from '../types/scene';
import {
  buildCar,
  buildChair,
  buildCrate,
  buildCrystal,
  buildHouse,
  buildHumanoid,
  buildPet,
  buildPineTree,
  buildRobot,
  buildRocket,
  buildSword,
  buildTable,
  createPrimitiveNode,
} from './proceduralAssets';

export interface AiGenerateRequest {
  prompt: string;
  style: AiStyle;
  position?: [number, number, number];
  config: AiProviderConfig;
  onProgress?: (percent: number, stage: string) => void;
}

export interface AiGenerateResult {
  node: SceneNode;
  detectedType: string;
  primaryColor: string;
  usedProvider: 'demo' | 'custom-http';
  /** If a custom HTTP provider returned raw GLB binary bytes */
  glbBuffer?: ArrayBuffer;
}

const COLOR_MAP: Array<{ keywords: string[]; hex: string; label: string }> = [
  { keywords: ['merah', 'red', 'crimson', 'api', 'fire'], hex: '#ef4444', label: 'Merah' },
  { keywords: ['biru', 'blue', 'laut', 'ocean', 'es', 'ice'], hex: '#3b82f6', label: 'Biru' },
  { keywords: ['cyan', 'tosca', 'aqua', 'langit', 'sky'], hex: '#06b6d4', label: 'Cyan' },
  { keywords: ['hijau', 'green', 'daun', 'hutan', 'emerald'], hex: '#22c55e', label: 'Hijau' },
  { keywords: ['kuning', 'yellow', 'emas', 'gold'], hex: '#eab308', label: 'Kuning / Emas' },
  { keywords: ['oranye', 'orange', 'jingga', 'rubah', 'fox'], hex: '#f97316', label: 'Oranye' },
  { keywords: ['ungu', 'purple', 'violet', 'magic', 'sihir', 'kristal'], hex: '#a855f7', label: 'Ungu' },
  { keywords: ['pink', 'merah muda', 'sakura', 'rose'], hex: '#ec4899', label: 'Pink' },
  { keywords: ['hitam', 'black', 'gelap', 'dark', 'shadow'], hex: '#1e293b', label: 'Hitam' },
  { keywords: ['putih', 'white', 'salju', 'snow'], hex: '#e2e8f0', label: 'Putih' },
  { keywords: ['perak', 'silver', 'abu', 'gray', 'grey', 'besi', 'metal'], hex: '#94a3b8', label: 'Perak / Abu' },
  { keywords: ['coklat', 'brown', 'kayu', 'wood'], hex: '#92400e', label: 'Coklat' },
];

function detectColor(prompt: string, fallback: string): string {
  const lower = prompt.toLowerCase();
  for (const item of COLOR_MAP) {
    if (item.keywords.some((k) => lower.includes(k))) {
      return item.hex;
    }
  }
  return fallback;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function cleanDisplayTitle(prompt: string, fallback: string): string {
  const trimmed = prompt.trim();
  if (!trimmed) return fallback;
  const shortened = trimmed.length > 26 ? `${trimmed.slice(0, 26)}…` : trimmed;
  return shortened.charAt(0).toUpperCase() + shortened.slice(1);
}

/**
 * Generates an editable 3D model using either:
 * 1. Built-in Demo / Procedural AI adapter (instant, offline, zero API key)
 * 2. User-configured Custom HTTP endpoint (plug in Meshy / Tripo3D / Replicate / Hugging Face proxy)
 */
export async function generate3DAsset(req: AiGenerateRequest): Promise<AiGenerateResult> {
  const prompt = req.prompt.trim();
  const pos = req.position ?? [0, 0, 0];

  if (req.config.mode === 'custom-http' && req.config.endpointUrl.trim()) {
    req.onProgress?.(15, 'Menghubungi endpoint AI eksternal...');
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (req.config.apiKey.trim()) {
      headers.Authorization = `Bearer ${req.config.apiKey.trim()}`;
    }
    if (req.config.extraHeadersJson.trim()) {
      try {
        const extra = JSON.parse(req.config.extraHeadersJson) as Record<string, string>;
        Object.assign(headers, extra);
      } catch {
        throw new Error('Format JSON pada Extra Headers tidak valid.');
      }
    }

    const response = await fetch(req.config.endpointUrl.trim(), {
      method: 'POST',
      headers,
      body: JSON.stringify({
        prompt,
        style: req.style,
        format: 'glb',
      }),
    });

    if (!response.ok) {
      throw new Error(`Endpoint AI gagal (HTTP ${response.status}). Periksa URL / API key.`);
    }

    const contentType = response.headers.get('content-type') ?? '';
    req.onProgress?.(70, 'Memproses hasil model 3D...');

    let glbBuffer: ArrayBuffer | undefined;
    let externalUrl: string | undefined;

    if (contentType.includes('model/gltf-binary') || contentType.includes('octet-stream')) {
      glbBuffer = await response.arrayBuffer();
    } else {
      const data = (await response.json()) as {
        modelUrl?: string;
        glbUrl?: string;
        url?: string;
        glbBase64?: string;
      };
      const url = data.modelUrl ?? data.glbUrl ?? data.url;
      if (data.glbBase64) {
        const binary = atob(data.glbBase64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        glbBuffer = bytes.buffer;
      } else if (url) {
        externalUrl = url;
        const modelResp = await fetch(url);
        if (!modelResp.ok) {
          throw new Error(`Model GLB berhasil dibuat tetapi gagal diunduh dari ${url}`);
        }
        glbBuffer = await modelResp.arrayBuffer();
      } else {
        throw new Error(
          'Respons JSON endpoint tidak memiliki modelUrl, glbUrl, url, atau glbBase64.'
        );
      }
    }

    req.onProgress?.(100, 'Model AI siap di viewport!');
    const node: SceneNode = {
      id: createId('ai'),
      name: cleanDisplayTitle(prompt, 'AI Model'),
      kind: 'imported-glb',
      category: 'ai',
      tag: 'AI',
      aiPrompt: prompt,
      aiStyle: req.style,
      externalUrl,
      externalFileName: `${cleanDisplayTitle(prompt, 'ai_model').toLowerCase().replace(/[^a-z0-9]+/g, '_')}.glb`,
      position: pos,
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      visible: true,
      material: {
        color: '#ffffff',
        metalness: 0.1,
        roughness: 0.7,
        emissive: '#000000',
        emissiveIntensity: 0,
        opacity: 1,
        wireframe: false,
        castShadow: true,
        receiveShadow: true,
      },
      behavior: {
        enabled: true,
        role: 'static',
        speed: 4,
        jumpForce: 6,
        bounce: 0.3,
        range: 2,
      },
    };

    return {
      node,
      detectedType: 'Custom AI GLB',
      primaryColor: '#f97316',
      usedProvider: 'custom-http',
      glbBuffer,
    };
  }

  // Built-in Demo / Procedural AI Adapter (works immediately with zero API key)
  req.onProgress?.(18, 'Menganalisis prompt & atribut...');
  await wait(260);
  req.onProgress?.(52, 'Menyusun struktur mesh & bagian...');
  await wait(320);
  req.onProgress?.(84, 'Menerapkan material & pencahayaan...');
  await wait(240);

  const lower = prompt.toLowerCase();
  let node: SceneNode;
  let detectedType = 'Humanoid';
  let primaryColor = '#3b82f6';

  if (/(manusia|human|orang|karakter|hero|character|warrior|prajurit|orang-orangan|person|avatar)/.test(lower)) {
    primaryColor = detectColor(lower, '#3b82f6');
    detectedType = 'Humanoid';
    node = buildHumanoid(pos, {
      name: cleanDisplayTitle(prompt, 'Karakter AI'),
      primaryColor,
      style: req.style,
      category: 'ai',
    });
  } else if (/(robot|mech|cyborg|bot|android|gundam|drone)/.test(lower)) {
    primaryColor = detectColor(lower, '#f97316');
    detectedType = 'Robot';
    node = buildRobot(pos, {
      name: cleanDisplayTitle(prompt, 'Robot AI'),
      primaryColor,
      style: req.style,
      category: 'ai',
    });
  } else if (/(pohon|tree|cemara|pine|hutan|sakura|tanaman|forest)/.test(lower)) {
    primaryColor = detectColor(lower, lower.includes('sakura') ? '#f472b6' : '#22c55e');
    detectedType = 'Pohon';
    node = buildPineTree(pos, {
      name: cleanDisplayTitle(prompt, 'Pohon AI'),
      primaryColor,
      style: req.style,
      category: 'ai',
    });
  } else if (/(rumah|house|bangunan|gedung|cottage|villa|kastil|castle|building)/.test(lower)) {
    primaryColor = detectColor(lower, '#dc2626');
    detectedType = 'Bangunan';
    node = buildHouse(pos, {
      name: cleanDisplayTitle(prompt, 'Rumah AI'),
      primaryColor,
      style: req.style,
      category: 'ai',
    });
  } else if (/(mobil|car|kendaraan|vehicle|balap|sport|truk|bus)/.test(lower)) {
    primaryColor = detectColor(lower, '#ef4444');
    detectedType = 'Kendaraan';
    node = buildCar(pos, {
      name: cleanDisplayTitle(prompt, 'Mobil AI'),
      primaryColor,
      style: req.style,
      category: 'ai',
    });
  } else if (/(pedang|sword|senjata|weapon|blade|katana|tombak)/.test(lower)) {
    primaryColor = detectColor(lower, '#38bdf8');
    detectedType = 'Senjata';
    node = buildSword(pos, {
      name: cleanDisplayTitle(prompt, 'Pedang AI'),
      primaryColor,
      style: req.style,
      category: 'ai',
    });
  } else if (/(kristal|crystal|permata|gem|batu ajaib|diamond)/.test(lower)) {
    primaryColor = detectColor(lower, '#a855f7');
    detectedType = 'Kristal';
    node = buildCrystal(pos, {
      name: cleanDisplayTitle(prompt, 'Kristal AI'),
      primaryColor,
      style: req.style,
      category: 'ai',
    });
  } else if (/(roket|rocket|pesawat|spaceship|ufo|satelit)/.test(lower)) {
    primaryColor = detectColor(lower, '#ef4444');
    detectedType = 'Roket';
    node = buildRocket(pos, {
      name: cleanDisplayTitle(prompt, 'Roket AI'),
      primaryColor,
      style: req.style,
      category: 'ai',
    });
  } else if (/(kursi|chair|bangku|sofa)/.test(lower)) {
    primaryColor = detectColor(lower, '#b45309');
    detectedType = 'Kursi';
    node = buildChair(pos, {
      name: cleanDisplayTitle(prompt, 'Kursi AI'),
      primaryColor,
      style: req.style,
      category: 'ai',
    });
  } else if (/(meja|table|desk)/.test(lower)) {
    primaryColor = detectColor(lower, '#92400e');
    detectedType = 'Meja';
    node = buildTable(pos, {
      name: cleanDisplayTitle(prompt, 'Meja AI'),
      primaryColor,
      style: req.style,
      category: 'ai',
    });
  } else if (/(peti|crate|box|kotak|chest|harta)/.test(lower)) {
    primaryColor = detectColor(lower, '#d97706');
    detectedType = 'Peti';
    node = buildCrate(pos, {
      name: cleanDisplayTitle(prompt, 'Peti AI'),
      primaryColor,
      category: 'ai',
    });
  } else if (/(kucing|cat|anjing|dog|rubah|fox|hewan|animal|serigala|pet)/.test(lower)) {
    primaryColor = detectColor(lower, '#f97316');
    detectedType = 'Hewan / Pet';
    node = buildPet(pos, {
      name: cleanDisplayTitle(prompt, 'Hewan AI'),
      primaryColor,
      style: req.style,
      category: 'ai',
    });
  } else {
    primaryColor = detectColor(lower, '#f97316');
    detectedType = 'Bentuk Abstrak';
    node = createPrimitiveNode(
      req.style === 'blocky' ? 'box' : req.style === 'low-poly' ? 'dodecahedron' : 'icosahedron',
      [pos[0], 0.85, pos[2]],
      cleanDisplayTitle(prompt, 'Objek AI'),
      primaryColor
    );
    node.category = 'ai';
    node.material.flatShading = req.style === 'low-poly' || req.style === 'blocky';
    node.behavior.role = 'float';
    node.behavior.speed = 1.6;
    node.behavior.range = 0.2;
  }

  node.aiPrompt = prompt;
  node.aiStyle = req.style;
  node.category = 'ai';
  req.onProgress?.(100, 'Selesai! Objek siap disesuaikan.');

  return {
    node,
    detectedType,
    primaryColor,
    usedProvider: 'demo',
  };
}
