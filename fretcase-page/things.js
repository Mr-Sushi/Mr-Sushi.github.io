// what comes and goes around the case: the phone, the photos that fly over, the paper and the folded zine, the scent
import * as T from 'three';
import * as X from './tex.js';
import {slab,DECK,MOUTH,TRAY,TOP} from './case.js';
const {clamp,lerp}=T.MathUtils, DOT=1/80, PW=614*DOT, PH=5.7, RIM=(PH*80-384)/768; // eighty dots to a centimetre. The paper is 57 mm wide and printed on 48 of them
export const PAGES=5,DOTS=614*PAGES; // four pages of the story and the one with the QR code, 384 mm in all
export const ease=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2, out3=x=>1-Math.pow(1-x,3);

/* ---------- the phone, with the walk on it ---------- */
const NAVY='#1f2544';
export async function phone(P){
 const g=new T.Group(),c=document.createElement('canvas');c.width=720;c.height=1530;const q=c.getContext('2d'),im=new Image();im.src='s3a.jpg';await im.decode().catch(()=>0);
 const rr=(x,y,w,h,r,f,s,l=5)=>{q.beginPath();q.roundRect(x,y,w,h,r);if(f){q.fillStyle=f;q.fill()}if(s){q.lineWidth=l;q.strokeStyle=s;q.stroke()}};
 const words=(t,x,y,w,lh)=>{let l='';for(const k of t.split(' ')){if(q.measureText(l+k).width>w){q.fillText(l.trim(),x,y);l='';y+=lh}l+=k+' '}q.fillText(l.trim(),x,y);return y};
 q.beginPath();q.roundRect(0,0,720,1530,92);q.clip();q.fillStyle='#f4ead3';q.fillRect(0,0,720,1530);q.textBaseline='alphabetic';q.fillStyle=NAVY;q.font='600 34px Inter,sans-serif';q.fillText('14:50',52,68);
 q.font='600 66px Fraunces,Georgia,serif';q.fillText('Castle Keep',48,178);
 rr(48,216,624,416,30,'#888');q.save();q.clip();q.drawImage(im,48,216,666,416);q.restore();rr(48,216,624,416,30,null,NAVY,6);
 rr(178,672,494,214,34,'#fffaf0',NAVY);q.fillStyle=NAVY;q.font='500 37px Inter,sans-serif';words('The stone was still warm on one side.',214,738,440,50);
 q.lineWidth=6;q.strokeStyle='#e0574b';q.lineCap='round';for(let i=0;i<30;i++){const h=8+22*Math.abs(Math.sin(i*1.7)*Math.cos(i*.6));q.beginPath();q.moveTo(218+i*13,842-h);q.lineTo(218+i*13,842+h);q.stroke()}
 rr(48,922,520,162,34,'#e4d8bb');q.fillStyle=NAVY;q.font='500 35px Inter,sans-serif';words('Which side do you think the train goes past?',84,988,450,48);
 rr(178,1120,494,112,34,'#fffaf0',NAVY);q.fillStyle=NAVY;q.fillText('The cold one, I hope.',214,1189);
 rr(40,1288,510,134,40,'#e0574b',NAVY,6);q.fillStyle='#fffaf0';q.beginPath();q.arc(112,1355,44,0,7);q.fill();q.fillStyle=NAVY;q.beginPath();q.roundRect(100,1327,24,42,12);q.fill();q.lineWidth=5;q.strokeStyle=NAVY;q.beginPath();q.arc(112,1357,21,0,Math.PI);q.stroke();q.fillStyle='#fffaf0';q.font='700 40px Inter,sans-serif';q.fillText('Tap and just talk',178,1369);
 rr(576,1288,104,134,40,'#e6a92e',NAVY,6);q.fillStyle=NAVY;q.beginPath();q.roundRect(600,1334,56,42,9);q.fill();q.fillStyle='#e6a92e';q.beginPath();q.arc(628,1355,12,0,7);q.fill();
 const add=(ge,m,y,o={})=>{const k=new T.Mesh(ge,m);k.position.y=y;k.castShadow=o.cast!==false;k.receiveShadow=true;g.add(k);return k};
 add(slab(7.7,15.9,1.15,.82,.16),new T.MeshStandardMaterial({color:'#d9cbb5',roughness:.42,metalness:.1}),0);add(slab(7.42,15.62,1.02,.03,.012),new T.MeshStandardMaterial({color:'#0b0b0c',roughness:.2}),.81,{cast:false});
 const t=X.toTex(c,{once:1}),s=add(new T.PlaneGeometry(7.2,15.3),new T.MeshBasicMaterial({map:t,toneMapped:false,transparent:true}),.848,{cast:false});s.rotation.x=-Math.PI/2;
 const h=new T.Mesh(new T.BoxGeometry(8.4,1.4,16.6),new T.MeshBasicMaterial({visible:false}));h.position.y=.6;h.userData={kind:'phone'};g.add(h);P.hits.push(h);
 g.position.set(-27.4,0,6.4);g.rotation.y=.2;return g}

/* ---------- photos and sentences on their way into the case ---------- */
export async function cards(){
 const L=[];const tl=new T.TextureLoader(),pic=async(src,w,h)=>{const t=await tl.loadAsync(src).catch(()=>null);if(t){t.colorSpace=T.SRGBColorSpace;t.anisotropy=4}const g=new T.Group(),b=new T.Mesh(new T.PlaneGeometry(w+.36,h+.36),new T.MeshBasicMaterial({color:'#fffdf6',transparent:true,side:T.DoubleSide,toneMapped:false})),p=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,transparent:true,toneMapped:false}));p.position.z=.02;g.add(b,p);return g};
 const say=t=>{const c=document.createElement('canvas');c.width=1024;c.height=200;const q=c.getContext('2d');q.fillStyle='#fffdf6';q.beginPath();q.roundRect(4,4,1016,192,96);q.fill();q.fillStyle='#23281C';q.font='500 58px Fraunces,Georgia,serif';q.textAlign='center';q.textBaseline='middle';q.fillText(t,512,104,920);const g=new T.Group();g.add(new T.Mesh(new T.PlaneGeometry(9.8,1.92),new T.MeshBasicMaterial({map:X.toTex(c,{once:1}),transparent:true,side:T.DoubleSide,toneMapped:false})));return g};
 for(const s of ['s1a.jpg','s2a.jpg','s3b.jpg','s4a.jpg'])L.push(await pic(s,5.4,3.5));const t=say('The empty stands felt bigger.'),u=say('The stone was still warm on one side.');t.wide=u.wide=1;const [p0,p1,p2,p3]=L.splice(0);L.push(p0,p1,t,p3,p2,u);
 L.forEach(g=>{g.visible=false;g.renderOrder=5});return L}

/* ---------- the paper: up out of the printer, over the edge of the case, onto the desk ---------- */
const curve=new T.CatmullRomCurve3([[0,13.4,-3.5],[0,14.7,-3.47],[0,15.5,-3.2],[0,15.85,-2.35],[0,15.75,-1.1],[0,15.3,1.3],[0,14.7,4.6],[0,14.15,8.2],[0,13.92,10.8],[0,13.86,12.1],[0,13.45,13.05],[0,12.3,13.5],[0,9.4,13.62],[0,5.4,13.75],[0,2.7,14.1],[0,1.05,14.95],[0,.24,16.6],[0,.06,18.8],[0,.04,25],[0,.04,35],[0,.04,47],[0,.04,62]].map(p=>new T.Vector3(...p)),false,'centripetal');
curve.arcLengthDivisions=1200;const LEN=curve.getLength(),START=(()=>{let s=0;while(curve.getPointAt(s/LEN).y<MOUTH.y)s+=.01;return s})(); // the paper is seen from the mouth on
const at=s=>curve.getPointAt(clamp((START+s)/LEN,0,1)),N=150;
export function paper(P,mat){
 const g=new T.BufferGeometry(),pos=new Float32Array((N+1)*2*3),nor=new Float32Array((N+1)*2*3),uv=new Float32Array((N+1)*2*2),I=[];for(let i=0;i<N;i++){const a=i*2;I.push(a,a+2,a+1,a+1,a+2,a+3)}g.setIndex(I);
 g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));
 // thin black lines, seen small, would go grey: the print is read a little sharper and a little darker
 const inky=m=>{m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#ifdef USE_MAP\nvec4 ink=texture2D(map,vMapUv,-.85);ink.rgb=pow(ink.rgb,vec3(1.7));if(vMapUv.y<0.||vMapUv.y>1.)ink.rgb=vec3(1.);diffuseColor*=ink;\n#endif')};m.customProgramCacheKey=()=>'inky';return m};
 const front=inky(new T.MeshStandardMaterial({color:'#fffdf8',roughness:.75,side:T.FrontSide})),back=new T.MeshStandardMaterial({color:'#f1ece0',roughness:.85,side:T.BackSide}),A=new T.Mesh(g,front),B=new T.Mesh(g,back);A.castShadow=true;A.receiveShadow=B.receiveShadow=true;
 const strip=new T.Group();strip.add(A,B);strip.visible=false;A.frustumCulled=B.frustumCulled=false;A.userData={kind:'paper'};
 // the same strip as five leaves, hinged like the real one
 const rig=new T.Group(),leaf=[],lm=[];let on=rig;for(let i=0;i<PAGES;i++){const h=new T.Group();if(i)h.position.x=PW;on.add(h);const m=inky(front.clone()),pg=new T.PlaneGeometry(PW,PH);{const u=pg.attributes.uv;for(let k=0;k<u.count;k++)u.setXY(k,(i+u.getX(k))/PAGES,u.getY(k)*(1+2*RIM)-RIM)}const a=new T.Mesh(pg,m),b=new T.Mesh(pg,back);for(const k of [a,b]){k.position.x=PW/2;k.castShadow=true;k.receiveShadow=true;h.add(k)}a.userData={kind:'zine'};leaf.push(h);lm.push(m);on=h}
 rig.visible=false;const wrap=new T.Group();wrap.add(rig);
 let tex=null,src=null,len=0,shown=-1,lift=0,pull=0;const a=new T.Vector3(),b=new T.Vector3(),n=new T.Vector3(),f0=new T.Vector3(),f1=new T.Vector3(),ux=new T.Vector3(),uy=new T.Vector3(),nn=new T.Vector3();
 const o={inky,strip,wrap,rig,front:A,leaf,get len(){return len},state:'none', // none, out, air, tray
  // where the strip is held in the air, before it folds: the middle, its long side and its up
  air:{c:new T.Vector3(1,20,19),x:new T.Vector3(1,0,0),y:new T.Vector3(0,.82,-.57)},
  use(cv){if(src===cv)return;src=cv;tex=X.toTex(cv,{once:1});tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;front.map=tex;front.needsUpdate=true;lm.forEach(m=>{m.map=tex;m.needsUpdate=true});shown=-1},
  // x: how many dots are printed. up: 0 lies as it came out, 1 is held flat in the air. off: how far it was pulled from the mouth
  lay(x,up=0,off=0){len=x*DOT;lift=up;pull=off;if(tex&&(x-shown>5||x<shown||x>=DOTS&&shown<DOTS)){tex.needsUpdate=true;shown=x}strip.visible=len>.05;if(!strip.visible)return;
   const tot=PAGES*PW,W=PH/2;ux.copy(o.air.x);uy.copy(o.air.y);nn.crossVectors(ux,uy);
   for(let i=0;i<=N;i++){const s=i/N*len,p=at(s+off),q=at(s+off+.05),d=len-s,curl=len>4&&d<2.6?Math.pow(1-d/2.6,2)*.42*(1-up):0;n.set(0,q.z-p.z,-(q.y-p.y)).normalize();
    // cv x runs from the far end back to the mouth, the top of the page is on the left
    f0.copy(o.air.c).addScaledVector(ux,(len-s)-tot/2);for(let k=0;k<2;k++){const e=k?1:-1,j=(i*2+k)*3;a.set(MOUTH.x+e*W,p.y+n.y*curl,p.z+n.z*curl);b.copy(f0).addScaledVector(uy,-e*W);a.lerp(b,up);pos.set([a.x,a.y,a.z],j);f1.set(0,n.y,n.z).lerp(nn,up).normalize();nor.set([f1.x,f1.y,f1.z],j);uv.set([(x-s*80)/DOTS,k?-RIM:1+RIM],(i*2+k)*2)}}
   g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=g.attributes.uv.needsUpdate=true;g.computeBoundingSphere()},
  // 0 is the open strip, 1 the closed zine
  fold(f){const A=f*176/57.296,k=f*f*(3-2*f),R=-A/2*(1-k);let x=0,lo=0,hi=0;leaf.forEach((h,i)=>{const w=i%2?R+A:R;h.rotation.y=i?(i%2?A:-A):0;x+=Math.cos(w)*PW;lo=Math.min(lo,x);hi=Math.max(hi,x)});rig.rotation.y=R;rig.position.x=-(lo+hi)/2},
  toAir(){strip.visible=false;rig.visible=true;const m=new T.Matrix4().makeBasis(o.air.x,o.air.y,new T.Vector3().crossVectors(o.air.x,o.air.y));wrap.position.copy(o.air.c);wrap.quaternion.setFromRotationMatrix(m);o.fold(0);o.state='air'},
  // k: 0 in the air, 1 flat on the tray
  land(k,n=0){const e=ease(k);if(!o.q0){o.p0=wrap.position.clone();o.q0=wrap.quaternion.clone();o.p1=new T.Vector3(TRAY[0],TOP.book+n*.3,TRAY[1]);o.q1=new T.Quaternion().setFromEuler(new T.Euler(-Math.PI/2,0,.02))}wrap.position.lerpVectors(o.p0,o.p1,e);wrap.position.y+=Math.sin(e*Math.PI)*3;wrap.quaternion.slerpQuaternions(o.q0,o.q1,ease(clamp(k*1.25,0,1)));if(k>=1){o.state='tray';o.q0=null}},
  clear(){strip.visible=rig.visible=false;len=0;shown=-1;o.state='none';o.q0=null}};
 return o}

/* ---------- the scent: three wavy lines that rise from an outlet, like the sign printed on the page ---------- */
export function wisps(vents){
 const n=44,uni=[],G=vents.map(v=>{const g=new T.Group();g.position.copy(v);for(let k=0;k<3;k++){const P=[],S=[],I=[];for(let i=0;i<=n;i++){P.push(0,0,0,0,0,0);S.push(i/n,-1,i/n,1);if(i<n){const a=i*2;I.push(a,a+1,a+2,a+1,a+3,a+2)}}
   const ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(P,3));ge.setAttribute('s',new T.Float32BufferAttribute(S,2));ge.setIndex(I);
   const u={t:{value:0},a:{value:0},c:{value:new T.Color('#fff')},k:{value:k}};uni.push(u);
   const m=new T.Mesh(ge,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`attribute vec2 s;uniform float t,k;varying vec2 v;void main(){v=s;float h=s.x*9.5,r=.25+s.x*1.1,p=h*.95-t*2.1+k*2.1;vec3 q=vec3((k-1.)*.78*(.6+s.x*.7)+sin(p)*.42*r,h,cos(p*.7+k)*.35*r);vec4 e=modelViewMatrix*vec4(q,1.);vec3 q2=q+vec3(cos(p)*.42*r*.95,1.,0.)*.1;vec4 e2=modelViewMatrix*vec4(q2,1.);vec2 d=normalize(e2.xy-e.xy);e.xy+=vec2(-d.y,d.x)*s.y*(.27+.16*s.x);gl_Position=projectionMatrix*e;}`,
    fragmentShader:`varying vec2 v;uniform float t,a,k;uniform vec3 c;void main(){float w=fract(v.x*1.15-t*.42+k*.37),b=smoothstep(0.,.16,w)*smoothstep(1.,.66,w),e=smoothstep(1.,.5,abs(v.y));float o=sqrt(a)*(.3+.7*b)*e*smoothstep(0.,.06,v.x)*smoothstep(1.,.5,v.x);gl_FragColor=vec4(mix(c,vec3(1.),.38),o);\n#include <colorspace_fragment>\n}`}));
   m.frustumCulled=false;g.add(m)}g.visible=false;return g});
 const lv=[0,0,0];return{group:G,step(dt,t,k,amount,c){let any=false;G.forEach((g,i)=>{const to=i===k?amount:0;lv[i]+=(to-lv[i])*(1-Math.exp(-dt/(to>lv[i]?420:900)));if(lv[i]<.01&&!to)lv[i]=0;g.visible=lv[i]>0;any=any||g.visible;for(let j=0;j<3;j++){const u=uni[i*3+j];u.t.value=t/1000;u.a.value=lv[i];if(i===k&&c)u.c.value.set(c)}});return any},lv}}
