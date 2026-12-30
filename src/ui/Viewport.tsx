import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { buildThreeObject, disposeThreeObject } from '../engine/meshBuilder';
import type { SceneDocument, SceneNode, TransformMode, Vec3 } from '../types/scene';

interface Props { doc: SceneDocument; selectedId: string | null; onSelect: (id: string | null) => void
  mode: TransformMode; onTransform: (id: string, patch: Pick<SceneNode, 'position' | 'rotation' | 'scale'>) => void }

export default function Viewport({ doc, selectedId, onSelect, mode, onTransform }: Props) {
  const gizmo = useRef<TransformControls | null>(null);
  const transform = useRef(onTransform);
  transform.current = onTransform;
  const host = useRef<HTMLDivElement>(null);
  const objects = useRef(new THREE.Group());
  const outline = useRef<THREE.BoxHelper | null>(null);
  const select = useRef(onSelect);
  select.current = onSelect;

  useEffect(() => {
    const el = host.current!;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#1d2026');
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 500);
    camera.position.set(5, 4, 7);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    el.appendChild(renderer.domElement);
    const controls = new OrbitControls(camera, renderer.domElement);
    const tc = new TransformControls(camera, renderer.domElement);
    gizmo.current = tc;
    let usedGizmo = false;
    let start = { x: 0, y: 0 }, last = start;
    const from = new THREE.Vector3();
    renderer.domElement.addEventListener('pointermove', (e) => { last = { x: e.clientX, y: e.clientY }; });
    tc.addEventListener('dragging-changed', (e) => { controls.enabled = !e.value; });
    tc.addEventListener('objectChange', () => {
      // Skala seragam bawaan three.js melonjak kalau diseret dari titik tengah, jadi dihitung dari jarak geser.
      if (tc.mode === 'scale' && tc.axis === 'XYZ') tc.object!.scale.copy(from).multiplyScalar(Math.exp((last.x - start.x - last.y + start.y) / 150));
      outline.current?.update();
    });
    tc.addEventListener('mouseDown', () => { usedGizmo = true; from.copy(tc.object!.scale); });
    tc.addEventListener('mouseUp', () => {
      const o = tc.object;
      if (!o) return;
      const r = (n: number) => Math.round(n * 1000) / 1000;
      transform.current(o.userData.nodeId, {
        position: o.position.toArray().map(r) as Vec3,
        rotation: [o.rotation.x, o.rotation.y, o.rotation.z].map((n) => r(THREE.MathUtils.radToDeg(n))) as Vec3,
        scale: o.scale.toArray().map(r) as Vec3,
      });
    });
    const sun = new THREE.DirectionalLight('#fff5e6', 1.8);
    sun.position.set(5, 8, 4);
    sun.castShadow = true;
    sun.shadow.normalBias = 0.04;
    const helper = new THREE.BoxHelper(objects.current, '#ff8a3d');
    helper.visible = false;
    outline.current = helper;
    scene.add(new THREE.HemisphereLight('#ffffff', '#30343d', 1.1), sun,
      new THREE.GridHelper(30, 30, '#4a505d', '#2d313a'), objects.current, helper, tc.getHelper());

    const resize = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = el;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    });
    resize.observe(el);

    const ray = new THREE.Raycaster();
    const down = (e: PointerEvent) => { start = { x: e.clientX, y: e.clientY }; };
    const up = (e: PointerEvent) => {
      if (usedGizmo) { usedGizmo = false; return; }
      if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6) return;
      const r = renderer.domElement.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
      let hit: THREE.Object3D | null = ray.intersectObjects(objects.current.children, true)[0]?.object ?? null;
      while (hit && hit.parent !== objects.current) hit = hit.parent;
      select.current(hit?.userData.nodeId ?? null);
    };
    renderer.domElement.addEventListener('pointerdown', down);
    renderer.domElement.addEventListener('pointerup', up);
    renderer.setAnimationLoop(() => { controls.update(); renderer.render(scene, camera); });

    return () => {
      renderer.setAnimationLoop(null);
      resize.disconnect();
      tc.dispose();
      controls.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  useEffect(() => {
    const group = objects.current;
    for (const node of doc.objects) {
      const obj = buildThreeObject(node);
      obj.userData.nodeId = node.id;
      group.add(obj);
    }
    return () => { [...group.children].forEach((c) => { group.remove(c); disposeThreeObject(c); }); };
  }, [doc]);

  useEffect(() => {
    const helper = outline.current!;
    const target = objects.current.children.find((c) => c.userData.nodeId === selectedId);
    helper.visible = Boolean(target);
    if (target) { helper.setFromObject(target); gizmo.current!.attach(target); }
    return () => { gizmo.current?.detach(); };
  }, [doc, selectedId]);

  useEffect(() => { gizmo.current!.setMode(mode); }, [mode]);

  return <div ref={host} className="view" />;
}
