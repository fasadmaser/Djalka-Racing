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
 page.goto(url)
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
 const p=autoDriveSite,at=(u,v)=>[p.x+u*p.c+v*p.s,p.z-u*p.s+v*p.c];
 const check=(v,s)=>{if(!v)throw Error(s)};
 const clear=(q,a,what)=>check(!staticContact(...q,a,'g63'),what+JSON.stringify(q));
 for(let v=-62;v<=14;v+=.5)clear(at(0,v),p.a,'access');
 for(let i=0;i<64;i++){
  const t=i*Math.PI/32;clear(at(17+10*Math.cos(t),5+10*Math.sin(t)),p.a-t,'turn');
 }
 for(const u of [-40,-33.6,-27.2,-20.8,-14.4,-8,13,21,29,37])
  for(let v=8;v<31;v+=.5)clear(at(u,v),p.a,'garage');
 const workshop=marketBuildings.find(isDriveInRepair);
 if(workshop){
  const a=buildingAngle(workshop.x,workshop.z);
  for(let i=-12;i<=1;i+=.25)clear([workshop.x+Math.sin(a)*i,workshop.z+Math.cos(a)*i],a,'repair');
  check(stationSigns().length===3&&!autoShopKind(workshop),'shops');
 }
 let count=0;
 for(const seg of segments)for(let i=0;i<seg.l;i+=2){
  clear([seg.a[0]+seg.dx*i/seg.l,seg.a[1]+seg.dz*i/seg.l],Math.atan2(seg.dx,seg.dz),'road');
  count++
 }
 const protectedFence=houses.filter(h=>h.indestructible);
 check(protectedFence.some(h=>Math.hypot(h.x-2755.6,h.z-1055.3)<1),'mosque');
 check(protectedFence.every(h=>!damageHouse(h)&&!h.destroyed),'fences');
 check(marketReserved(MARKET_SITE.rx+MARKET_SITE.nx*207,MARKET_SITE.rz+MARKET_SITE.nz*207),'market');
 const villa=marketBuildings.find(b=>b.id===SPECIAL_VILLA_ID);
 if(villa){
  const pos=specialVillaPose(villa);
  check(closestGarageRoad(pos.x-3*Math.sin(pos.a),pos.z-3*Math.cos(pos.a)).d<closestGarageRoad(pos.x,pos.z).d,'facade');
 }
 check(junctionSigns.some(j=>j.arms.some(q=>q.name.includes('Белимханова'))),'junction');
 check(roads.some(r=>r.name.includes('Белимханова')),'street');
 const saved=marketBuildings;
 marketBuildings=Array.from({length:24},(_,i)=>({id:'market-test'+i,name:'Магазин '+i,x:11.5+i,z:0}));
 mapLayers.mini.shops=mapLayers.large.shops=false;
 for(const d of [500,180,60,35,180,35]){
  updateShopSigns([23,d*.7,d],[23,7,0],true);
  const nodes=[...$('shopSigns').children].filter(n=>n.dataset.id.startsWith('market-test'));
  check(nodes.length===24,'visible '+d+' '+nodes.length);
  if(d>=180)check(nodes.every(n=>n.lastElementChild.hidden),'compact');
  else check(nodes.some(n=>!n.lastElementChild.hidden),'names');
  const boxes=nodes.map(n=>n.getBoundingClientRect());
  for(let i=0;i<boxes.length;i++)for(const b of boxes.slice(0,i)){
   const a=boxes[i];check(a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom,'overlap')
  }
 }
 marketBuildings=saved;
 const [X,Z]=at(14,-4);
 x=X;z=Z;angle=p.a;speed=10;keys.right=true;driveSlip=driftBoost=driftHold=smoothSteer=0;
 for(let i=0;i<15;i++)update(.016);
 check(Math.abs(driveSlip)>.001&&Math.abs(driveSlip)<.35,'station drift');
 clearKeys();speed=0;

 return {vertices:world.n,count,fences:protectedFence.length,roads:roads.length,signs:roadsideSigns().length,homes:houses.filter(h=>h.procedural).length}
 }"""))
 assert page.evaluate('''async()=>{
  for(const [X,Z] of [[782,257],[-732,507],[2755,1055],[-366,-240]]){
   x=X;z=Z;eye=null;drawScene(.016);
   if(gl.getError()!==0)return false
  }
  openGarageMap();drawGarageMap();drawMap();closeGarage();
  garagePoint={x,z};speed=0;openGarageMenu();chooseGarageCar('white');
  await vehicleLoads.get('white');
  $('paintSwatches').children[4].click();
  const paint=tuneDraft.paint;chooseGarageCar('white');
  $('tuneSave').click();
  return ownTuneFor('white').paint===paint&&paint==='#e21c28'
 }''')
 assert not errors,errors
 b.close()
