/* FretCase, the paper: a cover, four story pages and a back, on one strip that folds into a small zine.
   A page is 614 by 384 dots, about 77 by 48 mm on a 57 mm thermal roll at 203 dots an inch.
   The line from the music runs through the four pages. You and the case walk on it, and the picture grows out of it. */
const Paper=(()=>{
const W=614,H=384,A=304,LEN=W*4,CW=LEN/Music.COLS,{clamp}=Music,SANS='Inter,system-ui,sans-serif',SERIF='Fraunces,Georgia,serif';
const END=16; // the road starts and stops this far from the first and last fold
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};

/* ---------- the line as a road, in dots along the four pages ---------- */
function road(line,mine){
 const n=line.length,idx=[];line.forEach((v,i)=>{if(v!=null)idx.push(i)});
 const y=line.map((v,i)=>{if(v!=null)return v;const a=idx.filter(j=>j<i).pop(),b=idx.find(j=>j>i);return a==null?(b==null?.6:line[b]):b==null?line[a]:line[a]+(line[b]-line[a])*(i-a)/(b-a)});
 const at=x=>{const c=clamp(x/CW-.5,0,n-1.001),i=Math.floor(c);return 160+120*(y[i]+(y[i+1]-y[i])*(c-i))};
 const kind=x=>{const i=clamp(Math.floor(x/CW),0,n-1);return line[i]==null?0:mine[i]?1:2}; // 0 no tune, 1 yours, 2 the case's
 const runs=[];for(let i=0;i<n;i++){const k=kind((i+.5)*CW),r=runs[runs.length-1];if(k&&r&&r.k===k&&r.j===i){r.j++;r.b=r.j*CW}else if(k)runs.push({k,j:i+1,a:i*CW,b:(i+1)*CW})}
 const path=(a,b,up=0,wob=0)=>{let d='';for(let x=a;;x=Math.min(b,x+6)){d+=(d?'L':'M')+x.toFixed(1)+' '+(at(x)+up+(wob?wob*Math.sin(x/8):0)).toFixed(1);if(x>=b)break}return d};
 const top=(x,r)=>{let m=1e9;for(let k=-r;k<=r;k+=4)m=Math.min(m,at(x+k));return m}; // the highest point under something r wide
 const dots=[];for(const r of runs)if(r.k===2){let g=18;for(let x=Math.max(END,r.a);x<=Math.min(LEN-END,r.b);x++){g+=Math.hypot(1,at(x)-at(x-1));if(g>=18){dots.push([x,at(x)]);g=0}}}
 return{at,kind,runs,dots,path,top}}

/* ---------- what came from the music: the line, the taps as beads on it, waves where the place was brushed forward ---------- */
const st=(c,w,x='')=>`fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}`;
function marks(rd,q,L,o={}){
 const all=!o.only,ink=o.ink;let s='';
 if((all||o.only==='signs')&&q.place.wash){const w=q.place.wash,m=Draw.MARK[q.place.kind],join=/water|train/.test(q.place.kind);let a=-1;for(let i=0;i<=w.length;i++){if(i<w.length&&w[i]){if(a<0)a=i}else if(a>=0){
  const x0=a*CW+4,x1=i*CW-4,n=Math.max(1,Math.floor((x1-x0)/m.step));let g='';for(const [row,off] of [[0,28],[1,49]])for(let k=0;k<n-(row&&!join?1:0);k++){const x=x0+(k+.5+(row&&!join?.5:0))*m.step+((x1-x0)-n*m.step)/2,t=Math.atan((rd.at(x+8)-rd.at(x-8))/16)*57.3;g+=`<path d="${m.d}" transform="translate(${x.toFixed(1)} ${(rd.at(x)+off).toFixed(1)}) rotate(${t.toFixed(1)})"/>`}
  s+=`<g ${st('#fff',10)}>${g}</g><g ${st(ink?'#111':'#4785AE',ink?3.2:3.8)}>${g}</g>`;a=-1}}}
 if(all)for(const r of [...rd.runs.filter(r=>r.k===1),0]){const d=r?rd.path(Math.max(END,r.a),Math.min(LEN-END,r.b)):rd.dots.map(a=>`M${a[0]} ${a[1].toFixed(1)}h.01`).join('');if(d)s+=`<path d="${d}" ${st('#fff',22)}/><path d="${d}" ${st('#23281C',14)}/><path d="${d}" ${st('#F5C94F',7.5)}/>`}
 if(all||o.only==='beads')for(const t of q.band.taps){const x=(t.s+.5)/L*LEN,y=rd.at(x),c=ink?'#111':'#23281C',f=ink?'#111':'#A4C06E';
  s+=t.z===2?`<circle cx="${x}" cy="${y}" r="15.5" fill="#fff"/><circle cx="${x}" cy="${y}" r="11" fill="${f}" stroke="${c}" stroke-width="3"/>`
   :t.z===1?`<circle cx="${x}" cy="${y}" r="15" fill="#fff"/><circle cx="${x}" cy="${y}" r="9.5" fill="#fff" stroke="${c}" stroke-width="${ink?5:8}"/>${ink?'':`<circle cx="${x}" cy="${y}" r="9.5" fill="none" stroke="${f}" stroke-width="4"/>`}`
   :(()=>{let d='';for(let k=0;k<7;k++){const a=(-180+k*30)/57.296;d+=`M${(x+13*Math.cos(a)).toFixed(1)} ${(y-9+13*Math.sin(a)).toFixed(1)}L${(x+24*Math.cos(a)).toFixed(1)} ${(y-9+24*Math.sin(a)).toFixed(1)}`}return`<path d="${d}" ${st('#fff',12)}/><path d="${d}" ${st(c,ink?4.5:7)}/>${ink?'':`<path d="${d}" ${st(f,3.6)}/>`}`})()}
 return s}

/* ---------- what the case adds on the line: the two of them, one thing, something in the sky, one scent ---------- */
const CSS='.hl *{stroke:#fff;stroke-width:18px}.hl [fill="#111"]{fill:#fff}',hl=g=>`<g class="hl">${g}</g>${g}`,ME=.9,TH=.72;
const move=(g,x,y,s=1,r=0,f=1)=>`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r.toFixed(1)}) scale(${(s*f).toFixed(3)} ${s.toFixed(3)})">${g}</g>`;
// how far a drawing reaches to each side of its own zero point
let ruler;const size=(k,g)=>{if(size[k])return size[k];if(!ruler){ruler=document.createElementNS('http://www.w3.org/2000/svg','svg');ruler.setAttribute('style','position:absolute;left:-99px;top:0;width:9px;height:9px;overflow:hidden;visibility:hidden');document.body.append(ruler)}ruler.innerHTML=`<g>${g}</g>`;const b=ruler.firstChild.getBBox();return size[k]={l:2-b.x,r:b.x+b.width+2,t:2-b.y,b:b.y+b.height+2}};
const row={train:()=>Draw.TRAIN,queue:()=>Draw.PEOPLE,rush:()=>Draw.RUSH,guards:()=>[Draw.THINGS.guard.g]},RS={train:.8,queue:.84,rush:.84,guards:.8};
const DOES=/shh|talk|cross|stop|point|clap|wave|shrug|think|wow|open|hold|proud|sneeze|shoes|sad/; // these are done to somebody
function place(rd,p,i){
 const Y=Draw.YOU[p.you],C=Draw.CASE[p.case],t=p.thing==='sign'?{...Draw.sign(p.sign),s:1.1}:Draw.THINGS[p.thing]||Draw.SKY[p.thing],key='t'+p.thing+(p.sign||''),hand=t&&C&&!t.long&&!t.wide&&/^(hold|open)$/.test(p.case),up=t&&t.sky&&!hand;
 const own=t&&!hand&&!up&&!t.wide,o=p.order.filter(k=>k==='you'?Y:k==='case'?C:own),it=k=>o.indexOf(k),both=Y&&C;
 // who looks where: at the thing, or at each other when one of them is up to something
 const face=k=>{const e=k==='you'?p.fy:p.fc,q=p[k];if(e)return e;if(/walk|run|carry/.test(q))return 1;const a=it(k),b=own?it('thing'):both&&(DOES.test(p.you)||DOES.test(p.case))?it(k==='you'?'case':'you'):-1;return b<0?1:b>a?1:-1};
 const say={you:Y&&{f:face('you'),s:ME,...size('y'+p.you,Y)},case:C&&{f:face('case'),s:ME,...size('c'+p.case,C)}};
 if(own){const n=t.n,z=t.long?{l:t.step*RS[p.thing]*n/2-4,r:t.step*RS[p.thing]*n/2-4,t:0,b:0,s:1}:{s:TH*(t.s||1),...size(key,t.g)},who=o.filter(k=>k!=='thing'),m=who.reduce((a,k)=>a+it(k),0)/(who.length||1);say.thing={...z,f:t.turn&&who.length&&it('thing')>m?-1:1}}
 const seat=p.thing==='seats'?26*.85:0,W1=o.map(k=>{const e=say[k];return[(e.f>0?e.l:e.r)*e.s,(e.f>0?e.r:e.l)*e.s]}),sum=W1.reduce((a,e)=>a+e[0]+e[1],0),free=p.scent&&p.scent!=='none'?500:570,gap=p.near?-9:o.length>1?clamp((free-sum)/(o.length-1),-14,o.length>2?30:46):0,full=sum+gap*(o.length-1);
 // the group stands in the middle, or a little beside it where the ground is flatter
 let best=0,bd=1e9;const xs=d=>{let x=307-full/2+d;return o.map((k,n)=>{x+=W1[n][0];const c=x;x+=W1[n][1]+gap;return c})},room=Math.max(0,(600-full)/2),far=free<570?room:Math.min(80,room);
 for(let d=-far;d<=far;d+=Math.max(4,far/12)){let c=Math.abs(d)*.25+(free<570?Math.max(0,92-(room+Math.abs(d)))*2:0);for(const x of xs(d)){const X=i*W+x;c+=Math.abs(rd.at(X+22)-rd.at(X-22))+(rd.kind(X)?0:40)}if(c<bd){bd=c;best=d}}
 const X=xs(best),R={boxes:[]},box=(x,y,e)=>R.boxes.push([x-(e.f>0?e.l:e.r)*e.s,y-e.t*e.s,x+(e.f>0?e.r:e.l)*e.s,y+Math.max(0,e.b)*e.s]);
 o.forEach((k,n)=>{const e=say[k],x=X[n],A0=i*W+x;if(k==='thing'&&t.long){R.thing={x,f:e.f,long:1};R.boxes.push([x-e.l,rd.top(A0,60)-150,x+e.r,rd.top(A0,60)]);return}
  const lift=k!=='thing'&&/sit|sleep|bare/.test(p[k])?seat:0,y=rd.top(A0,k==='thing'?16:12)-4-lift-(k==='thing'?Math.max(0,e.b-3)*e.s:0);e.s=Math.min(e.s,Math.max(.4,(y-7)/e.t));R[k]={x,y,f:e.f,s:e.s};box(x,y,e)});
 if(hand){const c=R.case,z=size(key,t.g),hold=p.case==='hold',by=c.y-(hold?113:64)*c.s,s=Math.min(TH*(t.s||1)*(hold?1.12:1.3),Math.max(.34,(by-7)/(z.t+z.b))),x=clamp(c.x+(hold?1:16)*c.f,z.l*s+8,W-z.r*s-8);R.thing={x,y:by-z.b*s,f:1,s,hand:1};box(x,R.thing.y,{...z,f:1,s})}
 // the sky keeps clear of the heads
 const sky=up?p.thing:p.sky,k=Draw.SKY[sky];if(k&&!k.wide){const z=size('t'+sky,k.g),s=TH*1.06*(k.s||1);let b=-1;for(let x=z.l*s+16;x<=W-z.r*s-16;x+=14){let d=1e9;for(const q of R.boxes){const dx=Math.max(q[0]-(x+z.r*s),(x-z.l*s)-q[2],0),dy=Math.max(q[1]-(k.sky+z.b*s),0);d=Math.min(d,dx+dy*1.2)}d-=Math.abs(x-307)*.03;if(d>b){b=d;R.sky={n:sky,x,y:Math.max(k.sky,z.t*s+8),s}}}if(R.sky)R.boxes.push([R.sky.x-z.l*s,R.sky.y-z.t*s,R.sky.x+z.r*s,R.sky.y+z.b*s])}else if(k)R.sky={n:sky,wide:1};
 // the scent rises where nobody stands
 let sb=-1;for(let x=44;x<=570;x+=13){let d=90;for(const q of R.boxes)if(q[3]>rd.at(i*W+x)-120)d=Math.min(d,Math.max(q[0]-x,x-q[2],0));d-=Math.max(0,60-Math.min(x,W-x))*.5;if(d>sb+2){sb=d;R.s=x}}
 R.up=/seats|crowd/.test(p.thing)?64:0;
 return R}
const one=(rd,p,i,pl,k)=>{const e=pl[k];return e?move(hl((k==='you'?Draw.YOU:Draw.CASE)[p[k]]),i*W+e.x,e.y,e.s,0,e.f):''};
const figure=(rd,p,i,pl)=>one(rd,p,i,pl,'you')+one(rd,p,i,pl,'case');
/* front: only what is held up or comes out of the case; otherwise everything behind the two of them */
function thing(rd,p,i,pl,front){
 const T=pl.thing,t=p.thing==='sign'?Draw.sign(p.sign):Draw.THINGS[p.thing]||Draw.SKY[p.thing];
 if(front)return T&&T.hand?move(hl(t.g),i*W+T.x,T.y,T.s,0,1):'';
 let g='';if(pl.sky){const n=pl.sky.n,k=Draw.SKY[n];
  if(k.wide){let d='';const r=Draw.seeded(5+i),top=(x,y)=>pl.boxes.some(b=>x>b[0]-8&&x<b[2]+8&&y>b[1]-14);for(let q=0;q<(n==='rain'?78:64);q++){const x=14+r()*590,y=8+r()*250;if(y<rd.top(i*W+x,12)-30&&!top(x,y))d+=n==='rain'?`M${(i*W+x).toFixed(0)} ${y.toFixed(0)}l-6 19`:`M${(i*W+x).toFixed(0)} ${y.toFixed(0)}h.1`}g+=n==='rain'?`<path d="${d}" ${st('#fff',9)}/><path d="${d}" ${st('#111',3)}/>`:`<path d="${d}" ${st('#111',11)}/><path d="${d}" ${st('#fff',6)}/>`}
  else g+=move(hl(k.g),i*W+pl.sky.x,pl.sky.y,pl.sky.s)}
 if(!t||T&&T.hand)return g;
 if(p.thing==='crowd')return g+hl(Draw.CROWD.map((c,k)=>{const x=i*W+22+k*38;return move(c,x,rd.top(x,8)-36-(k*7%3)*6,.84)}).join(''));
 if(p.thing==='seats')return g+hl(Array.from({length:10},(_,k)=>{const x=i*W+32+k*61;return move(Draw.SEAT,x,rd.top(x,16)-4,.85)}).join(''));
 if(T&&T.long){const a=row[p.thing](),s=RS[p.thing];return g+hl(Array.from({length:t.n},(_,k)=>{const x=i*W+T.x+(k-(t.n-1)/2)*t.step*s*T.f,sl=p.thing==='train'?clamp(Math.atan((rd.top(x+34,14)-rd.top(x-34,14))/68)*57.3,-24,24):0;return move(a[k%a.length],x,rd.top(x,p.thing==='train'?36:12)-(p.thing==='train'?34*s+4:4),s,sl,p.thing==='train'?1:T.f)}).join(''))}
 return T?g+move(hl(t.g),i*W+T.x,T.y,T.s,0,T.f):g}
function wisps(rd,i,pl,c,n=4,ink){const X=i*W+pl.s;let s='';for(let k=0;k<n;k++){const x=X-25+k*17,d=`M${x} ${(rd.top(X,24)-14-(pl.up||0)-(k%2)*5).toFixed(1)}q-9 -11 0 -22t0 -22t0 -20`;s+=`<path d="${d}" ${st('#fff',13)}/>`+(ink?`<path d="${d}" ${st('#111',4)}/>`:`<path d="${d}" ${st('#23281C',7.5)}/><path d="${d}" ${st(c,4.5)}/>`)}return s}

/* ---------- the words under the picture ---------- */
const rule=canvas(8,8).getContext('2d'),width=(t,f)=>{rule.font=f;return rule.measureText(t).width};
function fit(text,name){
 const max=556,room=name?width(name,`600 17px ${SANS}`)+60:0,F=z=>`500 ${z}px ${SERIF}`,W2=text.split(' ');if(!text)return{lines:[''],z:28};
 for(let z=33;z>=26;z--)if(width(text,F(z))<=max-room)return{lines:[text],z};
 for(let z=28;z>=14;z--){let b=null;for(let k=1;k<W2.length;k++){const l=[W2.slice(0,k).join(' '),W2.slice(k).join(' ')],u=width(l[0],F(z)),v=width(l[1],F(z)),m=Math.max(u,v)-(/[.,!?]$/.test(l[0])&&k>1&&W2.length-k>1?70:0);if(u+room<=max&&v<=max&&(!b||m<b.m-1))b={m,l}}if(b)return{lines:b.l,z}}
 return{lines:[text],z:18}}
// the scent, named at the right end of the words, with its little sign
function scent(g,name,y0){g.font=`600 17px ${SANS}`;g.fillStyle='#111';g.textAlign='right';g.fillText(name,W-26,y0);g.textAlign='left';const x=W-26-g.measureText(name).width-28;g.strokeStyle='#111';g.lineWidth=2.6;g.lineCap='round';for(let k=0;k<3;k++){g.beginPath();for(let y=0;y<=16;y++)g.lineTo(x+k*7+2.6*Math.sin(y/2.9),y0-y);g.stroke()}}
function para(g,text,x,y,max,f,lh,k){g.font=f;let l='';for(const w of text.split(' ')){const n=l?l+' '+w:w;if(g.measureText(n).width>max&&l){g.fillText(l,x,y);y+=lh;l=w}else l=n}g.fillText(l,x,y);return y+lh}

/* ---------- the picture grows out of the line ----------
   For every dot of the drawing: when it arrives. 1 is first, 254 last, 255 never. What the See slider lets through is ink. */
function grow(rank,rd,i,boxes=[]){
 const w=1228,h=608,cw=155,ch=77,D=new Float32Array(cw*ch).fill(1e4),t=new Uint8Array(w*h);
 for(let c=0;c<cw;c++){const a=rd.at(i*W+c*4-2)/4,b=rd.at(i*W+c*4+2)/4,lo=Math.floor(Math.min(a,b)),hi=Math.ceil(Math.max(a,b));for(let r=Math.max(0,lo);r<=Math.min(ch-1,hi);r++)D[r*cw+c]=0}
 for(let r=0;r<ch;r++)for(let c=0;c<cw;c++){const k=r*cw+c;let v=D[k];if(c)v=Math.min(v,D[k-1]+1);if(r){v=Math.min(v,D[k-cw]+1);if(c)v=Math.min(v,D[k-cw-1]+1.41);if(c<cw-1)v=Math.min(v,D[k-cw+1]+1.41)}D[k]=v}
 for(let r=ch-1;r>=0;r--)for(let c=cw-1;c>=0;c--){const k=r*cw+c;let v=D[k];if(c<cw-1)v=Math.min(v,D[k+1]+1);if(r<ch-1){v=Math.min(v,D[k+cw]+1);if(c<cw-1)v=Math.min(v,D[k+cw+1]+1.41);if(c)v=Math.min(v,D[k+cw-1]+1.41)}D[k]=v}
 const rnd=Draw.seeded(91+i*17),nw=24,nh=14,N=Float32Array.from({length:nw*nh},()=>rnd()*2-1),noise=(x,y)=>{const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b,k=b*nw+a;return(N[k]*(1-u)+N[k+1]*u)*(1-v)+(N[k+nw]*(1-u)+N[k+nw+1]*u)*v};
 for(let r=0;r<ch;r++)for(let c=0;c<cw;c++){const x=c*4,y=r*4,e=Math.max(clamp(1-Math.min(x,W-x)/66,0,1),clamp(1-y/44,0,1),clamp(1-(A-y)/44,0,1));D[r*cw+c]=.03+.60*Math.min(1.1,D[r*cw+c]*4/235)+.36*e*e+.085*noise(x/28,y/28);
  for(const b of boxes){const u=Math.hypot(Math.max(b[0]-x,x-b[2],0),Math.max(b[1]-y,y-b[3],0));if(u<30)D[r*cw+c]+=.42*(1-u/30)}}
 for(let y=0;y<h;y++){const fy=y/8,r=Math.min(ch-2,fy|0),v=fy-r;for(let x=0;x<w;x++){const k=y*w+x,q=rank[k];if(q>=250||x<14||x>=w-14){t[k]=255;continue}const fx=x/8,c=Math.min(cw-2,fx|0),u=fx-c,m=r*cw+c;
  const d=(D[m]*(1-u)+D[m+1]*u)*(1-v)+(D[m+cw]*(1-u)+D[m+cw+1]*u)*v+q*.00074;t[k]=d>=.99?254:d<=.004?1:d*255|0}}
 const o=new Uint8Array(W*A);for(let y=0;y<A;y++)for(let x=0;x<W;x++){const k=y*2*w+x*2,a=t[k],b=t[k+1],c=t[k+w],d=t[k+w+1],n=(a<255)+(b<255)+(c<255)+(d<255);o[y*W+x]=n>=2?Math.min(a,b,c,d):255}
 return{big:t,dots:o}}
const reach=v=>v<=0?0:1+253*Math.pow(v,1.35); // an even push of the slider looks like an even step in the drawing
function inkIn(g,im,t,v,rgb=0xff0f1816){const b=new Uint32Array(im.data.buffer),k=reach(v);for(let i=0;i<b.length;i++)b[i]=t[i]<=k?rgb:0;g.putImageData(im,0,0)}

/* ---------- cover and back ---------- */
const fonts=()=>Promise.all(['500 28px Fraunces','600 40px Fraunces','italic 500 24px Fraunces','600 17px Inter','500 16px Inter'].map(f=>document.fonts.load(f).catch(()=>0)));
function cover(k,o){ // the photo as it was, with the line as it was drawn
 const c=canvas(W,H),g=c.getContext('2d',{willReadFrequently:true}),M=14,pw=W-2*M,ph=H-2*M,sy=o.photo.height*(1-(ph/pw)*(o.photo.width/o.photo.height))/2;g.fillStyle='#fff';g.fillRect(0,0,W,H);g.drawImage(o.photo,0,sy,o.photo.width,o.photo.height-2*sy,M,M,pw,ph);const im=g.getImageData(0,0,W,H),d=im.data,v=new Float32Array(W*H);for(let i=0;i<v.length;i++)v[i]=.3*d[i*4]+.59*d[i*4+1]+.11*d[i*4+2];
 const s=Float32Array.from(v).sort(),lo=s[s.length*.02|0],hi=s[s.length*.86|0];for(let i=0;i<v.length;i++)v[i]=255*Math.pow(clamp((v[i]-lo)/(hi-lo||1),0,1),.66);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,p=v[i]<128?0:255,e=(v[i]-p)/8;d[i*4]=d[i*4+1]=d[i*4+2]=p;d[i*4+3]=255;if(x<W-1)v[i+1]+=e;if(x<W-2)v[i+2]+=e;if(y<H-1){if(x)v[i+W-1]+=e;v[i+W]+=e;if(x<W-1)v[i+W+1]+=e}if(y<H-2)v[i+2*W]+=e}
 g.putImageData(im,0,0);const out=canvas(W*k,H*k),q=out.getContext('2d',{willReadFrequently:true});q.imageSmoothingEnabled=false;q.drawImage(c,0,0,W*k,H*k);q.scale(k,k);q.lineCap=q.lineJoin='round';q.save();q.beginPath();q.rect(M,M,pw,ph);q.clip();q.translate(M,M-sy*ph/(o.photo.height-2*sy));q.scale(pw/W,pw/W);
 const n=o.line.length;for(const [col,lw] of [['#fff',19],['#111',9]]){q.strokeStyle=col;let on=0;for(let i=0;i<=n;i++){const y=o.line[i],m=o.mine[i];if(on&&(y==null||on!==(m?1:2))){q.stroke();on=0}if(y!=null&&i<n){if(!on){on=m?1:2;q.beginPath();q.setLineDash(on===2?[.1,18]:[]);q.lineWidth=lw;q.moveTo((i?i:-.6)*W/n,(i?(y+(o.line[i-1]??y))/2:y)*H)}q.lineTo((i+.5)*W/n,y*H);if(i===n-1)q.lineTo(W+6,y*H)}}if(on)q.stroke()}
 q.restore();q.setLineDash([]);let z=42;while(z>24&&width(o.title,`600 ${z}px ${SERIF}`)>500)z--;const w=Math.max(width(o.title,`600 ${z}px ${SERIF}`),width(o.sub,`600 18px ${SANS}`))+34,h=z+50;
 q.fillStyle='#fff';q.fillRect(0,H-M-h,w+M-2,h+M);q.fillStyle='#111';q.textBaseline='alphabetic';q.font=`600 ${z}px ${SERIF}`;q.fillText(o.title,24,H-M-h+z+5);q.font=`600 18px ${SANS}`;q.fillText(o.sub,25,H-M-13);return out} // the title sits in a corner cut out of the photo
const QR='1fdc887f 1044d341 174b865d 1745b95d 1748575d 10465c41 1fd5557f 108500 1b4d7941 5aef7be 1266b894 12bf094b 1d49376d 30ab47d af93635 689265c 25ac322 1d942b12 18dbe645 1b95f795 1b7159f5 1b2515 1fc62b58 104d1b1a 175a33fb 175a6627 1744b7b3 10594255 1fdd83b0'.split(' ').map(x=>parseInt(x,16));
function back(k,o){
 const c=canvas(W*k,H*k),g=c.getContext('2d',{willReadFrequently:true});g.scale(k,k);g.fillStyle='#fff';g.fillRect(0,0,W,H);g.fillStyle='#111';const S=t=>`600 17px ${SANS}`;let y=44;
 g.font=S();g.fillText('You said',30,y);y=para(g,o.said,30,y+31,372,`500 25px ${SERIF}`,30);y+=9;g.font=S();g.fillText('The case heard',30,y);y=para(g,o.felt,30,y+31,372,`500 25px ${SERIF}`,30);
 // how to read the marks
 const L=[];if(o.line.some((v,i)=>v!=null&&o.mine[i]))L.push(['line','your tune']);if(o.line.some((v,i)=>v!=null&&!o.mine[i]))L.push(['dots','the photo\'s line']);if(o.taps)L.push(['bead','your taps']);if(o.wash)L.push(['sign',o.short]);let x=30;const Y=H-64;g.lineCap='round';for(const [m,t] of L){g.lineWidth=m==='sign'?3.2:9;g.beginPath();if(m==='sign'){const s=Draw.MARK[o.kind],n=s.step<20?3:1;g.save();g.translate(x+17,Y-6);for(let k=0;k<n;k++){g.save();g.translate((k-(n-1)/2)*s.step*.8,0);g.stroke(new Path2D(s.d));g.restore()}g.restore()}else if(m==='dots'){for(const u of [4,19,34]){g.moveTo(x+u,Y-6);g.lineTo(x+u+.1,Y-6)}g.stroke()}else if(m==='bead'){g.arc(x+11,Y-6,10,0,7);g.fill()}else{for(let i=0;i<=34;i+=2)g.lineTo(x+i,Y-6+5*Math.sin(i/11+3));g.stroke()}x+=m==='bead'?30:44;g.font=S();g.fillText(t,x,Y);x+=g.measureText(t).width+22}
 g.font=`500 16px ${SANS}`;g.fillText('Music by',30,H-26);const m=36+g.measureText('Music by').width;g.fillRect(m,H-24,150,2);g.fillText('Story, drawings and scent by the case.',m+162,H-26);
 const u=5,q=W-30-29*u;for(let r=0;r<29;r++)for(let i=0;i<29;i++)if(QR[r]>>(28-i)&1)g.fillRect(q+i*u,40+r*u,u,u);g.font=S();g.textAlign='center';g.fillText('Hear it again',q+14.5*u,40+29*u+27);g.font=`500 16px ${SANS}`;g.fillText(o.sub,q+14.5*u,40+29*u+50);g.textAlign='left';return c}

/* ---------- the printer: one column of dots at a time, with whatever the sliders say at that moment ---------- */
const bits=im=>{const a=im.data,o=new Uint8Array(a.length/4);for(let i=0;i<o.length;i++){const k=i*4,al=a[k+3];o[i]=al<120?0:a[k]*al+255*(255-al)<255*132?2:1}return o};
async function raster(inner,x,h=A){if(!inner)return null;const im=new Image();im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${h}" viewBox="${x} 0 ${W} ${h}"><style>${CSS}</style>${inner}</svg>`);await im.decode();const c=canvas(W,h),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,W,h);return bits(g.getImageData(0,0,W,h))}
async function press(o){
 const {rd,q,L,panels,places,scents}=o,cv=canvas(W*6,H),g=cv.getContext('2d'),flat=c=>bits(c.getContext('2d').getImageData(0,0,W,H)),ends=[flat(o.cover),flat(o.back)],pg=[];
 for(let i=0;i<4;i++){const p=panels[i],pl=places[i],c=canvas(W,H),t=c.getContext('2d',{willReadFrequently:true}),k=scents[i],f=fit(p.line,k&&k.name),lh=f.z*1.2;t.fillStyle='#111';t.font=`500 ${f.z}px ${SERIF}`;f.lines.forEach((l,k)=>t.fillText(l,28,A+42-(f.lines.length-1)*lh/2+k*lh+f.z*.3));
  const l=canvas(W,H),lt=l.getContext('2d',{willReadFrequently:true});if(k)scent(lt,k.name,A+40-(f.lines.length-1)*lh/2+f.z*.3)
  pg.push({t:o.grown[i].dots,cap:bits(t.getImageData(0,0,W,H)),lab:bits(lt.getImageData(0,0,W,H)),wave:await raster(marks(rd,q,L,{ink:1,only:'signs'}),i*W),bead:await raster(marks(rd,q,L,{ink:1,only:'beads'}),i*W),fig:await raster(figure(rd,p,i,pl),i*W),thg:await raster(thing(rd,p,i,pl),i*W),frt:await raster(thing(rd,p,i,pl,1),i*W),wsp:k?await raster(wisps(rd,i,pl,'#111',4,1),i*W):null,s:pl.s});const m=pg[i];for(const [a,b] of [['fig','f0'],['thg','t0'],['frt','r0']]){m[b]=1e9;if(m[a])for(let k=0;k<m[a].length;k++)if(m[a][k]&&k%W<m[b])m[b]=k%W}}
 let px=0;const B=0xff000000,F=0xffffffff;
 function to(x,see,hear,smell){x=Math.min(W*6,Math.floor(x));const n=x-px;if(n<=0)return;const im=g.createImageData(n,H),b=new Uint32Array(im.data.buffer).fill(F),k=reach(see);
  for(let j=0;j<n;j++){const X=px+j,p=X/W|0,cx=X%W,set=(y,v)=>{if(y>=0&&y<H)b[y*n+j]=v},lay=(a,r=A)=>{if(a)for(let y=0;y<r;y++){const v=a[y*W+cx];if(v)b[y*n+j]=v===2?B:F}};
   if(p===0||p===5){lay(ends[p?1:0],H)}
   else{const m=pg[p-1],lx=X-W;for(let y=0;y<A;y++)if(m.t[y*W+cx]<=k)b[y*n+j]=B;
    lay(m.wave);const off=Math.max(0,END-lx,lx-(LEN-END)),kd=off>7?0:rd.kind(lx),h0=(5+9*hear)/2,half=off>=h0?0:Math.sqrt(h0*h0-off*off);
    if(kd===1&&half){const a=rd.at(lx-.6),c=rd.at(lx+.6),lo=Math.min(a,c)-half,hi=Math.max(a,c)+half;for(let y=Math.floor(lo-5);y<=hi+5;y++)set(y,F);for(let y=Math.round(lo);y<=hi;y++)set(y,B)}
    const r=h0+1,near=rd.dots.filter(a=>Math.abs(a[0]-lx)<=r+4);for(const e of [4,0])for(const a of near){const dx=lx-a[0],z=r+e;if(Math.abs(dx)<=z){const h=Math.sqrt(z*z-dx*dx);for(let y=Math.round(a[1]-h);y<=a[1]+h;y++)set(y,e?F:B)}}
    lay(m.bead);if(m.wsp&&smell>.02){const z=Math.floor((cx-(m.s-25)+9)/17);if(smell*4>clamp(z,0,3))lay(m.wsp);lay(m.lab,H)}
    if(cx===m.t0)m.t1=see>.12;if(cx===m.f0)m.f1=see>.04;if(cx===m.r0)m.r1=see>.12;if(m.t1)lay(m.thg);if(m.f1)lay(m.fig);if(m.r1)lay(m.frt); // whole, or not at all
    lay(m.cap,H)}
   if(X&&p<6&&cx<2){for(let y=0;y<9;y++){set(y,B);set(H-1-y,B)}}}
  g.putImageData(im,px,0);px=x}
 return{cv,to,get x(){return px}}}
/* the picture a thermal printer takes: 384 dots wide, the cover first */
const turned=cv=>{const c=canvas(H,cv.width),g=c.getContext('2d');g.translate(H,0);g.rotate(Math.PI/2);g.drawImage(cv,0,0);return c};
return{W,H,A,LEN,CSS,ME,road,marks,place,figure,thing,wisps,fit,grow,inkIn,fonts,cover,back,press,turned,hl,canvas}})();
