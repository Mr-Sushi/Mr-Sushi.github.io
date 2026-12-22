/* FretCase, the sample trip. In the real case this comes from the phone; here the words, the times and the recordings are stand-ins.
   Each photo goes with the sentence at the same place in the list. */
const TRIP={title:'An afternoon in Newcastle',minutes:29,pick:2,stops:[
 {id:'stadium',name:"St James' Park",time:'14:05',place:'wind in the empty stand',sound:'wind',
  said:['It was quiet at the ground. No match today.','The empty stands felt bigger than on a match day.'],
  look:"the empty concrete stand of a football ground in Newcastle, its steel roof frame against a white sky",
  shots:[{src:'s1a.jpg',line:[[0,.11],[.1,.1],[.255,.06],[.33,.09],[.45,.135],[.58,.175],[.67,.2],[.78,.3],[.945,.43],[1,.54]]},
         {src:'s1b.jpg',line:[[0,.62],[.1,.65],[.25,.68],[.32,.3],[.345,.7],[.45,.31],[.54,.82],[.645,.56],[.7,.93],[.91,.69],[1,.88]]}],
  views:{wide:'the whole stand and its roof frame',roof:'the steel roof frame against the sky',rows:'long rows of windows',stairs:'steps and handrails going up',tower:'a round concrete tower'}},
 {id:'square',name:"Grey's Monument",time:'14:25',place:'people in the square',sound:'people',
  said:['I sat under the column. Everyone was late for something.','A busker tuned up for ages and never started.'],
  look:'a busy city square with a statue of a man on top of a very tall column, a glass dome, street lamps and one gull',
  shots:[{src:'s2a.jpg',line:[[0,.03],[.04,.15],[.08,.3],[.1,.48],[.12,.66],[.19,.72],[.24,.76],[.3,.8],[.36,.7],[.4,.72],[.43,.69],[.44,.2],[.465,.04],[.49,.2],[.5,.82],[.55,.82],[.62,.78],[.65,.68],[.685,.6],[.72,.68],[.75,.78],[.8,.78],[.81,.49],[.87,.38],[.9,.25],[.96,.06],[1,.06]]},
         {src:'s2b.jpg',line:[[0,.83],[.1,.83],[.2,.78],[.25,.74],[.29,.62],[.35,.5],[.385,.35],[.42,.5],[.48,.6],[.53,.75],[.6,.76],[.64,.6],[.66,.3],[.72,.12],[.8,.05],[1,.05]]}],
  views:{wide:'the column, the dome and the clouds',statue:'the stone man on top of the column, close',column:'the tall column, a gull and a lot of sky',dome:'the glass dome',square:'people crossing the square'}},
 {id:'keep',name:'Castle Keep',time:'14:50',place:'a train on the viaduct',sound:'train',
  said:['A train went past the castle like it was nothing.','The stone was still warm on one side.','I wondered who had the job of looking out.'],
  look:'an old square stone castle keep with battlements and a flag, close to a railway viaduct, under a deep blue sky',
  shots:[{src:'s3a.jpg',line:[[.05,.51],[.07,.48],[.1,.45],[.105,.3],[.15,.25],[.2,.28],[.235,.36],[.24,.5],[.3,.46],[.37,.41],[.39,.46],[.425,.42],[.43,.22],[.47,.2],[.5,.16],[.55,.14],[.6,.1],[.64,.18],[.68,.25],[.7,.32],[.705,.5],[.75,.55],[.77,.53],[.81,.51],[.84,.58],[.865,.64]]},
         {src:'s3b.jpg',line:[[.045,.1],[.08,.12],[.13,.07],[.185,.06],[.19,.66],[.22,.67],[.3,.73],[.35,.78],[.37,.95],[.5,.95],[.56,.92],[.64,.94],[.65,.64],[.73,.6],[.78,.55],[.85,.52],[.9,.46],[.96,.43],[1,.5]]}],
  views:{wide:'the whole keep',flag:'the flag and an empty sky',tower:'one tower with battlements',window:'a small arched window in the wall',foot:'the foot of the wall, a lamp and steps'}},
 {id:'river',name:'Tyne bridges',time:'15:15',place:'water at the quay',sound:'water',
  said:['We tried to count the bridges and lost count at five.','The river makes the whole city go quiet.'],
  look:'a wide river with a white arched footbridge, an older green steel arch bridge behind it, and the quayside',
  shots:[{src:'s4a.jpg',line:[[0,.22],[.04,.26],[.08,.31],[.11,.38],null,[.235,.87],[.27,.73],[.3,.6],[.34,.47],[.38,.36],[.42,.27],[.46,.21],[.5,.175],[.55,.165],[.6,.18],[.65,.22],[.7,.29],[.75,.37],[.8,.47],[.84,.57],[.87,.64],[.92,.66],[.97,.72],[1,.78]]},
         {src:'s4b.jpg',line:[[0,.28],[.0485,.208],[.121,.145],[.225,.119],[.329,.114],[.433,.156],[.516,.228],[.588,.31],[.661,.415],[.723,.54],[.796,.6],[.9,.655],[1,.69]]}],
  views:{wide:'the white bridge and the river',arch:'the top of the white arch',old:'the old steel bridge',deck:'two people walking on the bridge',curve:'the end of the bridge, curving away'}}]};
/* three scents, still to be decided by the team */
const SCENTS=[{id:'coffee',name:'Coffee',c:'#C9A46A'},{id:'smoke',name:'Wood smoke',c:'#9BA77C'},{id:'sea',name:'Sea air',c:'#7FA9C4'}];
if(typeof module!=='undefined')module.exports={TRIP,SCENTS};
