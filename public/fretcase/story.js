/* FretCase, the listener. It reads what was really played, part by part, and answers with one joke in four pictures.
   What was said at the place is what the joke is about; what was played decides how it goes.
   Claude writes it where the page may ask it; otherwise the simple version below does, by the same rules. */
const Story=(()=>{
const WORDS={up:'climbs',down:'falls',arch:'goes up and over',dip:'dips and comes back',wave:'cannot sit still',level:'stays level',high:'stays high up',low:'stays down low'};
const DIR={up:'up',arch:'up',wave:'up',high:'up',down:'down',dip:'down',low:'down',level:'level',gap:'level'};
const ENDS={up:'big',down:'softly',level:'with a straight face'};

/* ---------- what it hears: only facts, all measured ---------- */
function listen(p,st){
 const line=st.tune.line||[],n=Music.COLS/4,parts=[],{the}=Music.SOUNDS[st.place.kind];
 for(let b=0;b<4;b++){
  const seg=line.slice(b*n,b*n+n),v=seg.filter(y=>y!=null).map(y=>(1-y)*11),mine=(st.tune.mine||[]).slice(b*n,b*n+n).filter(Boolean).length>v.length*.5&&v.length>0;
  const taps=st.band.taps.filter(t=>Math.floor(t.s/(Music.PIECES[p].bar))===b).length,wash=(st.place.wash||[]).slice(b*n,b*n+n).filter(Boolean).length>n*.3;
  let shape='gap';
  if(v.length>=n*.18){const k=Math.max(2,Math.round(v.length*.14)),avg=a=>a.reduce((x,y)=>x+y,0)/a.length,a=avg(v.slice(0,k)),z=avg(v.slice(-k)),mx=Math.max(...v),mn=Math.min(...v),m=avg(v),up=mx-Math.max(a,z),dn=Math.min(a,z)-mn;
   shape=up>=2&&dn>=2?'wave':up>=2.2?'arch':dn>=2.2?'dip':z-a>=1.5?'up':a-z>=1.5?'down':m>7?'high':m<3.4?'low':'level'}
  const who=mine?'your line':'the line';
  let words=shape==='gap'?`no tune here, only ${the}`:`${who} ${WORDS[shape]}`;
  if(taps)words+=`, ${taps===1?'one tap':taps+' taps'}`;
  if(wash&&shape!=='gap')words+=`, ${the} ${/s$|people/.test(the)?'come':'comes'} forward`;
  parts.push({shape,mine,taps,wash,words})}
 const P=Music.PIECES[p],bpm=Math.round(Music.bpmOf(p,st)),lv=k=>st.off[k]!=null?!st.off[k]:Music.enter(st)[k]+5<=st.band.a;
 const players=[['tune',Music.LEADS[st.tune.by].name],['ch',P.chords[1]],['bs',P.bass[1]],['bt',P.beat],['st',P.extra[1]]].filter(([k])=>k==='tune'?!st.off.tune:lv(k)).map(x=>x[1]);
 const pace=bpm<62?'very slow':bpm<80?'slow':bpm<102?'at walking pace':bpm<124?'quick':'very quick',light=st.place.b<22?'very dark':st.place.b<42?'dark':st.place.b<66?'warm':'bright',far=st.place.c>68?'far away':st.place.c>36?'a little way off':'close by';
 const loud=st.off.place||st.place.a<25?'':st.place.a>62?`${the} ${/s$|people/.test(the)?'are':'is'} louder than the band`:`you can hear ${the}`;
 return{parts,bpm,pace,light,far,players,loud,kind:st.place.kind,lead:Music.LEADS[st.tune.by].name,quick:bpm>=104,dark:st.place.b<42,way:Music.WAYS[st.band.style],end:DIR[parts[3].shape],mine:parts.filter(x=>x.mine).length,taps:st.band.taps.length}}

/* ---------- the simple version: a joke for each thing that was said, with three ways to end ----------
   J(words, view of the photo, you, the case, {thing, sky, order: y you, c case, t thing}) */
const J=(line,view,you,kase,{order='yct',...x}={})=>({line,view,you,case:kase,thing:'none',sky:'none',sign:'',scent:'none',why:'',...x,order:[...order+'yct'].filter((c,i,a)=>a.indexOf(c)===i).map(c=>({y:'you',c:'case',t:'thing'}[c]))});
const BOOK={
 stadium:[
  {title:'Shh',panels:[J('It was quiet. The case liked that.','wide','stand','sit'),J('It asked a gull to keep it down.','roof','stand','shh',{thing:'seagull'}),J('Then it asked my shoes.','stairs','shoes','shh',{order:'cy'})],
   up:J('Then it sneezed.','tower','wow','sneeze',{order:'cy',sky:'flock',scent:'smoke',why:'old fireworks, under the seats'}),
   down:J('Then it fell asleep, and snored.','rows','ears','sleep',{scent:'coffee',why:'for whoever has to stay awake'}),
   level:J('Then my stomach said something.','rows','shrug','cross',{scent:'coffee',why:'somewhere warm, with pies'})},
  {title:'Every seat',panels:[J('So many empty seats.','rows','point','stand',{order:'cy',thing:'seats',fy:1}),J('The case sat in one, to help.','wide','stand','sit',{thing:'seats'}),J('Then the next one. And the next one.','roof','think','jump',{thing:'seats'})],
   up:J('At midnight it started on row two.','tower','sleep','jump',{thing:'seats',sky:'moon',scent:'coffee',why:'the last of the flask'}),
   down:J('So I took the one beside it.','stairs','sit','sit',{thing:'seats',sky:'moon',scent:'coffee',why:'one flask, two seats'}),
   level:J('Then it got to mine.','tower','sit','stand',{order:'cy',thing:'seats',fc:1,fy:-1,scent:'coffee',why:'I had only just sat down'})}],
 square:[
  {title:'First',panels:[J('Everyone was late for something.','square','sit','sit',{thing:'rush'}),J('We were not. The case felt left out.','column','sit','sad'),J('So we were late too.','dome','run','run',{order:'cy'})],
   up:J('We came first. We won the cup.','wide','clap','hold',{thing:'cup',scent:'coffee',why:'first prize'}),
   down:J('We got there. It was shut.','statue','shrug','sad',{order:'ytc',thing:'sign',sign:'SHUT',sky:'moon',scent:'coffee',why:'from the wrong side of the door'}),
   level:J('Now there is a queue behind us.','wide','stand','stand',{order:'tyc',thing:'queue',fy:1,fc:1,scent:'coffee',why:'somebody back there has one'})},
  {title:'Nearly ready',panels:[J('A busker was tuning up.','square','stand','stand',{thing:'busker'}),J('We sat down to wait.','column','sit','sit',{thing:'busker'}),J('He was very careful.','dome','sit','sit',{thing:'busker',sky:'moon'})],
   up:J('At midnight he began.','wide','sleep','sleep',{order:'yct',thing:'player',scent:'coffee',why:'it would have helped'}),
   down:J('When he was in tune, he went home.','statue','wave','sit',{thing:'lamp',sky:'moon',fy:1,scent:'smoke',why:'the square, after closing'}),
   level:J('We clapped. It was a fine tuning.','wide','clap','proud',{thing:'busker',scent:'coffee',why:'we bought him one'})}],
 keep:[
  {title:'Like it was nothing',panels:[J('A train went past the castle.','wide','stand','stand',{thing:'train'}),J('It did not even look up.','flag','stand','cross'),J('So the case stopped the next one.','foot','wow','stop',{order:'tcy',thing:'train'})],
   up:J('Everybody got out to say sorry.','tower','shrug','proud',{order:'tcy',thing:'queue',scent:'smoke',why:'hot brakes and red faces'}),
   down:J('Now it goes past on tiptoe.','window','sleep','shh',{order:'tcy',thing:'train',sky:'moon',scent:'smoke',why:'the last fire in the keep'}),
   level:J('It is a station now.','tower','sit','sit',{thing:'sign',sign:'CASTLE',scent:'coffee',why:'from the platform cafe'})},
  {title:'The cold side',panels:[J('The stone was warm on one side.','foot','stand','stand',{order:'cyt',thing:'tower',sky:'sun'}),J('The case tried the other side.','window','stand','cold',{order:'ytc',thing:'tower',fc:1}),J('So it borrowed my scarf.','flag','cold','proud',{order:'ytc',thing:'scarved'})],
   up:J('And then my hat.','tower','colder','proud',{order:'ytc',thing:'dressed',scent:'smoke',why:'a fire I could have used'}),
   down:J('Now I was warm on one side.','wide','bare','sit',{order:'cyt',near:1,thing:'scarved',sky:'moon',scent:'smoke',why:'somebody lit a fire down there'}),
   level:J('The castle has not given it back.','wide','cold','stand',{order:'cyt',thing:'scarved',scent:'coffee',why:'the next best thing to a scarf'})},
  {title:'The new guard',panels:[J('Nobody was looking out.','tower','up','stand',{order:'cy'}),J('The case took the job.','wide','clap','duty'),J('It looked out all day.','flag','sit','duty',{sky:'sun',fc:1,fy:1})],
   up:J('It saw a gull. It called everybody.','foot','wow','duty',{order:'tcy',thing:'guards',sky:'gull',fc:1,scent:'smoke',why:'every torch in the castle'}),
   down:J('After dark, it looked out for me.','window','sleep','duty',{order:'cy',sky:'moon',scent:'smoke',why:'a small fire, kept going'}),
   level:J('At six it reported one tourist.','foot','shrug','point',{order:'cy',scent:'coffee',why:'the end of the shift'})}],
 river:[
  {title:'Lost at five',panels:[J('We lost count at five.','wide','think','stand'),J('The case went back to look for it.','old','stand','look',{fc:1,fy:1}),J('It asked everyone.','deck','stand','talk',{thing:'seagull'})],
   up:J('It came back with a six.','arch','wow','hold',{thing:'six',scent:'sea',why:'it had been in the water'}),
   down:J('We found it under the last bridge.','curve','stand','shh',{thing:'lost',sky:'moon',fc:-1,scent:'sea',why:'low tide, and nobody about'}),
   level:J('Somebody had handed it in.','arch','clap','hold',{thing:'five',scent:'sea',why:'still a little damp'})},
  {title:'Some for later',panels:[J('The river was very quiet.','wide','sit','sit',{thing:'boat'}),J('The case packed some for later.','deck','stand','open',{fc:1,fy:1,scent:'sea',why:'river, and nobody talking'}),J('It was heavier than it looked.','curve','carry','none')],
   up:J('At home we let it out.','old','wow','open',{thing:'gull',scent:'sea',why:'it came with the gull'}),
   down:J('We opened it at bedtime.','arch','sleep','open',{order:'cy',sky:'moon',scent:'sea',why:'the river, all night'}),
   level:J('The neighbours came to complain.','arch','shrug','shh',{order:'tcy',thing:'queue',scent:'coffee',why:'they brought their cups'})}],
 // for a photo of one's own, whatever is in it
 own:[
  {title:'Past it',panels:[J('I nearly walked past it.','wide','point','stand'),J('The case tried walking past it.','close1','stand','walk'),J('Then it came back and tried again.','close2','sit','run',{order:'cy'})],
   up:J('By six there was a queue.','close3','shrug','proud',{order:'yct',thing:'queue',scent:'coffee',why:'somebody had started selling it'}),
   down:J('The last time, it stayed.','close4','sit','sit',{sky:'moon',scent:'smoke',why:'an evening, not far off'}),
   level:J('It can be done, it says. Just about.','close3','think','duty',{order:'cy',scent:'coffee',why:'after the ninth time round'})},
  {title:'One more',panels:[J('I took one more picture.','wide','point','stand',{order:'cy'}),J('The case wanted to be in it.','close1','point','proud'),J('Then in the next one. And the next.','close2','stand','jump',{order:'cy'})],
   up:J('Then everybody did.','close3','wow','proud',{order:'yct',thing:'crowd',scent:'coffee',why:'they made an afternoon of it'}),
   down:J('In the last one it is asleep.','close4','sit','sleep',{sky:'moon',scent:'smoke',why:'the day, cooling down'}),
   level:J('None of them shows the view.','close3','shrug','stand',{order:'cy',near:1,scent:'coffee',why:'my other hand was busy'})},
  {title:'For scale',panels:[J('It looked bigger on the day.','wide','think','look'),J('The case stood in front, for scale.','close1','stand','proud',{order:'cy'}),J('Then it made itself smaller.','close2','shrug','sit',{order:'cy'})],
   up:J('Then it asked a whale.','close3','wow','point',{order:'yct',thing:'whale',scent:'sea',why:'it came straight from work'}),
   down:J('I said it was big enough.','close4','sit','sit',{sky:'moon',scent:'smoke',why:'somebody lit a fire near there'}),
   level:J('It is four cases high.','close3','stand','point',{order:'ytc',thing:'sign',sign:'4 CASES',scent:'coffee',why:'measuring is thirsty work'})}]};
function simple(stop,h,say=0,turn=0){
 const B=BOOK[stop.id][say]||BOOK[stop.id][0],E=['up','down','level'],end=E[(E.indexOf(h.end)+turn)%3],own={rain:'rain',birds:'flock',wind:'wind'}[h.kind];
 const panels=[...B.panels,B[end]].map((x,i)=>({...x,line:h.parts[i].shape==='gap'&&i<3?'':x.line,sky:x.sky==='none'&&own&&h.parts[i].wash?own:x.sky}));
 const like=h.quick?(h.dark?'somebody looking for the right door':'somebody late, and not at all worried'):(h.dark?'somebody walking home the long way':'an afternoon with nothing booked');
 return{title:B.title,felt:`It sounded like ${like}.`,panels,end}}

/* ---------- asking Claude ---------- */
const show=b=>JSON.stringify({title:b.title,panels:[...b.panels,b.up].map(({fy,fc,near,why,scent,...x})=>Object.fromEntries(Object.entries(x).filter(([k,v])=>v&&v!=='none'&&!(k==='order'&&x.thing==='none'&&x.case==='none'))))});
function prompt(stop,said,h,tell){
 const ex=[['keep',1],['river',0],['stadium',0]].filter(([id])=>id!==stop.id).slice(0,2).map(([id,k])=>`They said: "${{keep:'The stone was still warm on one side.',river:'We tried to count the bridges and lost count at five.',stadium:'It was quiet at the ground. No match today.'}[id]}"\n${show(BOOK[id][k])}`);
 return`You tell the jokes inside FretCase, a small suitcase. Somebody has just made a short piece of music on top of one of their own travel photos, and the case has listened to it. Answer with one joke in four pictures, in the manner of the old, nearly wordless newspaper strips: very simple, dry, and kind to everybody.

THE PHOTO: ${stop.look}. Place: ${stop.name}, Newcastle, at ${stop.time}.
WHAT THEY SAID THERE: "${said}"

THE MUSIC, measured from what they made. It is one line drawn across the photo, cut into four equal parts. Part 1 is panel 1, and so on. The panels are printed side by side, and the two of them walk along that line.
Overall: ${h.pace}, ${h.light}, sounding ${h.far}; played by ${h.players.join(', ')||'nobody'}${h.players.length>1?['',', the band answering only when the tune stops',', the band beating time'][Music.WAYS.indexOf(h.way)]:''}${h.loud?'; '+h.loud:''}.
${h.parts.map((x,i)=>`Part ${i+1}: ${x.words}.`).join('\n')}

THE TWO OF THEM
- "I" am the one who made the trip: calm, a little tired, in a woolly hat and a scarf.
- "The case" is a small suitcase on two legs, with latches for eyes. It is eager, polite and proud, and it takes every word literally.

THE JOKE
- It is about WHAT THEY SAID. Take one word or one small idea from it. The case takes it literally, or tries to help with it, and goes too far.
- Panel 1: an ordinary moment, said plainly. Panel 2: the case does something that almost makes sense. Panel 3: the same again, one size bigger. Panel 4: one picture turns it round.
- The pictures carry the joke. The words say half of it and never explain what can be seen. It should still be funny with the words covered up.
- Words: 3 to 8 a panel, plain spoken English, past tense. No exclamation marks, no moral, nobody laughed at. Never mention music, tunes or the line.
- The music decides how it goes. This one must end ${{up:'BIG: the last part climbs, so the ending is larger and sillier than anybody expected',down:'SOFTLY: the last part falls, so the ending is quiet and tender',level:'WITH A STRAIGHT FACE: the last part goes nowhere, so all this is treated as perfectly normal'}[h.end]}.${h.parts.some((x,i)=>x.shape==='gap'&&i<3)?` In panel ${h.parts.map((x,i)=>x.shape==='gap'&&i<3?i+1:0).filter(Boolean).join(' and ')} there is no tune: leave its line empty and let the picture do it.`:''} ${h.quick?'It is quick, so they run at least once.':h.bpm<80?'It is slow, so somebody waits, sits or sleeps.':''}${h.loud?` ${h.loud[0].toUpperCase()+h.loud.slice(1)}, so that may turn up in it.`:''}
- One or two panels get a scent, where something in the picture would really smell of it. "why" is at most 7 words, as dry as the rest.
${tell?'- Tell a different joke from this one: '+tell+'\n':''}
TWO JOKES FROM OTHER PLACES, to show the manner. Do not use them again.
${ex.join('\n')}

WHAT CAN BE DRAWN. Use only these words.
view, which part of the photo is behind them: ${Object.entries(stop.views).map(([k,v])=>`"${k}" (${v})`).join(', ')}
you: ${Object.keys(Draw.YOU).filter(k=>!/bare|colder/.test(k)).map(k=>`"${k}"`).join(', ')}, "none". "up" looks up, "wow" is so surprised that the hat flies off, "ears" covers both ears, "shoes" tiptoes in socks with the shoes in one hand, "cold" shivers without a scarf, "carry" walks with the sleeping case on the back (then case is "none").
case: ${Object.keys(Draw.CASE).map(k=>`"${k}"`).join(', ')}, "none". "shh" has a finger on its lips, "cross" is annoyed, "stop" holds up one hand, "look" searches with a hand over its eyes, "duty" stands guard with helmet and spear, "hold" lifts the thing over its head, "open" has its lid up and the thing comes out.
thing, at most one: "none", ${Object.keys(Draw.THINGS).filter(k=>!/scarved|dressed|lost/.test(k)).map(k=>`"${k}"`).join(', ')}. "queue" is five people waiting, "rush" is people in a hurry, "guards" is three castle guards, "seats" is a row of empty seats, "player" is the busker playing, "sign" is a board on a post with your words on it: give "sign" too, 12 letters at most.
sky, at most one: "none", ${Object.keys(Draw.SKY).map(k=>`"${k}"`).join(', ')}
order: who stands where from left to right, out of "you", "case", "thing".
scent: "none", "coffee", "smoke", "sea"

Reply with only this JSON:
{"title":"1 to 4 words","felt":"one sentence that starts with It sounded like, at most 12 words","panels":[{"line":"","view":"","you":"","case":"","thing":"","sky":"","order":["you","case","thing"],"sign":"","scent":"","why":""},{},{},{}]}`}

function clean(d,stop,h){
 if(!d||!Array.isArray(d.panels)||d.panels.length<4)return null;
 const s=(v,n)=>String(v==null?'':v).replace(/\s+/g,' ').trim().slice(0,n),has=(o,v)=>Object.prototype.hasOwnProperty.call(o,v),pick=(v,o,f='none')=>has(o,v)?v:f;let sc=0;const ks=Object.keys(stop.views),K=['you','case','thing'];
 const panels=d.panels.slice(0,4).map((q,i)=>{q=q||{};let scent=['coffee','smoke','sea'].includes(q.scent)?q.scent:'none';if(scent!=='none'&&++sc>2)scent='none';
  const you=pick(q.you,Draw.YOU),kase=you==='carry'?'none':pick(q.case,Draw.CASE),thing=pick(q.thing,Draw.THINGS,pick(q.thing,Draw.SKY)),o=(Array.isArray(q.order)?q.order:[]).filter((k,n,a)=>K.includes(k)&&a.indexOf(k)===n);
  return{line:h&&h.parts[i].shape==='gap'&&i<3?'':s(q.line,72),view:pick(q.view,stop.views,ks[i%ks.length]),you,case:kase,thing:thing==='sign'&&!s(q.sign,16)?'none':thing,sky:pick(q.sky,Draw.SKY),sign:thing==='sign'?s(q.sign,16):'',order:[...o,...K.filter(k=>!o.includes(k))],scent,why:scent==='none'?'':s(q.why,64)}});
 if(!panels[3].line||panels.filter(x=>x.line).length<2||panels.every(x=>x.you==='none'&&x.case==='none'))return null;
 return{title:s(d.title,34)||stop.name,felt:s(d.felt,110),panels,end:h?h.end:'level'}}
return{listen,prompt,clean,simple,BOOK,ENDS}})();
if(typeof module!=='undefined')module.exports=Story;
