from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import threading
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:%s/'%server.server_port
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--allow-loopback-in-peer-connection','--no-sandbox','--enable-unsafe-swiftshader','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
 page=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
 page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
 errors=[]
 page.on('pageerror',lambda e: (errors.append(str(e)),print('ERR',e)))
 page.on('console',lambda msg:print(msg.text[:130]) if msg.type=='warning' else None)
 page.add_init_script("sessionStorage.setItem('djalka.intro.v1','1')")
 page.goto(url)
 page.evaluate("begin();garagePoint={x,z};openGarageMenu()")
 page.route("**/*.glb",lambda r:r.abort(),times=1)
 page.evaluate("chooseGarageCar('supra')")
 page.wait_for_function("!vehicleLoads.has('supra')",timeout=30000)
 for car in ['lancia037','supra','m5','m8','bolide','m5']:
  print(car)
  page.evaluate("id=>{garagePoint={x,z};openGarageMenu();document.querySelector('[data-car='+id+']').click()}",car)
  page.wait_for_function("id=>selectedCar===id",arg=car,timeout=75000)
  assert page.evaluate('''id=>{
    const v=racingSpeedStep(.1,10,true,false,id,true,false);
    const stop=racingSpeedStep(.1,v,false,true,id,true,false);
    const p={car:id,x,z,angle,steer:.21,wheelPhase:.5};
    const [[mesh,mat]]=peerVehicleParts(p);
    render(.016);
    draw(mesh,mat);
    return v>10&&stop<v&&(mesh.supra||mesh.lancia)&&
      getSaved('djalka-racing-car-v3','')===id&&gl.getError()===0
  }''',car)
  assert page.evaluate('render(.016);gl.getError()===0')
 assert not errors,errors
 print('GLB retry and draw OK')
 b.close()
