"""Tes menu File dan simpan otomatis (tahap 5). python3 tests/files.py"""
import json, os, signal, subprocess, sys, time
from playwright.sync_api import sync_playwright

server = subprocess.Popen('npx vite --port 5192 --strictPort', shell=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
time.sleep(4)
fails = 0

def check(name, ok):
    global fails
    print('PASS' if ok else 'FAIL', name, flush=True); fails += not ok

try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
        g = browser.new_page(viewport={'width': 360, 'height': 740}); g.set_default_timeout(5000)
        errors = []; g.on('pageerror', lambda e: errors.append(str(e)))
        g.goto('http://localhost:5192/'); g.wait_for_timeout(1000)
        btn = lambda n: g.get_by_role('button', name=n, exact=True)
        names = lambda: g.evaluate('window.__doc.objects.map(o => o.name)')
        def menu(item):
            btn('File').click(); btn(item).click()
        def save(item):
            with g.expect_download() as d: menu(item)
            return open(d.value.path(), 'rb').read()
        def load(data):
            btn('File').click()
            g.locator('.menu input[type=file]').set_input_files(files={'name': 'p.json', 'mimeType': 'application/json', 'buffer': data})
            g.wait_for_timeout(300)

        btn('+ Bola').click(); g.wait_for_timeout(300); g.reload(); g.wait_for_timeout(1000)
        check('perubahan tetap ada setelah reload', names() == ['Kubus', 'Bola'])
        btn('File').click()
        check('menu muat di layar HP', g.eval_on_selector('.menu', 'e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth }'))
        btn('File').click()
        project = save('Simpan proyek (.json)')
        check('simpan proyek .json', len(json.loads(project)['objects']) == 2)
        glb = save('Ekspor .glb')
        chunk = json.loads(glb[20:20 + int.from_bytes(glb[12:16], 'little')])
        check('ekspor .glb berisi kedua objek', glb[:4] == b'glTF' and {'Kubus', 'Bola'} <= {n.get('name') for n in chunk['nodes']})
        check('ekspor .obj berisi titik', b'\nv ' in save('Ekspor .obj'))
        menu('Scene baru'); check('scene baru', names() == [])
        btn('Undo').click(); check('scene baru bisa di-undo', len(names()) == 2)
        menu('Scene baru'); load(project); check('buka proyek .json', names() == ['Kubus', 'Bola'])
        load(b'bukan json'); check('file rusak ditolak dengan pesan', g.get_by_role('alert').count() == 1 and len(names()) == 2)
        loop = json.loads(project); a, b = loop['objects']; a['parentId'], b['parentId'] = b['id'], a['id']
        btn('File').click(); load(json.dumps(loop).encode())
        check('parent melingkar ditolak', g.get_by_role('alert').count() == 1 and len(names()) == 2)
        check('tidak ada error', not errors)
finally:
    os.killpg(server.pid, signal.SIGTERM)
sys.exit(1 if fails else 0)
