from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import threading
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:%s/'%server.server_port
with sync_playwright() as pw:
 b=pw.firefox.launch()
 errors=[]
 page=b.new_page(viewport={'width':320,'height':480})
 page.on('pageerror',lambda e:(print(e),errors.append(str(e))))
 page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
 page.add_init_script("sessionStorage.setItem('djalka.intro.v1','1')")
 page.goto(url,timeout=120000,wait_until='domcontentloaded')
 page.evaluate('render=()=>{}');print('Second player')
 other=b.new_page(viewport={'width':320,'height':480})
 other.on('pageerror',lambda e:(print(e),errors.append(str(e))))
 other.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
 other.add_init_script("sessionStorage.setItem('djalka.intro.v1','1')")
 other.goto(url,timeout=120000,wait_until='domcontentloaded');other.evaluate('render=()=>{}');print('Loaded')
 for tab in [page,other]:
  tab.evaluate("real=true;document.getElementById('pairBtn').click()")
 def exchange(src,dst,action):
  print(action)
  src.evaluate("a=>document.getElementById('pair-'+a).click()",action)
  src.wait_for_function("a=>document.getElementById('pairCode').value.includes(a)",arg=action,timeout=10000,polling=100)
  print('Candidates',src.input_value('#pairCode').count('candidate:'))
  dst.evaluate("v=>document.getElementById('pairCode').value=v",src.input_value('#pairCode'))
 exchange(page,other,'offer')
 exchange(other,page,'answer')
 page.evaluate("document.getElementById('pair-finish').click()")
 for tab in [page,other]:
  tab.wait_for_timeout(1500);print(tab.evaluate("[real,document.hidden,raceNet.ready(),remotePlayers.size,pairState.textContent]"))
  tab.wait_for_function("raceNet.ready()&&remotePlayers.size===1",timeout=15000,polling=100)
 page.evaluate("""()=>{
  const pt=bazaar.point(0,25);x=pt.x;z=pt.z;speed=0;angle=0;begin();
  $('settingsPanel').classList.add('hidden');walkToggle.click();
  if(!marketWalker)throw Error('exit failed')
 }""")
 other.wait_for_function("[...remotePlayers.values()].some(p=>p.walk)",timeout=6000)
 parked=other.evaluate("()=>{const p=[...remotePlayers.values()][0];return [p.tx,p.tz,p.walk.tz]}")
 page.evaluate("keys.gas=true;for(let i=0;i<24;i++)walkStep(.05);keys.gas=false;true")
 other.wait_for_function("([x,z,w])=>[...remotePlayers.values()].some(p=>p.tx===x&&p.tz===z&&Math.abs(p.walk?.tz-w)>2)",arg=parked,timeout=6000)
 page.evaluate("marketWalker.x=x+2.5;marketWalker.z=z;walkToggle.click();true")
 other.wait_for_function("[...remotePlayers.values()].some(p=>!p.walk)",timeout=6000)
 print('Remote walk, parked car and reentry OK')
 page.evaluate('''()=>{
 const park=stunts.parks[1];[x,,z]=park.p(0,9,0);angle=park.A;speed=6;keys.gas=true
 for(let i=0;i<140;i++){update(.05);if(stunts.pose?.n[1]<-.9)break}
 keys.gas=false;garageModal='map'
 }''')
 other.wait_for_function("[...remotePlayers.values()].some(p=>p.ride&&p.height>45&&stunts.peer(p)[5]<-.8)",timeout=10000)
 page.evaluate("stunts.clear();garageModal=null;speed=0")
 other.wait_for_function("[...remotePlayers.values()].some(p=>!p.ride)",timeout=10000)
 print('WebRTC inverted vehicle and return OK')
 page.evaluate('''()=>{
 const p=mansion.world(-9,-1);x=p.x;z=p.z;speed=5;angle=1.755309
 keys.gas=true;for(let i=0;i<110;i++){update(.05);if(mansion.level?.deck)break}
 speed=0;clearKeys();marketWalker={...mansion.world(4,19),a:0,y:mansion.roof,phase:0,pace:0}
 mansion.ui(.05);$('villaAction').click()
 mansion.receive([Date.now(),['m8',-1.2,10,3.14]])
 }''')
 other.wait_for_function("[...remotePlayers.values()].some(p=>p.ride&&p.height>4.8&&p.walk?.fly&&p.walk.y===mansion.roof)&&mansion.bays.length===1",timeout=12000)
 page.evaluate("mansion.reset();walkEnd();true")
 other.wait_for_function("[...remotePlayers.values()].some(p=>!p.walk&&!p.ride)",timeout=10000)
 print('Parking, helicopter and pilot sync OK')
 other.evaluate("window.received=[];const receive=voiceRadio.receive;voiceRadio.receive=p=>{received.push(p);receive(p)};true")
 page.evaluate("raceNet.voice({id:raceMe,v:1,stream:'test-a',seq:1,type:'audio',data:'////'})")
 other.wait_for_function("received.some(p=>p.type==='audio')",timeout=5000)
 page.evaluate("document.getElementById('pairStop').click()")
 other.wait_for_function("!raceNet.ready()",timeout=5000)
 print('WebRTC position, voice packet and disconnect OK')
 assert not errors,errors
 b.close()
