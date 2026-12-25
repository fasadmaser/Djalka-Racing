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
 page=b.new_page(viewport={'width':500,'height':700},has_touch=True,is_mobile=True)
 page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
 errors=[]
 page.on('pageerror',lambda e: (errors.append(str(e)),print('ERR',e)))
 page.on('console',lambda msg:print(msg.text[:130]) if msg.type=='warning' else None)
 page.add_init_script("sessionStorage.setItem('djalka.intro.v1','1')")
 page.goto(url)
 page.evaluate("begin();x=-327;z=-104;angle=0;speed=50")
 print(page.evaluate("""()=>{
  for(const id of ['m5','supra','dozer','excavator']){
   x=-327;z=-104;speed=50;
   driveContactMove(.35,id);
   if(z>-92||speed!==0||!watchtower.contact(-327,-89,0,id))throw Error('collision '+id+' '+z);
  }
  x=-327;z=-105;
  if(walkClear(-327,-89)||!walkClear(-321,-89))throw Error('walk');
  const labels=[],proto=CanvasRenderingContext2D.prototype,orig=proto.fillText;
  proto.fillText=function(t,...p){if(t==='Чеченская башня')labels.push(this.canvas.id);return orig.call(this,t,...p)};
  drawMap();openGarageMap();garageOverview();closeGarage();proto.fillText=orig;
  if(new Set(labels).size!==2)throw Error('labels '+labels);
  const sizes=[[-309,6,-65],[-327,210,-90]].map(e=>watchtower.soft(e)[0].n);
  if(sizes[0]<=sizes[1])throw Error('LOD');
  turbo=true;flightHeight=flightTarget=160;render(.016);turbo=false;flightHeight=0;
  if(gl.getError())throw Error('WebGL');
  return {sizes,labels};
 }"""))
 assert not errors,errors
 b.close()
