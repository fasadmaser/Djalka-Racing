import * as T from 'three';
import {GLTFLoader} from './vendor/GLTFLoader.js';

export async function loadSports(id,length,signal){
  const res=await fetch('./assets/cars/'+id+'.glb',{signal});
  if(!res.ok)throw Error('GLB '+res.status);
  const {scene:body}=await new GLTFLoader().parseAsync(await res.arrayBuffer(),'./');
  const root=new T.Group();
  root.add(body);
  const bounds=new T.Box3().setFromObject(body,true);
  const scale=length/(bounds.max.z-bounds.min.z);
  body.scale.setScalar(scale);
  bounds.getCenter(body.position).multiplyScalar(-scale);
  body.position.y=-bounds.min.y*scale;
  root.updateMatrixWorld(true);
  const nodes=[];
  body.traverse(o=>{
    if(/^(3DWheel|Wheel1A)/.test(o.name))nodes.push(o);
    if(o.material?.transmission>0){
      Object.assign(o.material,{transmission:0,transparent:true,opacity:.35,depthWrite:false});
    }
  });
  const wheels=nodes.map(node=>{
    const pivot=new T.Group();
    new T.Box3().setFromObject(node,true).getCenter(pivot.position);
    root.add(pivot);
    pivot.attach(node);
    return pivot;
  });
  if(wheels.length!==4||wheels.filter(w=>w.position.z>0).length!==2)throw Error('Invalid axles');
  function pose(phase,steer){
    for(const w of wheels)w.rotation.set(phase,w.position.z>0?steer:0,0,'YXZ');
  }
  return {root,pose,wheels};
}
