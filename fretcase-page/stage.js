/* FretCase 3D: the case as a thing on a table, with the real page on its screen. The page keeps the music and the story; this side only moves the camera,
   the sliders, the keys, the knob, the paper and the scent, and passes on what hands do to them. */
import * as T from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import * as C from './case.js';
import * as X from './tex.js';
import * as K from './things.js';
import {guide} from './guide.js';
const $=s=>document.querySelector(s),{clamp,lerp}=T.MathUtils,F=window.__fc,W=1024,H=712,RAD=Math.PI/180,{ease}=K;
const room=$('#x-room'),box=$('#x-stage'),app=$('#app'),over=$('#x-over'),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const G=window.__3d={F,C,T,ease,still,on:{},live:false,clock:0};
window.CASE_ON=(k,...d)=>{for(const f of Object.values(G.on))f(k,...d)};

/* ---------- the room ---------- */
let R;try{R=new T.WebGLRenderer({canvas:$('#x-gl'),antialias:true,alpha:true,powerPreference:'high-performance',preserveDrawingBuffer:!!window.FILM})}catch(e){$('#x-none').hidden=false;$('#x-wait').hidden=true;throw e}
R.toneMapping=T.NeutralToneMapping;R.toneMappingExposure=1;R.shadowMap.enabled=true;R.shadowMap.type=T.VSMShadowMap;R.shadowMap.autoUpdate=false;
const scene=new T.Scene();{const pm=new T.PMREMGenerator(R);scene.environment=pm.fromScene(new RoomEnvironment(),.05).texture;scene.environmentIntensity=.5;pm.dispose()}
const sun=new T.DirectionalLight('#fff0dc',2.1);sun.position.set(-30,64,34);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-42,right:46,top:46,bottom:-42,near:20,far:150});sun.shadow.radius=5;sun.shadow.blurSamples=14;sun.shadow.bias=-.0004;sun.shadow.normalBias=.05;sun.shadow.intensity=.82;scene.add(sun);
const ground=new T.Mesh(new T.PlaneGeometry(600,600),new T.ShadowMaterial({opacity:.34,color:'#3a2413'}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const P=G.P=C.build(C.materials());scene.add(P.root);
{ // soft shade where things stand and in the corners, drawn once
 const M=(t,o)=>new T.MeshBasicMaterial({color:'#1c1206',map:t,transparent:true,opacity:o,depthWrite:false,toneMapped:false}),flat=(to,t,w,d,x,y,z,o,up=1)=>{const m=new T.Mesh(new T.PlaneGeometry(w,d),M(t,o));m.rotation.x=-Math.PI/2*up;m.position.set(x,y,z);m.renderOrder=1;to.add(m);return m};
 const round=(b=26)=>X.blot(128,128,b,b*.42),rim=(w,h,b)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.filter=`blur(${b}px)`;g.lineWidth=b*1.5;g.strokeStyle='#000';g.strokeRect(-b*.2,-b*.2,w+b*.4,h+b*.4);g.filter='none';return X.toTex(c,{once:1})};
 flat(P.root,X.blot(512,360,58,24),C.W+9,C.D+9,1,.02,.6,.62);
 const y=C.DECK+.012,r=round(30);flat(P.base,r,8.6,8.6,C.KNOB[0]+.35,y,C.KNOB[1]+.35,.62);for(const v of C.VENT)flat(P.base,r,5.4,5.4,v[0]+.2,C.DECK+.092,v[1]+.2,.5);for(const k of [...C.KEYS,C.PLAY])flat(P.base,r,2.9,2.9,k[0]+.14,y,k[1]+.14,.5);
 flat(P.base,X.blot(256,256,30,12),13.4,14,C.at(27.3,6.55)[0]+.2,y,C.at(27.3,6.55)[1]+.35,.5);flat(P.base,rim(512,326,18),C.IW,C.ID,0,C.DECK+.02,0,.42);
 P.capS=P.caps.map(c=>{const m=flat(c,r,3.3,3,.12,.018,.16,.55);return m});
 const L=P.screen.parent,ly=C.HL-1.43;flat(L,rim(512,326,26),C.IW,C.ID,0,ly,0,.62,-1);flat(L,X.blot(512,370,44,17),29.2,22.2,0,ly-.004,-.35,.6,-1)}
const ring=(shape,x,y,z,to=P.base)=>{const m=new T.Mesh(shape,new T.MeshBasicMaterial({color:'#d8501f',transparent:true,opacity:0,depthWrite:false,toneMapped:false}));m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.renderOrder=2;to.add(m);return m.material};
const band=(w,h,r,t)=>{const q=(w,h,r,S)=>{const s=new S(),x=w/2,y=h/2;s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.absarc(x-r,-y+r,r,-Math.PI/2,0);s.absarc(x-r,y-r,r,0,Math.PI/2);s.absarc(-x+r,y-r,r,Math.PI/2,Math.PI);s.absarc(-x+r,-y+r,r,Math.PI,Math.PI*1.5);return s},s=q(w+2*t,h+2*t,r+t,T.Shape);s.holes.push(q(w,h,r,T.Path));return new T.ShapeGeometry(s,16)};
const spots={knob:ring(new T.RingGeometry(2.72,3.04,72),C.KNOB[0],C.DECK+.03,C.KNOB[1]),tray:ring(band(9,8.4,.9,.24),C.TRAY[0],C.DECK+.03,C.TRAY[1]),play:P.play.light};
P.caps.forEach((c,i)=>spots['f'+i]=ring(band(1.62,1.32,.34,.2),0,.045,0,c));P.keys.forEach((k,i)=>spots['k'+i]=k.light);C.VENT.forEach((v,i)=>spots['v'+i]=ring(new T.RingGeometry(1.78,2.02,56),v[0],C.DECK+.1,v[1]));

/* ---------- the camera ---------- */
const cam=G.cam=new T.PerspectiveCamera(24,1,2,700),V=G.view={az:-26,el:20,d:120,x:0,y:5,z:0,ox:0,oy:0};let vw=1,vh=1,dirty=3,shade=true,preset='closed';
const need=G.need=s=>{dirty=Math.max(dirty,2);if(s)shade=true};
// name: turn, tilt, the point in the middle, and what has to fit, in centimetres
const sq=(x0,x1,y,z)=>[[x0,y,z],[x1,y,z]],up=(x,y,l=C.TH)=>{const s=Math.sin(l),c=Math.cos(l);return sq(-x,x,C.HB+y*s,-C.D/2+y*c)}; // up: that far up the open lid
const FRONT=sq(-C.W/2,C.W/2,C.HB,C.D/2),FOOT=sq(-C.W/2,C.W/2,.2,C.D/2),TOP=up(C.W/2,C.D+.6),GLASS=up(12.5,20.4),DECKF=sq(-15.6,15.6,C.DECK,9.6);
// a view: turn, tilt, and the points that have to be in the picture
const VIEWS=G.VIEWS={closed:[-27,21,[...FOOT,...sq(-C.W/2,C.W/2,0,-C.D/2),...sq(-C.W/2,C.W/2,C.HB+C.HL,-C.D/2),...sq(-C.W/2,C.W/2,C.HB+C.HL,C.D/2)]],
 whole:[-15,28,[...FOOT,...TOP,...sq(-C.W/2,C.W/2,0,-C.D/2)]],phone:[-20,32,[...FOOT,...TOP,[-31.5,0,-1],[-30,0,15],[-22,0,15]]],
 play:[0,33,[...GLASS,...FRONT]],hands:[0,41,[...GLASS,...FRONT]],screen:[0,16,[...up(12,19.9),...up(12,2.7)]],desk:[0,57,[...FRONT,...sq(-C.W/2,C.W/2,C.HB,-C.D/2)]],
 paper1:[9,37,[...GLASS,[-17,.2,14],[17.7,.2,21],[2,.2,21]]],paper:[13,44,[...up(12.5,12),[-17,.2,12],[17,.2,40],[5,.2,40]]],air:[3,23,[[-24,20,17],[26,20,17],...FOOT,...up(12.5,20.4)]],tray:[-13,41,[...GLASS,...FRONT]],vents:[-22,26,[...up(14,15),[-17,C.HB,11],[2,C.HB,11]]]};
function area(){if(G.full)return G.full;const e=$('#x-side'),r=e.getBoundingClientRect(),b=box.getBoundingClientRect(),low=getComputedStyle(e).borderTopLeftRadius!=='0px'&&r.width>vw*.9;if(room.classList.contains('free'))return vw>860&&vh>560?{x:0,y:0,w:vw,h:vh}:{x:0,y:56,w:vw,h:vh-120};return low?{x:0,y:56,w:vw,h:Math.max(120,r.top-b.top-56)}:{x:r.right-b.left,y:0,w:vw-(r.right-b.left),h:vh}}
G.area=area;
// the camera that has all of a view's points in the free part of the window: found by looking, moving and looking again
function aim(n){const [az,el,pts]=VIEWS[n],a=area(),m=a.w>640?24:8,o={az,el,x:0,y:8,z:0,d:100,ox:a.x+a.w/2-vw/2,oy:a.y+a.h/2-vh/2},keep={...V},p=new T.Vector3();
 for(let i=0;i<14;i++){Object.assign(V,o);look();let l=1e9,r=-1e9,t=1e9,b=-1e9;for(const q of pts){p.set(...q).project(cam);const x=(p.x*.5+.5)*vw,y=(.5-p.y*.5)*vh;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
  const u=2*o.d*Math.tan(cam.fov/2*RAD)/vh,dx=(l+r)/2-(a.x+a.w/2),dy=(t+b)/2-(a.y+a.h/2),A=az*RAD,E=el*RAD;o.x+=dx*u*Math.cos(A)+dy*-u*Math.sin(E)*-Math.sin(A);o.z+=-dx*u*Math.sin(A)-dy*-u*Math.sin(E)*Math.cos(A);o.y-=dy*u*Math.cos(E);
  o.d*=Math.pow(Math.max((r-l)/(a.w-2*m),(b-t)/(a.h-2*m)),.9)}
 Object.assign(V,keep);look();return o}
let fly=null;G.aim=aim;
// a point on the glass, given in the pixels of the page
G.glass=(x,y)=>P.screen.localToWorld(new T.Vector3((x/W-.5)*C.SCR.w,(.5-y/H)*C.SCR.h,0)).toArray();
G.to=(n,ms=1300)=>{preset=n;if(fly)fly.off=true;const a={...V},b=aim(n);b.az=a.az+((b.az-a.az+540)%360+360)%360-180;if(still||!ms){Object.assign(V,b);need();return Promise.resolve()}
 const f=fly={off:false};return tween(ms,k=>{if(f.off)return;const e=ease(k);for(const q in b)V[q]=q==='d'?Math.exp(lerp(Math.log(a.d),Math.log(b.d),e)):lerp(a[q],b[q],e);need()})};
function look(){const a=V.az*RAD,e=V.el*RAD;cam.position.set(V.x+V.d*Math.sin(a)*Math.cos(e),V.y+V.d*Math.sin(e),V.z+V.d*Math.cos(a)*Math.cos(e));cam.lookAt(V.x,V.y,V.z);cam.setViewOffset(vw,vh,-V.ox,-V.oy,vw,vh);cam.updateMatrixWorld()}
function size(){const r=box.getBoundingClientRect();if(!r.width)return;vw=r.width;vh=r.height;cam.aspect=vw/vh;R.setPixelRatio(G.dpr||Math.min(devicePixelRatio||1,2));R.setSize(vw,vh,false);if(preset){if(fly)fly.off=true;Object.assign(V,aim(preset))}look();need()}
G.size=size;new ResizeObserver(size).observe(box);
const px=G.px=p=>{const v=p.clone().project(cam);return[(v.x*.5+.5)*vw,(.5-v.y*.5)*vh,v.z]};

/* ---------- the page on the glass: one flat sheet, tilted so that it lies exactly in the hole of the picture above it ---------- */
let Hm=null,Hi=null,seen=null;const M4=new T.Matrix4(),nv=new T.Vector3(),pv=new T.Vector3(),q4=new T.Quaternion();
function glue(){const s=P.screen;s.updateWorldMatrix(true,false);s.getWorldPosition(pv);nv.set(0,0,1).applyQuaternion(s.getWorldQuaternion(q4));const face=nv.dot(cam.position.clone().sub(pv))>.5&&s.material.uniforms.off.value<.995;
 if(face!==seen){seen=face;app.style.visibility=face?'':'hidden'}if(!face)return;
 const e=M4.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).multiply(s.matrixWorld).elements,w=C.SCR.w*1.005,h=C.SCR.h*1.005,r=i=>[e[i]*w/W,-e[4+i]*h/H,e[12+i]-e[i]*w/2+e[4+i]*h/2],x=r(0),y=r(1),z=r(3),k=1/z[2];
 const a=[0,1,2].map(i=>vw/2*(x[i]+z[i])*k),b=[0,1,2].map(i=>vh/2*(z[i]-y[i])*k),c=z.map(v=>v*k);Hm=[a,b,c];
 const m=new T.Matrix3().set(...a,...b,...c).invert().elements;Hi=[[m[0],m[3],m[6]],[m[1],m[4],m[7]],[m[2],m[5],m[8]]];
 app.style.transform=`matrix3d(${[a[0],b[0],0,c[0],a[1],b[1],0,c[1],0,0,1,0,a[2],b[2],0,c[2]].map(v=>+v.toFixed(9)).join()})`}
const map=(m,x,y)=>{const w=m[2][0]*x+m[2][1]*y+m[2][2];return[(m[0][0]*x+m[0][1]*y+m[0][2])/w,(m[1][0]*x+m[1][1]*y+m[1][2])/w]};
window.CASE_AT=(x,y)=>{const r=box.getBoundingClientRect();return Hi?map(Hi,x-r.left,y-r.top):[0,0]};
// a place on something of the page, in pixels of the window
// where the case would run under the words, they get their own ground
const BOX=[...FOOT,...FRONT,...TOP].map(p=>new T.Vector3(...p));let under=null;function cover(){const a=area();let l=1e9;for(const p of P.angle>1?BOX:BOX.slice(0,4))l=Math.min(l,px(p)[0]);const u=!room.classList.contains('free')&&a.x>0&&l<a.x-14;if(u!==under){under=u;room.classList.toggle('over',u)}}
G.on2d=(el,fx=.5,fy=.5)=>{el=typeof el==='string'?$(el):el;let l=el.offsetWidth*fx,t=el.offsetHeight*fy;for(let n=el;n&&n.id!=='app';n=n.offsetParent){l+=n.offsetLeft+(n===el?0:n.clientLeft);t+=n.offsetTop+(n===el?0:n.clientTop)}return Hm?map(Hm,l,t):[0,0]};

/* ---------- time: everything here goes by one clock ---------- */
const acts=[];
const tween=G.tween=(ms,f)=>new Promise(r=>{if(ms<=0){f(1);return r()}acts.push({t:G.clock,ms,f,r})}),wait=G.wait=ms=>tween(ms,()=>0);
G.until=(f,ms=60000)=>new Promise(r=>acts.push({t:G.clock,ms,f:()=>0,r,go:f}));

/* ---------- hands ---------- */
const ray=new T.Raycaster(),nd=new T.Vector2(),flat=new T.Plane(new T.Vector3(0,1,0),0),shown=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true};
function hit(cx,cy){const r=box.getBoundingClientRect();nd.set((cx-r.left)/r.width*2-1,1-(cy-r.top)/r.height*2);ray.setFromCamera(nd,cam);for(const h of ray.intersectObjects(P.hits,false))if(shown(h.object))return{...h.object.userData,p:h.point};return null}
G.hit=hit;
const level=(cx,cy,y)=>{hit(cx,cy);flat.constant=-y;return ray.ray.intersectPlane(flat,new T.Vector3())};
const ptr=new Map();let grab=null,knobA=0,knobV=0,down=[0,0,0,0,0];
const drop=e=>{e.stopPropagation();e.preventDefault()};
function lower(e){ptr.set(e.pointerId,[e.clientX,e.clientY]);G.hands&&G.hands();
 if(ptr.size===2){const a=[...ptr.values()];if(grab&&grab.k!=='orbit'&&grab.k!=='page')return drop(e);if(grab&&grab.k==='page'){F.drop();grab.el.dispatchEvent(new PointerEvent('pointercancel',{pointerId:grab.id,bubbles:true}))}grab={k:'pinch',s:Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]),d:V.d,m:[(a[0][0]+a[1][0])/2,(a[0][1]+a[1][1])/2]};return drop(e)}
 if(grab)return drop(e);const h=hit(e.clientX,e.clientY),k=h&&h.kind;tip(null);
 if(k==='screen'&&seen&&app.contains(e.target)){grab={k:'page',id:e.pointerId,el:e.target};return}
 drop(e);try{box.setPointerCapture(e.pointerId)}catch(x){}
 const mine=/fader|key|play|knob|phone|paper|zine|vent/.test(k||'');
 if(!mine||!G.live&&k!=='phone'||e.button>0){grab={k:'orbit',id:e.pointerId,x:e.clientX,y:e.clientY,pan:e.button>0||e.shiftKey,tap:h};box.classList.add('drag');return}
 grab={k,id:e.pointerId,i:h.i,x:e.clientX,y:e.clientY,m:0};
 if(k==='fader'){const z=level(e.clientX,e.clientY,C.DECK+.9).z,v=(C.SLOT.z0-z)/(C.SLOT.z0-C.SLOT.z1)*100,c=F.get(F.ctx(),h.i);grab.o=Math.abs(v-c)<16?c-v:0;push(h.i,v+grab.o)}
 if(k==='key'){down[h.i]=1;F.key(h.i,1);need()}if(k==='play'){down[3]=1;F.toggle();need()}
 if(k==='knob'){const p=level(e.clientX,e.clientY,C.DECK+2);grab.a=Math.atan2(p.x-C.KNOB[0],-(p.z-C.KNOB[1]));grab.mid=Math.hypot(p.x-C.KNOB[0],p.z-C.KNOB[1])<1.1;grab.sum=0;down[4]=1;need()}
 if(k==='phone'||k==='paper'||k==='zine')window.CASE_ON('touch',k)}
const push=(i,v)=>{F.wake();F.set(F.ctx(),i,v);if(F.S.step!=='tell')F.heard();need()};
function move(e){if(ptr.has(e.pointerId))ptr.set(e.pointerId,[e.clientX,e.clientY]);if(!grab){if(e.pointerType==='mouse')hover(e);return}
 if(grab.k==='page')return;e.stopPropagation();
 if(grab.k==='pinch'){const a=[...ptr.values()];if(a.length<2)return;const s=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]),m=[(a[0][0]+a[1][0])/2,(a[0][1]+a[1][1])/2];zoom(grab.d*grab.s/Math.max(20,s)/V.d,...m);shift(m[0]-grab.m[0],m[1]-grab.m[1]);grab.m=m;return}
 if(e.pointerId!==grab.id)return;const dx=e.clientX-grab.x,dy=e.clientY-grab.y;
 if(grab.k==='orbit'){if(!grab.go&&Math.hypot(dx,dy)<4)return;grab.go=1;grab.x=e.clientX;grab.y=e.clientY;if(fly)fly.off=true;preset=null;if(grab.pan)shift(dx,dy);else{V.az-=dx*.32;V.el=clamp(V.el+dy*.24,4,86)}need()}
 else if(grab.k==='fader')push(grab.i,(C.SLOT.z0-level(e.clientX,e.clientY,C.DECK+.9).z)/(C.SLOT.z0-C.SLOT.z1)*100+grab.o);
 else if(grab.k==='knob'){let d;if(grab.mid){d=dx/62;grab.x=e.clientX}else{const p=level(e.clientX,e.clientY,C.DECK+2),a=Math.atan2(p.x-C.KNOB[0],-(p.z-C.KNOB[1]));d=((a-grab.a+Math.PI*3)%(Math.PI*2))-Math.PI;grab.a=a}grab.m+=Math.abs(d);grab.sum+=d;knobA+=d;need();const s=26*RAD;while(Math.abs(grab.sum)>s){const q=Math.sign(grab.sum);grab.sum-=q*s;F.turn(q)}}}
function lift(e){if(!e.isTrusted)return;ptr.delete(e.pointerId);if(!grab)return;if(grab.k==='pinch'){if(ptr.size<2)grab=null;return}if(e.pointerId!==grab.id)return;const g=grab;grab=null;box.classList.remove('drag');if(g.k==='page')return;e.stopPropagation();
 if(g.k==='key'){down[g.i]=0;F.key(g.i,0)}if(g.k==='play'){down[3]=0;F.wake()}if(g.k==='fader'){if(F.S.step==='make')F.commit();else F.paint()}
 if(g.k==='knob'){down[4]=0;if(g.m<.1)F.press()}need()}
box.addEventListener('pointerdown',lower,true);box.addEventListener('pointermove',move,true);box.addEventListener('pointerup',lift,true);box.addEventListener('pointercancel',lift,true);box.addEventListener('contextmenu',e=>e.preventDefault());
const unit=()=>2*V.d*Math.tan(cam.fov/2*RAD)/vh; // centimetres a pixel, where one looks at
function shift(dx,dy){const u=unit(),a=V.az*RAD;V.x=clamp(V.x-Math.cos(a)*dx*u,-30,30);V.z=clamp(V.z+Math.sin(a)*dx*u,-24,40);V.y=clamp(V.y+dy*u,0,28);preset=null;need()}
function zoom(k,cx,cy){const d=clamp(V.d*k,26,260);k=d/V.d;if(cx!=null){const r=box.getBoundingClientRect(),u=unit(),dx=cx-r.left-vw/2-V.ox,dy=cy-r.top-vh/2-V.oy,a=V.az*RAD;V.x=clamp(V.x+Math.cos(a)*dx*u*(1-k),-30,30);V.z=clamp(V.z-Math.sin(a)*dx*u*(1-k),-24,40);V.y=clamp(V.y-dy*u*(1-k),0,28)}V.d=d;if(fly)fly.off=true;preset=null;need()}
let wt=0,ws=0;box.addEventListener('wheel',e=>{e.preventDefault();const h=hit(e.clientX,e.clientY);if(h&&h.kind==='knob'&&G.live){const t=performance.now();ws+=e.deltaY+e.deltaX;if(Math.abs(ws)>38&&t-wt>170){F.turn(Math.sign(ws));G.spin(Math.sign(ws));ws=0;wt=t}return}zoom(Math.exp(clamp(e.deltaY,-120,120)*(e.ctrlKey?.008:.0016)),e.clientX,e.clientY)},{passive:false});
G.dip=(i,v)=>{down[i]=v;need()};
// the keyboard works the case too, once it is open
G.on.keys=(k,n,d)=>{if(k==='key')G.dip(n,d?1:0)};
addEventListener('keydown',e=>{if(G.asleep){e.stopImmediatePropagation();G.guide.keys(e);return}if(!G.live){e.stopImmediatePropagation();return}if(e.metaKey||e.ctrlKey||e.altKey)return;const a=/^Arrow(Left|Right)$/.exec(e.key),b=/^k$/i.test(e.key)?4:/^p$/i.test(e.key)||e.key===' '&&!/BUTTON/.test(e.target.tagName)?3:0;if(a)G.spin(a[1]==='Left'?-1:1);if(b&&!e.repeat){G.dip(b,1);setTimeout(()=>G.dip(b,0),130)}},true);
G.spin=d=>{knobA+=d*26*RAD;need()};

/* ---------- small words that float over the case ---------- */
const lab=(c,h='')=>{const e=document.createElement('div');e.className=c;e.innerHTML=h;over.prepend(e);return e},tipE=lab('x-tip');let tipK='';
const PARTS=G.PARTS={screen:['The screen','An iPad in the lid. The walk, the photo and the story appear here, and you can draw on it.'],fader:['Three sliders','Up is always more. What they change follows the step you are in.'],key:['Three keys','Yellow is the tune, green the band, blue the place. Press to change what plays, hold to hear it alone.'],knob:['The knob','Turn it to go forward or back. Press it to go on to the next step.'],play:['The play key','Holds everything that follows the music: the sound, the drawing, the paper and the scent.'],vent:['Three scents','The case picks one that suits a page of the story, and lets out a little.'],printer:['The printer','A paper roll, as in a till. The strip comes out in time with the tune.'],tray:['The tray','Put a folded zine here and the case plays its tune again.']};
function tip(k,p){if(k===tipK)return;tipK=k;if(!k){tipE.style.opacity=0;return}const [x,y]=px(p);tipE.innerHTML=`<b>${PARTS[k][0]}</b>${PARTS[k][1]}`;tipE.style.transform=`translate(${clamp(x-115,8,vw-240)}px,${Math.max(8,y-20)}px) translateY(-100%)`;tipE.style.opacity=1}
let tipT=0;function hover(e){const h=hit(e.clientX,e.clientY),k=h&&h.kind,c={fader:'fader',key:'key',play:'key',knob:'knob',phone:'key',paper:'key',zine:'key'}[k]||'';box.classList.toggle('key',c==='key');box.classList.toggle('fader',c==='fader');box.classList.toggle('knob',c==='knob');clearTimeout(tipT);
 if(PARTS[k]&&k!=='screen'&&!e.buttons){if(tipK&&tipK!==k)tip(null);const p=h.p.clone();tipT=setTimeout(()=>tip(k,p),550)}else tip(null)}
box.addEventListener('pointerleave',()=>{clearTimeout(tipT);tip(null)});
// what the sliders, keys and knob do right now
const fl=[0,1,2].map(()=>lab('x-lab on')),kl=[0,1,2].map(()=>lab('x-lab')),nl=lab('x-lab kn');let lt='',loff=99;const SHORT={'Smell again':'Smell','This page again':'Again','Tell it differently':'Retell','Print another':'Print'};
const fp=C.SLOT.x.map(x=>new T.Vector3(x,C.DECK,C.SLOT.z0+.55)),kp=C.KEYS.map(([x,z])=>new T.Vector3(x,C.DECK,z+.84)),np=new T.Vector3(...[C.at(21.85,17.3)].map(p=>[p[0],C.DECK,p[1]])[0]);
G.labels=false;function labels(){const on=G.labels&&P.angle>1.5&&V.el>18&&Math.abs(((V.az+540)%360+360)%360-180)<50&&unit()<.062;for(const e of [...fl,...kl,nl])e.style.opacity=on?1:0;if(on&&(pp.state==='out'&&pp.len>1||G.labels==='keys'))nl.style.opacity=0;if(!on&&++loff>40)return;if(on)loff=0;const f=F.face(),d=F.DIALS[F.ctx()],s=JSON.stringify([f,d.map(x=>x[0]),F.S.step!=='tell'&&[0,1,2].map(F.pick)]);
 if(s!==lt){lt=s;d.forEach((x,i)=>fl[i].textContent=x[0]);f.k.forEach((x,i)=>kl[i].textContent=SHORT[x]||x);nl.innerHTML=f.t.replace(/(turn|press):/g,'<b>$1</b>')}
 const set=(e,p,a='translate(-50%,-50%)')=>{const [x,y]=px(p);e.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) ${a}`};fl.forEach((e,i)=>set(e,fp[i]));kl.forEach((e,i)=>set(e,kp[i],'translate(-50%,0)'));set(nl,np,'translate(0,-50%)')}
G.lab=lab;

/* ---------- the finger that shows how ---------- */
const fg=$('#x-finger'),fpos=[0,0];const finger=G.finger=(p,dn)=>{if(p){fpos[0]=p[0];fpos[1]=p[1]}fg.style.transform=`translate(${fpos[0].toFixed(1)}px,${fpos[1].toFixed(1)}px)`;fg.style.opacity=1;if(dn!=null)fg.classList.toggle('down',!!dn)};
G.away=()=>{fg.style.opacity=0;fg.classList.remove('down')};
G.reach=async(where,ms=480)=>{const a=[...fpos],fresh=fg.style.opacity!=='1';await tween(ms,k=>{const b=where(),e=ease(k);finger(fresh?[b[0]+(1-e)*70,b[1]+(1-e)*90]:[lerp(a[0],b[0],e),lerp(a[1],b[1],e)],0)})};

/* ---------- the lid, the phone, the photos ---------- */
const pp=G.pp=K.paper(P);scene.add(pp.strip,pp.wrap);P.hits.push(pp.front);pp.wrap.traverse(m=>m.userData.kind&&P.hits.push(m));
const ws3=K.wisps(P.vents);ws3.group.forEach(g=>P.base.add(g));let ph=null,cards=[];const kept=[];
G.lid=(to,ms=1500)=>{const a=P.angle;return tween(still?0:ms,k=>{P.setLid(lerp(a,to,ease(k)));need(1)})};
G.power=(on,ms=700)=>{const u=P.screen.material.uniforms.off,a=u.value,b=on?0:1;return tween(still?0:ms,k=>{u.value=lerp(a,b,k);need()})};
// the phone comes in from the side and leaves again
let pk=0;G.phone=(on,ms=1100)=>{const a=pk,b=on?1:0;if(on)ph.visible=true;return tween(still?0:ms,k=>{pk=lerp(a,b,on?K.out3(k):k*k*k);ph.position.x=-26.6-(1-pk)*46;need(1);if(k>=1&&!on)ph.visible=false})};
// the walk goes over from the phone: four photos and two sentences
G.send=async()=>{const a=ph.localToWorld(new T.Vector3(0,1.2,-1.5)),b=P.screen.getWorldPosition(new T.Vector3()),q0=ph.quaternion.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2)),q1=P.screen.getWorldQuaternion(new T.Quaternion()),X1=new T.Vector3(1,0,0).applyQuaternion(q1),Y1=new T.Vector3(0,1,0).applyQuaternion(q1),Z1=new T.Vector3(0,0,1).applyQuaternion(q1);if(still)return;
 const fade=o=>cards.forEach(g=>g.traverse(x=>x.material&&(x.material.opacity=o)));fade(1);
 // each to its own place on the dark screen: four photos, and a sentence under each pair
 const S=[[-7.2,3.2],[0,3.2],[-3.6,-4.4],[7.2,3.2],[-7.2,-.9],[5.4,-3.1]];
 await Promise.all(cards.map(async(g,i)=>{await wait(i*240);g.visible=true;const e=b.clone().addScaledVector(X1,S[i][0]).addScaledVector(Y1,S[i][1]).addScaledVector(Z1,.12+i*.03),m=a.clone().lerp(b,.42).add(new T.Vector3(-1+i*.6,13+i*.5,7));
  await tween(1350,k=>{const t=ease(k),u=1-t;g.position.set(u*u*a.x+2*u*t*m.x+t*t*e.x,u*u*a.y+2*u*t*m.y+t*t*e.y,u*u*a.z+2*u*t*m.z+t*t*e.z);g.quaternion.slerpQuaternions(q0,q1,clamp(t*1.3,0,1));g.scale.setScalar(.35+.65*Math.sin(clamp(k*1.4,0,1)*Math.PI/2)+(g.wide?0:.12*t));need()})}));
 await wait(420);await tween(520,k=>{fade(1-k);need()});cards.forEach(g=>g.visible=false)};

/* ---------- the paper ---------- */
let run0=null,busy=null;
G.foldUp=(s=1,then=true)=>{if(pp.state!=='out')return busy||Promise.resolve();pp.state='air';window.CASE_ON('lift');return busy=(async()=>{if(still)s=.01;const x=3684;
  await tween(1250*s,k=>{pp.lay(x,ease(k),1.1);need(1)});pp.toAir();await wait(420*s);await tween(2300*s,k=>{pp.fold(ease(k));need(1)});await wait(260*s);await tween(1150*s,k=>{pp.land(k,Math.min(2,kept.length));pp.fold(1+.0193*k);need(1)});
  const z=pp.wrap.clone(true);z.traverse(m=>{if(m.isMesh){const c=m.material.clone();m.material=c.map?pp.inky(c):c}m.userData={}});scene.add(z);kept.push(z);if(kept.length>3){const o=kept.shift();scene.remove(o);kept.forEach(k=>k.position.y-=.3)}pp.clear();need(1);busy=null;window.CASE_ON('tray');if(then&&F.Tell.state==='done')F.perform()})()};
G.on.paper=(k,d)=>{if(k==='touch'&&d==='paper'&&F.Tell.state==='done')G.foldUp();if(k==='perform'&&d==='done'&&pp.state==='out')G.foldUp(.6,false);if(k==='print'&&pp.state==='out'){if(pp.len>45)G.foldUp(.35,false);else pp.clear()}
 if(k==='go'){if(pp.state==='out'){if(pp.len>45.9)G.foldUp(.5,false);else{pp.clear();need(1)}}}};
function papers(dt){const r=F.Tell.run;if(r&&r!==run0&&!busy){run0=r;pp.use(r.cv);pp.state='out'}
 if(pp.state==='out'&&r&&r===run0){const x=r.x,o=pp.off||0,to=x>=3684&&F.Tell.state==='done'?1.1:0;pp.off=to?Math.min(to,o+dt*.0012):0;if(x!==pp.x||pp.off!==o){pp.x=x;pp.lay(x,0,pp.off);need(1)}}}
G.kept=kept;

/* ---------- every frame ---------- */
const cv=[50,50,50],kd=[0,0,0,0,0],col=new T.Color();let spot=[],sk='';
G.spot=(...l)=>{spot=l;need()};
function body(dt){const t=G.clock,c=F.ctx(),run=F.running()&&!F.T.held,near=(a,b,ms)=>Math.abs(b-a)<.002?b:a+(b-a)*(1-Math.exp(-dt/ms));let mv=false;
 for(let i=0;i<3;i++){const to=F.get(c,i),v=grab&&grab.k==='fader'&&grab.i===i?to:near(cv[i],to,85);if(v!==cv[i]){cv[i]=v;P.fader(i,v);mv=true}const w=F.kc(i),q=w.startsWith('var')?['#F0D089','#A9BE7C','#8CB6D2'][+w.slice(-2,-1)]:w;if(P.capM[i].c!==q){P.capM[i].c=q;P.capM[i].color.set(q);need()}}
 for(let i=0;i<5;i++){const v=near(kd[i],down[i],down[i]?22:60);if(v!==kd[i]){kd[i]=v;mv=true;if(i<3)P.keys[i].cap.position.y=P.keys[i].y-v*.27;else if(i===3)P.play.cap.position.y=P.play.y-v*.3;else P.knob.body.position.y=-v*.22}}
 const a=near(knobV,knobA,60);if(a!==knobV){knobV=a;P.knob.body.rotation.y=-a;need()}
 if(mv)need(1);
 // rings: what is in hand, what is on, and what the guide points at
 const beat=.5+.5*Math.sin(t/330),lit={};if(G.live){if(F.S.step==='make')lit['k'+['tune','band','place'].indexOf(F.S.hand)]=.9;lit.play=run||G.calm?.5:.15+.6*beat}const air=F.Tell.air,ak=air&&air.k!=null&&air.end&&G.live?air.k:-1;if(ak>=0)lit['v'+ak]=.75;
 for(const s of spot)lit[s]=still||G.calm?1:.3+.7*beat;for(const n in spots){const to=lit[n]||0,m=spots[n];if(Math.abs(m.opacity-to)>.03||m.opacity&&!to){m.opacity=to;need()}}
 if(ws3.step(dt,t,ak,ak>=0?F.S.out.a/100:0,ak>=0?F.SCENTS[ak].c:null))need()}
let last=null,slow=0,fast=0;
G.step=dt=>{ // one step of everything, without the drawing
 G.clock+=dt;for(let i=0;i<acts.length;i++){const a=acts[i],k=clamp((G.clock-a.t)/a.ms,0,1);a.f(k);if(k>=1||a.go&&a.go()){acts.splice(i--,1);a.r()}}
 if(F.frame&&G.live)F.frame(G.clock);papers(dt);body(dt);if(G.tick)G.tick(dt)};
G.draw=force=>{if(dirty>0||force){dirty--;look();if(shade){R.shadowMap.needsUpdate=true;shade=false}glue();cover();R.render(scene,cam)}labels();if(G.after)G.after()};
function loop(t){requestAnimationFrame(loop);if(G.asleep){last=null;return}const dt=last==null?16:Math.min(100,t-last);last=t;const moving=dirty>0;G.step(dt);G.draw();
 // a slow machine draws fewer dots rather than fewer frames
 if(moving&&dt<100){slow=slow*.94+dt*.06;if(slow>40&&++fast>50&&!G.dpr&&R.getPixelRatio()>1){G.dpr=Math.max(1,R.getPixelRatio()*.72);fast=0;slow=20;size()}}}

(async()=>{size();P.setLid(0);P.fader(0,50);[1,2].forEach(i=>P.fader(i,50));
 const fonts=Promise.race([Promise.all(['italic 500 150px Fraunces','600 66px Fraunces','500 58px Fraunces','500 37px Inter','600 34px Inter','700 40px Inter'].map(f=>document.fonts.load(f))).catch(()=>0),new Promise(r=>setTimeout(r,2500))]);await fonts;
 P.word.material.map=X.word('FretCase','italic 500 150px Fraunces, Georgia, serif','#ffffff',1024,256);P.word.material.needsUpdate=true;
 ph=G.ph=await K.phone(P);scene.add(ph);ph.visible=false;cards=await K.cards();cards.forEach(c=>scene.add(c));spots.phone=ring(band(8.3,16.5,1.5,.26),0,.03,0,ph);
 await F.Paper.fonts().catch(()=>0);G.guide=guide(G);Object.assign(V,aim(preset));need(1);$('#x-wait').style.opacity=0;setTimeout(()=>$('#x-wait').hidden=true,450);G.ready=true;if(!window.FILM)requestAnimationFrame(loop)})();
