import * as THREE from './vendor/three.module.min.js';
import {loadSupra} from './supra-model.js';
const lite=new URLSearchParams(location.search).has('lite') || navigator.deviceMemory<=4;
const pixelBudget=lite?450000:1000000;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x9fc9e3);scene.fog=new THREE.Fog(0x9fc9e3,90,300);
window.supraBoot.report('Создание контекста WebGL…');
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,500),renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'default'});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.35,Math.sqrt(pixelBudget/(innerWidth*innerHeight))));renderer.shadowMap.enabled=false;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;document.body.prepend(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xdff4ff,0x90908a,3.4));const sun=new THREE.DirectionalLight(0xfff1d5,4.2);sun.position.set(-20,35,18);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-65;sun.shadow.camera.right=65;sun.shadow.camera.top=65;sun.shadow.camera.bottom=-65;scene.add(sun);
const mat=(c,metal=0,rough=.45)=>new THREE.MeshStandardMaterial({color:c,metalness:metal,roughness:rough});const asphalt=mat(0x383c40),grass=mat(0x547b4b),white=mat(0xe4e4df);
function box(parent,w,h,d,m,x,y,z){let o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
box(scene,500,.1,500,grass,0,-.12,0);box(scene,18,.08,500,asphalt,0,-.05,0);box(scene,500,.08,18,asphalt,0,-.045,0);for(let i=-240;i<250;i+=14){box(scene,.16,.015,5,white,0,.01,i);box(scene,5,.015,.16,white,i,.015,0)}
for(let i=-220;i<230;i+=24){for(let s of [-1,1]){let z=i,x=s*(20+(i%3)*2);let b=box(scene,8,4+(Math.abs(i)%5),8,mat(s>0?0xb0b5b0:0xc6b8a5),x,2,z);b.castShadow=false;box(scene,2,1,.05,mat(0x385566),x,2.3,z+(s>0?4:-4));}}
const car=new THREE.Group();scene.add(car);
let rig,phase=0;
const shade=new THREE.Mesh(new THREE.CircleGeometry(1,32),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.38}));
shade.rotation.x=-Math.PI/2;
shade.scale.set(1.05,2.2,1);
shade.position.y=.008;
car.add(shade);
let keys={gas:false,brake:false,left:false,right:false};for(let b of document.querySelectorAll('[data-key]')){let k=b.dataset.key;const set=v=>{keys[k]=v;b.classList.toggle('pressed',v)};b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);set(true)});for(let ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>set(false))}
const map={ArrowUp:'gas',KeyW:'gas',ArrowDown:'brake',KeyS:'brake',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right'};onkeydown=e=>{if(map[e.code]){keys[map[e.code]]=true;e.preventDefault()}};onkeyup=e=>{if(map[e.code])keys[map[e.code]]=false};
// Mirrored from index.html, ordinary driving mode (no race or collisions).
function racingSpeedStep(dt,v,gas,brake,id,onRoad,race){
 const special=id==='excavator'||id==='dozer'||id==='tank';
 const cap=special?vehicleSpeedLimit(id):race?KAVKAZ_MAX:30;
 const offroadCap=special?cap:10;
 const reverse=id==='excavator'?-3:id==='dozer'?-4:-7;
 const power=id==='excavator'?2.8:id==='dozer'?4:id==='tank'?4.5:race?10.5:7;
 let accel=gas?power:brake?(v>.4?-13:-4):0;
 if(gas&&brake)accel=-Math.sign(v)*14;
 v+=accel*dt;
 if(!gas&&!brake)v*=Math.exp(-dt*(onRoad?.55:1.4));
 if(!onRoad&&v>offroadCap)v-=Math.min(v-offroadCap,dt*12);
 v=Math.max(reverse,Math.min(cap,v));
 return Math.abs(v)<.03?0:v;
}
function wheelSpeedFactor(v){return 1-.32*Math.max(0,Math.min(1,(Math.abs(v)-12)/38))}
function steeringInput(){return (keys.right?1:0)-(keys.left?1:0)}
let speed,angle,smoothSteer,driveSlip,driftHold,driftBoost,driftTapAge,driftGasWas;
function reset(){
  dirty=true;
  drag=null;
  orbit=viewAngle=phase=0;
  releaseControls();
  speed=angle=smoothSteer=driveSlip=driftHold=driftBoost=0;
  driftTapAge=10;
  driftGasWas=false;
  car.position.set(3,0,70);
  camera.position.set(3,1.8,76);
}
document.getElementById('reset').onclick=reset;
function releaseControls(){
  for(const key in keys)keys[key]=false;
  document.querySelectorAll('.pressed').forEach(b=>b.classList.remove('pressed'));
}
window.addEventListener('blur',releaseControls);
document.addEventListener('visibilitychange',releaseControls);
function step(dt){
 const id='supra', race=false, onRoad=Math.min(Math.abs(car.position.x),Math.abs(car.position.z))<9;
 speed=racingSpeedStep(dt,speed,keys.gas,keys.brake,id,onRoad,race);
 const steer=steeringInput();
  const v=Math.abs(speed),fast=Math.max(0,Math.min(1,(v-9)/22));
  if(v<.25) driveSlip=0;
  smoothSteer+=(steer-smoothSteer)*(1-Math.exp(-dt*(steer?7:10)));
  const yaw=smoothSteer*Math.sign(speed)*Math.min(v/4,1)*(1.35-Math.min(v/45,.65))*wheelSpeedFactor(v);
  driftHold=keys.gas&&steer&&speed>7?Math.min(1,driftHold+dt*.85):Math.max(0,driftHold-dt*3);
  angle-=yaw*dt*(1+driftHold*1.65);
  driftTapAge+=dt;
  driftBoost=Math.max(0,driftBoost-dt*(steer?.32:1.5));
  if(keys.gas&&!driftGasWas){
   if(speed>9&&Math.abs(smoothSteer)>.25&&driftTapAge<.85)driftBoost=Math.min(1,driftBoost+1.92);
   driftTapAge=0;
  }
  driftGasWas=keys.gas;
  driftBoost=Math.max(driftBoost,driftHold*.85);
  if(speed<7){driftBoost=0;driftTapAge=10}
  const target=speed>0?smoothSteer*fast*((onRoad?.12:.17)+driftBoost*.80)*(keys.brake?1.15:1):0;
  const grip=onRoad?1:.73;
  const recovery=target*driveSlip<0?10:steer?5:8;
  driveSlip+=(target-driveSlip)*(1-Math.exp(-dt*recovery*grip));
  speed*=Math.exp(-dt*driveSlip*driveSlip*(onRoad?.42:.62));
  car.rotation.y=angle;
  car.position.x-=Math.sin(angle+driveSlip)*speed*dt;
  car.position.z-=Math.cos(angle+driveSlip)*speed*dt;
  if(Math.max(Math.abs(car.position.x),Math.abs(car.position.z))>230){
    car.position.clampScalar(-230,230);
    speed=0;
  }
  if(!steer && Math.abs(smoothSteer)<.001)smoothSteer=0;
  phase=(phase+speed*dt/.335)%(2*Math.PI);
  rig.pose(phase,-smoothSteer*.48);
}
const clock=new THREE.Clock(), follow=new THREE.Vector3(), aim=new THREE.Vector3();
let orbit=0, viewAngle=0, drag=null, dirty=true;
const canvas=renderer.domElement;
canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,start:orbit};
};
canvas.onpointermove=e=>{
  if(drag?.id===e.pointerId) orbit=drag.start-(e.clientX-drag.x)*Math.PI*2/innerWidth;
};
canvas.onlostpointercapture=()=>{drag=null};
document.getElementById('view').onclick=()=>{orbit=(Math.round(orbit/(Math.PI/2))+1)*Math.PI/2};
function animate(){
  const dt=Math.min(.05,clock.getDelta());
  requestAnimationFrame(animate);
  // Skip GPU work when parked, including after the steering has centred.
  if(!dirty && !speed && !smoothSteer && viewAngle===orbit &&
     !keys.gas && !keys.brake && !keys.left && !keys.right)return;
  dirty=false;
  step(dt);
  // Interpolate the angle so quick swipes cannot cut through the body.
  viewAngle+=(orbit-viewAngle)*(1-Math.exp(-dt*10));
  if(Math.abs(orbit-viewAngle)<.001)viewAngle=orbit;
  const distance=Math.max(1,1/camera.aspect);
  follow.set(5.4*Math.sin(viewAngle),1.65,5.4*Math.cos(viewAngle)).multiplyScalar(distance).applyQuaternion(car.quaternion).add(car.position);
  camera.position.copy(follow);
  aim.set(0,.65,-.65*Math.max(0,Math.cos(viewAngle))).applyQuaternion(car.quaternion).add(car.position);
  camera.lookAt(aim);
  document.getElementById('speed').textContent=Math.round(Math.abs(speed)*3.6)+' км/ч';
  renderer.render(scene,camera);
}
canvas.addEventListener('webglcontextrestored',()=>{dirty=true});
onresize=()=>{
  dirty=true;
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.35,Math.sqrt(pixelBudget/(innerWidth*innerHeight))));
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
};
export async function start(report){
  report('Скачивание Supra · 13,5 МБ');
  rig=await loadSupra(({loaded,total})=>{
    if(total && loaded>=total)report('Подготовка текстур…');
    else report('Загружено '+(loaded/1e6).toFixed(1)+' МБ'+(total?' из '+(total/1e6).toFixed(1):''));
  },lite?512:1024);
  rig.root.rotation.y=Math.PI;
  car.add(rig.root);
  reset();
  report('Запуск графики…');
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  animate();
  if(renderer.getContext().isContextLost())throw Error('WebGL context lost');
  document.getElementById('status').textContent='Toyota Supra · тестовая площадка';
}
