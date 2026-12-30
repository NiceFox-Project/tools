import { useState } from 'react';
import { Eye, EyeOff, Pencil } from 'lucide-react';
import type { SceneNode } from '../types/scene';

interface Props {
  objects: SceneNode[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onRename: (id: string, name: string) => void;
  onToggle: (id: string) => void;
}

export default function Hierarchy({ objects, selectedId, onSelect, onRename, onToggle }: Props) {
  const [editing, setEditing] = useState<string | null>(null);
  if (!objects.length) return <p>Scene masih kosong. Tambah objek lewat toolbar.</p>;
  return (
    <ul>
      {objects.map((o) => {
        const hidden = o.visible === false;
        return (
          <li key={o.id} className={hidden ? 'off' : ''} aria-current={o.id === selectedId || undefined}>
            {editing === o.id ? (
              <input autoFocus defaultValue={o.name} aria-label="Nama objek" maxLength={60}
                onFocus={(e) => e.target.select()}
                onBlur={(e) => { onRename(o.id, e.target.value); setEditing(null); }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') e.currentTarget.value = o.name;
                  if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur();
                }} />
            ) : (
              <button className="name" onClick={() => onSelect(o.id)}>{o.name}</button>
            )}
            <button aria-label={`Ganti nama ${o.name}`} onClick={() => setEditing(o.id)}><Pencil size={16} /></button>
            <button aria-label={`${hidden ? 'Tampilkan' : 'Sembunyikan'} ${o.name}`} onClick={() => onToggle(o.id)}>
              {hidden ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
