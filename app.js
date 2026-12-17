'use strict';
const $=sel=>document.querySelector(sel);
const escapeHTML=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const h=escapeHTML;
const view=1;
const key='behacek-v1';
const online=typeof endpoint==='string';
let readOnly=online, pending=false, loadState='loading';
let events,storageOK=true;
function read(){
  if(online)return [];
  try{return JSON.parse(localStorage.getItem(key))||structuredClone(initial)}
  catch{storageOK=false;return structuredClone(initial)}
}
events=read();
let event,mode='points',editingId=null,toastTimer;
const isEditing=e=>Boolean(!readOnly&&e&&!e.locked&&editingId===e.id);
const dateText=e=>e.date.split('-').reverse().map(Number).join('. '); 
const longDate=e=>new Date(e.date+'T12:00:00').toLocaleDateString('cs-CZ',{day:'numeric',month:'long',year:'numeric'});
const plural=(n,one,few,many)=>n+' '+(n===1?one:n>=2&&n<=4?few:many);
const count=e=>plural(e.runs.length,'tým','týmy','týmů');
const controls=e=>plural(e.controls.length,'kontrola','kontroly','kontrol');
const active=()=>events.find(e=>!e.locked);
const icons={
 trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
 plus:'M12 5v14M5 12h14',right:'M5 12h14m-6-6 6 6-6 6',back:'M19 12H5m6-6-6 6 6 6',
 arrow:'M9 5l7 7-7 7',down:'M6 9l6 6 6-6',close:'M6 6l12 12M6 18 18 6',
 team:'M15 20v-1a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v1M12 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M16 4a3.5 3.5 0 0 1 0 7M18 14a5 5 0 0 1 4 5v1',
 flag:'M5 21V4m0 0c5-5 9 5 15 0v10c-6 5-10-5-15 0',
 lock:'M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2ZM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
 edit:'M4 16 17 3l4 4L8 20l-5 1ZM14 6l4 4',check:'M4 12l5 5 11-11',
 rules:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20M12 11v6m0-10v.4',
 admin:'M3 6h6m4 0h8M3 12h11m4 0h3M3 18h3m4 0h11M9 4v4h4V4ZM14 10v4h4v-4ZM6 16v4h4v-4Z',
 cal:'M4 5h16v16H4Zm4-3v6m8-6v6M4 11h16',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 search:'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0M16 16l6 6',
};
const icon=(k,s=18)=>`<svg class="icon" width="${s}" height="${s}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[k]}"/></svg>`;
const logo=()=>`<a href="#${view}" class="logo"><svg width="37" height="38" viewBox="0 0 38 38" aria-hidden="true"><path fill="var(--brand)" d="M1 4L19 9 37 4V30L19 36 1 30Z"/><path fill="#fff" d="M3 6.7L18 11 3 28ZM20 33.5V12L35 28Z"/><path fill="#000" opacity=".14" d="M19 9L37 4V30L19 36Z"/></svg>Běháček</a>`;
function penalty(n,m){return m>0 ? Math.max(1,Math.round(n/3))*Math.max(1,m-4):0}
function score(e){
  const values={},n=e.runs.length;
  for(const k of e.controls)values[k]=n+1-e.runs.filter(run=>run.hit.includes(k)).length;
  const rows=e.runs.map((run,i)=>{
    const gross=run.hit.reduce((a,k)=>a+values[k],0);
    const minus=run.fixed??penalty(n,run.minutes);
    return {...run,i,gross,minus,total:gross-minus+(run.bonus||0)}
  }).sort((a,b)=>b.total-a.total);
  rows.forEach((row,i)=>row.rank=i&&rows[i-1].total===row.total?rows[i-1].rank:i+1);
  return {values,rows};
}
const button=(txt,act,cls='plain',extra='')=>`<button type="button" class="${cls}" data-act="${act}" ${extra}>${txt}</button>`;
const add=(e)=>button(icon('plus',21)+'Zapsat můj běh','add','primary',e?'data-id="'+e.id+'"':active()?'':'disabled');
const badge=e=>`<span class="badge ${e.locked?'':'open'}">${e.locked?icon('lock',14)+'Uzamčeno':'<i></i>Zápis otevřen'}</span>`;
const header=()=>`<header><div class="wrap">${logo()}<nav><a href="#${view}" class="navhome">Běháčky</a>${button('Bodování','rules')}</nav></div></header>`;
function footer(e){
 const editing=isEditing(e);
 const edit=e&&!e.locked&&!readOnly?button(editing?icon('check',16)+'Hotovo':icon('edit',16)+'Editovat','edit-controls',editing?'editing':'secondary','aria-pressed="'+editing+'"'):'';
 const status=online?(readOnly?'Jen pro čtení':'Veřejné výsledky'):(storageOK?'Změny se ukládají jen v tomto prohlížeči':'Ukládání v prohlížeči není dostupné');
 return `<footer class="wrap"><span>Běháček · ${status}</span>
 <div class="footerActions">${edit}${readOnly?button('Načíst znovu','reload'):button(icon('admin',16)+'Administrace','admin')}</div></footer>`;
}
const meta=e=>e.archive?`<span>${icon('cal',16)}Z kroniky</span>`:`<span>${icon('team',16)}${count(e)}</span><span>${icon('flag',16)}${controls(e)}</span>`;
function row(e){
 const link='#'+view+'/'+e.id;
 const seed=initial.findIndex(a=>a.id===e.id);
 const img=`<div class="thumb">${landscape(seed<0?e.controls.length:seed,true)}</div>`;
 const date=dateText(e);
 return `<a class="row" href="${link}">${img}<div class="title"><h3>${h(e.name)}</h3><time>${date}</time></div><div class="meta">${meta(e)}</div>${badge(e)}${icon('arrow')}</a>`;
}
function home(){
 const a=active();
 const list=`<div class="listTitle"><h2>Běháčky <small>${events.length}</small></h2></div>
 <div id="list">${events.map(row).join('')||'<p class="empty">Zatím tu není žádný běháček.</p>'}</div>`;
 const cta=readOnly?'<small>Výsledky jsou k prohlížení.</small>':add()+(!a?'<small>Zápis je uzavřený.</small>':'');
 return `${header()}<main><section class="hero"><div class="scenery">${landscape()}</div><div class="wrap">
 <h1>Běháček</h1>${cta}</div></section><section class="wrap collection">${list}</section></main>${footer()}`;
}
function linkText(value){
 const pattern=/\b(?:https?:\/\/|www\.|mapy\.(?:cz|com)\b)[^\s<>"'„“”]*/gi;
 let result='',start=0;
 for(const match of value.matchAll(pattern)){
  const text=match[0].replace(/[.,;:!?\]}…]+$/u,'').replace(/\)$/,last=>match[0].includes('(')?last:'');
  let url;
  try{url=new URL(/^https?:\/\//i.test(text)?text:'https://'+text)}catch{continue}
  if(!['http:','https:'].includes(url.protocol)||url.username||url.password)continue;
  result+=h(value.slice(start,match.index))+`<a href="${h(url.href)}" target="_blank" rel="noopener noreferrer">${h(text)}</a>`;
  start=match.index+text.length;
 }
 return result+h(value.slice(start));
}
function description(e){
 const text=e.description||'';
 if(isEditing(e)){
  return `<div class="descriptionEditor">
   <label for="description">Popis běháčku</label>
   <textarea id="description" maxlength="2500" rows="4" placeholder="Kde se sejdeme, časový limit, odkaz na mapu…" aria-describedby="descriptionStatus">${h(text)}</textarea>
   <div><small id="descriptionStatus" role="status">Odkazy budou klikací. ${online?'Popis uložíš tlačítkem Hotovo.':'Text se ukládá automaticky.'}</small>
   ${button(icon('check',16)+'Hotovo','finish-description','editing')}</div>
  </div>`;
 }
 return text.trim()?`<p class="description">${linkText(text.trim())}</p>`:'';
}
function dataBar(type,value,maximum){
 const percent=100*value/maximum;
 return `<td class="dataBar ${type}"><span style="--width:${percent}%">${value}</span></td>`;
}
// A local display preference, kept outside the event records.
const sortKey=id=>key+'-control-sort-'+id;
const sortCache=new Map();
function controlOrder(e){
 let pref=sortCache.get(e.id);
 if(!pref){
  try{pref=JSON.parse(localStorage.getItem(sortKey(e.id)))}catch{}
 }
 if(pref&&[1,-1].includes(pref.dir)&&(['number','price','visits'].includes(pref.by)||e.runs.some(r=>'team:'+r.name===pref.by)))return pref;
 return {by:'number',dir:1};
}
function sortControls(e,values,order,display){
 const team=e.runs.find(r=>'team:'+r.name===order.by);
 const visits=team&&new Set(team.hit);
 function value(k){
  if(order.by==='price')return values[k];
  if(order.by==='visits')return e.runs.length+1-values[k];
  if(team)return visits.has(k)?(display==='points'?values[k]:1):0;
  return k;
 }
 return [...e.controls].sort((a,b)=>order.dir*(value(a)-value(b))||a-b);
}
function sortHeading(order,by,label){
 const active=order.by===by;
 const direction=order.dir===1?'ascending':'descending';
 const arrow=active?(order.dir===1?'↑':'↓'):'↕';
 return `<th scope="col" ${active?'aria-sort="'+direction+'"':''}>
 <button class="sortColumn" data-act="sort-column" data-by="${h(by)}"><span>${h(label)}</span><span aria-hidden="true">${arrow}</span></button></th>`;
}
function detail(e){
 const editing=isEditing(e);
 const {values,rows}=score(e);
 const order=controlOrder(e);
 const ordered=sortControls(e,values,order,mode);
 // A control with no visits has a nominal price of N + 1 in the workbook.
 const priceMax=Math.max(rows.length,...Object.values(values));
 const entries=rows.slice().sort((a,b)=>a.i-b.i);
 const extra=rows.some(r=>r.bonus);
 const hasFixed=rows.some(r=>r.fixed!=null&&r.fixed>0);
 return `${header()}<main class="wrap detail"><a class="back" href="#${view}">${icon('back')}Všechny běháčky</a>
 <div class="headline"><div class="eventInfo"><div class="eyebrow">${longDate(e)} ${badge(e)}</div><h1>${h(e.name)}</h1><div class="meta">${meta(e)}</div>${description(e)}</div>${e.locked||readOnly?'':add(e)}</div>
 ${e.archive?`<section class="box archive"><h2>Z kroniky</h2><p>Vítěz · ${h(e.winner||'Neuveden')}</p><p>${h(e.note)}</p><small>Rozpis kontrol se nedochoval.</small></section>`:
 !rows.length?'<p class="empty">Zatím tu není žádný zapsaný běh.</p>':`
 <div class="top"><h2>${e.locked?'Výsledky':'Průběžné výsledky'}</h2>${button('Kontroly'+icon('down',15),'jump')}</div>
 <div class="scroll standings"><table class="ranking"><thead><tr><th>#</th><th>Jméno nebo tým</th><th>Kontroly</th><th>Body</th><th>Zpoždění</th><th>Penalizace</th>${extra?'<th>Bonus</th>':''}<th>Skóre</th><th>Poznámka</th>${editing?'<th>Úpravy</th>':''}</tr></thead>
 <tbody>${rows.map(r=>`<tr class="${r.rank===1?'leader':''}"><td class="position">${r.rank}.</td><th scope="row">${h(r.name)}</th><td data-label="Kontroly">${r.hit.length}</td><td data-label="Body">${r.gross}</td><td data-label="Zpoždění">${r.minutes==null?'—':r.minutes+' min'}</td><td data-label="Penalizace">${r.minus?'−'+r.minus:'0'}</td>${extra?`<td data-label="Bonus">${r.bonus||0}</td>`:''}<td class="total"><strong>${r.total}</strong></td><td class="note">${h(r.note)}</td>${!editing?'':`<td class="modify">${button(icon('edit',15)+'Upravit','edit','plain','data-index="'+r.i+'"')}</td>`}</tr>`).join('')}</tbody></table></div>
 ${hasFixed?'<p class="fine">U původních zápisů z Excelu zůstává původní bodová srážka. Pomlčka znamená neznámé zpoždění.</p>':''}
 <div class="listTitle controlBar"><h2>Kontroly</h2><div class="controlTools">
 <div class="filters">${button('Body','points','tab','aria-pressed="'+(mode==='points')+'"')}${button('Návštěvy','visits','tab','aria-pressed="'+(mode==='visits')+'"')}</div></div>
 </div>
 ${editing?`<p class="fine editHint">Úpravy se ukládají hned. ${button('Přejít na popis běháčku','jump-description')}</p>`:e.locked?'<p class="fine">Běháček je uzamčený.</p>':''}
 <div class="scroll matrix"><table><thead><tr>${sortHeading(order,'number','Č.')}${sortHeading(order,'price','Cena')}${sortHeading(order,'visits','Našlo')}${entries.map(r=>sortHeading(order,'team:'+r.name,r.name)).join('')}</tr></thead>
 <tbody>${ordered.map(k=>`<tr><th scope="row">${k}</th>${dataBar('price',values[k],priceMax)}${dataBar('visits',rows.length+1-values[k],rows.length)}${entries.map(r=>{
 const hit=r.hit.includes(k),value=hit?(mode==='points'?values[k]:'✓'):'·';
 return `<td class="${hit?'hit':''}">${!editing?value:button(value,'toggle','cell',`data-index="${r.i}" data-k="${k}" aria-label="${h(r.name)}, kontrola ${k}" aria-pressed="${hit}"`)}</td>`
 }).join('')}</tr>`).join('')}</tbody></table></div>`}</main>${footer(e)}`
}
function render(){
 if(online&&['loading','error'].includes(loadState)){
  $('#app').innerHTML=header()+'<main class="wrap empty">'+(loadState==='loading'?'Načítám běháčky…':'Výsledky se nepodařilo načíst. '+button('Zkusit znovu','reload','secondary'))+'</main>';
  return;
 }
 const [,id]=location.hash.slice(1).split('/');
 event=events.find(e=>e.id===id);
 document.body.className='v'+view+(event?' inside':'');
 document.title=event?event.name+' · Běháček':'Běháček';
 $('#app').innerHTML=(loadState==='fallback'?'<p class="empty">Spojení se zápisem se nezdařilo. Zobrazené výsledky mohou být starší. '+button('Zkusit znovu','reload','secondary')+'</p>':'')+(event?detail(event):home());

}

