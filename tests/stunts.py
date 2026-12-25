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
 print(page.evaluate("""()=>{
 const check=(v,m)=>{if(!v)throw Error(m)}
 const [blue,red]=stunts.parks
 const start=(park,id,v=0)=>{
 stunts.clear();selectedCar=id==='excavator'?'white':id;excavatorActive=id==='excavator'
 ;[x,,z]=park.p(0,v,0);angle=park.A;speed=3;trail=[[x,z]];keys.gas=true;keys.brake=false;keys.left=keys.right=false
 }
 for(const park of stunts.parks){
 stunts.visible(park.p(0,0,2))
 for(const u of [0,park===blue?-25:130])for(let v=0;v<14;v+=.5){
 const [X,,Z]=park.p(u,v,0)
 check(!staticContact(X,Z,park.A,'dozer'),'obstacle '+[X,Z,u,v])
 }
 for(const c of park.columns){
 check(!marketReserved(c.x,c.z,3),'market')
 for(const {nodes} of park.tracks)for(const a of nodes)if(a.p[1]+3<c.h)check(Math.hypot(a.u-c.u,a.v-c.v)>8,'pier')
 }
 const [bx,,bz]=park.p(4,60,0)
 check(!staticContact(bx,bz,park.A,'m5'),'underpass')
 }
 const results=[]
 for(const id of Object.keys(carNames)){
 for(const park of [blue,red]){
 start(park,id)
 let jumps=0,loops=0,high=0,air=false,inverted=false,deck=false,seen=false
 const dt=id==='white'?.016:.05
 for(let i=0;i<17000;i++){
 update(dt)
 const r=stunts.active
 if(!r){if(seen)break;check(i*dt<6,'entry '+id+' '+[x,z]);continue}
 seen=true
 check(!r.fall,'fall '+id+' '+r.d)
 if(r.air&&!air)jumps++
 air=!!r.air
 const q=stunts.pose
 if(q.n[1]<-.9&&!inverted)loops++
 inverted=q.n[1]<-.9
 high=Math.max(high,q.p[1])
 const cam=stunts.camera(dt)
 check([...stunts.matrix(),...look(cam.desired,cam.target,cam.up)].every(Number.isFinite),'pose')
 if(id==='m5'&&i%900===0){
 drawScene(dt);check(gl.getError()===0,'GL')
 }
 if(r.deck){
 deck=true;check(q.p[1]===40,'deck')
 }else keys.left=keys.right=false
 }
 check(!stunts.active&&seen,'exit '+id)
 if(park===blue)check(deck&&Math.hypot(x+1241,z-1263.51)<6,'shop exit '+[x,z])
 else check(jumps===2&&loops===3&&high>59.8,'extreme '+[jumps,loops,high])
 }
 results.push(id)
 }
 const {finish,jumps}=stunts
 check(jumps.length===5,'launch count')
 for(const {p} of blue.tracks[1].nodes.filter((_,i)=>i%90===0))stunts.visible(p)
 for(const c of blue.columns){
   check(stunts.contact(vehicleBox(c.x+.4,c.z,0,'m5')),'column contact')
   const road=nearest(c.x,c.z)
   check(!road.s||road.d>road.s.w/2+3,'road clearance')
   check(jumps.every(j=>Math.hypot(c.x-j.p[0],c.z-j.p[2])>114),'clear landing')
 }
 for(let i=0;i<45;i++){
   const [X,,Z]=finish.p(0,i,0)
   check(!staticContact(X,Z,finish.A,'m5'),'street clearance '+i)
 }
 start(finish,'m5')
 for(let i=0;i<6500;i++){
   update(.05)
   if(i>35&&!stunts.active)break
 }
 check(!stunts.active&&Math.hypot(x-blue.x,z-blue.z)<10,'return '+[x,z])
 for(const reverse of [false,true])for(const j of jumps){
   start(reverse?finish:blue,'m5')
   let flip=false,bounce=false
   for(let i=0;i<5800;i++){
     update(.05)
     const r=stunts.active
     if(!r&&i>30)break
     if(!r)continue
     if(r.route===blue.tracks[1]&&!r.deck&&!r.flight&&Math.abs(r.d-j.d)<22)keys[reverse?'right':'left']=true
     if(r.flight){
       keys.left=keys.right=false
       flip||=stunts.pose.n[1]<-.9
       bounce||=r.flight.bounces>0&&stunts.pose.p[1]>.4
       check(stunts.valid(stunts.packet()),'flight sync')
     }
   }
   check(!stunts.active&&flip&&bounce&&!staticContact(x,z,angle,'m5')&&Math.hypot(x-j.p[0],z-j.p[2])<115,'landing '+[reverse,j.d,x,z,flip,bounce])
   const before=[x,z];update(.05);check(!stunts.active&&Math.hypot(x-before[0],z-before[1])>.1,'drive away')
 }
 start(blue,'m5',9)
 for(let i=0;i<40;i++)update(.05)
 keys.gas=false
 for(let i=0;i<160;i++)update(.05)
 check(speed===0,'stop on grade')
 const stopped=stunts.active.d
 keys.left=true
 for(let i=0;i<70;i++){
   keys.gas=speed<4
   update(.05)
   if(stunts.active.yaw>2.8)break
 }
 keys.left=false;keys.gas=true
 for(let i=0;i<15;i++)update(.05)
 check(stunts.active.d<stopped&&Math.cos(stunts.active.yaw)<-.9,'U-turn')
 start(red,'white',9)
 for(let i=0;i<130;i++){update(.05);if(stunts.pose.n[1]<-.4)break}
 check(stunts.pose.n[1]<-.4,'loop')
 const packet={id:crypto.randomUUID(),x,z,angle,car:'white',speed,instance:'ride',seq:1,ride:stunts.packet()}
 check(acceptRemote(packet,'self'),'accept')
 const peer=remotePlayers.get(packet.id)
 check(stunts.peer(peer)[5]<-.4&&peer.height>20,'peer inversion')
 remotePlayers.delete(packet.id)
 const row={...racingPayload(packet.id),walker:{ride:packet.ride}}
 const rp=racingRows([row],'other').players.get(packet.id)
 check(rp.height>20&&stunts.peer(rp)[5]<-.4,'REST orientation')
 check(!stunts.valid([12,0,0,1,0,0,1]),'invalid frame')
 speed=1;keys.gas=false;update(.05)
 check(stunts.active.fall,'detach')
 for(let i=0;i<42;i++)update(.05)
 check(stunts.active&&!stunts.active.fall&&stunts.pose.p[1]<15,'checkpoint')
 start(blue,'m5',9)
 keys.right=true
 for(let i=0;i<80;i++){
   update(.05);check(Math.abs(stunts.active.u)<=4.71,'guard rail')
 }
 check(Math.abs(stunts.active.u)>4,'rail contact')
 drawMap();openGarageMap();drawGarageMap();closeGarage()
 return results
 }"""))
 assert not errors,errors
 b.close()
