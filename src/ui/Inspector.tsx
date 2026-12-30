import { useEffect, useRef, type InputHTMLAttributes } from 'react';
import './inspector.css';
import { DEFAULT_MATERIAL, type SceneNode, type Vec3 } from '../types/scene';

type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'value'> & { value: string | number; onCommit: (v: string) => void };

/** Menyimpan hanya saat selesai diubah, jadi satu perubahan = satu langkah undo. */
function Field({ value, onCommit, ...props }: FieldProps) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const done = () => { const v = el.value; el.value = String(value); onCommit(v); };
    el.addEventListener('change', done);
    return () => el.removeEventListener('change', done);
  });
  return <input {...props} ref={ref} key={value} defaultValue={value} />;
}

const TRANSFORM = [['Posisi', 'position'], ['Rotasi', 'rotation'], ['Skala', 'scale']] as const;
const SLIDERS = [['Metalik', 'metalness'], ['Kekasaran', 'roughness'], ['Opasitas', 'opacity']] as const;

export default function Inspector({ node, onChange }: { node: SceneNode; onChange: (patch: Partial<SceneNode>) => void }) {
  // Tap di viewport tidak selalu memindahkan fokus, jadi paksa blur supaya ketikan tersimpan.
  useEffect(() => {
    const blur = (e: PointerEvent) => { if (e.target instanceof HTMLCanvasElement) (document.activeElement as HTMLElement | null)?.blur(); };
    window.addEventListener('pointerdown', blur, true);
    return () => window.removeEventListener('pointerdown', blur, true);
  }, []);
  const material = { ...DEFAULT_MATERIAL, ...node.material };
  const paint = (patch: Partial<typeof material>) => onChange({ material: { ...material, ...patch } });

  return (
    <>
      <h2>{node.name}</h2>
      {node.parentId && <p>Nilai di bawah relatif terhadap induk.</p>}
      {TRANSFORM.map(([label, key]) => (
        <fieldset key={key}>
          <legend>{label}</legend>
          {['X', 'Y', 'Z'].map((axis, i) => (
            <label key={axis}>{axis}
              <Field type="number" step="any" aria-label={`${label} ${axis}`} value={node[key][i]}
                onCommit={(v) => {
                  const n = key === 'scale' ? Math.max(0.01, parseFloat(v)) : parseFloat(v);
                  if (!Number.isFinite(n) || n === node[key][i]) return;
                  const next = [...node[key]] as Vec3;
                  next[i] = n;
                  onChange({ [key]: next } as Partial<SceneNode>);
                }} />
            </label>
          ))}
        </fieldset>
      ))}
      {node.kind === 'primitive' ? (
        <>
          <label className="line">Warna
            <Field type="color" value={material.color} onCommit={(color) => { if (color !== material.color) paint({ color }); }} />
          </label>
          {SLIDERS.map(([label, key]) => (
            <label className="line" key={key}>{label}
              <Field type="range" min="0" max="1" step="0.05" value={material[key]}
                onCommit={(v) => { if (Number(v) !== material[key]) paint({ [key]: Number(v) }); }} />
            </label>
          ))}
        </>
      ) : <p>Material objek ini belum bisa diubah.</p>}
    </>
  );
}
