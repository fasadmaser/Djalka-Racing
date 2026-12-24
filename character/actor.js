import * as T from 'three'
export async function character(){
 const data=await (await fetch('./man.bin')).arrayBuffer()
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
