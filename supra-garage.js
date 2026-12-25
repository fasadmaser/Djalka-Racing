import * as THREE from 'three';
import {loadSupra} from './supra-model.js?v=2';

import {loadSports} from './sports.js';
let sharedRenderer;
// Share the game's depth buffer so buildings and other vehicles occlude the Supra.
export async function loadGarageSupra(gl,restore,signal,id="supra",length){
  const rig=id==="supra"?await loadSupra(undefined,1024,signal):await loadSports(id,length,signal);
  if(signal?.aborted)throw Error('Supra load cancelled');
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera();
  const sunlight=new THREE.DirectionalLight(0xfff7e8,4.2);
  sunlight.position.set(-20,35,18);
  scene.add(rig.root,sunlight,new THREE.HemisphereLight(0xeaf5ff,0xbbb8b0,3.6));
  rig.root.matrixAutoUpdate=false;
  let renderer;
  try{
    renderer=sharedRenderer??=new THREE.WebGLRenderer({canvas:gl.canvas,context:gl,alpha:true});
    renderer.autoClear=false;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.resetState();
  }finally{restore()}
  const paints=new Map();
  rig.root.traverse(({material:m})=>{
    if(m?.color&&/^(Paint$|bM_CarPaint_Max1$)|202[04]Paint_Material/i.test(m.name))paints.set(m,m.color.clone());
  });
  return function drawSupra(world,vp,eye,phase,steer,paint){
    for(const [m,original] of paints)m.color.set(paint||original);
    rig.pose(phase,steer);
    rig.root.matrix.fromArray(world);
    rig.root.matrixWorldNeedsUpdate=true;
    // The game passes combined projection/view. Keep the actual camera
    // translation for specular lighting and fold view rotation into projection.
    camera.position.fromArray(eye);
    camera.updateMatrixWorld();
    camera.projectionMatrix.fromArray(vp).multiply(camera.matrixWorld);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    try{
      renderer.resetState();
      renderer.setViewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
      renderer.render(scene,camera);
    }finally{
      renderer.resetState();
      restore();
    }
  };
}
