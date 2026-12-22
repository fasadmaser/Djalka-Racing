// Original procedural GLB generator for Djalka-Racing. No third-party model assets.
function generate(id){
 const cfg={
 priora:{w:.84,l:2.175,rad:.29,ax:1.246,paint:[.526,.545,.565],roof:[[-1.49,.72,.95,.70,.99],[-.85,.74,.96,.62,1.38],[-.57,.74,.96,.62,1.42],[.22,.74,.95,.62,1.41],[.97,.73,.92,.72,.95]],top:[.89,.94,.96,.95,.88,.79]},
 sedan:{w:.91,l:2.24,rad:.32,ax:1.35,paint:[.93,.95,.97],roof:[[-1.42,.78,.96,.78,.98],[-.70,.77,.96,.65,1.43],[-.42,.78,.96,.67,1.48],[.18,.79,.96,.67,1.47],[.98,.78,.96,.78,.98]],top:[.83,.92,.97,.98,.92,.77]},
 bmw_x6:{w:1.02,l:2.43,rad:.40,ax:1.48,paint:[.15,.34,.58],roof:[[-1.95,.89,1.09,.89,1.11],[-1.04,.89,1.12,.76,1.70],[-.48,.9,1.12,.79,1.77],[.36,.9,1.12,.78,1.76],[1.18,.89,1.10,.89,1.12]],top:[.96,1.10,1.13,1.14,1.09,.95]},
 g63:{w:1.01,l:2.32,rad:.41,ax:1.44,paint:[.075,.085,.10],roof:[[-2.05,.89,1.12,.88,1.86],[-1.87,.91,1.13,.85,1.98],[-.60,.91,1.14,.85,2.01],[.75,.91,1.14,.85,1.99],[1.12,.89,1.13,.88,1.16]],top:[1.05,1.15,1.18,1.18,1.15,1.08]},
 urus:{w:1.05,l:2.48,rad:.39,ax:1.51,paint:[.91,.58,.055],roof:[[-1.93,.92,1.04,.92,1.06],[-1.03,.91,1.08,.75,1.62],[-.43,.92,1.10,.77,1.72],[.30,.92,1.10,.76,1.70],[1.22,.91,1.08,.91,1.10]],top:[.94,1.07,1.10,1.12,1.06,.84]},
 cayenne:{w:1.01,l:2.40,rad:.39,ax:1.46,paint:[.83,.86,.89],roof:[[-1.95,.88,1.07,.88,1.10],[-1.19,.89,1.12,.76,1.70],[-.48,.90,1.12,.78,1.81],[.35,.90,1.12,.77,1.79],[1.22,.88,1.10,.88,1.12]],top:[.91,1.08,1.13,1.14,1.09,.89]}
 }[id==="solaris"?"sedan":id];
 if(id==="solaris"){cfg.paint=[.98,.98,.97];cfg.roof=[[-1.42,.78,.96,.78,.98],[-.83,.79,.98,.68,1.34],[-.46,.79,.98,.69,1.49],[.15,.79,.98,.69,1.48],[.54,.79,.98,.69,1.38],[1.10,.79,.98,.79,.99]];}
 const {w,l,rad,ax,roof,top}=cfg,parts={Body:{},Wheel:{},Headlights:{},BrakeLights:{}};
 const mats=[["Paint",cfg.paint,.7,.27],["Glass",[.12,.23,.32],.25,.17],["Rubber",[.045,.05,.06],0,.91],["Alloy",[.63,.69,.74],.85,.29],["Trim",[.075,.085,.095],.25,.55],["Tail",[.56,.025,.045],.1,.32],["Lens",[.74,.82,.87],.2,.22],["Headlight",[.92,.98,1],0,.18],["Brake",[1,.045,.025],0,.25]];
 if(id==="g63"){mats[0][2]=.88;mats[0][3]=.16;mats[1][1]=[.065,.105,.15];mats[1][3]=.10;}
 if(id==="solaris"){mats[0][2]=.48;mats[0][3]=.16;mats[1][1]=[.12,.20,.27];mats[1][3]=.12;}
 let part="Body";const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 function tri(a,b,c,mat,k=1){let u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]),q=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],d=Math.hypot(...q);if(d<1e-8)return;q=q.map(v=>v/d);let p=parts[part][mat]??=([]);for(const x of [a,b,c])p.push(...x,...q,Math.min(1,k))}
 const Q=(a,b,c,d,m,k)=>{tri(a,b,c,m,k);tri(a,c,d,m,k)};
 function box(x,y,z,ww,hh,dd,m){const a=[x-ww/2,y-hh/2,z-dd/2],b=[x+ww/2,y-hh/2,z-dd/2],c=[x+ww/2,y-hh/2,z+dd/2],d=[x-ww/2,y-hh/2,z+dd/2],e=[a[0],y+hh/2,a[2]],f=[b[0],y+hh/2,b[2]],g=[c[0],y+hh/2,c[2]],h=[d[0],y+hh/2,d[2]];Q(a,e,f,b,m,.75);Q(b,f,g,c,m,.88);Q(c,g,h,d,m,.91);Q(d,h,e,a,m,.83);Q(e,h,g,f,m,1);Q(a,b,c,d,m,.6)}
 const profile=[[-1,.79,top[0]],[-.91,.94,top[1]],[-.60,1,top[2]],[.05,1,top[3]],[.70,.98,top[4]],[.92,.91,(top[4]+top[5])/2],[1,.77,top[5]]];
 function sample(z){let t=z/l,i=1;while(i<profile.length-1&&profile[i][0]<t)i++;const a=profile[i-1],b=profile[i],f=(t-a[0])/(b[0]-a[0]);return [w*(a[1]+(b[1]-a[1])*f),a[2]+(b[2]-a[2])*f]}
 const zs=new Set(profile.map(p=>p[0]*l));for(let i=0;i<=36;i++)zs.add(-l+2*l*i/36);for(const a of [-ax,ax])for(let i=0;i<=12;i++)zs.add(a+(rad+.065)*Math.cos(i*Math.PI/12));
 const rings=[...zs].filter(z=>z>=-l&&z<=l).sort((a,b)=>a-b).map(z=>{let [ww,t]=sample(z),bot=.23;for(const a of [-ax,ax]){let f=(z-a)/(rad+.065);if(Math.abs(f)<1)bot=Math.max(bot,rad+.015+(rad+.065)*Math.sqrt(1-f*f))}bot=Math.min(bot,t-.14);return [[-ww*.78,bot,z],[ww*.78,bot,z],[ww*.96,bot+.055,z],[ww,t-.19,z],[ww*.97,t-.075,z],[ww*.81,t,z],[ww*.38,t+.018,z],[-ww*.38,t+.018,z],[-ww*.81,t,z],[-ww*.97,t-.075,z],[-ww,t-.19,z],[-ww*.96,bot+.055,z]]});
 const sh=[.56,.68,.78,.90,.98,1,1,.99,.94,.87,.78,.65];
 for(let i=1;i<rings.length;i++)for(let j=0;j<12;j++)Q(rings[i-1][j],rings[i-1][(j+1)%12],rings[i][(j+1)%12],rings[i][j],0,sh[j]);
 for(const ring of [rings[0],rings.at(-1)])for(let j=1;j<11;j++)tri(ring[0],ring[j],ring[j+1],0,.84);
 box(0,.35,0,w*1.35,.23,l*1.75,4);
 // Roof has a narrow painted crown, separate side windows, front and rear glass.
 const cab=roof.map(([z,bw,by,tw,ty])=>[[-bw,by,z],[bw,by,z],[tw,ty,z],[-tw,ty,z]]);
 const offset=(p,side)=>[p[0]+side*.012,p[1]+.006,p[2]];
 for(let i=1;i<cab.length;i++){const a=cab[i-1],b=cab[i];Q(a[3],a[2],b[2],b[3],0,1);
 for(const side of [-1,1]){const lo=side===1?1:0,hi=side===1?2:3;Q(a[lo],b[lo],b[hi],a[hi],0,.88);
 const L=mix(a[lo],a[hi],.10),U=mix(a[lo],a[hi],.91),R=mix(b[lo],b[hi],.10),V=mix(b[lo],b[hi],.91);
 if(Math.max(a[hi][1]-a[lo][1],b[hi][1]-b[lo][1])>.16)Q(offset(mix(L,R,.055),side),offset(mix(L,R,.945),side),offset(mix(U,V,.945),side),offset(mix(U,V,.055),side),1,.92);
 }}
 // Replace sloped roof end panels with glass, keeping narrow painted borders.
 for(const i of [1,cab.length-1]){const a=cab[i-1],b=cab[i];const rear=i===1,front=i===cab.length-1;if(!rear&&!front)continue;const p=mix(a[3],a[2],.055),q=mix(a[3],a[2],.945),u=mix(b[3],b[2],.945),v=mix(b[3],b[2],.055);const lift=p=>[p[0],p[1]+.012,p[2]+(rear?-.008:.008)];Q(lift(mix(p,v,.06)),lift(mix(q,u,.06)),lift(mix(q,u,.94)),lift(mix(p,v,.94)),1,1)}
 if(id==="g63"){const a=cab[0];Q([a[0][0]*.91,a[0][1]+.08,a[0][2]-.01],[a[1][0]*.91,a[1][1]+.08,a[1][2]-.01],[a[2][0]*.91,a[2][1]-.08,a[2][2]-.01],[a[3][0]*.91,a[3][1]-.08,a[3][2]-.01],1,.86)}
 for(const side of [-1,1]){
  const h=top[3]-.18;for(const z of [-.65,.42])box(side*(w+.006),h,z,.035,.038,.17,3);
  box(side*(w+.065),top[3]+.025,.78,.23,.12,.24,0);box(side*(w+.066),top[3]+.025,.65,.19,.085,.018,1);
  if(id==="g63")continue;
  // Sculpted light strips following the front and rear corners.
  const a=[side*w*.91,top[5]-.04,l-.09],b=[side*w*.42,top[5]-.065,l+.012],c=[side*w*.43,top[5]-.18,l+.016],d=[side*w*.86,top[5]-.17,l-.08];Q(a,b,c,d,6,.94);
  const e=[side*w*.88,top[0]-.02,-l+.03],f=[side*w*.35,top[0]-.055,-l-.016],g=[side*w*.35,top[0]-.18,-l-.016],h2=[side*w*.86,top[0]-.16,-l+.03];Q(e,f,g,h2,5,.9);
  part="Headlights";Q(...[a,b,c,d].map(p=>[p[0],p[1],p[2]+.012]),7,1);
  part="BrakeLights";Q(...[e,f,g,h2].map(p=>[p[0],p[1],p[2]-.012]),8,1);part="Body";
 }
 const grillY=top[5]-.24,grillW=id==="bmw_x6"?w*.56:id==="g63"?w*1.20:w*1.13;
 if(id==="g63"){box(0,.84,l+.045,1.05,.40,.065,4);for(let i=0;i<13;i++)box((i-6)*.075,.84,l+.09,.018,.34,.025,3);box(0,.42,l+.035,1.82,.28,.19,4);for(const side of [-1,1]){box(side*.64,.43,l+.14,.45,.16,.025,4);for(let i=0;i<4;i++)box(side*.64,.38+i*.035,l+.16,.39,.009,.015,3)}}else if(id==="bmw_x6"){for(const side of [-1,1]){box(side*w*.28,grillY,l+.015,grillW,.26,.025,4);for(let i=0;i<5;i++)box(side*w*.28+(i-2)*.07,grillY,l+.032,.018,.22,.02,3)}}
 else{box(0,grillY,l+.015,grillW,.23,.028,4);for(let i=0;i<3;i++)box(0,grillY+(i-1)*.067,l+.035,grillW*.91,.014,.016,3)}
 box(0,.30,l-.025,w*1.52,.12,.08,4);box(0,.32,-l+.02,w*1.52,.14,.08,4);box(0,.53,-l-.04,.47,.12,.022,6);
 if(id==="g63"){
 function discZ(x,y,z,r,m,inner=0){for(let i=0;i<48;i++){const a=i*Math.PI/24,b=(i+1)*Math.PI/24,p=(r,t)=>[x+r*Math.cos(t),y+r*Math.sin(t),z];if(inner)Q(p(r,a),p(r,b),p(inner,b),p(inner,a),m,1);else tri([x,y,z],p(r,a),p(r,b),m,1)}}
 for(const side of [-1,1]){
 const x=side*.70;discZ(x,.99,l+.04,.185,4);discZ(x,.99,l+.055,.16,6);discZ(x,.99,l+.065,.11,4);discZ(x,.99,l+.075,.065,6);discZ(x,.99,l+.08,.15,3,.132);
 part="Headlights";discZ(x,.99,l+.085,.145,7,.126);discZ(x,.99,l+.087,.052,7);part="Body";
 box(side*.73,.76,-l-.045,.23,.13,.06,5);part="BrakeLights";box(side*.73,.76,-l-.082,.19,.085,.012,8);part="Body";
 box(side*1.04,.38,0,.19,.085,2.0,4);box(side*1.10,.425,0,.08,.025,1.85,3);
 for(const z of [-ax,ax])for(let i=0;i<24;i++){let a=i*Math.PI/24,b=(i+1)*Math.PI/24,p=(r,t)=>[side*1.035,rad+r*Math.sin(t),z+r*Math.cos(t)];Q(p(rad+.065,a),p(rad+.065,b),p(rad+.15,b),p(rad+.15,a),0,.95)}
 for(const z of [-1.6,-.53,.61]){box(side*.934,1.12,z,.035,.28,.025,4);box(side*.96,1.02,z,.045,.045,.10,4)}
 box(side*.93,1.17,.98,.17,.06,.12,6);box(side*.76,2.005,-.55,.09,.055,2.3,4);
 }
 discZ(0,.84,l+.12,.14,3,.12);for(let i=0;i<3;i++){let a=Math.PI/2+i*2*Math.PI/3;tri([-.018*Math.sin(a),.84+.018*Math.cos(a),l+.125],[.018*Math.sin(a),.84-.018*Math.cos(a),l+.125],[.12*Math.cos(a),.84+.12*Math.sin(a),l+.125],3)}
 discZ(0,1.12,-l-.12,.39,2);discZ(0,1.12,-l-.22,.34,0);discZ(0,1.12,-l-.23,.10,3);
 box(0,.54,l+.14,.48,.12,.025,6);box(0,.54,-l-.08,.48,.12,.025,6);
 }
 if(id==="solaris"){
 const front=l+.025,back=-l-.025;
 box(0,.52,front,1.12,.28,.045,4);
 for(let i=0;i<5;i++)box(0,.54+i*.045,front+.028,1.05-i*.035,.012,.018,3);
 box(0,.30,front,.99,.12,.06,4);box(0,.76,front,.13,.06,.025,3);
 for(const side of [-1,1]){
 box(side*.69,.34,front,.29,.12,.06,4);box(side*.69,.38,front+.04,.21,.025,.02,6);
 const p=[[side*.82,.79,l-.08],[side*.48,.74,front],[side*.48,.69,front],[side*.80,.72,l-.07]];
 part="Headlights";Q(...p,7,1);part="Body";
 box(side*.66,.63,back,.34,.075,.035,5);part="BrakeLights";box(side*.66,.65,back-.025,.29,.035,.012,8);part="Body";
 box(side*.91,.37,0,.07,.07,2.1,4);
 for(const z of [-.85,.22]){box(side*.915,.78,z,.025,.035,.15,3);box(side*.916,.47,z+.35,.012,.37,.012,4)}
 box(side*.91,.98,.65,.24,.10,.23,0);box(side*.92,.99,.52,.18,.065,.018,1);
 }
 box(0,.54,back,.45,.12,.035,6);box(0,.49,front+.05,.45,.11,.025,6);
 box(0,.88,back,.15,.035,.02,3);
 }
 // Wheel is shared by four nodes; shaped tyre, brake hub and 10 spokes on both faces.
 if(id==="priora"){
  // Narrow upper grille, central badge, sill strips and upright rear lamps.
  box(0,.65,l+.045,.72,.155,.04,4);
  box(0,.66,l+.078,.125,.062,.025,3);
  for(const s of [-1,1]){
   box(s*.834,.53,0,.022,.042,1.76,4);
   box(s*.53,.31,l+.028,.125,.075,.025,6);
   box(s*.58,.715,-l-.015,.17,.265,.042,5);
   box(s*.58,.74,-l-.04,.17,.045,.01,6);
   for(const z of [-.74,.19])box(s*.829,.785,z,.026,.034,.15,0);
  }
 }
 part="Wheel";const N=id==="g63"||id==="solaris"?48:24,half=.125,rr=rad*.68;
 const tire=[[-half*.8,rad*.82],[-half,rad*.92],[-half*.78,rad],[half*.78,rad],[half,rad*.92],[half*.8,rad*.82]];
 const pt=(x,r,i)=>[x,r*Math.cos(i*2*Math.PI/N),r*Math.sin(i*2*Math.PI/N)];
 for(let i=0;i<N;i++){for(let j=1;j<tire.length;j++)Q(pt(...tire[j-1],i),pt(...tire[j],i),pt(...tire[j],i+1),pt(...tire[j-1],i+1),2,.80+(i%2)*.1);
 for(const side of [-1,1]){let x=side*half*.81;Q(pt(x,rad*.82,i),pt(x,rr,i),pt(x,rr,i+1),pt(x,rad*.82,i+1),2,.95);Q(pt(x+side*.006,rr,i),pt(x+side*.006,rr*.84,i),pt(x+side*.006,rr*.84,i+1),pt(x+side*.006,rr,i+1),3,1);tri([x-side*.012,0,0],pt(x-side*.012,rr*.84,i),pt(x-side*.012,rr*.84,i+1),4,.72)}}
 for(const side of [-1,1]){const x=side*(half*.81+.009);for(let i=0;i<10;i++){let a=i*Math.PI/5;const p=(r,t)=>[x,r*Math.cos(t),r*Math.sin(t)];Q(p(rr*.16,a-.22),p(rr*.84,a-.075),p(rr*.84,a+.075),p(rr*.16,a+.22),3,.96)}for(let i=0;i<N;i++)tri([x+side*.003,0,0],pt(x+side*.003,rr*.23,i),pt(x+side*.003,rr*.23,i+1),3,.86)}
 // GLB 2.0 with indexed geometry, material factors and normalized vertex colors.
 const j={asset:{version:"2.0",generator:"Djalka Racing original vehicle builder V10.6"},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:mats.map(([name,color,metallicFactor,roughnessFactor],i)=>({name,doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[...color,1],metallicFactor,roughnessFactor},...(i>=7?{emissiveFactor:color.map(x=>x*.7)}:{})})),buffers:[{byteLength:0}],bufferViews:[],accessors:[]};let chunks=[],off=0,triangles=0;
 function add(arr,componentType,type,count,opts={}){const bytes=new Uint8Array(arr.buffer,arr.byteOffset,arr.byteLength);let pad=(4-off%4)%4;if(pad){chunks.push(new Uint8Array(pad));off+=pad}let bv=j.bufferViews.push({buffer:0,byteOffset:off,byteLength:bytes.length})-1;chunks.push(bytes);off+=bytes.length;return j.accessors.push({bufferView:bv,componentType,count,type,...opts})-1}
 for(const [name,groups] of Object.entries(parts)){const primitives=[];for(const [m,vs] of Object.entries(groups)){let map=new Map(),pos=[],normal=[],colors=[],indices=[];for(let i=0;i<vs.length;i+=7){let v=vs.slice(i,i+7),key=v.map(x=>Math.round(x*10000)).join(",");let ix=map.get(key);if(ix===undefined){ix=pos.length/3;map.set(key,ix);pos.push(...v.slice(0,3));normal.push(...v.slice(3,6));colors.push(...Array(3).fill(Math.round(v[6]*255)),255)}indices.push(ix)}
 const min=[0,1,2].map(k=>Math.min(...pos.filter((_,i)=>i%3===k))),max=[0,1,2].map(k=>Math.max(...pos.filter((_,i)=>i%3===k)));triangles+=indices.length/3;
 primitives.push({attributes:{POSITION:add(new Float32Array(pos),5126,"VEC3",pos.length/3,{min,max}),NORMAL:add(new Float32Array(normal),5126,"VEC3",pos.length/3),COLOR_0:add(new Uint8Array(colors),5121,"VEC4",pos.length/3,{normalized:true})},indices:add(new Uint16Array(indices),5123,"SCALAR",indices.length),material:Number(m),mode:4})}
 const mesh=j.meshes.push({name,primitives})-1;if(name==="Wheel"){for(const side of [-1,1])for(const z of [-ax,ax])j.scenes[0].nodes.push(j.nodes.push({name:"Wheel_"+side+"_"+z,mesh,translation:[side*(w-.045),rad,z]})-1)}else j.scenes[0].nodes.push(j.nodes.push({name,mesh})-1)}
 const binLen=(off+3)&~3;j.buffers[0].byteLength=binLen;const str=JSON.stringify(j),jsonLen=(str.length+3)&~3,total=12+8+jsonLen+8+binLen,bytes=new Uint8Array(total),dv=new DataView(bytes.buffer);dv.setUint32(0,0x46546c67,true);dv.setUint32(4,2,true);dv.setUint32(8,total,true);dv.setUint32(12,jsonLen,true);dv.setUint32(16,0x4e4f534a,true);bytes.fill(32,20,20+jsonLen);for(let i=0;i<str.length;i++)bytes[20+i]=str.charCodeAt(i);let k=20+jsonLen;dv.setUint32(k,binLen,true);dv.setUint32(k+4,0x004e4942,true);k+=8;for(const c of chunks){bytes.set(c,k);k+=c.length}
 return {bytes,triangles,nodes:j.nodes.length};
}
