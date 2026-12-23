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
let shownResults=null,receipt=null;
const isEditing=e=>Boolean(!readOnly&&e&&!e.locked&&editingId===e.id);
const dateText=e=>e.date.split('-').reverse().map(Number).join('. '); 
const longDate=e=>new Date(e.date+'T12:00:00').toLocaleDateString('cs-CZ',{day:'numeric',month:'long',year:'numeric'});
const plural=(n,one,few,many)=>n+' '+(n===1?one:n>=2&&n<=4?few:many);
const count=e=>plural(e.runs.length,'účastník','účastníci','účastníků');
const controls=e=>plural(e.controls.length,'kontrola','kontroly','kontrol');
const active=()=>events.find(e=>!e.locked);
const icons={
 expand:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
 camera:'M3 6h4l2-3h6l2 3h4a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1ZM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
 eye:'M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 qr:'M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3zM6 6h.01M18 6h.01M6 18h.01M12 3v2m0 4v3H8m-5 0h1m8 3v3h3v3m-3 0h.01M15 15h3v-3h3m0 4v2h-3v3h3',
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
const logo=()=>`<a href="#${view}" class="logo"><svg width="37" height="37" viewBox="-51 -51 102 102" aria-hidden="true">${pinHead()}</svg>Běháček</a>`;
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
const header=()=>`<header><div class="wrap">${logo()}<nav><a href="#${view}" class="navhome">Běháčky</a>${button('Pravidla','instructions')}${button('Bodování','rules')}</nav></div></header>`;
function footer(e){
 const editing=isEditing(e);
 const edit=e&&!e.locked&&!readOnly?button(editing?icon('check',16)+'Hotovo':icon('edit',16)+'Editovat','edit-controls',editing?'editing':'secondary','aria-pressed="'+editing+'"'):'';
 const status=online?(readOnly?'Jen pro čtení':'Veřejné výsledky'):(storageOK?'Změny se ukládají jen v tomto prohlížeči':'Ukládání v prohlížeči není dostupné');
 return `<footer class="wrap"><span>Běháček · ${status}${online&&!e?' · <a class="weatherSource" href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a>':''}</span>
 <div class="footerActions"><a class="poster" href="./behacek-qr.pdf" target="_blank" rel="noopener" aria-label="Plakát s QR kódem k tisku (PDF, A4)" title="Plakát s QR kódem k tisku (PDF, A4)">${icon('qr',22)}</a>${edit}${readOnly?button('Načíst znovu','reload'):button(icon('admin',16)+'Administrace','admin')}</div></footer>`;
}
const meta=e=>e.archive?`<span>${icon('cal',16)}Z kroniky</span>`:`<span>${icon('team',16)}${count(e)}</span><span>${icon('flag',16)}${controls(e)}</span>`;
function illustration(e){
 const seed=initial.findIndex(a=>a.id===e.id);
 return eventLandscape(seed<0?e.controls.length:seed);
}
function eventArt(e){
 if(!e.photo)return illustration(e);
 let src;
 if(!online&&e.photo.startsWith('data:image/jpeg;base64,'))src=e.photo;
 if(online&&/^[0-9a-f]{40}$/.test(e.photo)){
  const base=endpoint==='/api'?'/':'https://raw.githubusercontent.com/Benaa/behacek/results/';
  src=base+'events/'+encodeURIComponent(e.id)+'/'+e.photo+'.jpg';
 }
 return src?`<img class="eventPhoto" src="${h(src)}" alt="" loading="lazy" decoding="async" data-event="${h(e.id)}">`:illustration(e);
}
function eventCover(e){
 const art=eventArt(e);
 if(!isEditing(e))return `<div class="cover">${art}</div>`;
 return button(art+'<span>'+icon('camera',18)+'Změnit obrázek</span>','photo','cover changeCover');
}
function row(e){
 const link='#'+view+'/'+e.id;
 const img=`<div class="thumb">${eventArt(e)}</div>`;
 const date=dateText(e);
 return `<a class="row" href="${link}">${img}<div class="title"><h3>${h(e.name)}</h3><time>${date}</time></div><div class="meta">${meta(e)}</div>${badge(e)}${icon('arrow')}</a>`;
}
function home(){
 const a=active();
 const list=`<div class="listTitle"><h2>Běháčky <small>${events.length}</small></h2></div>
 <div id="list">${events.map(row).join('')||'<p class="empty">Zatím tu není žádný běháček.</p>'}</div>`;
 const cta=readOnly?'<small>Výsledky jsou k prohlížení.</small>':add()+(!a?'<small>Zápis je uzavřený.</small>':'');
 return `${header()}<main><section class="hero"><div class="scenery" aria-hidden="true"></div><div class="wrap">
 <h1>Běháček</h1>${cta}</div><button class="motion" type="button" aria-label="Pozastavit animaci krajiny"><svg viewBox="0 0 20 20" aria-hidden="true" fill="currentColor"><path d="M4 3H8V17H4ZM12 3H16V17H12Z"/></svg></button>
 <button class="shuffle" type="button" aria-label="Náhodné počasí a střídání dne a noci" title="Náhodné počasí a střídání dne a noci" aria-pressed="false">
 <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6H5C11 6 13 18 19 18H21M3 18H5Q8 18 10 14.5M14 9.5Q16 6 19 6H21M18 3L21 6L18 9M18 15L21 18L18 21"/></svg>
 </button></section><section class="wrap collection">${list}</section></main>${footer()}`;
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
function confirmation(e){
 if(!receipt||receipt.eventId!==e.id||e.locked||readOnly||isEditing(e))return '';
 const r=e.runs.find(r=>r===receipt.run||(receipt.run.id&&receipt.run.id===r.id));
 if(!r)return '';
 const delay=r.minutes?'zpoždění '+r.minutes+' min':'doběh včas';
 return `<section class="receipt" tabindex="-1" aria-labelledby="savedTitle">
 <span class="savedCheck">${icon('check',24)}</span>
 <div role="status"><h2 id="savedTitle">Běh je uložený</h2>
 <p><strong>${h(r.name)}</strong> · ${r.hit.length} z ${e.controls.length} kontrol · ${delay}</p></div>
 ${button('Zapsat další běh','add','another','data-id="'+e.id+'"')}</section>`;
}
// View settings are local to this browser. Projection starts fitted on each entry.
let projection=null;
const columnCache=new Map();
const columnKey=id=>key+'-columns-'+id;
function columnWidth(id){
 if(projection?.id===id)return projection.width;
 if(columnCache.has(id))return columnCache.get(id);
 let value;
 try{value=JSON.parse(localStorage.getItem(columnKey(id)))}catch{}
 return value==='fit'||(Number.isInteger(value)&&value>=44&&value<=200)?value:null;
}
function columnControls(width){
 return `<div class="columnControls">
 <label for="columnWidth">Šířka sloupců</label>
 <input id="columnWidth" type="range" min="44" max="200" value="${typeof width==='number'?width:104}">
 <output for="columnWidth" id="columnSize"></output>
 ${button('Přizpůsobit','fit-columns','secondary','aria-pressed="'+(width==='fit')+'"')}
 </div>`;
}
function setColumnWidth(width){
 if(projection)projection.width=width;
 else{
  columnCache.set(event.id,width);
  try{localStorage.setItem(columnKey(event.id),JSON.stringify(width))}catch{}
 }
 const grid=$('.matrix');
 grid.style.setProperty('--runner',width==='fit'?'44px':width+'px');
 grid.classList.toggle('manual',width!=='fit');
 $('[data-act=fit-columns]').setAttribute('aria-pressed',String(width==='fit'));
 if(width==='fit')grid.scrollLeft=0;
 measureColumns();
}
function measureColumns(){
 const slider=$('#columnWidth'),head=$('.matrix thead th:nth-child(4)');
 if(!head||!slider)return;
 const size=Math.round(head.getBoundingClientRect().width);
 slider.value=size;
 $('#columnSize').textContent=size+' px';
}
function resultNote(run){
 if(!run.note?.trim())return '';
 const id='result-note-'+run.i;
 return `<button type="button" class="noteToggle" data-act="toggle-note" aria-label="Poznámka – ${h(run.name)}" aria-controls="${id}" aria-expanded="false" hidden>${icon('down',17)}</button><span class="noteText" id="${id}">${h(run.note)}</span>`;
}
function detail(e){
 const projecting=projection?.id===e.id;
 const width=columnWidth(e.id);
 const editing=isEditing(e);
 const saved=confirmation(e);
 const show=e.locked||shownResults===e.id;
 const {values,rows}=score(e);
 const order=controlOrder(e);
 const ordered=sortControls(e,values,order,mode);
 const priceMax=Math.max(rows.length,...Object.values(values));
 const entries=rows.slice().sort((a,b)=>a.i-b.i);
 const extra=rows.some(r=>r.bonus);
 const hasFixed=rows.some(r=>r.fixed!=null&&r.fixed>0);
 return `${header()}<main class="wrap detail"><a class="back" href="#${view}">${icon('back')}Všechny běháčky</a>
 <div class="headline"><div class="eventInfo"><div class="eventTitle">${eventCover(e)}<div class="eyebrow">${longDate(e)} ${badge(e)}</div><h1>${h(e.name)}</h1><div class="meta">${meta(e)}</div></div>${saved}${description(e)}</div>${e.locked||readOnly||saved?'':add(e)}</div>
 ${e.archive?`<section class="box archive"><h2>Z kroniky</h2><p>Vítěz · ${h(e.winner||'Neuveden')}</p><p>${h(e.note)}</p><small>Rozpis kontrol se nedochoval.</small></section>`:
 !rows.length?'<p class="empty">Zatím tu není žádný zapsaný běh.</p>':
 !show?button(icon('eye',21)+'Zobrazit průběžné výsledky','show-results','secondary reveal','aria-expanded="false"'):`
 <div class="top"><h2>${e.locked?'Výsledky':'Průběžné výsledky'}</h2>${button('Kontroly'+icon('down',15),'jump')}</div>
 <div class="scroll standings"><table class="ranking"><thead><tr><th>#</th><th>Účastník</th><th>Kontroly</th><th>Body</th><th>Zpoždění</th><th>Penalizace</th>${extra?'<th>Bonus</th>':''}<th>Skóre</th><th>Poznámka</th>${editing?'<th>Úpravy</th>':''}</tr></thead>
 <tbody>${rows.map(r=>`<tr class="${r.rank===1?'leader':''}"><td class="position">${r.rank}.</td><th scope="row">${h(r.name)}</th><td data-label="Kontroly">${r.hit.length}</td><td data-label="Body">${r.gross}</td><td data-label="Zpoždění">${r.minutes==null?'—':r.minutes+' min'}</td><td data-label="Penalizace">${r.minus?'−'+r.minus:'0'}</td>${extra?`<td data-label="Bonus">${r.bonus||0}</td>`:''}<td class="total"><strong>${r.total}</strong></td><td class="note">${resultNote(r)}</td>${!editing?'':`<td class="modify">${button(icon('edit',15)+'Upravit','edit','plain','data-index="'+r.i+'"')}</td>`}</tr>`).join('')}</tbody></table></div>
 ${hasFixed?'<p class="fine">U původních zápisů z Excelu zůstává původní bodová srážka. Pomlčka znamená neznámé zpoždění.</p>':''}
 <section class="board${projecting?' projected':''}" aria-label="Kontroly">
 <div class="listTitle controlBar"><h2>${projecting?h(e.name)+' · '+dateText(e):'Kontroly'}</h2>
 ${editing||projecting?columnControls(width):''}
 ${editing&&projecting?'<small class="editHint">Úpravy zapnuté</small>':''}
 <div class="controlTools">
 <div class="filters">${button('Body','points','tab','aria-pressed="'+(mode==='points')+'"')}${button('Návštěvy','visits','tab','aria-pressed="'+(mode==='visits')+'"')}</div>
 ${button(icon(projecting?'close':'expand',17)+(projecting?'Zpět':'Promítat'),'project','secondary project','aria-pressed="'+projecting+'"')}
 </div>
 </div>
 ${editing&&!projecting?`<p class="fine editHint">Úpravy se ukládají hned. ${button('Přejít na popis běháčku','jump-description')}</p>`:e.locked?'<p class="fine">Běháček je uzamčený.</p>':''}
 <div class="scroll matrix${typeof width==='number'?' manual':''}" style="--teams:${rows.length};--rows:${ordered.length};--runner:${width==='fit'?44:width||104}px" tabindex="0" role="region" aria-label="Tabulka kontrol">
 <table><colgroup><col class="numberCol"><col class="statCol" span="2"><col span="${rows.length}"></colgroup><thead><tr>${sortHeading(order,'number','Č.')}${sortHeading(order,'price','Cena')}${sortHeading(order,'visits','Našlo')}${entries.map(r=>sortHeading(order,'team:'+r.name,r.name)).join('')}</tr></thead>
 <tbody>${ordered.map(k=>`<tr><th scope="row">${k}</th>${dataBar('price',values[k],priceMax)}${dataBar('visits',rows.length+1-values[k],rows.length)}${entries.map(r=>{
 const hit=r.hit.includes(k),value=hit?(mode==='points'?values[k]:'✓'):'·';
 return `<td class="${hit?'hit':''}">${!editing?value:button(value,'toggle','cell',`data-index="${r.i}" data-k="${k}" aria-label="${h(r.name)}, kontrola ${k}" aria-pressed="${hit}"`)}</td>`
 }).join('')}</tr>`).join('')}</tbody></table></div></section>`}</main>${footer(e)}`
}
function render(){
 if(online&&['loading','error'].includes(loadState)){
  $('#app').innerHTML=header()+'<main class="wrap empty">'+(loadState==='loading'?'Načítám běháčky…':'Výsledky se nepodařilo načíst. '+button('Zkusit znovu','reload','secondary'))+'</main>';
  return;
 }
 const [,id]=location.hash.slice(1).split('/');
 event=events.find(e=>e.id===id);
 if(projection&&(!event||projection.id!==id||!event.runs.length||(!event.locked&&shownResults!==id)))projection=null;
 document.body.className='v'+view+(event?' inside':'');
 document.title=event?event.name+' · Běháček':'Běháček';
 $('#app').innerHTML=(loadState==='fallback'?'<p class="empty">Spojení se zápisem se nezdařilo. Zobrazené výsledky mohou být starší. '+button('Zkusit znovu','reload','secondary')+'</p>':'')+(event?detail(event):home());
 watchColumns();
 watchNotes();
 mountLandscape();

}

