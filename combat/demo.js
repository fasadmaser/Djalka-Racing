import * as T from 'three'
import {GLTFLoader} from '../vendor/GLTFLoader.js'
import {setup} from './controls.js'
import {character} from './actor.js'
const $=id=>document.getElementById(id)
const info=$('info'),action=$('action'),run=$('run'),pad=$('pad')
const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.04,110)
const renderer=new T.WebGLRenderer({antialias:true})
const canvas=renderer.domElement
document.body.append(canvas)
function resize(){
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,Math.sqrt(1500000/innerWidth/innerHeight)))
 renderer.setSize(innerWidth,innerHeight)
 camera.aspect=innerWidth/innerHeight
 camera.updateProjectionMatrix()
}
onresize=resize;resize()
scene.background=new T.Color(0xa6cde3)
scene.fog=new T.FogExp2(0xd2dfe6,.025)
scene.add(new T.HemisphereLight(0xfffaff,0xbda991,1.85))
const sun=new T.DirectionalLight(0xffebcc,2.1)
sun.position.set(-5,8,4);scene.add(sun)
const walls=[],cars=[],shops=[],blocks=new Map()
function box(x,y,z,w,h,d,color,solid=false){
 if(!blocks.has(color))blocks.set(color,[])
 blocks.get(color).push(new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z))
 if(solid)walls.push({x,z,w:w/2,d:d/2,h:y+h/2})
}
function sign(x,y,z,name,angle){
 const c=document.createElement('canvas');c.width=512;c.height=96
 const ctx=c.getContext('2d')
 ctx.fillStyle='#153940';ctx.fillRect(0,0,512,96)
 ctx.fillStyle='#fff4d6';ctx.font='bold 54px sans-serif';ctx.textAlign='center';ctx.fillText(name,256,68)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 const m=new T.Mesh(new T.PlaneGeometry(3.8,.72),new T.MeshBasicMaterial({map}))
 m.rotation.y=angle;m.position.set(x,y,z);scene.add(m)
}
box(0,-.11,0,150,.2,150,0x737878)
for(let z=-30;z<=30;z+=4)box(0,0,z,.1,.01,2,0xe1d7bc)
for(const s of [-1,1]){
 box(s*12,0,0,13,.04,64,0xc0ad93)
 for(let i=-3;i<=3;i++){
  const z=i*8,h=6+(i+3)%3*2
  box(s*20,h/2,z,7,h,7.95,i%2?0xc68d6e:0xe1c79f,true)
  for(let y=1.6;y<h;y+=3)for(let j=-1;j<=1;j++){
   box(s*16.48,y,z+j*2.35,.15,1.9,1.7,0x354956)
   box(s*16.35,y-.95,z+j*2.35,.38,.15,2,0xeee4cf)
  }
  const name=['ПЕКАРНЯ','АПТЕКА','КАФЕ','ОДЕЖДА','ЦВЕТЫ','ОБУВЬ','МАРКЕТ'][i+3]
  sign(s*16.26,3,z,name,-s*Math.PI/2)
  shops.push({x:s*16,z,name})
  const x=s*9
  box(x+.4,.023,z-.3,3.4,.004,4.7,0x897e70)
  box(x,.49,z,2,.98,4,0x926142,true)
  for(const a of [-1,1])for(const b of [-1,1])box(x+a*.93,1.5,z+b*1.9,.09,2.9,.09,0x443938)
  for(let j=-4;j<=4;j++)box(x,2.68,z+j*.5,3,.22,.5,j%2?0xffefcb:i%2?0xa73127:0x22685d)
  for(let j=-1;j<=1;j++){
   box(x,1,z+j*1.28,1.9,.2,1.2,0xd4a571)
   for(let a=-3;a<=3;a++)for(let b=-2;b<=2;b++)box(x+a*.235,1.16,z+j*1.28+b*.21,.19,.18,.18,[0x9bb239,0xe34d24,0xffb427][j+1])
  }
 }
 for(let z=-24;z<=24;z+=8)box(s*5.5,.4,z,.22,.8,.22,0x303935,true)
 box(0,1.2,s*31,42,2.4,.4,0xb49a82,true)
}
// Distant foothills share one geometry and material.
const hills=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({color:0x72877b,flatShading:true}),30)
for(let i=0;i<30;i++){
 const a=i*Math.PI/15
 hills.setMatrixAt(i,new T.Matrix4().makeScale(21,12+7*Math.sin(i*12.3),18).setPosition(61*Math.sin(a),-5,61*Math.cos(a)))
}
scene.add(hills)
for(const [color,list] of blocks){
 const m=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({color}),list.length)
 list.forEach((v,i)=>m.setMatrixAt(i,v));scene.add(m)
}
function shadow(w,d){
 const m=new T.Mesh(new T.CircleGeometry(1,24),new T.MeshBasicMaterial({color:0x151622,transparent:true,opacity:.35}))
 m.rotation.x=-Math.PI/2;m.scale.set(w,d,1);scene.add(m);return m
}
const loader=new GLTFLoader()
const [man]=await Promise.all([character(),...['bmw_x6','priora','g63'].map(async(name,i)=>{
 const {scene:model}=await loader.loadAsync('../assets/cars/'+name+'.glb')
 const car={x:i===1?-3:3,z:[0,6,14][i],w:1.1,d:2.55,h:2,a:0,name:name.replace('_',' ').toUpperCase(),model,shade:shadow(1.35,2.9)}
 cars.push(car);scene.add(model)
})]).catch(e=>{info.textContent='Ошибка загрузки модели';throw e})
const rival=await character()
scene.add(man,rival)
const secondShade=shadow(.38,.29)
const shade=shadow(.38,.29),player={x:1.25,z:0,a:0}
const obstacles=walls.concat(cars)
const {sin,cos,hypot,atan2}=Math
function blocked(x,z,r,ignore,height=0){
 return Math.abs(x)>16.5-r||Math.abs(z)>31-r||obstacles.some(o=>{
  if(o===ignore||height>o.h)return false
  const dx=x-o.x,dz=z-o.z,a=o.a||0
  return Math.abs(dx*cos(a)-dz*sin(a))<o.w+r&&Math.abs(dx*sin(a)+dz*cos(a))<o.d+r
 })
}
let yaw=0,pitch=.25,stickX=0,stickY=0,sprint=false,drive=null,transition=null,speed=0
const keys=new Set()
function drag(el,move,end){
 let id=null,x,y
 el.onpointerdown=e=>{
  if(id!==null)return
  id=e.pointerId;el.setPointerCapture(id);x=e.clientX;y=e.clientY;move(e,0,0)
 }
 el.onpointermove=e=>{
  if(id!==e.pointerId)return
  move(e,e.clientX-x,e.clientY-y);x=e.clientX;y=e.clientY
 }
 el.onlostpointercapture=()=>{id=null;end?.()}
}
drag(canvas,(_,dx,dy)=>{yaw+=dx*.008;pitch=T.MathUtils.clamp(pitch+dy*.006,-.12,1.13)})
drag(pad,e=>{
 const rect=pad.getBoundingClientRect(),x=e.clientX-rect.left-63,y=e.clientY-rect.top-63
 const l=Math.max(43,hypot(x,y))
 stickX=x/l;stickY=-y/l
 pad.firstChild.style.transform='translate('+stickX*43+'px,'+(-stickY*43)+'px)'
},()=>{stickX=stickY=0;pad.firstChild.style.transform=''})
drag(run,()=>sprint=true,()=>sprint=false)
onkeydown=e=>{keys.add(e.code);if(e.code==='KeyE'&&!e.repeat)action.click()}
onkeyup=e=>keys.delete(e.code)
onblur=()=>{keys.clear();stickX=stickY=0;sprint=false}
function door(c,side){
 return {x:c.x+side*1.67*cos(c.a),z:c.z-side*1.67*sin(c.a)}
}
function nearby(){
 for(const c of cars)for(const side of [-1,1]){
  const p=door(c,side)
  if(hypot(player.x-p.x,player.z-p.z)<1.25&&!blocked(p.x,p.z,.31))return {c,side,p}
 }
}
action.onclick=()=>{
 if(transition||fight.busy||air)return
 if(drive){
  if(Math.abs(speed)>.25)return
  for(const side of [-1,1]){
   const p=door(drive,side)
   if(!blocked(p.x,p.z,.31)){transition={c:drive,side,p,t:0,out:true};break}
  }
 }else{
  const n=nearby()
  if(n)transition={...n,t:0,start:{...player}}
 }
}
const fight=setup(man,rival,player,blocked,a=>{yaw=a;pitch=.28;speed=0})
let air=0
function leap(){if(!air&&!drive&&!transition&&!fight.busy)air=.001}
$('jump').onclick=leap
addEventListener('keydown',e=>{if(e.code==='Space'&&!e.repeat)leap()})
const damp=T.MathUtils.damp
function step(dt){
 const u=stickX+keys.has('KeyD')-keys.has('KeyA'),v=stickY+keys.has('KeyW')-keys.has('KeyS')
 if(air){air+=dt/.78;if(air>=1)air=0}
 const focusFight=fight.update(dt,!air&&!drive&&!transition,u,v,yaw)
 secondShade.visible=!!focusFight?.me
 if(focusFight){
  if(focusFight.me){
   const {me,foe,x,z}=focusFight
   shade.position.set(me.x,.028,me.z);secondShade.position.set(foe.x,.028,foe.z)
   const range=hypot(me.x-foe.x,me.z-foe.z)
   const r=(camera.aspect<1?4.7:3.25)+range*.36
   camera.position.set(x-sin(yaw+.52)*r,1.15+sin(pitch)*r,z-cos(yaw+.52)*r)
   camera.lookAt(x,1,z)
  }
  return
 }
 run.hidden=false
 let sit=0,turn=0
 if(transition){
  const {c,side,p,out,start}=transition
  transition.t+=dt/1.15
  const t=T.MathUtils.smoothstep(transition.t,0,1),k=out?1-t:t
  sit=T.MathUtils.smoothstep(k,.2,.9)
  const approach=T.MathUtils.smoothstep(k,0,.32)
  for(const axis of ['x','z']){
   const base=T.MathUtils.lerp(start?.[axis]??p[axis],p[axis],approach)
   player[axis]=T.MathUtils.lerp(base,c[axis],sit*.76)
  }
  player.a=c.a-side*sin(k*Math.PI)*1.25
  speed=0
  if(t===1){drive=out?null:c;transition=null}
 }else if(drive){
  speed=damp(speed,sprint?0:v*6,5,dt)
  const c=drive,a=c.a-u*speed*.27*dt,x=c.x+sin(a)*speed*dt,z=c.z+cos(a)*speed*dt
  if([-1.52,0,1.52].some(d=>blocked(x+d*sin(a),z+d*cos(a),1.14,c)))speed=0
  else{yaw+=a-c.a;Object.assign(c,{x,z,a})}
 }else{
  const l=hypot(u,v)
  if(l>.12){
   const delta=yaw+atan2(-u,v)-player.a
   turn=atan2(sin(delta),cos(delta))
   player.a+=turn*(1-Math.exp(-13*dt))
  }
  speed=damp(speed,l>.12?Math.min(l,1)*(sprint||keys.has('ShiftLeft')?4.3:1.65):0,11,dt)
  const x=player.x+sin(player.a)*speed*dt,z=player.z+cos(player.a)*speed*dt
  if(!blocked(x,player.z,.31))player.x=x
  if(!blocked(player.x,z,.31))player.z=z
 }
 man.visible=!!transition||!drive
 man.position.set(player.x,.025,player.z);man.rotation.y=player.a
 if(man.visible)man.poseStep(dt,Math.abs(speed),turn,sit,air)
 shade.visible=man.visible;shade.position.set(player.x,.028,player.z)
 for(const c of cars){
  c.model.position.set(c.x,0,c.z);c.model.rotation.y=c.a
  c.shade.position.set(c.x,.014,c.z);c.shade.rotation.z=c.a
 }
 const n=nearby(),shop=shops.find(o=>hypot(player.x-o.x,player.z-o.z)<3)
 action.hidden=!!air||!!transition||(drive?Math.abs(speed)>.25:!n)
 action.textContent=drive?'Выйти':'Сесть · '+(n?.c.name||'')
 run.textContent=drive?'Тормоз':'Бег'
 info.textContent=transition?'Рынок':drive?drive.name+' · '+Math.round(Math.abs(speed)*3.6)+' км/ч':shop?.name||'Рынок · Обзор свайпом'
 const blend=transition?sit:drive?1:0,car=drive||transition?.c||player
 const focus={x:T.MathUtils.lerp(player.x,car.x,blend),z:T.MathUtils.lerp(player.z,car.z,blend)}
 const r=T.MathUtils.lerp(camera.aspect<1?3.5:2.55,6.7,blend)
 const dx=-sin(yaw)*cos(pitch),dz=-cos(yaw)*cos(pitch)
 let dist=.25
 while(dist<r&&!blocked(focus.x+dx*dist,focus.z+dz*dist,.12,drive||transition?.c,1.24+sin(pitch)*dist))dist+=.1
 const target=new T.Vector3(focus.x,1.24,focus.z)
 camera.position.copy(target).addScaledVector(new T.Vector3(dx,sin(pitch),dz),dist-.1)
 camera.lookAt(target)
}
const clock=new T.Clock()
renderer.setAnimationLoop(()=>{step(Math.min(.05,clock.getDelta()));renderer.render(scene,camera)})
