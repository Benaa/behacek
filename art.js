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
function lantern(x,y,s){
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M-3 -74 L3 -74 L3 94 L-3 94Z" fill="#483729"/><path d="M-3 -74 L-1 -74 V94 H-3" fill="#a16b40"/>
    <path d="M-45 -34 L0 -72 L38 -36 M0 -72V-20" stroke="#483729" fill="none" stroke-width="1.6"/>
    <path d="M-45 -34L0 -20L38 -36V21L0 40L-45 24Z" fill="#fffdf3"/>
    <path d="M0 -20L38 -36V21L0 40Z" fill="#e6e3d4"/>
    <path d="M-45 24L0 -20V40Z" fill="#ff511c"/><path d="M0 -20L38 21L0 40Z" fill="#dc3815"/>
    <path d="M-45 -34L0 -20L38 -36L0 -40Z" fill="#e7501d"/>
  </g>`
}
function landscape(seed=0,mini=false,night=false){
  const r=randomFor(351+seed*981), a=seed%5;
  const colors=night?['#09111e','#364066','#55557b','#343b60','#263251','#152337','#091525','#070f1c','#eaff53']:
    [['#f8f6e8','#f9dda4','#c8cfad','#98b6a0','#61957e','#326f60','#164d42','#0a332b','#ff894d'],
    ['#f9e8cc','#ffc68a','#ddac72','#bc8060','#b06036','#763e2f','#4d2922','#281f1e','#fc6a21'],
    ['#def2f2','#faf0cb','#b0ced6','#7cabbf','#428099','#31647b','#1d4855','#142f3e','#ffbd5a'],
    ['#fff0c8','#f4e3a8','#d4ce86','#a0b566','#738b42','#465f30','#243f29','#142e20','#ff9936'],
    ['#fce5cd','#ffcc98','#dfa894','#aa8082','#785869','#48394f','#2b2940','#1b192b','#ff754a']][a];
  const [sky,haze,far,mid,hill,wood,deep,ink,sun]=colors;
  const id='sky'+seed+Number(night);
  let b=`<defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset="1" stop-color="${haze}"/></linearGradient></defs>
    <rect width="1500" height="465" fill="url(#${id})"/>`;
  const sx=mini?860+r()*260:1048,sy=mini?122:128;
  if(night) b+=seq(110,()=>`<circle cx="${r()*1500}" cy="${r()*240}" r="${r()*1.55}" fill="white" opacity="${r()}"/>`);
  b+=`<circle cx="${sx}" cy="${sy}" r="${mini?70:69}" fill="${sun}"/>`;
  if(!night) b+=`<g fill="#fffdf1" opacity=".79">${seq(12,i=>{
    const x=600+r()*900,y=36+r()*123;
    return `<path transform="translate(${x} ${y}) scale(${.4+r()})" d="M-96 0 Q-89 -2 -67 -2 Q-52 -9 -27 -7 Q-19 -14 5 -10 Q18 -8 19 -4 L85 0Z"/>`
  })}</g>`;
  const curve=(x,j)=> (mini?0:Math.max(0,825-x)*.29)+[187,214,258,306,380,445][j]+
    Math.sin(x*.009+j*2.7+seed)*[31,29,44,37,48,30][j]+Math.cos(x*.0048+j*4+seed)*26+Math.sin(x*.022+j)*7;
  [far,mid,hill,wood,deep,ink].forEach((col,j)=>{
    let d='M-10 480';
    for(let x=-10;x<=1510;x+=3){
      const y=curve(x,j)+(r()-.5)*(j<2?6:11);
      d+='L'+x+' '+Math.round(y);
      if(j>=2 && !mini && r()>.25){
        let size=(3+r()*11)*(j-1);
        d+=`l3 -${size.toFixed(0)} l2 ${size.toFixed(0)}`
      }
    }
    b+=path(d+'V480Z',col);
    if(j==3){
      b+=path('M1040 311 Q995 327 925 338 C745 376 1228 380 832 470 H1020 C1265 367 782 375 943 339Z',night?'#526881':'#f0d998');
    }
    if(!mini&&j>=3) b+=seq(26,()=>{
      const x=580+r()*930; if(x>856&&x<1120)return '';
      return pine(x,curve(x,j)+10,15+r()*(j-2)*24,col,r)
    });
  });
  if(!mini){
    b+=path("M1080 470 Q1210 376 1290 373 Q1400 353 1510 212 V470Z",ink);
    for(const [x,y,h] of [[1415,370,292],[1354,394,239],[1480,330,380],[1300,400,137],[1450,380,226],[788,470,149],[751,475,105],[704,482,84],[828,474,71]])b+=pine(x,y,h,ink,r);
    b+=seq(90,()=>{let x=1160+r()*330,y=462-(x-1100)*.35+r()*13;return path(`M${x} ${y}l${r()*16-8} -${r()*19}l7 24Z`,ink)});
    b+=lantern(1192,330,1.08);
    b+=seq(5,i=>path(`M${810+i*29} ${100+Math.sin(i*1.6)*15-i*7}q8 0 11 5q2 -6 11 -8q-8 4 -10 12q-6 -7 -12 -9`,ink));
  } else {
    for(let i=0;i<11;i++){let x=i%2?555+r()*225:1160-r()*140;b+=pine(x,490,80+r()*280,ink,r)}
  }
  return svg(mini?'510 0 700 465':'0 0 1500 465',b,mini?'xMidYMid slice':'xMidYMid meet');
}
