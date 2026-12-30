"""Tes parent/child. python3 tests/parent.py"""
import math, os, signal, subprocess, sys, time
from playwright.sync_api import sync_playwright

server = subprocess.Popen('npx vite --port 5196 --strictPort', shell=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
time.sleep(4)
fails = 0

def check(name, ok):
    global fails
    print('PASS' if ok else 'FAIL', name, flush=True); fails += not ok

def screen(g, p):
    b = g.locator('canvas').bounding_box()
    unit = lambda a: [x / math.hypot(*a) for x in a]
    dot = lambda a, c: sum(x * y for x, y in zip(a, c))
    f = unit([-5, -4, -7]); r = unit([-f[2], 0, f[0]])
    u = [r[1]*f[2]-r[2]*f[1], r[2]*f[0]-r[0]*f[2], r[0]*f[1]-r[1]*f[0]]
    d = [p[0]-5, p[1]-4, p[2]-7]; k = dot(d, f) * math.tan(math.radians(25))
    return (b['x'] + (dot(d, r) / (k * b['width'] / b['height']) + 1) * b['width'] / 2,
            b['y'] + (1 - dot(d, u) / k) * b['height'] / 2)

def rot(v, deg):  # Euler XYZ seperti three.js
    a, b, c = (math.radians(d) for d in deg)
    x, y, z = v
    x, y = x*math.cos(c)-y*math.sin(c), x*math.sin(c)+y*math.cos(c)
    x, z = x*math.cos(b)+z*math.sin(b), -x*math.sin(b)+z*math.cos(b)
    y, z = y*math.cos(a)-z*math.sin(a), y*math.sin(a)+z*math.cos(a)
    return [x, y, z]

add = lambda a, c: [x + y for x, y in zip(a, c)]
near = lambda a, c: all(abs(x - y) < .02 for x, y in zip(a, c))
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
        g = browser.new_page(viewport={'width': 1100, 'height': 700}); g.set_default_timeout(5000)
        errors = []; g.on('pageerror', lambda e: errors.append(str(e)))
        g.goto('http://localhost:5196/'); g.wait_for_timeout(1000)
        btn = lambda n: g.get_by_role('button', name=n, exact=True)
        objs = lambda: g.evaluate('window.__doc.objects')
        node = lambda n: next(o for o in objs() if o['name'] == n)
        title = lambda: g.locator('.inspect h2').inner_text() if g.locator('.inspect').count() else ''
        def tap(p): g.mouse.click(*screen(g, p)); g.wait_for_timeout(300)
        def empty():
            b = g.locator('canvas').bounding_box(); g.mouse.click(b['x'] + 10, b['y'] + 90); g.wait_for_timeout(300)
        def drag(p):
            x, y = screen(g, p); g.mouse.move(x, y); g.mouse.down(); g.mouse.move(x + 60, y - 30, steps=8); g.mouse.up(); g.wait_for_timeout(300)

        btn('+ Bola').click()
        before = node('Bola')['position']
        g.locator('.tree select').select_option(label='Kubus')
        bola, kubus = node('Bola'), node('Kubus')
        local = bola['position']
        check('induk terpasang', bola.get('parentId') == kubus['id'])
        check('child tampil bersarang di bawah parent', g.locator('.tree ul ul > li').count() == 1)
        check('posisi child di layar tidak pindah', near(add(kubus['position'], local), before))
        empty(); tap(kubus['position']); drag(kubus['position'])
        moved = node('Kubus')['position']
        check('parent bergeser', not near(moved, kubus['position']))
        check('nilai lokal child tetap', node('Bola')['position'] == local)
        empty(); tap(add(moved, local))
        check('child ikut pindah bersama parent', title() == 'Bola')
        btn('Kubus').click()
        check('child tidak bisa jadi induk parent-nya', g.locator('.tree select option').all_inner_texts() == ['Tanpa induk'])
        btn('Sembunyikan Kubus').click(); empty(); tap(add(moved, local))
        check('sembunyikan parent ikut menyembunyikan child', title() == '')
        btn('Tampilkan Kubus').click()
        btn('Kubus').click(); btn('Hapus').click()
        check('hapus parent menghapus child', objs() == [])
        btn('Undo').click()
        check('undo mengembalikan keduanya', len(objs()) == 2)
        btn('Kubus').click(); btn('Putar').click(); g.wait_for_timeout(300); drag(moved)
        angle = node('Kubus')['rotation']
        btn('Bola').click(); g.locator('.tree select').select_option('')
        check(f'lepas induk setelah parent diputar {angle}: posisi tetap', angle != [0, 0, 0] and near(node('Bola')['position'], add(moved, rot(local, angle))))
        check('tidak ada error', not errors)
finally:
    os.killpg(server.pid, signal.SIGTERM)
sys.exit(1 if fails else 0)
