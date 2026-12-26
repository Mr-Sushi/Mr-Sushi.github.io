// pictures drawn in code: the wood of the desk, the light that falls through the window, soft shade, letters
import * as T from 'three';
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
export const toTex=(c,o={})=>{const t=new T.CanvasTexture(c);t.colorSpace=o.data?T.NoColorSpace:T.SRGBColorSpace;t.wrapS=t.wrapT=o.once?T.ClampToEdgeWrapping:T.RepeatWrapping;t.anisotropy=8;if(o.repeat)t.repeat.set(...o.repeat);return t};
// an oiled desk top glued from staves, 120 x 60 cm that repeat. Drawn once by the graphics card. The colour is kept as its square root, the last channel says how dull a spot is
export function wood(R,n=2048){
 const rt=new T.WebGLRenderTarget(n,n,{type:T.UnsignedByteType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,depthBuffer:false});rt.texture.wrapS=rt.texture.wrapT=T.RepeatWrapping;rt.texture.anisotropy=Math.min(12,R.capabilities.getMaxAnisotropy());
 const m=new T.ShaderMaterial({depthTest:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy*2.,0.,1.);}',fragmentShader:`precision highp float;varying vec2 v;
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y);}
float n(vec2 p,vec2 e){vec2 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);vec2 a=mod(i,e),b=mod(i+1.,e);return mix(mix(h(a),h(vec2(b.x,a.y)),f.x),mix(h(vec2(a.x,b.y)),h(b),f.x),f.y);}
float fb(vec2 p,vec2 e){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p,e);p*=2.;e*=2.;a*=.5;}return s;}
void main(){vec2 p=vec2(v.x*120.,v.y*60.);
 float e[8];e[0]=0.;e[1]=7.6;e[2]=17.4;e[3]=26.;e[4]=33.2;e[5]=43.6;e[6]=52.2;e[7]=60.;float k=0.,lo=0.,hi=7.6;for(int i=0;i<7;i++)if(p.y>=e[i]&&p.y<e[i+1]){k=float(i);lo=e[i];hi=e[i+1];}
 float r1=h(vec2(k*7.3+1.7,3.1)),r2=h(vec2(k*3.7+9.2,8.3)),r3=h(vec2(k*5.1+4.4,1.9)),x=v.x+r1,y=p.y-lo;
 // a cut through a log: how far this spot is from the middle of the tree
 float wob=(n(vec2(x*5.,k*3.1+.5),vec2(5.,997.))-.5)*5.+(n(vec2(x*16.,k*5.3+.5),vec2(16.,997.))-.5)*1.1,mid=(hi-lo)*(.2+.6*r2)+wob,z=1.6+7.*r3+2.6*sin(6.2832*(x+r2))+1.1*sin(6.2832*(3.*x+r3));
 float d=length(vec2((y-mid)*1.,z))+(fb(vec2(x*24.,y*.7+k*20.),vec2(24.,997.))-.5)*.55,g=d*(1.15+.5*r1),f=fract(g),ring=smoothstep(.05,.8,f)*(1.-smoothstep(.86,1.,f)),tone=n(vec2(floor(g)*1.7,k*11.),vec2(997.,997.));
 float fib=fb(vec2(x*60.,p.y*15.),vec2(60.,900.)),fine=n(vec2(x*110.,p.y*46.),vec2(110.,2760.)),pore=smoothstep(.70,.93,n(vec2(x*150.,p.y*34.+7.),vec2(150.,2040.)))*(1.-.75*ring),fl=smoothstep(.74,.95,n(vec2(x*34.,p.y*5.),vec2(34.,300.)));
 vec3 c=mix(vec3(.700,.475,.275),vec3(.470,.280,.140),ring*(.30+.26*tone));c*=.93+.15*fib;c*=.965+.07*fine;c*=1.-.30*pore;c*=1.+.06*fl*(1.-ring);c*=vec3(.94,.935,.93)+vec3(.12,.12,.12)*r2;c=mix(c,c*vec3(1.05,.97,.88),r3*.7);
 float edge=min(p.y-lo,hi-p.y);c*=1.-.30*smoothstep(.055,.0,edge);
 gl_FragColor=vec4(sqrt(c*.86),clamp(.45+.6*pore+.3*(fib-.5)-.25*ring,0.,1.));}`});
 const s=new T.Scene(),q=new T.Mesh(new T.PlaneGeometry(1,1),m);q.frustumCulled=false;s.add(q);R.setRenderTarget(rt);R.render(s,new T.Camera());R.setRenderTarget(null);m.dispose();return rt.texture}
// sunlight through a window with four panes and something green outside it
export function panes(n=512){const c=canvas(n,n),g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,n,n);g.filter=`blur(${n*.011}px)`;g.fillStyle='#fff';const X=[.16,.485,.525,.86],Y=[.05,.50,.535,.95];for(const [a,b] of [[0,1],[2,3]])for(const [d,e] of [[0,1],[2,3]])g.fillRect(X[a]*n,Y[d]*n,(X[b]-X[a])*n,(Y[e]-Y[d])*n);
 let s=7;const r=()=>((s=s*16807%2147483647)/2147483647);g.filter=`blur(${n*.012}px)`;g.fillStyle='rgba(0,0,0,.42)';for(let i=0;i<34;i++){const a=r()*6.28,x=(.70+.30*r()*Math.cos(a)*.9)*n,y=(.10+.24*r()*Math.abs(Math.sin(a)))*n;g.beginPath();g.ellipse(x,y,n*(.012+.02*r()),n*(.006+.009*r()),r()*3.14,0,7);g.fill()}g.filter='none';const t=toTex(c,{data:1,once:1});t.colorSpace=T.SRGBColorSpace;return t}
export function word(str,font,color,w,h){const c=canvas(w,h),g=c.getContext('2d');g.fillStyle=color;g.font=font;g.textAlign='center';g.textBaseline='middle';g.fillText(str,w/2,h/2);return toTex(c,{once:1})}
// soft dark patches where things stand
export function blot(w,h,r,blur,a=1){const c=canvas(w,h),g=c.getContext('2d');g.filter=`blur(${blur}px)`;g.fillStyle=`rgba(0,0,0,${a})`;g.beginPath();g.roundRect(r,r,w-2*r,h-2*r,12);g.fill();return toTex(c,{once:1})}
