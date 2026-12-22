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
 page.goto(url+'home.html')
 page.wait_for_timeout(600)
 tap=lambda id:page.locator('#'+id).tap(timeout=4000)
 for kind in ['door','window','bath','sofa']:
  page.select_option('#kind',kind)
  tap('place')
  page.locator('#view').tap(position={'x':90 if kind in ['door','bath'] else 260,'y':100 if kind in ['window','door'] else 230})
  print(page.inner_text('#status'))
 tap('undo');tap('redo');tap('save')
 print(page.evaluate("localStorage['home-project-v1']"))
 tap('mode');page.select_option('#roof','gable');tap('open')
 assert page.evaluate("JSON.parse(localStorage['home-project-v1']).items.length")==4
 tap('wall')
 page.locator('summary').tap()
 for y in ['0','2.15']:
  page.fill('#posX','4.12')
  page.fill('#posY',y)
  tap('point')
 tap('save')
 assert page.evaluate("JSON.parse(localStorage['home-project-v1']).walls[0]")==[4.12,0,4.12,2.15]
 with page.expect_download() as downloaded:
  tap('export')
 page.set_input_files('#file',{'name':'plan.json','mimeType':'application/json','buffer':downloaded.value.path().read_bytes()})
 page.wait_for_function("document.getElementById('status').textContent==='Проект открыт'")
 page.goto(url);page.wait_for_timeout(1200)
 assert page.evaluate("typeof chooseGarageCar==='function'")
 assert page.evaluate("typeof gl!=='undefined'&&!!gl")
 print(page.evaluate("document.querySelectorAll('[data-car]').length"))
 page.evaluate("loadDetailedCar('priora');vehicleLoads.get('priora')")
 assert page.evaluate("detailedCars.has('priora')")
 assert page.evaluate("bounceVelocity(5,-1,0,1).vx>4.5")
 page.evaluate("""()=>{
 window.sent=[];window.mic=document.createElement('button');document.body.append(mic);
 window.radioTest=DjalkaVoice.createVoiceRadio({button:mic,status:document.createElement('span'),mute:document.createElement('input'),id:()=>'a',ready:()=>true,blocked:()=>false,send:p=>{sent.push(p);return true},name:()=>'',validId:()=>true})
 mic.dispatchEvent(new PointerEvent('pointerdown',{pointerId:45,pointerType:'touch'}))
 }""")
 page.wait_for_function("sent.some(p=>p.type==='audio')",timeout=12000)
 page.evaluate("radioTest.release()")
 assert page.evaluate("sent.at(-1).type==='stop'")
 print('Voice capture OK')
 assert page.evaluate("""()=>{
 const id=crypto.randomUUID(),packet={id,x:0,z:0,speed:10,angle:0,car:'priora',instance:'test',seq:1,updated_at:'2026-01-01T00:00:00Z'}
 if(!acceptRemote(packet,'self',0)||acceptRemote(packet,'self',50))return false
 const p=remotePlayers.get(id)
 animateRemote(1,3900);const z=p.z;animateRemote(1,4050);animateRemote(1,5000)
 if(p.z<z||p.speed!==0)return false
 setRemote(id,{...packet,active:true,x:10,stamp:'2026-01-01T00:00:05Z'},5100,'db')
 if(p.tx!==10)return false
 applyRemoteRows(new Map(),10000)
 if(!remotePlayers.has(id))return false
 return acceptRemote({...packet,seq:2,x:12},10500)&&p.tx===12
 }""")
 print('Snapshot, duplicate, recovery OK')
 assert not errors,errors
 b.close()
