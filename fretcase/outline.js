/* FretCase, the line in the photo: the edge that plays before anybody has drawn.
   In: a photo. Out: points [[x, y], ...] from left to right, 0 to 1 with y going down, and null where the line breaks off.
   That is what `photos[].outline` in walk.example.json holds, and what Music.colsFromPoints reads.

   How it finds it. It looks for the plain part at the top of the photo, usually the sky, and follows where that part ends:
   roofs, towers, trees. Where a photo has no such part, or that line is nearly flat, it follows the longest smooth curve instead:
   the arch of a bridge, a coast, the rim of a cup.
   No library and no network. It works on a copy 240 pixels wide, so the size of the photo hardly matters. */
const Outline=(()=>{
const W=240,H=150,N=W*H,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),step=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};

/* ---------- colours the way eyes see them, and how fast they change ---------- */
const LIN=new Float32Array(256).map((_,i)=>{const c=i/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4}),cb=t=>t>.008856?Math.cbrt(t):7.787*t+16/116;
function lab(rgba){const o=[new Float32Array(N),new Float32Array(N),new Float32Array(N)];
 for(let i=0,j=0;i<N;i++,j+=4){const r=LIN[rgba[j]],g=LIN[rgba[j+1]],b=LIN[rgba[j+2]],x=cb((.4124*r+.3576*g+.1805*b)/.9505),y=cb(.2126*r+.7152*g+.0722*b),z=cb((.0193*r+.1192*g+.9505*b)/1.089);o[0][i]=116*y-16;o[1][i]=500*(x-y);o[2][i]=200*(y-z)}return o}
function blur(a,r,times=2){let s=a;for(let t=0;t<times;t++){const h=new Float32Array(N),v=new Float32Array(N),k=2*r+1;
  for(let y=0;y<H;y++){let q=0;for(let x=-r;x<=r;x++)q+=s[y*W+clamp(x,0,W-1)];for(let x=0;x<W;x++){h[y*W+x]=q/k;q+=s[y*W+Math.min(W-1,x+r+1)]-s[y*W+Math.max(0,x-r)]}}
  for(let x=0;x<W;x++){let q=0;for(let y=-r;y<=r;y++)q+=h[clamp(y,0,H-1)*W+x];for(let y=0;y<H;y++){v[y*W+x]=q/k;q+=h[Math.min(H-1,y+r+1)*W+x]-h[Math.max(0,y-r)*W+x]}}s=v}return s}
/* change of colour per pixel: all of it, and only the part from top to bottom */
function edges(c){const all=new Float32Array(N),down=new Float32Array(N);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,l=y*W+Math.max(0,x-1),r=y*W+Math.min(W-1,x+1),u=Math.max(0,y-1)*W+x,d=Math.min(H-1,y+1)*W+x;let a=0,b=0;for(const p of c){a+=(p[r]-p[l])**2;b+=(p[d]-p[u])**2}all[i]=Math.sqrt(a+b)/2;down[i]=Math.sqrt(b)/2}return[all,down]}

/* ---------- the plain part at the top ---------- */
function reach(ok){ // everything that can be reached from the top edge over pixels that are `ok`
 const on=new Uint8Array(N),q=[];for(let x=0;x<W;x++)for(let y=0;y<3;y++)if(ok(y*W+x)){on[y*W+x]=1;q.push(y*W+x)}
 while(q.length){const i=q.pop(),x=i%W;for(const j of[x?i-1:-1,x<W-1?i+1:-1,i-W,i+W])if(j>=0&&j<N&&!on[j]&&ok(j)){on[j]=1;q.push(j)}}return on}
function main(c,on){const id=new Int32Array(N),g=[];for(let s=0;s<N;s++)if(on[s]&&!id[s]){const q=[s],k=g.length+1,m={n:0,top:0,c:[0,0,0]};id[s]=k;while(q.length){const i=q.pop(),x=i%W;m.n++;if(i<W)m.top++;for(let j=0;j<3;j++)m.c[j]+=c[j][i];for(const j of[x?i-1:-1,x<W-1?i+1:-1,i-W,i+W])if(j>=0&&j<N&&on[j]&&!id[j]){id[j]=k;q.push(j)}}m.c=m.c.map(v=>v/m.n);g.push(m)}
 if(!g.length)return on;const a=g.reduce((p,q)=>(q.top+4)*Math.sqrt(q.n)>(p.top+4)*Math.sqrt(p.n)?q:p);return on.map((v,i)=>v&&Math.hypot((g[id[i]-1].c[0]-a.c[0])*.6,g[id[i]-1].c[1]-a.c[1],g[id[i]-1].c[2]-a.c[2])<17?1:0)}
/* white clouds stand out sharply from a blue sky, but they are sky too: bright, colourless and soft inside */
function clouds(c,all,on){let n=0,L=0,b=0;for(let i=0;i<N;i++)if(on[i]){n++;L+=c[0][i];b+=c[2][i]}if(!n||b/n>-7)return on;L/=n;
 const pale=i=>c[0][i]>Math.max(66,L+3)&&Math.abs(c[1][i])<8&&c[2][i]<7&&c[2][i]>-26,seen=new Uint8Array(N),out=on.slice(),near=blur(Float32Array.from(on),4,1);
 for(let s=0;s<N;s++)if(!seen[s]&&!on[s]&&pale(s)){const q=[s],me=[s];seen[s]=1;let rough=0,touch=0;while(q.length){const i=q.pop(),x=i%W;rough+=Math.min(12,all[i]);for(const j of[x?i-1:-1,x<W-1?i+1:-1,i-W,i+W])if(j>=0&&j<N){if(near[j]>.3&&!pale(j))touch++;if(!seen[j]&&!on[j]&&pale(j)){seen[j]=1;q.push(j);me.push(j)}}}
  if(rough/me.length<4&&touch>.5*Math.sqrt(me.length))for(const i of me)out[i]=1}
 return out}
function colours(c,on){ // up to four colours that the plain part is made of, so blue sky and white cloud both count
 const px=[];let n=0;for(let i=0;i<N;i++)n+=on[i];if(n<N*.015)return null;const every=Math.max(1,Math.floor(n/3000));for(let i=0,k=0;i<N;i++)if(on[i]&&k++%every===0)px.push([c[0][i]*.6,c[1][i],c[2][i]]);
 let m=[px[0]];while(m.length<4){let far=null,fd=-1;for(const p of px){let d=1e9;for(const q of m)d=Math.min(d,(p[0]-q[0])**2+(p[1]-q[1])**2+(p[2]-q[2])**2);if(d>fd){fd=d;far=p}}if(fd<49)break;m.push(far)}
 let g;for(let t=0;t<8;t++){g=m.map(()=>[0,0,0,0,0,0,0]);for(const p of px){let b=0,bd=1e9;m.forEach((q,k)=>{const d=(p[0]-q[0])**2+(p[1]-q[1])**2+(p[2]-q[2])**2;if(d<bd){bd=d;b=k}});const s=g[b];s[0]++;for(let k=0;k<3;k++){s[k+1]+=p[k];s[k+4]+=p[k]*p[k]}}m=m.map((q,k)=>g[k][0]?[1,2,3].map(j=>g[k][j]/g[k][0]):q)}
 return m.map((q,k)=>({n:g[k][0]/px.length,m:q,s:[0,1,2].map(j=>Math.max([3.2,2.6,3.2][j],Math.sqrt(Math.max(0,g[k][j+4]/(g[k][0]||1)-q[j]**2))))})).filter(k=>k.n>.03)}
function unlike(c,all,ks,on){ // 0 where a pixel looks like the plain part, 1 where it doesn't
 const o=new Float32Array(N),tex=blur(all,2,1),near=blur(Float32Array.from(on),2,1);for(let i=0;i<N;i++){let d=1e9;for(const k of ks)d=Math.min(d,((c[0][i]*.6-k.m[0])/k.s[0])**2+((c[1][i]-k.m[1])/k.s[1])**2+((c[2][i]-k.m[2])/k.s[2])**2);o[i]=Math.max(step(2.2,4.6,Math.sqrt(d))*(near[i]>.62?.4:1),step(7,15,tex[i])*(near[i]>.45?0:.9))}
 // birds, wisps of cloud and specks don't count
 const lb=new Int32Array(N),sz=[0];for(let i=0;i<N;i++)if(o[i]>.45&&!lb[i]){const id=sz.length,q=[i],all=[i];lb[i]=id;let bottom=0;while(q.length){const j=q.pop(),x=j%W,y=(j/W)|0;if(y===H-1)bottom=1;for(let v=-1;v<2;v++)for(let u=-1;u<2;u++){const a=x+u,b=y+v,k=b*W+a;if(a>=0&&a<W&&b>=0&&b<H&&!lb[k]&&o[k]>.45){lb[k]=id;q.push(k);all.push(k)}}}sz.push(all.length);if(!bottom&&all.length<N*.006)for(const j of all)o[j]=0}
 return o}

/* ---------- one height for each column, the best whole way across ---------- */
function across(cost,bend,most,rows=H+1){ // cost[x*rows+y]; going up or down costs `bend` a pixel, but a tower never costs more than `most`
 const best=new Float32Array(W*rows),from=new Int16Array(W*rows);for(let y=0;y<rows;y++)best[y]=cost[y];
 for(let x=1;x<W;x++){const p=(x-1)*rows,o=x*rows;let mn=1e9,mi=0;for(let y=0;y<rows;y++)if(best[p+y]<mn){mn=best[p+y];mi=y}
  for(let y=0;y<rows;y++){let b=mn+most,bi=mi;const r=Math.ceil(most/bend);for(let z=Math.max(0,y-r);z<=Math.min(rows-1,y+r);z++){const v=best[p+z]+bend*Math.abs(y-z);if(v<b){b=v;bi=z}}best[o+y]=b+cost[o+y];from[o+y]=bi}}
 const out=new Float32Array(W);let y=0;const o=(W-1)*rows;for(let z=0;z<rows;z++)if(best[o+z]<best[o+y])y=z;for(let x=W-1;x>=0;x--){out[x]=y;y=from[x*rows+y]}return out}

function skyline(c,all,down){
 let on=clouds(c,all,main(c,reach(i=>all[i]<3))),y=null,un=null;
 for(let t=0;t<3;t++){const ks=colours(c,on);if(!ks||!ks.length)return null;un=unlike(c,all,ks,on);const R=H+1,cost=new Float32Array(W*R);
  for(let x=0;x<W;x++){let above=0;for(let z=0;z<=H;z++){let below=0;for(let k=0;k<6;k++)below+=z+k<H?un[(z+k)*W+x]:0;const e=z>0&&z<H?Math.max(down[z*W+x],down[(z-1)*W+x]):0;cost[x*R+z]=above+(z<H?(1-below/6)*7:3)-Math.min(e,16)*.22;if(z<H)above+=un[z*W+x]}}
  y=across(cost,.22,5);on=clouds(c,all,main(c,reach(i=>un[i]<.35&&all[i]<6&&((i/W)|0)<y[i%W]-1)))}
 let seen=0,sharp=0,under=0;for(let x=0;x<W;x++){const z=y[x]|0;if(z>2&&z<H-3){seen++;sharp+=Math.min(1,Math.max(all[z*W+x],all[(z-1)*W+x])/9);let b=0;for(let k=1;k<8;k++)b+=un[Math.min(H-1,z+k)*W+x]/7;under+=b}}
 return{y,sure:seen?Math.min(1,seen/W/.7)*(sharp/seen)*(under/seen):0}}

/* the longest smooth curve with a clear edge: the arch of a bridge, a coast, the rim of a cup. It may start and end anywhere.
   `not` holds lines that are already taken */
const SL=[-3.6,-2.6,-1.9,-1.4,-1,-.68,-.4,-.17,.0,.17,.4,.68,1,1.4,1.9,2.6,3.6];
function curve(c,not=[]){const s=c.map(p=>blur(p,1,1)),gx=new Float32Array(N),gy=new Float32Array(N),mg=new Float32Array(N);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,l=y*W+Math.max(0,x-1),r=y*W+Math.min(W-1,x+1),u=Math.max(0,y-1)*W+x,d=Math.min(H-1,y+1)*W+x;for(const q of s){const a=(q[r]-q[l])/2,b=(q[d]-q[u])/2,m=Math.hypot(a,b);if(m>mg[i]){mg[i]=m;gx[i]=a;gy[i]=b}}}
 const srt=[...mg].sort((a,b)=>a-b),hi=Math.max(4,srt[Math.floor(N*.95)]);for(const l of not)for(let x=0;x<W;x++)if(l[x]>=0)for(let y=Math.max(0,(l[x]|0)-8);y<Math.min(H,l[x]+9);y++)mg[y*W+x]=0;
 const K=SL.length,LEN=SL.map(v=>Math.hypot(1,v)),Q=new Float32Array(N*K);for(let i=0;i<N;i++)if(mg[i]>.5){const a=Math.min(1,mg[i]/hi);for(let k=0;k<K;k++)Q[i*K+k]=a*((gy[i]-SL[k]*gx[i])/(mg[i]*LEN[k]))**2} // is there an edge, and does it run this way
 const B=new Float32Array(N*K),F=new Int8Array(N*K).fill(-1);let top=0,ti=-1; // best sum up to here, and the slope it came from
 for(let x=1;x<W;x++)for(let y=3;y<H-3;y++)for(let k=0;k<K;k++){const py=y-SL[k],p=Math.round(py);if(p<3||p>H-4)continue;const r=((Q[(y*W+x)*K+k]+Q[(Math.round((y+py)/2)*W+x)*K+k]+Q[(p*W+x-1)*K+k])/3-.5)*Math.min(2.4,LEN[k]);let b=0,f=-1;for(let e=-1;e<2;e++){const z=k+e;if(z<0||z>=K)continue;const o=B[((x-1)*H+p)*K+z]-(e?.16:0);if(o>b){b=o;f=z}}
   const o=(x*H+y)*K+k,val=b+r;if(val<=0)continue;B[o]=val;F[o]=f;if(val>top){top=val;ti=o}}
 if(ti<0)return null;const y=new Float32Array(W).fill(-1);let k=ti%K,x=(ti/K/H)|0,yy=((ti/K)|0)%H,n=0;while(x>0){y[x]=yy;n++;const f=F[(x*H+yy)*K+k];if(f<0)break;yy=Math.round(yy-SL[k]);k=f;x--}
 for(let i=1;i<5;i++){if(y[0]<0&&y[i]>=0)y.fill(y[i],0,i);if(y[W-1]<0&&y[W-1-i]>=0)y.fill(y[W-1-i],W-i)}
 return n<W*.25?null:{y,sure:Math.min(1,top/n*2)}}

/* ---------- from a height for each column to a few points ---------- */
const span=y=>{const s=[...y].filter(v=>v>1&&v<H-1).sort((a,b)=>a-b);return s.length?(s[Math.floor(s.length*.95)]-s[Math.floor(s.length*.05)])/H:0};
function points(y){
 const m=new Float32Array(W);for(let x=0;x<W;x++){const v=[];for(let k=-4;k<=4;k++)v.push(y[clamp(x+k,0,W-1)]);v.sort((a,b)=>a-b);m[x]=v[4]} // thinner than four pixels: a pole or a wire, not a tower
 const gone=new Uint8Array(W);for(let x=0;x<W;){const out=m[x]<=1.5||m[x]>=H-1.5;let e=x;while(e<W&&(m[e]<=1.5||m[e]>=H-1.5)===out)e++;if(out&&(e-x>W*.06||((!x||e===W)&&e-x>2)))gone.fill(1,x,e);x=e} // the edge has left the photo here
 const out=[];for(let x=0;x<W;){if(gone[x]){x++;continue}let e=x;while(e<W&&!gone[e])e++;const last=e;
  while(e-x>9&&x>0&&Math.abs(m[x]-m[x+4])>H*.12)x++;while(e-x>9&&e<W&&Math.abs(m[e-1]-m[e-5])>H*.12)e--; // don't start or end on a sheer drop
  if(e-x>=W*.04){if(out.length)out.push(null);
   const p=[];for(let i=x;i<e;i++)p.push([i/(W-1),clamp(m[i]/H,.005,.995)]);const keep=new Uint8Array(p.length);keep[0]=keep[p.length-1]=1;const st=[[0,p.length-1]];
   while(st.length){const[a,b]=st.pop();if(b-a<2)continue;const dx=(p[b][0]-p[a][0])*1.6,dy=p[b][1]-p[a][1],len=Math.hypot(dx,dy)||1;let k=0,far=0;for(let i=a+1;i<b;i++){const d=Math.abs((p[i][0]-p[a][0])*1.6*dy-(p[i][1]-p[a][1])*dx)/len;if(d>far){far=d;k=i}}if(far>.013){keep[k]=1;st.push([a,k],[k,b])}}
   p.forEach((q,i)=>{if(keep[i])out.push([+q[0].toFixed(3),+q[1].toFixed(3)])})}x=last}
 return out}

/* how well a line will do as a tune: it has to be there, it has to move, and it has to last */
const lasts=y=>[...y].filter(v=>v>1&&v<H-1).length/W,good=l=>(l.by==='sky'?l.sure*1.7:l.sure+.35)*(.5+.5*Math.min(1,span(l.y)/.12))*(.5+.5*Math.min(1,lasts(l.y)/.6));
/* rgba: the pixels of the photo at 240 x 150. Returns the line, how it was found, and up to two others to choose from */
function find(rgba){const raw=lab(rgba),c=raw.map(p=>blur(p,1,1)),[all,down]=edges(c),sky=skyline(c,all,down),list=[];
 if(sky&&sky.sure>.3)list.push({y:sky.y,by:'sky',sure:sky.sure});
 for(let n=0;n<2;n++){const a=curve(raw,list.map(l=>l.y));if(a)list.push({y:a.y,by:'curve',sure:a.sure})}
 if(!list.length)list.push({y:new Float32Array(W).fill(H/2),by:'none',sure:0}); // a photo of nothing: one long note
 list.sort((p,q)=>good(q)-good(p));
 const l=list.map(l=>({line:points(l.y),by:l.by,sure:+l.sure.toFixed(2)})).filter(l=>l.line.length>1);if(!l.length)l.push({line:[[0,.5],[1,.5]],by:'none',sure:0});
 return{line:l[0].line,by:l[0].by,sure:l[0].sure,others:l.slice(1),score:good(list[0]),inside:[...list[0].y].filter(v=>v>H*.06&&v<H*.92).length/W,sky:sky&&sky.sure>.3?Float32Array.from(sky.y,v=>v/H):null,busy:all}}

/* the pixels of one part of a picture, made small in steps so that nothing flickers. b: [x, y, w, h] in its own pixels */
function pixels(img,b,w,h){let s=img,[x,y,bw,bh]=b;const mk=(a,c)=>{const k=document.createElement('canvas');k.width=a;k.height=c;const g=k.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';return[k,g]};
 while(bw>w*2&&bh>h*2){const[k,g]=mk(Math.ceil(bw/2),Math.ceil(bh/2));g.drawImage(s,x,y,bw,bh,0,0,k.width,k.height);s=k;x=y=0;bw=k.width;bh=k.height}const[k,g]=mk(w,h);g.drawImage(s,x,y,bw,bh,0,0,w,h);return g.getImageData(0,0,w,h).data}
const size=i=>[i.naturalWidth||i.videoWidth||i.width,i.naturalHeight||i.videoHeight||i.height];
/* img: an <img>, a canvas or an ImageBitmap. The screen shows a photo at 16:10, so that is the part to look at. A wide photo is cut around
   its middle. A tall one is tried at five heights, and the cut with the best line, well inside the picture, wins. `cut` says which part: [x, y, w, h], 0 to 1 of the photo.
   Show the photo with that same cut, or the line will not sit on it: crop(img, cut) gives that part as a canvas */
const crop=(img,cut,w=1600)=>{const[a,b]=size(img),k=document.createElement('canvas');k.width=w;k.height=Math.round(w*cut[3]*b/(cut[2]*a));const g=k.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(img,cut[0]*a,cut[1]*b,cut[2]*a,cut[3]*b,0,0,k.width,k.height);return k};
function fromImage(img,ratio=1.6){const[w,h]=size(img),cw=Math.min(w,h*ratio),ch=cw/ratio,room=h-ch,tries=room>h*.12?[.06,.27,.5,.73,.94]:[.5];let best=null;
 for(const f of tries){const b=[(w-cw)/2,room*f,cw,ch],r=find(pixels(img,b,W,H));r.cut=[b[0]/w,b[1]/h,cw/w,ch/h];r.score*=(1-Math.abs(f-.42)*.35)*(.5+.5*r.inside);if(!best||r.score>best.score)best=r}return best}
return{find,fromImage,crop,pixels,size,lab,W,H}})();
if(typeof module!=='undefined')module.exports=Outline;
