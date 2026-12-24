import * as T from 'three'
import {GLTFLoader} from '../vendor/GLTFLoader.js'

// Parse once. Each player owns a skeleton and a separate outfit colour buffer.
const source=new GLTFLoader().loadAsync('./athlete.glb')
export async function character(){
 const {scene,animations}=await source
 const template=scene.getObjectByName('Athlete')
 const mesh=template.clone()
 mesh.geometry=template.geometry.clone()
 const bones=template.skeleton.bones.map(b=>mesh.getObjectByName(b.name))
 mesh.bind(new T.Skeleton(bones,template.skeleton.boneInverses),template.bindMatrix)
 mesh.frustumCulled=false
 const mixer=new T.AnimationMixer(mesh)
 const actions=Object.fromEntries(animations.map(clip=>{
  const a=mixer.clipAction(clip)
  a.play();a.paused=true;a.weight=0
  return [clip.name,a]
 }))
 const rest=bones.map(b=>b.quaternion.clone())
 let vertical=.98
 let phase=0,pace=0
 mesh.poseStep=(dt,speed,turn,sit,jump=0,f=null)=>{
  pace=T.MathUtils.damp(pace,speed,12,dt)
  phase=(phase+dt*(.76+pace*.19))%1
  const walk=Math.min(1,pace/1.5),run=T.MathUtils.smoothstep(pace,1.8,4)
  const move=f?.move||'',guard=f?.guard||0
  const weights={idle:1-walk,walk:walk*(1-run),run}
  const special=jump?'jump':move||'block'
  const mix=jump||move?1:guard
  for(const [name,a] of Object.entries(actions)){
   a.weight=name===special?mix:(weights[name]||0)*(1-mix)
   const t=name===special?(jump|| (move?f.time:0)):phase
   a.time=Math.min(.99999,t)*a.getClip().duration
  }
  // Remove the previous frame’s steering and seat offsets before sampling.
  bones.forEach((b,i)=>b.quaternion.copy(rest[i]))
  bones[0].position.y=vertical
  mixer.update(0)
  bones.forEach((b,i)=>rest[i].copy(b.quaternion))
  vertical=bones[0].position.y
  bones[0].position.y-=.42*sit
  bones[1].rotation.x+=.38*sit
  bones[1].rotation.y+=turn*.16
  bones[1].rotation.z+=turn*.08
  if(sit)for(const k of [2,6]){
   bones[k].rotation.x-=1.3*sit
   bones[k+1].rotation.x+=1.3*sit
   bones[k+2].rotation.x-=.42*sit
   bones[k+3].rotation.x-=.6*sit
  }
 }
 return mesh
}
// Accessories follow the same chest and pelvis transforms as the skin.
export function style(mesh,opponent=false){
 const [hips,chest]=mesh.skeleton.bones
 const material=color=>new T.MeshStandardMaterial({color,roughness:.82})
 const black=material(0x191b23),silver=material(0xcfc8ae),leather=material(0x3c2820)
 function ring(parent,y,top,bottom,h,depth,mat){
  const m=new T.Mesh(new T.CylinderGeometry(top,bottom,h,24),mat)
  m.position.set(0,y,.034);m.scale.z=depth;parent.add(m);return m
 }
 const coat=new T.Group(),hat=new T.Group()
 hips.add(coat);chest.add(hat)
 ring(coat,-.135,.173,.257,.47,.77,black)
 ring(coat,.102,.181,.18,.045,.84,leather)
 ring(hat,.458,.094,.102,.062,.97,black)
 const wool=ring(hat,.741,.131,.115,.155,1.08,black)
 wool.position.z=.058
 const fur=wool.geometry.attributes.position
 for(let i=0;i<fur.count;i++)fur.setY(i,fur.getY(i)+Math.sin(i*42)*.005)
 for(const s of [-1,1])for(let i=0;i<6;i++){
  const m=ring(hat,.286,.008,.008,.084,1,silver)
  m.position.set(s*(.055+i*.018),.286,.19-i*.009)
  m.rotation.z=-s*.12
 }
 const g=mesh.geometry,colors=g.attributes.color,base=colors.array.slice()
 const beard=new T.Color(0x392824),brow=new T.Color(0x261d1b)
 const jacket=new T.Color(opponent?0x2d6875:0x944024),trim=new T.Color(0x22242e)
 let last
 return national=>{
  if(last===national)return
  last=national;hat.visible=coat.visible=national
  colors.array.set(base)
  for(let i=0;i<colors.count;i++){
   const p=g.attributes.position,x=Math.abs(p.getX(i)),y=p.getY(i),z=p.getZ(i)
   let c
   if(y>1.587&&y<1.646+Math.min(.046,x*.72)&&z>.087&&x<.076&&!(x<.028&&y>1.644&&y<1.66))c=beard
   if(y>1.726&&y<1.737&&z>.132&&x>.012&&x<.055)c=brow
   if(y<1.558&&x<.49)c=national?black.color:y>1.05?(x>.455||y<1.09||y>1.525||x<.016&&z>.085?trim:jacket):null
   if(c)colors.setXYZ(i,c.r,c.g,c.b)
  }
  colors.needsUpdate=true
 }
}
