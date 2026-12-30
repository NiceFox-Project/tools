"""Tes layout: tidak ada yang melebar keluar layar. python3 tests/layout.py"""
import os, signal, subprocess, sys, time
from playwright.sync_api import sync_playwright

server = subprocess.Popen('npx vite --port 5198 --strictPort', shell=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
time.sleep(4)
fails = 0
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
        for w in (360, 390, 730, 800, 1100):
            g = b.new_page(viewport={'width': w, 'height': 700}); g.goto('http://localhost:5198/'); g.wait_for_timeout(1000)
            g.get_by_role('button', name='+ Kubus').click(); g.wait_for_timeout(300)
            bad = g.evaluate("[...document.querySelectorAll('.app,.top,.view,.bar,.toggle')].filter(e => e.offsetWidth && (e.getBoundingClientRect().right > innerWidth + 1 || e.getBoundingClientRect().left < -1)).map(e => e.className)")
            print('FAIL' if bad else 'PASS', f'layout muat di layar {w}px', bad or ''); fails += bool(bad)
            g.close()
finally:
    os.killpg(server.pid, signal.SIGTERM)
sys.exit(1 if fails else 0)
