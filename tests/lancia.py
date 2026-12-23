"""Run from repository root with python tests/lancia.py."""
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
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
    errors, loads = [], []
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('console',lambda m:print(m.text[:180]) if 'Lancia GLB' in m.text else None)
    page.on('request',lambda r:loads.append(r.url) if 'lancia_037' in r.url else None)
    page.add_init_script("sessionStorage.setItem('djalka.intro.v1','1')")
    page.goto(url)
    page.wait_for_function('real && !!world')
    assert not loads
    page.evaluate('begin();garagePoint={x,z};openGarageMenu()')
    page.locator('[data-car=lancia037]').tap()
    page.wait_for_function("selectedCar==='lancia037' && !!drawLancia",timeout=60000)
    assert page.evaluate("localStorage['djalka-racing-car-v3'].includes('lancia037')")
    page.evaluate("render(.016)")
    assert page.evaluate('document.querySelector("[data-car=lancia037] img").naturalWidth>0')
    result=page.evaluate("""()=>{
      const initial=angle;
      keys.gas=keys.right=true;
      for(let i=0;i<30;i++){update(1/60);stepVehicleVisuals(1/60)}
      const v=speed, delta=angle-initial, part=ownVehicleParts()[0][0];
      keys.gas=keys.right=false;keys.brake=true;update(.05);
      render(.016);clearKeys();
      return [v,delta,part.steer,part.phase,speed,gl.getError()]
    }""")
    print(result)
    v,delta,steer,phase,after,error=result
    assert v>after and delta<0 and steer<0 and phase!=0 and error==0
    for car in ['priora','white','lancia037']:
        assert page.evaluate("""id=>{
          speed=0;garagePoint={x,z};openGarageMenu();
          chooseGarageCar(id);closeGarage();render(.016);
          return selectedCar===id && gl.getError()===0
        }""",car)
    assert not errors and len(loads)==1,(errors,loads)
    page.reload()
    page.wait_for_function("selectedCar==='lancia037' && !!drawLancia",timeout=60000)
    assert page.evaluate('render(.016);gl.getError()===0') and not errors,errors
    browser.close()
