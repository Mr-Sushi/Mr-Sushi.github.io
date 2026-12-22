// pictures drawn in code for the surfaces: pebbled leather, the knurl of the knob, the holes of the scent outlets, gold letters
import * as T from 'three';
let seed=11;const rnd=()=>((seed=(seed*16807)%2147483647)/2147483647);
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
export const toTex=(c,o={})=>{const t=new T.CanvasTexture(c);t.colorSpace=o.data?T.NoColorSpace:T.SRGBColorSpace;t.wrapS=t.wrapT=o.once?T.ClampToEdgeWrapping:T.RepeatWrapping;t.anisotropy=8;if(o.repeat)t.repeat.set(...o.repeat);return t};
// a height field that tiles, as a normal map
function normals(h,n,k){const c=canvas(n,n),g=c.getContext('2d'),im=g.createImageData(n,n),d=im.data,at=(x,y)=>h[((y+n)%n)*n+(x+n)%n];
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const dx=(at(x-1,y)-at(x+1,y))*k,dy=(at(x,y-1)-at(x,y+1))*k,l=1/Math.hypot(dx,dy,1),i=(y*n+x)*4;d[i]=(dx*l*.5+.5)*255;d[i+1]=(-dy*l*.5+.5)*255;d[i+2]=(l*.5+.5)*255;d[i+3]=255}
 g.putImageData(im,0,0);return c}
export function leather(){const n=512,m=30,s=n/m,P=[],h=new Float32Array(n*n),smooth=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
 for(let i=0;i<m*m;i++)P.push([rnd(),rnd(),.55+.45*rnd()]);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const cx=Math.floor(x/s),cy=Math.floor(y/s);let a=9,b=9,z=1;
  for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const p=P[((cy+j+m)%m)*m+(cx+i+m)%m],q=Math.hypot(cx+i+p[0]-x/s,cy+j+p[1]-y/s);if(q<a){b=a;a=q;z=p[2]}else if(q<b)b=q}
  h[y*n+x]=smooth(.02,.42,b-a)*z*(1-.35*a)}
 return toTex(normals(h,n,2.6),{data:1})}
export function knurl(){const n=128,h=new Float32Array(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n*4,v=y/n*4,a=Math.abs(((u+v)%1)-.5)*2,b=Math.abs(((u-v+8)%1)-.5)*2;h[y*n+x]=Math.min(1,Math.min(a,b)*2.4)}return toTex(normals(h,n,3.2),{data:1})}
export function grain(){const n=256,c=canvas(n,n),g=c.getContext('2d'),im=g.createImageData(n,n);for(let i=0;i<n*n;i++){const v=214+rnd()*30;im.data.set([v,v,v,255],i*4)}g.putImageData(im,0,0);return toTex(c,{data:1})}
// the top of a scent outlet, seen from above
export function holes(){const n=512,c=canvas(n,n),g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,n,n);
 const dot=(r,k,off)=>{for(let i=0;i<k;i++){const a=(i+off)/k*Math.PI*2,x=n/2+Math.cos(a)*r,y=n/2+Math.sin(a)*r;const q=g.createRadialGradient(x,y,0,x,y,8.4);q.addColorStop(0,'#2a1f12');q.addColorStop(.72,'#3b2c1a');q.addColorStop(1,'rgba(90,70,46,0)');g.fillStyle=q;g.beginPath();g.arc(x,y,8.4,0,7);g.fill()}};
 dot(0,1,0);dot(30,6,0);dot(60,12,.5);dot(90,18,0);dot(120,24,.5);dot(150,30,0);return toTex(c,{once:1})}
export function word(str,font,color,w,h){const c=canvas(w,h),g=c.getContext('2d');g.fillStyle=color;g.font=font;g.textAlign='center';g.textBaseline='middle';g.fillText(str,w/2,h/2);return toTex(c,{once:1})}
export function mark(){const n=256,c=canvas(n,n),g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,n,n);g.fillStyle='#000';g.beginPath();g.moveTo(52,82);g.lineTo(52,174);g.lineTo(126,128);g.fill();g.fillRect(148,82,20,92);g.fillRect(184,82,20,92);return toTex(c,{data:1,once:1})}
// soft dark patches where things stand
export function blot(w,h,r,blur,a=1){const c=canvas(w,h),g=c.getContext('2d');g.filter=`blur(${blur}px)`;g.fillStyle=`rgba(0,0,0,${a})`;g.beginPath();g.roundRect(r,r,w-2*r,h-2*r,12);g.fill();return toTex(c,{once:1})}
export function glow(){const n=128,c=canvas(n,n),g=c.getContext('2d'),q=g.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'#fff');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,n,n);return toTex(c,{once:1})}
