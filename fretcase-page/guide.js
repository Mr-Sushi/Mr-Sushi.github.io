/* The words beside the case, step by step, and a finger that can show each step. A step is over when its own thing was done, by either of them. */
export function guide(G){
const {F,C,T}=G,$=s=>document.querySelector(s),room=$('#x-room'),say=$('#x-say'),seam=$('#x-seam'),STOP={};
let at=-1,far=0,tok=0,mode='tour',did={},ok=false,showing=false,taps=0,turns=0,mine=false;const ST=G.state;
const talk=()=>F.Tell.state;

/* ---------- the finger's moves ---------- */
const v3=(x,z,y=C.DECK)=>new T.Vector3(x,y,z);
const own=()=>{const t=++tok;return async ms=>{await G.wait(ms);if(t!==tok)throw STOP}};
const show3=(p,ms)=>G.reach(()=>G.px(typeof p==='function'?p():p),ms);
const M=G.moves={
 async knob(w,n,gap=520,dir=1){const at=a=>v3(C.KNOB[0]+Math.sin(a)*1.75,C.KNOB[1]-Math.cos(a)*1.75,C.TOP.knob);let a=-.9*dir;await show3(at(a),520);await w(60);G.finger(null,1);for(let i=0;i<n;i++){const b=a+dir*26*Math.PI/180;const a0=a;G.spin(dir);await G.tween(230,k=>G.finger(G.px(at(a0+(b-a0)*k)),1));a=b;await w(0);F.turn(dir);await w(gap-230)}G.finger(null,0)},
 async press(w){await show3(v3(...C.KNOB,C.TOP.knob),480);await w(80);G.finger(null,1);G.dip(4,1);await w(170);G.dip(4,0);G.finger(null,0);F.press();await w(120)},
 async fader(w,i,to,ms=800){const y=()=>F.get(F.ctx(),i),p=v=>v3(C.SLOT.x[i],C.SLOT.z0+(C.SLOT.z1-C.SLOT.z0)*v/100,C.TOP.cap);await show3(()=>p(y()),420);await w(40);const a=y();G.finger(null,1);await G.tween(ms,k=>{const v=a+(to-a)*G.ease(k);F.set(F.ctx(),i,v);G.finger(G.px(p(v)),1)});await w(0);if(F.S.step!=='tell')F.heard();if(F.S.step==='make')F.commit();else F.paint();G.finger(null,0)},
 async key(w,i,hold=150){await show3(v3(...C.KEYS[i],C.TOP.key),420);await w(50);G.finger(null,1);G.dip(i,1);F.key(i,1);await G.wait(hold);G.dip(i,0);F.key(i,0);G.finger(null,0);await w(60)},
 // on the photo, in parts of its width and height
 async draw(w,pts,ms=2600){const h=F.hand,ev=a=>({pointerId:-7,at:a,preventDefault(){}}),P=k=>{const s=k*(pts.length-1),i=Math.min(pts.length-2,Math.floor(s)),f=s-i,c=(1-Math.cos(f*Math.PI))/2;return[pts[i][0]+(pts[i+1][0]-pts[i][0])*f,pts[i][1]+(pts[i+1][1]-pts[i][1])*c]};
  await G.reach(()=>G.on2d(h,...pts[0]),520);await w(80);h.onpointerdown(ev(pts[0]));await G.tween(ms,k=>{const a=P(k);G.finger(G.on2d(h,...a),1);h.onpointermove(ev(a))});h.onpointerup(ev(pts[pts.length-1]));G.finger(null,0);await w(0)},
 async tap(w,x,y){const h=F.hand,ev={pointerId:-7,at:[x,y],preventDefault(){}};G.finger(G.on2d(h,x,y),1);h.onpointerdown(ev);h.onpointerup(ev);await w(110);G.finger(null,0)},
 // taps that fall on the beat: wait for the music to get there
 async beat(w,list){for(const [s,y] of list){const L=F.steps();const x=(s+.5)/L;G.reach(()=>G.on2d(F.hand,x,y),220);await G.until(()=>{const g=F.now().g;return g>=s&&g<s+1.6},16000);await M.tap(w,x,y)}},
 async brush(w,a,b,ms=1300){const h=F.hand,ev=a=>({pointerId:-7,at:a,preventDefault(){}});await G.reach(()=>G.on2d(h,...a),480);await w(60);h.onpointerdown(ev(a));await G.tween(ms,k=>{const p=[a[0]+(b[0]-a[0])*G.ease(k),a[1]+(b[1]-a[1])*k+Math.sin(k*9)*.05];G.finger(G.on2d(h,...p),1);h.onpointermove(ev(p))});h.onpointerup(ev(b));G.finger(null,0);await w(0)}};
// a line that suits any of the photos: a hill, a dip, and up at the end
const LINE=G.LINE=[[.03,.66],[.12,.5],[.22,.3],[.33,.24],[.44,.42],[.55,.62],[.66,.6],[.77,.4],[.88,.22],[.97,.14]];

/* ---------- the steps ---------- */
const lidUp=()=>{if(!ST.open||ST.busy)G.now(true)},screenOn=()=>{G.P.screen.material.uniforms.off.value=0;G.live=ST.on=true;G.P.setPower(true);G.need()},dark=()=>{G.live=ST.on=false;F.hush();G.P.setPower(false);G.P.screen.material.uniforms.off.value=1};
const ready=k=>{lidUp();screenOn();if(!sent)G.phone(0,500);if(k&&F.S.step!==k)F.go(k)};
const loud=()=>{F.wake();if(!F.T.on&&!F.T.held&&F.S.step!=='tell')F.start(0)};
let sent=false,near=0;
async function bring(){if(sent)return;sent=true;tok++;G.away();G.spot();F.wake();const p=G.send();await G.wait(G.still?0:3050);G.P.setPower(true);await Promise.all([p,G.power(1)]);G.live=ST.on=true;F.go('look');if(mine&&F.own.at!=null)F.visit(F.own.at,0);else F.start(0);sent=false;G.phone(0,900);if(S[at].id==='walk')step(at+1)}
const S=[
 {id:'open',big:1,view:'closed',h:'FretCase',p:'A suitcase that is a musical sketchbook. Bring home the photos and words from a walk, and make a tune from them with your hands. The case answers with a joke in four pictures, a scent and a small printed zine.',
  set(){dark();G.now(false);G.phone(0,0);G.labels=false},btn:'Open the case',fine:'Best with the sound on. The tour takes about four minutes, and you can leave it at any time.',
  async go(){if(ST.busy)return;F.wake();G.to('whole',1900);await G.open();if(S[at].id==='open')step(1)}},
 {id:'walk',view:'phone',h:'It starts on a walk',p:'On the way, your phone keeps the photos, where you took them, and what you said about them. Back home, the case takes them in.',
  set(){lidUp();dark();G.phone(1);G.spot('phone')},do:()=>'Tap the phone.',must:1,photo:1,async show(w){await show3(()=>G.ph.localToWorld(new T.Vector3(.4,1,1)),700);await w(80);G.finger(null,1);await w(170);G.finger(null,0);bring()},on(k,d){if(k==='touch'&&d==='phone')bring()}},
 {id:'back',done:'Turn on through the walk, or go to the next step.',view:'play',h:'Look back',p:'This is a walk through Newcastle. Every photo already has its own music. The tune follows the edge of what is in the picture, like the line of a roof, and the light and the colours choose the band.',
  set(){ready('look');loud();G.labels=true;G.spot('knob');turns=0},do:()=>'Turn the big knob to go from photo to photo.',async show(w){await M.knob(w,5,760);await w(500)},on(k){if(k==='turn'&&++turns>1)good()}},
 {id:'sound',done:'Try the others too, or go to the next step.',view:'hands',h:'Set how it sounds',p:'Up is always more. The sliders set how fast it goes, how many are playing, and how loud the place is. The keys change what plays: the instrument, the way the band joins in, the sound in the background.',
  set(){ready('look');loud();G.labels=true;G.spot('f0','f1','f2','k0','k1','k2');did={}},do:()=>did.s?'Now press a coloured key.':'Push a slider.',
  async show(w){await M.fader(w,0,78,700);await w(900);await M.fader(w,1,92,900);await w(1300);await M.key(w,0);await w(1700);await M.fader(w,0,55,600);await w(300)},on(k){if(k==='set'&&!did.s){did.s=1;G.spot('k0','k1','k2');words()}if(k==='next'){did.s=1;good()}}},
 {id:'draw',done:'That is your tune. Draw again to change it.',view:'play',h:'Draw your own tune',p:'This is the part you make. Where your line goes up, the tune goes up. Leave a gap and it rests.',
  set(){ready();if(F.S.step==='tell')F.go('make');loud();if(F.S.step==='make'&&F.S.hand!=='tune'){F.S.hand='tune';F.paint()}G.labels=true;G.spot(...(F.S.step==='make'?[]:['knob']))},do:()=>F.S.step==='make'?'Draw a line across the photo on the screen.':'Press the knob to open Music.',
  async show(w){if(F.S.step!=='make'){await M.press(w);await w(900)}if(F.S.hand!=='tune')await M.key(w,0);await M.draw(w,LINE,2800);await w(600)},on(k,d){if(k==='go'){G.spot(...(d==='make'?[]:['knob']));setTimeout(words)}if(k==='drew')good()}},
 {id:'beat',done:'Now it is all there: tune, beat and place.',view:'play',h:'Tap a beat, brush in the place',p:'The keys choose what your hand does on the photo. Yellow draws the tune, green taps a beat, blue brings the sound of the place forward.',
  set(){ready('make');loud();G.labels=true;did={};taps=0;G.spot('k1')},do:()=>did.t?(F.S.hand==='place'?'Brush across a part of the photo.':'Press the blue key.'):F.S.hand==='band'?'Tap the photo a few times, in time with the music.':'Press the green key.',
  async show(w){if(!did.t){if(F.S.hand!=='band')await M.key(w,1);await w(200);await M.beat(w,F.beats());await w(500)}if(F.S.hand!=='place')await M.key(w,2);await M.brush(w,[.52,.45],[.94,.5]);await w(500)},
  on(k){if(k==='tap'&&++taps>2&&!did.t){did.t=1;G.spot('k2')}if(k==='brush')good();setTimeout(()=>{if(!did.t)G.spot(...(F.S.hand==='band'?[]:['k1']));else if(!ok)G.spot(...(F.S.hand==='place'?[]:['k2']));words()})}},
 {id:'listen',view:'play',h:'The case listens',p:'It plays your music once and notices how it moves: where it climbs, where it goes quiet, how it ends. Then it answers with a small joke about something you said on the walk.',
  set(){ready();if(F.S.step==='look')F.go('make');G.labels=true;if(F.S.step!=='tell'){loud();G.spot('knob')}},do:()=>F.S.step==='tell'?'It is listening now.':'Press the knob.',must:1,async show(w){await M.press(w)},on(k,d){if(k==='go'&&d==='tell'){G.spot();good();setTimeout(words)}},tick(){if(/tell|ready/.test(talk()))step(at+1)}},
 {id:'story',done:'You can print it now, or wait for the last page.',view:'play',h:'It tells you what it heard',p:'Your line runs through all four pictures, and the case draws around it while the music plays. Some pages come with a scent. A line that climbs at the end gives a loud ending, a line that falls gives a soft one.',
  set(){ready();if(F.S.step!=='tell')F.go('tell');else if(talk()==='done')F.perform();G.labels=true;G.spot('f2')},do:()=>'Push the third slider down and up: from your line alone to the full page.',
  async show(w){await M.fader(w,2,12,1300);await w(1300);await M.fader(w,2,82,1500);await w(300)},on(k,i){if(k==='set'&&i===2)good()},tick(){if(talk()==='ready')good()}},
 {id:'print',view:'play',h:'It prints',p:'The tune plays once more and the paper comes out in time with it. Move a slider now and it stays on the paper: how much is drawn, how thick your line is, how much scent is marked.',
  set(){ready();if(F.S.step!=='tell')F.go('tell');else if(talk()==='done')F.perform();G.labels=true;G.spot('knob')},do:()=>talk()==='print'?'It is printing. Push the third slider and watch the paper.':'Press the knob.',must:1,
  async show(w){await G.until(()=>/tell|ready|print/.test(talk()));await w(0);if(talk()!=='print')await M.press(w);G.away();await G.until(()=>F.Tell.run&&F.Tell.run.phase==='tune'&&F.Tell.run.x>886);await w(0);await M.fader(w,2,20,900);await w(900);await M.fader(w,2,90,900)},
  on(k){if(k==='print'){G.spot('f2');G.to('paper1',1700);near=1;good();setTimeout(words,30)}if(k==='done')setTimeout(()=>S[at].id==='print'&&step(at+1),900)},tick(){if(near&&G.pp.len>24){near=0;G.to('paper',2600)}}},
 {id:'fold',done:'The case plays it again.',view:'paper',h:'Take it with you',p:'The strip folds along its marks into a zine of five small pages. Put it on the tray, today or in a year, and the case plays it again. The little shelf behind the tray keeps the others.',
  set(){G.labels=false;G.spot()},do:()=>'Tap the paper to fold it.',must:1,async show(w){await show3(()=>new T.Vector3(C.MOUTH.x,.1,23),600);await w(60);G.finger(null,1);await w(160);G.finger(null,0);G.away();G.foldUp()},on(k){if(k==='lift')G.to('air',1500);if(k==='tray'){G.to('tray',1500);G.spot('tray');good();setTimeout(()=>{if(S[at].id==='fold')G.spot()},3500)}}},
 {id:'end',view:'whole',h:'That is FretCase',p:'The tune is yours, made by hand from your own walk. The joke, the drawings and the scent are how the case answers it. Nobody has to read music or play an instrument.',
  set(){G.labels=true;G.spot()},btn:'Play on',async go(){setMode('free')},more:['Start again',async()=>{if(ST.busy)return;dark();G.need();G.labels=false;G.to('closed',2400);await G.shut();F.fresh();mine=false;G.kept.splice(0).forEach(k=>k.removeFromParent());G.pp.clear();far=0;step(0)}],credit:1,fine:'This is a prototype. The walk, the words and the scents are examples, and the jokes on this page were written in advance. In the case, an AI model will write them on the spot.'}];

/* ---------- the page ---------- */
// what is heard on this page and who made it. ATTRIBUTION.md says the same
const CREDITS='<p class="x-credit">Instruments: <a href="https://archive.org/details/SalamanderGrandPianoV3" target="_blank" rel="noopener">Salamander Grand Piano</a> by Alexander Holm and <a href="https://github.com/nbrosowsky/tonejs-instruments" target="_blank" rel="noopener">tonejs-instruments</a>, both <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a>, cut and tuned here. Background sounds: from the <a href="https://github.com/remvze/moodist" target="_blank" rel="noopener">Moodist</a> collection, under the Pixabay licence or CC0. Type: Fraunces and Inter. 3D: three.js.</p>';
let shownAt=-2;
function words(){const s=S[at];if(!s)return;const d=$('#x-do');if(shownAt===at&&d){const t=ok&&s.done?s.done:s.do();if(d.textContent!==t)d.textContent=t;d.classList.toggle('ok',ok&&!!s.done)}else{shownAt=at;say.className=s.big?'big':'';say.innerHTML=`<h2>${s.h}</h2><p>${s.p}</p>${s.do?`<p id="x-do">${s.do()}</p>`:''}<div id="x-btn"></div>${s.fine?`<p class="x-fine">${s.fine}</p>`:''}${s.credit?CREDITS:''}`}
 const b=$('#x-btn');b.replaceChildren();const add=(t,c,f)=>{const e=document.createElement('button');e.className='x-b '+c;e.textContent=t;e.onclick=f;b.append(e)};
 if(s.btn)add(s.btn,'main',()=>{F.wake();s.go()});const own=()=>s.photo&&!showing&&add(mine?'Another photo of yours':'Use your own photo','quiet',choose);if(s.more)add(s.more[0],'',s.more[1]);
 if(s.show){if(!ok||showing){if(!showing)add(s.must?'Do it for me':'Show me','main',()=>{F.wake();demo()})}if(!s.must)add('Next',ok&&!showing?'main':'quiet',()=>{F.wake();step(at+1)});else if(s.id==='fold'&&ok)add('Next','main',()=>step(at+1));if(ok&&!showing&&!s.must)add('Show me','quiet',()=>{F.wake();demo()})}own()}
const good=()=>{if(ok)return;ok=true;G.spot(...(S[at].id==='print'?['f2']:[]));words()};
async function demo(){const w=own();showing=true;words();try{await S[at].show(w)}catch(e){if(e!==STOP)throw e}finally{if(tok&&showing){showing=false;G.away();words()}}}
function seams(){seam.innerHTML=S.map((s,i)=>`<button data-i="${i}" class="${i<at?'was':''}" ${i===at?'aria-current="step"':''} ${i>far?'disabled':''} title="${s.h}" aria-label="${s.h}"></button>`).join('')}
seam.onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;F.wake();let i=+b.dataset.i;if(S[i].id==='fold'&&G.pp.state!=='out')i--;step(i)};
function step(i,quiet){i=Math.max(0,Math.min(S.length-1,i));tok++;showing=false;G.away();at=i;far=Math.max(far,i);ok=false;const s=S[i];if(!quiet)s.set();if(mode!=='tour'){mode='tour';marks()}words();seams();if(!quiet)G.to(s.view,1400)}
/* a photo from whoever is here. It is read in the browser and goes nowhere else */
const file=$('#x-file'),pill=$('#x-pill');let pillT=0;const tell=(t,busy)=>{pill.textContent=mode==='tour'?'':t;clearTimeout(pillT);if(!busy)pillT=setTimeout(()=>pill.textContent='',7000);const e=$('#x-note')||mode==='tour'&&say.appendChild(Object.assign(document.createElement('p'),{id:'x-note',className:'x-fine'}));if(e){e.setAttribute('role','status');e.textContent=t}};
const choose=()=>{F.wake();file.click()};
async function take(f){if(!f)return;if(!/^image\//.test(f.type)&&!/\.(heic|heif|jpe?g|png|webp|avif)$/i.test(f.name))return tell('That file is not a photo.');tell('Looking for a line in your photo',true);
 try{const p=await F.own(f);mine=true;tell('');if(mode==='tour'&&S[at].id==='walk'){await G.show(p.src);return bring()}if(mode==='film')setMode('free');if(!G.live){lidUp();screenOn()}if(F.S.step!=='look')F.go('look');F.visit(p.at,0);if(mode==='tour'&&at<2)step(2)}catch(e){console.warn(e);tell('This browser could not open that photo. A JPG works everywhere.')}}
file.onchange=()=>{const f=file.files[0];file.value='';take(f)};addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',e=>{e.preventDefault();take(e.dataTransfer.files[0])});
/* four ways to be here: the tour, the names of the parts, just playing, and the video */
const v=(x,y,z)=>new T.Vector3(x,y,z),pins=[],anchor={screen:()=>G.P.screen.getWorldPosition(v()),fader:()=>v3(0,C.SLOT.z1-.6),key:()=>v3(...C.KEYS[1],C.TOP.key),knob:()=>v3(...C.KNOB,C.TOP.knob),play:()=>v3(...C.PLAY,C.TOP.play),vent:()=>v3(...C.VENT[1],C.TOP.vent),printer:()=>v3(11.7,-4.6,C.DECK+1.9),tray:()=>v3(C.TRAY[0],C.TRAY[1]+1,C.TOP.book),shelf:()=>v(-11.4,20.4,2.6),latch:()=>v(11,11.4,12.6),foot:()=>v(13,1,-18),switch:()=>v(18.4,5.2,-1.2),inside:()=>v(0,9.6,12.1)};
const RINGS={fader:['f0','f1','f2'],key:['k0','k1','k2'],knob:['knob'],play:['play'],vent:['v0','v1','v2'],tray:['tray']},LOOK={foot:'back',switch:'right',inside:'inside',vent:'desk'};
let part=null;function pick(k,move=true){const was=LOOK[part]||'whole';part=k;document.querySelectorAll('[data-part]').forEach(e=>e.classList.toggle('on',e.dataset.part===k));G.spot(...(RINGS[k]||[]));const to=LOOK[k]||'whole';if(k&&move&&to!==was)G.to(to,1100);if(!!G.P.glass!==(k==='inside'))G.glass(k==='inside')}
const see=k=>{const w=LOOK[part]||'whole',a=LOOK[k];return w==='inside'?k===w:a&&a!=='inside'?w===a:w==='whole'||w==='desk'&&!/latch|inside/.test(k)}; // from here
/* The video lies over the case. Until it is put away, the case is neither drawn nor heard, and goes on afterwards from where it was. /fretcase/#video opens it. */
const film=$('#x-film'),reel=film&&film.querySelector('video'),stage=$('#x-stage');let was='tour',hushed=false;
function roll(on){if(!film||on!==film.hidden)return;film.hidden=!on;G.asleep=stage.inert=on;
 if(on){reel.poster=reel.dataset.poster;reel.preload='metadata';hushed=F.T.on&&!F.T.held;if(hushed)F.pause()}else{reel.pause();reel.blur();if(hushed)F.resume();G.need(1)}
 history.replaceState(history.state,'',on?'#video':location.pathname+location.search)}
const keys=e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;if(e.key==='Escape'){if(!document.fullscreenElement){setMode(was);document.querySelector(`#x-more [data-m=${was}]`).focus()}}else if(e.key===' '?e.target===document.body:/^[kp]$/i.test(e.key)){e.preventDefault();reel.paused?reel.play():reel.pause()}};
if(film){film.querySelector('button').onclick=()=>setMode('tour');
 film.querySelector('source').onerror=()=>{const [a,b]=film.querySelectorAll('p');a.hidden=true;b.hidden=false};
 addEventListener('hashchange',()=>{if(location.hash==='#video'&&mode!=='film')setMode('film')})}
function setMode(m){if(m==='film'&&mode!=='film')was=mode;tok++;showing=false;G.away();mode=m;pick(null,false);roll(m==='film');if(m==='film'){marks();return}
 if(m==='tour'){marks();step(at<0?0:at===S.length-1?0:at,at>=0&&at<S.length-1);return}
 lidUp();G.phone(0,500);if(!G.live){screenOn();F.go('look');F.wake();F.start(0)}G.labels=m==='free';bar();shownAt=-2;marks();
 if(m==='parts'){say.className='';say.innerHTML='<h2>The parts</h2><div id="x-parts">'+Object.entries(G.PARTS).map(([k,[n,t]])=>`<button data-part="${k}"><b>${n}</b>${t}</button>`).join('')+CREDITS+'</div>';seam.innerHTML='';say.onclick=e=>{const b=e.target.closest('[data-part]');if(b)pick(b.dataset.part)};say.onpointerover=null;part=null;G.to('whole',1200);pick('screen')}else{say.onpointerover=say.onclick=null;G.to('play',1200)}}
function marks(){room.classList.toggle('free',mode==='free');room.classList.toggle('parts',mode==='parts');room.classList.toggle('film',mode==='film');document.querySelectorAll('#x-more button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===mode));pins.splice(0).forEach(p=>p.e.remove());if(mode!=='parts')say.onpointerover=null;
 if(mode==='parts')for(const k in anchor){const e=G.lab('x-part',`<span>${G.PARTS[k][0]}</span>`);e.dataset.part=k;e.onclick=()=>pick(k);e.onpointerenter=v=>v.pointerType==='mouse'&&!LOOK[k]&&!LOOK[part]&&pick(k);pins.push({k,e})}}
document.querySelector('#x-more').onclick=e=>{const b=e.target.closest('button');if(b&&e.detail)b.blur();if(b&&b.dataset.m!==mode)setMode(b.dataset.m);if(mode==='film'){reel.play().catch(()=>{});reel.focus({preventScroll:true})}};
document.querySelector('#x-view').onclick=async e=>{const b=e.target.closest('button');if(!b)return;if(e.detail)b.blur();const k=b.dataset.v,a=b.dataset.a;if(k){if(!ST.open&&!ST.busy)await reopen();G.to(k,900)}
 if(a==='own')choose();if(a==='inside'){const on=!G.P.glass;if(!ST.open)await reopen();G.glass(on);G.to(on?'inside':'play',900)}if(a==='shut'){if(ST.busy)return;if(ST.open){dark();G.need();G.labels=false;G.to('closed',2300);await G.shut();bar()}else reopen()}};
const reopen=async()=>{if(ST.busy)return;F.wake();G.to('whole',1900);await G.open();screenOn();await G.power(1,500);G.labels=true;bar();if(F.S.step==='tell')F.go('make');else F.start(0);G.to('play',1100)};
function bar(){const b=$('#x-view [data-a=shut]');if(b)b.textContent=ST.open?'Shut the case':'Open the case';const g=$('#x-view [data-a=inside]');if(g)g.setAttribute('aria-pressed',!!G.P.glass)}
G.on.bar=k=>{if(k==='glass')bar()};
// the names of what is inside, while the walls are glass
const TAGS=[['Air pumps',[-11.6,6.9,2.2]],['Circuit board',[6.8,4.4,-4.9]],['Battery',[12.8,3.9,4.4]],['Weights',[-12.3,8.4,11.2]]].map(([t,p])=>({e:G.lab('x-tag',t),p:v(...p)}));
G.after=()=>{const gl=G.P.glass>.6;for(const t of TAGS){if(t.on!==gl){t.on=gl;t.e.classList.toggle('on',gl)}if(G.P.glass){const [x,y]=G.px(t.p);t.e.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`}}for(const p of pins){const [x,y]=G.px(anchor[p.k]());p.e.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;const h=!see(p.k);if(p.e.hidden!==h)p.e.hidden=h}};
// someone who goes on by the buttons on the screen takes the guide along
const jump=(id,then)=>setTimeout(()=>{step(S.findIndex(s=>s.id===id));if(then)then()});
G.on.guide=(k,...d)=>{if(mode!=='tour')return;const id=S[at].id;
 if(k==='go'&&d[0]==='make'&&/back|sound/.test(id))return jump('draw');if(k==='go'&&d[0]==='tell'&&/back|sound|draw|beat/.test(id))return jump('listen',()=>good());
 if(k==='print'&&/listen|story/.test(id))return jump('print',()=>S[at].on('print'));if(S[at].on)S[at].on(k,...d)};
G.tick=()=>{if(mode==='tour'&&S[at].tick)S[at].tick()};
G.hands=()=>{if(showing){tok++;showing=false;F.drop();G.away();words()}};
marks();step(0);if(film&&location.hash==='#video')setMode('film');
// a tap on the latches or the lid
const open=()=>{if(mode==='tour'&&S[at].id==='open')S[0].go();else if(mode==='free')reopen()};
return{step,setMode,keys,S,demo,open,take,get at(){return at},get ok(){return ok},get mode(){return mode},M,bring}}
