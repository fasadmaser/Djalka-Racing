// Market metadata is read-only. Only the local game ledger stores delivery progress.
const bazaar=(()=>{
 'use strict';
 const ledgerKey='djalka-virtual-delivery-v1';
 let dialog,body,bar,run,menu,photosBusy=0,refreshing=false,loaded=false,error='',revision=0;
 let products=[],byShop=new Map(),jobs=[],view='',renderList=null,filter='',category='',selectedShop='',focusStall=null;
 let ledger,route=null,lastTick=0;
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
 function button(text,fn,cls){const n=el('button',text,cls);n.type='button';n.onclick=fn;return n}
 const price=p=>p.price==null?'Цена не указана':p.price+' ₽'+(p.unit?' / '+p.unit:'');
 const code=p=>p.article==null?'':String(p.article).padStart(4,'0');
 const safePhoto=s=>typeof s==='string'&&/^(https:\/\/|data:image\/(jpeg|png|webp|gif);base64,)/i.test(s);
 const shopLink=id=>'https://fasadmaser.github.io/Djalka/index.html?shop='+encodeURIComponent(id);
 function link(b){
  const n=el('a','Открыть интернет-магазин ↗','primary');
  n.href=shopLink(b.id.slice(7));n.target='_blank';n.rel='noopener';return n;
 }
 async function rows(table,select){
  const all=[];
  for(let offset=0;;offset+=100){
   const q=new URLSearchParams({select,order:'id.asc',limit:100,offset});
   const list=await racingRequest('/rest/v1/'+table+'?'+q);
   if(!Array.isArray(list))throw Error('catalog');
   all.push(...list);if(list.length<100)return all;
  }
 }
 async function refresh(){
  if(refreshing||document.hidden)return;
  refreshing=true;
  try{
   const [stores,items]=await Promise.all([rows('businesses','id,name,category'),rows('products','id,business_id,name,category,unit,price,emoji,article,available')]);
   const shops=new Map();
   for(const b of stores)if(b.id&&b.name)shops.set(b.id,{...b,id:'market-'+b.id,url:shopLink(b.id)});
   const next=[],index=new Map(),old=new Map(products.map(p=>[p.id,p]));
   const now=Date.now();
   for(const item of items){
    const shop=shops.get(item.business_id);if(!shop||!item.name||item.available===false)continue;
    const prev=old.get(item.id),p={...item,shop};
    if(prev?.details&&now-prev.fetched<180000)Object.assign(p,{details:prev.details,photo:prev.photo,fetched:prev.fetched});
    next.push(p);
    if(!index.has(shop.id))index.set(shop.id,[]);
    index.get(shop.id).push(p);
   }
   jobs.splice(0).forEach(j=>j.resolve());
   liveMarketCatalog=[...shops.values()];products=next;byShop=index;loaded=true;error='';revision++;
   assignLiveMarket();
   for(const stall of marketStalls)if(!stall.shop){
    const extra=liveMarketCatalog.find(b=>!marketStalls.some(s=>s.shop?.id===b.id));
    if(!extra)break;stall.shop=extra;
   }
   marketProductCache.clear();
  }catch(e){error=loaded?'Нет обновления. Показаны последние данные.':'Каталог недоступен. Проверьте соединение.'}
  finally{
   refreshing=false;
   if(view==='search'&&renderList)renderList();
   if(view==='delivery'&&!ledger.current)deliveryMenu();
   if(view==='product'&&detailId){
    const current=products.find(p=>p.id===detailId);
    if(current)detail(current);else search();
   }
  }
 }
 function pump(){
  while(photosBusy<3&&jobs.length){
   const {p,resolve}=jobs.shift();photosBusy++;
   const query=new URLSearchParams({id:'eq.'+p.id,business_id:'eq.'+p.business_id,select:'photo,detail_text,specifications,gallery',limit:1});
   racingRequest('/rest/v1/products?'+query,{timeout:12000}).then(data=>{
    const row=data[0]||{};
    const pictures=[row.photo,...(Array.isArray(row.gallery)?row.gallery:[])].filter(safePhoto);
    p.details={pictures:[...new Set(pictures)],description:row.detail_text,spec:row.specifications};
    p.photo=pictures[0];p.fetched=Date.now();
   }).catch(()=>{p.retry=Date.now()+15000}).finally(()=>{photosBusy--;p.pending=null;resolve();pump()});
  }
 }
 function details(p,priority=false){
  if(p.details||Date.now()<p.retry)return Promise.resolve();
  if(p.pending)return p.pending;
  p.pending=new Promise(resolve=>{const job={p,resolve};if(priority)jobs.unshift(job);else jobs.push(job);pump()});
  return p.pending;
 }
 function list(b){
  const items=byShop.get(b.id)||[];
  for(const p of items.slice(0,10))details(p);
  return {items,loading:!loaded&&!error,error:!!error}
 }
 function open(name,title){
  clearKeys();stopStick();speed=0;view=name;
  $('settingsPanel').classList.add('hidden');$('settingsToggle').setAttribute('aria-expanded','false');
  $('bazaarTitle').textContent=title;observer?.disconnect();body.replaceChildren();body.scrollTop=0;
  if(!dialog.open)dialog.showModal();
 }
 let detailId=null;
 function detail(p){
  detailId=p.id;open('product',p.name);
  const pictures=el('div',null,'photos'),info=el('div','Загрузка описания…');
  body.append(el('strong',price(p)),el('p',p.shop.name+(code(p)?' · Артикул №'+code(p):'')),pictures,info,link(p.shop),button('К каталогу',()=>search(selectedShop,true)));
  details(p,true).then(()=>{
   if(view!=='product'||detailId!==p.id||!info.isConnected)return;
   info.replaceChildren();
   if(!p.details){info.append(el('p','Не удалось загрузить подробности'));return}
   for(const url of p.details.pictures){
    const im=el('img');im.alt=p.name;im.loading='lazy';im.src=url;pictures.append(im);
   }
   if(!p.details.pictures.length)pictures.append(el('p','Фотография не опубликована'));
   for(const text of [p.details.description,p.details.spec])if(text)info.append(el('p',typeof text==='string'?text:JSON.stringify(text)));
  });
 }
 function search(shop='',keep=false){
  if(!keep){filter='';category=''}selectedShop=shop;
  open('search','Рынок Джалки');
  const field=el('input'),select=el('select'),out=el('div',null,'results');
  field.type='search';field.placeholder='Товар, артикул или магазин';field.value=filter;
  field.setAttribute('aria-label','Поиск товаров');select.setAttribute('aria-label','Категория');
  body.append(field,select,out);
  let limit=24;
  renderList=()=>{
   const saved=body.scrollTop,stores=liveMarketCatalog||marketBuildings;
   select.replaceChildren(new Option('Все категории',''));
   for(const name of [...new Set([...stores,...products].map(p=>p.category).filter(Boolean))].sort())select.add(new Option(name,name));
   select.value=category;observer?.disconnect();out.replaceChildren();
   if(error)out.append(el('p',error),button('Обновить',refresh));
   if(!loaded&&!error)out.append(el('p','Загрузка каталога…'));
   if(selectedShop)out.append(button('Все магазины',()=>search()));
   const q=filter.trim().toLocaleLowerCase('ru');
   const matches=(...parts)=>parts.join(' ').toLocaleLowerCase('ru').includes(q);
   const found=products.filter(p=>(!selectedShop||p.shop.id===selectedShop)&&(!category||[p.category,p.shop.category].includes(category))&&matches(p.name,p.shop.name,code(p),p.category));
   out.append(el('h3','Товары · '+found.length));
   for(const p of found.slice(0,limit)){
    const row=button('',()=>detail(p),'product');
    const icon=el('span',p.emoji||'📦');
    row.append(icon,el('span',p.name+'\n'+p.shop.name+(code(p)?' · №'+code(p):'')),el('strong',price(p)));out.append(row);
    const load=()=>details(p).then(()=>{
     if(!p.photo||!icon.isConnected)return;
     const im=el('img');im.alt=p.name;im.src=p.photo;icon.replaceWith(im);
    });
    if(observer)observer.observe(row);else if(out.childElementCount<9)load();
    row._load=load;
   }
   if(found.length>limit)out.append(button('Ещё товары',()=>{limit+=24;renderList()}));
   const shops=stores.filter(b=>(!selectedShop||selectedShop===b.id)&&(!category||b.category===category)&&matches(b.name,b.category));
   out.append(el('h3','Магазины · '+shops.length));
   for(const b of shops){
    const stall=marketStalls.find(s=>s.shop?.id===b.id);
    const tile=el('section');tile.append(el('strong',b.name),el('p',(b.category||'Другое')+(stall?' · Павильон №'+stall.no:'')));
    if(!selectedShop)tile.append(button('Товары',()=>search(b.id)));
    if(stall)tile.append(button('Показать на карте',()=>{focusStall=stall.no;dialog.close();openGarageMap();garageView={x:stall.x,z:stall.z,zoom:Math.min(40,garageView.zoom+30)};drawGarageMap()}));
    tile.append(link(b));out.append(tile);
   }
   body.scrollTop=saved;
  };
  field.oninput=()=>{filter=field.value;limit=24;renderList()};
  select.onchange=()=>{category=select.value;limit=24;renderList()};
  renderList();if(!loaded)refresh();
 }
 let observer;
 function save(){
  try{localStorage.setItem(ledgerKey,JSON.stringify(ledger))}
  catch{toast('История доступна только до закрытия игры')}
 }
 function target(){const job=ledger?.current;return job&&(job.picked?job.customer:job.pickup)}
 function distanceTo(p){return Math.hypot(x-p.x,z-p.z)}
 function roadPoint(p){
  const q=closestGarageRoad(p.x,p.z);return q&&{x:q.x,z:q.z,name:q.name};
 }
 function startJob(){
  if(!real||marketWalker||turbo||flightHeight||raceState||garageModal||excavatorActive||tankDeadUntil){
   toast('Для доставки вернитесь к свободной поездке');return;
  }
  const graph=raceGraphGet(),paths=racePaths(graph,{x,z}),options=[];
  for(const p of products){
   const shop=marketBuildings.find(b=>b.id===p.shop.id);
   const spot=shop&&autoShopKind(shop)?autoDriveSite:shop;
   const pickup=spot&&roadPoint(spot);
   if(!pickup||!racePath(graph,paths,pickup))continue;
   options.push({name:p.name,shop:p.shop.name,pickup});
  }
  if(!options.length){body.append(el('p','Нет доступных точек выдачи. Дождитесь загрузки карты и каталога.'));return}
  const choice=options[Math.floor(Math.random()*options.length)];
  const customer=raceChoosePoint(choice.pickup);
  if(!customer){body.append(el('p','Не найден маршрут'));return}
  const dest=roadPoint(customer),path=racePath(graph,racePaths(graph,choice.pickup),dest);
  if(!path)return;
  ledger.current={...choice,customer:dest,picked:false,reward:50+Math.round(path.distance/10)};
  route=null;save();begin();dialog.close();toast('Игровая доставка · следуйте к магазину');
 }
 function ready(){
  return real&&target()&&distanceTo(target())<12&&Math.abs(speed)<1.5&&!turbo&&!flightHeight&&!marketWalker&&!raceState&&!garageModal&&!tankDeadUntil&&!excavatorActive;
 }
 function advance(){
  if(!ready())return;
  const job=ledger.current;route=null;
  if(!job.picked){job.picked=true;toast('Груз получен · теперь к покупателю')}
  else{
   ledger.history.unshift({...job,at:Date.now()});ledger.current=null;
   toast('Доставлено · +'+job.reward+' игровых монет');
  }
  save();dialog.close();lastTick=0;
 }
 function deliveryMenu(){
  open('delivery','Доставка');
  body.append(el('p','Игровой режим. Покупатель и заказ виртуальные. Монеты нельзя вывести или использовать в магазине.','note'));
  const job=ledger.current;
  if(job){
   body.append(el('h3',job.shop+' · '+job.name),el('p',(job.picked?'До покупателя':'До магазина')+' · '+Math.round(distanceTo(target()))+' м · +'+job.reward+' монет'));
   if(ready())body.append(button(job.picked?'Вручить заказ':'Получить груз',advance,'primary'));
   body.append(button('К маршруту',()=>dialog.close()),button('Отменить доставку',()=>{ledger.current=null;route=null;save();deliveryMenu()}));
  }else{
   if(error)body.append(el('p',error),button('Повторить',refresh));
   if(products.length)body.append(button('Взять игровой заказ',startJob,'primary'));
   else body.append(el('p',loaded?'Нет доступных товаров':'Загрузка товаров…'));
  }
  body.append(el('h3','Заработано · '+ledger.history.reduce((sum,h)=>sum+h.reward,0)+' монет'));
  for(const h of ledger.history)body.append(el('p',new Date(h.at).toLocaleString('ru')+' · '+h.shop+' · '+h.name+' · +'+h.reward));
 }
 function point(u,v){
  const p=MARKET_SITE;return {x:p.rx+u*p.ux+v*p.nx,z:p.rz+u*p.uz+v*p.nz};
 }
 function pins(g,px,pz){
  if(!real)return;
  const W=g.canvas.width,H=g.canvas.height;
  function pin(p,label,color,edge){
   let a=px(p.x),b=pz(p.z);if(!edge&&(a<0||b<0||a>W||b>H))return;
   g.font='bold 14px system-ui';const width=g.measureText(label).width+14;
   const X=clamp(a,width/2+3,W-width/2-3),Y=clamp(b,15,H-15);
   g.fillStyle=color;g.fillRect(X-width/2,Y-11,width,22);g.fillStyle='#102330';g.textAlign='center';g.fillText(label,X,Y+5);
  }
  g.save();
  pin(point(0,12),'Рынок Джалки','#ffce67',false);
  if(focusStall){
   const s=marketStalls.find(b=>b.no===focusStall);
   if(s)pin(s,'№'+s.no,'#8effc6',true);
  }
  if(marketWalker){
   pin({x,z},'Авто','#fff',true);pin(marketWalker,'Вы','#7effb8',false);
   for(const p of remotePlayers.values())if(p.walk)pin(p.walk,'•','#9adedf',false);
  }
  const end=target();
  if(end&&!raceState){
   const now=performance.now();
   if(!route||route.end!==end||now-route.at>700&&distanceTo(route)>5){
    const graph=raceGraphGet();
    route={x,z,end,at:now,path:racePath(graph,racePaths(graph,{x,z}),end)};
   }
   if(route.path){
    g.beginPath();g.moveTo(px(x),pz(z));
    for(const p of route.path.points)g.lineTo(px(p.x),pz(p.z));
    g.lineJoin='round';g.lineWidth=7;g.strokeStyle='#182a39';g.stroke();g.lineWidth=4;g.strokeStyle='#ffb736';g.stroke();
   }
   pin(end,ledger.current.picked?'Покупатель':'Магазин','#ffc44c',true);
  }
  g.restore();
 }
 function receive(p,w){
  if(w?.bay)mansion.receive(w.bay);
  if(!w||![w.x,w.z,w.a,w.pace].every(Number.isFinite)||w.x<bounds.minX||w.x>bounds.maxX||w.z<bounds.minZ||w.z>bounds.maxZ||Math.abs(w.a)>100){p.walk=null;return}
  if(!p.walk||Math.hypot(w.x-p.walk.x,w.z-p.walk.z)>8)p.walk={x:w.x,z:w.z,a:w.a,phase:0};
  Object.assign(p.walk,{y:Number.isFinite(w.y)?clamp(w.y,0,181):.07,fly:w.fly===true,tx:w.x,tz:w.z,ta:w.a,pace:clamp(w.pace,0,6),seller:!!w.seller});
 }
 function animate(p,dt,age){
  const w=p.walk;if(!w)return;
  if(age>(p.source==='db'?12000:4500)||!p.active){p.walk=null;return}
  const k=1-Math.exp(-dt*13);
  w.x+=(w.tx-w.x)*k;w.z+=(w.tz-w.z)*k;w.a+=angleDelta(w.a,w.ta)*k;
  if(age>(p.source==='db'?2400:600))w.pace=0;
  w.phase+=dt*w.pace*2.7;
 }
 function packet(){
  const w=marketWalker;
  const bay=mansion.share();
  return w?{x:+w.x.toFixed(3),z:+w.z.toFixed(3),y:+(w.y||.07).toFixed(3),fly:!!w.fly,a:+Math.atan2(Math.sin(w.a),Math.cos(w.a)).toFixed(4),pace:+(w.pace||0).toFixed(2),seller:!!marketSeller,...(bay?{bay}:{})}:bay?{bay}:null;
 }
 function people(e){
  const parts=[];
  for(const p of remotePlayers.values()){
   const w=p.walk;
   if(w&&Math.hypot(w.x-e[0],w.z-e[2])<110)parts.push(...walkParts(w,!w.seller));
  }
  return parts;
 }
 let limbs;
 function stride(w,base){
  if(!limbs){
   const limb=(arm)=>{
    const m=new Mesh();
    if(arm){
     m.box(0,-.42,0,.2,.47,.23,rgb('#d82d35'));
     m.box(0,-.45,.16,.18,.18,.37,rgb('#f7f3e7'));
    }else{
     m.box(0,-.59,0,.25,.64,.27,rgb('#23539a'));
     m.box(0,-.73,.08,.28,.18,.42,rgb('#58372a'));
    }
    return m.upload();
   };
   limbs=[limb(false),limb(true)];
  }
  const out=[],swing=Math.sin(w.phase||0)*Math.min(.85,(w.pace||0)*.22);
  for(const side of [-1,1])for(let i=0;i<2;i++){
   const a=side*swing*(i?-.72:1),c=Math.cos(a),s=Math.sin(a);
   const mat=model(side*(i?.37:.16),i?1.32:.74,0,0);
   mat[5]=mat[10]=c;mat[6]=s;mat[9]=-s;
   out.push([limbs[i],mul(base,mat)]);
  }
  return out;
 }
 function tick(t){
  if(t-lastTick<120)return;lastTick=t;
  const active=walkAllowed()&&!dialog.open;
  const near=marketReserved(marketWalker?.x??x,marketWalker?.z??z,24);
  menu.hidden=!active||!near;run.hidden=!active||!marketWalker||!!marketSeller;
  const job=ledger.current;
  bar.hidden=!active||!job||!!raceState;
  if(!bar.hidden){
   const text=ready()?(job.picked?'Вручить заказ':'Получить груз'):(job.picked?'К покупателю':'К '+job.shop)+' · '+Math.round(route?.path?.distance??distanceTo(target()))+' м';
   if(bar.textContent!==text)bar.textContent=text;
  }
 }
 function init(){
  ledger=getSaved(ledgerKey,null);
  if(!Array.isArray(ledger?.history))ledger={current:null,history:[]};
  const valid=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.z);
  const job=j=>Number.isSafeInteger(j?.reward)&&j.reward>=50&&j.reward<=100000&&valid(j.pickup)&&valid(j.customer);
  if(!job(ledger.current))ledger.current=null;
  ledger.history=ledger.history.filter(h=>job(h)&&Number.isFinite(h.at));
  dialog=$('bazaarDialog');body=$('bazaarBody');
  observer=window.IntersectionObserver&&new IntersectionObserver(entries=>{
   for(const e of entries)if(e.isIntersecting&&e.target.isConnected){observer.unobserve(e.target);e.target._load?.()}
  },{root:body,rootMargin:'80px'});
  dialog.onclose=()=>{view='';observer?.disconnect();renderList=null;body.replaceChildren();clearKeys()};
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  $('bazaarClose').onclick=()=>dialog.close();
  menu=$('marketBrowse');menu.onclick=()=>search();run=$('marketRun');
  run.onclick=()=>{run.setAttribute('aria-pressed',String(!running()));run.textContent=running()?'Шаг':'Бег'};
  bar=$('deliveryBar');bar.onclick=()=>ready()?advance():deliveryMenu();
  $('deliveryMenu').onclick=deliveryMenu;$('catalogMenu').onclick=()=>search();
  $('deliveryGarage').onclick=()=>{playFromGarage();if(!garageModal)deliveryMenu();else{
   const form=document.querySelector('#playerNameGate form');
   if(form)form.addEventListener('submit',()=>{if(!garageModal)deliveryMenu()});
  }};
  window.addEventListener('online',refresh);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
 }
 function running(){return run?.getAttribute('aria-pressed')==='true'}
 return {init,tick,refresh,search,detail,price,code,list,packet,receive,animate,people,stride,pins,point,running,
  get open(){return !!dialog?.open},get revision(){return revision},get delivery(){return !!ledger?.current}};
})();
