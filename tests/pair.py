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
 page.goto(url)
 page.evaluate('render=()=>{}');print('Second player')
 other=b.new_page(viewport={'width':320,'height':480})
 other.on('pageerror',lambda e:(print(e),errors.append(str(e))))
 other.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
 other.goto(url);other.evaluate('render=()=>{}');print('Loaded')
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
 other.evaluate("window.received=[];const receive=voiceRadio.receive;voiceRadio.receive=p=>{received.push(p);receive(p)};true")
 page.evaluate("raceNet.voice({id:raceMe,v:1,stream:'test-a',seq:1,type:'audio',data:'////'})")
 other.wait_for_function("received.some(p=>p.type==='audio')",timeout=5000)
 page.evaluate("document.getElementById('pairStop').click()")
 other.wait_for_function("!raceNet.ready()",timeout=5000)
 print('WebRTC position, voice packet and disconnect OK')
 assert not errors,errors
 b.close()
