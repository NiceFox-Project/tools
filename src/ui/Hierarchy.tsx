import { useState } from 'react';
import { Eye, EyeOff, Pencil } from 'lucide-react';
import { subtree } from './tree';
import type { SceneNode } from '../types/scene';

interface Props {
  objects: SceneNode[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onRename: (id: string, name: string) => void;
  onToggle: (id: string) => void;
  onReparent?: (id: string, parentId: string | null) => void;
}

export default function Hierarchy({ objects, selectedId, onSelect, onRename, onToggle, onReparent }: Props) {
  const [editing, setEditing] = useState<string | null>(null);
  if (!objects.length) return <p>Scene masih kosong. Tambah objek lewat toolbar.</p>;
  const selected = objects.find((o) => o.id === selectedId);
  const blocked = selected ? subtree(objects, selected.id) : [];
  const isRoot = (o: SceneNode) => !objects.some((p) => p.id === o.parentId);

  const item = (o: SceneNode) => {
    const hidden = o.visible === false;
    const children = objects.filter((c) => c.parentId === o.id);
    return (
      <li key={o.id} className={hidden ? 'off' : ''} aria-current={o.id === selectedId || undefined}>
        <div className="row">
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
        </div>
        {children.length > 0 && <ul>{children.map(item)}</ul>}
      </li>
    );
  };

  return (
    <>
      {selected && onReparent && (
        <label className="parent">Induk
          <select value={selected.parentId ?? ''} onChange={(e) => onReparent(selected.id, e.target.value || null)}>
            <option value="">Tanpa induk</option>
            {objects.filter((o) => !blocked.includes(o.id)).map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </label>
      )}
      <ul>{objects.filter(isRoot).map(item)}</ul>
    </>
  );
}
