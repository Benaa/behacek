// Original vector scenery, generated deterministically for each event.
function randomFor(seed) {
  return () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
}
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const svg=(box,content,mode="xMidYMid slice")=>`<svg aria-hidden="true" viewBox="${box}" preserveAspectRatio="${mode}" xmlns="http://www.w3.org/2000/svg">${content}</svg>`;
const path=(d,fill='none',stroke='none',w=1)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
function pine(x,y,h,color,rand) {
  let d='M0 0 L-1 -47 ';
  for(const s of [-1,1]){
    let side=[];
    for(let i=0;i<10;i++){
      const a=20+i*8,b=3+i*1.35;
      side.push([s*b*.53,a-10],[s*(b+rand()*3),a],[s*b*.78,a-2],[s*b*.94,a+2]);
    }
    const p=side.map(([x,y])=>Math.round(x)+' '+(y-100));
    d+=(s<0?p.reverse().join(' L')+' L0 -100 L':p.join(' L'))+' ';
  }
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(h/100).toFixed(3)})">${path(d+' L1 -47 L2 0Z',color)}</g>`;
}
// Event covers retain their original palettes and composition.
function eventLandscape(seed){
  const r=randomFor(351+seed*981), a=seed%5;
  const colors=
    [['#f8f6e8','#f9dda4','#c8cfad','#98b6a0','#61957e','#326f60','#164d42','#0a332b','#ff894d'],
    ['#f9e8cc','#ffc68a','#ddac72','#bc8060','#b06036','#763e2f','#4d2922','#281f1e','#fc6a21'],
    ['#def2f2','#faf0cb','#b0ced6','#7cabbf','#428099','#31647b','#1d4855','#142f3e','#ffbd5a'],
    ['#fff0c8','#f4e3a8','#d4ce86','#a0b566','#738b42','#465f30','#243f29','#142e20','#ff9936'],
    ['#fce5cd','#ffcc98','#dfa894','#aa8082','#785869','#48394f','#2b2940','#1b192b','#ff754a']][a];
  const [sky,haze,far,mid,hill,wood,deep,ink,sun]=colors;
  const id='sky'+seed+'0';
  let b=`<defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset="1" stop-color="${haze}"/></linearGradient></defs>
    <rect width="1500" height="465" fill="url(#${id})"/>`;
  const sx=860+r()*260,sy=122;

  b+=`<circle cx="${sx}" cy="${sy}" r="70" fill="${sun}"/>`;
  b+=`<g fill="#fffdf1" opacity=".79">${seq(12,i=>{
    const x=600+r()*900,y=36+r()*123;
    return `<path transform="translate(${x} ${y}) scale(${.4+r()})" d="M-96 0 Q-89 -2 -67 -2 Q-52 -9 -27 -7 Q-19 -14 5 -10 Q18 -8 19 -4 L85 0Z"/>`
  })}</g>`;
  const curve=(x,j)=> [187,214,258,306,380,445][j]+
    Math.sin(x*.009+j*2.7+seed)*[31,29,44,37,48,30][j]+Math.cos(x*.0048+j*4+seed)*26+Math.sin(x*.022+j)*7;
  [far,mid,hill,wood,deep,ink].forEach((col,j)=>{
    let d='M-10 480';
    for(let x=-10;x<=1510;x+=3){
      const y=curve(x,j)+(r()-.5)*(j<2?6:11);
      d+='L'+x+' '+Math.round(y);
    }
    b+=path(d+'V480Z',col);
    if(j===3)b+=path('M1040 311 Q995 327 925 338 C745 376 1228 380 832 470 H1020 C1265 367 782 375 943 339Z','#f0d998');
  });
  for(let i=0;i<11;i++){let x=i%2?555+r()*225:1160-r()*140;b+=pine(x,490,80+r()*280,ink,r)}
  return svg('510 0 700 465',b);
}

// Prague time is also used on devices outside Czechia. UTC solar noon accounts
// for longitude and the equation of time when the forecast is unavailable.
const pragueDate=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Prague',day:'2-digit',month:'2-digit',year:'numeric'});
const seasons=['jaro','leto','podzim','zima'];
const clamp01=n=>Math.min(1,Math.max(0,n));
function lightAt(date,forecast,preview=''){
 const [,mm]=pragueDate.format(date).split('/');
 let season=seasons[Math.floor(((Number(mm)+9)%12)/3)];
 const day=86400000,epoch=date.getTime(),midnight=Math.floor(epoch/day)*day;
 const n=1+(midnight-Date.UTC(date.getUTCFullYear(),0,1))/day;
 const rad=Math.PI/180,b=2*Math.PI*(n-81)/365;
 const dec=23.44*rad*Math.sin(b),lat=50.08*rad;
 const noon=720-4*14.43-(9.87*Math.sin(2*b)-7.53*Math.cos(b)-1.5*Math.sin(b));
 const half=4/rad*Math.acos((Math.sin(-.833*rad)-Math.sin(lat)*Math.sin(dec))/(Math.cos(lat)*Math.cos(dec)));
 let rise=midnight+(noon-half)*60000,set=midnight+(noon+half)*60000;
 if(forecast?.date===pragueDate.format(date)){rise=forecast.rise;set=forecast.set}
 const minutes=Math.min(epoch-rise,set-epoch)/60000;
 let progress=(epoch-rise)/(set-rise);
 let period=minutes < -40?'noc':minutes<70?(progress<.5?'rano':'vecer'):'den';
 const demo=/^(jaro|leto|podzim|zima)-(rano|den|vecer|noc)$/.exec(preview);
 if(demo){
  season=demo[1];period=demo[2];
  progress={rano:.05,den:.48,vecer:.96,noc:1.4}[period];
 }
 return {season,period,progress:clamp01(progress),dark:period==='noc',
  lamp:period==='noc'||period==='vecer'||(period==='rano'&&progress<.02),
  weather:demo?null:forecast};
}
const weatherURL='https://api.open-meteo.com/v1/forecast?latitude=50.08&longitude=14.43&current=temperature_2m,weather_code,cloud_cover&daily=sunrise,sunset&timezone=Europe%2FPrague&timeformat=unixtime&forecast_days=1';
function parseWeather(data,now){
 const c=data?.current,d=data?.daily;
 const code=c?.weather_code,cloud=c?.cloud_cover,temp=c?.temperature_2m;
 const sunrise=d?.sunrise?.[0],sunset=d?.sunset?.[0];
 if(![c?.time,code,cloud,temp,sunrise,sunset].every(Number.isFinite)||
    Math.abs(c.time*1000-now)>90*60000||sunrise>=sunset||cloud<0||cloud>100||
    pragueDate.format(new Date(sunrise*1000))!==pragueDate.format(new Date(now)))return null;
 const kind=code>=95?'bouřka':(code>=71&&code<=77)||code===85||code===86?'sněžení':
  code>=51?'déšť':code>=45?'mlha':cloud>85?'zataženo':cloud>55?'oblačno':cloud>15?'polojasno':'jasno';
 return {rise:sunrise*1000,set:sunset*1000,date:pragueDate.format(new Date(now)),
  kind,cloud:cloud/100,temp:Math.round(temp),at:now};
}
let pragueWeather=null,weatherCheck=0;
function blend(a,b,t){
 const val=(hex,i)=>parseInt(hex.slice(i,i+2),16);
 return '#'+[1,3,5].map(i=>Math.round(val(a,i)*(1-t)+val(b,i)*t).toString(16).padStart(2,'0')).join('');
}
function palette(state){
 // Left background, sky, horizon, three ridges, forest, meadow, near trees, trail, leaves.
 const base={
  jaro:'#f6f7e6 #afe0e8 #fff2bf #b2cca8 #81b69a #579c79 #276550 #89b65e #113e36 #ffe2aa #ffbfca',
  leto:'#f8f6e8 #92d3e6 #ffe6aa #b6c8a9 #76aea2 #448979 #226454 #64a275 #0a392e #ffd996 #b5cd58',
  podzim:'#fff1dd #edbd97 #ffe5a0 #d9af72 #bd7a4c #a25532 #674432 #bc7039 #392e29 #ffc778 #ed7626',
  zima:'#eff6fa #9dc9e7 #ffe7c0 #bdcfe0 #80a8c1 #4d849c #27546d #dfedf2 #153c50 #9dbece #f6fcff'
 }[state.season].split(' ');
 const toned={
  rano:'#fff0df #858ec1 #ffc798 #d6a394 #af8295 #725d79 #403e64 #cca886 #272f49 #ffe1ba #ffac7c',
  vecer:'#ffdfbc #615387 #ff945d #f2936e #c26a61 #854959 #513751 #a4594c #21243d #ffb677 #dc6737',
  noc:'#0c1932 #09142e #536dac #4f6596 #354d7a #243d64 #152c4d #1c3b59 #08182d #688ca7 #496589'
 }[state.period]?.split(' ');
 let colors=base.map((v,i)=>toned?blend(v,toned[i],state.dark?(i===7&&state.season==='zima' ? .73:.97):i<3 ? .94:.77):v);
 const dull=(state.weather?.cloud||0)*(state.dark ? .32:.68);
 colors=colors.map((v,i)=>blend(v,state.dark?'#213047':i<3?'#bacbd3':'#647881',i<3?dull:dull*.46));
 if(state.weather?.kind==='bouřka'){
  colors=colors.map((c,i)=>i===0?c:blend(c,i===2?'#777897':'#232947',state.dark ? .32 : i===1 ? .79 : .47));
 }
 return colors;
}
function pinHead(){
 return '<circle r="43.5" fill="none" stroke="#e50020" stroke-width="13"/>';
}
function mapPin(){
 return `<g transform="translate(1183 318)">
  <ellipse cx="9" cy="93" rx="29" ry="5" fill="#05172c" opacity=".28"/>
  <path d="M-4 45H4L1 94H-1Z" fill="#253041"/><path d="M-2 47H0V91Z" fill="#fffae8"/>
  ${pinHead()}
 </g>`;
}
// Each route is drawn in the same coordinate system as the terrain.
// The last step of each approach faces the ring. Both sides can be occupied.
const bend='M1088 279 C1024 304 806 308 951 345 ';
const runTracks={
 trail:bend+'C1032 366 1092 379 1123 414',
 lower:'M794 484 C939 445 1100 437 1123 414',
 grove:'M1370 327 Q1280 344 1214 367 Q1293 383 1243 414',
 hillside:'M697 352 Q840 393 1020 358 C1152 332 1312 374 1243 414',
 backtrack:bend+'C1010 366 1152 396 1080 421 C1010 442 934 444 962 434 Q1014 411 1123 414',
 loop:'M790 481 C1040 440 1180 421 1260 374 C1327 335 1320 387 1243 414',
 meadow:'M586 361 C755 380 797 337 939 355 S1172 339 1394 352',
 ridge:'M624 335 Q778 301 876 320 T1086 304 Q1218 325 1390 316',
 diagonal:'M706 405 Q856 383 990 327 T1410 294',
 shortcut:bend+'C990 365 922 387 820 403 Q727 421 605 404',
 bypass:bend+'C1020 366 1130 393 1080 414 C1040 440 910 457 817 490',
 forest:'M1390 289 Q1285 255 1180 274 T980 277 Q908 242 823 278 T593 299'
};
function beacon(){
 return `<g class="beacon">
  <path d="M0 0 L140 11 Q150 30 134 57Z" fill="url(#beam)"/>
  <ellipse cx="91" cy="33" rx="56" ry="8" fill="url(#aura)" opacity=".6"/>
  <circle r="34" fill="url(#aura)"/><circle r="5.6" fill="#ffffdb"/>
 </g>`;
}
const jerseys=[
 ['#ff521b','#c53318','#293854','#485577'],
 ['#1667cb','#134288','#4882be','#204890'],
 ['#ffe24b','#e89d12','#e9ba36','#b07616'],
 ['#bf2a78','#871a63','#ce629f','#742861'],
 ['#14bfa5','#097d76','#23a59f','#176771'],
 ['#884bd6','#4e2791','#9472cb','#6547a6'],
 ['#86c51e','#48782a','#83a437','#487225'],
 ['#f54545','#a52326','#d05659','#96394b'],
 ['#00a4c7','#106581','#40d4ef','#288097'],
 ['#f9f2da','#938979','#faf8ed','#b5ada4'],
 ['#ea78af','#9b3768','#f49fc1','#bc6c91'],
 ['#633b26','#3e2719','#ca8859','#945435']
];
function runnerOutfit({season,weather}){
 const temp=weather?.temp;
 const wet=weather?.kind==='déšť'||weather?.kind==='bouřka';
 const cold=season==='zima'||weather?.kind==='sněžení'||temp<=5;
 const shorts=!cold&&(Number.isFinite(temp)?temp>=16:season==='leto');
 return {cold,wet,shorts};
}
function runner(state,index=0){
 const {lamp}=state;
 const {cold,wet,shorts}=runnerOutfit(state);
 const kit=jerseys[index],shirt=kit[lamp?2:0],sleeve=kit[lamp?3:1];
 const jacket=wet||cold,covered=jacket||!shorts;
 const trim=lamp?'#feffab':'#fff8d3';
 const headwear=cold?`<g class="beanie">
    <path d="M-3 -33Q-5 -47 5 -48Q16 -48 17 -36L12 -34L-3 -30Z" fill="${kit[0]}"/>
    <path d="M-2 -40Q6 -44 15 -41" stroke="${trim}" stroke-width="2.3"/>
    <circle cx="4" cy="-49" r="4.3" fill="${kit[0]}"/>
    <path d="M-2 -33L15 -36" stroke="${kit[1]}" stroke-width="5.6"/>
   </g>`:wet?`<path class="hood" d="M-6 -23Q-10 -40 5 -43Q15 -44 20 -36L8 -35Q1 -32 6 -23Z" fill="${kit[0]}" stroke="${sleeve}" stroke-width="2"/>`:
   `<path d="M1 -35L16 -36" stroke="${shirt}" stroke-width="3"/>`;
 return `<g class="runner">
  <ellipse rx="23" ry="3" opacity=".26" fill="#08182d"/>
  <g class="stride" fill="none" stroke-linecap="round" stroke-linejoin="round">
   <path data-limb="backArm" stroke="${covered?sleeve:'#bb704a'}" stroke-width="${covered?6.6:5}"/>
   <path data-limb="backLeg" stroke="${shorts?'#bc704a':'#1b3049'}" stroke-width="${shorts?5.8:7}"/>
   ${shorts?'<path data-limb="backShorts" stroke="#253958" stroke-width="10" stroke-linecap="butt"/><path data-limb="backSock" stroke="#dbdfd2" stroke-width="6.3"/>':''}
   <path data-limb="backShoe" stroke="#ffd484" stroke-width="4.6"/>
   <path data-limb="leg" stroke="${shorts?'#f4af79':'#102039'}" stroke-width="${shorts?6.2:7.5}"/>
   ${shorts?'<path data-limb="shorts" stroke="#12233d" stroke-width="11.5" stroke-linecap="butt"/><path data-limb="sock" stroke="#fffbed" stroke-width="6.8"/>':''}
   <path data-limb="shoe" stroke="#ff6424" stroke-width="5"/>
   <g class="upperBody">
   <path d="${jacket?'M-8 3L-6 -18Q-1 -31 10 -24L11 -11L8 4Z':'M-6 2L-3 -19Q0 -28 10 -24L9 -10L6 3Z'}" fill="${shirt}"/>
   <path d="M-5 -3L7 -7" stroke="${trim}" stroke-width="3"/>
   <path d="M4 -22L7 -27" stroke="#9e553d" stroke-width="5"/>
   ${jacket?'<path d="M0 -24L9 -25" stroke="'+kit[0]+'" stroke-width="5.5"/><path d="M8 -19L6 -3" stroke="#fffece" opacity=".84" stroke-width="1.6"/>':''}
   <g class="gaze">
   <path d="M2 -32Q3 -41 13 -36L16 -29H14Q14 -21 7 -25Z" fill="#f3ab76"/>
   <path d="M1 -29Q-3 -40 9 -40Q15 -40 15 -34L6 -33L5 -28Z" fill="#122137"/>
   ${headwear}
   ${lamp?'<path d="M0 -34L16 -35" stroke="#ddf5c5" stroke-width="2.5"/><g transform="translate(16 -35)">'+beacon()+'</g>':''}
   </g></g>
   <path data-limb="arm" stroke="${covered?kit[0]:'#ed9963'}" stroke-width="${covered?6.7:5.4}"/>
   <path data-limb="sleeve" stroke="${sleeve}" stroke-width="${jacket?8.6:7}"/>
   <g class="map" opacity="0" stroke-linejoin="round">
    <path d="M-15 -9L-5 -7L5 -10L15 -8V9L5 7L-5 10L-15 8Z" fill="#fffdf3" stroke="#b69465" stroke-width="1"/>
    <path d="M-14 -7L-8 -5L-9 1L-14 4ZM5 -9L14 -7V-2L9 -4L5 -1Z" fill="#8fc069"/>
    <path d="M-5 -7V10M5 -10V7" stroke="#dddbb8" stroke-width="1.2"/>
    <path d="M-12 4L-4 -3L4 3L12 -4" stroke="#b42865" stroke-width="1.3"/>
    <circle cx="4" cy="3" r="2.7" stroke="#b42865" stroke-width="1.3"/>
   </g>
   <circle class="hand" r="${cold?3.7:3}" fill="${cold?kit[0]:'#ffc093'}"/>
  </g></g>`;
}
function valley(state){
 const {season,period,progress,dark,lamp,weather}=state;
 const [paper,sky,haze,far,mid,hill,wood,grass,ink,trail,leaf]=palette(state);
 const winter=season==='zima',spring=season==='jaro',autumn=season==='podzim';
 const fog=weather?.kind==='mlha',snow=weather?.kind==='sněžení';
 const rain=['déšť','bouřka'].includes(weather?.kind);
 const cloud=fog?1:weather?.cloud??(dark ? .04:.22);
 const r=randomFor(728),star=randomFor(272),cr=randomFor(628);
 const sunX=821+399*progress,sunY=199-(winter?91:123)*Math.sin(progress*Math.PI);
 const sun=period==='den'?'#ffcd64':period==='vecer'?'#ffda78':'#fff2b6';
 const snowColor=blend(grass,'#ffffff',dark ? .14:.74);
 const skyLight=dark?'#fdf3c4':sun;
 const cone=`<radialGradient id="aura"><stop stop-color="#fffdd5" stop-opacity=".97"/><stop offset=".35" stop-color="#ffed9c" stop-opacity=".47"/><stop offset="1" stop-color="#ffdd90" stop-opacity="0"/></radialGradient>
 <linearGradient id="beam"><stop stop-color="#fffcd0" stop-opacity=".83"/><stop offset="1" stop-color="#ffe592" stop-opacity="0"/></linearGradient>`;
 let b=`<defs>
 <linearGradient id="horizon" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset=".86" stop-color="${haze}"/></linearGradient>
 <linearGradient id="slope" x2="0" y2="1"><stop stop-color="${grass}"/><stop offset="1" stop-color="${blend(grass,wood,winter ? .24:.5)}"/></linearGradient>
 <radialGradient id="halo"><stop stop-color="${skyLight}" stop-opacity=".62"/><stop offset="1" stop-color="${skyLight}" stop-opacity="0"/></radialGradient>
 ${cone}
 ${Object.entries(runTracks).map(([id,d])=>'<path id="track-'+id+'" d="'+d+'"/>').join('')}
 </defs><rect width="1500" height="330" fill="url(#horizon)"/>`;
 if(dark)b+=`<g fill="#fffdf3" opacity="${1-cloud}">${seq(138,()=>{
  const x=Math.round(430+star()*1070),y=Math.round(star()*234);
  return `<circle cx="${x}" cy="${y}" r="${(.5+star()*1.3).toFixed(1)}" opacity="${(.38+star()*.62).toFixed(2)}"/>`
 })}</g>`;
 b+=`<g transform="translate(${dark?1055:sunX} ${dark?103:sunY})" opacity="${1-cloud*.93}">
 <circle r="${dark?122:187}" fill="url(#halo)"/>
 ${dark?'<path d="M12 -39A41 41 0 1 0 38 16A36 36 0 0 1 12 -39" fill="#fff6d6"/>':
 `<circle r="${winter?44:54}" fill="${sun}"/>`}</g>`;
 const storm=weather?.kind==='bouřka';
 const cloudTone=storm?(dark?'#4c5775':'#687894'):dark?'#8a9eb8':period==='den'?'#fffdf4':'#ffd9b1';
 b+=`<g opacity="${.28+cloud*.48}">${seq(Math.round(cloud*19),i=>{
  const x=Math.round(600+cr()*930),y=Math.round(24+cr()*157);
  return `<path fill="${i%3===0?blend(cloudTone,sky,.52):cloudTone}" transform="translate(${x} ${y}) scale(${(.46+cr()*.74+cloud*.79).toFixed(2)} ${(.5+cloud*1.6).toFixed(2)})" d="M-91 0Q-73 -6 -54 -5Q-46 -15 -19 -12Q-5 -29 23 -15Q42 -18 50 -7Q77 -6 99 0Z"/>`
 })}</g>`;
 // A distant fork over the ridge, without full-screen flashes.
 if(storm)b+=`<g class="lightning" fill="none" stroke="#fff5ce" stroke-linejoin="round">
 <path d="M1085 97L1066 127L1075 124L1044 157L1059 153L1016 217" stroke="#c7dafe" stroke-width="9" opacity=".18"/>
 <path d="M1085 97L1066 127L1075 124L1044 157L1059 153L1016 217" stroke-width="2.8"/>
 <path d="M1064 135L1080 148L1076 153L1102 177M1044 157L1024 169L1013 188" stroke-width="1.3"/>
 </g>`;
 const ridge=(x,j)=>[203,245,281,325][j]+[26,29,25,31][j]*Math.sin(.009*x+4.5+j*2.9)+Math.cos(.018*x+j)*9+Math.max(0,800-x)*.24;
 [far,mid,hill,wood].forEach((color,j)=>{
  let edge='M0 470';
  for(let x=0;x<=1504;x+=4){
   const y=Math.round(ridge(x,j)+r()*4);
   edge+='L'+x+' '+y;
   if(j>0&&x>480)edge+='l2 -'+Math.round(2+r()*j*6)+' 2 '+Math.round(3+r()*j*5);
  }
  b+=path(edge+'V470Z',color);
  if(winter&&j===0)b+=`<path d="${edge.slice(6).replace(/^L/,"M")}" fill="none" stroke="${snowColor}" stroke-width="4" opacity=".48"/>`;
  if(j===2&&lamp)b+=`<g class="forestLights"></g>`;
  if(j>=2)b+=seq(60,()=>{
   const x=570+r()*936;
   if(j===3&&x>850&&x<1120)return '';
   return pine(x,ridge(x,j)+7,17+r()*(j===2?24:60),color,r)
  });
  if(fog)b+=`<rect width="1500" height="465" fill="${haze}" opacity=".26"/>`;
 });
 b+=path('M0 465Q688 253 871 302Q981 326 1087 277Q1259 330 1500 265V470Z','url(#slope)');
 b+=path('M1088 279 C1024 308 824 304 956 339 C1072 365 1151 381 1150 414 C1140 449 1010 451 902 484 H688 C845 438 1074 425 1094 411 C1081 390 1006 370 946 351 C788 311 1024 300 1088 279Z',trail);
 // Small banks, stippled ground and scattered wildflowers around the bends.
 b+=path('M1100 465Q1228 339 1510 287V470Z',wood);
 b+=path('M-10 470V294Q494 213 902 465Z',wood);
 const flowers=spring?'#ffe9ee':autumn?'#feba52':'#fff4a8';
 b+=seq(85,i=>{
  const x=Math.floor(i%2?1095+r()*200:720+r()*190),y=Math.floor(350+r()*110);
  if(i%2&&x<1133||!(i%2)&&y>417)return '';
  return winter?`<path d="M${x} ${y}q7 -3 13 0Z" fill="${snowColor}" opacity=".67"/>`:
   `<path d="M${x} ${y}l-3 -8 4 5 4 -9 -3 12Z" fill="${wood}"/>`+
   (!dark&&i%3===0?`<circle cx="${x}" cy="${y-8}" r="2.1" fill="${flowers}"/>`:'')
 });
 if(!dark&&cloud<.75)b+=seq(4,i=>path(`M${759+i*29} ${110+Math.sin(i*1.6)*15-i*7}q8 0 11 5q2 -6 11 -8q-8 4 -10 12q-6 -7 -12 -9`,wood));
 b+='<g class="fieldRunners"></g>';
 b+=path('M1096 470Q1238 382 1310 370Q1440 336 1500 203V470Z',ink);
 b+=path('M0 470V260Q460 244 802 470Z',ink);
 function spruce(x,y,h){
  let tree=pine(x,y,h,ink,r);
  if(winter)tree+=`<g transform="translate(${x} ${y}) scale(${h/100})" fill="${snowColor}" opacity=".78">${seq(6,i=>{
   const w=4+i*2,l=-99+i*12;
   return `<path d="M0 ${l}l${-w} 16 ${w-1} -5 4 2 2 -3 ${w-5} 3Z"/>`
  })}</g>`;
  return tree;
 }
 for(const t of [[1472,354,350],[1412,364,289],[1355,396,239],[1290,408,146],[662,470,208],[730,475,142],[771,469,90]])b+=spruce(...t);
 if(!winter){
  for(const [x,y,h] of [[679,434,144],[742,467,102],[1302,402,137],[1450,352,183]]){
   b+=`<g transform="translate(${x} ${y}) scale(${h/160})">
    ${path('M-4 0L-1 -125L4 0M0 -46L-40 -105L1 -58M0 -76L31 -115L1 -67',ink)}
    ${seq(24,i=>{
      const dx=Math.round((r()-.5)*68),dy=Math.round(-129+r()*48+Math.abs(dx)*.24);
      const c=blend(leaf,wood,Math.min(.95,r()*.39+(dy+130)*.009));
      return `<circle cx="${dx}" cy="${dy}" r="${11+Math.round(r()*15)}" fill="${c}"/>`
    })}
    ${spring||autumn?seq(40,()=>`<circle cx="${Math.round(r()*77-38)}" cy="${-81-Math.round(r()*52)}" r="3" fill="${blend(spring?'#fff4f3':'#ffd260',ink,dark ? .85:.05)}"/>`):''}
   </g>`;
  }
 }
 b+=mapPin()+'<g class="trailRunners"></g>';
 if(rain||snow){
  const count=snow?150:storm?310:205;
  b+=`<g class="precip" fill="#ffffff" opacity="${snow ? .87:.5}">${seq(2,j=>`<g class="fall ${snow?'flakes':'drops'}" transform="translate(0 ${-465*j})">${seq(count,()=>{
   const x=510+Math.round(r()*1090),y=Math.round(r()*465);
   return snow?`<circle cx="${x}" cy="${y}" r="${1+Math.round(r()*1.7)}"/>`:`<path d="M${x} ${y}l-5 14" stroke="#e1f4ff" stroke-width="1.7"/>`
  })}</g>`)}</g>`;
 }
 return svg('0 0 1500 465',b,'xMidYMid slice');
}

// Times are relative to arrival at the pin. Blend the last steps into a
// planted stance, reach for the rim, unfold the map and turn to leave.
const stopDuration=4400;
function controlPose(ms,duration=stopDuration){
 const fade=(a,b)=>{
  const t=clamp01((ms-a)/(b-a));
  return t*t*(3-2*t);
 };
 return {
  stand:fade(-330,0)*(1-fade(duration-370,duration+230)),
  touch:fade(30,420)*(1-fade(890,1220)),
  read:fade(1140,1650)*(1-fade(duration-1020,duration-500)),
  turn:fade(duration-470,duration)
 };
}
function poseRunner(node,phase,pose){
 const {stand,touch,read}=pose;
 const swing=Math.sin(phase),lift=Math.cos(phase);
 const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 const transform=(sel,value)=>node.querySelector(sel).setAttribute('transform',value);
 transform('.stride','translate(0 '+(-35-3*swing*swing*(1-stand))+')');
 transform('.upperBody','rotate('+(-9*stand+7*read)+')');
 transform('.gaze','rotate('+(5*stand+29*read+read*3*swing)+' 6 -26)');
 const map=node.querySelector('.map');
 map.setAttribute('opacity',read);
 transform('.map','translate('+(11+12*read)+' '+(-1-10*read)+') rotate('+(-12+4*read*swing)+') scale('+(.16+.84*read)+')');
 const limb=(name,d)=>node.querySelector('[data-limb="'+name+'"]').setAttribute('d',d);
 const shorts=node.querySelector('[data-limb="shorts"]');
 const move=(point,angle,length)=>[point[0]+Math.sin(angle)*length,point[1]+Math.cos(angle)*length];
 for(const sign of [-1,1]){
  const front=sign===1,theta=.28+.79*swing*sign;
  const shin=theta-(.45+.92*(1+sign*lift));
  const kneeRun=move([0,0],theta,19);
  const knee=mix(kneeRun,[3+4*sign,17],stand);
  const ankle=mix(move(kneeRun,shin,18),[8*sign,33],stand);
  limb(front?'leg':'backLeg','M0 0L'+knee+'L'+ankle);
  if(shorts){
   // The hem follows the thigh while the sock follows the shin.
   limb(front?'shorts':'backShorts','M0 -1L'+mix([0,0],knee,.61));
   limb(front?'sock':'backSock','M'+mix(knee,ankle,.77)+'L'+ankle);
  }
  limb(front?'shoe':'backShoe','M'+ankle+'l7 '+(shin<-.85?4-3*stand:1));
  const arm=-.32-.86*swing*sign;
  const elbowRun=move([4,-20],arm,13);
  const shoulder=mix([4,-20],[1+2*read,-20],stand);
  let elbow=mix(elbowRun,[-4*sign,-7],stand);
  let wrist=mix(move(elbowRun,arm+1.83,13),[6*sign,5],stand);
  if(front){
   // (1123,414) + 1.12 * (30,-35-13) lands on the lower left rim.
   elbow=mix(elbow,[14,-12],touch);
   wrist=mix(wrist,[30,-13],touch);
  }
  elbow=mix(elbow,[6-3*sign,-7],read);
  wrist=mix(wrist,front?[15,-3]:[24,-10],read);
  limb(front?'arm':'backArm','M'+shoulder+'L'+elbow+'L'+wrist);
  if(front){
   limb('sleeve','M'+shoulder+'L'+mix(shoulder,elbow,.51));
   transform('.hand','translate('+wrist+')');
  }
 }
}
// Travel times at a normal pace. Approach paths also work in reverse as exits.
const routeTimes={
 trail:6200,lower:3350,grove:3300,hillside:7400,backtrack:9200,loop:6200,
 meadow:7700,ridge:8400,diagonal:7300,shortcut:7100,bypass:8200,forest:10900
};
// Draw once per runner, independently of frame rate. Keep both ends of a
// leg clear so that a map check never interrupts the punch or the fade-out.
const mapChance=.35,brakeMs=400,foldMs=350;
function planMapCheck(arrival,stop,exitTime,random){
 if(random()>=mapChance)return null;
 const after=exitTime>0&&random()<exitTime/(arrival+exitTime);
 const leg=after?exitTime:arrival;
 const margin=Math.max(850,leg*.18);
 const at=(after?arrival+stop:0)+margin+random()*(leg-2*margin);
 const hold=2*foldMs+1500+2500*random();
 return {at,hold,extra:hold+brakeMs};
}

// Wall time advances while route time slows to zero, holds, then catches
// the original speed. The integral of each speed ramp is half its length.
function mapMoment(elapsed,check){
 if(!check)return {time:elapsed};
 const {at,hold,extra}=check;
 const t=elapsed-at+brakeMs/2;
 if(t<=0)return {time:elapsed};
 if(t>=extra+brakeMs)return {time:elapsed-extra};
 const braking=Math.max(0,brakeMs-t),starting=Math.max(0,t-extra);
 const time=at+(starting**2-braking**2)/(2*brakeMs);
 const smooth=x=>x*x*(3-2*x);
 const stand=smooth(1-(braking+starting)/brakeMs);
 const read=smooth(clamp01(Math.min(t-brakeMs,extra-t)/foldMs));
 return {time,pose:{stand,read,touch:0,turn:0}};
}
function planRunner(active,random=Math.random,leader=null){
 const pick=list=>list[Math.floor(random()*list.length)];
 const freeKits=jerseys.map((_,i)=>i).filter(i=>!active.some(p=>p.kit===i));
 const speed=leader?leader.speed:.65+.8*random();
 const kit=pick(freeKits);
 const beat=(590+105*random())/Math.sqrt(speed);
 const freeSides=[1,-1].filter(side=>!active.some(p=>p.side===side));
 const roll=random();
 let side=0,track,exit,stop=0,reverse=random()<.5;
 if(leader&&!leader.side){
  track=leader.track;
  reverse=leader.reverse;
 }else if(freeSides.length&&(leader||roll<.4||roll>=.9)){
  // Reserve opposite sides for two readers, even if they arrive together.
  side=freeSides.length===1?freeSides[0]:random()<.72?1:-1;
  const approaches=side===1?['trail','lower']:['hillside','grove'];
  const lost=!leader&&roll>=.9;
  track=lost?(side===1?'backtrack':'loop'):pick(approaches);
  exit=lost?pick(approaches):approaches.find(name=>name!==track);
  // 2–12 seconds with the map fully open, plus reaching, folding and turning.
  stop=2670+2000+10000*random()**2;
  reverse=false;
 }else{
  const draw=(roll<.4||roll>=.9) ? .4+.5*random() : roll;
  track=draw<.6?pick(['shortcut','bypass']):draw<.8?pick(['meadow','ridge','diagonal']):'forest';
 }
 const arrival=routeTimes[track]/speed;
 const exitTime=exit?routeTimes[exit]/speed:0;
 const check=planMapCheck(arrival,stop,exitTime,random);
 const duration=arrival+stop+exitTime+(check?.extra||0);
 return {track,exit,side,reverse,speed,kit,beat,arrival,stop,exitTime,check,duration};
}

// Each runner owns a single SVG node, removed at the end of their route.
function animateRunner(scene,state,plan){
 const {track,exit,side,reverse,kit,beat,arrival,stop,exitTime,check,duration}=plan;
 const forest=track==='forest'&&state.lamp;
 const front=side||track==='bypass';
 const layer=scene.querySelector(forest?'.forestLights':front?'.trailRunners':'.fieldRunners');
 layer.insertAdjacentHTML('beforeend',forest?'<g>'+beacon()+'</g>':runner(state,kit));
 const node=layer.lastElementChild;
 const light=node.querySelector('.beacon');
 const measure=name=>{
  const path=scene.querySelector('#track-'+name);
  return {path,length:path.getTotalLength()};
 };
 const inbound=measure(track),outbound=exit&&measure(exit);
 const departure=arrival+stop;
 const free=controlPose(-500);
 return elapsed=>{
  if(elapsed>=duration){node.remove();return false}
  const moment=mapMoment(elapsed,check);
  const leaving=exit&&moment.time>=departure;
  const pose=moment.pose||(side?controlPose(moment.time-arrival,stop):free);
  const {path,length}=leaving?outbound:inbound;
  const u=clamp01(moment.time/arrival);
  let progress=u;
  if(leaving){
   const v=(moment.time-departure)/exitTime;
   progress=1-2*v*v/(1+v);
  }else if(side){
   // Perspective on the winding trail and a short slowdown at the punch.
   const t=track==='trail'||track==='backtrack'?u*(.64+.36*u):u;
   const braking=clamp01((t-.88)/.12);
   progress=t+.12*braking*braking*(1-braking);
  }else if(reverse)progress=1-u;
  const d=length*progress;
  const p=path.getPointAtLength(d);
  const dx=path.getPointAtLength(Math.min(length,d+6)).x-path.getPointAtLength(Math.max(0,d-6)).x;
  const dir=(reverse||leaving?-1:1)*Math.sign(dx||1);
  const scale=forest ? .54 : .32+.8*clamp01((p.y-279)/135)+.23*clamp01((p.y-414)/70);
  const stride=2*Math.PI*elapsed/beat;
  const y=p.y+(forest?Math.sin(2*stride)*2*(1-pose.stand):0);
  const pivot=(pose.turn<.5?1:-1)*(.57+.43*Math.abs(1-2*pose.turn));
  const facing=side&&u===1&&!leaving?side*pivot:dir*(.48+.52*Math.min(1,Math.abs(dx)/8));
  node.setAttribute('transform','translate('+p.x+' '+y+') scale('+scale*facing+' '+scale+')');
  node.setAttribute('opacity',Math.min(1,elapsed/450,(duration-elapsed)/550));
  if(!forest)poseRunner(node,stride,pose);
  const angle=forest?9*Math.sin(5*Math.PI*u)+32*pose.read:6+pose.read*10;
  light?.setAttribute('transform','rotate('+(angle+3*Math.cos(stride*2)*(1-pose.stand))+')');
  return true;
 };
}

// Time shares, not probabilities of picking the next runner. Counts 1–12
// follow rounded lognormal(1,1) conditioned on that range, scaled to 85%.
const runnerShares=[.15,.220179,.181747,.126969,.088812,.063537,.046566,.034889,.026653,.020710,.016334,.013052,.010552];
// Integrate a random arrival rate over animation time. A runner can turn
// up during any other runner's trip, without a group size or end-of-wave timer.
function runningStream(spawn,random=Math.random){
 const active=[],spent=runnerShares.map(()=>0);
 const limit=runnerShares.length-1;
 let last=0,ready=0,threshold=0,leader=null;
 function advance(elapsed){
  const dt=elapsed-last,before=active.length;
  last=elapsed;
  spent[before]+=dt;
  for(let i=before-1;i>=0;i--){
   const job=active[i];
   if(!job.tick(elapsed-job.start))active.splice(i,1);
  }
  const n=active.length;
  if(before&&!n){
   // Only a naturally empty course triggers a pause. Allow one frame of slack.
   const missing=runnerShares[0]*elapsed-spent[0];
   ready=elapsed+Math.max(3000,Math.min(19900,5500+8000*random()+missing*.25));
   leader=null;
  }
  if(n===limit||elapsed<ready)return;
  if(n){
   // Balance arrivals n → n+1 against finishes n+1 → n. Larger crowds
   // use the shorter non-stop routes more often (only two places at the pin).
   const meanTrip=14800-n*300;
   const rate=(n+1)*runnerShares[n+1]/(meanTrip*runnerShares[n]);
   // Adjust gently for time spent at or below n and for start spacing.
   let excess=0;
   for(let j=0;j<=n;j++)excess+=spent[j]-runnerShares[j]*elapsed;
   const feedback=Math.exp(Math.max(-1.6,Math.min(1.6,excess/25000)));
   const spacing=n<7?1120:600;
   threshold-=dt*rate*feedback/Math.max(.15,1-rate*spacing);
   if(threshold>0)return;
  }
  const plan=planRunner(active,random,leader);
  const tick=spawn(plan);
  tick(0);
  active.push({...plan,start:elapsed,tick});
  // Occasionally a friend follows. Never cascade one pair into a whole pack.
  leader=!leader&&active.length<limit&&random()<.075?plan:null;
  const delay=leader?750+500*random():n<7?1000+400*random():430+340*random();
  ready=elapsed+delay;
  threshold=leader?0:-Math.log1p(-random());
 }
 // Rebuild only the drawings after a change of scenery, keeping every
 // runner's path, start time, map stops and the pending arrival intact.
 advance.redraw=()=>{
  for(const job of active){
   job.tick=spawn(job);
   job.tick(last-job.start);
  }
 };
 return advance;
}
// Each set of six scenes shows all weather types, three by day and three at night.
function weatherShuffle(random=Math.random){
 const options=[
  ['jasno','leto',0,24],['polojasno','jaro',.34,17],['mlha','podzim',1,7],
  ['déšť','jaro',.87,10],['bouřka','leto',1,19],['sněžení','zima',.72,-2]
 ];
 let remaining=[],periods=[];
 const take=list=>list.splice(Math.floor(random()*list.length),1)[0];
 return previous=>{
  if(!remaining.length){
   remaining=options.slice();
   periods=['den','den','den','noc','noc','noc'];
  }
  const eligible=remaining.filter(item=>item[0]!==previous?.weather?.kind);
  const choice=take(eligible.length?eligible:remaining.slice());
  remaining.splice(remaining.indexOf(choice),1);
  const [kind,season,cloud,temp]=choice,period=take(periods);
  const light=lightAt(new Date(),null,season+'-'+period);
  if(!light.dark)light.progress=.17+random()*.66;
  return {...light,weather:{kind,cloud,temp:temp-(light.dark?5:0)}};
 };
}
let releaseLandscape=()=>{},motionEnabled=true;
function mountLandscape(){
 releaseLandscape();
 const hero=document.querySelector('.hero');
 if(!hero)return;
 const scene=hero.querySelector('.scenery');
 const raw=new URLSearchParams(location.search).get('krajina')||'';
 const preview=/^(jaro|leto|podzim|zima)-(rano|den|vecer|noc)$/.test(raw)?raw:'';
 const motion=hero.querySelector('.motion');
 const shuffle=hero.querySelector('.shuffle');
 const pick=weatherShuffle();
 let simulated=null,weatherAt=Infinity;
 function randomWeather(){
  simulated=pick(state);
  weatherAt=elapsed+18000+14000*Math.random();
 }
 const aborter=new AbortController();
 let visible=true,state,rendered='',active=false,frame=0,wait=0,clock=0,pass=null,elapsed=0,last=0;
 function paint(){
  const now=Date.now();
  const weather=pragueWeather&&now-pragueWeather.at<45*60000?pragueWeather:null;
  const next=simulated||lightAt(new Date(now),weather,preview);
  const key=JSON.stringify(next);
  if(rendered===key)return;
  state=next;rendered=key;
  const [paper]=palette(state);
  hero.style.setProperty('--paper',paper);
  hero.classList.toggle('night',state.dark);
  scene.innerHTML=valley(state);
  pass?.redraw();
 }
 async function refresh(){
  if(!visible||document.hidden)return;
  paint();
  // No location permission, cookies, names or race data go to the weather service.
  if(simulated||preview||!online||Date.now()<weatherCheck)return;
  weatherCheck=Date.now()+5*60000;
  try{
   const res=await fetch(weatherURL,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(7000)});
   if(!res.ok)return;
   const weather=parseWeather(await res.json(),Date.now());
   if(weather){
    pragueWeather=weather;
    weatherCheck=Date.now()+15*60000;
    if(!aborter.signal.aborted)paint();
   }
  }catch{/* The date and solar calculation also work without a connection. */}
 }
 function tick(now){
  if(!active)return;
  if(!last||now-last>=30){
   elapsed+=last?Math.min(100,now-last):0;
   last=now;
   pass(elapsed);
   if(simulated&&elapsed>=weatherAt){randomWeather();paint()}
  }
  frame=requestAnimationFrame(tick);
 }
 function start(){
  if(!active)return;
  if(!pass)pass=runningStream(plan=>animateRunner(scene,state,plan));
  frame=requestAnimationFrame(tick);
 }
 function visibility(){
  const shown=visible&&!document.hidden;
  if(shown)refresh();
  const enabled=motionEnabled;
  const play=shown&&enabled;
  motion.title=enabled?'Pozastavit animaci krajiny':'Spustit animaci krajiny';
  motion.setAttribute('aria-label',motion.title);
  motion.querySelector('path').setAttribute('d',enabled?'M4 3H8V17H4ZM12 3H16V17H12Z':'M5 3L17 10L5 17Z');
  scene.classList.toggle('paused',!play);
  if(play===active)return;
  active=play;
  clearTimeout(wait);cancelAnimationFrame(frame);last=0;
  if(active)wait=setTimeout(start,pass?0:simulated?250:1000+Math.random()*750);
 }
 paint();
 const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;visibility()});
 observer.observe(hero);
 document.addEventListener('visibilitychange',visibility,{signal:aborter.signal});
 motion.addEventListener('click',()=>{
  motionEnabled=!motionEnabled;
  visibility();
 },{signal:aborter.signal});
 shuffle.addEventListener('click',()=>{
  if(simulated){simulated=null;weatherAt=Infinity}
  else randomWeather();
  shuffle.setAttribute('aria-pressed',String(!!simulated));
  shuffle.title=simulated?(preview?'Vrátit původní krajinu':'Vrátit aktuální počasí v Praze'):'Náhodné počasí a střídání dne a noci';
  if(simulated)motionEnabled=true;
  visibility();
 },{signal:aborter.signal});
 clock=setInterval(refresh,60000);
 visibility();
 releaseLandscape=()=>{
  active=false;observer.disconnect();aborter.abort();
  clearInterval(clock);clearTimeout(wait);cancelAnimationFrame(frame);
 };
}
