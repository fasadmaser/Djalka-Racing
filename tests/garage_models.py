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
 page.add_init_script("localStorage.setItem('djalka-racing-car-v3',JSON.stringify('dozer'));sessionStorage.setItem('djalka.intro.v1','1')")
 page.goto(url)
 page.evaluate("begin();garagePoint={x,z};openGarageMenu()")
 assert page.evaluate("selectedCar==='m5' && document.querySelectorAll('[data-car]').length===5")
 page.wait_for_function("sportDraw.has('m5')",timeout=60000)
 page.route("**/*supra*.glb",lambda r:r.abort(),times=1)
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
 page.wait_for_function('!tunePreviewDirty')
 page.locator('#paintSwatches button').nth(4).tap()
 page.locator('#tuneSave').tap()
 assert page.evaluate("ownTuneFor('m5').paint==='#e21c28' && !ownTuneFor('m5').factory")
 before=page.evaluate('tuneAngle')
 box=page.locator('#tunePreview').bounding_box()
 client=page.context.new_cdp_session(page)
 for event,offset in [('touchStart',10),('touchMove',box['width']-10),('touchEnd',0)]:
  client.send('Input.dispatchTouchEvent',dict(type=event,touchPoints=[dict(x=box['x']+offset,y=box['y']+60)] if offset else []))
 page.wait_for_function('a=>tuneAngle-a>Math.PI*2',arg=before)
 page.evaluate("saveLocal('djalka-player-name-v1','Test')")
 page.locator('#garageExit').tap()
 page.wait_for_function('!garageModal',timeout=8000)
 assert page.evaluate("!garageModal && gl.getError()===0")
 assert not errors,errors
 print('GLB retry and draw OK')
 b.close()
