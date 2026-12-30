"""Tes impor GLB (tahap 5). python3 tests/import.py"""
import io, json, os, signal, subprocess, sys, time
from PIL import Image
from playwright.sync_api import sync_playwright

server = subprocess.Popen('npx vite --port 5190 --strictPort', shell=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
time.sleep(4)
fails = 0

def check(name, ok):
    global fails
    print('PASS' if ok else 'FAIL', name, flush=True); fails += not ok

def chunk(glb):
    return json.loads(glb[20:20 + int.from_bytes(glb[12:16], 'little')])

try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
        errors = []
        def open_page():
            page = browser.new_page(viewport={'width': 1100, 'height': 700}); page.set_default_timeout(8000)
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.goto('http://localhost:5190/'); page.wait_for_timeout(1000)
            return page
        g = open_page()
        btn = lambda n: g.get_by_role('button', name=n, exact=True)
        objs = lambda: g.evaluate('window.__doc.objects')
        def save(item):
            btn('File').click()
            with g.expect_download() as d: btn(item).click()
            return open(d.value.path(), 'rb').read()
        def put(kind, data):
            if not g.locator('.menu').count(): btn('File').click()
            g.locator(f'.menu input[accept*=".{kind}"]').set_input_files(files={'name': f'model.{kind}', 'mimeType': 'application/octet-stream', 'buffer': data})
            g.wait_for_timeout(1500)
        def orange():
            b = g.locator('canvas').bounding_box(); g.mouse.click(b['x'] + 10, b['y'] + 90); g.wait_for_timeout(500)
            img = Image.open(io.BytesIO(g.locator('canvas').screenshot())).convert('RGB')
            return sum(1 for r, gr, bl in img.getdata() if r > 90 and r > bl + 60)

        glb = save('Ekspor .glb')
        base = orange()
        put('glb', glb)
        o = objs()
        check('objek GLB ditambahkan', len(o) == 2 and o[1]['kind'] == 'imported-glb' and o[1]['name'] == 'model')
        check('mesh asli tampil di viewport', orange() > base + 3000)
        g.reload(); g.wait_for_timeout(2500)
        check('mesh tetap ada setelah reload', orange() > base + 3000)
        project = save('Simpan proyek (.json)')
        check('file proyek menyertakan data GLB', o[1]['id'] in json.loads(project).get('assets', {}))
        check('simpan otomatis tidak membawa data GLB', g.evaluate("!('assets' in JSON.parse(localStorage.getItem('nicefox3d_scene_v2')))"))

        g = open_page()  # profil kosong, seperti di perangkat lain
        put('json', project)
        check('proyek terbuka di perangkat lain beserta mesh-nya', len(objs()) == 2 and orange() > base + 3000)
        check('ekspor .glb menyertakan model impor', len(chunk(save('Ekspor .glb'))['meshes']) >= 2)
        put('glb', b'bukan glb')
        check('GLB rusak ditolak dengan pesan', g.get_by_role('alert').count() == 1 and len(objs()) == 2)
        btn('model').click()
        check('Inspector untuk model impor', 'belum bisa diubah' in g.locator('.inspect').inner_text())
        btn('Undo').click()
        check('undo', len(objs()) == 1)
        check('tidak ada error', not errors)
finally:
    os.killpg(server.pid, signal.SIGTERM)
sys.exit(1 if fails else 0)
