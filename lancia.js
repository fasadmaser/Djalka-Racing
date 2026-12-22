import * as THREE from 'three';
import {GLTFLoader} from './vendor/GLTFLoader.js';
const scene=new THREE.Scene();scene.background=new THREE.Color(0x9fc9e3);scene.fog=new THREE.Fog(0x9fc9e3,90,300);
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,500),renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.35,Math.sqrt(1000000/(innerWidth*innerHeight))));renderer.shadowMap.enabled=false;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;document.body.prepend(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xdff4ff,0x52634c,2.1));const sun=new THREE.DirectionalLight(0xfff1d5,3);sun.position.set(-20,35,18);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-65;sun.shadow.camera.right=65;sun.shadow.camera.top=65;sun.shadow.camera.bottom=-65;scene.add(sun);
const mat=(c,metal=0,rough=.45)=>new THREE.MeshStandardMaterial({color:c,metalness:metal,roughness:rough});const asphalt=mat(0x383c40),grass=mat(0x547b4b),white=mat(0xe4e4df);
function box(parent,w,h,d,m,x,y,z){let o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
box(scene,500,.1,500,grass,0,-.12,0);box(scene,18,.08,500,asphalt,0,-.05,0);box(scene,500,.08,18,asphalt,0,-.045,0);for(let i=-240;i<250;i+=14){box(scene,.16,.015,5,white,0,.01,i);box(scene,5,.015,.16,white,i,.015,0)}
for(let i=-220;i<230;i+=24){for(let s of [-1,1]){let z=i,x=s*(20+(i%3)*2);let b=box(scene,8,4+(Math.abs(i)%5),8,mat(s>0?0xb0b5b0:0xc6b8a5),x,2,z);b.castShadow=false;box(scene,2,1,.05,mat(0x385566),x,2.3,z+(s>0?4:-4));}}
const car=new THREE.Group();scene.add(car);
// Source mesh coordinates: longitudinal X, lateral Y, height Z.
const scale=4.15/(32.53-15.43), radius=1.28*scale;
const transform=new THREE.Matrix4().set(
  0,scale,0,-17.52*scale,
  0,0,scale,0,
  scale,0,0,-24.38*scale,
  0,0,0,1);
const wheels=[];
for(const z of [-1,1]) for(const x of [-1,1]){
  const pivot=new THREE.Group(), hub=new THREE.Group();
  pivot.position.set(x*3.33*scale,radius,z*5.335*scale);
  pivot.add(hub);
  car.add(pivot);
  wheels.push({pivot,hub,front:z<0});
}
function install(mesh){
  const g=mesh.geometry.applyMatrix4(transform);
  const m=mesh.material;
  if(!['SsrFormulaSpf1Mtl','Brakes1Mtl','Brakes2Mtl'].includes(m.name)){
    car.add(mesh);
    return;
  }
  // Partition indexed triangles once. Keep the original UVs and normals.
  const groups=wheels.map(()=>[]), p=g.attributes.position, indices=g.index.array;
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i];
    groups[(p.getZ(a)>0?2:0)+(p.getX(a)>0?1:0)].push(a,indices[i+1],indices[i+2]);
  }
  wheels.forEach(({pivot,hub},i)=>{
    const part=new THREE.BufferGeometry();
    for(const [name,attr] of Object.entries(g.attributes)) part.setAttribute(name,attr);
    part.setIndex(groups[i]);
    const piece=new THREE.Mesh(part,m);
    piece.position.copy(pivot.position).negate();
    (m.name==='Brakes2Mtl'?pivot:hub).add(piece);
  });
}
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
  orbit=0;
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
 const id='lancia', race=false, onRoad=Math.min(Math.abs(car.position.x),Math.abs(car.position.z))<9;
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
  for(const {pivot,hub,front} of wheels){
    pivot.rotation.y=front?-smoothSteer*.55:0;
    hub.rotation.x-=speed*dt/radius;
  }
}
const clock=new THREE.Clock(), follow=new THREE.Vector3(), aim=new THREE.Vector3();
let orbit=0, drag=null;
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
  step(dt);
  const distance=Math.max(1,1/camera.aspect);
  follow.set(5.4*Math.sin(orbit),1.65,5.4*Math.cos(orbit)).multiplyScalar(distance).applyQuaternion(car.quaternion).add(car.position);
  camera.position.lerp(follow,1-Math.exp(-dt*8));
  aim.set(0,.65,-.65*Math.max(0,Math.cos(orbit))).applyQuaternion(car.quaternion).add(car.position);
  camera.lookAt(aim);
  document.getElementById('speed').textContent=Math.round(Math.abs(speed)*3.6)+' км/ч';
  renderer.render(scene,camera);
  requestAnimationFrame(animate);
}
onresize=()=>{
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.35,Math.sqrt(1000000/(innerWidth*innerHeight))));
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
};
try{
  const {scene:model}=await new GLTFLoader().loadAsync('./assets/lancia_037_stradale_1978.glb');
  const meshes=[];
  model.traverse(o=>{if(o.isMesh)meshes.push(o)});
  meshes.forEach(install);
  reset();
  animate();
  document.getElementById('status').textContent='Джалка · тестовая площадка';
  document.getElementById('msg').remove();
}catch(error){
  console.error(error);
  document.getElementById('msg').textContent='Ошибка загрузки Lancia. Обновите страницу.';
}
