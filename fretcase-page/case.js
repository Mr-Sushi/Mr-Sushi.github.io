// the case, in centimetres, measured from the picture of it. y = 0 is the table, +z looks at the person
import * as T from 'three';
import * as X from './tex.js';
const PI=Math.PI, H=Math.hypot;
export const W=35.4,D=23.4,R=1.9,HB=7.4,HL=4.1,IW=33,ID=21,DECK=6.92,SCR={w:22.7,h:15.79},TH=104*PI/180;
export const at=(u,v)=>[u-IW/2,v-ID/2]; // u, v: from the far left corner of the cream plate
export const SLOT={x:[13.8,16.25,18.7].map(u=>u-IW/2),z1:1.75-ID/2,z0:8.55-ID/2};
export const KEYS=[[13.85,11.1],[16.3,11.1],[18.75,11.1]].map(p=>at(...p)),KNOB=at(16.32,17.55),PLAY=at(13.02,19.15),VENT=[[3.75,3.6],[8.5,3.6],[6.12,7.45]].map(p=>at(...p)),TRAY=at(6.2,16.15),MOUTH={x:27.2-IW/2,z:12.25-ID/2,y:DECK+.34};

/* ---------- shapes ---------- */
const rr=(w,d,r,S=T.Shape)=>{const s=new S(),x=w/2,y=d/2;s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.absarc(x-r,-y+r,r,-PI/2,0,false);s.lineTo(x,y-r);s.absarc(x-r,y-r,r,0,PI/2,false);s.lineTo(-x+r,y);s.absarc(-x+r,y-r,r,PI/2,PI,false);s.lineTo(-x,-y+r);s.absarc(-x+r,-y+r,r,PI,PI*1.5,false);return s};
export function slab(w,d,r,h,b=.05,hole){const s=rr(w-2*b,d-2*b,Math.max(.02,r-b));if(hole)s.holes.push(rr(hole[0]+2*b,hole[1]+2*b,hole[2]+b,T.Path));const g=new T.ExtrudeGeometry(s,{depth:Math.max(.001,h-2*b),bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelSegments:b>.2?6:3,curveSegments:14});g.rotateX(-PI/2);g.translate(0,b,0);return g}
function box(w,h,d,r,n=5){const g=new T.BoxGeometry(w,h,d,n*2,n*2,n*2),p=g.attributes.position,q=g.attributes.normal,uv=g.attributes.uv,v=new T.Vector3(),c=new T.Vector3();
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const k=a=>{const f={x:w,y:h,z:d}[a]/2,t=v[a]/f;return Math.sign(t)*Math.min(f,Math.abs(t)>.999?f:(f-r)+(Math.abs(t)>1-1/n?(Math.abs(t)-(1-1/n))*n*r:-(1-1/n-Math.abs(t))*(f-r)/(1-1/n)))};v.set(k('x'),k('y'),k('z'));c.set(T.MathUtils.clamp(v.x,-w/2+r,w/2-r),T.MathUtils.clamp(v.y,-h/2+r,h/2-r),T.MathUtils.clamp(v.z,-d/2+r,d/2-r));v.sub(c);if(v.lengthSq()<1e-9)v.fromBufferAttribute(q,i);v.normalize();q.setXYZ(i,v.x,v.y,v.z);c.addScaledVector(v,r);p.setXYZ(i,c.x,c.y,c.z);const a=Math.abs(v.x),b=Math.abs(v.y),e=Math.abs(v.z);if(b>=a&&b>=e)uv.setXY(i,c.x,c.z);else if(a>=e)uv.setXY(i,c.z,c.y);else uv.setXY(i,c.x,c.y)}
 return g}
const lathe=(pts,n=56)=>new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),n);
// a cap with a softly rounded edge: radius, height, edge
const cap=(r,h,e=.12)=>{const p=[[r,0],[r,h-e]];for(let i=1;i<=6;i++){const a=i/6*PI/2;p.push([r-e+Math.cos(a)*e,h-e+Math.sin(a)*e])}p.push([0,h]);return lathe(p)};
// a surface along a path: path(t) gives [x,z] and the way out [nx,nz], profile a list of [out,y]
function loft(path,prof,n){const P=[],I=[],m=prof(0).length;for(let i=0;i<=n;i++){const t=i/n,[x,z,nx,nz]=path(t);for(const [o,y] of prof(t))P.push(x+nx*o,y,z+nz*o)}for(let i=0;i<n;i++)for(let j=0;j<m-1;j++){const a=i*m+j,b=a+m;I.push(a,b,a+1,a+1,b,b+1)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g}
// points along a rounded rectangle, a step apart
function loop(w,d,r,step){const o=[],x=w/2,z=d/2,seg=[[[-x+r,z],[x-r,z]],[x-r,z-r,PI/2],[[x,z-r],[x,-z+r]],[x-r,-z+r,0],[[x-r,-z],[-x+r,-z]],[-x+r,-z+r,-PI/2],[[-x,-z+r],[-x,z-r]],[-x+r,z-r,PI]];let left=0;const L=seg.map(s=>s.length===2?H(s[1][0]-s[0][0],s[1][1]-s[0][1]):r*PI/2),tot=L.reduce((a,b)=>a+b),n=Math.round(tot/step),st=tot/n;
 for(let i=0;i<n;i++){let d=i*st,k=0;while(d>L[k]){d-=L[k];k++}const s=seg[k];if(s.length===2){const f=d/L[k];o.push([s[0][0]+(s[1][0]-s[0][0])*f,s[0][1]+(s[1][1]-s[0][1])*f,Math.atan2(s[1][1]-s[0][1],s[1][0]-s[0][0])])}else{const a=s[2]-d/r;o.push([s[0]+Math.cos(a)*r,s[1]+Math.sin(a)*r,a-PI/2])}}return o}

/* ---------- what it is made of ---------- */
export function materials(){
 const lea=X.leather();lea.repeat.set(.2,.2);const kn=X.knurl();kn.repeat.set(22,3);const gr=X.grain();gr.repeat.set(.35,.35);
 const M=(c,r,o={})=>new T.MeshStandardMaterial({color:c,roughness:r,...o});
 return{leather:M('#3d3a1f',.52,{normalMap:lea,normalScale:new T.Vector2(.75,.75),envMapIntensity:.75}),lining:M('#38361d',.62,{normalMap:lea,normalScale:new T.Vector2(.7,.7),envMapIntensity:.6}),
  tan:M('#7c421f',.44,{normalMap:lea,normalScale:new T.Vector2(.28,.28)}),brass:M('#bf9a62',.3,{metalness:1,side:T.DoubleSide}),stitch:M('#d8bd8c',.8),
  plate:M('#efd8bf',.58,{roughnessMap:gr}),cream:M('#f3e3cc',.5),dark:M('#17130d',.85),black:M('#0d0d0e',.32),bezel:M('#070708',.2),knob:M('#33402c',.46),knurl:M('#2b3524',.46,{normalMap:kn,normalScale:new T.Vector2(1.1,1.1)}),
  mark:M('#e9b95c',.35),gum:M('#201c14',.9)}}

export function build(m){
 const root=new T.Group(),base=new T.Group(),lid=new T.Group(),P={root,base,lid,mats:m};root.add(base,lid);
 const add=(to,g,mat,x=0,y=0,z=0,o={})=>{const k=new T.Mesh(g,mat);k.position.set(x,y,z);k.castShadow=o.cast!==false;k.receiveShadow=o.recv!==false;to.add(k);return k};
 const sew=(to,pts,y,o={})=>{if(!o.wall)pts=pts.filter(p=>!(o.brass&&Math.abs(p[0])>W/2-R-1.32&&Math.abs(p[1])>D/2-R-1.32));const g=new T.CapsuleGeometry(.05,.26,2,6);g.rotateZ(PI/2);const n=new T.InstancedMesh(g,m.stitch,pts.length),q=new T.Object3D();pts.forEach((p,i)=>{o.wall?q.position.set(p[0],p[1],p[2]):q.position.set(p[0],y,p[1]);q.rotation.set(0,o.wall?p[3]:-p[2],0);q.updateMatrix();n.setMatrixAt(i,q.matrix)});n.receiveShadow=true;to.add(n);return n};

 /* the lower half */
 add(base,slab(W,D,R,HB,.42,[IW,ID,.9]),m.leather);
 sew(base,loop(W-1.16,D-1.16,R-.5,.5),HB+.012,{brass:1});
 {const row=(y)=>{const o=[];for(let x=-W/2+3.4;x<=W/2-3.4;x+=.5)o.push([x,y,D/2+.012,0]);for(let z=-D/2+3.4;z<=D/2-3.4;z+=.5){o.push([W/2+.012,y,z,PI/2],[-W/2-.012,y,z,PI/2])}return o};sew(base,[...row(HB-.95),...row(.95)],0,{wall:1})}
 // three cream plates, a hair apart
 const PL=[[0,11.72],[11.8,21.26],[21.34,33]];PL.forEach(([a,b])=>add(base,slab(b-a,ID-.02,.35,.5,.07),m.plate,(a+b)/2-IW/2,DECK-.5,0));
 add(base,slab(IW,ID,.8,.2,0),m.dark,0,DECK-.75,0,{cast:false});
 // raised fields: the outlets, the tray
 const field=(u0,v0,u1,v1,h=.09)=>{const [x,z]=at((u0+u1)/2,(v0+v1)/2);return add(base,slab(u1-u0,v1-v0,.75,h,.045),m.plate,x,DECK-.005,z)};field(1.15,1.05,11.05,10.1);
 {const [x,z]=TRAY;add(base,slab(8.7,8.1,.8,.17,.07,[8.05,7.45,.55]),m.plate,x,DECK-.005,z)}
 // scent outlets
 const hol=X.holes(),topM=new T.MeshStandardMaterial({color:'#f1dfc7',roughness:.5,map:hol,bumpMap:hol,bumpScale:1.4});
 P.vents=VENT.map(([x,z])=>{add(base,cap(1.62,.34,.1),m.brass,x,DECK+.06,z);add(base,cap(1.47,.98,.16),m.cream,x,DECK+.08,z);const t=add(base,new T.CircleGeometry(1.33,48),topM,x,DECK+1.063,z,{cast:false});t.rotation.x=-PI/2;return new T.Vector3(x,DECK+1.08,z)});
 // slots and sliders
 const slotG=new T.ShapeGeometry(rr(.36,8.45,.18),10);slotG.rotateX(-PI/2);const rimG=slab(.62,8.72,.31,.035,.012,[.38,8.47,.19]);
 P.caps=SLOT.x.map(x=>{const z=(SLOT.z0+SLOT.z1)/2;add(base,slotG,m.dark,x,DECK+.004,z,{cast:false});add(base,rimG,m.cream,x,DECK,z,{cast:false});const g=new T.Group();g.position.set(x,DECK,z);const c=add(g,box(1.34,.86,1.02,.2),m.cream,0,.5,0);add(g,box(1.36,.1,1.04,.05,2),m.cream.clone(),0,.12,0);P.capM=(P.capM||[]).concat(g.children[1].material);base.add(g);return g});
 // round keys
 const key=(x,z,r,col,h)=>{const ring=add(base,new T.TorusGeometry(r+.1,.045,8,48),m.cream,x,DECK+.012,z,{cast:false});ring.rotation.x=PI/2;const d=add(base,new T.CircleGeometry(r+.1,40),m.dark,x,DECK+.006,z,{cast:false});d.rotation.x=-PI/2;const mt=new T.MeshStandardMaterial({color:col,roughness:.48}),k=add(base,cap(r,h,.13),mt,x,DECK-.05,z);
  const l=new T.Mesh(new T.RingGeometry(r+.17,r+.36,56),new T.MeshBasicMaterial({color:'#e2592b',transparent:true,opacity:0,depthWrite:false}));l.rotation.x=-PI/2;l.position.set(x,DECK+.02,z);base.add(l);return{cap:k,y:DECK-.05,light:l.material,p:new T.Vector3(x,DECK+h,z)}};
 P.keys=KEYS.map(([x,z],i)=>key(x,z,.66,['#eecb85','#9fb572','#7ba9c6'][i],.66));
 P.play=key(PLAY[0],PLAY[1],.8,'#c65a31',.7);
 {const t=new T.Mesh(new T.CircleGeometry(.66,40),new T.MeshStandardMaterial({color:'#fbeeda',roughness:.6,transparent:true,alphaMap:(()=>{const c=X.mark();return c})(),depthWrite:false}));t.rotation.x=-PI/2;t.position.y=.703;P.play.cap.add(t);P.markM=t.material}
 // the knob
 {const g=new T.Group();g.position.set(KNOB[0],DECK,KNOB[1]);base.add(g);add(g,cap(2.5,.46,.09),m.brass,0,0,0);const k=new T.Group();g.add(k);add(k,new T.CylinderGeometry(2.24,2.3,1.42,72,1,true),m.knurl,0,1.02,0);add(k,lathe([[2.24,1.72],[2.21,1.92],[2.1,2.06],[1.98,2.1],[0,2.1]],72),m.knob,0,0,0);add(k,box(.15,.05,.82,.02,2),m.mark,0,2.11,-1.52,{cast:false});P.knob={body:k,group:g,p:new T.Vector3(KNOB[0],DECK+2.1,KNOB[1])}}
 // the printer: its cover, and the mouth under the front edge
 {const [x,z]=at(27.3,6.55);add(base,box(10.7,1.75,11.3,.5,6),m.cream,x,DECK+.86,z);add(base,box(7.1,.42,.5,.06,2),m.dark,MOUTH.x,DECK+.3,z+5.52,{cast:false});add(base,box(7.5,.16,.42,.07,2),m.cream,MOUTH.x,DECK+.09,z+5.72)}

 /* the lid, turned about the back edge. Shut, its y runs from the meeting edge up to the outside */
 lid.position.set(0,HB,-D/2);const L=new T.Group();L.position.z=D/2;lid.add(L);
 add(L,slab(W,D,R,HL-.5,.3,[IW,ID,.9]),m.leather);add(L,slab(W,D,R,1.3,.42),m.leather,0,HL-1.3,0);
 const LY=HL-1.36;{const g=slab(IW,ID,.8,.12,0);add(L,g,m.lining,0,LY-.06,0,{cast:false})}
 sew(L,loop(W-1.16,D-1.16,R-.5,.5),-.012,{brass:1});sew(L,loop(IW-1.1,ID-1.1,.7,.5),LY-.075);
 {const o=[];for(let x=-W/2+3.4;x<=W/2-3.4;x+=.5)o.push([x,.95,D/2+.012,0]);sew(L,o,0,{wall:1})}
 // the iPad
 const IY=LY-.06,PZ=-.35;{const g=slab(24.76,17.85,1.15,.62,.14);add(L,g,m.black,0,IY-.62,PZ,{cast:false});const b=add(L,new T.ShapeGeometry(rr(24.2,17.3,.95),12),m.bezel,0,IY-.623,PZ,{cast:false});b.rotation.x=PI/2;const cam=add(L,new T.CircleGeometry(.12,20),m.dark,-11.75,IY-.63,PZ,{cast:false});cam.rotation.x=PI/2}
 const scr=new T.Mesh(new T.PlaneGeometry(SCR.w,SCR.h),new T.ShaderMaterial({uniforms:{off:{value:1},glare:{value:.05}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform float off,glare;void main(){float g=smoothstep(.0,.55,v.x*.55+v.y-.72)*glare*(1.-off*.4);gl_FragColor=vec4(vec3(g),max(g,off));}',blending:T.NoBlending,transparent:false}));
 scr.rotation.x=PI/2;scr.position.set(0,IY-.632,PZ);L.add(scr);P.screen=scr;
 {const w=new T.Mesh(new T.PlaneGeometry(6,1.5),new T.MeshStandardMaterial({color:'#d8ab62',metalness:.75,roughness:.36,transparent:true,depthWrite:false,map:X.word('FretCase','italic 500 150px Fraunces, Georgia, serif','#ffffff',1024,256)}));w.rotation.x=PI/2;w.position.set(0,LY-.085,ID/2-1.03);w.renderOrder=3;L.add(w);P.word=w}

 /* brass: corners, latches, hinges */
 const corner=(y,up,rad=R)=>{const e=1.25,arc=rad*PI/2,tot=arc+2*e,b=.42,o=.055,path=t=>{const s=t*tot;if(s<e)return[-(e-s)-0,0,0,1].map((v,i)=>i===0?v:i===1?0:v);if(s<e+arc){const a=PI/2-(s-e)/rad;return[Math.cos(a)*rad,Math.sin(a)*rad-rad,Math.cos(a),Math.sin(a)]}return[rad,-rad-(s-e-arc),1,0]},prof=t=>{const k=Math.abs(t*2-1),q=1-.5*Math.pow(k,3),h=1.75*q,f=1.05*q,p=[[o,up*-h]];p.push([o,up*-b]);for(let i=1;i<=5;i++){const a=i/5*PI/2;p.push([o-b+Math.cos(a)*b,up*(-b+Math.sin(a)*(b+o))])}p.push([o-b-f*.5,up*o],[o-b-f,up*o]);return p};
  const g=loft(path,prof,26);return[[1,1],[-1,1],[1,-1],[-1,-1]].map(([sx,sz])=>{const k=new T.Mesh(g,m.brass);k.scale.set(sx,1,sz);k.position.set(sx*(W/2-rad),y,sz*D/2);k.castShadow=true;k.receiveShadow=true;const n=new T.Mesh(new T.SphereGeometry(.11,12,8),m.brass);const a=PI/4;n.position.set(Math.cos(a)*(rad+.05),up*-1.05,Math.sin(a)*(rad+.05)-rad);n.scale.set(1,1,1);k.add(n);return k})};
 base.add(...corner(HB,1),...corner(0,-1));L.add(...corner(HL,1),...corner(0,-1));
 for(const s of [-1,1]){ // latches, one half on each part
  add(base,box(3.1,1.5,.3,.12,3),m.brass,s*11.3,HB-.95,D/2+.12);add(base,box(1.5,1.05,.36,.12,3),m.brass,s*11.3,HB-.8,D/2+.36);
  add(L,box(3.1,1.6,.3,.12,3),m.brass,s*11.3,1.0,D/2+.12);add(L,box(1.9,1.9,.34,.14,3),m.brass,s*11.3,.95,D/2+.38);
  // hinges: a knuckle on the line it turns about, a leaf on either side
  const h=add(base,new T.CylinderGeometry(.27,.27,3.4,20),m.brass,s*10.3,HB,-D/2-.12);h.rotation.z=PI/2;add(base,box(3.3,.12,1.15,.05,2),m.brass,s*10.3,HB+.03,-D/2+.62,{cast:false});add(L,box(3.3,.12,1.15,.05,2),m.brass,s*10.3,-.03,-D/2+.62,{cast:false});
  // where the handle is held
  add(base,box(1.9,1.35,.62,.2,3),m.brass,s*6.3,5.05,D/2+.3)}
 {const c=new T.CatmullRomCurve3([[-6.3,5.0,D/2+.3],[-6.28,4.2,D/2+.42],[-5.85,3.05,D/2+.85],[-4.3,2.2,D/2+1.3],[-2.2,1.86,D/2+1.5],[0,1.78,D/2+1.55],[2.2,1.86,D/2+1.5],[4.3,2.2,D/2+1.3],[5.85,3.05,D/2+.85],[6.28,4.2,D/2+.42],[6.3,5.0,D/2+.3]].map(p=>new T.Vector3(...p))),n=110,k=20,P2=[],UV=[],I=[];const up=new T.Vector3(),out=new T.Vector3(),t=new T.Vector3(),p=new T.Vector3();
  for(let i=0;i<=n;i++){const s=i/n;c.getPoint(s,p);c.getTangent(s,t);out.set(0,.28,1).normalize();up.crossVectors(out,t).normalize();out.crossVectors(t,up).normalize();const q=T.MathUtils.smoothstep(Math.min(s,1-s),.1,.3),w=.62+.36*q,h=.17+.2*q;for(let j=0;j<=k;j++){const a=j/k*PI*2,ca=Math.cos(a),sa=Math.sin(a),x=Math.sign(ca)*Math.pow(Math.abs(ca),.6)*w,y=Math.sign(sa)*Math.pow(Math.abs(sa),.8)*h;P2.push(p.x+up.x*x+out.x*y,p.y+up.y*x+out.y*y,p.z+up.z*x+out.z*y);UV.push(s*14,j/k*4)}}
  for(let i=0;i<n;i++)for(let j=0;j<k;j++){const a=i*(k+1)+j,b=a+k+1;I.push(a,a+1,b,a+1,b+1,b)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P2,3));g.setAttribute('uv',new T.Float32BufferAttribute(UV,2));g.setIndex(I);g.computeVertexNormals();const h=add(base,g,m.tan);h.material.side=T.DoubleSide}

 /* hands: bigger, unseen shapes that can be hit */
 const hit=(g,x,y,z,k,to=base)=>{const n=new T.Mesh(g,new T.MeshBasicMaterial({visible:false}));n.position.set(x,y,z);n.userData=k;to.add(n);P.hits.push(n);return n};P.hits=[];
 SLOT.x.forEach((x,i)=>hit(new T.BoxGeometry(2.3,1.3,9.6),x,DECK+.6,(SLOT.z0+SLOT.z1)/2,{kind:'fader',i}));
 KEYS.forEach(([x,z],i)=>hit(new T.CylinderGeometry(1.05,1.05,1,20),x,DECK+.45,z,{kind:'key',i}));
 hit(new T.CylinderGeometry(1.1,1.1,1.1,20),PLAY[0],DECK+.45,PLAY[1],{kind:'play'});hit(new T.CylinderGeometry(2.5,2.6,2.2,28),KNOB[0],DECK+1.1,KNOB[1],{kind:'knob'});
 VENT.forEach(([x,z],i)=>hit(new T.CylinderGeometry(1.6,1.6,1.1,20),x,DECK+.55,z,{kind:'vent',i}));
 {const [x,z]=at(27.3,6.55);hit(new T.BoxGeometry(10.7,1.8,11.3),x,DECK+.9,z,{kind:'printer'})}
 hit(new T.BoxGeometry(W,HB-.3,D),0,(HB-.3)/2-.2,0,{kind:'body'});hit(new T.BoxGeometry(W,1.2,D),0,HL-.6,0,{kind:'body'},L);
 for(const [w,h,x,z] of [[W,1.2,0,D/2-.6],[W,1.2,0,-D/2+.6]])hit(new T.BoxGeometry(w,HL,h),x,HL/2,z,{kind:'body'},L);for(const s of [-1,1])hit(new T.BoxGeometry(1.2,HL,D),s*(W/2-.6),HL/2,0,{kind:'body'},L);
 scr.userData={kind:'screen'};P.hits.push(scr);
 P.setLid=a=>{lid.rotation.x=-a;P.angle=a};P.setLid(TH);
 P.fader=(i,v)=>{P.caps[i].position.z=SLOT.z0+(SLOT.z1-SLOT.z0)*v/100};
 return P}
