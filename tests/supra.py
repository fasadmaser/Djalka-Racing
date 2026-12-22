"""Run from repository root with python tests/supra.py."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import threading
from playwright.sync_api import sync_playwright

class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

server = ThreadingHTTPServer(('127.0.0.1', 0), Handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',
        args=['--no-sandbox','--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width':760,'height':390},has_touch=True,is_mobile=True)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    def instrument(route):
        source = route.fetch().text()
        assert 'rig=await loadSupra' in source
        route.fulfill(content_type='text/html', body=source.replace('rig=await loadSupra', """
          window.checkRig=()=>({
            wheels:rig.wheels.map(({wheel,pivot})=>[
              pivot.rotation.y,wheel.quaternion.toArray(),pivot.position.toArray()
            ]),
            frames:renderer.info.render.frame,
            radius:camera.position.distanceTo(car.position),
            viewAngle,orbit,angle,speed
          });
        """ + "rig=await loadSupra"))
    page.route('**/*.js*',lambda route:route.abort())
    page.route('**/test-supra.html*', instrument)
    page.goto(url+'test-supra.html')
    page.wait_for_selector('#msg',state='detached',timeout=60000)
    initial = page.evaluate('checkRig()')
    page.wait_for_timeout(250)
    assert page.evaluate('checkRig().frames') == initial['frames']
    for direction, sign in [('left',1), ('right',-1)]:
        page.locator('#reset').tap()
        page.keyboard.down('Arrow'+direction.title())
        page.mouse.move(696,335)
        page.mouse.down()
        page.wait_for_function('checkRig().speed>1')
        state = page.evaluate('checkRig()')
        page.mouse.up()
        page.keyboard.up('Arrow'+direction.title())
        assert state['angle']*sign > 0
        for i, (steer, rotation, center) in enumerate(state['wheels']):
            assert (steer*sign>0 if i<2 else steer==0)
            assert rotation != initial['wheels'][i][1]
            assert center == initial['wheels'][i][2]
        page.keyboard.down('ArrowDown')
        page.wait_for_function('checkRig().speed<0.5')
        page.keyboard.up('ArrowDown')
    page.locator('#reset').tap()
    for i in range(4):
        page.locator('#view').tap()
        page.wait_for_function('i=>checkRig().viewAngle>=i*Math.PI/2',arg=i+1)
        assert abs(page.evaluate('checkRig().radius')-initial['radius'])<.01
    assert not errors, errors
    # Simulate a network failure and recover using the low-memory link.
    page.route("**/*.glb",lambda r:r.abort(),times=1)
    page.reload()
    page.locator("#msg button").tap(timeout=15000)
    page.wait_for_url("**/*lite=*")
    page.wait_for_selector('#msg',state='detached',timeout=60000)
    assert len(page.evaluate("checkRig().wheels")) == 4
    assert not errors, errors
    browser.close()
