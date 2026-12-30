"""Tes Inspector (tahap 4). python3 tests/inspector.py"""
import io, os, signal, subprocess, sys, time
from PIL import Image
from playwright.sync_api import sync_playwright

server = subprocess.Popen('npx vite --port 5194 --strictPort', shell=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
time.sleep(4)
fails = 0

def check(name, ok):
    global fails
    print('PASS' if ok else 'FAIL', name, flush=True); fails += not ok

try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
        errors = []
        def open_page(w=1100, h=700):
            page = browser.new_page(viewport={'width': w, 'height': h}); page.set_default_timeout(5000)
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.goto('http://localhost:5194/'); page.wait_for_timeout(1000)
            return page
        g = open_page()
        btn = lambda n: g.get_by_role('button', name=n, exact=True)
        node = lambda: g.evaluate('window.__doc.objects[0]')
        field = lambda n: g.get_by_label(n, exact=True)
        def put(name, value): field(name).fill(value); field(name).press('Enter')
        def empty():
            b = g.locator('canvas').bounding_box(); g.mouse.click(b['x'] + 10, b['y'] + 90); g.wait_for_timeout(300)
        def blue():
            img = Image.open(io.BytesIO(g.locator('canvas').screenshot())).convert('RGB')
            return sum(1 for r, gr, bl in img.getdata() if bl > r + 60 and bl > gr + 30)

        btn('Kubus').click()
        put('Posisi X', '2'); check('ubah posisi', node()['position'] == [2, 0.5, 0])
        btn('Undo').click()
        check('satu perubahan = satu undo', node()['position'] == [0, 0.5, 0] and btn('Undo').is_disabled())
        check('kolom ikut berubah saat undo', field('Posisi X').input_value() == '0')
        put('Rotasi Y', '45'); put('Skala Z', '3')
        check('ubah rotasi dan skala', node()['rotation'][1] == 45 and node()['scale'][2] == 3)
        put('Skala X', '0'); check('skala nol ditahan di 0.01', node()['scale'][0] == 0.01)
        put('Posisi Y', '')
        check('isian kosong diabaikan', node()['position'][1] == 0.5 and field('Posisi Y').input_value() == '0.5')
        field('Posisi Z').fill('1.5'); empty()
        check('ketikan tersimpan saat tap viewport', node()['position'][2] == 1.5)
        btn('Kubus').click(); field('Posisi X').click(); g.keyboard.press('Delete')
        check('Delete di kolom tidak menghapus objek', len(g.evaluate('window.__doc.objects')) == 1)

        g = open_page(); btn('Kubus').click(); field('Warna').fill('#0000ff')
        check('ubah warna', node()['material']['color'] == '#0000ff')
        empty(); check('warna terlihat di viewport', blue() > 500)
        btn('Kubus').click(); field('Opasitas').fill('0.5')
        check('ubah opasitas', node()['material']['opacity'] == 0.5)
        btn('Undo').click(); check('undo opasitas', node()['material']['opacity'] == 1)

        g = open_page(); btn('+ Bola').click(); g.locator('.tree select').select_option(label='Kubus')
        check('child menampilkan nilai relatif', field('Posisi Y').input_value() == '0' and 'relatif' in g.locator('.inspect').inner_text())

        for w in (360, 390):
            g = open_page(w, 760); g.locator('.toggle').click(); btn('Kubus').click(); g.locator('.toggle').click()
            check(f'Inspector muat di layar {w}px', g.eval_on_selector('.inspect', 'e => e.scrollWidth <= e.clientWidth && e.getBoundingClientRect().right <= innerWidth'))
        check('tidak ada error', not errors)
finally:
    os.killpg(server.pid, signal.SIGTERM)
sys.exit(1 if fails else 0)
