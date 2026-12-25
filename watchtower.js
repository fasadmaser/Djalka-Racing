// Local coordinates follow the axes of the school park. One unit is one metre.
const watchtower = (() => {
 const site={x:-327,z:-89,a:Math.atan2(.259,.966),w:3.12,l:3.12};
 const tau=Math.PI*2, polar=(r,a,y)=>[r*Math.sin(a),y,r*Math.cos(a)];
 const stone=[.64,.55,.44], slate=[.32,.30,.27], iron=[.16,.14,.12], light=[1,.85,.48];
 const radius=y=>3-y*.055;
 function build(detail){
  const m=new Mesh();
  let seed=327;
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const slab=(y,r,h,col)=>m.box(0,y,0,2*r,h,2*r,col);
  slab(0,3.12,.32,slate);
  for(let side=0;side<4;side++){
   const a=side*tau/4,s=Math.sin(a),c=Math.cos(a);
   const point=(u,y,v)=>[u*c+v*s,y,v*c-u*s];
   const block=(u,y,v,w,h,d,col)=>m.box(...point(u,y,v),w,h,d,col,a);
   const tone=[1,.82,.72,.92][side];
   // Individual projecting stones over recessed mortar. Leave deep reveals at openings.
   const wall=(l,r,b,t,d,col)=>m.quad(point(l,b,radius(b)+d),point(r,b,radius(b)+d),
    point(r,t,radius(t)+d),point(l,t,radius(t)+d),col);
   const openings=[[5.1,7.5,.57],[10,11.3,.12],[14.5,15.8,.12],[19,20.3,.12],[22.5,24.3,.39]];
   for(let i=0;i<50;i+=detail?1:50){
    const y=i*.5,r=radius(y),gap=openings.find(([b,t])=>y>=b&&y<t);
    if(!detail){
     m.quad(point(-r,y,r),point(r,y,r),point(radius(25),25,radius(25)),point(-radius(25),25,radius(25)),shade(stone,tone));
     continue;
    }
    for(const [lo,hi] of gap?[[-r,-gap[2]],[gap[2],r]]:[[-r,r]]){
     wall(lo,hi,y,y+.5,-.025,shade(slate,tone));
     for(let u=lo;u<hi;){
      let end=u+.54+rand()*.65;
      if(hi-end<.34)end=hi;
      const d=.012+.046*rand(),col=shade(stone,tone*(.78+rand()*.4));
      wall(u+.009,end-.009,y+.014,y+.497,d,col);
      const p=(x,h,v)=>point(x,h,radius(h)+v);
      m.quad(p(u,y+.014,d),p(end,y+.014,d),p(end,y+.014,-.03),p(u,y+.014,-.03),shade(col,.52));
      m.quad(p(u,y+.014,d),p(u,y+.497,d),p(u,y+.497,-.03),p(u,y+.014,-.03),shade(col,.66));
      u=end;
     }
    }
   }
   for(const [bottom,top,w] of openings){
    const b=Math.ceil(bottom*2)/2,t=Math.ceil(top*2)/2;
    wall(-w,w,b,t,detail?-.28:.025,[.065,.047,.034]);
    if(!detail)continue;
    for(const sign of [-1,1]){
     const x=sign*w;
     m.quad(point(x,b,radius(b)+.06),point(x,t,radius(t)+.06),point(x,t,radius(t)-.3),point(x,b,radius(b)-.3),slate);
    }
    for(const y of [b-.12,t])block(0,y,radius(y)-.08,2*w+.42,.16,.43,shade(stone,tone*1.14));
    if(w>.3){
     for(let j=0;j<9;j++){
      const arch=(i,r)=>point(Math.cos(i*Math.PI/9)*r,t-w+Math.sin(i*Math.PI/9)*r,radius(t)+.12);
      m.quad(arch(j,w),arch(j+1,w),arch(j+1,w+.19),arch(j,w+.19),shade(stone,tone*(1+rand()*.18)));
     }
    }
   }
   // Projecting stone galleries on stepped corbels.
   for(const x of [-.56,.56])for(let k=0;k<3;k++)
    block(x,21.45+k*.28,1.9+k*.09,.27,.28,.45+k*.18,shade(stone,tone*.9));
   block(0,22.29,2.1,1.68,.22,.98,slate);
   block(0,22.51,2.46,1.58,.85,.22,shade(stone,tone));
   for(const x of [-.69,.69])block(x,22.51,2,.22,.85,.9,shade(stone,tone));
   block(0,23.36,2.43,1.7,.12,.34,slate);
  }
  slab(25,1.84,.22,stone);
  for(let i=0;i<12;i++){
   const r=2.04-.156*i,y=25.22+i*.38;
   slab(y,r,.095,slate);
   slab(y+.095,r-.085,.285,shade(stone,.84+i*.01));
  }
  slab(29.78,.19,.22,stone);
  if(detail)garden(m,rand);
  return m.upload();
 }
 function garden(m,rand){
  // Concentric courses of wedge-shaped setts.
  for(let row=0;row<14;row++){
   const r=3+row*.5,n=Math.round(tau*r/.78);
   const p=(i,d)=>polar(r+d,tau*(i+row*.5)/n,.022);
   for(let i=0;i<n;i++)m.quad(p(i,0),p(i+.976,0),p(i+.976,.48),p(i,.48),
    shade([0,5,12,13].includes(row)?slate:stone,1+rand()*.35));
  }
  const pier=(a,y,w,h,col)=>m.box(...polar(9,a,y),w,h,w,col,a);
  for(let q=0;q<4;q++){
   const base=q*tau/4;
   // Leave the walkway axes open, including the offset northern approach.
   for(let j=0;j<4;j++){
    const a=base+.43+j*.235;
    pier(a,.02,.54,.29,slate);pier(a,.31,.39,.86,stone);pier(a,1.17,.54,.13,slate);
    pier(a,1.3,.29,.41,light);pier(a,1.71,.46,.085,iron);pier(a,1.795,.24,.09,iron);
    if(j===3)continue;
    const chain=t=>polar(9,a+t*.235,1.02-.98*t*(1-t));
    for(let i=0;i<12;i++){
     const [x,y,z]=chain(i/12),[X,Y,Z]=chain((i+1)/12);
     m.box((x+X)/2,(y+Y)/2,(z+Z)/2,.195,.065,.044,iron,a+.235*i/12);
    }
   }
   const [x,,z]=polar(10.65,base+.83,0);
   m.tree(x,z,3.3+rand());
   for(let k=0;k<10;k++){
    const angle=base+.48+rand()*.62,r=9.6+rand()*1.08,h=.28+rand()*.62;
    const [x,,z]=polar(r,angle,0),col=k%3?[.19,.39,.16]:slate;
    const edge=i=>[x+h*.78*Math.cos(i*tau/7),.12+h*.48,z+h*.66*Math.sin(i*tau/7)];
    for(let i=0;i<7;i++){
     m.tri(edge(i),edge(i+1),[x+.12,h+.12,z],shade(col,.8+rand()*.55));
     m.tri(edge(i),edge(i+1),[x,-.21,z],shade(col,.72));
    }
   }
  }
 }
 let nearMesh,farMesh,material,transform;
 function mesh(e){
  transform??=model(site.x,.12,site.z,site.a);
  return gl&&Math.hypot(e[0]-site.x,e[1]-12,e[2]-site.z)<145?
    (nearMesh??=build(true)):(farMesh??=build(false));
 }
 function setup(){
  const p=gl.createProgram();
  gl.attachShader(p,shader(gl.VERTEX_SHADER,`
   attribute vec3 p,c;
   uniform mat4 matrix;
   uniform float gold;
   varying mediump vec3 tint,local;
   void main(){
    gl_Position=matrix*vec4(p,1.);
    local=p;
    float u=min(abs(p.x),abs(p.z));
    float v=max(abs(p.x),abs(p.z));
    float offset=(u-1.42)*2.1/(1.+p.y*.12);
    float beam=1./(1.+offset*offset);
    float glow=beam*(1.-smoothstep(0.,15.,p.y))+.75*smoothstep(19.,25.,p.y);
    float lamp=step(.8,c.g)*step(.98,c.r);
    tint=c+gold*vec3(1.,.51,.10)*(c.r*glow*step(v,3.2)+lamp);
   }`));
  gl.attachShader(p,shader(gl.FRAGMENT_SHADER,`
   precision mediump float;
   varying mediump vec3 tint,local;
   uniform sampler2D grain;
   uniform float mist;
   void main(){
    vec2 uv=vec2(local.x+local.z,local.y);
    if(local.y<.2)uv=local.xz;
    float grain1=texture2D(grain,uv*.14).r-.5;
    float grain2=texture2D(grain,uv*.63).r-.5;
    gl_FragColor=vec4(mix(tint*(1.+grain1*.25+grain2*.15),vec3(.69,.78,.81),mist),1.);
   }`));
  gl.bindAttribLocation(p,ap,'p');gl.bindAttribLocation(p,ac,'c');gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  const loc=name=>gl.getUniformLocation(p,name);
  return {p,matrix:loc('matrix'),gold:loc('gold'),mist:loc('mist'),grain:loc('grain')};
 }
 function render(vp,e){
  if(!real)return;
  const m=mesh(e),s=material??=setup(),hour=new Date().getHours();
  gl.useProgram(s.p);
  gl.uniformMatrix4fv(s.matrix,false,mul(vp,transform));
  gl.uniform1i(s.grain,7);
  gl.uniform1f(s.gold,hour>=18||hour<6?1.32:.38);
  gl.uniform1f(s.mist,Math.min(.85,Math.hypot(site.x-e[0],site.z-e[2])/1800));
  gl.bindBuffer(gl.ARRAY_BUFFER,m.b);
  gl.vertexAttribPointer(ap,3,gl.FLOAT,false,24,0);
  gl.vertexAttribPointer(ac,3,gl.FLOAT,false,24,12);
  gl.drawArrays(gl.TRIANGLES,0,m.n);
  gl.useProgram(program);
 }
 function mark(g,px,pz){
  if(!real)return;
  const x=px(site.x),z=pz(site.z),{width:w,height:h}=g.canvas;
  if(x<0||x>w||z<0||z>h)return;
  g.save();g.font='bold 12px system-ui';g.textAlign='center';
  g.fillStyle='#ffcf73';g.strokeStyle='#251906';g.lineWidth=2;
  g.beginPath();g.moveTo(x-5,z+5);g.lineTo(x-3,z-6);g.lineTo(x,z-11);
  g.lineTo(x+3,z-6);g.lineTo(x+5,z+5);g.closePath();g.stroke();g.fill();
  const label='Чеченская башня',r=g.measureText(label).width/2+5;
  const u=Math.max(r,Math.min(w-r,x)),v=z<32?z+23:z-17;
  g.lineWidth=3;g.strokeText(label,u,v);g.fillText(label,u,v);g.restore();
 }
 function contact(x,z,a,id){
  return real&&Math.abs(x-site.x)<11&&Math.abs(z-site.z)<11?boxContact(vehicleBox(x,z,a,id),site):null;
 }
 return {site,render,mark,contact,soft:e=>[mesh(e),transform]};
})();
