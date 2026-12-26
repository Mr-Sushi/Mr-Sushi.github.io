// The case as it will be printed: its real shape and the light on it, both worked out beforehand (tools/ says how) and packed into case.bin and light.jpg.
// Centimetres. y = 0 is the desk, +z looks at the person, the origin is the middle of the case. The parts are stored as they stand with the lid open.
import * as T from 'three';
import {MeshoptDecoder as Mesh} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {gunzipSync} from 'three/examples/jsm/libs/fflate.module.js';
import {MARK} from './mark.js';
const RAD=Math.PI/180;
export const W=36,D=24,R=1.7,HB=13.63,HL=5.1,IW=35.2,ID=23.2,DECK=12.83,SCR={w:22.8,h:15.87},TH=104*RAD;
export const SLOT={x:[-3.8,0,3.8],z0:-3,z1:-9},KEYS=[[-3.8,.8],[0,.8],[3.8,.8]],PLAY=[-3.8,7.4],KNOB=[1.6,7],VENT=[[-14.1,-7.6],[-9.1,-7.6],[-11.6,-3.2]],TRAY=[-11.4,6.89],PRINT=[11.7,-3.3],MOUTH={x:11.6,y:14.72,z:-3.47};
export const TOP={key:DECK+.6,play:DECK+.72,knob:DECK+2.1,cap:DECK+1.29,vent:DECK+1.1,book:DECK+.36}; // how high things reach
const T0=-16.3,p3=(x,y,z)=>new T.Vector3(x/10,(z-T0)/10,-y/10),d3=(x,y,z)=>new T.Vector3(x,z,-y).normalize();

/* ---------- shapes that are still made here ---------- */
const rr=(w,d,r,S=T.Shape)=>{const s=new S(),x=w/2,y=d/2,H=Math.PI/2;s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.absarc(x-r,-y+r,r,-H,0,false);s.lineTo(x,y-r);s.absarc(x-r,y-r,r,0,H,false);s.lineTo(-x+r,y);s.absarc(-x+r,y-r,r,H,2*H,false);s.lineTo(-x,-y+r);s.absarc(-x+r,-y+r,r,2*H,3*H,false);return s};
export function slab(w,d,r,h,b=.05){const g=new T.ExtrudeGeometry(rr(w-2*b,d-2*b,Math.max(.02,r-b)),{depth:Math.max(.001,h-2*b),bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelSegments:4,curveSegments:14});g.rotateX(-Math.PI/2);g.translate(0,b,0);return g}

/* ---------- light that was worked out beforehand, put into the usual material ----------
   Every point of the mesh knows how much light reaches it with the lid open and with the lid shut. The desk and the big flat walls have it as a picture, light.jpg */
export const U={open:{value:1},pal:{value:null},light:{value:null},lmax:{value:1.7},rect:{value:null},dim:{value:1},bare:{value:0}}; // bare: the case is glass, and one looks through it at the desk
export function lit(m,kind,more={}){m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,more);
 s.vertexShader=(kind?'#define DESK\nvarying vec2 vAt;\n':'attribute vec4 la,lb,fu;attribute vec2 ci;uniform sampler2D pal;varying vec3 vC;varying vec2 vRM;centroid varying vec4 vL,vF;varying float vK;\n')+'uniform float open,lmax;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
${kind?'vAt=vec2(uv.x,1.-uv.y);':`{vec4 q=texelFetch(pal,ivec2(int(ci.x+.5),0),0);vC=q.rgb;vRM=texelFetch(pal,ivec2(int(ci.x+.5),1),0).rg;vec4 k=mix(vec4(lb.rgb*lb.rgb,lb.a),vec4(la.rgb*la.rgb,la.a),open);vL=vec4(k.rgb*lmax,k.a);vF=fu;vK=ci.y;}`}`);
 s.fragmentShader=(kind?'varying vec2 vAt;uniform sampler2D wood;\n':'varying vec3 vC;varying vec2 vRM;centroid varying vec4 vL,vF;varying float vK;\n')+'uniform sampler2D light;uniform vec4 rect[2];uniform float open,lmax,dim,bare;vec3 got(vec2 u){vec3 c=texture2D(light,u).rgb;return c*c*lmax;}\n'+s.fragmentShader
  .replace('#include <color_fragment>',kind?'vec4 wd=texture2D(wood,vAt*vec2(2.4/1.2,1.59/.6));diffuseColor.rgb=wd.rgb*wd.rgb;':'diffuseColor.rgb=vC;')
  .replace('#include <roughnessmap_fragment>',kind?'float roughnessFactor=mix(.42,.62,wd.a);':'float roughnessFactor=vRM.x;')
  .replace('#include <metalnessmap_fragment>',kind?'float metalnessFactor=0.;':'float metalnessFactor=vRM.y;')
  .replace('#include <lights_fragment_maps>',`#include <lights_fragment_maps>
${kind?'vec3 LL=mix(got(rect[1].xy+vAt*rect[1].zw),got(rect[0].xy+vAt*rect[0].zw),open);{vec2 w=abs(vAt*vec2(240.,159.)-vec2(120.,64.))-vec2(18.,12.);LL=mix(LL,max(LL,vec3(.66,.60,.50)),bare*(1.-smoothstep(-1.,9.,max(w.x,w.y))));}float oc=clamp(dot(LL,vec3(.3,.5,.2))/.93,0.,1.);':'vec3 LL=vL.rgb;float oc=vL.a;if(vK>.5){LL=mix(got(vF.zw),got(vF.xy),open);oc=vK<2.5?clamp(dot(LL,vec3(.3,.5,.2))/.85,0.,1.):.96;}else{float su=mix(.2,1.,smoothstep(.45,.93,oc));reflectedLight.directDiffuse*=su;reflectedLight.directSpecular*=su;}'}
${more.air?'LL=max(LL,vec3(.60,.55,.48)*air);oc=max(oc,.8*air);':''}
irradiance=LL*PI*dim;{float nv=saturate(dot(geometryNormal,geometryViewDir));radiance*=saturate(pow(nv+oc,exp2(-16.*material.roughness-1.))-1.+oc)*dim;}`);
 // where a pixel is only touched by a fine piece at an edge, light and normal are taken from inside the piece
 for(const k of ['vertexShader','fragmentShader']){const c='normal_pars_'+k.slice(0,k==='vertexShader'?6:8);s[k]=s[k].replace(`#include <${c}>`,T.ShaderChunk[c].replace('varying vec3 vNormal','centroid varying vec3 vNormal'))}
 if(more.air)s.fragmentShader='uniform float air;\n'+s.fragmentShader;
 if(more.pane)s.fragmentShader=('uniform float pane;\n'+s.fragmentShader).replace('#include <opaque_fragment>','#include <opaque_fragment>\n{float e=1.-saturate(dot(geometryNormal,geometryViewDir));gl_FragColor.a=mix(1.,.13+.62*e*e,pane);}')};
 m.customProgramCacheKey=()=>'lit'+kind+(more.pane?'g':'')+(more.air?'a':'');return m}

/* ---------- what turns about what ---------- */
const PIV={lid:[p3(0,125.4,120),d3(-1,0,0)],stayL:[p3(-169.3,5.3,121.6),d3(1,0,0)],stayU:[p3(-169.3,171.823,232.202),d3(-1,0,0)],latchL:[p3(-110,-120,104),d3(0,-1,0)],latchR:[p3(110,-120,104),d3(0,-1,0)],handle:[p3(0,-131,84),d3(-1,0,0)],
 footA:[p3(130,98,-8.2),d3(0,0,1)],footB:[p3(-130,98,-8.2),d3(0,0,1)],shelf:[p3(-114,-24,128.5),d3(-1,0,0)],knob:[p3(16,-70,115),d3(0,0,1)],plid:[p3(116,-19.5,116.6),d3(1,0,0)],rocker:[p3(179.5,12,36),d3(0,0,1)]};
const REST={cap0:12,cap1:-8,cap2:20};

export async function load(base=''){
 const get=async f=>{const r=await fetch(base+f+MARK);if(!r.ok)throw new Error(f+' '+r.status);return r},[bin,img,info]=await Promise.all([get('case.bin').then(r=>r.arrayBuffer()),get('light.jpg').then(r=>r.blob()).then(b=>createImageBitmap(b,{premultiplyAlpha:'none',colorSpaceConversion:'none'})),get('light.json').then(r=>r.json()),Mesh.ready]);
 const raw=gunzipSync(new Uint8Array(bin)),n=new DataView(raw.buffer,raw.byteOffset).getUint32(0,true),head=JSON.parse(new TextDecoder().decode(raw.subarray(4,4+n))),off=4+n;
 const pal=new Float32Array(256*2*4);head.pal.forEach(([r,g,b,q,m],i)=>{pal.set([r,g,b,1],i*4);pal.set([q,m,0,0],(256+i)*4)});U.pal.value=new T.DataTexture(pal,256,2,T.RGBAFormat,T.FloatType);U.pal.value.needsUpdate=true;
 const lt=new T.Texture(img);lt.colorSpace=T.NoColorSpace;lt.flipY=false;lt.generateMipmaps=false;lt.minFilter=T.LinearFilter;lt.needsUpdate=true;U.light.value=lt;U.lmax.value=head.lmax;
 const [LW,LH]=info.size,rc=([x,y,w,h])=>new T.Vector4((x+.5)/LW,(y+.5)/LH,(w-1)/LW,(h-1)/LH);U.rect.value=info.desk.map(rc);
 // the place of a point of a flat wall in that picture, from where it stands with the lid open
 const F=info.fields.map(f=>({...f,A:rc(f.a),B:rc(f.b)}));
 const parts={};for(const [k,o] of Object.entries(head.nodes)){const v=new Uint8Array(o.n*20),I=new Uint32Array(o.t*3);Mesh.decodeVertexBuffer(v,o.n,20,raw.subarray(off+o.v[0],off+o.v[0]+o.v[1]));Mesh.decodeIndexBuffer(new Uint8Array(I.buffer),I.length,4,raw.subarray(off+o.i[0],off+o.i[0]+o.i[1]));
  const s=new Uint16Array(v.buffer),P=new Uint16Array(o.n*4),N=new Int8Array(o.n*4),A=new Uint8Array(o.n*4),B=new Uint8Array(o.n*4),C=new Uint8Array(o.n*4),fu=/^(base|lid)$/.test(k)?new Uint16Array(o.n*4):null;
  for(let i=0;i<o.n;i++){const a=i*10,b=i*20,c=i*4;P[c]=s[a];P[c+1]=s[a+1];P[c+2]=s[a+2];const q=s[a+3];C[c]=q&255;C[c+1]=q>>8;for(let j=0;j<3;j++)N[c+j]=v[b+8+j]<<24>>24;for(let j=0;j<4;j++){A[c+j]=v[b+12+j];B[c+j]=v[b+16+j]}
   if(fu&&q>255){const f=F[(q>>8)-1],x=(o.lo[0]+o.s*s[a]/65535)*10,z=(o.lo[1]+o.s*s[a+1]/65535)*10+T0,y=-(o.lo[2]+o.s*s[a+2]/65535)*10,d=[x-f.o[0],y-f.o[1],z-f.o[2]],e=w=>d[0]*w[0]+d[1]*w[1]+d[2]*w[2],g=x=>Math.max(0,Math.min(1,x)),ua=g(e(f.u)/f.h[0]/2+.5),ub=g(.5-e(f.v)/f.h[1]/2);[f.A.x+ua*f.A.z,f.A.y+ub*f.A.w,f.B.x+ua*f.B.z,f.B.y+ub*f.B.w].forEach((q,j)=>fu[i*4+j]=Math.round(q*65535))}}
  const g=new T.BufferGeometry(),at=(n,a,z,q)=>g.setAttribute(n,new T.BufferAttribute(a,z,q));at('position',P,4,true);at('normal',N,4,true);at('la',A,4,true);at('lb',B,4,true);at('ci',C,4,false);if(fu)at('fu',fu,4,true);g.setIndex(new T.BufferAttribute(I,1));g.computeBoundingSphere();parts[k]={g,o}}
 return{parts,info,head}}

export function build(K){
 const root=new T.Group(),P={root,mats:{},hits:[],mesh:{}},m=P.mats.shell=lit(new T.MeshStandardMaterial(),0);
 const node=(k,to=root)=>{const {g,o}=K.parts[k],h=new T.Group(),q=PIV[k],me=new T.Mesh(g,m);me.scale.setScalar(o.s);me.position.set(...o.lo);if(q){h.position.copy(q[0]);me.position.sub(q[0])}me.castShadow=me.receiveShadow=true;h.add(me);to.add(h);P.mesh[k]=me;P[k]=h;h.ax=q&&q[1];return h};
 for(const k in K.parts)if(k!=='things')node(k);P.inside.visible=false;P.things=node('things');
 // a slider's cap: where it stands with the slider at 0, and how far it goes
 P.capAt=[0,1,2].map(i=>-(60+REST['cap'+i])/10);P.caps=[0,1,2].map(i=>{const c=P['cap'+i];c.z0=SLOT.z0-P.capAt[i];return c});P.fader=(i,v)=>{P.caps[i].position.z=P.caps[i].z0+(SLOT.z1-SLOT.z0)*v/100};
 P.keys=[0,1,2].map(i=>({cap:P['key'+i],y:0,p:new T.Vector3(KEYS[i][0],TOP.key,KEYS[i][1])}));P.play={cap:P.key3,y:0,p:new T.Vector3(PLAY[0],TOP.play,PLAY[1])};P.knob={body:P.knob,p:new T.Vector3(KNOB[0],TOP.knob,KNOB[1])};
 P.vents=VENT.map(([x,z])=>new T.Vector3(x,TOP.vent,z));
 const turn=(k,deg)=>P[k].quaternion.setFromAxisAngle(P[k].ax,deg*RAD);P.at={latch:180,foot:1,handle:0,shelf:94,plid:0};
 P.setLatch=a=>{P.at.latch=a;turn('latchL',a-180);turn('latchR',180-a)};P.setFeet=k=>{P.at.foot=k;turn('footA',(1-k)*84);turn('footB',-(1-k)*84)};P.setHandle=a=>{P.at.handle=a;turn('handle',a)};P.setShelf=a=>{P.at.shelf=a;turn('shelf',a-94)};
 // the glass: a sheet that lets the page behind it through
 const scr=P.screen=new T.Mesh(new T.PlaneGeometry(SCR.w,SCR.h),new T.ShaderMaterial({uniforms:{off:{value:1},glare:{value:.05}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform float off,glare;void main(){float g=smoothstep(.0,.55,v.x*.55+v.y-.72)*glare*(1.-off*.4);gl_FragColor=vec4(vec3(g),max(g,off));}',blending:T.NoBlending}));
 {const y=d3(0,.2419,.9703),z=d3(0,-.9703,.2419),o=p3(0,183,239).addScaledVector(z,.625);scr.position.copy(o).sub(PIV.lid[0]);scr.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(1,0,0),y,z));P.lid.add(scr)}
 // the folding stay on the left: two bars of the same length between the deck and the lid. Its elbow has to go past the straight line before it holds
 const Y=q=>[-q.z,q.y],AX=PIV.lid[0],L0=Y(PIV.stayL[0]),U0=PIV.stayU[0],turned=(v,b)=>{const y=-(v.z-AX.z),z=v.y-AX.y,c=Math.cos(b),n=Math.sin(b);return[-AX.z+y*c-z*n,AX.y+y*n+z*c]};
 const elbow=(U,side)=>{const dy=U[0]-L0[0],dz=U[1]-L0[1],l=Math.hypot(dy,dz),h=side*Math.sqrt(Math.max(0,BAR*BAR-l*l/4));return[L0[0]+dy/2-dz/l*h,L0[1]+dz/2+dy/l*h]},BAR=Math.hypot(19.9905/2,.5);
 const E0=elbow(Y(U0),-1),a0=Math.atan2(E0[1]-L0[1],E0[0]-L0[0]),b0=Math.atan2(E0[1]-U0.y,E0[0]+U0.z),X1=new T.Vector3(1,0,0);
 // the strap on the right: one length of leather between two pins, hanging as it likes
 const sA=p3(170.8,-25,114.4),sB=p3(170.8,186.4,259),SL=25.9,SN=30,sg=new T.BufferGeometry(),sp=new Float32Array((SN+1)*8*3),sn=new Float32Array((SN+1)*8*3),si=[];for(let i=0;i<SN;i++)for(let k=0;k<4;k++){const a=(i*8+k*2),b=a+1;si.push(a,b,a+8,b,b+8,a+8)}
 sg.setAttribute('position',new T.BufferAttribute(sp,3));sg.setAttribute('normal',new T.BufferAttribute(sn,3));sg.setIndex(si);const strap=P.strap=new T.Mesh(sg,P.mats.strap=new T.MeshStandardMaterial({color:'#a35f34',roughness:.72}));strap.castShadow=strap.receiveShadow=true;strap.frustumCulled=false;root.add(strap);
 const hang=B=>{const A=Y(sA),dy=B[0]-A[0],dz=B[1]-A[1],c=[.62,-.78],pt=(t,s)=>{const u=1-t,w=3*u*t*s,k=3*u*u*t*.3+3*u*t*t*.7+t*t*t;return[A[0]+dy*k+c[0]*w,A[1]+dz*k+c[1]*w]},len=s=>{let l=0,p=pt(0,s);for(let i=1;i<=24;i++){const q=pt(i/24,s);l+=Math.hypot(q[0]-p[0],q[1]-p[1]);p=q}return l};
  let lo=0,hi=22;for(let i=0;i<18;i++){const m=(lo+hi)/2;if(len(m)<SL)lo=m;else hi=m}const w=.8,h=.07;
  for(let i=0;i<=SN;i++){const t=i/SN,p=pt(t,lo),q=pt(Math.min(1,t+.01),lo),r=pt(Math.max(0,t-.01),lo),l=Math.hypot(q[0]-r[0],q[1]-r[1])||1,n=[-(q[1]-r[1])/l,(q[0]-r[0])/l];
   [[-1,1,0,1],[1,1,0,1],[1,1,1,0],[1,-1,1,0],[1,-1,0,-1],[-1,-1,0,-1],[-1,-1,-1,0],[-1,1,-1,0]].forEach(([x,o,nx,no],k)=>{const j=(i*8+k)*3;sp[j]=sA.x+x*w;sp[j+1]=p[1]+n[1]*o*h;sp[j+2]=-(p[0]+n[0]*o*h);sn[j]=nx;sn[j+1]=n[1]*no;sn[j+2]=-n[0]*no})}
  sg.attributes.position.needsUpdate=sg.attributes.normal.needsUpdate=true};
 // the lid, by its angle. held: the stay has clicked
 P.setLid=(a,held=a>TH-.001)=>{P.angle=a;P.joint.visible=a<.004&&!P.glass;const b=TH-a;P.lid.quaternion.setFromAxisAngle(PIV.lid[1],-b);const Q=turned(U0,b),E=elbow(Q,held?-1:1);P.stayL.quaternion.setFromAxisAngle(X1,Math.atan2(E[1]-L0[1],E[0]-L0[0])-a0);P.stayU.position.set(U0.x,Q[1],-Q[0]);P.stayU.quaternion.setFromAxisAngle(X1,Math.atan2(E[1]-Q[1],E[0]-Q[0])-b0);hang(turned(sB,b));
  U.open.value=Math.pow(Math.max(0,Math.min(1,a/TH)),.7)};
 // the roll of paper under the printer's lid, and a dark floor that no light gets past
 {const g=new T.CylinderGeometry(1.86,1.86,5.7,48,1,true);g.rotateZ(Math.PI/2);const e=new T.RingGeometry(.62,1.86,48);e.rotateY(Math.PI/2);const m=new T.MeshStandardMaterial({color:'#f6f2e8',roughness:.9,side:T.DoubleSide}),q=P.roll=new T.Group();q.add(new T.Mesh(g,m),...[-1,1].map(s=>{const k=new T.Mesh(e,m);k.position.x=s*2.85;return k}));q.position.set(11.7,13.0,-1.2);q.visible=false;q.traverse(k=>{k.castShadow=k.receiveShadow=true});root.add(q)}
 {const g=P.guts=new T.Mesh(new T.BoxGeometry(W-2.6,6.2,D-2.6),new T.MeshBasicMaterial({color:'#17120c'}));g.position.y=7.2;g.castShadow=true;root.add(g)}
 // where the lid meets the base: something to see in that hair's breadth, one more fine line and no black gap
 {const pts=rr(W-.26,D-.26,R-.13).getPoints(8),n=pts.length,v=new Float32Array(n*6),c=new Float32Array(n*6),ix=[],col=new T.Color();pts.forEach((q,i)=>{const l=[Math.max(0,q.x/(W/2)),Math.max(0,-q.x/(W/2)),Math.max(0,q.y/(D/2)),Math.max(0,-q.y/(D/2))].map(x=>x*x*x*x),s=l.reduce((a,b)=>a+b)||1,e=(l[0]*.45+l[1]*.75+l[2]*.5+l[3]*.9)/s*.8;col.set('#f0dec4').multiplyScalar(e);for(const [k,y] of [[0,HB-.12],[1,HB+.12]]){v.set([q.x,y,q.y],(i*2+k)*3);c.set([col.r,col.g,col.b],(i*2+k)*3)}const a=i*2,b=((i+1)%n)*2;ix.push(a,a+1,b,b,a+1,b+1)});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(v,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setIndex(ix);P.joint=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));root.add(P.joint)}
 // the joints between the three panels of the deck
 {const m=new T.MeshStandardMaterial({color:'#3b3024',roughness:1}),g=new T.PlaneGeometry(.045,23.1);g.rotateX(-Math.PI/2);for(const s of [-1,1]){const k=new T.Mesh(g,m);k.position.set(s*5.8,DECK+.004,0);k.receiveShadow=true;root.add(k)}}
 // the air hoses, from the pumps to the outlets
 {const L=[[[-148,11,26],[-148.2,24,25.3],[-147.4,42,24.9],[-145,62,26],[-141.4,73.7,33.7],[-140.8,76.3,46.6],[-141,76,58],[-141,76,72]],[[-84,11,26],[-83.8,24,25.3],[-84.6,42,24.9],[-87,62,26],[-90.6,73.7,33.7],[-91.2,76.3,46.6],[-91,76,58],[-91,76,72]],[[-116,11,26],[-116,19.6,25.6],[-116,27,28.6],[-116,31,36],[-116,31.9,46.6],[-116,32,58],[-116,32,72]]].map(l=>new T.CatmullRomCurve3(l.map(q=>p3(...q))));
  P.hoses=L.map(c=>{const u={t:{value:0},a:{value:0},c:{value:new T.Color('#fff')}},m=new T.MeshStandardMaterial({color:'#e3edee',roughness:.25});m.onBeforeCompile=s=>{Object.assign(s.uniforms,{ft:u.t,fa:u.a,fc:u.c});s.vertexShader='varying float fv;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfv=uv.x;');s.fragmentShader='varying float fv;uniform float ft,fa;uniform vec3 fc;\n'+s.fragmentShader.replace('#include <color_fragment>','{float w=fract(fv*3.2-ft);diffuseColor.rgb=mix(diffuseColor.rgb,fc,fa*smoothstep(0.,.3,w)*smoothstep(1.,.55,w));}').replace('#include <emissivemap_fragment>','{float w=fract(fv*3.2-ft);totalEmissiveRadiance+=fc*fa*.5*smoothstep(0.,.3,w)*smoothstep(1.,.55,w);}')};m.customProgramCacheKey=()=>'hose';const k=new T.Mesh(new T.TubeGeometry(c,60,.3,10),m);k.u=u;P.inside.add(k);return k})}
 // unseen shapes that hands can hit
 const hit=(g,x,y,z,k,to=root,piv)=>{const n=new T.Mesh(g,new T.MeshBasicMaterial({visible:false}));n.position.set(x,y,z);if(piv)n.position.sub(PIV[piv][0]);n.userData=k;to.add(n);P.hits.push(n);return n},B=(...a)=>new T.BoxGeometry(...a),Cy=(q,h)=>new T.CylinderGeometry(q,q,h,24);
 SLOT.x.forEach((x,i)=>hit(B(2.4,1.7,8.6),x,DECK+.8,-6,{kind:'fader',i}));KEYS.forEach(([x,z],i)=>hit(Cy(1.7,1.2),x,DECK+.4,z,{kind:'key',i}));hit(Cy(1.75,1.3),PLAY[0],DECK+.45,PLAY[1],{kind:'play'});hit(Cy(2.6,2.6),KNOB[0],DECK+1.1,KNOB[1],{kind:'knob'});VENT.forEach(([x,z],i)=>hit(Cy(2.2,1.4),x,DECK+.6,z,{kind:'vent',i}));
 hit(B(8.3,2.2,5.6),11.7,DECK+.95,-6.2,{kind:'printer'});hit(B(8.1,1.9,5.5),11.7,DECK+1.15,-.75,{kind:'plid'},P.plid,'plid');hit(B(9.4,1.3,7.6),-11.4,DECK+.6,6.4,{kind:'tray'});hit(B(8.6,7.8,2),-11.4,17.7,2.5,{kind:'shelf'},P.shelf,'shelf');
 hit(B(3,5.8,1.1),-11,10.5,12.6,{kind:'latch',i:0},P.latchL,'latchL');hit(B(3,5.8,1.1),11,10.5,12.6,{kind:'latch',i:1},P.latchR,'latchR');hit(B(14,6.6,1.7),0,7.7,13.1,{kind:'handle'},P.handle,'handle');hit(B(2.6,1.6,13),13,.8,-16.4,{kind:'foot'},P.footA,'footA');hit(B(2.6,1.6,13),-13,.8,-16.4,{kind:'foot'},P.footB,'footB');hit(B(1.2,2.6,2),18.1,5.23,-1.2,{kind:'switch'});
 hit(B(W,HB-1.7,D),0,(HB+1.5)/2,0,{kind:'body'});const LG=new T.Group();LG.quaternion.setFromAxisAngle(X1,-TH);P.lid.add(LG);for(const [w,h,d,x,y,z] of [[W,.9,D,0,4.05,12.54],[W,4.5,1,0,2.25,24.04],[W,4.5,1,0,2.25,1.04],[1,4.5,D,17.5,2.25,12.54],[1,4.5,D,-17.5,2.25,12.54]])hit(B(w,h,d),x,y,z,{kind:'lid'},LG);
 scr.userData={kind:'screen'};P.hits.push(scr);
 // the case as if its walls were glass: only the nearest wall is drawn, faintly, over what is inside
 const pre=new T.Mesh(K.parts.base.g,new T.MeshBasicMaterial({colorWrite:false}));pre.scale.copy(P.mesh.base.scale);pre.position.copy(P.mesh.base.position);pre.renderOrder=1;pre.visible=false;P.base.add(pre);const pane={value:0},glass=lit(new T.MeshStandardMaterial({transparent:true,depthWrite:false}),0,{pane});
 P.setGlass=k=>{const on=k>.001;P.glass=k;P.inside.visible=pre.visible=on;P.guts.visible=!on;P.mesh.base.material=on?glass:m;P.mesh.base.renderOrder=on?2:0;P.mesh.base.castShadow=!on;P.rocker.visible=!on;pane.value=U.bare.value=k};
 P.setPower=on=>{P.rocker.scale.y=on?-1:1};// the inside of the printer's cover never saw any light while it was shut
 const air={value:0};P.mesh.plid.material=lit(new T.MeshStandardMaterial({side:T.DoubleSide,shadowSide:T.FrontSide}),0,{air});P.setPrinter=a=>{P.at.plid=a;turn('plid',a);air.value=Math.min(1,a/55);P.roll.visible=a>1};
 P.setLid(TH);[50,50,50].forEach((v,i)=>P.fader(i,v));
 return P}
