/* FretCase, the page: state, the case's controls, the three parts. */
{
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)], {clamp,PIECES,LEADS,WAYS,SOUNDS,COLS}=Music, STOPS=TRIP.stops, ABC='abc';
const tellAll=(k,...d)=>window.CASE_ON&&window.CASE_ON(k,...d);
// the finger, as a part of an element's width and height. The page stands in a tilted plane, so the 3D side works out the place on it
const where=(e,el)=>{if(e.at)return e.at;const [x,y]=window.CASE_AT(e.clientX,e.clientY);let l=0,t=0;for(let n=el;n&&n.id!=='app';n=n.offsetParent){l+=n.offsetLeft+(n===el?0:n.clientLeft);t+=n.offsetTop+(n===el?0:n.clientTop)}return[(x-l)/el.offsetWidth,(y-t)/el.offsetHeight]};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const LET=['S','M','K','B'], OWN=4, GR=['tune','band','place'], KC=['var(--k0)','var(--k1)','var(--k2)'];
// every slider: name, what pushing up gives, what pulling down gives
const DIALS={look:[['Speed','fast','slow'],['Players','all','one'],['Place','loud','quiet']],
 tune:[['Notes','many','few'],['Height','high','low'],['Length','long','short']],
 band:[['Players','all','one'],['Busy','busy','calm'],['Speed','fast','slow']],
 place:[['Level','loud','quiet'],['Light','bright','dark'],['Space','far','near']],
 tell:[['Smell','strong','none'],['Hear','loud','quiet'],['See','full page','line only']]};
const GN={tune:['Tune','Draw on the photo'],band:['Band','Tap on the photo'],place:['Place','Brush over the photo']};
const LOOK=[['band','c'],['band','a'],['place','a']]; // the three sliders of the first page are three of the nine in Music

/* ---------- state ---------- */
// every photo has music of its own. all: one record for each photo of each stop, s: the photo that is in view at each stop. piece: which of the twelve bands
const record=(t,k)=>{const b=t.shots[k].band;return{shot:k,pts:t.shots[k].line,piece:b.piece,say:Math.min(k,t.said.length-1),off:{},turn:0,
 tune:{...b.tune,own:null,my:0,only:0},band:{key:0,style:0,taps:[],...b.band},place:{...b.place,wash:null},story:null}};
const fresh=()=>{const all=STOPS.map(t=>{const l=t.shots.map((_,k)=>record(t,k));l.forEach(relay);return l});return{v:9,step:'look',p:0,hand:'tune',out:{a:65,b:80,c:78},all,s:all.map(l=>l[0])}};
let S=fresh();
const cur=()=>S.s[S.p], stop=()=>STOPS[S.p], ctx=()=>S.step==='make'?S.hand:S.step, pc=()=>cur().piece, PC=()=>PIECES[cur().piece];
function caseLine(q=cur()){return Music.colsFromPoints(q.pts)} // the edge in the photo
function relay(q){const t=q.tune,c=caseLine(q),o=t.my?t.own:null;t.line=c.map((y,i)=>o&&o[i]!=null?o[i]:o&&t.only?null:y);t.mine=c.map((y,i)=>o&&o[i]!=null?1:0)}
const get=(c,i)=>c==='look'?cur()[LOOK[i][0]][LOOK[i][1]]:c==='tell'?S.out[ABC[i]]:cur()[c][ABC[i]];
function set(c,i,v){v=clamp(Math.round(v),0,100);tellAll('set',i,v);const q=cur();
 if(c==='tell')S.out[ABC[i]]=v;else{const [g,k]=c==='look'?LOOK[i]:[c,ABC[i]];q[g][k]=v;if(g==='band'&&k==='a')for(const n of ['ch','bs','bt','st'])delete q.off[n];if(g==='place'&&k==='a')delete q.off.place}
 changed()}
// one step back, one step forward: the big knob in Music
const HS=new WeakMap(),past=()=>{const q=cur();let h=HS.get(q);if(!h)HS.set(q,h={l:[],i:-1});return h};
const snap=()=>{const {off,tune,band,place}=cur(),{line,mine,...t}=tune;return JSON.stringify({off,tune:t,band,place})};
function commit(){const h=past(),s=snap();if(h.l[h.i]===s)return;h.l=h.l.slice(Math.max(0,h.i-60),h.i+1);h.l.push(s);h.i=h.l.length-1;tools()}
function travel(d){const h=past(),i=h.i+d;if(i<0||i>=h.l.length)return toast(d<0?'That is where you started':'That is the newest');h.i=i;Object.assign(cur(),JSON.parse(h.l[i]));relay(cur());changed();paint();toast(d<0?'One step back':'One step forward')}
const tools=()=>{const h=past(),m=S.step==='make';$('#undo').hidden=$('#redo').hidden=!m;$('#undo').disabled=h.i<=0;$('#redo').disabled=h.i>=h.l.length-1};
let tt;const toast=t=>{const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),1500)};

/* ---------- sound ---------- */
let ac,M,ok={},drawing=null,brush=null,solo=null;
const need=p=>{const q=S.s[p],P=PIECES[q.piece];return[...new Set([q.tune.by,P.chords[0],P.bass[0],P.extra[0],'p_'+q.place.kind])]}, ready=p=>!!M&&need(p).every(n=>ok[n]);
const file=async n=>{const r=await fetch(n+'.mp3');if(!r.ok)throw 0;return r.arrayBuffer()};
const grab=async l=>{await Promise.all(l.filter(n=>!ok[n]).map(async n=>{try{await M.load([n],file);ok[n]=1}catch(e){console.warn('sample missing',n)}}));paintPlay()};
function wake(){
 if(ac){if(ac.state!=='running'&&!T.held)ac.resume();return false}
 try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
 ac=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});ac.resume();M=Music.make(ac,ac.destination);
 grab(need(S.p)).then(()=>{mix();return grab([...Object.keys(SOUNDS).map(k=>'p_'+k),...Object.keys(Music.SETS)])}).then(()=>mix());return true}
const T={on:false,g:0,next:0,pass:0,marks:[],log:[],mode:'loop',held:false};
const SCALE=[{ch:.75,bs:.25,bt:.2,st:.6,place:1.25},{},{ch:.55,bs:.7,bt:.35,st:1.15,place:1.35},{tune:1.05,ch:1.05,st:1.1}];
const mix=quick=>{if(!M)return;const t=S.step==='tell';M.mix(pc(),cur(),{quick,solo:S.step==='make'?solo:null,hush:!!drawing,scale:T.mode==='tell'?SCALE[clamp(now().pass,0,3)]:T.mode==='print'?SCALE[3]:null,vol:t?Math.pow(S.out.b/80,1.4):S.step==='look'?.85:1})};
let nk='',nv=[];const notes=()=>{const q=cur(),k=S.p+'.'+q.shot+'|'+q.piece+'|'+q.band.style+'|'+q.tune.a+'|'+q.tune.b+'|'+(q.place.b<42)+'|'+q.tune.line.map(y=>y==null?'':Math.round(y*40)).join();if(k!==nk){nk=k;nv=Music.melody(q.piece,q)}return nv};
function start(g=0,mode='loop'){if(!M)return;free();M.cut();T.g=g;T.pass=0;T.mode=mode;T.on=true;T.next=ac.currentTime+.09;T.marks=[];T.log=[];mix(true);paintPlay()}
/* the play key. While it holds, the sound's own clock stands still, and with it everything that goes by the music. vt is the clock of
   the rest of the story: the two of them walking, the drawing, the paper. It stops too, and so does the scent */
let vt=0;
const free=()=>{if(!T.held)return;T.held=false;T.anew=false;clearTimeout(T.z);ac.resume();M.hold(false)};
const pause=()=>{if(!M||T.held)return;T.held=true;M.hold(true);clearTimeout(T.z);T.z=setTimeout(()=>T.held&&ac.suspend(),100);air(true);hw.forEach(h=>h&&(h.p=h.v));paintPlay()};
const resume=()=>{if(!M||!T.held)return;if(T.anew)start(0);else{free();air(false)}paintPlay()};
const running=()=>T.on||S.step==='tell'&&Tell.state==='print';
const heard=()=>{if(!M)return;if(T.held)resume();else if(!T.on)start(0)}; // a change of the sound has to be heard, so it goes on by itself
function toggle(){tellAll('toggle');const first=wake();if(first)start(0);else if(T.held)resume();else if(running())pause();else if(S.step==='tell'&&Tell.state==='done')perform();else start(0);
 const f=$('#flash');f.innerHTML=T.held?MARK.pause:MARK.play;f.classList.remove('on');void f.offsetWidth;f.classList.add('on')}
const lat=()=>ac?(ac.outputLatency||ac.baseLatency||0):0;
const now=()=>{if(!ac||!T.marks.length)return{g:T.g,pass:T.pass};const ct=ac.currentTime-lat();while(T.marks.length>1&&T.marks[1].t<=ct)T.marks.shift();const m=T.marks[0];return{g:m.g+clamp((ct-m.t)/m.dt,0,.999),pass:m.pass}};
setInterval(()=>{
 if(!T.on||T.held||!ready(S.p))return;const q=cur(),P=PC();if(T.next<ac.currentTime)T.next=ac.currentTime+.03;
 while(T.next<ac.currentTime+(T.mode==='tell'||T.mode==='print'?.4:.12)){ // while the case tells and prints nothing is played by hand, so it may look further ahead
  if(T.g>=P.L){T.g=0;T.pass++;
   if(T.mode==='print'){T.on=false;M.ending(q.piece,q,T.next);T.log.push({t:T.next,k:'end'});return}
   if(T.mode==='hear'&&Tell.story){T.mode='tell';T.pass=0;T.log.push({t:T.next,k:'begin'})}}
  const dt=60/Music.bpmOf(q.piece,q)/4,mode=T.mode,pass=T.pass;T.marks.push({t:T.next,g:T.g,dt,pass});
  M.step(q.piece,q,T.g,T.next,dt,drawing?[]:notes(),{pass,fill:pass%2===1,star:mode==='tell'&&pass<4?pass:null,flat:S.step==='look',brush:!!brush,fx:e=>T.log.push({...e,pass,mode})});
  T.next+=dt;T.g++}},25);

/* ---------- a photo of one's own ----------
   The way every photo goes in the real case: outline.js finds the line in it, band.js chooses who plays, ink.js draws the five pictures for the joke.
   All of it happens here, in the browser. The photo is not sent anywhere */
async function own(file){
 const u=URL.createObjectURL(file),im=new Image();im.src=u;try{await im.decode()}catch(e){URL.revokeObjectURL(u);throw e}
 const found=Outline.fromImage(im),[w,h]=Outline.size(im),c=found.cut,cv=Paper.canvas(1200,750),g=cv.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(im,c[0]*w,c[1]*h,c[2]*w,c[3]*h,0,0,1200,750);
 const wide=l=>l.reduce((s,q,i)=>s+(i&&q&&l[i-1]?q[0]-l[i-1][0]:0),0),line=wide(found.line)>.5?found.line:([...found.others.map(o=>o.line)].find(l=>wide(l)>.5)||found.line);
 const band=Band.fromPhoto(im,{found}),src=URL.createObjectURL(await new Promise(r=>cv.toBlob(r,'image/jpeg',.9))),was=STOPS[OWN];
 const t={id:'own',name:'Your photo',time:'',sound:band.place.kind,look:'a photo of their own',said:['I nearly walked past this.','I took far too many pictures of it.','It looked bigger when I was there.'],shots:[{src,line,band}],views:{},art:{}};
 t.ready=Ink.fromPhoto(im,{found,each:r=>{t.views[r.name]=r.about;t.art[r.name]=r.data}}).catch(e=>console.warn('drawing',e)).finally(()=>URL.revokeObjectURL(u));
 const q=record(t,0);relay(q);STOPS[OWN]=t;S.all[OWN]=[q];S.s[OWN]=q;own.at=OWN;if(was)setTimeout(()=>URL.revokeObjectURL(was.shots[0].src),4000);if(S.p===OWN){Tell.job++;paint()}return{at:OWN,src}}
own.at=null;

/* ---------- drawing helpers ---------- */
const runs=(a,f)=>{const o=[];let r=null;for(let i=0;i<COLS;i++){if(f(a[i],i)){if(!r)o.push(r=[]);r.push(i)}else r=null}return o};
const lineD=(cols,w,h,f=y=>y!=null,a=0,b=COLS)=>runs(cols,(y,i)=>i>=a&&i<b&&f(y,i)).map(r=>{const q=r.map(i=>[((i+.5-a)/(b-a)*w),cols[i]*h]);if(q.length<2)q.push([q[0][0]+w*.004,q[0][1]]);q[0][0]-=.5/(b-a)*w;q[q.length-1][0]+=.5/(b-a)*w;let d=`M${q[0][0].toFixed(1)} ${q[0][1].toFixed(1)}`;for(let i=1;i<q.length;i++){const m=[(q[i-1][0]+q[i][0])/2,(q[i-1][1]+q[i][1])/2];d+=`Q${q[i-1][0].toFixed(1)} ${q[i-1][1].toFixed(1)} ${m[0].toFixed(1)} ${m[1].toFixed(1)}`}return d+`L${q[q.length-1][0].toFixed(1)} ${q[q.length-1][1].toFixed(1)}`}).join('');
const NS='vector-effect="non-scaling-stroke" fill="none" stroke-linecap="round" stroke-linejoin="round"';

/* ---------- part 1: look back ---------- */
let wl={d:0,to:0},stops=[];
function buildMap(){const m=$('#map'),r={width:m.parentNode.clientWidth,height:m.parentNode.clientHeight};if(!r.width)return;const u=1/Math.min(r.width/1880,r.height/1330);m.setAttribute('viewBox','-60 -120 1880 1330');
 m.innerHTML=`${WalkMap.ground()}<path id="rt0" d="${WalkMap.path(WalkMap.ROUTE)}" fill="none" stroke="#fff" stroke-width="${11*u}" stroke-linecap="round"/><path d="${WalkMap.path(WalkMap.ROUTE)}" fill="none" stroke="#C9552B" stroke-width="${4*u}" stroke-linecap="round" stroke-dasharray="${.1*u} ${9*u}"/><path id="rt1" d="${WalkMap.path(WalkMap.ROUTE)}" fill="none" stroke="#C9552B" stroke-width="${5*u}" stroke-linecap="round"/>
 <text x="1330" y="1072" font-size="${15*u}" font-family="Fraunces,Georgia,serif" font-style="italic" fill="#4F7F96" transform="rotate(-14 1330 1072)">River Tyne</text>
 ${WalkMap.legs.map((l,i)=>`<g transform="translate(${l[0]} ${l[1]})"><rect x="${-23*u}" y="${-10*u}" width="${46*u}" height="${20*u}" rx="${10*u}" fill="#fff"/><text text-anchor="middle" y="${4.5*u}" font-size="${13*u}" font-weight="600" fill="#5B5F4E">${[8,9,12][i]} min</text></g>`).join('')}
 <g id="pins"></g><g id="wk"></g>`;
 const pt=$('#rt1'),L=pt.getTotalLength();let bi=0;stops=WalkMap.at.map(a=>{let b=0,bd=1e9;for(let k=0;k<=240;k++){const d=k/240*L,q=pt.getPointAtLength(d),e=Math.hypot(q.x-a[0],q.y-a[1]);if(e<bd&&d>=bi){bd=e;b=d}}bi=b;return b});pt.style.strokeDasharray=L;wl.u=u;wl.k=clamp(Math.min(r.width/470,r.height/400),.68,1);wl.L=L;wl.d=wl.to=stops[S.p]??Math.min(wl.to||0,L);pins();walker()}
const OFF=[[0,-1],[0,-1],[-1,0],[0,-1]], ASIDE=[190,905], ALL=()=>STOPS.flatMap((x,p)=>x.shots.map((_,k)=>[p,k])); // a photo of one's own lies on the map, at no place of the walk
function pins(){const u=wl.u*wl.k;if(!u)return;const W=88*u,Hh=80*u,b=4*u;$('#pins').innerHTML=STOPS.map((_,i)=>{const a=WalkMap.at[i]||ASIDE,o=OFF[i]||[0,0],x=a[0]+o[0]*(W/2+14*u)-W/2,y=a[1]+o[1]*(Hh/2+14*u)-Hh/2,on=i===S.p,q=S.s[i];
 return`<g class="pin" data-p="${i}" tabindex="0" role="button" aria-label="${esc(STOPS[i].name)}" aria-pressed="${on}">${WalkMap.at[i]?`<circle cx="${a[0]}" cy="${a[1]}" r="${(on?9:7)*u}" fill="#C9552B" stroke="#fff" stroke-width="${3*u}"/>`:''}
 <rect x="${x}" y="${y}" width="${W}" height="${Hh}" rx="${3*u}" style="filter:drop-shadow(0 ${1*u}px ${3*u}px rgba(35,40,28,.4))" ${on?`stroke="#C9552B" stroke-width="${4*u}"`:''}/><svg x="${x+b}" y="${y+b}" width="${W-2*b}" height="${52*u}" viewBox="0 0 160 104" preserveAspectRatio="xMidYMid slice"><image href="${STOPS[i].shots[q.shot].src}" width="166" height="104"/></svg>
 <svg x="${x+b}" y="${y+58*u}" width="${W-2*b}" height="${18*u}" viewBox="0 0 100 20" preserveAspectRatio="none"><path d="${lineD(q.tune.line,100,20)}" ${NS} stroke="${on?'#C9552B':'#8a8c78'}" stroke-width="2.4"/></svg></g>`}).join('')}
function walker(){const pt=$('#rt1');if(!pt||!wl.u)return;const q=pt.getPointAtLength(wl.d),f=pt.getPointAtLength(Math.min(wl.L,wl.d+4)),u=wl.u,mv=Math.abs(wl.to-wl.d)>1,flip=(wl.to<wl.d)?-1:1,s=.29*u;pt.style.strokeDashoffset=wl.L-wl.d;
 $('#wk').innerHTML=`<g transform="translate(${q.x+(mv?-20*u*flip:12*u)} ${q.y+(mv?0:16*u)+(mv?Math.sin(performance.now()/70)*2*u:0)}) scale(${s*flip} ${s})"><g class="hl">${Draw.CASE[mv?'walk':'stand']}</g><g transform="translate(92 0)"><g class="hl">${Draw.YOU[mv?'walk':'stand']}</g>${Draw.YOU[mv?'walk':'stand']}</g>${Draw.CASE[mv?'walk':'stand']}</g>`}
$('#map').onclick=e=>{const g=e.target.closest('.pin');if(g){wake();visit(+g.dataset.p)}};
$('#map').onkeydown=e=>{const g=e.target.closest('.pin');if(g&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopPropagation();wake();visit(+g.dataset.p)}};
function visit(p,k){const q=S.s[p],same=p===S.p&&(k==null||k===q.shot);if(same&&T.on)return;S.p=p;if(k!=null&&k!==q.shot)S.s[p]=S.all[p][k];wl.to=stops[p]??wl.to;paint();if(M){if(T.held){M.cut();T.anew=true;T.g=0;T.marks=[]}else start(0);if(!ready(p))grab(need(p))}}
const onward=d=>{const l=ALL(),i=l.findIndex(([p,k])=>p===S.p&&k===cur().shot)+d;if(!l[i])return toast(d<0?'That is where the walk began':'That is the last photo');visit(...l[i])};
function paintLook(){const q=cur(),s=stop(),P=PC();
 const im=$('#shotimg'),src=s.shots[q.shot].src;if(im.getAttribute('src')!==src)im.src=src;im.alt='Photo of '+s.name;
 const d=lineD(q.tune.line,100,100);$('#shotline').innerHTML=`<path d="${d}" ${NS} stroke="rgba(20,22,16,.55)" stroke-width="7"/><path d="${d}" ${NS} stroke="#FFD66B" stroke-width="3.5" stroke-dasharray="${q.tune.my?'':'.1 8'}"/>`;
 $('#pname').textContent=s.name;$('#when').textContent=S.p===OWN?'It stays in this browser.':`${s.time}, stop ${S.p+1} of 4${S.p===TRIP.pick?'. The case likes this one best.':''}`;
 $('#shots').innerHTML=s.shots.map((x,i)=>`<button data-i="${i}" aria-pressed="${i===q.shot}" aria-label="Photo ${i+1}"><img alt="" src="${x.src}"></button>`).join('')+(s.shots.length>1?`<span>${s.shots.length} photos here</span>`:'');
 $('#said').innerHTML=`<small>${S.p===OWN?'What would you say about it? The story will be about the marked one.':'What you said. The story will be about the marked one.'}</small>`+s.said.map((t,i)=>`<button data-i="${i}" aria-pressed="${i===q.say}">${esc(t)}</button>`).join('');

 band();pins()}
// what a slider or a key of the first page changes: the three names, and who of the band is in
function band(){const q=cur(),P=PC(),e=Music.enter(q);[0,1,2].forEach(n=>$(`.nx[data-n="${n}"] span`).textContent=pickName(n));
 const nm={ch:P.chords[1],bs:P.bass[1],bt:P.beat,st:P.extra[1]};$('#in').innerHTML=Object.keys(e).map(k=>`<em class="${isOn(q,k)?'on':''}" style="bottom:${e[k]+7}%">${nm[k]}</em>`).join('')}
/* one key, one kind of thing: the next instrument, the next way to play along, the next background */
const KINDS=[()=>Object.keys(LEADS),()=>[0,1,2],()=>{const own=stop().sound;return[own,...Object.keys(SOUNDS).filter(k=>k!==own)]}];
const has=n=>n===0?cur().tune.by:n===1?cur().band.style:cur().place.kind, nameOf=(n,k)=>n===0?LEADS[k].name:n===1?WAYS[k]:SOUNDS[k].name, pickName=n=>nameOf(n,has(n));
function choose(n,k){const q=cur();if(n===0)q.tune.by=k;else if(n===1){q.band.style=+k;if(q.band.a<18&&!['ch','bs','bt','st'].some(x=>q.off[x]===0))q.band.a=45}else{q.place.kind=k;delete q.off.place;if(q.place.a<12)q.place.a=45}if(M&&!ready(S.p))grab(need(S.p)).then(()=>mix());changed();if(S.step==='make')commit();paint();heard()}
const next=n=>{tellAll('next',n);const l=KINDS[n]();choose(n,l[(l.indexOf(has(n))+1)%l.length]);toast(pickName(n))};
$('#said').onclick=e=>{const b=e.target.closest('button');if(b){cur().say=+b.dataset.i;paint()}};
$('#cols').onclick=e=>{const b=e.target.closest('.nx');if(b){wake();next(+b.dataset.n)}};
$('#shots').onclick=e=>{const b=e.target.closest('button');if(b){wake();visit(S.p,+b.dataset.i)}};
$('#pick').onclick=()=>{wake();go('make')};

/* ---------- part 2: the music desk ---------- */
const dial=(c,i)=>{const d=DIALS[c][i];return`<div class="dial" data-c="${c}" data-i="${i}" role="slider" tabindex="0" aria-orientation="vertical" aria-valuemin="0" aria-valuemax="100" aria-label="${d[0]}, ${d[2]} to ${d[1]}"><b>${d[0]}</b><span>${d[1]}</span><div><i></i></div><span>${d[2]}</span></div>`};
$('#cols').innerHTML=GR.map((g,n)=>`<div class="lk" style="--c:${KC[n]}"><h3><i></i>${GN[g][0]}</h3>${dial('look',n).replace('</i></div>',n===1?'</i><u id="in"></u></div>':'</i></div>')}<button class="nx" data-n="${n}" aria-label="${['Next instrument','Next way to play along','Next background'][n]}"><span></span><svg viewBox="0 0 10 14" aria-hidden="true"><path d="M2 2l6 5-6 5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>`).join('');$('#dl-tell').innerHTML=[0,1,2].map(i=>dial('tell',i)).join('');
$('#desk').innerHTML=GR.map((g,n)=>`<div class="grp" data-g="${g}" style="--c:${KC[n]}"><h2><i></i>${GN[g][0]}<span>${GN[g][1]}</span></h2><div class="row">${[0,1,2].map(i=>dial(g,i)).join('')}</div><div class="chips"></div></div>`).join('');
$('#desk').addEventListener('pointerdown',e=>{const g=e.target.closest('.grp');if(g&&S.hand!==g.dataset.g){S.hand=g.dataset.g;tellAll('hand',S.hand);if(!e.target.closest('.chip'))paint()}},true); // a chip repaints on its own click
$('#desk').onclick=e=>{const b=e.target.closest('.chip');if(!b)return;wake();const q=cur(),g=S.hand=b.closest('.grp').dataset.g,i=b.dataset.i; // from the keyboard no hand has come down on the group before
 if(b.dataset.x==='taps')q.band.taps=[];else if(b.dataset.x==='wash')q.place.wash=null;else{choose(GR.indexOf(g),i);if(!e.detail)$(`.grp[data-g="${g}"] .chip[data-i="${i}"]`)?.focus();return}changed();commit();paint();heard()};
const names=p=>{const q=S.s[p],P=PIECES[q.piece];return[['tune',LEADS[q.tune.by].name,0],['ch',P.chords[1],1],['bs',P.bass[1],1],['bt',P.beat,1],['st',P.extra[1],1],['place',SOUNDS[q.place.kind].name,2]]};
const isOn=(q,k)=>k==='tune'?!q.off.tune:k==='place'?!q.off.place&&q.place.a>3:q.off[k]!=null?!q.off[k]:q.band.a>Music.enter(q)[k]+2;
function paintMake(){const q=cur(),s=stop(),src=s.shots[q.shot].src,im=$('#pimg');if(im.getAttribute('src')!==src)im.src=src;$('#mname').textContent=s.name;
 $('#lines').innerHTML=`<button class="chip" data-i="photo" aria-pressed="${!q.tune.my}">The edge in the photo</button><button class="chip" data-i="my" aria-pressed="${!!q.tune.my}">Mine</button>`+(q.tune.my&&q.tune.own.some(v=>v==null)?`<button class="chip" data-i="only" aria-pressed="${!!q.tune.only}">Silence the rest</button>`:'');
 $('#players').innerHTML=names(S.p).map(([k,n,c])=>`<button class="pl ${isOn(q,k)?'on':''}" data-k="${k}" style="--c:${KC[c]}" aria-pressed="${isOn(q,k)}"><i></i>${esc(n)}</button>`).join('');
 const chips=Object.fromEntries(GR.map((g,n)=>[g,KINDS[n]().map(k=>[k,nameOf(n,k).replace('phone',''),k===has(n),n===2&&k===s.sound])]));
 $$('.grp').forEach((e,n)=>{const g=GR[n];e.classList.toggle('on',g===S.hand);e.querySelector('.chips').innerHTML=chips[g].map(([i,t,on,own])=>`<button class="chip${own?' own':''}" data-i="${i}" aria-pressed="${on}"${own?' title="Recorded here" aria-label="'+t+', recorded here"':''}>${t}</button>`).join('')+(g==='band'&&q.band.taps.length?'<button class="chip" data-x="taps" aria-pressed="false">Clear taps</button>':'')+(g==='place'&&q.place.wash?'<button class="chip" data-x="wash" aria-pressed="false">Clear brush</button>':'')});
 $('#photo').style.cursor=S.hand==='band'?'pointer':S.hand==='place'?'ew-resize':'crosshair';ink()}
$('#lines').onclick=e=>{const b=e.target.closest('button');if(!b)return;wake();const q=cur().tune,i=b.dataset.i;if(i==='only')q.only=q.only?0:1;else if(i==='my'){if(!q.own)return toast('Draw on the photo first');q.my=1}else q.my=0;relay(cur());changed();commit();paint()};
$('#players').onclick=e=>{const b=e.target.closest('button');if(!b)return;wake();const q=cur(),k=b.dataset.k,on=isOn(q,k);if(k==='tune'||k==='place'){if(on)q.off[k]=1;else{delete q.off[k];if(k==='place'&&q.place.a<=3)q.place.a=45}}else q.off[k]=on?1:0;changed();commit();paint();heard()};
function ink(){const q=cur(),t=q.tune,c=caseLine(),h=S.hand,W=1000,Y=625;let o='';
 const wash=brush?brush.cols:q.place.wash;
 if(wash){const m=Draw.MARK[q.place.kind],z=2.5;for(const r of runs(wash,v=>v)){const x=r[0]/COLS*W,w=r.length/COLS*W;let v='';for(let y=60,k=0;y<Y+20;y+=78,k++)for(let a=x-(k%2)*m.step*z/2;a<x+w+m.step*z;a+=m.step*z)v+=`<path d="${m.d}" transform="translate(${a.toFixed(0)} ${y}) scale(${z})"/>`;
  o+=`<clipPath id="cw${r[0]}"><rect x="${x}" y="0" width="${w}" height="${Y}"/></clipPath><g clip-path="url(#cw${r[0]})" opacity="${h==='place'?1:.6}"><rect x="${x}" y="0" width="${w}" height="${Y}" fill="#8CB6D2" opacity=".38"/><g ${NS} stroke="#E9F5FC" stroke-width="2.6" opacity=".85">${v}</g></g>`}}
 const op=h==='tune'?1:.62,own=t.my?t.own:null,cd=own&&t.only?'':lineD(c,W,Y,(y,i)=>y!=null&&!(own&&own[i]!=null));
 if(cd)o+=`<g opacity="${op}"><path d="${cd}" ${NS} stroke="rgba(20,22,16,.6)" stroke-width="7"/><path d="${cd}" ${NS} stroke="#FFF3CF" stroke-width="3.5" stroke-dasharray=".1 8"/></g>`;
 if(own){const d=lineD(own,W,Y);o+=`<g opacity="${op}"><path d="${d}" ${NS} stroke="rgba(20,22,16,.55)" stroke-width="13"/><path d="${d}" ${NS} stroke="#FFD66B" stroke-width="7"/></g>`}
 if(drawing){const d='M'+drawing.pts.map(a=>`${(a[0]*W).toFixed(1)} ${(a[1]*Y).toFixed(1)}`).join('L');o+=`<path d="${d}" ${NS} stroke="rgba(20,22,16,.5)" stroke-width="13"/><path d="${d}" ${NS} stroke="#FFE9A8" stroke-width="7"/>`}
 $('#ink').innerHTML=o;const L=PC().L;
 $('#dots').innerHTML=q.band.taps.map((a,i)=>`<div class="tap" data-i="${i}" style="left:${(a.s+.5)/L*100}%;top:${a.y*100}%;opacity:${h==='band'?1:.75}"></div>`).join('')+'<div id="bead" style="position:absolute;width:20px;height:20px;margin:-10px;border-radius:50%;background:#fff;border:4px solid var(--now);left:-99px"></div>';
 const none=h==='tune'?!own:h==='band'?!q.band.taps.length:!q.place.wash;$('#hint').textContent=!none||drawing||brush?'':h==='tune'?'Draw a line across the photo. That is your tune.':h==='band'?'Tap the photo in time. High, middle and low sound different.':`Brush across the photo where ${SOUNDS[q.place.kind].the} should come forward.`}

/* hands on the photo: a line for the tune, taps for the band, a brush for the place */
{const d=$('#photo');let id=null;const xy=e=>{const r=where(e,d);return[clamp(r[0],0,.9999),clamp(r[1],0,.9999)]};
 // small gaps at the edges, or between two strokes, belong to the hand that drew
 const close=o=>{for(const r of runs(o,v=>v==null)){if(r.length>13)continue;const l=o[r[0]-1],n=o[r[r.length-1]+1];if(l==null&&n==null)continue;r.forEach((i,k)=>o[i]=l==null?n:n==null?l:l+(n-l)*(k+1)/(r.length+1))}return o};
 const paintCols=(o,a,b)=>{const [x0,y0]=a,[x1,y1]=b,i0=Math.floor(x0*COLS),i1=Math.floor(x1*COLS),n=Math.abs(i1-i0),s=Math.sign(i1-i0)||1;for(let k=0;k<=n;k++)o[i0+k*s]=n?y0+(y1-y0)*k/n:y1};
 d.onpointerdown=e=>{if(id!=null)return;const first=wake();if(!ready(S.p)){grab(need(S.p));if(first)start(0);return toast('Tuning up, one moment')}
  heard();id=e.pointerId;try{d.setPointerCapture(id)}catch(x){}const q=cur(),a=xy(e);
  if(S.hand==='tune'){drawing={pts:[a],cols:Array(COLS).fill(null),last:null,a};paintCols(drawing.cols,a,a);sing(a);mix(true);ink()}
  else if(S.hand==='band'){const z=a[1]<.33?0:a[1]<.67?1:2;M.drum(['c','w','k'][z],ac.currentTime,.9,M.N.live);const n=now(),L=PC().L;let s=Math.round(n.g/2)*2,skip=n.pass;if(s>=L){s=0;skip=n.pass+1}
   q.band.taps=q.band.taps.filter(t=>!(t.s===s&&t.z===z));q.band.taps.push({s,z,y:a[1],skip});if(q.band.taps.length>40)q.band.taps.shift();tellAll('tap',q.band.taps.length);if(q.band.taps.length===1)toast('It loops. Keep tapping');changed();commit();paint()}
  else{const o=q.place.wash?[...q.place.wash]:Array(COLS).fill(0),i=Math.floor(a[0]*COLS);brush={cols:o,a:i,was:o[i],moved:0};ink()}};
 function sing(a){const n=Math.floor(a[0]*32)+'-'+Music.degOf(a[1]);if(n===drawing.last)return;drawing.last=n;const P=PC(),q=cur(),L=LEADS[q.tune.by],oct=12*Math.round((L.mid-(P.base+12))/12);M.note(q.tune.by,Music.pitch(P,Music.degOf(a[1])+Math.round((q.tune.b-50)/50*6))+oct,ac.currentTime,.3,L.v*.8,M.N.live,L.pluck?0:.015,.2)}
 d.onpointermove=e=>{if(e.pointerId!==id)return;for(const c of (e.getCoalescedEvents&&!e.at?e.getCoalescedEvents():[]).concat(e)){const a=xy(c);
   if(drawing){const b=drawing.pts[drawing.pts.length-1];if(Math.hypot(a[0]-b[0],a[1]-b[1])<.002)continue;paintCols(drawing.cols,b,a);drawing.pts.push(a)}
   if(brush){const i=Math.floor(a[0]*COLS),[l,r]=i<brush.a?[i,brush.a]:[brush.a,i];if(r-l>2)brush.moved=1;if(brush.moved)for(let k=l;k<=r;k++)brush.cols[k]=1}}
  if(drawing)sing(xy(e));ink()};
 d.onpointerup=d.onpointercancel=e=>{if(e.pointerId!==id)return;id=null;const q=cur();
  if(drawing){const c=drawing.cols;if(c.filter(v=>v!=null).length<3){const i=Math.floor(drawing.a[0]*COLS),w=COLS/(PC().L/2),k=Math.floor(i/w)*w;for(let j=Math.floor(k);j<k+w&&j<COLS;j++)c[j]=drawing.a[1]}
   const s=Music.smooth(c),o=q.tune.my&&q.tune.own||Array(COLS).fill(null),first=!q.tune.my;q.tune.my=1;q.tune.own=close(o.map((v,i)=>s[i]!=null?s[i]:v));delete q.off.tune;drawing=null;relay(cur());tellAll('drew');if(first)toast('That is your tune now')}
  if(brush){if(!brush.moved){let i=brush.a;if(brush.was){let l=i,r=i;while(l>0&&brush.cols[l-1])l--;while(r<COLS-1&&brush.cols[r+1])r++;for(let k=l;k<=r;k++)brush.cols[k]=0}else for(let k=Math.max(0,i-6);k<=Math.min(COLS-1,i+6);k++)brush.cols[k]=1}q.place.wash=brush.cols.some(Boolean)?brush.cols:null;brush=null;tellAll('brush')}
  changed();commit();paint()}}

/* ---------- part 3: the case listens, tells, and prints ---------- */
const Tell={story:null,h:null,state:'none',part:-1,job:0,pg:[],pl:[],rd:null,act:{},here:false,hop:-1e6,run:null,fold:0,to:0};
const V={u:1,w:0,h:0,i:0}; // the table: pixels a dot, its size, the page in view
const sampleP=Promise.resolve(null);
const sig=()=>snap()+cur().say+cur().shot;
async function write(p,h,again){const q=S.s[p],st=STOPS[p],old=q.story;
 const plain=()=>({...Story.simple(st,h,q.say,again?(q.turn=((q.turn||0)+1)%3):(q.turn=0)),by:'simple'});
 const ask=await Promise.race([sampleP,new Promise(r=>setTimeout(()=>r(null),7000))]);if(!ask)return plain();
 try{const d=Story.clean(await ask.json(Story.prompt(st,st.said[q.say],h,again&&old?old.panels.map(x=>x.line).join(' / '):''),{cache:false}),st,h);if(d)return{...d,by:'claude'}}catch(e){console.warn('no story from Claude:',e&&e.code)}
 return plain()}
const arts={};async function art(p,v){const t=STOPS[p];if(t.ready){await t.ready;return t.art[v]||t.art.wide}
 const src=`i_${LET[p]}_${v}.png`;return arts[src]||(arts[src]=(async()=>{const im=await pic(src),c=Paper.canvas(1228,608),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);const d=g.getImageData(0,0,1228,608).data,r=new Uint8Array(1228*608);for(let n=0;n<r.length;n++)r[n]=d[n*4];return r})().catch(e=>{delete arts[src];throw e}))}
// one page of a story as the printer would leave it, for a zine that is not from this visit
async function leaf(p,say,line,i=0){await Paper.fonts();const y=Story.BOOK[STOPS[p].id][say],mine=line.map(()=>1),q={tune:{line,mine},band:{taps:[]},place:{wash:null,kind:STOPS[p].sound}},rd=Paper.road(line,mine),panels=[...y.panels,y.up],places=panels.map((x,k)=>Paper.place(rd,x,k)),g=Paper.grow(await art(p,panels[i].view),rd,i,places[i].boxes);
 const run=await Paper.press({rd,q,L:16,panels,places,scents:panels.map(()=>null),grown:panels.map(()=>g),back:Paper.canvas(614,384)});run.to(614*(i+1),1,.6,0);const c=Paper.canvas(614,384);c.getContext('2d').drawImage(run.cv,-614*i,0);return c}
const pics={},pic=src=>pics[src]||(pics[src]=(async()=>{const im=new Image();im.src=src;await im.decode();return im})().catch(e=>{delete pics[src];throw e}));
function hear(again){const p=S.p,q=cur(),s=sig(),job=++Tell.job;Tell.h=Story.listen(q.piece,q);Tell.state='hear';Tell.part=-1;Tell.story=null;Tell.run=null;
 if(p!==OWN)for(const v in stop().views)pic(`i_${LET[p]}_${v}.png`).catch(()=>0); // the drawings, while it listens
 const e=$('#ear'),c=q.tune.line,d=lineD(c,1000,625);e.innerHTML=`<img alt="" src="${stop().shots[q.shot].src}"><svg viewBox="0 0 1000 625" preserveAspectRatio="xMidYMid slice"><path d="${d}" ${NS} stroke="rgba(255,255,255,.3)" stroke-width="5"/><clipPath id="earc"><rect id="earr" x="0" y="0" width="0" height="625"/></clipPath><path clip-path="url(#earc)" d="${d}" ${NS} stroke="#FFD66B" stroke-width="7"/></svg><h1>The case is listening<small>${Tell.h.pace}, ${Tell.h.light}, ${Tell.h.far}</small></h1><div class="heard">${Tell.h.parts.map(x=>`<p>${esc(x.words)}</p>`).join('')}</div><button id="skip" hidden>Use the simple version</button>`;
 e.hidden=false;$('#skip').onclick=()=>{if(Tell.job===job)Tell.story=q.story={...Story.simple(stop(),Tell.h,q.say),by:'simple',sig:s}};
 setTimeout(()=>{const b=$('#skip');if(b&&Tell.job===job&&!Tell.story)b.hidden=false},9000);
 start(0,'hear');paint();
 write(p,Tell.h,again).then(r=>{if(Tell.job!==job)return;r.sig=s;S.s[p].story=r;Tell.story=r})}
function perform(i=0){tellAll('perform',Tell.state);const q=cur();Tell.job++;Tell.story=q.story;Tell.h=Story.listen(q.piece,q);start(0,'tell');T.pass=i;showTell(i)}

/* the paper: at first it holds only the line. The case draws around it, page by page */
const scentOf=x=>SCENTS.find(s=>s.id===x.scent);
function showTell(first=0){const y=Tell.story,q=cur(),made=Tell.made=(Tell.made||0)+1,L=PC().L,rd=Tell.rd=Paper.road(q.tune.line,q.tune.mine),pl=Tell.pl=y.panels.map((x,i)=>Paper.place(rd,x,i));
 Tell.state='tell';Tell.part=-1;Tell.run=null;Tell.last=null;slip();$('#ear').hidden=true;$('#run').hidden=$('#zn').hidden=true;$('#strip').hidden=false;$('#ttl').textContent=y.title;$('#felt').textContent=`You said: \u201c${stop().said[q.say]}\u201d`;
 $('#strip').innerHTML=[0,1,2,3,4].map(i=>{const x=y.panels[i],k=x&&scentOf(x),f=x&&Paper.fit(x.line,k&&k.name);return`<div class="pg" data-i="${i}" style="left:${i*61.4}em">${x?`<canvas width="1228" height="608"></canvas><p>${f.lines.map(l=>`<span style="font-size:${f.z/10}em">${esc(l)}</span>`).join('')}</p><em class="nm" style="--l:${f.lines.length};--z:${f.z}">${scentOf(x)?`<svg viewBox="0 0 22 20"><path d="M3 18q-5 -4 0 -8t0 -8M11 18q-5 -4 0 -8t0 -8M19 18q-5 -4 0 -8t0 -8" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg>${scentOf(x).name}`:''}</em>`:''}</div>`}).join('')
  +`<svg id="road" viewBox="0 0 ${Paper.LEN} ${Paper.A}" aria-hidden="true">${Paper.marks(rd,q,L)}</svg>`
  +y.panels.map((x,i)=>{const k=scentOf(x);return`<svg class="bits" data-i="${i}" viewBox="${i*614} 0 614 304" style="left:${i*61.4}em" role="img" aria-label="${esc(x.line)}">${k?`<g class="b s">${Paper.wisps(rd,i,pl[i],k.c)}</g>`:''}<g class="b t">${Paper.thing(rd,x,i,pl[i])}</g><g class="b f">${Paper.figure(rd,x,i,pl[i])}</g></svg>`}).join('')
  +['you','case'].map(k=>`<svg class="act" id="a-${k}" viewBox="-110 -165 220 180" aria-hidden="true"></svg>`).join('')
  +y.panels.map((x,i)=>`<svg class="bits" data-i="${i}" viewBox="${i*614} 0 614 304" style="left:${i*61.4}em" aria-hidden="true"><g class="b r">${Paper.thing(rd,x,i,pl[i],1)}</g></svg>`).join('')
  +`<i id="dot"></i>`;
 Tell.pg=[...$$('.pg canvas')].map(c=>{const g=c.getContext('2d');return{g,im:g.createImageData(1228,608),t:null,was:-1,t0:null}});Tell.act={you:{x:-60,to:-60,pose:'',f:1,s:Paper.ME},case:{x:-150,to:-150,pose:'',f:1,s:Paper.ME}};Tell.here=false;
 fitTable();cam(first-.4,false);part(first);paint();
 (async()=>{ // one drawing at a time, so the sound keeps its time
  await Paper.fonts();const s=stop(),o={line:q.tune.line,mine:q.tune.mine,sub:s.time?`${s.name}, ${s.time}`:s.name,said:s.said[q.say],felt:y.felt,taps:q.band.taps.length,wash:!!q.place.wash,kind:q.place.kind,short:SOUNDS[q.place.kind].the};if(Tell.made!==made)return;
  const e=$$('.pg');e[4].replaceChildren(Paper.back(2,o));
  for(let k=0;k<4;k++){const i=(first+k)%4,r=await art(S.p,y.panels[i].view);if(Tell.made!==made)return;Tell.pg[i].grown=Paper.grow(r,rd,i,pl[i].boxes);Tell.pg[i].t=Tell.pg[i].grown.big;await new Promise(r=>setTimeout(r,30))}
  Tell.last=Paper.back(1,o)})().catch(e=>console.warn('drawing',e))}
function fitTable(){const e=$('#table'),r={width:e.clientWidth,height:e.clientHeight};if(!r.width)return;V.w=r.width;V.h=r.height;V.u=Math.min(r.width*.77/614,r.height*.95/384);$('#strip').style.fontSize=V.u*10+'px';cam(V.i,false);if(Tell.state==='done')fold(Tell.fold)}
function cam(i,slow=true){V.i=i;const e=$('#strip'),all=i==='all',s=all?Math.min(1,V.w/(3130*V.u)):1,x=all?(V.w-3070*V.u*s)/2:V.w/2-(i+.5)*614*V.u;if(!slow){e.style.transition='none';void e.offsetWidth}e.style.transform=`translate(${x}px,${(V.h-384*V.u*s)/2}px) scale(${s})`;if(!slow){void e.offsetWidth;e.style.transition=''}}
function part(i){if(Tell.part===i)return;const was=Tell.part;Tell.part=i;Tell.here=false;const x=Tell.story.panels[i],t=vt,pl=Tell.pl[i],A=Tell.act;cam(i);
 Tell.pg.forEach((g,j)=>{if(j<i)g.t0=g.t0??-1e6;else if(j===i&&g.t0==null)g.t0=t});
 // they walk on from the page before, or in from its edge. Whoever is carried walks up first
 const lead=pl.case&&pl.you?(pl.case.x>pl.you.x?'case':'you'):'you';
 for(const k of ['you','case']){const e=pl[k],m=A[k],on=i===was+1&&was>=0&&m.show;if(!on)m.x=i*614-(k===lead?40:150);const to=e||(k==='case'&&x.you==='carry'?pl.you:null);m.show=!!to;m.to=to?i*614+to.x:m.x;m.end=e;pose(k,to?(x[k]==='run'?'run':'walk'):'')}
 stamps();puff(SCENTS.findIndex(s=>s.id===x.scent));mix();under()}
const arrive=()=>{const x=Tell.story.panels[Tell.part];Tell.here=true;for(const k of ['you','case']){const m=Tell.act[k];if(m.show&&m.end){m.s=m.end.s;m.f=m.end.f;pose(k,x[k])}else{m.show=false;pose(k,'')}}stamps()};
/* what is on the paper by now. On the last page the thing and the words wait until the two of them stand where they should */
const stamps=()=>{const c=S.out.c,a=S.out.a;$$('.bits').forEach(b=>{const j=+b.dataset.i,seen=j<Tell.part||V.i==='all',here=j===Tell.part,wait=j===3&&!/seats/.test(Tell.story.panels[3].thing),on=(q,v)=>{const e=b.querySelector(q);if(e)e.classList.toggle('on',v)};
  on('.f',seen&&c>4);on('.t',(seen||here&&(!wait||Tell.here))&&c>12);on('.r',(seen||here&&Tell.here)&&c>12);const s=b.querySelector('.s');if(s){on('.s',seen||here);[...s.querySelectorAll('path')].forEach((p,n)=>p.style.opacity=a/100*4>Math.floor(n/3)&&a>2?1:0)}});
 $$('.pg[data-i]').forEach(e=>{const j=+e.dataset.i;if(j<0||j>3)return;e.classList.toggle('on',V.i==='all'||j<Tell.part||j===Tell.part&&(j<3||Tell.here));const n=e.querySelector('.nm');if(n)n.style.opacity=a>2?1:0})};
function pose(k,n){const m=Tell.act[k];if(m.pose===n)return;m.pose=n;$('#a-'+k).innerHTML=n?Paper.hl((k==='you'?Draw.YOU:Draw.CASE)[n]):''}
function whole(){if(Tell.state!=='tell')return;Tell.state='ready';Tell.part=4;for(const k in Tell.act)Tell.act[k].show=false;cam('all');stamps();Tell.pg.forEach(g=>g.t0=g.t0??-1e6);paint()}
let pt=0;function puff(k,ms=6500){clearTimeout(pt);Tell.air=k<0?null:{k,end:performance.now()+ms};$$('.out').forEach((o,i)=>o.classList.toggle('on',i===k&&S.out.a>2));const g=$('#glow');if(k>=0){g.style.setProperty('--c',SCENTS[k].c);g.style.opacity=S.out.a/100*.85;pt=setTimeout(()=>puff(-1),ms)}else g.style.opacity=0}
// held, no scent comes out. What was left of it comes when it goes on
function air(off){const a=Tell.air;if(!a)return;if(off){const left=a.end-performance.now();puff(-1);Tell.air={k:a.k,left}}else if(a.left>300)puff(a.k,a.left)}
function jump(i){if(!/tell|ready|done/.test(Tell.state))return;i=clamp(i,0,3);if(Tell.state==='done')return perform(i);Tell.state='tell';start(0,'tell');T.pass=i;const g=Tell.pg[i];g.t0=null;Tell.part=-1;part(i);paint()}
$('#strip').onclick=e=>{const p=e.target.closest('.pg');if(p&&p.dataset.i>=0&&p.dataset.i<4&&+p.dataset.i!==Tell.part)jump(+p.dataset.i)};

/* it prints: the tune once through, and the paper runs out of the case at the speed of the music. Whatever the sliders say, the paper keeps */
async function print(){if(!/tell|ready|done/.test(Tell.state))return;tellAll('print');const job=++Tell.job,q=cur(),y=Tell.story;free();T.on=false;T.marks=[];M&&M.cut();puff(-1);if(M)M.N.place.gain.setTargetAtTime(0,ac.currentTime,.1);Tell.state='print';Tell.part=5;for(const k in Tell.act)Tell.act[k].show=false;paint();
 for(let n=0;n<900&&!(Tell.last&&Tell.pg.every(g=>g.grown));n++)await new Promise(r=>setTimeout(r,60));
 const run=await Paper.press({rd:Tell.rd,q,L:PC().L,panels:y.panels,places:Tell.pl,scents:y.panels.map(scentOf),grown:Tell.pg.map(g=>g.grown),back:Tell.last});if(Tell.job!==job)return;
 Tell.run=run;run.phase='tune';$('#strip').hidden=$('#zn').hidden=true;const r=$('#run');r.querySelector('canvas')?.remove();r.prepend(run.cv);r.hidden=false;start(0,'print')}
function runs3(t){const r=Tell.run;let x=r.x;if(r.phase==='tune')x=T.on||T.marks.length?now().g/PC().L*Paper.LEN:0;
 else if(r.phase==='last'){x=2456+614*clamp((t-r.t0)/1400,0,1);if(x>=3070&&!r.cut){r.cut=1;setTimeout(()=>{if(Tell.run===r)done()},900)}}
 if(r.phase==='tune'&&x<r.x)x=r.x;r.to(x,S.out.c/100,S.out.b/100,S.out.a/100);
 const s=Math.min(V.h*.74/384,V.w*.62/614),X=V.w*.8,Y=(V.h-384*s)/2,c=r.cv;c.style.width=3070*s+'px';c.style.height=384*s+'px';c.style.setProperty('--n',r.x*s+'px');c.style.transform=`translate(${X-r.x*s-(r.cut?clamp((t-r.t0-1400)/700,0,1)*60:0)}px,${Y}px)`;
 const l=$('#lip');l.style.left=X-6+'px';l.style.top=Y-14+'px';l.style.height=384*s+28+'px';const n=$('#pen'),on=r.phase==='tune'&&Tell.rd.kind(r.x);n.style.opacity=on?1:0;n.style.transform=`translate(${X}px,${Y+Tell.rd.at(r.x)*s}px)`;slip()}
// the same paper, coming out of the printer on the case
function slip(){const c=$('#pp'),r=Tell.run,b=c.parentNode.getBoundingClientRect();if(!b.height)return;const k=devicePixelRatio>1?2:1,w=Math.round((b.width-28)*k),h=Math.round(b.height*k);if(c.width!==w||c.height!==h){c.width=w;c.height=h}const g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);if(!r)return;const s=w/384;g.setTransform(0,-s,s,0,0,r.x*s);g.fillStyle='#fff';g.fillRect(0,0,r.x,384);g.drawImage(r.cv,0,0)}
function done(){free();Tell.state='done';tellAll('done');$('#run').hidden=true;$('#zn').hidden=false;const cv=Tell.run.cv,leaf=i=>i>4?null:(()=>{const d=document.createElement('div'),c=Paper.canvas(614,384);d.className='leaf';c.getContext('2d').drawImage(cv,-i*614,0);d.append(c,document.createElement('i'),document.createElement('b'));const n=leaf(i+1);if(n)d.append(n);return d})();
 $('#rig').replaceChildren(leaf(0));Tell.fold=0;Tell.to=1;Tell.wait=vt+1300;Tell.auto=1;fold(0);paint()}
// 0 is the open strip, 1 the closed zine: the first page of the story in front, the page with the QR code last
function fold(f){const a=f*176,k=f*f*(3-2*f),R=-a/2*(1-k),cos=x=>Math.cos(x/57.296),e=$$('#rig .leaf');let x=0,lo=0,hi=0;e.forEach((d,i)=>{const w=i%2?R+a:R;d.style.transform=i?`rotateY(${i%2?a:-a}deg)`:'';x+=cos(w);lo=Math.min(lo,x);hi=Math.max(hi,x);d.children[2].style.opacity=clamp(Math.abs(Math.sin(w/57.296))*.3*(i%2?1:.6),0,.3)});
 const s=Math.min(V.w*.92/307/(hi-lo),V.h*.8/192,2.2);$('#rig').style.transform=`scale(${s}) rotateX(${-10*Math.sin(f*Math.PI)}deg) translate(${-(lo+hi)/2*307}px,-96px) rotateY(${R}deg)`}

/* the words under the table */
function under(){const y=Tell.story,q=cur(),e=$('#say'),st=Tell.state;if(!y)return;
 if(st==='tell'||st==='ready'){const i=Tell.part,h=Tell.h.parts[i],k=i<4&&scentOf(y.panels[i]);
  e.innerHTML=`<div id="mini" role="group" aria-label="The four parts of the line">${[0,1,2,3].map(j=>`<button data-i="${j}" class="${j===i?'now':j<i?'seen':''}" aria-label="Page ${j+1}"><svg viewBox="0 0 100 44" preserveAspectRatio="none"><path d="${lineD(q.tune.line.map(v=>v==null?null:.16+v*.68),100,44,undefined,j*COLS/4,(j+1)*COLS/4)}" ${NS} stroke="${j===i?'#C9552B':'#F5D37A'}" stroke-width="3"/></svg></button>`).join('')}</div>`
   +(i<4?`<p>${esc(h.words[0].toUpperCase()+h.words.slice(1))}${i===3?(y.end===Tell.h.end?`, so it ends ${Story.ENDS[y.end]}.`:`. This time it ends ${Story.ENDS[y.end]}.`):h.shape==='gap'?', so nobody says anything.':'.'}</p><p style="--c:${k?k.c:'transparent'}">${k?`<i></i>${k.name}${y.panels[i].why?': '+esc(y.panels[i].why):''}.`:(q.tune.line.some((v,n)=>v!=null&&q.tune.mine[n])?'In colour: yours.':'The dotted line is the edge in the photo.')+' In black: what the case drew.'}</p>`:'<p>That is the whole story. Push See up or down, then print it.</p>')}
 if(st==='print')e.innerHTML='<p class="big">Push the sliders while it prints.</p><p class="fine">See: how much is drawn. Hear: how thick your line is. Smell: how much scent is marked.</p>';
 if(st==='done')e.innerHTML=`<p class="big">Fold it on the marks. Put it on the tray to hear it again.</p><p class="fine">Music by you. Story, drawings and scent by the case.</p><div class="btns"><button class="go" data-a="play">Put it on the tray</button><button data-a="again">Print another</button><button data-a="more">Tell it differently</button></div>`}
$('#say').onclick=e=>{const b=e.target.closest('button');if(!b)return;wake();if(b.dataset.i)jump(+b.dataset.i);if(b.dataset.a==='play')perform();if(b.dataset.a==='again')print();if(b.dataset.a==='more')hear(true)};
$('#pr').onclick=()=>{wake();print()};
/* the file a thermal printer can take */
const saver=Promise.resolve(null);
saver.then(d=>{Tell.saver=d;paint()});
$('#sv').onclick=async()=>{const r=Tell.run;if(!r||r.x<3070)return;const b=await new Promise(k=>Paper.turned(r.cv).toBlob(k,'image/png'));try{await Tell.saver.save({filename:`FretCase_zine_${stop().id}_384.png`,data:b})}catch(e){if(e&&e.code!=='declined')toast('It could not be saved here')}};

/* ---------- the case: three sliders, three keys, one knob ---------- */
$('#outs').innerHTML=SCENTS.map(s=>`<div class="out" style="--c:${s.c}"><i></i>${s.name}</div>`).join('');
$('#faders').innerHTML=[0,1,2].map(i=>`<div class="fd" data-i="${i}" role="slider" tabindex="0" aria-orientation="vertical" aria-valuemin="0" aria-valuemax="100"><b></b><div><span class="hi"></span><i></i><span class="lo"></span></div></div>`).join('');
$('#keys').innerHTML=[0,1,2].map(i=>`<button data-n="${i}" style="--c:${KC[i]}"><i></i><span></span><small></small></button>`).join('');
document.addEventListener('pointerdown',e=>{const d=e.target.closest('.dial,.fd');if(!d)return;wake();const c=d.dataset.c||ctx(),i=+d.dataset.i,tr=d.querySelector('div'),at=ev=>set(c,i,(1-where(ev,tr)[1])*100);
 e.preventDefault();d.focus({preventScroll:true});d.setPointerCapture(e.pointerId);const mv=ev=>ev.pointerId===e.pointerId&&at(ev),up=()=>{d.removeEventListener('pointermove',mv);d.removeEventListener('pointerup',up);d.removeEventListener('pointercancel',up);if(S.step==='make')commit();if(S.step==='look')paint()};
 d.addEventListener('pointermove',mv);d.addEventListener('pointerup',up);d.addEventListener('pointercancel',up);at(e);if(S.step!=='tell')heard()});
document.addEventListener('keydown',e=>{const d=e.target.closest&&e.target.closest('.dial,.fd'),k={ArrowUp:4,ArrowDown:-4}[e.key];if(d&&k){e.preventDefault();wake();const c=d.dataset.c||ctx(),i=+d.dataset.i;set(c,i,get(c,i)+k);if(S.step==='make')commit()}});
let held=[0,0,0],ht=[],did=[];
function key(n,down){wake();tellAll('key',n,down);const b=$(`#keys [data-n="${n}"]`);b.classList.toggle('down',!!down);
 if(down){if(held[n])return;held[n]=performance.now();did[n]=false;if(S.step==='make'){if(S.hand!==GR[n]){S.hand=GR[n];did[n]=true;paint();tellAll('hand',GR[n])}ht[n]=setTimeout(()=>{solo=GR[n];did[n]=true;heard();mix(true);toast(['Only the tune','Only the band','Only the background'][n])},330)}return}
 if(!held[n])return;held[n]=0;clearTimeout(ht[n]);if(solo){solo=null;mix(true);return}
 if(S.step==='look')next(n);
 else if(S.step==='make'){if(!did[n])next(n)}
 else if(!/hear|print/.test(Tell.state)){const y=Tell.story.panels;if(n===0){const i=Tell.part<4?Tell.part:Math.max(0,y.findIndex(x=>x.scent!=='none')),k=SCENTS.findIndex(s=>s.id===y[i].scent);k<0?toast('No scent on this page'):puff(k)}if(n===1)Tell.state==='done'?print():jump(Math.min(3,Tell.part));if(n===2)hear(true)}}
$$('#keys button').forEach(b=>{const n=+b.dataset.n;b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);key(n,1)};b.onpointerup=b.onpointercancel=()=>key(n,0);b.onclick=e=>{if(e.detail===0){key(n,1);key(n,0)}}});
let ang=0;function turn(d){wake();tellAll('turn',d);ang+=d*24;$('#knob i').style.transform=`rotate(${ang}deg)`;if(S.step==='look')onward(d);else if(S.step==='make')travel(d);else if(Tell.state==='done'){Tell.auto=0;Tell.to=clamp(Math.round(Tell.to*6+d)/6,0,1)}else if(/tell|ready/.test(Tell.state)&&Tell.part+d<4)jump(Tell.part+d)}
function press(){wake();tellAll('press');if(S.step==='look')go('make');else if(S.step==='make')go('tell');else if(Tell.state==='done')perform();else print()}
{let a0=null,mv=0;const k=$('#knob'),an=e=>{const r=k.getBoundingClientRect();return Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2)*180/Math.PI};
 k.onpointerdown=e=>{k.setPointerCapture(e.pointerId);a0=an(e);mv=0};k.onpointermove=e=>{if(a0==null)return;const d=(an(e)-a0+540)%360-180;if(Math.abs(d)>30){a0=an(e);mv=1;turn(Math.sign(d))}};
 k.onpointerup=()=>{if(a0!=null&&!mv)press();a0=null};k.onclick=e=>{if(e.detail===0)press()}}
$('#kl').onclick=()=>turn(-1);$('#kr').onclick=()=>turn(1);$('#undo').onclick=()=>travel(-1);$('#redo').onclick=()=>travel(1);$('#listen').onclick=()=>{wake();go('tell')};
$('#play').onclick=toggle;{const k=$('#pk'),up=()=>k.classList.remove('down');k.onpointerdown=()=>{k.classList.add('down');toggle()};k.onpointerup=()=>{up();wake()};k.onpointercancel=k.onpointerleave=up;k.onclick=e=>{if(e.detail===0)toggle()}}
$$('#steps button').forEach(b=>b.onclick=()=>{wake();go(b.dataset.go)});
function go(k){if(k===S.step&&k!=='tell')return;tellAll('go',k);const was=S.step;S.step=k;solo=null;Tell.job++;puff(-1);
 if(k!=='tell'){Tell.state='none';if(T.held||T.mode!=='loop'||!T.on)start(0);else mix();if(k==='make')commit()}
 paint();if(k==='look'){buildMap()}
 if(k==='tell'){const q=cur();if(q.story&&q.story.sig===sig())perform();else hear(false)}else{Tell.run=null;slip()}}

/* the keyboard, and the case: an ESP32 can type these same keys. A real slider has no motor, so after a change of group it picks up from the stored value */
let sb=null,kd={},last='',typed=false,hw=[null,null,null],hc='';
function slide(n,v){const c=ctx()+S.p,g=ctx();if(!hw[n]){hw[n]={c,h:v,s:v,p:v};set(g,n,v)}else{if(hw[n].c!==c)hw[n]={c,h:hw[n].v??v,s:get(g,n)};const {h,s}=hw[n];set(g,n,v>=h?s+(v-h)*(100-s)/Math.max(1,100-h):s*v/Math.max(1,h))}hw[n].v=v;if(T.held&&S.step!=='tell'&&Math.abs(v-(hw[n].p??v))>3)heard();clearTimeout(hc);hc=setTimeout(()=>S.step==='make'?commit():paint(),350)}
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;const k=e.key;
 if(sb!=null){sb+=k;e.preventDefault();if(sb.length===3){const n=ABC.indexOf(sb[0]),v=parseInt(sb.slice(1),16);if(n>=0&&!isNaN(v)){wake();slide(n,clamp(v,0,100));last=''}sb=null}return}
 if(k==='['){sb='';e.preventDefault();return}
 const n='123'.indexOf(k);if(k.length===1&&n>=0){if(!e.repeat){kd[n]=performance.now();key(n,1);last=''}return}
 const u='qwe'.indexOf(k);if(k.length===1&&u>=0){typed=true;key(u,0);return}
 if(k==='ArrowLeft'||k==='ArrowRight'){e.preventDefault();turn(k==='ArrowLeft'?-1:1);last=''}
 else if(k==='k'||k==='K'){press();last=''}else if((k==='p'||k==='P')&&!e.repeat||k===' '&&!e.repeat&&!/BUTTON|INPUT/.test(e.target.tagName)){e.preventDefault();toggle();last='';const b=$('#pk');b.classList.add('down');setTimeout(()=>b.classList.remove('down'),130)}});
addEventListener('keyup',e=>{const n='123'.indexOf(e.key);if(e.key.length===1&&n>=0&&held[n]&&!(typed&&performance.now()-kd[n]<35))key(n,0)});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&T.on&&S.step!=='tell')pause()});

/* ---------- paint ---------- */
const MARK={play:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5v17l15-8.5z"/></svg>',pause:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h5v16H5zM14 4h5v16h-5z"/></svg>'};
const FACE={look:{k:['Tune','Band','Place'],t:'turn: next photo<br>press: make its music'},make:{k:['Tune','Band','Place'],t:'turn: back and forward<br>press: let the case listen'},tell:{k:['Smell again','This page again','Tell it differently'],t:'turn: page by page<br>press: print it',c:'#8FA35F'}};
const FT={hear:{...FACE.tell,t:'it is listening'},print:{...FACE.tell,t:'it is printing<br>push the sliders'},done:{...FACE.tell,k:['Smell again','Print another','Tell it differently'],t:'turn: fold and unfold<br>press: hear it again'}};
function dials(){$$('.dial').forEach(d=>{const v=get(d.dataset.c,+d.dataset.i);d.style.setProperty('--v',v);d.setAttribute('aria-valuenow',v)});const c=ctx();$$('.fd').forEach((f,i)=>{const v=get(c,i),d=DIALS[c][i];f.style.setProperty('--v',v);f.setAttribute('aria-valuenow',v);f.setAttribute('aria-label',`${d[0]}, ${d[2]} to ${d[1]}`)})}
const changed=()=>{mix();dials();if(S.step==='make')ink();if(S.step==='tell'&&/tell|ready/.test(Tell.state))stamps();if(S.step==='look')band()};
function paintPlay(){const on=!!M&&!T.held&&running(),k=$('#pk');$('#play').innerHTML=on?(ready(S.p)?MARK.pause+'Pause':'Tuning up'):MARK.play+'Play';k.classList.toggle('on',on);k.setAttribute('aria-label',on?'Pause':'Play')}
function paint(){const st=S.step,c=ctx(),f=st==='tell'&&FT[Tell.state]||FACE[st];$('#screen').classList.toggle('night',st!=='look');
 ['look','make','tell'].forEach(k=>$('#'+k).hidden=k!==st);$$('#steps button').forEach(b=>b.dataset.go===st?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current'));
 $$('.fd').forEach((e,i)=>{const d=DIALS[c][i];e.style.setProperty('--c',st==='make'?KC[GR.indexOf(c)]:st==='look'?KC[i]:f.c);e.querySelector('b').textContent=d[0];e.querySelector('.hi').textContent=d[1];e.querySelector('.lo').textContent=d[2]});
 $$('#keys button').forEach((b,i)=>{b.querySelector('span').textContent=f.k[i];b.querySelector('small').textContent=st==='tell'?'':pickName(i).replace('phone','');b.classList.toggle('lit',st==='make'&&GR[i]===c)});$('#kt').innerHTML=f.t;
 if(st==='tell'){under();$('#dl-tell').hidden=Tell.state==='done';$('#pr').style.visibility=/tell|ready/.test(Tell.state)?'':'hidden';$('#pr').classList.toggle('pulse',Tell.state==='ready')}
 $('#sv').hidden=!(Tell.saver&&st==='tell'&&Tell.state==='done');
 tools();paintPlay();if(st==='look')paintLook();if(st==='make')paintMake();dials()}

/* ---------- the paper, every frame ---------- */
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
function sheet(t,d){const st=Tell.state,rd=Tell.rd,u=V.u;
 if(st==='tell'||st==='ready'){const see=S.out.c/100;let n=0;
  Tell.pg.forEach((g,i)=>{if(!g.t)return;const k=g.t0==null?0:clamp((t-g.t0-700)/4600,0,1),v=see*(1-Math.pow(1-k,2.2));if(Math.abs(v-g.was)>.004||(v!==g.was&&(k===1||!v))){if(n++>1&&st==='tell')return;g.was=v;Paper.inkIn(g.g,g.im,g.t,v)}});
  const A=Tell.act,P=PC(),beat=P.bar===12?6:4,b=T.on?now().g%beat/beat:1,i=Tell.part;let gone=0;
  for(const k of ['you','case']){const m=A[k],e=$('#a-'+k);if(!e)return;const mv=m.show&&m.x<m.to;
   if(mv){const s=(rd.at(Math.max(0,m.x)+6)-rd.at(Math.max(0,m.x)-6))/12;m.x=Math.min(m.to,m.x+d*(m.pose==='run'?.42:.3)/Math.sqrt(1+s*s));if(m.x<m.to)gone=1}
   const x=m.x,on=i<4&&Tell.here&&m.end,y=on?m.end.y:rd.top(Math.max(0,x),6)-4,j=(mv?Math.abs(Math.sin(t/(k==='you'?95:70)))*7:0)+(k==='case'&&t-Tell.hop<260?Math.sin((t-Tell.hop)/260*Math.PI)*20:0);
   e.style.transform=`translate(${x*u}px,${(y-j)*u}px) rotate(${mv?Math.sin(t/(k==='you'?95:70))*2.5:0}deg) scale(${on?m.f*m.s:Paper.ME},${(on?m.s:Paper.ME)*(on&&!still?1-.035*Math.exp(-b*5):1)})`;e.style.opacity=m.show&&see>.04?1:0}
  if(st==='tell'&&i>=0&&i<4&&!Tell.here&&!gone)arrive();
  const dot=$('#dot');if(dot){const x=now().g/PC().L*Paper.LEN;dot.style.opacity=T.on&&rd.kind(x)?1:0;dot.style.transform=`translate(${x*u}px,${rd.at(x)*u}px)`}}
 if(st==='print'&&Tell.run)runs3(t);
 if(st==='done'&&t>Tell.wait){const g=Tell.to-Tell.fold;if(Math.abs(g)>.001){Tell.fold+=Math.sign(g)*Math.min(Math.abs(g),d*.00055,.004+Math.abs(g)*.12);fold(Tell.fold)}else if(Tell.auto===1){Tell.auto=2;Tell.to=.34;Tell.wait=t+900}}}

/* ---------- every frame ---------- */
let t0=performance.now(),fr=[],dt=0;const lb=document.createElement('div');lb.style.cssText='position:absolute;width:16px;height:16px;margin:-8px;border-radius:50%;background:#fff;border:4px solid var(--now);left:-99px';$('#shot').append(lb);
const yAt=x=>{const l=cur().tune.line,i=Math.floor(x*COLS);return l&&l[clamp(i,0,COLS-1)]};
function frame(t){const step=t-t0;if(!T.held)vt+=step;fr.push(step);t0=t;if(fr.length>90)fr.shift();const P=PC();
 if(S.step==='look'&&wl.L&&Math.abs(wl.to-wl.d)>.5){wl.d+=(wl.to-wl.d)*.075+Math.sign(wl.to-wl.d)*.8;if(Math.abs(wl.to-wl.d)<=1.2)wl.d=wl.to;walker()}
 if(ac){const ct=ac.currentTime-lat();while(T.log.length&&T.log[0].t<=ct){const e=T.log.shift();
   if(e.k==='begin'){if(S.step==='tell'&&Tell.state==='hear')showTell()}
   else if(e.k==='end'){const r=Tell.run;if(r&&r.phase==='tune'){r.to(2456,S.out.c/100,S.out.b/100,S.out.a/100);r.phase='last';r.t0=vt}}
   else if(e.k==='bar'){if(e.mode==='tell'&&S.step==='tell'&&Tell.state==='tell'&&e.bar===0){if(e.pass<4)part(e.pass);else whole();mix()}if(e.mode==='hear'&&Tell.state==='hear'){const h=$$('#ear .heard p');if(e.pass===0||h[e.bar]&&!h[e.bar].classList.contains('on'))h[e.bar]&&h[e.bar].classList.add('on')}if(S.step==='make')$$('#bars span').forEach((b,i)=>b.classList.toggle('on',i===e.bar))}
   else if(e.k==='tap'&&S.step==='tell'&&Tell.state==='tell')Tell.hop=vt; // the case hops on your taps
   else if(S.step==='make'&&ct-e.t<.3){const b=$(`#players [data-k="${e.k}"].on`);if(b){b.classList.add('beat');setTimeout(()=>b.classList.remove('beat'),90)}
    if(e.k==='tap'){const i=cur().band.taps.indexOf(e.h),n=$(`.tap[data-i="${i}"]`);if(n){n.classList.remove('hit');void n.offsetWidth;n.classList.add('hit')}}}}
  const x=now().g/P.L;
  if(S.step==='make'){$('#ph').style.left=x*100+'%';const b=$('#bead'),y=drawing?null:yAt(x);if(b){b.style.left=y==null?'-99px':x*100+'%';b.style.top=(y||0)*100+'%'}}
  if(S.step==='look'){const y=T.on?yAt(x):null;lb.style.left=y==null?'-99px':x*100+'%';lb.style.top=(y||0)*100+'%'}
  if(S.step==='tell'&&Tell.state==='hear'){const r=$('#earr');if(r)r.setAttribute('width',now().pass?1000:x*1000)}}
 if(S.step==='tell'&&Tell.rd)sheet(vt,T.held?0:Math.min(60,step||16));
 }
const ro=new ResizeObserver(()=>{if(S.step==='look')buildMap();if(S.step==='tell')fitTable()});ro.observe($('#walk'));ro.observe($('#table'));

window.__fc={get S(){return S},T,Tell,toggle,pause,resume,get M(){return M},get ac(){return ac},now,notes,ready,go,hear,perform,print,whole,jump,fold,visit,own,leaf,SCENTS,Paper,start,wake,mix,paint,heard,commit,key,turn,press,get,set,ctx,DIALS,isOn,names,
 face:()=>S.step==='tell'&&FT[Tell.state]||FACE[S.step],pick:n=>pickName(n).replace('phone',''),kc:i=>S.step==='make'?KC[GR.indexOf(ctx())]:S.step==='look'?KC[i]:'#8FA35F',running,get vt(){return vt},get solo(){return solo},hand:$('#photo'),drop(){drawing=brush=null;if(S.step==='make'&&M)mix(true);if(S.step==='make')ink()},hush(){T.on=false;T.marks=[];if(M)M.cut();paintPlay()},steps:()=>PC().L,bpm:()=>Music.bpmOf(pc(),cur()),all:()=>[...Object.keys(SOUNDS).map(k=>'p_'+k),...Object.keys(Music.SETS)].every(n=>ok[n]),beats(){const L=PC().L,b=PC().bar===12?6:4;return[[0,.8],[b,.5],[b*2,.8],[b*3-2,.5],[b*3,.2]].filter(x=>x[0]<L)},fresh(){STOPS.length=OWN;own.at=null;S=fresh();Tell.job++;Tell.state='none';Tell.run=null;wl.to=wl.d=stops[0]||0;$('#ear').hidden=true;paint();commit();buildMap()},set S_(v){S=v}};
const hot=null;
if(hot&&hot.snapshot)hot.snapshot(()=>({S:JSON.parse(JSON.stringify(S))}));
const boot=()=>{paint();commit();buildMap();window.__fc.frame=frame;tellAll('ready')};
if(hot&&hot.ready)hot.ready(boot);else boot(hot&&hot.data);
}
