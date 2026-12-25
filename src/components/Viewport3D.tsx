import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import {
  Camera,
  Eye,
  Grid3X3,
  Move,
  RotateCcw,
  Square,
  SunMedium,
  Upload,
} from 'lucide-react';
import type {
  EditorMode,
  SceneEnvironment,
  SceneNode,
  TransformMode,
  TransformSpace,
  Vec3,
} from '../types/scene';
import { buildThreeObject, disposeThreeObject } from '../engine/meshBuilder';

const RAD2DEG = 180 / Math.PI;
const DEG2RAD = Math.PI / 180;

export interface Viewport3DHandle {
  setCameraPreset: (preset: 'perspective' | 'front' | 'top' | 'side') => void;
  focusSelected: () => void;
  dropSelectedToGround: () => number | null;
}

interface Viewport3DProps {
  objects: SceneNode[];
  environment: SceneEnvironment;
  selectedId: string | null;
  selectedPartId: string | null;
  transformMode: TransformMode;
  transformSpace: TransformSpace;
  snapEnabled: boolean;
  editorMode: EditorMode;
  importedCache: Map<string, THREE.Object3D>;
  onSelect: (nodeId: string | null, partId?: string | null) => void;
  onTransformCommit: (
    nodeId: string,
    partId: string | null,
    transform: { position: Vec3; rotation: Vec3; scale: Vec3 }
  ) => void;
  onDropFiles: (files: FileList) => void;
  onToggleEnvironment: (patch: Partial<SceneEnvironment>) => void;
  onStopPlay: () => void;
  onLog: (level: 'info' | 'success' | 'warn' | 'error', message: string) => void;
}

interface RuntimeBody {
  velY: number;
  baseY: number;
  baseX: number;
  baseZ: number;
  minLocalY: number;
  phase: number;
  grounded: boolean;
}

export const Viewport3D = React.forwardRef<Viewport3DHandle, Viewport3DProps>(
  function Viewport3D(
    {
      objects,
      environment,
      selectedId,
      selectedPartId,
      transformMode,
      transformSpace,
      snapEnabled,
      editorMode,
      importedCache,
      onSelect,
      onTransformCommit,
      onDropFiles,
      onToggleEnvironment,
      onStopPlay,
      onLog,
    },
    ref
  ) {
    const containerRef = useRef<HTMLDivElement>(null);
    const sceneRef = useRef<THREE.Scene | null>(null);
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
    const orbitRef = useRef<OrbitControls | null>(null);
    const transformRef = useRef<TransformControls | null>(null);
    const gridRef = useRef<THREE.GridHelper | null>(null);
    const floorRef = useRef<THREE.Mesh | null>(null);
    const ambientRef = useRef<THREE.HemisphereLight | null>(null);
    const sunRef = useRef<THREE.DirectionalLight | null>(null);
    const meshMapRef = useRef<Map<string, THREE.Object3D>>(new Map());
    const selectBoxRef = useRef<THREE.BoxHelper | null>(null);
    const isDraggingGizmoRef = useRef(false);
    const keysRef = useRef<Set<string>>(new Set());
    const runtimeRef = useRef<Map<string, RuntimeBody>>(new Map());
    const objectsRef = useRef<SceneNode[]>(objects);
    const selectedIdRef = useRef<string | null>(selectedId);
    const selectedPartIdRef = useRef<string | null>(selectedPartId);
    const editorModeRef = useRef<EditorMode>(editorMode);

    const [stats, setStats] = useState({ fps: 60, tris: 0, objects: 0 });
    const [dragOver, setDragOver] = useState(false);

    objectsRef.current = objects;
    selectedIdRef.current = selectedId;
    selectedPartIdRef.current = selectedPartId;
    editorModeRef.current = editorMode;

    const findTargetObject = (nodeId: string | null, partId: string | null): THREE.Object3D | null => {
      if (!nodeId) return null;
      const root = meshMapRef.current.get(nodeId);
      if (!root) return null;
      if (!partId) return root;
      let found: THREE.Object3D | null = null;
      root.traverse((child) => {
        if (child.userData?.partId === partId) found = child;
      });
      return found ?? root;
    };

    useImperativeHandle(ref, () => ({
      setCameraPreset(preset) {
        const cam = cameraRef.current;
        const orbit = orbitRef.current;
        if (!cam || !orbit) return;
        const target = orbit.target.clone();
        const dist = 9.5;
        if (preset === 'perspective') {
          cam.position.set(6.8, 5.2, 7.2);
          orbit.target.set(0, 0.9, 0);
        } else if (preset === 'front') {
          cam.position.set(target.x, target.y + 0.5, target.z + dist);
        } else if (preset === 'top') {
          cam.position.set(target.x, target.y + dist + 1.5, target.z + 0.01);
        } else if (preset === 'side') {
          cam.position.set(target.x + dist, target.y + 0.5, target.z);
        }
        orbit.update();
      },
      focusSelected() {
        const cam = cameraRef.current;
        const orbit = orbitRef.current;
        const targetObj = findTargetObject(selectedIdRef.current, null);
        if (!cam || !orbit || !targetObj) return;
        const box = new THREE.Box3().setFromObject(targetObj);
        const center = new THREE.Vector3();
        const size = new THREE.Vector3();
        box.getCenter(center);
        box.getSize(size);
        const maxDim = Math.max(size.x, size.y, size.z, 1);
        orbit.target.copy(center);
        cam.position.copy(center).add(new THREE.Vector3(maxDim * 2.1, maxDim * 1.4, maxDim * 2.2));
        orbit.update();
      },
      dropSelectedToGround() {
        const obj = findTargetObject(selectedIdRef.current, null);
        if (!obj) return null;
        obj.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(obj);
        if (!isFinite(box.min.y)) return null;
        const newY = Number((obj.position.y - box.min.y).toFixed(3));
        return newY;
      },
    }));

    // Initialize Three.js scene once
    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color('#12151e');
      scene.fog = new THREE.Fog('#12151e', 24, 65);
      sceneRef.current = scene;

      const camera = new THREE.PerspectiveCamera(
        48,
        Math.max(container.clientWidth, 1) / Math.max(container.clientHeight, 1),
        0.1,
        200
      );
      camera.position.set(6.8, 5.2, 7.2);
      cameraRef.current = camera;

      const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(container.clientWidth, container.clientHeight);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      container.appendChild(renderer.domElement);
      rendererRef.current = renderer;

      const orbit = new OrbitControls(camera, renderer.domElement);
      orbit.enableDamping = true;
      orbit.dampingFactor = 0.08;
      orbit.target.set(0, 0.9, 0);
      orbit.maxPolarAngle = Math.PI * 0.495;
      orbit.minDistance = 1.2;
      orbit.maxDistance = 60;
      orbit.update();
      orbitRef.current = orbit;

      // Studio lighting rig
      const hemi = new THREE.HemisphereLight('#dbeafe', '#1e293b', 0.75);
      scene.add(hemi);
      ambientRef.current = hemi;

      const sun = new THREE.DirectionalLight('#fff5e6', 1.65);
      sun.position.set(9, 14, 7);
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.camera.near = 1;
      sun.shadow.camera.far = 45;
      const d = 14;
      sun.shadow.camera.left = -d;
      sun.shadow.camera.right = d;
      sun.shadow.camera.top = d;
      sun.shadow.camera.bottom = -d;
      sun.shadow.bias = -0.0005;
      scene.add(sun);
      sunRef.current = sun;

      const rim = new THREE.DirectionalLight('#60a5fa', 0.45);
      rim.position.set(-10, 6, -8);
      scene.add(rim);

      // Ground plane & grid
      const floorGeo = new THREE.PlaneGeometry(80, 80);
      const floorMat = new THREE.MeshStandardMaterial({
        color: '#1a1e2a',
        roughness: 0.92,
        metalness: 0.05,
      });
      const floor = new THREE.Mesh(floorGeo, floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      floor.name = '__floor__';
      scene.add(floor);
      floorRef.current = floor;

      const grid = new THREE.GridHelper(40, 40, '#f97316', '#283044');
      grid.position.y = 0.004;
      if (Array.isArray(grid.material)) {
        grid.material.forEach((m) => {
          m.transparent = true;
          m.opacity = 0.55;
        });
      }
      grid.name = '__grid__';
      scene.add(grid);
      gridRef.current = grid;

      // Selection bounding box helper
      const selBox = new THREE.BoxHelper(new THREE.Object3D(), 0xf97316);
      selBox.visible = false;
      scene.add(selBox);
      selectBoxRef.current = selBox;

      // Transform gizmo
      const transform = new TransformControls(camera, renderer.domElement);
      transform.setSize(0.85);
      const gizmoHelper = transform.getHelper();
      scene.add(gizmoHelper);
      transformRef.current = transform;

      transform.addEventListener('dragging-changed', (event) => {
        const dragging = Boolean(event.value);
        isDraggingGizmoRef.current = dragging;
        orbit.enabled = !dragging;
      });

      transform.addEventListener('mouseUp', () => {
        const attached = transform.object;
        const nodeId = selectedIdRef.current;
        if (!attached || !nodeId) return;
        const partId =
          selectedPartIdRef.current && attached.userData?.partId === selectedPartIdRef.current
            ? selectedPartIdRef.current
            : null;
        const round = (n: number) => Number(n.toFixed(3));
        const roundDeg = (r: number) => Number((r * RAD2DEG).toFixed(1));
        onTransformCommit(nodeId, partId, {
          position: [round(attached.position.x), round(attached.position.y), round(attached.position.z)],
          rotation: [roundDeg(attached.rotation.x), roundDeg(attached.rotation.y), roundDeg(attached.rotation.z)],
          scale: [round(attached.scale.x), round(attached.scale.y), round(attached.scale.z)],
        });
      });

      // Pointer raycasting for selection
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let downX = 0;
      let downY = 0;

      const onPointerDown = (e: PointerEvent) => {
        downX = e.clientX;
        downY = e.clientY;
      };

      const onPointerUp = (e: PointerEvent) => {
        if (editorModeRef.current === 'play') return;
        if (isDraggingGizmoRef.current) return;
        if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;

        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);

        const candidates = Array.from(meshMapRef.current.values()).filter((o) => o.visible);
        const hits = raycaster.intersectObjects(candidates, true);
        if (hits.length > 0) {
          const hitObj = hits[0].object;
          const nodeId = hitObj.userData?.nodeId as string | undefined;
          if (nodeId) {
            // Double-click or Shift+Click selects individual sub-part
            const partId =
              e.shiftKey && hitObj.userData?.partId
                ? (hitObj.userData.partId as string)
                : null;
            onSelect(nodeId, partId);
            return;
          }
        }
        onSelect(null, null);
      };

      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointerup', onPointerUp);

      // Keyboard state for Play mode
      const onKeyDown = (e: KeyboardEvent) => {
        if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) return;
        keysRef.current.add(e.code);
      };
      const onKeyUp = (e: KeyboardEvent) => {
        keysRef.current.delete(e.code);
      };
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);

      // Resize observer
      const ro = new ResizeObserver(() => {
        if (!container) return;
        const w = Math.max(container.clientWidth, 1);
        const h = Math.max(container.clientHeight, 1);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      });
      ro.observe(container);

      // Animation loop
      let rafId = 0;
      let prevTime = performance.now();
      let fpsFrames = 0;
      let fpsTimer = 0;
      let totalElapsed = 0;
      const forward = new THREE.Vector3();
      const right = new THREE.Vector3();
      const moveVec = new THREE.Vector3();

      const animate = (now: number) => {
        rafId = requestAnimationFrame(animate);
        const dt = Math.min((now - prevTime) / 1000, 0.05);
        prevTime = now;
        totalElapsed += dt;

        // Play Mode game engine loop
        if (editorModeRef.current === 'play') {
          const keys = keysRef.current;
          const nodes = objectsRef.current;
          camera.getWorldDirection(forward);
          forward.y = 0;
          if (forward.lengthSq() > 0.0001) forward.normalize();
          right.crossVectors(forward, THREE.Object3D.DEFAULT_UP).normalize();

          for (const node of nodes) {
            if (!node.visible || !node.behavior.enabled) continue;
            const obj = meshMapRef.current.get(node.id);
            if (!obj) continue;

            let body = runtimeRef.current.get(node.id);
            if (!body) {
              const box = new THREE.Box3().setFromObject(obj);
              body = {
                velY: 0,
                baseY: obj.position.y,
                baseX: obj.position.x,
                baseZ: obj.position.z,
                minLocalY: isFinite(box.min.y) ? obj.position.y - box.min.y : 0,
                phase: 0,
                grounded: true,
              };
              runtimeRef.current.set(node.id, body);
            }

            const role = node.behavior.role;
            if (role === 'player') {
              moveVec.set(0, 0, 0);
              if (keys.has('KeyW') || keys.has('ArrowUp')) moveVec.add(forward);
              if (keys.has('KeyS') || keys.has('ArrowDown')) moveVec.sub(forward);
              if (keys.has('KeyD') || keys.has('ArrowRight')) moveVec.add(right);
              if (keys.has('KeyA') || keys.has('ArrowLeft')) moveVec.sub(right);

              let moving = false;
              if (moveVec.lengthSq() > 0.0001) {
                moving = true;
                moveVec.normalize().multiplyScalar(node.behavior.speed * dt);
                obj.position.add(moveVec);
                const targetYaw = Math.atan2(moveVec.x, moveVec.z);
                obj.rotation.y = targetYaw;
              }

              if (keys.has('Space') && body.grounded) {
                body.velY = node.behavior.jumpForce;
                body.grounded = false;
              }

              body.velY -= 16 * dt;
              obj.position.y += body.velY * dt;
              if (obj.position.y <= body.minLocalY) {
                obj.position.y = body.minLocalY;
                body.velY = 0;
                body.grounded = true;
              }

              // Procedural walk swing for humanoid/robot parts
              if (moving) {
                body.phase += dt * 10;
              } else {
                body.phase *= 0.85;
              }
              const swing = Math.sin(body.phase) * (moving ? 0.52 : 0.05);
              obj.traverse((child) => {
                const n = child.name.toLowerCase();
                if (n.includes('kaki kiri') || n.includes('lengan kanan')) {
                  child.rotation.x = swing;
                } else if (n.includes('kaki kanan') || n.includes('lengan kiri')) {
                  child.rotation.x = -swing;
                }
              });
            } else if (role === 'physics') {
              body.velY -= 14 * dt;
              obj.position.y += body.velY * dt;
              if (obj.position.y <= body.minLocalY) {
                obj.position.y = body.minLocalY;
                if (Math.abs(body.velY) > 0.8) {
                  body.velY = -body.velY * node.behavior.bounce;
                } else {
                  body.velY = 0;
                }
              }
            } else if (role === 'spin') {
              obj.rotation.y += node.behavior.speed * dt;
            } else if (role === 'float') {
              obj.position.y =
                body.baseY + Math.sin(totalElapsed * node.behavior.speed) * node.behavior.range;
            } else if (role === 'patrol') {
              const offset = Math.sin(totalElapsed * (node.behavior.speed * 0.45)) * node.behavior.range;
              const prevX = obj.position.x;
              obj.position.x = body.baseX + offset;
              if (Math.abs(obj.position.x - prevX) > 0.0002) {
                obj.rotation.y = obj.position.x > prevX ? Math.PI / 2 : -Math.PI / 2;
              }
            }
          }
        }

        // Update selection highlight box
        const selBoxCurrent = selectBoxRef.current;
        if (selBoxCurrent) {
          const activeTarget =
            editorModeRef.current === 'design'
              ? findTargetObject(selectedIdRef.current, selectedPartIdRef.current)
              : null;
          if (activeTarget && activeTarget.visible) {
            selBoxCurrent.visible = true;
            selBoxCurrent.setFromObject(activeTarget);
          } else {
            selBoxCurrent.visible = false;
          }
        }

        orbit.update();
        renderer.render(scene, camera);

        fpsFrames += 1;
        fpsTimer += dt;
        if (fpsTimer >= 0.45) {
          const fps = Math.round(fpsFrames / fpsTimer);
          const tris = renderer.info.render.triangles;
          setStats({ fps, tris, objects: meshMapRef.current.size });
          fpsFrames = 0;
          fpsTimer = 0;
        }
      };
      rafId = requestAnimationFrame(animate);

      return () => {
        cancelAnimationFrame(rafId);
        ro.disconnect();
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        transform.dispose();
        orbit.dispose();
        meshMapRef.current.forEach((obj) => disposeThreeObject(obj));
        meshMapRef.current.clear();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Sync environment settings
    useEffect(() => {
      const scene = sceneRef.current;
      if (!scene) return;
      scene.background = new THREE.Color(environment.backgroundColor);
      scene.fog = environment.fogEnabled
        ? new THREE.Fog(environment.backgroundColor, 24, 65)
        : null;
      if (gridRef.current) gridRef.current.visible = environment.showGrid;
      if (floorRef.current) {
        floorRef.current.visible = environment.showFloor;
        (floorRef.current.material as THREE.MeshStandardMaterial).color.set(environment.floorColor);
      }
      if (ambientRef.current) ambientRef.current.intensity = environment.ambientIntensity;
      if (sunRef.current) {
        sunRef.current.intensity = environment.sunIntensity;
        sunRef.current.color.set(environment.sunColor);
        sunRef.current.castShadow = environment.shadows;
      }
      if (rendererRef.current) {
        rendererRef.current.shadowMap.enabled = environment.shadows;
      }
    }, [environment]);

    // Sync SceneNode array -> Three.js objects
    useEffect(() => {
      const scene = sceneRef.current;
      if (!scene) return;

      // Clear play runtime cache when stopping play or rebuilding
      if (editorMode === 'design') {
        runtimeRef.current.clear();
      }

      const map = meshMapRef.current;
      const incomingIds = new Set(objects.map((o) => o.id));

      // Remove deleted nodes
      for (const [id, obj] of map.entries()) {
        if (!incomingIds.has(id)) {
          if (transformRef.current?.object === obj || isDescendant(obj, transformRef.current?.object)) {
            transformRef.current?.detach();
          }
          scene.remove(obj);
          disposeThreeObject(obj);
          map.delete(id);
        }
      }

      // Rebuild changed nodes cleanly (keeps materials, parts, poses, and imported GLBs in exact sync)
      for (const node of objects) {
        const prev = map.get(node.id);
        const signature = JSON.stringify({
          name: node.name,
          kind: node.kind,
          primitive: node.primitive,
          parts: node.parts,
          material: node.material,
          visible: node.visible,
          position: node.position,
          rotation: node.rotation,
          scale: node.scale,
          hasCache: importedCache.has(node.id),
        });

        if (prev && prev.userData.__sig === signature) {
          continue;
        }

        if (prev) {
          if (transformRef.current?.object === prev || isDescendant(prev, transformRef.current?.object)) {
            transformRef.current?.detach();
          }
          scene.remove(prev);
          disposeThreeObject(prev);
        }

        const built = buildThreeObject(node, importedCache);
        built.userData.__sig = signature;
        built.position.set(node.position[0], node.position[1], node.position[2]);
        built.rotation.set(
          node.rotation[0] * DEG2RAD,
          node.rotation[1] * DEG2RAD,
          node.rotation[2] * DEG2RAD
        );
        built.scale.set(node.scale[0], node.scale[1], node.scale[2]);
        scene.add(built);
        map.set(node.id, built);
      }
    }, [objects, importedCache, editorMode]);

    // Attach/detach TransformControls gizmo
    useEffect(() => {
      const transform = transformRef.current;
      if (!transform) return;
      transform.setMode(transformMode);
      transform.setSpace(transformSpace);
      transform.setTranslationSnap(snapEnabled ? 0.5 : null);
      transform.setRotationSnap(snapEnabled ? Math.PI / 12 : null);
      transform.setScaleSnap(snapEnabled ? 0.1 : null);

      if (editorMode === 'play') {
        transform.detach();
        return;
      }
      const target = findTargetObject(selectedId, selectedPartId);
      if (target && target.visible) {
        transform.attach(target);
      } else {
        transform.detach();
      }
    }, [selectedId, selectedPartId, transformMode, transformSpace, snapEnabled, editorMode, objects]);

    const handleDragOver = (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(true);
    };

    const handleDrop = (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        onDropFiles(e.dataTransfer.files);
      }
    };

    return (
      <div
        className="relative flex-1 overflow-hidden bg-[#0e1015]"
        onDragOver={handleDragOver}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
      >
        <div ref={containerRef} className="h-full w-full" />

        {/* Drop file overlay */}
        {dragOver && (
          <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-orange-500/15 backdrop-blur-xs border-2 border-dashed border-orange-400">
            <div className="flex flex-col items-center gap-2 rounded-xl bg-[#151821]/95 px-6 py-4 shadow-2xl border border-orange-500/40">
              <Upload className="h-7 w-7 text-orange-400" />
              <p className="text-sm font-medium text-white">Lepas file .glb / .gltf / .json ke sini</p>
              <p className="text-xs text-slate-400">Model 3D langsung dimuat ke viewport</p>
            </div>
          </div>
        )}

        {/* Top-right viewport camera & display controls */}
        <div className="absolute right-3 top-3 z-10 flex items-center gap-1 rounded-lg border border-white/10 bg-[#151821]/85 p-1 backdrop-blur-md shadow-lg">
          {(['perspective', 'front', 'top', 'side'] as const).map((preset) => (
            <button
              key={preset}
              onClick={() => {
                const cam = cameraRef.current;
                const orbit = orbitRef.current;
                if (!cam || !orbit) return;
                const t = orbit.target.clone();
                if (preset === 'perspective') {
                  cam.position.set(6.8, 5.2, 7.2);
                  orbit.target.set(0, 0.9, 0);
                } else if (preset === 'front') {
                  cam.position.set(t.x, t.y + 0.5, t.z + 9.5);
                } else if (preset === 'top') {
                  cam.position.set(t.x, t.y + 11, t.z + 0.01);
                } else {
                  cam.position.set(t.x + 9.5, t.y + 0.5, t.z);
                }
                orbit.update();
              }}
              className="rounded px-2 py-1 text-[11px] font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
              title={`Kamera ${preset}`}
            >
              {preset === 'perspective' ? '3D' : preset === 'front' ? 'Depan' : preset === 'top' ? 'Atas' : 'Samping'}
            </button>
          ))}
          <div className="mx-0.5 h-4 w-px bg-white/10" />
          <button
            onClick={() => onToggleEnvironment({ showGrid: !environment.showGrid })}
            className={`rounded p-1.5 transition ${environment.showGrid ? 'bg-orange-500/20 text-orange-400' : 'text-slate-400 hover:bg-white/10'}`}
            title="Toggle Grid"
          >
            <Grid3X3 className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => onToggleEnvironment({ shadows: !environment.shadows })}
            className={`rounded p-1.5 transition ${environment.shadows ? 'bg-orange-500/20 text-orange-400' : 'text-slate-400 hover:bg-white/10'}`}
            title="Toggle Bayangan"
          >
            <SunMedium className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => {
              const obj = findTargetObject(selectedId, null);
              if (obj && cameraRef.current && orbitRef.current) {
                const box = new THREE.Box3().setFromObject(obj);
                const c = new THREE.Vector3();
                box.getCenter(c);
                orbitRef.current.target.copy(c);
                orbitRef.current.update();
                onLog('info', 'Kamera difokuskan ke objek terpilih.');
              }
            }}
            className="rounded p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
            title="Fokus Objek (F)"
          >
            <Camera className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Active part editing badge */}
        {editorMode === 'design' && selectedId && selectedPartId && (
          <div className="absolute left-3 top-3 z-10 flex items-center gap-2 rounded-lg border border-orange-500/40 bg-orange-500/15 px-3 py-1.5 text-xs text-orange-200 backdrop-blur-md">
            <Move className="h-3.5 w-3.5 text-orange-400" />
            <span>Mode Edit Bagian (Pose)</span>
            <button
              onClick={() => onSelect(selectedId, null)}
              className="rounded bg-orange-500/25 px-1.5 py-0.5 text-[10px] font-medium text-white hover:bg-orange-500/40"
            >
              Pilih Grup Utuh
            </button>
          </div>
        )}

        {/* Play mode overlay HUD */}
        {editorMode === 'play' && (
          <div className="absolute left-1/2 top-3 z-20 flex -translate-x-1/2 items-center gap-3 rounded-xl border border-emerald-500/40 bg-[#0d1412]/90 px-4 py-2 text-xs shadow-2xl backdrop-blur-md">
            <span className="flex items-center gap-1.5 font-semibold text-emerald-400">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              PLAY MODE AKTIF
            </span>
            <span className="text-slate-300">
              <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px]">WASD</kbd> Gerak
              {' · '}
              <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px]">Space</kbd> Lompat
            </span>
            <button
              onClick={onStopPlay}
              className="flex items-center gap-1 rounded-md bg-rose-500/20 px-2.5 py-1 font-medium text-rose-300 transition hover:bg-rose-500/35 hover:text-white"
            >
              <Square className="h-3 w-3 fill-current" />
              Stop
            </button>
          </div>
        )}

        {/* Bottom-left live telemetry HUD */}
        <div className="pointer-events-none absolute bottom-3 left-3 z-10 flex items-center gap-3 rounded-lg border border-white/10 bg-[#151821]/80 px-2.5 py-1 font-mono text-[10px] text-slate-400 backdrop-blur-md">
          <span className="flex items-center gap-1 text-slate-200">
            <Eye className="h-3 w-3 text-orange-400" />
            {stats.fps} FPS
          </span>
          <span>Obj: {stats.objects}</span>
          <span>Tris: {stats.tris.toLocaleString('id-ID')}</span>
          <span className="hidden sm:inline text-slate-500">
            Drag: Orbit · Scroll: Zoom · Shift+Klik: Edit Bagian
          </span>
        </div>

        {/* Bottom-right reset hint */}
        {editorMode === 'design' && (
          <div className="absolute bottom-3 right-3 z-10 hidden sm:flex items-center gap-1 rounded-lg border border-white/10 bg-[#151821]/80 px-2 py-1 text-[10px] text-slate-400 backdrop-blur-md">
            <RotateCcw className="h-3 w-3 text-slate-500" />
            <span>W: Geser · E: Putar · R: Skala · Del: Hapus</span>
          </div>
        )}
      </div>
    );
  }
);

function isDescendant(parent: THREE.Object3D, candidate: THREE.Object3D | undefined): boolean {
  if (!candidate) return false;
  let cur: THREE.Object3D | null = candidate;
  while (cur) {
    if (cur === parent) return true;
    cur = cur.parent;
  }
  return false;
}
