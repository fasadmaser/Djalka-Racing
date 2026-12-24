const duration={punch:.46,kick:.76,grab:.95,dodge:.52,held:.62,hurt:.29,down:2.1}
const attacks={punch:[1.06,12],kick:[1.43,21],grab:[.91,24]}
export function fighter(x,z,a){
 return {x,z,a,hp:100,move:'',time:0,guard:0,speed:0,sound:'',seq:0}
}
function start(f,move){f.move=move;f.time=0;f.connected=false;f.guard=0}
function play(f,sound){f.sound=sound;f.seq++}
export function duel(f,o,input,dt,blocked){
 const dist=Math.hypot(o.x-f.x,o.z-f.z)
 if(f.move){
  f.time+=dt/duration[f.move]
  if(f.time>=1)start(f,'')
 }
 f.speed=0
 if(!f.hp||!o.hp){if(!f.hp){f.move="down";f.time=Math.min(.55,f.time)}return}
 const angle=Math.atan2(o.x-f.x,o.z-f.z)
 f.a+=Math.atan2(Math.sin(angle-f.a),Math.cos(angle-f.a))*(1-Math.exp(-15*dt))
 if(!f.move){
  f.guard=Math.max(0,Math.min(1,f.guard+(input.block?1:-1)*dt*9))
  if(!input.block&&['punch','kick','grab','dodge'].includes(input.action)){
   start(f,input.action);play(f,'swing')
  }
 }
 if(!f.move||f.move==='dodge'){
  const dodge=f.move==='dodge'
  const dx=dodge?Math.cos(f.a):input.dx,dz=dodge?-Math.sin(f.a):input.dz
  const speed=dodge?2.45:f.guard?.9:2.6
  const step=dt*speed/Math.max(1,Math.hypot(dx,dz))
  const x=f.x+dx*step,z=f.z+dz*step
  if(Math.abs(x)<1.45&&Math.abs(z-4)<2.7&&Math.hypot(o.x-x,o.z-z)>.64&&!blocked(x,z,.33)){
   f.x=x;f.z=z;f.speed=dodge?0:Math.hypot(dx,dz)*speed
  }
 }
 const attack=attacks[f.move]
 if(!attack||f.connected||f.time<.36)return
 f.connected=true
 if(dist>attack[0]||o.move==='down'||o.move==='dodge'||o.move==='held')return
 if(f.move==='grab'){
  start(o,'held');play(f,'punch');return
 }
 const guarded=o.guard>.45
 o.hp=Math.max(0,o.hp-(guarded?2:attack[1]))
 play(o,guarded?'block':f.move)
 if(!o.hp){start(o,'down');play(o,'fall')}
 else if(!guarded)start(o,'hurt')
}
export function throwStep(f,o){
 if(f.move!=='held')return
 if(o.move!=='grab'){start(f,'');return}
 if(o.time>.83){
  f.hp=Math.max(0,f.hp-24);start(f,'down');play(f,'fall')
 }
}
export function bot(f,o,dt){
 const dx=o.x-f.x,dz=o.z-f.z,d=Math.hypot(dx,dz)
 f.delay=(f.delay??.9)-dt
 if(f.delay<0&&d<1.38&&!f.move){
  f.delay=.95+Math.random()*.85
  f.choice=['punch','kick','grab','block','dodge'][Math.floor(Math.random()*5)]
  if(d>.91)f.choice='kick'
 }
 const scale=d>.81?.57/d:0
 const input={dx:dx*scale,dz:dz*scale,action:f.choice,block:f.choice==='block'&&f.delay>.65}
 if(!input.block)f.choice=''
 return input
}
let ctx
const clips={}
addEventListener('pointerdown',async()=>{
 if(!window.AudioContext)return
 ctx=new AudioContext()
 await ctx.resume()
 for(const key of ['foley','fall','swing']){
  clips[key]=await ctx.decodeAudioData(await (await fetch(key+'.mp3')).arrayBuffer())
 }
},{once:true})
const heard=new WeakMap()
export function sound(f){
 if(heard.get(f)===f.seq)return
 heard.set(f,f.seq)
 const key=['fall','swing'].includes(f.sound)?f.sound:'foley'
 if(!clips[key]||!f.sound)return
 const src=ctx.createBufferSource()
 src.buffer=clips[key]
 src.playbackRate.value=f.sound==='block'?1.45:1
 src.connect(ctx.destination)
 src.start(0,f.sound==='kick'?2.04:key==='foley'?.19:.06,.9)
}
