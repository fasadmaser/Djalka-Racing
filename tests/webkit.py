from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import threading
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:%s/'%server.server_port
with sync_playwright() as pw:
 b=pw.webkit.launch(executable_path=pw.webkit.executable_path)
 page=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
 page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
 errors=[]
 page.on('pageerror',lambda e: (errors.append(str(e)),print('ERR',e)))
 page.on('console',lambda msg:print(msg.text[:130]) if msg.type=='warning' else None)
 page.goto(url+'voice-radio.js')
 page.set_content('<button id="speak">Speak</button>')
 page.add_script_tag(url=url+'voice-radio.js')
 page.evaluate("""()=>{
 const fake=async()=>{
  const ac=new AudioContext(),osc=ac.createOscillator(),out=ac.createMediaStreamDestination()
  osc.connect(out);osc.start();await ac.resume()
  return out.stream
 }
 Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:fake}})
 window.sent=[]
 window.radioTest=DjalkaVoice.createVoiceRadio({button:speak,status:document.createElement('span'),mute:document.createElement('input'),id:()=>'a',ready:()=>true,blocked:()=>false,position:()=>({x:0,z:0}),audible:()=>true,send:p=>{sent.push(p);return true},name:()=>'',validId:()=>true})
 }""")
 page.locator('#speak').focus()
 page.keyboard.down('Space')
 page.wait_for_timeout(1200)
 page.keyboard.up('Space')
 print(page.evaluate("sent.map(s=>s.type)"))
 assert page.evaluate("sent.some(p=>p.type==='audio')&&sent.at(-1).type==='stop'")
 assert not errors,errors
 b.close()
