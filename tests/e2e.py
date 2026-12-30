"""Tes E2E NiceFox dari tahap 1 sampai terakhir.
python3 tests/e2e.py [tahap_maks]   (butuh: pip install playwright && playwright install chromium)"""
import json, math, os, re, signal, subprocess, sys, time
from playwright.sync_api import sync_playwright

KEY = 'nicefox3d_active_scene_v1'
MAX = int(sys.argv[1]) if len(sys.argv) > 1 else 99
results, errors = [], []

def check(name, ok):
    results.append(ok)
    print('PASS' if ok else 'FAIL', name, flush=True)

def screen(g, p):
    """Titik 3D ke posisi layar, sesuai kamera awal Viewport."""
    b = g.locator('canvas').bounding_box()
    unit = lambda a: [x / math.hypot(*a) for x in a]
    dot = lambda a, c: sum(x * y for x, y in zip(a, c))
    f = unit([-5, -4, -7]); r = unit([-f[2], 0, f[0]])
    u = [r[1]*f[2]-r[2]*f[1], r[2]*f[0]-r[0]*f[2], r[0]*f[1]-r[1]*f[0]]
    d = [p[0]-5, p[1]-4, p[2]-7]; k = dot(d, f) * math.tan(math.radians(25))
    return (b['x'] + (dot(d, r) / (k * b['width'] / b['height']) + 1) * b['width'] / 2,
            b['y'] + (1 - dot(d, u) / k) * b['height'] / 2)

def tap(g):
    g.mouse.click(*screen(g, (0, .5, 0))); g.wait_for_timeout(200)

def empty(g):
    b = g.locator('canvas').bounding_box()
    g.mouse.click(b['x'] + 10, b['y'] + 90); g.wait_for_timeout(200)

def drag(g):
    x, y = screen(g, (0, .5, 0))
    g.mouse.move(x, y); g.mouse.down(); g.mouse.move(x + 60, y - 30, steps=8); g.mouse.up()
    g.wait_for_timeout(200)

objs = lambda g: g.evaluate('window.__doc.objects')
btn = lambda g, name: g.get_by_role('button', name=name, exact=True)
title = lambda g: g.locator('.inspect h2').inner_text()

def stage1(page):
    g = page()
    check('1 canvas tampil', g.locator('canvas').bounding_box()['width'] > 100)
    check('1 halaman tidak scroll ke samping', g.evaluate('document.documentElement.scrollWidth <= innerWidth'))
    tap(g); check('1 tap objek membuka Inspector', g.locator('.inspect').count() == 1)
    empty(g); check('1 tap area kosong menutupnya', g.locator('.inspect').count() == 0)
    saved = json.dumps({'version': 1, 'id': 't', 'name': 'Tersimpan', 'updatedAt': '', 'environment': {}, 'objects': []})
    g = page(storage=saved)
    check('1 scene tersimpan terbaca', 'Tersimpan' in g.locator('.top').inner_text())
    btn(g, '+ Kubus').click()
    check('1 data tersimpan tidak ditimpa', g.evaluate(f'localStorage.getItem("{KEY}")') == saved)
    g = page(storage='{rusak')
    check('1 data rusak tidak membuat crash', len(objs(g)) == 1)

def stage2(page):
    for w in (390, 800, 1100):
        g = page(w, 700); tap(g)
        a, v = g.locator('.bar').bounding_box(), g.locator('.view').bounding_box()
        check(f'2 toolbar satu baris di dalam viewport ({w}px)',
              a['height'] < 60 and a['x'] >= v['x'] - 1 and a['x'] + a['width'] <= v['x'] + v['width'] + 1)
    g = page()
    for _ in range(6): btn(g, '+ Kubus').click()
    o = objs(g)
    check('2 tambah 6 objek', len(o) == 7)
    check('2 nama unik', len({x['name'] for x in o}) == 7)
    check('2 objek baru tidak menumpuk', len({(x['position'][0], x['position'][2]) for x in o}) == 7)
    btn(g, 'Hapus').click(); check('2 hapus', len(objs(g)) == 6)
    g.keyboard.press('Control+z'); check('2 Ctrl+Z', len(objs(g)) == 7)
    g.keyboard.press('Control+y'); check('2 Ctrl+Y', len(objs(g)) == 6)
    g = page(); first = objs(g)[0]
    tap(g); tap(g); check('2 tap gizmo tanpa geser tidak membuat riwayat', btn(g, 'Undo').is_disabled())
    drag(g); moved = objs(g)[0]['position']
    check('2 gizmo geser', moved != first['position'])
    check('2 objek tetap terpilih setelah digeser', g.locator('.inspect').count() == 1)
    btn(g, 'Undo').click(); check('2 undo geser', objs(g)[0]['position'] == first['position'])
    btn(g, 'Redo').click(); check('2 redo geser', objs(g)[0]['position'] == moved)
    for mode, key in (('Putar', 'rotation'), ('Skala', 'scale')):
        g = page(); tap(g); btn(g, mode).click(); g.wait_for_timeout(200); drag(g)
        v = objs(g)[0][key]
        check(f'2 gizmo {mode.lower()}', v != first[key])
        if key == 'scale':
            check(f'2 skala dari tengah tetap wajar {v}', all(0.2 <= x <= 5 for x in v))

def stage3(page):
    g = page(1100, 700)
    rows = g.locator('.tree li')
    btn(g, '+ Bola').click()
    check('3 daftar berisi semua objek', rows.count() == 2)
    btn(g, 'Kubus').click()
    check('3 klik daftar memilih objek', title(g) == 'Kubus' and rows.nth(0).get_attribute('aria-current') == 'true')
    empty(g); tap(g)
    check('3 tap viewport menandai daftar', rows.nth(0).get_attribute('aria-current') == 'true')
    btn(g, 'Ganti nama Kubus').click(); g.keyboard.press('Delete')
    check('3 Delete saat mengetik tidak menghapus objek', len(objs(g)) == 2)
    g.keyboard.type('Meja'); g.keyboard.press('Enter')
    check('3 ganti nama', objs(g)[0]['name'] == 'Meja')
    btn(g, 'Undo').click(); check('3 undo ganti nama', objs(g)[0]['name'] == 'Kubus')
    btn(g, 'Sembunyikan Kubus').click()
    check('3 sembunyikan', objs(g)[0]['visible'] is False)
    empty(g); tap(g)
    check('3 objek tersembunyi tidak bisa di-tap', g.locator('.inspect').count() == 0)
    btn(g, 'Tampilkan Kubus').click(); tap(g)
    check('3 tampilkan lagi', g.locator('.inspect').count() == 1 and title(g) == 'Kubus')
    g = page(); g.locator('.toggle').click()
    height = rows_h = g.locator('.tree li').first.bounding_box()['height']
    btn(g, 'Ganti nama Kubus').click(); g.keyboard.press('Control+a')
    g.keyboard.type('Nama objek yang sangat panjang sekali ' + 'x' * 20); g.keyboard.press('Enter')
    check('3 nama panjang tidak turun baris (HP)', g.locator('.tree li').first.bounding_box()['height'] == height)

def opener(browser, url):
    def page(w=390, h=760, storage=None):
        for x in browser.contexts: x.close()
        c = browser.new_context(viewport={'width': w, 'height': h})
        if storage is not None:
            c.add_init_script(f'localStorage.setItem({json.dumps(KEY)}, {json.dumps(storage)})')
        g = c.new_page(); g.set_default_timeout(5000)
        g.on('pageerror', lambda e: errors.append(str(e)))
        g.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and errors.append(m.text))
        g.goto(url); g.wait_for_selector('canvas'); g.wait_for_timeout(500)
        return g
    return page

log = open('/tmp/vite-e2e.log', 'w')
server = subprocess.Popen('npx vite --port 5199 --strictPort', shell=True, stdout=log, stderr=log, start_new_session=True)
try:
    for _ in range(100):
        m = re.search(r'http://localhost:5199\S*', re.sub(r'\x1b\[[0-9;]*m', '', open(log.name).read()))
        if m: break
        time.sleep(.2)
    with sync_playwright() as p:
        browser = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
        for n, stage in enumerate((stage1, stage2, stage3), 1):
            if n > MAX: break
            try: stage(opener(browser, m.group(0)))
            except Exception as e: check(f'{n} tahap berhenti: {str(e).splitlines()[0]}', False)
        check('tidak ada error di console', not errors)
        for e in errors[:5]: print('  ', e)
finally:
    os.killpg(server.pid, signal.SIGTERM)
print(f'{sum(results)}/{len(results)} lulus')
sys.exit(0 if all(results) else 1)
