import * as T from 'three'
export async function character(){
 const data=await (await fetch('../character/man.bin')).arrayBuffer()
 const n=new Uint32Array(data,0,1)[0], g=new T.BufferGeometry()
 const positions=new Float32Array(data,4,n*3)
 const colors=new Uint8Array(data,data.byteLength-n*3)
 g.setIndex(new T.BufferAttribute(new Uint16Array(data,4+n*12,(data.byteLength-4-n*15)/2),1))
 g.setAttribute('position',new T.BufferAttribute(positions,3))
 g.setAttribute('color',new T.BufferAttribute(Float32Array.from(colors,c=>(c/255)**2.2),3))
 g.computeVertexNormals()
 const bones=[]
 function joint(parent,x,y,z){
  const b=new T.Bone()
  b.position.set(x,y,z)
  parent?.add(b)
  bones.push(b)
  return b
 }
 const root=joint(null,0,.98,0), chest=joint(root,0,.12,0)
 for(const s of [-1,1]){
  const hip=joint(root,.115*s,0,0)
  joint(hip,.045*s,-.45,.032)
  const arm=joint(chest,.197*s,.365,.023)
  joint(arm,.175*s,-.2,0)
 }
 const ids=[],weights=[]
 for(let i=0;i<positions.length;i+=3){
  const x=Math.abs(positions[i]), y=positions[i+1], k=positions[i]>0?6:2
  let a=0,b=1,w=(y-1)/.23
  if(x>.19 && y>.94 && x+.62*y>1.055){
   a=1;b=k+2;w=(x-.165)/.088
   if(x>.29){a=b;b++;w=(x-.32)/.1}
  }else if(y<1){
   a=0;b=k;w=(1-y)/.16
   if(y<.65){a=k;b++;w=(.60-y)/.14}
  }
  w=T.MathUtils.clamp(w,0,1)
  ids.push(a,b,0,0);weights.push(1-w,w,0,0)
 }
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4))
 g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
 const mesh=new T.SkinnedMesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}))
 mesh.add(root);mesh.bind(new T.Skeleton(bones));mesh.frustumCulled=false
 let phase=0,pace=0
 mesh.poseStep=(dt,speed,turn,sit)=>{
  pace=T.MathUtils.damp(pace,Math.min(1,speed/1.35),10,dt)
  phase+=dt*(5+speed*1.6)
  const stride=Math.sin(phase)*pace,run=Math.min(1,speed/4)
  root.position.y=.98+pace*.035*Math.cos(2*phase)-.42*sit
  chest.rotation.set(.12*run+.38*sit+.012*Math.sin(performance.now()/600),stride*.12+turn*.16,turn*.08)
  for(const s of [-1,1]){
   const k=s>0?6:2
   bones[k].rotation.set(s*stride*(.35+.3*run)-.11*pace-1.3*sit,0,-s*.105)
   bones[k+1].rotation.x=pace*(.16+Math.max(0,-s*Math.cos(phase))*(.48+.85*run))+sit*1.3
   bones[k+2].rotation.set(-s*stride*.48+.13-.42*sit,0,-s*.55)
   bones[k+3].rotation.x=-.22-.85*run-.6*sit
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
 const jacket=new T.Color(opponent?0x2d6875:0x97452e)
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
   if(y<1.558&&x<.49)c=national?black.color:y>1.05?jacket:null
   if(c)colors.setXYZ(i,c.r,c.g,c.b)
  }
  colors.needsUpdate=true
 }
}

export function animate(mesh,f){
 const [hips,chest,...limbs]=mesh.skeleton.bones
 const t=f.time,peak=Math.sin(Math.PI*Math.min(1,t)),hit=Math.sin(Math.PI*Math.min(1,t*1.35))
 const amount=name=>f.move===name?peak:0
 const guard=f.guard,grab=amount('grab'),kick=amount('kick'),slip=amount('dodge')
 const down=f.move==='down'?T.MathUtils.smoothstep(t,0,.35)*(1-T.MathUtils.smoothstep(t,.7,1)):0
 const punch=f.move==='punch'?hit:0
 hips.rotation.x=down*1.49
 hips.position.y-=down*.83+slip*.17
 chest.rotation.x+=slip*.35+grab*.25-kick*.24-amount('hurt')*.35-down*.15
 chest.rotation.z+=slip*.42+amount('held')*.33
 chest.rotation.y+=punch*.56
 for(let i=0;i<2;i++){
  const [hip,knee,arm,elbow]=limbs.slice(i*4)
  const reach=(i?punch:0)+grab
  arm.rotation.x-=guard*.92+reach*1.69+down*.35
  elbow.rotation.x-=guard*1.37+grab*.39
  arm.rotation.z+=(i?1:-1)*down*.56
  hip.rotation.x-=slip*.48+down*.32+(i?0:kick*1.85)
  knee.rotation.x+=slip*.9+down*.65+(i?0:kick*(t<.42?1-t*2:.12))
 }
}
