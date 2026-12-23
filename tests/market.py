"""Run from the repo root. Optional MARKET_DATA contains previously read public JSON."""
import json, os, threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from urllib.parse import urlparse,parse_qs
from playwright.sync_api import sync_playwright

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

http=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=http.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{http.server_port}/'
root=os.getenv('MARKET_DATA')
if root:
    shops,items,pictures,snapshot=[json.loads((Path(root)/f).read_text()) for f in ('businesses3.json','products3.json','photos3.json','map2.json')]
else:
    shops=[dict(name='Программист',id='fixture',x=1095,y=3574,category='Услуги')]
    items=[dict(id='item',business_id='fixture',name='Тест',price=23,unit='шт.',article=1,available=True)]
    pictures=[dict(id='item',photo='',detail_text='Тестовое описание')]
    snapshot=[]
photos={p['id']:p for p in pictures}
sample=next((p for p in items if photos[p['id']].get('photo')),items[0])
def route(r):
    if r.request.url.startswith(url): return r.continue_()
    u=urlparse(r.request.url)
    if r.request.method=='OPTIONS':
        return r.fulfill(status=204, headers={'access-control-allow-origin':'*','access-control-allow-headers':'*'})
    if r.request.method!='GET': return r.abort()
    table=u.path.split('/')[-1]
    q=parse_qs(u.query)
    data=[]
    if table=='products':
        data=[photos[q['id'][0][3:]]] if 'id' in q else items
    if table=='businesses':
        data=shops
    if table=='racing_map_publication':
        data=snapshot or [dict(version=0)]
    r.fulfill(json=data,headers={'access-control-allow-origin':'*'})

with sync_playwright() as pw:
    if os.getenv('WEBKIT_BIN'):
        browser=pw.webkit.launch(executable_path=os.environ['WEBKIT_BIN'])
    else:
        browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
    page.route('**/*',route)
    errors=[]
    page.on('pageerror',lambda e: (print('ERR',e),errors.append(str(e))))
    page.add_init_script("sessionStorage.setItem('djalka.intro.v1','1')")
    page.goto(url,timeout=90000)
    page.evaluate('window.sceneRender=render;render=()=>{};true')
    page.wait_for_function('marketReady&&bazaar.revision>0',timeout=60000)
    assert page.evaluate('new Set(marketStalls.map(s=>s.shop?.id).filter(Boolean)).size')==len(shops)
    assert page.evaluate('marketStalls.filter(s=>s.shop).length')==len(shops)
    print('Shops',len(shops),'items',len(items))
    def tap(css):
        page.locator(css).first.tap(timeout=7500)
    tap('#settingsToggle')
    tap('#catalogMenu')
    assert page.locator('.product').count()==len(items)
    page.locator('#bazaarBody select').select_option(shops[0]['category'])
    assert page.locator('#bazaarBody section').count()==sum(s['category']==shops[0]['category'] for s in shops)
    page.locator('#bazaarBody select').select_option('')
    page.fill('#bazaarBody input',str(sample['article']).zfill(4))
    tap('.product')
    assert sample['name']==page.inner_text('#bazaarTitle')
    assert str(int(sample['price'])) in page.inner_text('#bazaarBody')
    assert page.locator('#bazaarBody a').get_attribute('href').endswith('?shop='+sample['business_id'])
    if photos[sample['id']].get('photo'):
        page.wait_for_function("document.querySelector('.photos img')?.naturalWidth>0")
        assert page.locator('.photos img').first.evaluate("n=>getComputedStyle(n).objectFit==='contain'")
    tap('#bazaarClose')
    print('Category, search, product, link OK')
    page.evaluate("""()=>{
      const pt=bazaar.point(0,25);x=pt.x;z=pt.z;speed=0;angle=0;walkStep(.01);
      garageLatch=true
    }""")
    tap('#marketWalkToggle')
    page.wait_for_function("!!marketWalker&&!document.getElementById('marketRun').hidden")
    tap('#marketRun')
    page.evaluate("()=>{eye=null;sceneRender(.016);if(gl?.getError())throw Error('market render')}")
    assert page.evaluate("""()=>{
      const X=x,Z=z;keys.gas=true;
      for(let i=0;i<32;i++)walkStep(.05);
      keys.gas=false;walkStep(.01);
      const w=marketWalker;
      if(x!==X||z!==Z||w.phase<12||besideCar()||walkToggle.style.display!=='none')return false;
      walkToggle.click();if(!marketWalker)return false;
      const s=marketStalls.find(s=>s.shop),p=MARKET_SITE;
      const u=s.x+3*p.nx,v=s.z+3*p.nz;
      if(!walkClear(u,v)||!staticContact(u,v,0,'white'))return false;
      w.x=u;w.z=v;w.a=0;marketInspectUI();return !!$('marketInspect').childElementCount;
    }""")
    page.evaluate("""()=>{
      marketWalker.x=383;marketWalker.z=512;updateBuildingEntry()
    }""")
    assert 'Программист' in page.inner_text('#buildingEnter')
    page.evaluate('marketWalker.x=x+2.5;marketWalker.z=z;walkStep(.01);marketInspectUI();true')
    tap('#marketWalkToggle')
    assert page.evaluate("!marketWalker")
    print('Walking, protected aisle, parked car, advert and reentry OK')
    page.evaluate("x=418;z=462;speed=0;true")
    tap('#settingsToggle')
    tap('#deliveryMenu')
    tap('#bazaarBody .primary')
    page.wait_for_function('bazaar.delivery')
    key='djalka-virtual-delivery-v1'
    for stage in ['pickup','customer']:
        page.evaluate("""([k,stage])=>{
          const p=JSON.parse(localStorage[k]).current[stage];
          x=p.x;z=p.z;speed=0;drawMap();bazaar.tick(performance.now()+200)
        }""",[key,stage])
        tap('#deliveryBar')
    data=json.loads(page.evaluate('k=>localStorage[k]',key))
    assert not data['current'] and len(data['history'])==1 and data['history'][0]['reward']>0
    assert not errors,errors
    print('Pickup, handoff, history OK')
    browser.close()
