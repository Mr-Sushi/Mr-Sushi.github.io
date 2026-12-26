/* FretCase, from a photo to the black and white drawings behind the four panels.
   In: a photo. Out: five drawings of 1228 x 608, one for each part of the photo worth a panel. 255 is paper, anything less is ink,
   and the number says how early that ink arrives when the page grows: outlines 0, shading 60 to 220. paper.js reads them as they are.
   No library and no network, about half a second a drawing, so there is always something to print. A drawing made by an image model
   can take the place of any of them later; it only has to be 1228 x 608, black on white.
   makeInk(w, h) gives the same pen for paper of another size, for example the whole photo on the screen. */
const INK_SRC=typeof document!=='undefined'&&document.currentScript?document.currentScript.src:'';
const makeInk=(W,H)=>{
const N=W*H,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));

/* ---------- blurs, all in time that doesn't depend on their size ---------- */
function box(s,r){const h=new Float32Array(N),v=new Float32Array(N),k=1/(2*r+1);
 for(let y=0;y<H;y++){const o=y*W;let q=s[o]*(r+1);for(let x=0;x<r;x++)q+=s[o+x];for(let x=0;x<W;x++){q+=s[o+Math.min(W-1,x+r)]-(x?s[o+Math.max(0,x-r-1)]:s[o]);h[o+x]=q*k}}
 const c=new Float32Array(W);for(let x=0;x<W;x++)c[x]=h[x]*(r+1);for(let y=0;y<r;y++)for(let x=0;x<W;x++)c[x]+=h[y*W+x];
 for(let y=0;y<H;y++){const a=Math.min(H-1,y+r)*W,b=(y?Math.max(0,y-r-1):0)*W,o=y*W;for(let x=0;x<W;x++){c[x]+=h[a+x]-h[b+x];v[o+x]=c[x]*k}}return v}
const soft=(a,s)=>{const r=Math.max(1,Math.round((Math.sqrt(4*s*s+1)-1)/2));return box(box(box(a,r),r),r)};
function calm(I,r,eps){const m=box(I,r),q=new Float32Array(N);for(let i=0;i<N;i++)q[i]=I[i]*I[i];const c=box(q,r),a=new Float32Array(N),b=new Float32Array(N);for(let i=0;i<N;i++){const v=c[i]-m[i]*m[i];a[i]=v/(v+eps);b[i]=m[i]*(1-a[i])}const A=box(a,r),B=box(b,r);for(let i=0;i<N;i++)q[i]=A[i]*I[i]+B[i];return q} // smooths grain, keeps edges
/* the same contrast in every part of the picture, so dark corners get lines too */
function even(I){const X=6,Y=4,tw=W/X,th=H/Y,lut=[];for(let j=0;j<Y;j++)for(let i=0;i<X;i++){const h=new Float32Array(256);let n=0;for(let y=Math.floor(j*th);y<Math.floor((j+1)*th);y++)for(let x=Math.floor(i*tw);x<Math.floor((i+1)*tw);x++){h[clamp(I[y*W+x]*255,0,255)|0]++;n++}
  const cap=2.2*n/256;let over=0;for(let k=0;k<256;k++)if(h[k]>cap){over+=h[k]-cap;h[k]=cap}let s=0;const l=new Float32Array(256);for(let k=0;k<256;k++){s+=h[k]+over/256;l[k]=s/n}lut.push(l)}
 const o=new Float32Array(N);for(let y=0;y<H;y++){const fy=clamp(y/th-.5,0,Y-1),j=Math.min(Y-2,fy|0),v=fy-j;for(let x=0;x<W;x++){const fx=clamp(x/tw-.5,0,X-1),i=Math.min(X-2,fx|0),u=fx-i,k=clamp(I[y*W+x]*255,0,255)|0,a=lut[j*X+i][k],b=lut[j*X+i+1][k],c=lut[j*X+X+i][k],d=lut[j*X+X+i+1][k];o[y*W+x]=(a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v}}return o}

/* ---------- pen lines: the dark side of every edge, smoothed along the edge ---------- */
const at=(a,x,y)=>{x=x<0?0:x>W-1.001?W-1.001:x;y=y<0?0:y>H-1.001?H-1.001:y;const i=x|0,j=y|0,u=x-i,v=y-j,o=j*W+i,p=a[o],q=a[o+W];return(p+(a[o+1]-p)*u)*(1-v)+(q+(a[o+W+1]-q)*u)*v};
function lines(g){let E=new Float32Array(N),F=new Float32Array(N),G=new Float32Array(N);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const u=(y?y-1:0)*W,m=y*W,d=(y<H-1?y+1:y)*W,l=x?x-1:0,r=x<W-1?x+1:x,gx=g[u+r]+2*g[m+r]+g[d+r]-g[u+l]-2*g[m+l]-g[d+l],gy=g[d+l]+2*g[d+x]+g[d+r]-g[u+l]-2*g[u+x]-g[u+r],i=m+x;E[i]=gx*gx;F[i]=gx*gy;G[i]=gy*gy}
 E=soft(E,3.2);F=soft(F,3.2);G=soft(G,3.2);const tx=new Float32Array(N),ty=new Float32Array(N);
 for(let i=0;i<N;i++){const l=.5*(E[i]+G[i]+Math.sqrt((E[i]-G[i])**2+4*F[i]*F[i])),a=l-E[i],b=-F[i],z=Math.hypot(a,b);if(z<1e-5){tx[i]=0;ty[i]=1}else{tx[i]=a/z;ty[i]=b/z}}
 const S=1.7,K=6,w=[];let sa=0,sb=0;for(let k=-K;k<=K;k++){sa+=Math.exp(-k*k/2/S**2);sb+=Math.exp(-k*k/2/(1.6*S)**2)}for(let k=-K;k<=K;k++)w.push(Math.exp(-k*k/2/S**2)/sa-.985*Math.exp(-k*k/2/(1.6*S)**2)/sb);
 const acc=new Float32Array(N);for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){let s=0;const nx=-ty[i],ny=tx[i];for(let k=-K;k<=K;k++)s+=w[k+K]*at(g,x+k*nx,y+k*ny);acc[i]=s}
 const L=7,Q=[];let ws=1;for(let i=1;i<=L;i++){Q.push(Math.exp(-((i*1.7)**2)/2/36));ws+=2*Q[i-1]}
 const out=new Float32Array(N);for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){let s=acc[i];if(s>.004){out[i]=s;continue}for(let e=-1;e<2;e+=2){let px=x,py=y,lx=tx[i]*e,ly=ty[i]*e;for(let k=0;k<L;k++){px+=lx*1.7;py+=ly*1.7;const cx=px<0?0:px>W-1?W-1:Math.round(px),cy=py<0?0:py>H-1?H-1:Math.round(py),o=cy*W+cx;s+=Q[k]*at(acc,px,py);const ux=tx[o],uy=ty[o],d=ux*lx+uy*ly<0?-1:1;lx=ux*d;ly=uy*d}}out[i]=s/ws}
 return out}
function crumbs(m,least){const lb=new Uint8Array(N),q=new Int32Array(N);for(let s=0;s<N;s++)if(m[s]&&!lb[s]){let a=0,b=1;q[0]=s;lb[s]=1;while(a<b){const i=q[a++],x=i%W,y=(i/W)|0;for(let v=-1;v<2;v++)for(let u=-1;u<2;u++){const X=x+u,Y=y+v,k=Y*W+X;if(X>=0&&X<W&&Y>=0&&Y<H&&m[k]&&!lb[k]){lb[k]=1;q[b++]=k}}}if(b<least)for(let i=0;i<b;i++)m[q[i]]=0}}

/* spires, masts, cables and birds reach into the sky without being sky: darker than what is around them, or bright at night, and sharp.
   A cloud is soft, and the sky beside a cloud is bluer than the two together, so those stay paper */
function things(sm,sk,rgba){const blue=i=>rgba[i*4+2]-rgba[i*4],s=new Float32Array(N),b=new Float32Array(N),h=new Float32Array(N);for(let i=0;i<N;i++)if(sk[i]){s[i]=sm[i];b[i]=1;h[i]=blue(i)}const S=soft(s,40),B=soft(b,40),U=soft(h,40),c=new Uint8Array(N),q=new Int32Array(N);
 for(let i=0;i<N;i++)if(sk[i]&&B[i]>.02){const m=S[i]/B[i],d=sm[i]-m;if(d<-.12&&blue(i)<U[i]/B[i]+12||m<.3&&d>.16)c[i]=1}
 for(let o=0;o<N;o++)if(c[o]===1){let a=0,n=1,rim=0,sharp=0;q[0]=o;c[o]=2;while(a<n){const i=q[a++],x=i%W,y=(i/W)|0;let out=0;for(let v=-1;v<2;v++)for(let u=-1;u<2;u++){const X=x+u,Y=y+v,k=Y*W+X;if(X<0||X>=W||Y<0||Y>=H)continue;if(c[k]===1){c[k]=2;q[n++]=k}else if(!c[k]&&sk[k])out=1}
   if(out){rim++;sharp+=Math.max(Math.abs(sm[y*W+Math.min(W-1,x+4)]-sm[y*W+Math.max(0,x-4)]),Math.abs(sm[Math.min(H-1,y+4)*W+x]-sm[Math.max(0,y-4)*W+x]))}}
  if(n>140&&rim&&sharp/rim>.1)for(let k=0;k<n;k++)sk[q[k]]=0}}

/* a hand that isn't quite steady */
let WOB=null;function wobble(){if(WOB)return WOB;let s=4;const R=()=>(s=(s*16807)%2147483647)/2147483647-.5,o=new Float32Array(N);
 for(const[cell,amp]of[[46,4.4],[17,1.4]]){const cw=Math.ceil(W/cell)+2,g=new Float32Array(cw*(Math.ceil(H/cell)+2)).map(R);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(x/cell)|0,j=(y/cell)|0;let u=x/cell-i,v=y/cell-j;u=u*u*(3-2*u);v=v*v*(3-2*v);const a=g[j*cw+i],b=g[j*cw+i+1],c=g[j*cw+cw+i],d=g[j*cw+cw+i+1];o[y*W+x]+=((a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v)*amp}}return WOB=o}

/* rgba: 1228 x 608 pixels of the photo. sky: where the sky ends, as Outline gives it, and box: which part of that cut these pixels are.
   Returns one number a pixel */
function draw(rgba,ends=null,box=[0,0,1,1]){
 const[bx,by,bw,bh]=box,edge=ends?new Float32Array(W).map((_,i)=>{const k=clamp(Math.round((bx+i/W*bw)*239),1,238);return Math.min(ends[k-1],ends[k],ends[k+1])-.012}):null;
 const L=new Float32Array(N);for(let i=0,j=0;i<N;i++,j+=4){const y=(.2126*rgba[j]**2.2+.7152*rgba[j+1]**2.2+.0722*rgba[j+2]**2.2)/255**2.2;L[i]=y>.008856?1.16*Math.cbrt(y)-.16:9.033*y}
 const sm=calm(calm(L,4,.0016),4,.0016),e=lines(even(sm));
 // the sky stays paper. Close to where it ends, follow the pixels and not the coarse outline
 const sk=new Uint8Array(N);let any=0;for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++)if(edge&&by+y/H*bh<edge[x]){sk[i]=1;any=1}
 if(any){const q=[];for(let i=0;i<N;i++)if(sk[i])q.push(i);const lim=new Uint8Array(N);for(let n=0;n<16;n++){const nx=[];for(const i of q){const x=i%W;for(const j of[x?i-1:-1,x<W-1?i+1:-1,i-W,i+W])if(j>=0&&j<N&&!sk[j]&&!lim[j]){if(Math.abs(sm[j]-sm[i])<.02&&e[j]>-.008){sk[j]=1;nx.push(j)}else lim[j]=1}}q.length=0;for(const i of nx)q.push(i)}}
 if(any)things(sm,sk,rgba);
 const line=new Uint8Array(N);for(let i=0;i<N;i++)line[i]=e[i]<(sk[i]?-.034:-.011)?1:0;crumbs(line,90);
 // shading, as pen strokes that thicken in the dark
 let t=soft(sm,5);const pick=[];for(let i=0;i<N;i+=37)if(!sk[i])pick.push(t[i]);pick.sort((a,b)=>a-b);const lo=pick[Math.floor(pick.length*.03)]||0,hi=pick[Math.floor(pick.length*.92)]||1;for(let i=0;i<N;i++)t[i]=sk[i]?1:clamp((t[i]-lo)/(hi-lo+1e-6),0,1);t=soft(t,2);
 // small dark things are solid. A whole dark roof would be a black block, so there the strokes stay apart
 const d=new Float32Array(N);for(let i=0;i<N;i++)d[i]=t[i]<.075?1:0;const full=soft(d,2),dark=soft(d,34),wo=wobble(),out=new Uint8Array(N).fill(255);for(let i=0;i<N;i++)t[i]+=.34*Math.max(0,dark[i]-.25);
 for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){if(line[i]){out[i]=0;continue}if(sk[i]||t[i]>=.56)continue;if(full[i]>.6&&dark[i]<.5){out[i]=60;continue}
  const a=(x*.62+y*.785+wo[i]*1.5)/11.5,h=Math.abs(a-Math.floor(a)-.5)*2;let on=h<((.60-t[i])/.60)**1.05*.74;if(!on&&t[i]<.24){const b=(x*.80-y*.60+wo[i]*1.5+2e3)/11.5;on=Math.abs(b-Math.floor(b)-.5)*2<(.24-t[i])/.24*.6}
  if(on)out[i]=70+Math.min(t[i],.6)/.6*150}
 return out}
/* ---------- which parts of the photo are worth a panel ----------
   Boxes are [x, y, w], 0 to 1 of the 16:10 cut that Outline.fromImage chose. The height follows from the shape of a panel */
const TALL=1.6*H/W,WHERE={v:['at the top','','at the bottom'],h:['on the left','in the middle','on the right']};
function frames(found,px=4000){const w=240,h=150,sum=new Float64Array((w+1)*(h+1)),low=new Float64Array((w+1)*(h+1)),sk=found.sky;
 for(let y=0;y<h;y++){let a=0,b=0;for(let x=0;x<w;x++){a+=Math.min(12,found.busy[y*w+x]);b+=sk&&y/h<sk[x]?1:0;sum[(y+1)*(w+1)+x+1]=sum[y*(w+1)+x+1]+a;low[(y+1)*(w+1)+x+1]=low[y*(w+1)+x+1]+b}}
 const mean=(S,x,y,bw,bh)=>{const a=Math.round(clamp(x,0,1)*w),b=Math.round(clamp(y,0,1)*h),c=Math.max(a+1,Math.round(clamp(x+bw,0,1)*w)),d=Math.max(b+1,Math.round(clamp(y+bh,0,1)*h));return(S[d*(w+1)+c]-S[b*(w+1)+c]-S[d*(w+1)+a]+S[b*(w+1)+a])/((c-a)*(d-b))};
 const all=mean(sum,0,0,1,1)+.01;let peak=null;if(sk){let b=1;for(let x=8;x<w-8;x++)if(sk[x]>.02&&sk[x]<b-.004){b=sk[x];peak=[x/w,b]}}
 let wy=0,wb=-1;for(let y=0;y<=1-TALL+1e-6;y+=.02){const s=mean(sum,0,y,1,TALL)-(peak&&y>peak[1]-.03?2*(y-peak[1]+.03)*all:0);if(s>wb){wb=s;wy=y}}
 const out=[{name:'wide',about:'the whole view',box:[0,+wy.toFixed(3),1]}],took=[],least=Math.min(.62,520/px); // a closer look needs enough pixels
 for(const want of[.46,.36,.58,.4]){const bw=Math.max(least,want),bh=bw*TALL;let best=null;for(let y=0;y<=1-bh+1e-6;y+=.027)for(let x=0;x<=1-bw+1e-6;x+=.025){
   const near=took.reduce((m,b)=>{const ix=Math.max(0,Math.min(x+bw,b[0]+b[2])-Math.max(x,b[0])),iy=Math.max(0,Math.min(y+bh,b[1]+b[2]*TALL)-Math.max(y,b[1])),i=ix*iy;return Math.max(m,i/Math.min(bw*bh,b[2]*b[2]*TALL))},0);
   const f=mean(low,x,y,bw,bh),d=(mean(sum,x+bw*.15,y+bh*.15,bw*.7,bh*.7)*.7+mean(sum,x,y,bw,bh)*.3)/all;let s=Math.min(2.2,d)-near*2.6-(f>.62?(f-.62)*4:0)+(f>.1&&f<.5?.25:0);
   if(peak&&!took.length)s+=.9-Math.min(.9,Math.abs(x+bw/2-peak[0])*2.4+Math.abs(y+bh*.22-peak[1])*2.4);if(!best||s>best.s)best={s,b:[x,y,bw]}}
  const b=best.b,cx=b[0]+b[2]/2,cy=b[1]+b[2]*TALL/2;took.push(b);const v=WHERE.v[cy<.4?0:cy<.62?1:2],hz=WHERE.h[cx<.4?0:cx<.6?1:2];out.push({name:'close'+took.length,about:['a closer look',v,hz].filter(Boolean).join(' '),box:b.map(q=>+q.toFixed(3))})}
 return out}

/* The drawing is done in a worker, so that the music doesn't stumble. Where workers aren't allowed it is done here */
let wk,no=0,wait=new Map();const SRC=INK_SRC;
function drawn(rgba,sky,box){if(wk===undefined)try{wk=SRC?new Worker(SRC):null;if(wk){wk.onmessage=e=>{const f=wait.get(e.data.id);wait.delete(e.data.id);f&&f[0](e.data.out)};wk.onerror=()=>{wk=null;for(const f of wait.values())f[1]();wait.clear()}}}catch(e){wk=null}
 if(!wk)return Promise.resolve(draw(rgba,sky,box));const id=++no;return new Promise((a,b)=>{wait.set(id,[a,b]);wk.postMessage({id,rgba,sky,box,W,H})}).catch(()=>draw(rgba,sky,box))}

/* All five for one photo. found: what Outline.fromImage gave for it. views: better places than the ones above, if the phone sends them,
   as [{name, about, box: [x, y, w]}] with the box in 0 to 1 of the whole photo. each(view) is called as soon as one is ready */
async function fromPhoto(img,{found=Outline.fromImage(img),views=null,each=null}={}){const[pw,ph]=Outline.size(img),[cx,cy,cw,ch]=found.cut,sk=found.sky,out=[];
 for(const v of views&&views.length?views.map(v=>({...v,box:[(v.box[0]-cx)/cw,(v.box[1]-cy)/ch,v.box[2]/cw]})):frames(found,cw*pw)){
  let[x,y,w]=v.box,h=w*TALL;const px=[(cx+x*cw)*pw,(cy+y*ch)*ph,w*cw*pw,h*ch*ph];px[0]=clamp(px[0],0,Math.max(0,pw-px[2]));px[1]=clamp(px[1],0,Math.max(0,ph-px[3]));x=(px[0]/pw-cx)/cw;y=(px[1]/ph-cy)/ch;
  const data=await drawn(Outline.pixels(img,px,W,H),sk,[x,y,w,h]);
  const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;const g=canvas.getContext('2d'),d=g.createImageData(W,H);for(let i=0,j=0;i<N;i++,j+=4){d.data[j]=d.data[j+1]=d.data[j+2]=data[i];d.data[j+3]=255}g.putImageData(d,0,0);
  const r={name:v.name,about:v.about,box:[x,y,w,h],data,canvas};out.push(r);each&&each(r)}
 return out}
return{draw,frames,fromPhoto,W,H}};
const Ink=makeInk(1228,608);
if(typeof module!=='undefined')module.exports=Ink;
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){const pens={};self.onmessage=e=>{const{id,rgba,sky,box,W,H}=e.data,pen=pens[W+'x'+H]||(pens[W+'x'+H]=makeInk(W,H)),out=pen.draw(rgba,sky,box);self.postMessage({id,out},[out.buffer])}}
