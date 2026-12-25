// Adapter for the original Stradale OBJ export inside the supplied GLB.
// Like the test page, read mesh-local coordinates. Here forward is +Z.
const scale = 4.15 / (32.53 - 15.43);
const vertex = `
attribute vec3 p,n;
attribute vec2 uv;
uniform mat4 vp,world;
uniform vec3 pivot;
varying vec3 normal,pos;
varying vec2 tex;
void main(){
  vec4 w=world*vec4(p-pivot,1.);
  gl_Position=vp*w;
  normal=mat3(world)*n;
  pos=w.xyz;
  tex=uv;
}`;
const fragment = `
precision mediump float;
uniform sampler2D albedo;
uniform vec4 tint;
uniform vec3 camera;
uniform float shine, emission;
varying vec3 normal,pos;
varying vec2 tex;
void main(){
  vec4 c=texture2D(albedo,tex)*tint;
  if(c.a<.02) discard;
  vec3 N=normalize(normal)*(gl_FrontFacing?1.:-1.);
  vec3 L=normalize(vec3(-.5,.9,.35)), V=normalize(camera-pos);
  float h=max(0.,dot(N,normalize(L+V)));
  float edge=1.-clamp(dot(N,V),0.,1.);
  vec3 rgb=c.rgb*(.64+.44*max(0.,dot(N,L))+emission);
  rgb+=vec3(.76,.88,1.)*shine*(pow(h,32.)+.35*edge*edge);
  gl_FragColor=vec4(rgb,c.a);
}`;

export async function loadLancia(gl, shader, mul, wheelTransform, signal) {
  const response = await fetch('./assets/lancia_037_stradale_1978.glb',{signal});
  if (!response.ok) throw Error('Lancia GLB '+response.status);
  const bytes = await response.arrayBuffer();
  const length = new DataView(bytes).getUint32(12,true);
  const doc = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,length)));
  const start = 28+length;
  function read(index, Type, size) {
    const a=doc.accessors[index], view=doc.bufferViews[a.bufferView];
    return new Type(bytes,start+(view.byteOffset||0)+(a.byteOffset||0),a.count*size);
  }
  const images=new Map();
  for(const material of doc.materials){
    const map=material.pbrMetallicRoughness.baseColorTexture;
    if(!map || images.has(map.index)) continue;
    const image=doc.images[doc.textures[map.index].source], v=doc.bufferViews[image.bufferView];
    const blob=new Blob([new Uint8Array(bytes,start+v.byteOffset,v.byteLength)],{type:image.mimeType});
    const url=URL.createObjectURL(blob), img=new Image();
    try { img.src=url; await img.decode(); images.set(map.index,img); }
    finally { URL.revokeObjectURL(url); }
  }
  if(signal?.aborted)throw Error('Lancia load cancelled');
  const program=gl.createProgram();
  gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));
  gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  const attrs=['p','n','uv'].map(k=>gl.getAttribLocation(program,k));
  const u={};
  for(const key of ['world','vp','pivot','camera','shine','emission','tint'])
    u[key]=gl.getUniformLocation(program,key);

  function texture(img){
    const t=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,t);
    if(img){
      if(Math.max(img.width,img.height)>1024){
        const c=document.createElement('canvas'), k=1024/Math.max(img.width,img.height);
        c.width=Math.round(img.width*k); c.height=Math.round(img.height*k);
        c.getContext('2d').drawImage(img,0,0,c.width,c.height);
        img=c;
      }
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
    }else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
    const pot=n=>(n&(n-1))===0;
    if(img && pot(img.width) && pot(img.height)) gl.generateMipmap(gl.TEXTURE_2D);
    else {
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
    }
    return t;
  }
  const textures=new Map([[undefined,texture(null)]]);
  for(const [id,img] of images) textures.set(id,texture(img));
  images.clear();
  gl.bindTexture(gl.TEXTURE_2D,null);
  function buffer(target,data){
    const b=gl.createBuffer();
    gl.bindBuffer(target,b);
    gl.bufferData(target,data,gl.STATIC_DRAW);
    return b;
  }
  const parts=[], origin=[0,0,0], hubs=[];
  for(const z of [-1,1]) for(const x of [-1,1])
    hubs.push([x*3.33*scale,1.28*scale,z*5.335*scale]);
  for(const mesh of doc.meshes){
    const prim=mesh.primitives[0], a=prim.attributes;
    const mat=doc.materials[prim.material], pbr=mat.pbrMetallicRoughness;
    const tint=(pbr.baseColorFactor||[1,1,1,1]).map((v,i)=>i===3?v:v**(1/2.2));
    if(!tint[3]) continue;
    const pos=read(a.POSITION,Float32Array,3), norm=read(a.NORMAL,Float32Array,3);
    const uv=a.TEXCOORD_0===undefined?null:read(a.TEXCOORD_0,Float32Array,2);
    const data=new Float32Array(pos.length/3*8);
    for(let i=0,j=0;i<pos.length;i+=3,j+=8){
      data[j]=(17.52-pos[i+1])*scale;
      data[j+1]=pos[i+2]*scale;
      data[j+2]=(24.38-pos[i])*scale;
      data[j+3]=-norm[i+1]; data[j+4]=norm[i+2]; data[j+5]=-norm[i];
      if(uv){data[j+6]=uv[i/3*2];data[j+7]=uv[i/3*2+1];}
    }
    const vertices=buffer(gl.ARRAY_BUFFER,data);
    const idx=read(prim.indices,Uint32Array,1);
    // Each wheel material spans both axles. Share vertices across four index buffers.
    const wheel=['SsrFormulaSpf1Mtl','Brakes1Mtl','Brakes2Mtl'].includes(mat.name);
    const groups=wheel?[[],[],[],[]]:[idx];
    if(wheel) for(let i=0;i<idx.length;i+=3){
      const offset=idx[i]*8;
      groups[(data[offset+2]>0?2:0)+(data[offset]>0?1:0)].push(idx[i],idx[i+1],idx[i+2]);
    }
    groups.forEach((group,i)=>parts.push({
      body:prim.material===18, vertices, indices:buffer(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(group)),count:group.length,
      texture:textures.get(pbr.baseColorTexture?.index), tint, shine:1-.8*(pbr.roughnessFactor??1),
      front:[21,26].includes(prim.material), rear:prim.material===25,
      hub:wheel?i:-1, caliper:mat.name==='Brakes2Mtl'
    }));
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);
  parts.sort((a,b)=>b.tint[3]-a.tint[3]);
  return function draw(world,vp,eye,phase,steer,lights,brake,paint){
    const color=paint&&[...paint.slice(1).match(/../g).map(s=>parseInt(s,16)/255),1];
    const spin=hubs.map(p=>mul(world,wheelTransform(p,phase,p[2]>0?steer:0)));
    gl.useProgram(program);
    gl.uniformMatrix4fv(u.vp,false,vp);
    gl.uniform3fv(u.camera,eye);
    for(const a of attrs) gl.enableVertexAttribArray(a);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    for(const part of parts){
      const {hub,tint}=part, pivot=hubs[hub]||origin;
      const matrix=part.caliper?mul(world,wheelTransform(pivot,0,pivot[2]>0?steer:0)):spin[hub]||world;
      gl.depthMask(tint[3]===1);
      gl.uniformMatrix4fv(u.world,false,matrix);
      gl.uniform3fv(u.pivot,pivot);
      gl.uniform4fv(u.tint,part.body&&color?color:tint);
      gl.uniform1f(u.shine,part.shine);
      gl.uniform1f(u.emission,part.front&&lights?2:part.rear&&brake?1:0);
      gl.bindTexture(gl.TEXTURE_2D,part.texture);
      gl.bindBuffer(gl.ARRAY_BUFFER,part.vertices);
      for(let i=0;i<3;i++) gl.vertexAttribPointer(attrs[i],i===2?2:3,gl.FLOAT,false,32,i*12);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,part.indices);
      gl.drawElements(gl.TRIANGLES,part.count,gl.UNSIGNED_SHORT,0);
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);
    gl.bindTexture(gl.TEXTURE_2D,null);
    for(const a of attrs) gl.disableVertexAttribArray(a);
  };
}
