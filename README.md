# NiceFox 3D Studio

Aplikasi **Desain 3D & Web Game Engine** ringan berbasis browser (`Vite + React + TypeScript + Three.js + Tailwind CSS`).

Proyek ini **tanpa database** — seluruh proyek dan riwayat disimpan di **`localStorage` browser**, dan user dapat langsung **mengunduh hasilnya** sebagai file **`.glb`**, **`.obj`**, atau backup **`.json`** ke folder perangkat.

## Fitur Utama

- **Viewport 3D Interaktif**
  - Kamera orbit/pan/zoom (`OrbitControls`), grid, bayangan lembut (`PCFSoftShadowMap`), dan *transform gizmo* (`Move`, `Rotate`, `Scale`).
  - Shortcut cepat: `W` (Geser), `E` (Putar), `R` (Skala), `F` (Fokus), `Del` (Hapus), `Ctrl+Z` / `Ctrl+Y` (Undo/Redo), `Ctrl+S` (Simpan slot).
  - **Drag-and-drop** file `.glb`, `.gltf`, atau `.json` langsung ke viewport.
- **Panel AI Generate (Tanpa Training Sendiri)**
  - **Mode Demo Lokal** *(aktif default, tanpa API key)*: ketik prompt bahasa Indonesia atau Inggris (misal *"Karakter manusia baju merah"*, *"Robot tempur oranye"*, *"Pohon sakura pink"*, *"Rumah kayu"*, *"Mobil sport biru"*, *"Pedang fantasi"*, *"Kristal ajaib"*), langsung jadi model 3D multi-bagian yang bisa diubah pose dan warnanya.
  - **Mode Custom HTTP API**: siap dihubungkan ke layanan AI *pre-trained* (Meshy, Tripo3D, Replicate, Hugging Face Space, atau backend proxy sendiri) yang mengembalikan file `.glb` atau `{ modelUrl / glbBase64 }`.
- **Edit Pose & Bagian Model**
  - Pilih bagian tubuh spesifik (misal `Kepala`, `Lengan Kiri`, `Kaki Kanan`) di panel **Inspector** atau dengan `Shift + Klik` langsung di viewport untuk mengatur posisi, rotasi, skala, dan warnanya sendiri.
- **Game Engine Play Mode**
  - Atur perilaku tiap objek: `Static`, `Player (WASD + Space lompat)`, `Physics (gravitasi & pantulan)`, `Auto-Rotate`, `Floating`, atau `Patrol`.
  - Klik **Play** untuk mencoba scene langsung di viewport; klik **Stop** untuk kembali ke posisi editor.
- **Penyimpanan `localStorage` & Export**
  - Auto-save otomatis ke `localStorage` browser + manajemen slot proyek (dengan indikator kapasitas penyimpanan).
  - Download hasil ke **`.glb`** (Unity, Godot, Blender), **`.obj`**, atau backup proyek **`.json`**.

## Menjalankan di Lokal

```bash
npm install
npm run dev
```

Build produksi:

```bash
npm run build
npm run preview
```

## Menghubungkan API AI Eksternal (Opsional)

Di dalam panel **AI Generate**, klik ikon pengaturan (`⚙`) lalu pilih **API Sendiri**:
- **Method**: `POST`
- **Body JSON**: `{ "prompt": "...", "style": "stylized|low-poly|blocky|realistic", "format": "glb" }`
- **Respons yang didukung**:
  - Binary langsung (`Content-Type: model/gltf-binary`), atau
  - JSON berisi `{ "modelUrl": "https://..." }`, `{ "glbUrl": "..." }`, `{ "url": "..." }`, atau `{ "glbBase64": "..." }`.

> API Key hanya disimpan lokal di browser user dan tidak pernah di-commit ke repositori ini.
