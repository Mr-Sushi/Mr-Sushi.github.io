/* FretCase, the band for a photo: what the photo looks like decides who plays along with the line, and how.
   In: a photo, and the line that outline.js found in it. Out: which of the twelve pieces in music.js, who plays the tune,
   and where all nine sliders start. The same photo always gives the same music.

   In the photo                                  In the music
   the line, how often it turns                  how fast, how many notes
   the line, round or full of corners            long notes or short ones
   light or dark                                 bright or dark chords, a higher or a lower key
   warm or cool, strong colours or pale          the style and who plays the tune
   how much there is to see, from left to right  how many play, and in which of the four bars they are busy
   how much of it is sky                         near or far away
   water, green, grey, sky                       the background, where the phone has not recorded one

   No library and no network. It takes about ten milliseconds. */
const Band=(()=>{
const W=240,H=150,N=W*H,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));

/* ---------- the look of a photo, everything from 0 to 1 ----------
   rgba: 240 x 150 pixels of the part that is on the screen. found: what Outline gave for the same part */
function look(rgba,found){
 const[L,A,B]=Outline.lab(rgba),sky=found.sky,part=[0,0,0,0];let light=0,strong=0,warm=0,over=0,up=0,water=0,green=0,dark=0;
 for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){const see=Math.min(12,found.busy[i])/12,above=sky&&y/H<sky[x];
  light+=L[i];strong+=Math.min(60,Math.hypot(A[i],B[i]));warm+=clamp((B[i]+.6*A[i])/40,-1,1);part[(x*4/W)|0]+=see*4/N;if(L[i]<25)dark++;
  if(above){over++;up+=L[i]}else{if(A[i]<-6&&B[i]>6)green++;if(B[i]<-5&&y>H*.35&&see<.45)water++}}
 // the line: how often it goes from up to down or back, how many corners it has, how far it reaches
 const p=found.line;let turn=0,corner=0,way=0,at=null,lo=1,hi=0;
 for(let i=0;i<p.length;i++){if(!p[i]){at=null;way=0;continue}const y=p[i][1];lo=Math.min(lo,y);hi=Math.max(hi,y);
  if(i>1&&p[i-1]&&p[i-2]){const a=Math.atan2(y-p[i-1][1],(p[i][0]-p[i-1][0])*1.6),b=Math.atan2(p[i-1][1]-p[i-2][1],(p[i-1][0]-p[i-2][0])*1.6);if(Math.abs(a-b)>.9)corner++}
  if(at==null)at=y;else{const d=y-at;if(Math.sign(d)===way)at=y;else if(Math.abs(d)>.03){if(way)turn++;way=Math.sign(d);at=y}}}
 // night: the sky itself is dark. A sunset has a dark ground too, but not a dark sky
 const full=part.reduce((a,b)=>a+b)/4,s=strong/N/60,night=over>N*.12?clamp((40-up/over)/14):clamp((dark/N-.3)/.5);
 return{move:clamp(.05+.45*clamp(turn/14+corner/32)+.35*clamp((full-.15)/.3)+.2*clamp(s/.6)),light:clamp((light/N/100-.25)/.45),warm:clamp((warm/N+.6)/1.4),
  round:clamp((1-corner/12)*clamp((hi-lo)/.3)*.75+(found.by==='curve'?.25:0)),strong:clamp(s/.6),open:clamp((over/N+.6*water/N)/.6),
  water:clamp(water/N/.25)*clamp((over/N-.1)/.06)*(1-night),night,green:clamp(green/N/.3),sky:over/N,full:clamp((full-.15)/.3),part:part.map(v=>v/(full||1))}}

/* ---------- which photo each piece goes with ----------
   0 to 3 were written for four real photos, so those rows are what the photos measure. The others say what the style feels like */
const KEYS=['move','light','warm','round','strong','open','water','night','green'],WEIGHT=[1.2,1.2,1,.7,.9,.6,.5,.6,.6];
const FOR=[[.32,.95,.43,.65,.05,.5,.1,0,0,.5], // stadium: pale, huge, a few long lines
 [.62,.84,.21,.15,.62,.85,.1,0,0,.5],          // square: sunny, full of corners
 [.55,.52,.13,.2,.95,.9,.1,0,0,.2],            // keep: old walls against a deep sky
 [.6,.74,.27,.4,.5,.6,1,0,.1,.85],             // river: water, cool and light
 [.6,.8,.5,.4,.4,.35,0,0,.1,.5],               // pop: a bright day among people
 [.3,.42,.88,.75,.7,.55,0,.1,0,.4],            // ballad: warm light, close by
 [.45,.45,.62,.4,.4,.35,0,.1,.6,.5],           // folk: grass, wood, a village
 [.4,.22,.45,.35,.2,.25,0,.4,0,.4],            // lo-fi: dim and grey, indoors or in the rain
 [.3,.8,.35,.7,.7,.85,.8,0,.1,.3],             // bossa nova: the sea and the sun
 [.42,.75,.58,.92,.25,.3,0,0,.1,.6],           // waltz: arches and domes
 [.48,.06,.38,.35,.5,.75,0,1,0,.2],            // swing: the city at night
 [.8,.3,.55,.2,.9,.3,0,.6,.1,.8]];             // disco: every colour at once
/* who may sing each piece: the first is its own, the others are about as loud in that band and no strangers to the style.
   SINGS says which photo suits which of them: move, light, warm, round, open */
const MAY=['horn piano harp','xyl harp horn','cello flute horn','flute harp horn','piano xyl horn','cello flute horn','flute harp xyl','xyl harp flute','flute xyl horn','harp flute xyl','xyl harp','horn xyl piano'].map(x=>x.split(' '));
const SINGS={horn:[.3,.85,.45,.55,.5],xyl:[.65,.75,.35,.15,.6],cello:[.4,.3,.5,.4,.6],flute:[.55,.8,.25,.45,.8],piano:[.5,.45,.55,.5,.2],harp:[.35,.7,.7,.9,.4]};

/* photo: what the phone knows about it, all of it optional. A mood word that fits a piece decides the style, and the first sound the background.
   used: the pieces this walk has had already; those have to fit better to come again */
function choose(l,{photo={},used=[]}={}){
 const words=[].concat(photo.mood||[]).map(w=>String(w).trim().toLowerCase()),told=words.some(w=>Music.FITS.some(f=>f[0].includes(w)));
 const far=r=>Math.sqrt(KEYS.reduce((s,k,i)=>s+WEIGHT[i]*(r[i]-l[k])**2,0)),piece=told?Music.bandFor(photo,used):FOR.map((r,n)=>[far(r)+.25*used.filter(u=>u===n).length,n]).sort((a,b)=>a[0]-b[0])[0][1];
 const {tune,band,place}=Music.PIECES[piece].base9,r=FOR[piece],more={full:l.full-r[9]};KEYS.forEach((k,i)=>more[k]=l[k]-r[i]);
 // every piece keeps its own first setting for the photo it was written for, and moves away from it as far as this photo does
 const set=(v,lo,hi)=>Math.round(clamp(v,lo,hi))||0,by=MAY[piece].map((k,n)=>[['move','light','warm','round','open'].reduce((s,q,i)=>s+(SINGS[k][i]-l[q])**2,n?0:-.2),k]).sort((a,b)=>a[0]-b[0])[0][1];
 return{piece,
  tune:{a:set(tune.a+55*more.move,12,88),b:tune.b,c:set(tune.c+40*more.round,16,90),by},
  band:{a:set(band.a+40*more.full,40,96),b:set(band.b+40*more.full,14,88),c:set(band.c+45*more.move,24,76),key:set(10*more.light+6*more.warm,-4,4),shape:l.part.map(v=>set((v-1)*60,-38,38))},
  place:{a:place.a,b:set(place.b+60*more.light,10,94),c:set(place.c+50*more.open,8,90),kind:kindOf(l,photo)}}}
function kindOf(l,photo){const s=[].concat(photo.sounds||[]).map(x=>String(x).trim().toLowerCase()).find(x=>Music.SOUNDS[x]);if(s)return s;
 return l.water>.5?'water':l.green>.3&&l.night<.5?'birds':l.warm>.85?'fire':l.light<.4&&l.strong<.3&&l.sky>.05?'rain':l.full>.85?'people':'wind'}

/* img: an <img>, a canvas or an ImageBitmap */
function fromPhoto(img,{found=Outline.fromImage(img),photo,used}={}){const[w,h]=Outline.size(img),c=found.cut;return choose(look(Outline.pixels(img,[c[0]*w,c[1]*h,c[2]*w,c[3]*h],W,H),found),{photo,used})}
return{fromPhoto,look,choose,FOR}})();
if(typeof module!=='undefined')module.exports=Band;
