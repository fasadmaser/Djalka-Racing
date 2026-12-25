"""Offline map regression. Optionally pass a local public map snapshot JSON array."""
from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import threading
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:%s/'%server.server_port
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
 page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
 errors=[]
 page.on('pageerror',lambda e: (errors.append(str(e)),print('ERR',e)))
 page.on('console',lambda msg:print(msg.text[:130]) if msg.type=='warning' else None)
 import json,sys
 page.add_init_script("sessionStorage.setItem('djalka.intro.v1','1')")
 page.goto(url,timeout=120000,wait_until="domcontentloaded")
 snapshot={'positions':{},'buildings':[],'shops':[]}
 if len(sys.argv)>1:
  with open(sys.argv[1]) as f:
   snapshot=json.load(f)[0]['snapshot']
 else:
  for shop_id,name,x,z in [
    ('55554177-7516-48ed-8473-eb93d8bb5248','Ремонт авто',-1001.225,719.494),
    ('b33e2b07-78c0-421d-b7af-0797a3078580','Ремонт авто',681,382),
    ('793f73e4-cb8c-4e55-8019-813ea5fa1cc2','Шиномонтаж',819,277),
    ('d8c7f4d4-c9ea-451d-8c6f-463c7345f100','ГБО',729,327),
    ('fa6c16ef-2fda-4bab-a155-d9daae0a0619','Спец техника',-739.934,511.09)
  ]:
   snapshot['shops'].append(dict(id='market-'+shop_id,name=name,x=x,z=z,a=0,url='https://example.org/'))
 page.evaluate("""s=>{window.drawScene=render;render=()=>{};begin();closeGarage();movePositions=s.positions;customBuildings=s.buildings.map(movedPosition);marketBuildings=s.shops.map(movedPosition);rebuildBuildings()}""",snapshot)
 page.set_default_timeout(180000)
 page.evaluate("""()=>{
 window.v=mansion;window.pos=(u,d)=>{const p=v.world(u,d);x=p.x;z=p.z;speed=0;angle=1.7553094363;eye=null;trail=[[x,z]]}
 window.check=(val,msg)=>{if(!val)throw Error(msg)}
 pos(4,-5);drawScene(.016)
 }""")
 print("Loading showroom")
 page.evaluate("Promise.all(mansion.bays.map(b=>vehicleLoads.get(b.car)))")
 print(page.evaluate("""()=>{
 const frame=()=>{drawScene(.016);check(!gl.getError(),'GL')}
 const walk=(u,d)=>{const p=v.world(u,d);check(walkClear(p.x,p.z),'blocked '+[u,d,marketWalker.y]);Object.assign(marketWalker,p)}
 const line=(u,d)=>{let [a,b]=v.local(marketWalker.x,marketWalker.z),n=Math.ceil(Math.hypot(u-a,d-b)/.1);for(let i=1;i<=n;i++)walk(a+(u-a)*i/n,b+(d-b)*i/n)}
 check(v.bays.every(b=>sportDraw.has(b.car)),'missing GLB')
 pos(1.6,-.6);walkToggle.click();check(marketWalker,'exit street')
 line(4,9);updateBuildingEntry();check($('buildingEnter').href===v.shop(x,z).url,'link');frame()
 line(4,-.6);walkToggle.click();check(!marketWalker,'enter own')
 pos(-9,-4);keys.gas=true
 for(let i=0;i<300;i++){update(.03);if(v.level?.deck)break}
 check(v.level?.deck,'ramp '+v.local(x,z));frame()
 for(let i=0;i<69;i++)update(.03)
 speed=0;clearKeys();walkToggle.click()
 check(marketWalker?.y===5,'park');frame()
 line(5,16);line(-1.15,13.1);v.ui(.03);check(!$('villaAction').hidden,'car button')
 const prev=selectedCar;$('villaAction').click()
 check(!marketWalker&&selectedCar==='m8'&&prev==='m5','swap')
 walkToggle.click();check(marketWalker,'exit parking')
 line(-3.6,14);line(11,14);line(11,11);line(13.5,11);line(13.5,24);check(marketWalker.y===10,'third')
 line(10,24);line(10,12.6);line(13.5,12.6);line(13.5,24);check(marketWalker.y>15,'roof')
 line(6,24);line(4,19);v.ui(.01);$('villaAction').click()
 check(v.flying,'board')
 const lift=document.querySelector('#villaFlight button')
 lift.setPointerCapture=()=>{};lift.onpointerdown({preventDefault(){},pointerId:1})
 for(let i=0;i<120;i++)v.ui(.05)
 lift.onpointerup()
 keys.gas=true;for(let i=0;i<50;i++)v.ui(.05);keys.gas=false
 check(Math.hypot(marketWalker.x-v.home.x,marketWalker.z-v.home.z)>70,'fly')
 frame();check(bazaar.packet().fly,'net')
 $('villaFlight').lastChild.click();for(let i=0;i<300;i++)v.ui(.05)
 check(marketWalker.y===v.roof,'landing');$('villaAction').click();check(!v.flying,'disembark')
 line(6,24);line(13.5,24);line(13.5,12.6);check(marketWalker.y===10,'down third')
 line(10,12.6);line(10,24);line(13.5,24);line(13.5,11);check(marketWalker.y===5,'down second')
 line(11,14);line(-1.15,14);line(-1.15,13);walkToggle.click();check(!marketWalker,'return car')
 keys.brake=true;for(let i=0;i<200&&v.local(x,z)[1]<19.2;i++)update(.03);keys.left=true;for(let i=0;i<60&&angle>1.75531+Math.PI/2;i++)update(.03);keys.left=false;
 for(let i=0;i<260;i++){update(.03);if(!v.level)break}
 check(!v.level,'descend '+[...v.local(x,z),angle,speed]);frame()
 return [selectedCar,v.local(x,z)]
 }"""))
 assert not errors,errors
 b.close()
