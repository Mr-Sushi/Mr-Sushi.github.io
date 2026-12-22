/* FretCase, a sketch map of central Newcastle. One unit is about a metre; the places sit where they really are, the rest is simplified. */
const WalkMap=(()=>{
const at=[[179,211],[722,412],[888,957],[1617,868]];
const ROUTE=[[179,211],[262,300],[330,345],[530,378],[722,412],[770,520],[830,680],[858,770],[868,860],[888,957],[950,985],[1010,975],[1190,922],[1450,842],[1580,790],[1617,868]];
const N=[[-900,1980],[100,1660],[330,1570],[560,1480],[770,1300],[930,1120],[1040,1005],[1190,948],[1320,905],[1450,868],[1580,805],[1720,775],[1860,800],[2050,900],[2300,1080],[3000,1300]];
const Z=[[-900,2140],[100,1800],[380,1700],[600,1610],[860,1430],[1010,1250],[1100,1115],[1215,1065],[1340,1020],[1480,985],[1650,930],[1760,900],[1850,925],[2000,1030],[2250,1210],[3000,1460]];
const ROADS=[[[-900,60],[-300,250],[100,330],[330,345],[530,378],[722,412],[960,430],[1200,480],[1500,520],[3000,470]],[[330,345],[210,322],[60,190],[-200,-60],[-800,-600]],[[530,378],[590,200],[620,20],[640,-900]],[[722,412],[745,200],[770,0],[790,-900]],
 [[722,412],[770,520],[830,680],[858,770],[905,860],[990,985]],[[722,412],[650,590],[560,790],[479,985]],[[479,985],[650,870],[858,770],[1060,730],[1300,745],[1600,700],[3000,560]],[[-900,500],[-300,600],[200,760],[479,905],[800,870]],[[858,770],[868,860],[880,950],[940,1060]],
 [[990,985],[1190,920],[1450,842],[1580,778],[1760,745],[1900,760]],[[960,-900],[950,100],[960,430],[1010,640],[1060,730],[1130,860],[1185,948]],[[1200,1070],[1230,1300],[1260,2000]],[[1650,930],[1700,1100],[1600,1400],[1610,2000]],[[1230,1300],[1700,1180],[2300,1500]],[[-200,900],[200,1200],[479,1100]],[[1300,745],[1340,300],[1300,-900]]];
const RAIL=[[-900,1180],[-300,1080],[200,1040],[479,1010],[720,960],[925,925],[1080,868],[1300,805],[1600,610],[3000,200]];
const BR=[[[332,1572],[386,1700]],[[545,1488],[592,1612]],[[792,1284],[866,1424]],[[942,1104],[1030,1232]],[[1048,1002],[1100,1114]],[[1188,949],[1206,1068]]];
const path=(p,s=.22)=>{let d=`M${p[0]}`;for(let i=0;i<p.length-1;i++){const a=p[i-1]||p[i],b=p[i],c=p[i+1],e=p[i+2]||c;d+=`C${b[0]+(c[0]-a[0])*s*.75} ${b[1]+(c[1]-a[1])*s*.75} ${c[0]-(e[0]-b[0])*s*.75} ${c[1]-(e[1]-b[1])*s*.75} ${c[0]} ${c[1]}`}return d};
const river=path(N)+'L'+[...Z].reverse().map(p=>p.join(' ')).join('L')+'Z';
const near=(x,y,l,r)=>{for(let i=1;i<l.length;i++){const a=l[i-1],b=l[i],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)));if(Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)<r)return true}return false};
function blocks(){let s=9;const R=()=>((s=(s*16807)%2147483647)/2147483647),yAt=(l,x)=>{for(let i=1;i<l.length;i++)if(x<=l[i][0]){const a=l[i-1],b=l[i];return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])}return 1e4};let o='';
 for(let x=-560;x<2500;x+=84)for(let y=-620;y<1900;y+=72){const X=x+R()*26,Y=y+R()*22,w=30+R()*36,h=24+R()*30,cx=X+w/2,cy=Y+h/2;if(R()<.16)continue;
  if(cy>yAt(N,cx)-48&&cy<yAt(Z,cx)+48)continue;if(Math.hypot(cx-150,cy+30)<190||Math.hypot(cx-179,cy-211)<110)continue;if(ROADS.some(l=>near(cx,cy,l,38))||near(cx,cy,RAIL,34)||near(cx,cy,ROUTE,42))continue;
  o+=`M${X.toFixed(0)} ${Y.toFixed(0)}h${w.toFixed(0)}v${h.toFixed(0)}h-${w.toFixed(0)}z`}return o}
const ground=()=>`<rect x="-900" y="-900" width="3900" height="3200" fill="#EBE0C7"/><path d="M20 80L40 -170L260 -220L350 -30L310 120L235 118L180 60Z" fill="#C9D3A6" stroke="#C9D3A6" stroke-width="30" stroke-linejoin="round"/><path d="M110 -90q50 -40 110 0t60 60q-70 20 -110 -10t-60 -50z" fill="#A9C8D6"/>
<path d="${blocks()}" fill="#DDD0B2"/>${ROADS.map((r,i)=>`<path d="${path(r)}" fill="none" stroke="#FBF6E9" stroke-width="${i<11?20:16}" stroke-linecap="round"/>`).join('')}
<path d="${river}" fill="#A9C8D6"/><path d="${path(N.map((p,i)=>[(p[0]+Z[i][0])/2-20,(p[1]+Z[i][1])/2]))}" fill="none" stroke="#C6DCE5" stroke-width="9" stroke-dasharray="70 90"/>
<path d="${path(RAIL)}" fill="none" stroke="#8D7C5F" stroke-width="7"/><path d="${path(RAIL)}" fill="none" stroke="#EBE0C7" stroke-width="4" stroke-dasharray="16 16"/>
${BR.map(b=>`<path d="M${b[0]}L${b[1]}" stroke="#FFFDF6" stroke-width="17"/><path d="M${b[0]}L${b[1]}" stroke="#7B7F6B" stroke-width="5"/>`).join('')}<path d="M1580 800Q1690 850 1652 934" fill="none" stroke="#fff" stroke-width="15"/><path d="M1580 800Q1690 850 1652 934" fill="none" stroke="#7B7F6B" stroke-width="4"/><path d="M1580 800Q1560 890 1652 934" fill="none" stroke="#7B7F6B" stroke-width="4"/>
<path d="M179 164c56 0 74 18 74 47s-18 47-74 47-74-18-74-47 18-47 74-47zM179 184c-36 0-46 10-46 27s10 27 46 27 46-10 46-27-10-27-46-27z" fill="#CDBE9B" fill-rule="evenodd"/>`;
return{at,ROUTE,path,ground,legs:[[430,362],[800,600],[1320,884]]}})();
