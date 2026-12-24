import {fighter,duel,bot,sound,throwStep} from './fight.js'
import {room} from './net.js'
import {animate,style} from './actor.js'
const $=s=>document.querySelector(s)
export function setup(man,rival,player,blocked,reset){
 const dress=style(man),other=style(rival,true)
 let national=false,active=false,waiting=false,host=false,net=null,me,foe
 let pending='',block=false,remote={},elapsed=0,seq=0,seen=0
 dress(false);other(false);rival.visible=false
 $('#dress').onclick=()=>{
  national=!national;dress(national)
  $('#dress').textContent=national?'Современная':'Черкеска'
 }
 function ui(){
  $('nav').hidden=active||waiting
  $('header').hidden=active||waiting
  $('aside').hidden=$('section').hidden=!active
  $('footer').hidden=!active&&!waiting
 }
 function begin(){
  waiting=false;active=true;reset(host?0:Math.PI)
  me=fighter(0,host?3:5,host?0:Math.PI)
  foe=fighter(0,host?5:3,host?Math.PI:0)
  pending='';block=false;seq=seen=0;remote={};elapsed=0
  rival.visible=true;other(false);ui()
 }
 function end(){
  active=waiting=false;net=null;ui()
  rival.visible=false;man.skeleton.bones[0].rotation.x=0
  reset(0)
 }
 $('#npc').onclick=()=>{host=true;begin()}
 $('#stop').onclick=()=>{waiting=false;net?net.close():end()}
 const modal=$('dialog')
 $('#online').onclick=()=>{
  $('#code').value=String(100000+Math.floor(Math.random()*900000))
  modal.showModal()
 }
 $('#cancel').onclick=()=>modal.close()
 function connect(owner){
  const code=$('#code').value
  if(!/^\d{6}$/.test(code)){alert('Введите 6 цифр');return}
  modal.close();host=owner;waiting=true;ui()
  $('#result').textContent='Код '+code+' · Ожидание'
  net=room(code,host,p=>{
   if(waiting&&p?.ready)begin()
   if(!active||!p)return
   if(typeof p.national==='boolean')other(p.national)
   if(host&&Number.isFinite(p.dx)&&Number.isFinite(p.dz)){
    remote={dx:p.dx,dz:p.dz,block:!!p.block,action:p.seq>seen?p.action:remote.action}
    seen=p.seq
   }else if(!host&&[p.self,p.enemy].every(f=>f&&[f.x,f.z,f.a,f.hp,f.time,f.guard,f.speed].every(Number.isFinite))){
    foe=p.self;me=p.enemy
   }
  },()=>{const failed=waiting;end();if(failed)alert('Не удалось начать бой. Проверьте код и соединение.')})
 }
 $('#host').onclick=()=>connect(true)
 $('#guest').onclick=()=>connect(false)
 for(const b of document.querySelectorAll('[data-m]'))b.onpointerdown=()=>pending=b.dataset.m
 $('#guard').onpointerdown=e=>{block=true;e.target.setPointerCapture(e.pointerId)}
 $('#guard').onlostpointercapture=()=>block=false
 addEventListener('blur',()=>{block=false;pending=''})
 function update(dt,foot,u,v,yaw){
  if(!active&&!waiting){$('nav').hidden=!foot;return null}
  $('#action').hidden=$('#run').hidden=true
  if(waiting)return player
  const dx=v*Math.sin(yaw)-u*Math.cos(yaw),dz=v*Math.cos(yaw)+u*Math.sin(yaw)
  const input={dx,dz,block,action:pending}
  elapsed+=dt
  if(host){
   duel(me,foe,input,dt,blocked)
   duel(foe,me,net?remote:bot(foe,me,dt),dt,blocked)
   remote.action=''
   throwStep(me,foe);throwStep(foe,me)
  }
  if(net&&(elapsed>.05||pending)){
   net.broadcast(host?{self:me,enemy:foe,national}:{...input,national,seq:pending?++seq:seq})
   elapsed=0
  }
  pending=''
  for(const [f,m,id] of [[me,man,'#hp'],[foe,rival,'#enemy']]){
   const tag=$(id)
   tag.textContent=f.hp;tag.nextElementSibling.value=f.hp
   m.position.set(f.x,.025,f.z);m.rotation.y=f.a
   m.poseStep(dt,f.speed,0,0);animate(m,f);sound(f)
  }
  $('#result').textContent=!me.hp?'Поражение':!foe.hp?'Победа':net?'Онлайн':'Спарринг'
  return {x:(me.x+foe.x)/2,z:(me.z+foe.z)/2,me,foe}
 }
 return {update,get busy(){return active||waiting}}
}
