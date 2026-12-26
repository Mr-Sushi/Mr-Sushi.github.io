/* FretCase, the sound.
   Twelve small pieces: one for each of the four places of the prototype, and eight in common styles, from pop to disco. A piece is four bars long and loops.
   The line on the photo is the tune: left to right is time, low to high is pitch.
   Every note is played when its moment comes, so a slider is heard at once. Only the background is a recording. */
const Music=(()=>{
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));

/* ---------- instruments: one mp3 each, holding a few notes [midi, cents off, second it starts at] ---------- */
const SETS={
 horn:{len:5,s:[[53,0,.18],[57,0,5.26],[60,0,10.34],[74,0,15.42],[77,0,20.5]]},
 xyl:{len:1.6,s:[[67,0,.18],[72,6,1.86],[79,18,3.54],[84,15,5.22],[91,0,6.9],[96,16,8.58]]},
 cello:{len:4.2,s:[[45,0,.18],[50,0,4.46],[55,0,8.74],[60,0,13.02],[65,-6,17.3],[69,0,21.58],[72,0,25.86]]},
 flute:{len:4.6,s:[[60,-14,.18],[64,0,4.86],[69,-10,9.54],[72,0,14.22],[76,0,18.9],[81,0,23.58],[84,0,28.26],[88,0,32.94]]},
 harp:{len:3.8,s:[[38,-5,.18],[45,-3,4.06],[52,-4,7.94],[55,-7,11.82],[62,-12,15.7],[69,-10,19.58],[76,-12,23.46],[83,-8,27.34]]},
 organ:{len:5.2,s:[[48,5,.18],[53,6,5.46],[57,9,10.74],[60,8,16.02],[65,6,21.3],[69,10,26.58],[72,11,31.86]]},
 cbass:{len:5,s:[[31,-7,.18],[34,0,5.26],[38,0,10.34],[40,0,15.42],[45,0,20.5],[49,0,25.58]]},
 ebass:{len:3,s:[[28,7,.18],[31,0,3.26],[34,0,6.34],[37,0,9.42],[40,0,12.5],[43,0,15.58]]},
 gtr:{len:3.1,s:[[40,0,.18],[45,0,3.36],[50,0,6.54],[55,0,9.72],[59,0,12.9],[64,0,16.08],[69,6,19.26],[73,12,22.44],[76,0,25.62]]},
 piano:{len:3.8,s:[[45,0,.18],[51,0,4.06],[57,5,7.94],[60,0,11.82],[66,0,15.7],[72,6,19.58],[78,5,23.46],[84,9,27.34]]}};

/* who can play the tune. mid: the pitch where the instrument sounds best */
const LEADS={
 horn:{name:'Horn',v:1.12,att:.03,rel:.14,mid:64},
 xyl:{name:'Xylophone',v:1.35,att:0,rel:.5,mid:79,pluck:1},
 cello:{name:'Cello',v:1,att:.03,rel:.14,mid:62},
 flute:{name:'Flute',v:.96,att:.025,rel:.1,mid:77},
 piano:{name:'Piano',v:1.3,att:0,rel:.22,mid:70,pluck:1},
 harp:{name:'Harp',v:1.08,att:0,rel:.6,mid:72,pluck:1}};

/* the background: one recording each, p_<name>.mp3 */
const SOUNDS={wind:{name:'Wind',the:'the wind'},people:{name:'People',the:'the people'},train:{name:'Train',the:'the train'},water:{name:'Water',the:'the water'},rain:{name:'Rain',the:'the rain'},birds:{name:'Birds',the:'the birds'},fire:{name:'Fire',the:'the fire'}};

/* ---------- three ways for the band to go with the tune ----------
   All along: under it the whole time, in the piece's own pattern.
   In gaps: it waits while the tune sings, and answers where the tune stops for breath.
   As a beat: short and hard, on the beat, the drum first.
   In the patterns one character is a sixteenth.
   chords: 0-5 one note of the chord, * strum, + the upper notes, # held, ! open fifth
   bass: R root, 3 third, 5 fifth, 8 octave, a a step before the next root · beat: 1-9 how hard */
const WAYS=['All along','In gaps','As a beat'];
const ST={
 held16:{ch:['#...............','#.......#.......','#.......+...+...','#...+...#...+...'],bs:['R...............','R.......R.......','R.......5...R...']},
 picked16:{ch:['0.......3.......','0...2...3...2...','0.2.3.4.3.2.3.2.','0232432302324323'],bs:['R...............','R.......5.......','R.....R.5.....R.']},
 strum16:{ch:['*...............','*.......*.....+.','*...*.+...+.*.+.','*.+.*.++..+.*.++'],bs:['R...............','R.....R.R.......','R.....R.R...5.R.']},
 ballad16:{ch:['#...............','0...2...4...2...','0.2.4.3.5.3.4.2.','0.2345430.234543'],bs:['R...............','R.......5.......','R.....R.8...5...']},
 travis16:{ch:['0.......2.......','0...3...1...3...','0.3.1.4.0.5.1.3.','0.3514.30.5314.3'],bs:['R...............','R.......5.......','R...5...R...5...']},
 lofi16:{ch:['#...............','#.......+.......','#.....+...#.....','#..+..+...#..+..'],bs:['R...............','R.........R.....','R.....5...R..8..']},
 bossa16:{ch:['#.......#.......','#.....#...#.....','#..#..#...#..#..','#.+#.+#.+.#.+#.+'],bs:['R.......5.......','R...5...R...5...','R..55..RR..55..R']},
 waltz12:{ch:['..#.....#...','..#.#...#.#.','..#.#.0.#.#.','0.#.#.2.#.#+'],bs:['R...........','R.....5.....','R.....5...R.']},
 swing16:{ch:['#...............','#.....#.........','#.....#...#.....','..#...#...#...#.'],bs:['R.......5.......','R...5...8...5...','R...3...5...a...']},
 disco16:{ch:['....+.......+...','..+...+...+...+.','..++..+...++..+.','+.++.++.+.++.++.'],bs:['R.......R.......','R...8...R...8...','R.8.R.8.R.8.R.8.']},
 water16:{ch:['0...2...4.......','0.2.4...5...4...','0.2.4.5.4.2.4.2.','0245424502454245'],bs:['R...............','R.........5.....','R.....5...R.....']},
 roll12:{ch:['0.....3.....','0.2.3.4.....','0.2.3.4.3.2.','023432023432'],bs:['R...........','R.....5.....','R...R.5...R.']},
 beat16:{ch:['#...#...#...#...','#..#..#.#..#..#.','#.##.##.#.##.##.','#.##.#####.#.##.'],bs:['R.......R.......','R..R..5.R..R..5.','R.RR.R5.R.RR.R8.']},
 beat12:{ch:['#.....#.....','#...#.#...#.','#.#.#.#.#.#.','#.###.#.####'],bs:['R.....5.....','R...R.5...5.','R...R.5.5.8.']}};
/* the drums of the beat; x is the piece's own voice */
const HARD={16:[{k:'9.......8.......',x:'....8.......8...'},{k:'......6...6.....',h:'4.5.4.5.4.5.4.5.'},{x:'...3..4....3..45'}],12:[{x:'9.....7.....'},{x:'....5.....5.',b:'..4...4.4...'},{x:'...4.....4.4'}]};

/* ---------- the twelve pieces ----------
   0 to 3 belong to the four places of the prototype, 4 to 11 are common styles for any photo.
   home: the chord it ends on, bright and dark, where that is not the first one
   swing: how late the off-beats come, in sixteenths. every: which ones, the sixteenths or the eighths
   clip: the longest a chord may ring, in seconds */
const ch=(bass,...n)=>({b:bass,n,pc:new Set(n.map(x=>x%12))});
const PIECES=[
 {id:'stadium',bpm:72,bar:16,base:55,steps:[0,2,5,7,9],feel:'even',
  bright:[ch(36,48,55,60,64,67,72),ch(35,47,55,59,62,67,71),ch(33,45,52,57,60,64,69),ch(41,41,53,57,60,65,69)],
  dark:[ch(33,45,52,57,60,64,69),ch(41,41,53,57,60,65,69),ch(38,50,57,62,65,69,74),ch(40,40,52,55,59,64,67)],
  chords:['organ','Organ'],bass:['cbass','Bass'],beat:'Claps',extra:['cello','Strings'],
  along:'held16',hit:'c',
  kit:[{k:'6...............'},{c:'........5.......'},{k:'6.....3.........',c:'........5...5.5.'}],
  mix:{tune:.74,ch:.52,bs:.62,bt:1.05,st:.42,place:1.05},
  base9:{tune:{a:26,b:42,c:84,by:'horn'},band:{a:56,b:18,c:50},place:{a:52,b:60,c:80}}},
 {id:'square',bpm:108,bar:16,base:62,steps:[0,2,5,7,9],feel:'lilt',
  bright:[ch(43,43,50,55,59,62,67),ch(42,42,50,57,62,66,69),ch(40,40,52,55,59,64,67),ch(36,48,52,55,60,64,67)],
  dark:[ch(40,40,52,55,59,64,67),ch(36,48,52,55,60,64,67),ch(33,45,52,57,60,64,69),ch(35,47,54,59,62,66,71)],
  chords:['gtr','Guitar'],bass:['ebass','Bass'],beat:'Shaker',extra:['piano','Piano'],
  along:'picked16',hit:'w',
  kit:[{k:'7.......7.......'},{h:'..4...4...4...4.',w:'....5.......5...'},{h:'3.4.3.4.3.4.3.42',k:'7.....4.7.......'}],
  mix:{tune:.95,ch:.68,bs:.8,bt:.68,st:.5,place:1.1},
  base9:{tune:{a:66,b:50,c:34,by:'xyl'},band:{a:88,b:58,c:50},place:{a:44,b:80,c:20}}},
 {id:'keep',bpm:84,bar:12,base:57,steps:[0,3,5,7,8,10],feel:'even',
  bright:[ch(38,38,45,50,53,57,62),ch(43,43,50,55,59,62,67),ch(41,41,48,53,57,60,65),ch(36,48,52,55,60,64,67)],
  dark:[ch(38,38,45,50,53,57,62),ch(34,46,53,58,62,65,70),ch(43,43,50,55,58,62,67),ch(33,45,52,57,62,64,69)],
  chords:['harp','Harp'],bass:['cbass','Bass'],beat:'Drum',extra:['organ','Organ'],
  along:'roll12',hit:'t',
  kit:[{t:'7...........'},{t:'7.....5.....',b:'....2.....2.'},{b:'2.323.2.323.',t:'7.....5...4.'}],
  mix:{tune:.95,ch:.8,bs:.84,bt:.92,st:.34,place:1.2},
  base9:{tune:{a:42,b:40,c:74,by:'cello'},band:{a:70,b:42,c:50},place:{a:46,b:32,c:56}}},
 {id:'river',bpm:92,bar:16,base:64,steps:[0,2,5,7,9],feel:'even',
  bright:[ch(45,45,52,57,61,64,69),ch(44,44,52,56,59,64,68),ch(42,42,54,57,61,66,69),ch(38,50,57,62,66,69,74)],
  dark:[ch(42,42,54,57,61,66,69),ch(38,50,57,62,66,69,74),ch(35,47,54,59,62,66,71),ch(37,49,56,61,64,68,73)],
  chords:['piano','Piano'],bass:['ebass','Bass'],beat:'Brushes',extra:['cello','Strings'],
  along:'water16',hit:'b',
  kit:[{b:'3.......3.......'},{b:'3...4...3...4...',k:'5...............'},{b:'3.243.243.243.24',k:'5.........4.....'}],
  mix:{tune:.95,ch:.78,bs:.72,bt:.98,st:.44,place:1},
  base9:{tune:{a:50,b:54,c:70,by:'flute'},band:{a:80,b:54,c:50},place:{a:48,b:86,c:46}}},
 {id:'pop',bpm:100,bar:16,base:62,steps:[0,2,4,7,9],feel:'push',
  bright:[ch(43,43,50,55,59,62,67),ch(45,45,52,57,61,64,69),ch(42,42,49,54,57,61,66),ch(35,47,54,59,62,66,71)],
  dark:[ch(35,47,54,59,62,66,71),ch(43,43,50,55,59,62,67),ch(40,40,52,55,59,64,67),ch(42,42,49,54,57,61,66)],
  home:[ch(38,50,57,62,66,69,74),ch(35,47,54,59,62,66,71)],
  chords:['gtr','Guitar'],bass:['ebass','Bass'],beat:'Drums',extra:['cello','Strings'],
  along:'strum16',hit:'c',
  kit:[{k:'7...............',c:'........5.......'},{k:'7.......7.......',c:'....6.......6...'},{k:'7.....4.7.4.....',c:'....7.......7...',h:'4.3.4.3.4.3.4.32'}],
  mix:{tune:.95,ch:.6,bs:.8,bt:.8,st:.34,place:1.1},
  base9:{tune:{a:56,b:50,c:46,by:'piano'},band:{a:88,b:60,c:50},place:{a:48,b:74,c:26}}},
 {id:'ballad',bpm:72,bar:16,base:53,steps:[0,2,4,7,9],feel:'even',
  bright:[ch(41,53,57,60,65,69,72),ch(38,50,57,62,65,69,74),ch(34,46,53,58,62,65,70),ch(36,48,55,60,64,67,72)],
  dark:[ch(38,50,57,62,65,69,74),ch(34,46,53,58,62,65,70),ch(43,43,50,55,58,62,67),ch(33,45,52,57,60,64,69)],
  chords:['piano','Piano'],bass:['ebass','Bass'],beat:'Soft drums',extra:['organ','Organ'],
  along:'ballad16',hit:'w',
  kit:[{k:'6.......4.......'},{k:'6.......4.......',w:'....5.......5...'},{k:'6.....3.5.......',w:'....5.......5...',h:'3.2.3.2.3.2.3.2.'}],
  mix:{tune:.95,ch:.96,bs:.78,bt:.85,st:.4,place:1.05},
  base9:{tune:{a:46,b:46,c:80,by:'cello'},band:{a:84,b:56,c:50},place:{a:46,b:60,c:58}}},
 {id:'folk',bpm:96,bar:16,base:64,steps:[0,2,4,7,9],feel:'even',
  bright:[ch(40,40,47,52,56,59,64),ch(33,45,52,57,61,64,69),ch(40,40,47,52,56,59,64),ch(35,47,54,59,63,66,71)],
  dark:[ch(37,49,52,56,61,64,68),ch(33,45,52,57,61,64,69),ch(42,42,49,54,57,61,66),ch(44,44,51,56,59,63,68)],
  chords:['gtr','Guitar'],bass:['cbass','Bass'],beat:'Taps',extra:['cello','Strings'],
  along:'travis16',hit:'w',
  kit:[{k:'5...............'},{k:'5.......5.......',w:'....4.......4...'},{k:'5.......5.......',w:'....4.......4.2.',h:'..3...3...3...3.'}],
  mix:{tune:1.1,ch:.78,bs:.7,bt:.8,st:.34,place:1.1},
  base9:{tune:{a:54,b:44,c:58,by:'flute'},band:{a:84,b:60,c:50},place:{a:44,b:80,c:34}}},
 {id:'lofi',bpm:78,bar:16,base:63,steps:[0,2,4,7,9],feel:'push',swing:.24,every:'16',
  bright:[ch(32,44,51,55,60,63,67),ch(31,43,50,53,58,62,65),ch(36,48,55,58,63,67,70),ch(39,46,51,55,58,62,67)],
  dark:[ch(36,48,55,58,63,67,70),ch(32,44,51,55,60,63,67),ch(29,41,48,51,56,60,63),ch(31,43,50,53,58,62,65)],
  home:[ch(39,46,51,55,58,62,67),ch(36,48,55,58,63,67,70)],
  chords:['piano','Keys'],bass:['ebass','Bass'],beat:'Drums',extra:['organ','Organ'],
  along:'lofi16',hit:'w',
  kit:[{k:'7.........5.....'},{k:'7.........5.....',c:'....5.......5...'},{k:'7..3......5.....',c:'....5.......5...',h:'4.3.4.324.3.4.32'}],
  mix:{tune:1.12,ch:.86,bs:.82,bt:.82,st:.38,place:1.05},
  base9:{tune:{a:44,b:40,c:54,by:'xyl'},band:{a:88,b:60,c:50},place:{a:56,b:50,c:44}}},
 {id:'bossa',bpm:74,bar:16,base:65,steps:[0,2,4,7,9],feel:'push',
  bright:[ch(41,41,48,52,57,60,64),ch(38,45,50,57,60,65,69),ch(43,43,50,53,58,62,65),ch(36,48,52,58,62,64,67)],
  dark:[ch(38,45,50,57,60,65,69),ch(43,43,50,53,58,62,65),ch(34,46,53,57,62,65,69),ch(33,45,52,55,60,64,67)],
  chords:['gtr','Guitar'],bass:['cbass','Bass'],beat:'Shaker',extra:['cello','Strings'],
  along:'bossa16',hit:'w',clip:.5,
  kit:[{h:'3.3.3.3.3.3.3.3.'},{h:'3.3.3.3.3.3.3.3.',w:'5..5..5...5..5..'},{h:'4232423242324232',w:'5..5..5...5..5..',k:'4..34..34..34..3'}],
  mix:{tune:1.05,ch:.72,bs:.78,bt:.72,st:.36,place:1.05},
  base9:{tune:{a:58,b:42,c:56,by:'flute'},band:{a:86,b:60,c:50},place:{a:46,b:78,c:30}}},
 {id:'waltz',bpm:66,bar:12,base:58,steps:[0,2,4,7,9],feel:'even',
  bright:[ch(34,46,53,58,62,65,70),ch(31,43,50,55,58,62,67),ch(36,48,55,60,63,67,72),ch(41,41,48,53,57,60,65)],
  dark:[ch(31,43,50,55,58,62,67),ch(36,48,55,60,63,67,72),ch(39,51,55,58,63,67,70),ch(38,50,53,57,62,65,69)],
  chords:['piano','Piano'],bass:['cbass','Bass'],beat:'Brushes',extra:['cello','Strings'],
  along:'waltz12',hit:'b',clip:.34,
  kit:[{k:'5.....4.....'},{k:'5.....4.....',b:'..4.3...4.3.'},{k:'6.....5.....',b:'..5.4...5.42',h:'2.2.2.2.2.2.'}],
  mix:{tune:1,ch:.82,bs:.82,bt:.9,st:.44,place:1.05},
  base9:{tune:{a:56,b:52,c:62,by:'harp'},band:{a:88,b:46,c:50},place:{a:46,b:74,c:46}}},
 {id:'swing',bpm:112,bar:16,base:60,steps:[0,2,4,7,9],feel:'swing',swing:.62,every:'8',
  bright:[ch(38,50,53,57,60,64,69),ch(31,43,53,57,59,64,67),ch(36,48,52,55,59,62,67),ch(33,45,55,60,64,67,69)],
  dark:[ch(33,45,55,60,64,67,69),ch(38,50,53,57,60,64,69),ch(29,41,52,57,60,64,69),ch(28,40,50,55,59,62,67)],
  home:[ch(36,48,52,55,59,62,67),ch(33,45,55,60,64,67,69)],
  chords:['piano','Piano'],bass:['ebass','Walking bass'],beat:'Brushes',extra:['organ','Organ'],
  along:'swing16',hit:'b',clip:.42,
  kit:[{h:'4...4...4...4...'},{h:'5...5.3.5...5.3.',b:'....5.......5...'},{h:'5...5.3.5...5.3.',b:'....6.......6.2.',k:'4.......3.....2.'}],
  mix:{tune:.86,ch:.78,bs:.84,bt:1,st:.32,place:1},
  base9:{tune:{a:62,b:46,c:40,by:'xyl'},band:{a:86,b:62,c:50},place:{a:40,b:72,c:32}}},
 {id:'disco',bpm:112,bar:16,base:64,steps:[0,3,5,7,10],feel:'push',
  bright:[ch(28,40,47,52,55,59,64),ch(33,45,52,57,60,64,69),ch(26,50,57,62,66,69,74),ch(31,43,50,55,59,62,67)],
  dark:[ch(28,40,47,52,55,59,64),ch(36,48,55,60,64,67,72),ch(33,45,52,57,60,64,69),ch(35,47,54,59,62,66,71)],
  chords:['gtr','Guitar'],bass:['ebass','Bass'],beat:'Drums',extra:['cello','Strings'],
  along:'disco16',hit:'c',clip:.13,
  kit:[{k:'8...8...8...8...'},{k:'8...8...8...8...',h:'..5...5...5...5.'},{k:'8...8...8...8...',h:'3.523.523.523.52',c:'....7.......7...'}],
  mix:{tune:1.08,ch:.68,bs:.7,bt:.64,st:.5,place:1},
  base9:{tune:{a:60,b:46,c:40,by:'horn'},band:{a:90,b:62,c:50},place:{a:42,b:80,c:20}}}];
PIECES.forEach(p=>p.L=p.bar*4);

/* ---------- which piece suits a photo ----------
   Every mood word counts 4, the first sound 2, the time of day 1. The highest wins; pop where nothing fits.
   Equal: the mood word that was named first decides, then the lower number.
   used: the pieces this walk has had already. One of those gives way only to another that has a mood word of its own,
   so the same piece can come twice: then give the second photo a band.key and another leader. */
const FITS=[
 ['grand vast epic awe majestic open empty monument strong proud','wind birds',''],
 ['lively busy excited energetic playful joy happy fun cheerful loud bustling vibrant','people','noon'],
 ['wistful moody melancholy nostalgic mysterious lonely sad eerie dark reflective solemn','train fire','evening night'],
 ['calm peaceful serene still quiet gentle soft relaxed dreamy light fresh curious','water rain','dawn morning'],
 ['hopeful friendly optimistic casual charming sunny content youthful','','afternoon'],
 ['romantic tender sweet sentimental grateful touching intimate loving','rain','evening'],
 ['warm rustic homely simple earthy humble honest pastoral','fire birds','morning'],
 ['cozy mellow lazy sleepy chill rainy tired slow','rain','night'],
 ['breezy carefree easygoing leisurely tropical refreshing summery airy','water','noon'],
 ['elegant graceful delicate whimsical magical enchanting ornate old-fashioned','',''],
 ['stylish sophisticated witty cheeky vintage smoky classy urban','people','evening night'],
 ['festive party funky colorful glamorous dazzling retro wild','','']].map(r=>r.map(x=>x.split(' ').filter(Boolean)));
function bandFor({mood=[],sounds=[],daypart=''}={},used=[]){
 const low=x=>String(x||'').trim().toLowerCase(),words=[].concat(mood).map(low);
 const all=FITS.map(([m,s,d],n)=>{const hit=words.map((w,i)=>m.includes(w)?i:-1).filter(i=>i>=0);return{n,own:hit.length,first:hit[0]??99,pts:hit.length*4+(s.includes(low(sounds[0]))?2:0)+(d.includes(low(daypart))?1:0)}}).sort((a,b)=>b.pts-a.pts||a.first-b.first||a.n-b.n);
 if(!all[0].pts)return 4;
 return(used.includes(all[0].n)&&all.find(x=>x.own&&!used.includes(x.n))||all[0]).n}

/* ---------- from a line to a tune ---------- */
const COLS=128; // the line is kept as 128 heights from left to right, null where nothing was drawn
const RH={
 even16:[['0f'],['08','88'],['06','62','88'],['04','44','88'],['03','33','62','84','c4'],['02','22','44','82','a2','c4'],['02','22','42','62','82','a2','c2','e2'],['02','21','31','42','62','82','a1','b1','c2','e2']],
 even16b:[['0c','c4'],['0c','c4'],['04','44','88'],['06','62','88'],['04','42','62','86','e2'],['02','22','42','62','86','e2'],['02','22','42','62','82','a2','c4'],['02','22','41','51','62','82','a2','c4']],
 lilt16:[['0f'],['06','68'],['06','62','88'],['03','33','62','84','c4'],['03','33','62','83','b3','e2'],['02','21','33','62','83','b3','e2'],['02','22','42','62','82','a2','c2','e2'],['02','21','31','42','62','81','91','a2','c2','e2']],
 lilt16b:[['08','88'],['08','88'],['04','44','88'],['06','62','88'],['03','35','84','c4'],['02','22','44','82','a2','c4'],['02','22','42','62','82','a2','c4'],['02','22','42','62','82','a1','b1','c4']],
 push16:[['0f'],['06','6a'],['06','64','a6'],['03','33','64','a6'],['03','33','62','84','c4'],['03','33','62','83','b3','e2'],['02','21','33','62','83','b3','e2'],['02','21','31','42','62','81','91','a2','c2','e2']],
 push16b:[['0a','a4'],['06','68'],['06','62','86'],['03','33','66','c2'],['03','33','62','86'],['03','33','62','82','a4'],['02','21','33','62','82','a4'],['02','21','31','42','62','82','a2','c2']],
 swing16:[['0f'],['06','6a'],['04','42','6a'],['04','42','64','a6'],['02','22','42','64','a6'],['02','22','42','62','82','a4','e2'],['02','22','42','62','82','a2','c2','e2'],['02','21','31','42','62','82','a2','c2','e2']],
 swing16b:[['0c'],['06','66'],['04','42','66'],['04','42','64','a2'],['02','22','42','66'],['02','22','42','62','84'],['02','22','42','62','82','a2'],['02','22','42','62','82','a2','c2']],
 even12:[['0c'],['0c'],['06','66'],['04','42','66'],['04','42','64','a2'],['02','22','42','64','a2'],['02','22','42','62','82','a2'],['02','21','31','42','62','82','a2']],
 even12b:[['06','66'],['06','66'],['06','64','a2'],['06','62','82','a2'],['04','42','66'],['02','22','42','66'],['02','22','42','62','82','a2'],['02','22','42','61','71','82','a2']]};
const rh=(P,bar,lv)=>RH[(P.bar===12?'even':P.feel)+P.bar+(bar%2?'b':'')][lv].map(c=>[parseInt(c[0],36),parseInt(c[1],36)]);
const degOf=y=>clamp(Math.round((1-clamp(y,0,.999))*11-.5),0,10);
const smooth=o=>o.map((v,i)=>{if(v==null)return null;let s=0,k=0;for(let j=-2;j<=2;j++)if(o[i+j]!=null){s+=o[i+j];k++}return s/k});
const colsFromPoints=pts=>{const o=Array(COLS).fill(null);for(let i=0;i<COLS;i++){const x=(i+.5)/COLS;for(let j=1;j<pts.length;j++)if(pts[j]&&pts[j-1]&&x>=pts[j-1][0]&&x<=pts[j][0]){const a=pts[j-1],b=pts[j];o[i]=a[1]+(b[1]-a[1])*(x-a[0])/((b[0]-a[0])||1);break}}return o};
const pitch=(P,d)=>{const n=P.steps.length,o=Math.floor(d/n);return P.base+P.steps[d-o*n]+12*o};
function chordsOf(p,st){const P=PIECES[p];return st.place.b<42?P.dark:P.bright}
/* st.tune: {a few-many, b low-high, c short-long, by, line}.
   When the band answers in the gaps, the tune stops for breath before each bar is over, and the band finishes the line */
const breath=(P,bar)=>P.bar===12?(bar%2?6:8):(bar%2?8:12);
function melody(p,st){
 const P=PIECES[p],line=st.tune.line,out=[];out.room=Array(P.L).fill(null);if(!line)return out;
 const lv=clamp(Math.round(st.tune.a/100*7),0,7),up=lift(st),cs=chordsOf(p,st),sing=Array(P.L).fill(0);
 for(let bar=0;bar<4;bar++){const end=st.band.style===1?breath(P,bar):P.bar;for(const [s,full] of rh(P,bar,lv)){
  if(s>=end)continue;const len=Math.min(full,end-s),g=bar*P.bar+s,a=g/P.L*COLS,b=(g+len)/P.L*COLS;let y=null;
  for(let i=Math.floor(a+(b-a)*.3);i<b&&y==null;i++)y=line[i];
  if(y==null)for(let i=Math.floor(a);i<b&&y==null;i++)y=line[i];
  if(y==null)continue;
  let d=degOf(y)+up;const strong=s===0||(len>=4&&s%4===0);
  // long and stressed notes lean onto the chord, one step at most, so any line sounds at home
  const inn=e=>cs[bar].pc.has(pitch(P,e)%12),rub=e=>[...cs[bar].pc].some(x=>{const z=(pitch(P,e)-x+120)%12;return z===1||z===11});
  if(!inn(d)&&(strong||(len>=3&&rub(d))))d=[d-1,d+1].find(inn)??(rub(d)?[d-1,d+1,d-2,d+2].find(e=>!rub(e))??d:d);
  out.push({g,len,d,bar,m:pitch(P,d)});sing.fill(1,g,g+len)}}
 // where the tune is silent: [steps since it stopped, steps until it goes on]. A new bar starts a new gap
 for(let g=0;g<P.L;g++)if(!sing[g]){let a=g,z=g+1;while(a%P.bar&&!sing[a-1])a--;while(z%P.bar&&!sing[z])z++;if(z-a>1)out.room[g]=[g-a,z-g]}
 return out}
const lift=st=>Math.round((st.tune.b-50)/50*6);
const late=(P,s)=>!P.swing?0:P.every==='8'?(s%4===2?P.swing:s%2?P.swing/2:0):s%2?P.swing:0;
/* from which point of the Players slider each of the band is in. The beat brings the drum first */
const ENTER=[{ch:4,bs:28,bt:50,st:74},{ch:4,bs:28,bt:50,st:74},{bt:4,bs:28,ch:50,st:74}],enter=st=>ENTER[st.band.style];
const LOUD=[{ch:1,bs:1,bt:1,st:1},{ch:1,bs:1,bt:1,st:1},{ch:1,bs:1,bt:1,st:1}];

/* ---------- the player ---------- */
const PLACE=1.7; // the background at its loudest
function make(ac,dest){
 const G=(v,to)=>{const g=ac.createGain();g.gain.value=v;if(to)g.connect(to);return g},N={buf:{},pl:[]};
 N.lim=ac.createDynamicsCompressor();N.lim.threshold.value=-10;N.lim.knee.value=6;N.lim.ratio.value=10;N.lim.attack.value=.003;N.lim.release.value=.16;N.lim.connect(dest);
 N.master=G(.57,N.lim);
 const len=2.6,ir=ac.createBuffer(2,ac.sampleRate*len,ac.sampleRate);let seed=7;const rnd=()=>((seed=(seed*16807)%2147483647)/2147483647);
 for(let c=0;c<2;c++){const d=ir.getChannelData(c);let y=0;for(let i=0;i<d.length;i++){const k=i/d.length;y+=(.5-.38*k)*((rnd()*2-1)-y);d[i]=y*Math.pow(1-k,3.2)*(i<200?i/200:1)}}
 N.rev=ac.createConvolver();N.rev.buffer=ir;N.wet=G(1.5,N.master);N.rev.connect(N.wet);
 N.lp=ac.createBiquadFilter();N.lp.type='lowpass';N.lp.frequency.value=9000;N.lp.Q.value=.3;
 N.dry=G(1,N.master);N.send=G(.25,N.rev);N.duck=G(1);N.lp.connect(N.duck);N.duck.connect(N.dry);N.duck.connect(N.send);
 for(const k of ['tune','ch','bs','bt','st'])N[k]=G(0,N.lp);
 N.taps=G(0,N.master);N.tapsWet=G(.12,N.rev);N.taps.connect(N.tapsWet);
 N.live=G(.8,N.master);N.live.connect(G(.25,N.rev));
 N.place=G(0,N.master);N.placeWet=G(.2,N.rev);N.place.connect(N.placeWet);N.wash=G(1,N.place);
 const on={}; // where each note really starts once the mp3 is decoded
 async function load(names,get){
  await Promise.all(names.filter(n=>!N.buf[n]).map(async n=>{const b=await ac.decodeAudioData(await get(n)),d=b.getChannelData(0),sr=b.sampleRate;
   if(!SETS[n]){N.buf[n]=b;return round(n,b)}
   on[n]=SETS[n].s.map(([,,at])=>{const a=Math.max(0,Math.floor((at-.06)*sr)),z=Math.min(d.length,Math.floor((at+.09)*sr));let pk=0;for(let i=a;i<Math.min(d.length,z+sr*.2);i++)pk=Math.max(pk,Math.abs(d[i]));for(let i=a;i<z;i++)if(Math.abs(d[i])>pk*.03)return Math.max(0,i/sr-.002);return at});
   N.buf[n]=b}))}
 N.pl={};
 /* a background goes round without a seam: its tail is folded into its head */
 function round(n,b){const d=b.getChannelData(0),sr=b.sampleRate,a=Math.floor(.05*sr),x=Math.floor(1.2*sr),L=d.length-a-Math.floor(.1*sr)-x,o=ac.createBuffer(1,L,sr),q=o.getChannelData(0);
  for(let i=0;i<L;i++)q[i]=d[a+i];for(let i=0;i<x;i++){const k=i/x*Math.PI/2;q[i]=d[a+i]*Math.sin(k)+d[a+L+i]*Math.cos(k)}
  const s=ac.createBufferSource(),g=G(0,N.wash);s.buffer=o;s.loop=true;s.connect(g);s.start();N.pl[n]=g}

 let key=0; // semitones up or down: st.band.key, for a walk with two photos that share a piece
 function note(set,m,t,dur,vel,to,att=0,rel=.2,skip=0){
  const b=N.buf[set],S=SETS[set];if(!b)return;m+=key;let k=0,bd=99;S.s.forEach((q,i)=>{const e=Math.abs(q[0]-m);if(e<bd){bd=e;k=i}});
  const q=S.s[k],r=Math.pow(2,(m-q[0]-q[1]/100)/12),max=S.len/r-.05;dur=Math.min(dur,Math.max(.05,max-rel*2));
  const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.playbackRate.value=r;
  if(att){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vel,t+Math.min(att,dur*.6))}else g.gain.setValueAtTime(vel,t);
  g.gain.setValueAtTime(vel,t+dur);g.gain.setTargetAtTime(0,t+dur,rel/3);
  s.connect(g);g.connect(to);s.start(t,on[set][k]+skip);const z=Math.min(t+dur+rel*2.2,t+max);s.stop(z);
  live.push({g,s,z});if(live.length>90)live=live.filter(v=>v.z>ac.currentTime);return g}
 let live=[];
 /* stop everything that is still ringing, before another photo begins */
 function cut(t=ac.currentTime){for(const v of live)if(v.z>t){v.g.gain.cancelScheduledValues(t);v.g.gain.setTargetAtTime(0,t,.035);try{v.s.stop(t+.25)}catch(e){}}live=[]}
 /* the play key: down in a blink, and back */
 const hold=on=>N.master.gain.setTargetAtTime(on?0:.57,ac.currentTime,on?.014:.012);
 /* the last chord of a performance */
 function ending(p,st,t){key=st.band.key||0;const P=PIECES[p],c=P.home?P.home[st.place.b<42?1:0]:chordsOf(p,st)[0],L=LEADS[st.tune.by],oct=12*Math.round((L.mid-(P.base+12))/12);
  c.n.forEach((m,i)=>note(P.chords[0],m,t+i*.05,2.6,P.chords[0]==='organ'?.3:.6,N.ch,.03,.9));note(P.bass[0],c.b,t,2.6,.6,N.bs,.03,.8);
  const top=[...Array(11).keys()].map(d=>pitch(P,d)).filter(m=>c.pc.has(m%12));note(st.tune.by,top[top.length>>1]+oct,t+.12,2.4,L.v*.8,N.tune,.05,.9)}
 const stab=(set,m,t,dur,vel,to)=>note(set,m,t,dur,vel,to,.006,.07,{organ:.16,cbass:.09,cello:.1}[set]||0); // short notes leave out a slow start
 let nz;const noise=()=>{if(!nz){nz=ac.createBuffer(1,ac.sampleRate*.5,ac.sampleRate);const d=nz.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=rnd()*2-1}const s=ac.createBufferSource();s.buffer=nz;return s};
 function drum(k,t,v,to){
  const g=ac.createGain();g.connect(to);
  const nb=(type,f,q,vol,len,at=0)=>{const s=noise(),F=ac.createBiquadFilter(),h=ac.createGain();F.type=type;F.frequency.value=f;F.Q.value=q;h.gain.setValueAtTime(vol,t+at);h.gain.exponentialRampToValueAtTime(.0008,t+at+len);s.connect(F);F.connect(h);h.connect(g);s.start(t+at,rnd()*.2);s.stop(t+at+len+.02)};
  const sn=(f0,f1,sl,vol,len)=>{const o=ac.createOscillator(),h=ac.createGain();o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+sl);h.gain.setValueAtTime(vol,t);h.gain.exponentialRampToValueAtTime(.0008,t+len);o.connect(h);h.connect(g);o.start(t);o.stop(t+len+.02)};
  g.gain.value=v;
  if(k==='k'){sn(130,46,.1,1.15,.3);nb('lowpass',900,.7,.25,.02)}
  else if(k==='t'){sn(150,82,.12,.95,.42);nb('bandpass',420,1,.5,.09)}
  else if(k==='w'){sn(860,820,.03,.4,.06);nb('bandpass',1700,4,1.3,.07)}
  else if(k==='h')nb('highpass',6800,.7,.42,.055);
  else if(k==='b')nb('bandpass',3600,.8,.75,.09);
  else if(k==='c'){for(const [a,q] of [[0,.7],[.011,.7],[.024,1.1]])nb('bandpass',1250,1.5,q,q>1?.13:.018,a)}
  return g}
 const hum=(g,k)=>{const x=Math.sin(g*12.9898+k*78.233)*43758.5453;return (x-Math.floor(x))*2-1};

 /* everything continuous: called whenever something changes */
 const lev=(p,st,k)=>{ // how much of each player is heard, 0 to 1
  if(k==='tune')return st.off.tune?0:1;if(k==='place')return st.off.place?0:Math.pow(st.place.a/100,1.5);
  if(st.off[k]!=null)return st.off[k]?0:1;return clamp((st.band.a-enter(st)[k])/10,0,1)};
 function mix(p,st,o={}){
  key=st.band.key||0;const t=ac.currentTime,P=PIECES[p],to=(n,v,k=.04)=>{n.setTargetAtTime(v,t,k)},solo=o.solo,f=o.scale||{},q=o.quick?.02:.05;
  const pick={tune:solo&&solo!=='tune'?0:1,band:solo&&solo!=='band'?0:1,place:solo&&solo!=='place'?0:1};
  to(N.tune.gain,o.hush?0:lev(p,st,'tune')*P.mix.tune*pick.tune*(f.tune??1),q);
  for(const k of ['ch','bs','bt','st'])to(N[k].gain,lev(p,st,k)*P.mix[k]*LOUD[st.band.style][k]*pick.band*(f[k]??1),q);
  to(N.taps.gain,.9*pick.band,q);
  for(const n in N.pl)to(N.pl[n].gain,n==='p_'+st.place.kind?1:0,.12);
  to(N.place.gain,(solo==='place'?1.1:lev(p,st,'place')*PLACE*(f.place??1))*pick.place,.06);
  const l=st.place.b/100,far=st.place.c/100;
  to(N.lp.frequency,Math.min(ac.sampleRate*.45,340*Math.pow(2,5.6*l)),.05);
  to(N.dry.gain,1-.62*far,.06);to(N.send.gain,.05+.68*Math.pow(far,1.3),.06);to(N.tapsWet.gain,.05+.6*far,.06);
  to(N.master.gain,.57*(o.vol??1),.06)}

 /* one sixteenth. fx tells the page what was just heard.
    st.band.shape: four numbers, how much busier or quieter each bar is than the Busy slider says. band.js takes them from the photo */
 function step(p,st,g,t,dt,notes,o={}){
  key=st.band.key||0;const P=PIECES[p],bar=Math.floor(g/P.bar),s=g%P.bar,cs=chordsOf(p,st),c=cs[bar],busy=clamp(Math.floor(clamp(st.band.b+(st.band.shape?st.band.shape[bar]:0),0,100)/25.01),0,3),way=st.band.style,S=ST[way===2?'beat'+P.bar:P.along],fx=o.fx||(()=>{}),h=k=>1+.09*hum(g,k),jit=k=>t+Math.max(0,.006*(1+hum(g,k+9)));
  const len=(pat,i)=>{let n=1;while(i+n<pat.length&&pat[i+n]==='.')n++;return n},A=P.chords[0],B=P.bass[0],E=P.extra[0],sus=A==='organ',most=P.clip||9;
  t+=late(P,s)*dt;
  // tune
  const L=LEADS[st.tune.by],oct=12*Math.round((L.mid-(P.base+12))/12),hold=.28+.92*st.tune.c/100;
  for(const n of notes){if(n.g!==g)continue;
   const v=L.v*(s===0?1:.88)*h(1)*(o.star===bar?1.12:1);
   note(st.tune.by,n.m+oct,jit(1),n.len*dt*hold,v,N.tune,L.pluck?0:Math.min(L.att+.02*(st.tune.c/100),.08),L.rel+.25*st.tune.c/100);
   if(o.star===bar)note('harp',n.m+12*Math.round((79-n.m)/12),t+.012,n.len*dt,.5,N.tune,0,.6);
   fx({t,k:'tune',n})}
  if(way===1)answer();else if(way===2)beat();else{
  // chords
  let pat=S.ch[busy],x=pat[s];
  if(x!=='.'){const k=A,own=len(pat,s)*dt,ring=sus?own*.98:(P.bar-s)*dt,vv=(sus?.42:.78)*h(2),nn=c.n;
   if(x>='0'&&x<='5')note(k,nn[+x],jit(2),Math.min(ring,most),vv*(x==='0'?1:.86),N.ch,sus?.05:0,.3);
   else{const set=x==='*'?nn:x==='+'?[nn[2],nn[3],nn[4]]:x==='#'?[nn[1],nn[2],nn[3],nn[4]]:[nn[0],nn[1],nn[3]],down=(s/2|0)%2===0;
    (down?set:[...set].reverse()).forEach((m,i)=>note(k,m,t+i*(x==='*'?.012:sus?0:.007),Math.min(most,sus?own*.98:own*1.05),vv*(set.length>4?.62:.74),N.ch,sus?.08:0,sus?.35:.25))}
   fx({t,k:'ch'})}
  // bass
  pat=S.bs[Math.min(2,busy)];x=pat[s];
  if(x!=='.'){const k=B,to=cs[(bar+1)%4].b,m=x==='a'?to+(to<c.b?1:-1):c.b+(x==='5'?(c.b>=40?-5:7):x==='8'?12:x==='3'?(c.pc.has((c.b+3)%12)?3:4):0),own=len(pat,s)*dt;note(k,m,jit(3),own*.94,(k==='cbass'?.62:.8)*(x==='R'?1:.86),N.bs,k==='cbass'?.03:0,.12);fx({t,k:'bs'})}
  // beat
  const kit=P.kit,lv=busy===0?1:busy===1?2:3;let hit=false;const row={};
  for(let i=0;i<lv;i++)for(const v in kit[i])row[v]=kit[i][v];
  for(const v in row){let e=row[v][s];if(e!=='.'&&e!=null){drum(v,t,(+e/9)*h(4),N.bt);hit=hit||v!=='h'&&v!=='b'}}
  if(hit)fx({t,k:'bt'});
  // the fourth player holds the chord
  if(s===0){const k=E;if(k==='piano')[c.n[3],c.n[4],c.n[5]].forEach((m,i)=>note(k,m+12,t+i*.01,P.bar*dt*.9,.5,N.st,0,.4));else [c.n[2],c.n[4]].forEach(m=>note(k,m,t,P.bar*dt*.97,.55,N.st,Math.min(.4,P.bar*dt*.25),.5));fx({t,k:'st'})}}
  if(o.fill&&way!==1&&bar===3&&s>=P.bar-4&&s%2===0&&busy>0)drum(P.bar===12?'t':'w',t,.4,N.bt);
  // your taps
  for(const h of st.band.taps)if(Math.round(h.s)===g&&h.skip!==o.pass){drum(['c','w','k'][h.z],t,.85,N.taps);fx({t,k:'tap',h})}
  // the background comes forward where it is brushed
  const w=!o.flat&&(o.brush||st.place.wash&&st.place.wash[Math.min(COLS-1,Math.floor((g+.5)/P.L*COLS))]);
  N.wash.gain.setTargetAtTime(w?1.9:1,t,.12);N.duck.gain.setTargetAtTime(w?.42:1,t,.12);
  if(s===0)fx({t,k:'bar',bar});

  /* in the gaps: a chord, then the rest of the line with a note of the chord under it, then silence */
  function answer(){const b=breath(P,bar),r=notes.room?notes.room[g]:s>=b?[s-b,P.bar-s]:null;if(!r)return;const [k,left]=r,go=busy===0?k===0:busy===1?k%4===0:busy===2?k%2===0:k%4!==1;
   const near=(m,e)=>{for(const d of e)if(c.pc.has((m+d+120)%12))return m+d;return m},every=[left,4,2,1][busy];
   if(go){const y=st.tune.line&&st.tune.line[Math.min(COLS-1,Math.floor((g+.5)/P.L*COLS))],top=y==null?c.n[2+(k>>1)%4]:near(pitch(P,degOf(y)+lift(st)),[0,-1,1,-2,2,-3,3]),low=near(top,[-3,-4,-5,-6,-7,-8,-9]),d=(sus?Math.min(left,every)*.9:left)*dt,v=(sus?.5:.86)*h(2);
    (k?[low,top]:[c.n[1],low,top]).forEach((m,i)=>note(A,m,t+i*(sus?0:.01),d,v*(k?.92:.84),N.ch,0,.12));fx({t,k:'ch'});
    drum(P.hit,t,(k?.5:.95)*h(4),N.bt);if(!k&&P.bar===16)drum('k',t,.62,N.bt);fx({t,k:'bt'})}
   if(!k||(k===4&&busy>1&&left>2)){note(B,c.b+(k?(c.b>=40?-5:7):0),t,left*dt*.9,(B==='cbass'?.66:.85),N.bs,B==='cbass'?.02:0,.1);fx({t,k:'bs'})}
   if(!k){[c.n[2],c.n[4]].forEach(m=>note(E,m+(E==='piano'?12:0),t,left*dt*.92,.55,N.st,E==='piano'?0:.05,.14));fx({t,k:'st'})}}

  /* as a beat: everybody short, together with the drums */
  function beat(){let pat=S.ch[busy],x=pat[s];const on=s%(P.bar===12?6:4)===0;
   if(x!=='.'){[c.n[1],c.n[2],c.n[3],c.n[4]].forEach(m=>stab(A,m,t,sus?.17:.1,(sus?.62:.74)*(on?1:.8)*h(2),N.ch));fx({t,k:'ch'})}
   pat=S.bs[Math.min(2,busy)];x=pat[s];if(x!=='.'){stab(B,c.b+(x==='5'?(c.b>=40?-5:7):x==='8'?12:0),t,Math.min(.26,len(pat,s)*dt*.65),(B==='cbass'?.95:.9)*(on?1:.88),N.bs);fx({t,k:'bs'})}
   let hit=0;HARD[P.bar].slice(0,busy===0?1:busy===1?2:3).forEach(r=>{for(const v in r){const e=r[v][s];if(e!=='.'){drum(v==='x'?P.hit:v,t,e/9*h(4),N.bt);hit=1}}});if(hit)fx({t,k:'bt'});
   if(s%(P.bar/2)===0){[c.n[2],c.n[4]].forEach(m=>stab(E,m+(E==='piano'?12:0),t,E==='piano'?.16:.3,.85*(s?.8:1),N.st));fx({t,k:'st'})}}}
 return{N,load,note,drum,mix,step,lev,cut,hold,ending}}

const bpmOf=(p,st)=>PIECES[p].bpm*(.6+.8*st.band.c/100);
return{PIECES,LEADS,SETS,SOUNDS,WAYS,COLS,bandFor,FITS,make,melody,enter,chordsOf,colsFromPoints,smooth,bpmOf,degOf,pitch,clamp}})();
if(typeof module!=='undefined')module.exports=Music;
