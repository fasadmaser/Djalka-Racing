import * as THREE from './vendor/three.module.min.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';

export async function loadSupra(onProgress, textureLimit=1024, signal){
  const loader=new GLTFLoader(), url='./toyota_supra_mk4_a80.glb';
  async function fetchModel(){
    const response=await fetch(url,{signal});
    if(!response.ok)throw Error('GLB '+response.status);
    return loader.parseAsync(await response.arrayBuffer(),'./');
  }
  const {scene:body}=await (signal?fetchModel():loader.loadAsync(url,onProgress));
  // Local +Z points towards the bonnet. The standalone test rotates the whole rig.
  const root=new THREE.Group();
  root.add(body);
  const box=new THREE.Box3().setFromObject(body,true);
  body.scale.multiplyScalar(4.52/(box.max.z-box.min.z));
  box.setFromObject(body,true);
  body.position.sub(box.getCenter(new THREE.Vector3()));
  body.position.y=(box.min.y*-1);
  root.updateMatrixWorld(true);

  const wheels=[];
  for(const id of ['FL','FR','RL','RR']){
    const wheel=body.getObjectByName('WHEEL_'+id);
    const brake=body.getObjectByName('CALIPER_'+id);
    const pivot=new THREE.Group();
    wheel.getWorldPosition(pivot.position);
    root.add(pivot);
    pivot.attach(wheel);
    pivot.attach(brake);
    // The export has camber and mirrored axles. Roll in wheel-local space.
    const rest=wheel.quaternion.clone();
    const sign=Math.sign(new THREE.Vector3(1,0,0).applyQuaternion(rest).x);
    wheels.push({wheel,pivot,rest,sign,front:id[0]==='F'});
  }
  const textures=new Set(),resized=new Map();
  root.traverse(o=>{
    if(!o.isMesh)return;
    const m=o.material;
    // A second full-scene refraction pass is expensive on mobile.
    if(m.transmission>0){
      m.transmission=0;
      m.transparent=true;
      m.depthWrite=false;
      m.opacity=Math.min(m.opacity,.4);
    }
    for(const t of Object.values(m)){
      if(!t?.isTexture||textures.has(t))continue;
      textures.add(t);
      const img=t.image, k=textureLimit/Math.max(img.width,img.height);
      if(k<1){
        if(resized.has(img)){
          t.image=resized.get(img);t.needsUpdate=true;
          continue;
        }
        const c=document.createElement('canvas');
        c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);
        c.getContext('2d').drawImage(img,0,0,c.width,c.height);
        resized.set(img,c);t.image=c;t.needsUpdate=true;
      }
    }
  });
  function pose(phase,steer){
    for(const {wheel,pivot,rest,sign,front} of wheels){
      pivot.rotation.y=front?steer:0;
      wheel.quaternion.copy(rest);
      wheel.rotateX(sign*phase);
    }
  }
  return {root,wheels,pose};
}
