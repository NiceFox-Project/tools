import type {
  AiGenerationRecord,
  AiProviderConfig,
  SavedProjectMeta,
  SceneDocument,
} from '../types/scene';

const ACTIVE_SCENE_KEY = 'nicefox3d_active_scene_v1';
const PROJECTS_INDEX_KEY = 'nicefox3d_projects_index_v1';
const PROJECT_PREFIX = 'nicefox3d_project_v1_';
const AI_HISTORY_KEY = 'nicefox3d_ai_history_v1';
const AI_CONFIG_KEY = 'nicefox3d_ai_config_v1';

export const DEFAULT_AI_CONFIG: AiProviderConfig = {
  mode: 'demo',
  endpointUrl: '',
  apiKey: '',
  providerLabel: 'Custom HTTP (Meshy / Tripo / Replicate / Proxy)',
  extraHeadersJson: '',
};

export interface StorageStats {
  usedBytes: number;
  limitEstimateBytes: number;
  percent: number;
}

export function getLocalStorageStats(): StorageStats {
  let usedBytes = 0;
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (!key) continue;
      const val = window.localStorage.getItem(key) ?? '';
      usedBytes += (key.length + val.length) * 2; // UTF-16 estimate
    }
  } catch {
    // Ignore storage access issues
  }
  const limitEstimateBytes = 5 * 1024 * 1024; // ~5 MB standard browser quota
  return {
    usedBytes,
    limitEstimateBytes,
    percent: Math.min(100, Math.round((usedBytes / limitEstimateBytes) * 100)),
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function saveActiveScene(doc: SceneDocument): { ok: boolean; error?: string } {
  try {
    // Strip large temporary blob URLs from imported GLBs so JSON stays clean
    const sanitised: SceneDocument = {
      ...doc,
      updatedAt: new Date().toISOString(),
      objects: doc.objects.map((o) =>
        o.externalUrl?.startsWith('blob:') ? { ...o, externalUrl: undefined } : o
      ),
    };
    window.localStorage.setItem(ACTIVE_SCENE_KEY, JSON.stringify(sanitised));
    return { ok: true };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Penyimpanan localStorage penuh atau tidak tersedia.';
    return { ok: false, error: message };
  }
}

export function loadActiveScene(): SceneDocument | null {
  try {
    const raw = window.localStorage.getItem(ACTIVE_SCENE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SceneDocument;
    if (!parsed || !Array.isArray(parsed.objects) || !parsed.environment) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function listSavedProjects(): SavedProjectMeta[] {
  try {
    const raw = window.localStorage.getItem(PROJECTS_INDEX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedProjectMeta[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveProjectSlot(doc: SceneDocument): { ok: boolean; error?: string } {
  try {
    const updated: SceneDocument = {
      ...doc,
      updatedAt: new Date().toISOString(),
      objects: doc.objects.map((o) =>
        o.externalUrl?.startsWith('blob:') ? { ...o, externalUrl: undefined } : o
      ),
    };
    window.localStorage.setItem(`${PROJECT_PREFIX}${doc.id}`, JSON.stringify(updated));
    const list = listSavedProjects().filter((item) => item.id !== doc.id);
    list.unshift({
      id: doc.id,
      name: doc.name,
      updatedAt: updated.updatedAt,
      objectCount: updated.objects.length,
    });
    window.localStorage.setItem(PROJECTS_INDEX_KEY, JSON.stringify(list.slice(0, 20)));
    window.localStorage.setItem(ACTIVE_SCENE_KEY, JSON.stringify(updated));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal menyimpan proyek ke localStorage.',
    };
  }
}

export function loadProjectSlot(projectId: string): SceneDocument | null {
  try {
    const raw = window.localStorage.getItem(`${PROJECT_PREFIX}${projectId}`);
    if (!raw) return null;
    return JSON.parse(raw) as SceneDocument;
  } catch {
    return null;
  }
}

export function deleteProjectSlot(projectId: string): void {
  try {
    window.localStorage.removeItem(`${PROJECT_PREFIX}${projectId}`);
    const list = listSavedProjects().filter((item) => item.id !== projectId);
    window.localStorage.setItem(PROJECTS_INDEX_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}

export function loadAiHistory(): AiGenerationRecord[] {
  try {
    const raw = window.localStorage.getItem(AI_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as AiGenerationRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAiHistory(records: AiGenerationRecord[]): void {
  try {
    // Keep up to 15 records to keep localStorage lightweight
    window.localStorage.setItem(AI_HISTORY_KEY, JSON.stringify(records.slice(0, 15)));
  } catch {
    // ignore quota errors for history cache
  }
}

export function loadAiConfig(): AiProviderConfig {
  try {
    const raw = window.localStorage.getItem(AI_CONFIG_KEY);
    if (!raw) return DEFAULT_AI_CONFIG;
    return { ...DEFAULT_AI_CONFIG, ...(JSON.parse(raw) as Partial<AiProviderConfig>) };
  } catch {
    return DEFAULT_AI_CONFIG;
  }
}

export function saveAiConfig(config: AiProviderConfig): void {
  try {
    window.localStorage.setItem(AI_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // ignore
  }
}
