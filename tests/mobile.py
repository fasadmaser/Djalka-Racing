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
 page.add_init_script("sessionStorage.setItem('djalka.intro.v1','1')")
 page.goto(url,timeout=120000,wait_until="domcontentloaded")
 page.evaluate("window.renderGame=render;render=()=>{}")
 assert page.evaluate("typeof chooseGarageCar==='function'")
 assert page.evaluate("typeof gl!=='undefined'&&!!gl")
 print(page.evaluate("document.querySelectorAll('[data-car]').length"))
 page.evaluate("loadDetailedCar('priora');vehicleLoads.get('priora')")
 assert page.evaluate("detailedCars.has('priora')")
 assert page.evaluate("bounceVelocity(5,-1,0,1).vx>4.5")
 page.evaluate("""()=>{
 window.sent=[];window.mic=document.createElement('button');document.body.append(mic);
 window.radioTest=DjalkaVoice.createVoiceRadio({button:mic,status:document.createElement('span'),mute:document.createElement('input'),id:()=>'a',ready:()=>true,blocked:()=>false,position:()=>({x:0,z:0}),audible:()=>true,send:p=>{sent.push(p);return true},name:()=>'',validId:()=>true})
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
 assert page.evaluate("""async()=>{
  for(const id of TUNE_IDS.filter(id=>!sportSpecs[id])){
    loadDetailedCar(id);await vehicleLoads.get(id);
    if(!tuneParts(id,{...defaultTune(id),paint:'#123456'})?.length)throw Error('legacy '+id);
  }
  speed=0;garagePoint={x,z};openGarageMenu();
  for(const id of Object.keys(sportSpecs)){
   if(!chooseGarageCar(id))throw Error(id);
   await vehicleLoads.get(id);
   if(selectedCar!==id||!(id==='supra'?drawSupra:id==='lancia037'?drawLancia:sportDraw.has(id)))throw Error('Missing '+id);
   $('tunePaint').value='#123456';$('tunePaint').dispatchEvent(new Event('input'));
   if(tuneDraft.paint!=='#123456'||tuneDraft.factory)throw Error('paint '+id);
  }
  closeGarage();renderGame(.016);drawMap();openGarageMap();drawGarageMap();closeGarage();
  return gl.getError()===0
 }""")
 print('Garage, paint and maps OK')
 assert page.evaluate("""()=>{
  const net=raceNet,me=raceMe,guest=crypto.randomUUID(),id=crypto.randomUUID();
  raceNet={ready:()=>true,race:()=>true};raceMe=crypto.randomUUID();real=true;
  const start={x,z},finish={x:x+100,z};
  raceState={host:raceMe,id,start,finish,phase:'invite'};
  raceReceive({type:'accept',id,from:guest});
  if(raceState.phase!=='meet')return false;
  remotePlayers.set(guest,{x,z,height:0,speed:0,active:true,received:performance.now()});
  raceStep();if(raceState.phase!=='count'||!raceBlocked())return false;
  raceState.until=Date.now()-1;raceStep();if(raceState.phase!=='run')return false;
  remotePlayers.get(guest).x=finish.x;raceStep();
  const won=raceState.phase==='done'&&raceState.winner===guest;
  remotePlayers.delete(guest);raceState=null;raceNet=net;raceMe=me;
  return won
 }""")
 print('Challenge, staging, countdown, start and finish OK')
 page.keyboard.press('KeyW')
 assert page.evaluate("""()=>{
  begin();clearKeys();
  const v=(s,g,b)=>racingSpeedStep(.05,s,g,b,'white',true,false);
  if(v(0,true,false)<=0||v(8,false,true)>=8||v(0,false,true)>=0||v(.1,true,true)!==0)return false;
  const before=driveView;$('cam').click();if(driveView===before)return false;
  $('turbo').click();keys.brake=true;const yaw=flightYaw;
  updateFlight(.05);updateFlight(.05);clearKeys();
  if(!turbo||flightHeight<=0||Math.abs(flightYaw-yaw)>.001)return false;
  turbo=false;flightHeight=0;flightUI();
  $('engineVolume').value='65';engineSettings();
  return engineVol===65&&engineAudio.ctx.state==='running'
 }""")
 print('Pedals, camera, flight and engine OK')
 assert page.evaluate("""()=>{
  const WS=window.WebSocket,now=Date.now(),sockets=[];
  class Socket{
   constructor(){sockets.push(this);this.readyState=1;this.bufferedAmount=0}
   send(raw){this.last=JSON.parse(raw)}
   close(){this.readyState=3}
   join(){this.onopen();this.onmessage({data:JSON.stringify({...this.last,event:'phx_reply',payload:{status:'ok'}})})}
  }
  window.WebSocket=Socket;
  try{
   const client=racingRealtime(()=>{},()=>{});
   client.tick('test',now);sockets[0].join();
   if(!client.ready())return false;
   client.tick('test',now+5100);client.tick('test',now+10500);
   if(client.ready())return false;
   client.tick('test',now+12000);sockets[1].join();
   return client.ready()&&sockets[0].readyState===3
  }finally{window.WebSocket=WS}
 }""")
 print('Missed heartbeat and reconnect OK')
 assert page.evaluate("""()=>{
  real=true;started=true;turbo=false;flightHeight=0;policeUntil=policeGrace=0;
  initPatrols();const patrol=patrols[0];x=patrol.x;z=patrol.z;
  policeViolation();if(!patrol.chase)return false;
  policeEndChase();if(patrol.chase)return false;
  const row={...racingPayload('db-peer'),walker:{x,z,a:0,pace:2},speed:999};
  const apply=()=>applyRemoteRows(racingRows([row],'self').players);
  apply();const p=remotePlayers.get(row.id);bazaar.animate(p,.02,5200);
  if(!p.walk||p.speed>vehicleSpeedLimit(row.car))return false;
  row.walker=null;row.updated_at=new Date(Date.now()+1000).toISOString();apply();
  return !p.walk
 }""")
 print('Police pursuit, DB walking fallback and speed cap OK')
 assert page.evaluate('''()=>{
  raceMe=crypto.randomUUID();garageModal=false;
  const id=crypto.randomUUID();
  raceState={phase:'done',id,winner:raceMe};raceRecord();
  raceResultId=null;raceRecord();
  return raceWins()===1
 }''')
 print('Duplicate victory ignored')
 assert not errors,errors
 b.close()
