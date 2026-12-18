const fs=require('node:fs');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const landscapeOnly=process.argv.includes('--krajina');
const readFile=file=>fs.readFileSync(file,'utf8');
const source=[landscapeOnly?'const initial=[];':readFile('data.js'),readFile('art.js'),readFile('app.js')].join('\n');
const ctx={landscapeOnly,URL,structuredClone,localStorage:{getItem:()=>null},assert};
vm.runInNewContext(source+`
for(const [n,label] of [[0,'0 účastníků'],[1,'1 účastník'],[2,'2 účastníci'],[4,'4 účastníci'],[5,'5 účastníků'],[14,'14 účastníků']]){
 assert.equal(count({runs:Array(n)}),label);
}
if(!landscapeOnly)assert.ok(detail(events[1]).includes('<th>Účastník</th>'));
const at=(when)=>lightAt(new Date(when),null);
assert.equal(at('2026-03-21T11:00Z').season,'jaro');
assert.equal(at('2026-07-12T11:00Z').season,'leto');
assert.equal(at('2026-10-12T11:00Z').season,'podzim');
assert.equal(at('2026-12-17T11:00Z').season,'zima');
assert.ok(at('2026-07-12T07:00Z').progress<at('2026-07-12T16:00Z').progress);
assert.ok(at('2026-12-17T18:00Z').dark);
assert.ok(!at('2026-06-17T18:00Z').dark);
const now=Date.parse('2026-12-17T11:00Z');
const fake={current:{time:now/1000,temperature_2m:-2,cloud_cover:90,weather_code:71},daily:{sunrise:[now/1000-14400],sunset:[now/1000+14400]}};
assert.equal(parseWeather(fake,now).kind,'sněžení');
assert.equal(parseWeather(fake,now+86400000),null);
assert.equal(parseWeather({},now),null);
for(const season of seasons)for(const period of ['rano','den','vecer','noc']){
 const data=lightAt(new Date(now),null,season+'-'+period);
 const picture=valley(data);
 assert.doesNotMatch(picture,/NaN|undefined|Infinity/);
 assert.equal(picture.includes('class="forestLights"'),period==='vecer'||period==='noc');
}
assert.match(valley(at('2026-07-12T11:00Z')),/class="fieldRunners".*class="trailRunners"/s);
assert.equal(pinHead(),'<circle r="43.5" fill="none" stroke="#e50020" stroke-width="13"/>');
assert.ok(!mapPin().includes('r="52"'));
for(const [season,temp,kind,beanie,shorts,hood] of [
 ['zima',2,'jasno',true,false,false],
 ['leto',27,'jasno',false,true,false],
 ['podzim',3,'mlha',true,false,false],
 ['jaro',19,'déšť',false,true,true],
 ['leto',12,'bouřka',false,false,true],
 ['podzim',9,'sněžení',true,false,false]
]){
 const person=runner({season,weather:{temp,kind},lamp:true});
 assert.equal(person.includes('class="beanie"'),beanie);
 assert.equal(person.includes('data-limb="shorts"'),shorts);
 assert.equal(person.includes('class="hood"'),hood);
 assert.ok(person.includes('class="beacon"'));
}
assert.ok(runner({season:'zima'}).includes('class="beanie"'));
assert.ok(runner({season:'leto'}).includes('data-limb="shorts"'));
for(const [kind,detail] of [['déšť','fall drops'],['sněžení','fall flakes'],['bouřka','class="lightning"']]){
 const picture=valley({...at('2026-07-12T11:00Z'),weather:{kind,cloud:1}});
 assert.ok(picture.includes(detail));
}
assert.ok(logo().includes(pinHead())&&mapPin().includes(pinHead()));
assert.doesNotMatch(home(),/skyCredit|Praha ·/);
assert.equal(motionEnabled,true);
assert.match(home(),/class="shuffle"[^>]+aria-pressed="false"/);
const chooseWeather=weatherShuffle(randomFor(182));
let previousWeather;
for(let batch=0;batch<8;batch++){
 const kinds=new Set();
 let nights=0;
 for(let j=0;j<6;j++){
  const scene=chooseWeather(previousWeather);
  assert.ok(scene.weather.kind!==previousWeather?.weather.kind);
  assert.equal(scene.lamp,scene.dark);
  assert.ok(scene.period==='den'||scene.period==='noc');
  kinds.add(scene.weather.kind);
  if(scene.dark)nights++;
  previousWeather=scene;
 }
 assert.equal(kinds.size,6);
 assert.equal(nights,3);
}
assert.equal(controlPose(-350).stand,0);
assert.equal(controlPose(600).touch,1);
assert.equal(controlPose(600).read,0);
assert.equal(controlPose(2200).touch,0);
assert.equal(controlPose(2200).read,1);
assert.equal(controlPose(stopDuration).read,0);
assert.equal(controlPose(stopDuration).turn,1);
assert.equal(controlPose(stopDuration+300).stand,0);
// Long, seeded simulation with a virtual clock. No runner may be evicted early.
const streamRandom=randomFor(407);
const seenTracks=new Set(),seenKits=new Set(),directions=new Set();
let checks=0,prePin=0,postPin=0,passing=0;
let starts=0,overlap=false,peak=0,remaining=[],nowMs=0,okPlan=true;
let gapStart=null,gaps=0,lastStart=-Infinity,closeStarts=0;
const histogram=Array(13).fill(0);
function recordStart(plan){
 if(gapStart!==null){
  okPlan&&=nowMs-gapStart>=3000&&nowMs-gapStart<=20000;
  gapStart=null;
  gaps++;
 }
 if(nowMs-lastStart<=1000)closeStarts++;
 lastStart=nowMs;
 starts++;
 if(plan.check){
  checks++;
  const {at,extra,hold}=plan.check;
  const mid=mapMoment(at+extra/2,plan.check);
  okPlan&&=mid.time===at&&mid.pose.read===1&&mid.pose.stand===1;
  okPlan&&=mid.pose.touch===0&&mid.pose.turn===0;
  okPlan&&=hold-2*foldMs>=1500&&hold-2*foldMs<=4000;
  const legEnd=plan.arrival+plan.stop+plan.exitTime;
  okPlan&&=Math.abs(mapMoment(plan.duration,plan.check).time-legEnd)<1e-6;
  if(!plan.side)passing++;
  else if(at<plan.arrival-800)prePin++;
  else if(at>plan.arrival+plan.stop+800)postPin++;
  else okPlan=false;
  let previous=0;
  for(let t=0;t<=plan.duration;t+=37){
   const {time}=mapMoment(t,plan.check);
   okPlan&&=time>=previous&&time<=previous+37.0001;
   previous=time;
  }
 }
 seenTracks.add(plan.track);
 seenKits.add(plan.kit);
 directions.add(plan.reverse);
 if(plan.side){
  okPlan&&=!remaining.some(other=>other.side===plan.side);
  okPlan&&=plan.stop>=4670&&plan.stop<=14670;
  okPlan&&=controlPose(plan.stop-1020,plan.stop).read===1;
  okPlan&&=controlPose(plan.stop,plan.stop).turn===1;
  okPlan&&=!!runTracks[plan.exit];
 }
 okPlan&&=!!runTracks[plan.track]&&plan.speed>=.65&&plan.speed<=1.45;
 okPlan&&=!remaining.some(other=>other.kit===plan.kit);
 const item={...plan,start:nowMs};
 remaining.push(item);
 peak=Math.max(peak,remaining.length);
 return t=>{
  if(t<plan.duration)return true;
  remaining.splice(remaining.indexOf(item),1);
  return false;
 };
}
const stream=runningStream(recordStart,streamRandom);
const testTime=6*3600000;
for(;nowMs<testTime;nowMs+=100){
 const wasBusy=remaining.length>0;
 stream(nowMs);
 if(wasBusy&&!remaining.length)gapStart=nowMs;
 histogram[remaining.length]+=100;
 if(remaining.filter(p=>p.side&&controlPose(mapMoment(nowMs-p.start,p.check).time-p.arrival,p.stop).read===1).length===2)overlap=true;
}
assert.ok(checks/starts>.32&&checks/starts<.38);
assert.ok(prePin&&postPin&&passing);
assert.ok(okPlan&&overlap&&starts>4000&&peak===12);
assert.ok(gaps>240&&gaps<420);
assert.ok(closeStarts/starts<.24);
assert.equal(seenTracks.size,Object.keys(runTracks).length);
assert.equal(seenKits.size,jerseys.length);
assert.equal(directions.size,2);
const expected=[15,22.02,18.17,12.70,8.88,6.35,4.66,3.49,2.67,2.07,1.63,1.31,1.06];
assert.equal(histogram.length,expected.length);
histogram.forEach((ms,n)=>assert.ok(Math.abs(100*ms/testTime-expected[n])<.3));
assert.ok(Math.abs(histogram.reduce((a,ms,n)=>a+n*ms,0)/testTime-3)<.05);
// Repainting the sky must preserve both positions and future starts.
function replay(redraw){
 const visible=new Map(),sequence=[];
 const run=runningStream(plan=>{
  const key=[plan.track,plan.kit,plan.duration].join('/');
  return age=>{
   if(age>=plan.duration){visible.delete(key);return false}
   visible.set(key,age);
   return true;
  };
 },randomFor(918));
 for(let ms=0;ms<180000;ms+=100){
  run(ms);
  if(redraw&&ms%4100===0){
   const before=JSON.stringify([...visible]);
   visible.clear();
   run.redraw();
   assert.equal(JSON.stringify([...visible]),before);
  }
  if(ms%1000===0)sequence.push([...visible]);
 }
 return JSON.stringify(sequence);
}
assert.equal(replay(true),replay(false));
if(!landscapeOnly){
const reference=[
 [15,50,89,66,40,101,78,59,100,-205,122,126,106,118],
 [99,68,86,44,54,83,79,84,99,57,113],
 [31,19,32],[26,23,23],[40,19,38],[27,18,27]
];
assert.equal(events.length,11);
for(const [i,scores] of reference.entries()){
 const {rows}=score(events[i]);
 for(const r of rows)assert.equal(r.total,scores[r.i]);
}
assert.equal(score(events[5]).rows.filter(r=>r.rank===1).length,2);
assert.equal(score(events[1]).rows[2].rank,2);
assert.equal(score(events[1]).rows[3].rank,4);
const minutes=[0,1,2,3,5,6,7,8,9,10,15,20,30,45,60];
const units=[0,1,1,1,1,2,3,4,5,6,11,16,26,41,56];
[1,1,1,2,2,2,3,3,3,4,4,4,5,5,5,6,6,6,7].forEach((base,i)=>{
 minutes.forEach((m,j)=>assert.equal(penalty(i+2,m),base*units[j]));
});
const example={controls:[1,2],runs:[{hit:[1,2],minutes:0},{hit:[1],minutes:6}]};
assert.equal(score(example).rows[0].total,3);
assert.equal(score(example).values[1],1);
assert.equal(score(example).values[2],2);
const withPenalty={...example,runs:example.runs.map(r=>({...r,fixed:4}))};
assert.equal(score(withPenalty).rows[0].minus,4);
assert.equal(score(withPenalty).rows[0].total,-1);
assert.equal(score(example).rows[1].total,-1);
example.runs[1].hit.push(2);
assert.equal(score(example).rows[0].total,2);
assert.match(home(),/Zapsat můj běh/);
assert.doesNotMatch(home(),/Společný běh|data-act="variants"/);
assert.doesNotMatch(home(),/Vítěz|Průběžně vede|data-filter|Uzamčené|Otevřené|Béňa/);
assert.ok(linkText('Mapa https://mapy.com/s/test?x=3&y=4.').includes('href="https://mapy.com/s/test?x=3&amp;y=4"'));
assert.doesNotMatch(linkText('<script>alert(1)</script> javascript:bad'),/<script|href=/);
assert.ok(linkText('mapy.cz/s/test').includes('href="https://mapy.cz/s/test"'));
assert.match(detail({...events[1],description:'Sraz u lesa'}),/Sraz u lesa/);
assert.doesNotMatch(detail({...events[1],description:'Sraz u lesa'}),/edit-description/);
assert.ok(home().includes('href="./behacek-qr.pdf"'));
assert.match(detail(events[0]),/Zobrazit průběžné výsledky/);
assert.doesNotMatch(detail(events[0]),/class="ranking"|class="scroll matrix"|data-act="edit"/);
assert.match(detail(events[1]),/class="ranking"/);
assert.equal(resultNote({note:'  '}),'');
assert.equal(resultNote({}),'');
const longNote=resultNote({i:3,name:'A & B',note:'<test> '+ 'x'.repeat(650)});
assert.match(longNote,/aria-expanded="false"/);
assert.match(longNote,/aria-controls="result-note-3"/);
assert.match(longNote,/id="result-note-3"/);
assert.ok(longNote.includes('&lt;test&gt; '+ 'x'.repeat(650)));
assert.ok(longNote.includes('A &amp; B'));
const illustrated={...events[0],photo:'data:image/jpeg;base64,abc'};
assert.ok(detail(illustrated).includes(illustrated.photo));
assert.ok(row(illustrated).includes(illustrated.photo));
receipt={eventId:events[0].id,run:events[0].runs[0]};
assert.match(detail(events[0]),/Běh je uložený/);
assert.match(detail(events[0]),/Zapsat další běh/);
assert.doesNotMatch(detail(events[0]),/Zapsat můj běh|class="ranking"/);
receipt=null;
shownResults=events[0].id;
const bars=detail({...events[0],controls:[1,2,3],runs:[
 {name:'A',hit:[1,2],minutes:0},{name:'B',hit:[1],minutes:0}
]});
assert.ok(bars.includes('class="dataBar visits"><span style="--width:100%">2</span>'));
assert.ok(bars.includes('class="dataBar visits"><span style="--width:50%">1</span>'));
assert.ok(bars.includes('class="dataBar visits"><span style="--width:0%">0</span>'));
assert.ok(bars.includes('class="dataBar price"><span style="--width:100%">3</span>'));
assert.ok(!bars.includes('NaN%'));
assert.ok(bars.includes('data-act="project"'));
assert.ok(bars.includes('class="statCol" span="2"'));
assert.ok(!bars.includes('id="columnWidth"'));
editingId=events[0].id;
assert.match(detail(events[0]),/id="columnWidth"/);
columnCache.set(events[0].id,72);
assert.match(detail(events[0]),/--runner:72px/);
editingId=null;
projection={id:events[0].id,width:'fit'};
assert.match(detail(events[0]),/board projected/);
assert.match(detail(events[0]),/--runner:44px/);
assert.doesNotMatch(detail(events[0]),/data-act="toggle"/);
projection={id:events[1].id,width:84};
assert.match(detail(events[1]),/--runner:84px/);
assert.doesNotMatch(detail(events[1]),/data-act="toggle"/);
projection=null;
assert.equal(columnWidth(events[0].id),72);
columnCache.clear();
const race={id:'race',controls:[1,2,3,4],runs:[{name:'Alfa',hit:[1,3]},{name:'Beta',hit:[1,4]}]};
const orderFor=(by,dir=1,display='points')=>sortControls(race,score(race).values,{by,dir},display).join(',');
assert.equal(orderFor('price',-1),'2,3,4,1');
assert.equal(orderFor('visits',-1),'1,3,4,2');
assert.equal(orderFor('team:Alfa',-1),'3,1,2,4');
assert.equal(orderFor('team:Alfa',-1,'visits'),'1,3,2,4');
assert.equal(orderFor('number',-1),'4,3,2,1');
assert.equal(race.controls.join(','),'1,2,3,4');
sortCache.set(race.id,{by:'visits',dir:-1});
assert.equal(controlOrder(race).by,'visits');
assert.equal(controlOrder(events[0]).by,'number');
assert.equal(sortHeading(controlOrder(race),'visits','Našlo').includes('aria-sort="descending"'),true);
assert.ok(footer(events[0]).includes('data-act="edit-controls"'));
assert.ok(!footer(events[1]).includes('data-act="edit-controls"'));
const empty={...events[0],runs:[],description:'Mapa trasy'};
assert.match(detail(empty),/Mapa trasy/);
assert.match(detail(empty),/data-act="edit-controls"/);
editingId=empty.id;
assert.match(detail(empty),/id="description"/);
editingId=null;
for(const e of events){
 assert.ok(row(e).includes(e.name));
 const page=detail(e);
 assert.doesNotMatch(page,/data-act="edit"|<th>Úpravy|id="description"|Přidat popis|Upravit popis|Návštěvy upravíš/);
 assert.equal(page.includes('data-act="add"'),!e.locked);
 assert.equal(page.includes('data-act="edit-controls"'),!e.locked);
 assert.equal(page.includes('data-act="toggle"'),false);
 assert.equal(page.includes('data-act="photo"'),false);
 editingId=e.id;
 assert.equal(detail(e).includes('data-act="photo"'),!e.locked);
 assert.equal(detail(e).includes('data-act="edit"'),!e.locked);
 assert.equal(detail(e).includes('<th>Úpravy</th>'),!e.locked);
 assert.equal(detail(e).includes('id="description"'),!e.locked);
 assert.equal(detail(e).includes('data-act="toggle"'),!e.locked);
 editingId=null;
}
}
`,ctx);
console.log(landscapeOnly?'OK: landscape, map checks, weather, 6 hours of runner counts and gaps.':'OK: 37 scores, 285 penalties, visits, ties, control sorting, footer and read-only controls.');
