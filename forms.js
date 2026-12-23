const modal=$('dialog');
// Recheck the one-line previews after resizing the table or switching to mobile cards.
const noteObserver=new ResizeObserver(entries=>{
 for(const {target} of entries){
  const toggle=target.previousElementSibling;
  if(toggle.getAttribute('aria-expanded')==='false')toggle.hidden=target.scrollWidth<=target.clientWidth;
 }
});
function watchNotes(){
 noteObserver.disconnect();
 document.querySelectorAll('.ranking .noteText').forEach(text=>noteObserver.observe(text));
}
const columnObserver=new ResizeObserver(measureColumns);
function watchColumns(){
 columnObserver.disconnect();
 const head=$('.matrix thead th:nth-child(4)');
 if(head&&$('#columnWidth')){
  columnObserver.observe(head);
  measureColumns();
 }
}
function toggleProjection(){
 const grid=$('.matrix');
 if(!grid||!event||pending)return;
 const back=projection;
 projection=back?null:{id:event.id,width:'fit',page:window.scrollY,x:grid.scrollLeft,y:grid.scrollTop};
 render();
 if(back){
  window.scrollTo(0,back.page);
  $('.matrix').scrollTo(back.x,back.y);
 }
 $('[data-act=project]').focus({preventScroll:true});
}
document.addEventListener('keydown',ev=>{
 if(ev.key==='Escape'&&projection&&!modal.open&&!pending){
  ev.preventDefault();
  toggleProjection();
 }
});
function dialog(title,content){
 modal.innerHTML=`<div class="modalhead"><h2 id="modalTitle">${title}</h2>${button(icon('close',22),'close','close','aria-label="Zavřít"')}</div>${content}`;
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;
}
function toast(txt){
 $('#toast').textContent=txt;
 clearTimeout(toastTimer);
 toastTimer=setTimeout(()=>$('#toast').textContent='',3500);
}
function save(){
 if(online)return;
 events.sort((a,b)=>b.date.localeCompare(a.date));
 try{localStorage.setItem(key,JSON.stringify(events));storageOK=true}
 catch{storageOK=false}
}
function endEditing(){
 editingId=null;
}
function refresh(txt,id,newRun){
 endEditing();save();modal.close();
 if(newRun){
  shownResults=null;
  receipt=storageOK?{eventId:id,run:newRun}:null;
 }
 if(id&&location.hash!=='#'+view+'/'+id) location.hash=view+'/'+id;
 else {render();if(newRun)showReceipt()}
 if(newRun&&receipt){toast('');return}
 toast(storageOK?txt:'Změna platí jen do obnovení stránky. Ukládání není dostupné.');
}
function showReceipt(){
 const panel=$('.receipt');
 if(!panel)return;
 panel.focus({preventScroll:true});
 if(panel.getBoundingClientRect().bottom>window.innerHeight)panel.scrollIntoView({block:'center'});
 else window.scrollTo(0,0);
}
function rules(){
 dialog('Pravidla Běháčku',`<article class="runRules">
 <details open>
 <summary>Bodování</summary>
 <p>Každý účastník má jeden zápis. Skupina, která běží společně a zapisuje jeden výsledek, se počítá jako jeden účastník. Body za kontrolu získávají jen ti, kteří ji našli.</p>
 <p><strong>Čím více účastníků kontrolu najde, tím méně bodů za ni každý z nich získá.</strong> Cena kontroly se vypočítá jako počet účastníků + 1 − počet účastníků, kteří ji našli. Pokud ze 14 účastníků najde kontrolu jen jeden, získá <b>14 bodů</b>. Najdou-li ji všichni, získá každý <b>1 bod</b>.</p>
 </details>
 <details open>
 <summary>Penalizace za pozdní doběh</summary>
 <p>Při zpoždění do 5 minut včetně se odečte třetina maximální ceny kontroly, tedy třetina počtu účastníků. Za každou další minutu se odečte stejný počet bodů. Třetina se zaokrouhluje na celé body, nejméně však na jeden bod.</p>
 <table aria-label="Příklady bodových srážek za zpoždění"><thead><tr><th>Účastníků</th><th>Včas</th><th>1–5 min</th><th>6 min</th><th>10 min</th></tr></thead><tbody>${[3,8,14,20].map(n=>`<tr><th>${n}</th>${[0,5,6,10].map(m=>`<td>${-penalty(n,m)}</td>`).join('')}</tr>`).join('')}</tbody></table>
 <p>Od součtu bodů za navštívené kontroly se odečte případná penalizace. Účastníci se stejným počtem bodů se dělí o pořadí.</p><p class="fine">U starších běháčků zachováváme srážky a bonusy zapsané v Excelu.</p>
 </details>
 <details>
 <summary>Jak se běží</summary>
 <p>Úkolem je v časovém limitu (většinou <strong>3 hodiny</strong>) oběhnout nebo obejít co nejvíce kontrol. Trasa je volná, pořadí kontrol si každý volí sám (<em>scorelauf</em>).</p>
 </details>
 <details>
 <summary>Před startem</summary>
 <p>Před startem se zvolí oblast, ve které se poběží. Oblast, kterou používáme, má rozměry <strong>5,8 × 3,6 km</strong> a měřítko mapy je přibližně <strong>1 : 14 000</strong>.</p>
 <p>Každý účastník si předem sám vybere v mapě dohodnutý počet míst (kontrol). Zkušenost ukazuje, že přiměřený počet je <strong>20 až 30 kontrol celkem</strong>. Například při třech účastnících vybírá každý podle dohody 7 až 9 kontrol.</p>
 </details>
 <details>
 <summary>Co může být kontrolou?</summary>
 <p>Kontrolou může být například vrchol, výrazný objekt v mapě, studánka, křížení výrazných cest, hospoda… Zkrátka cokoli, co je jasně určené a dá se najít v terénu i na mapě.</p>
 <a href="https://mapy.cz/s/XWif" target="_blank" rel="noopener noreferrer">Ukázkové kontroly na mapě <span aria-hidden="true">↗</span></a>
 </details>
 <details>
 <summary>Na startu</summary>
 <p>Když se účastníci na startu sejdou, navzájem si zakreslí kontroly do svých map. V květnu 2017 jsme zavedli pravidlo, že <strong>jednu kontrolu</strong> každý umísťuje až po zakreslení všech ostatních.</p>
 <p>Vybíhá se, jak kdo chce, s rozumným odstupem, například po pěti minutách. Předem je potřeba se domluvit, zda se po startu prvního účastníka mohou ostatní ještě dívat do mapy.</p>
 </details>
 <details>
 <summary>Na trati</summary>
 <p>Čas si měří každý sám. Jako doklad o tom, že účastník na místě kontroly byl, stačí jeho slovo. Nejlépe je dotknout se objektu kontroly. Kdo si není jistý, zda našel správné místo, může si objekt třeba vyfotit.</p>
 <p>Pro pořádek si každý zaznamenává trasu. Dříve k tomu sloužilo například Endomondo.</p>
 <p>K orientaci lze použít <strong>buzolu</strong>, a to i elektronickou, například v mobilu. Použít lze pouze domluvenou mapu. Elektronická navigace ani elektronické mapy v mobilu či jiném zařízení nejsou povoleny.</p>
 </details>
 <details>
 <summary>Proč se to jmenuje Běháček</summary>
 <p>Název použila Háňa v e-mailu z 15. října 2015.</p>
 <blockquote>„… zima uteče tak jako všechna roční období rychle a hle je tu jaro a s ním i další běháčky, to bude dobré 🙂“</blockquote>
 <p>Zpočátku jsme tomu říkali „vlastní OB“ či nějak podobně, ale časem se ustálil název Běháček.</p>
 </details>
 </article>`);
}
// A separate dialog keeps a pending form or photo intact if the session expires.
function signIn(){
 if(!online||signedIn())return Promise.resolve(true);
 const box=document.createElement('dialog');
 box.setAttribute('aria-labelledby','loginTitle');
 box.innerHTML=`<div class="modalhead"><h2 id="loginTitle">Pro pořadatele</h2>
 <button type="button" class="close" aria-label="Zavřít">${icon('close',22)}</button></div>
 <p class="fine">Pro zápis vlastního běhu heslo nepotřebuješ.</p>
 <form><label>Heslo pořadatele<input type="password" name="password" autocomplete="current-password" maxlength="256" required autofocus></label>
 <small role="alert" hidden></small>
 <button type="submit" class="primary">${icon('lock')}Přihlásit se</button>
 <small class="fine">Přihlášení v této kartě platí 12 hodin. Odhlásit se můžeš v administraci.</small></form>`;
 document.body.append(box);
 const form=box.querySelector('form'),input=form.elements.password,alert=form.querySelector('small'),submit=form.querySelector('button');
 const route=location.hash;
 return new Promise(resolve=>{
  const cancel=()=>box.close();
  window.addEventListener('hashchange',cancel);
  box.querySelector('.close').onclick=cancel;
  box.onclose=()=>{
   window.removeEventListener('hashchange',cancel);
   input.value='';
   box.remove();
   resolve(box.returnValue==='ok'&&location.hash===route);
  };
  form.onsubmit=async ev=>{
   ev.preventDefault();
   if(submit.disabled)return;
   submit.disabled=true;
   submit.textContent='Ověřuji…';
   alert.hidden=true;
   try{
    const session=await requestResults(endpoint,{action:'login',password:input.value});
    if(!box.open||location.hash!==route)return;
    setOrganizer(session);
    box.close('ok');
   }catch(err){
    alert.textContent=err.name==='Error'?err.message:'Spojení se nezdařilo. Zkus to znovu.';
    alert.hidden=false;
    submit.disabled=false;
    submit.textContent='Přihlásit se';
    input.focus();input.select();
   }
  };
  box.showModal();
 });
}
function admin(){
 dialog('Administrace',`<p class="fine">Po uzamčení nelze přidávat ani upravovat běhy.</p>
 <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">${button(icon('plus')+'Nový běháček','new','primary')}
 ${online?button('Odhlásit se','logout','secondary'):''}</div>
 <div class="adminlist">${events.map(e=>`<div><div><b>${h(e.name)}</b><small>${dateText(e)}</small></div>
 <div class="adminActions">${e.archive?'<small>Kronika</small>':button(icon(e.locked?'edit':'lock',16)+(e.locked?'Odemknout':'Uzamknout'),'lock','secondary','data-id="'+e.id+'"')}
 ${button(icon('trash',16)+'Smazat','delete','remove','data-id="'+e.id+'"')}</div></div>`).join('')}</div>
 ${online?'':button('Obnovit původní data z Excelu','reset')}`)
}
const eventQuestions=[
 'Běháček je hodnotná sportovní akce. Opravdu ho chceš vyškrtnout z dějin sportu?',
 'Někdo kvůli téhle akci dobrovolně vstal, obul si boty a vyběhl do lesa. A ty to chceš smazat?',
 'Co když tam někdo poprvé v životě našel kontrolu dřív než ostatní? Máme mu vzít i tenhle důkaz?',
 'Ještě se dá otočit a doběhnout bez penalizace. Opravdu chceš pokračovat směrem ke koši?',
 'Cíl! Rozhodčí už drží prst nad stopkami. Má opravdu zmizet celý běháček i se všemi výsledky?'
];
const runnerQuestions=[
 'Tolik snahy, tolik potu… Nebyla by škoda celý ten výkon smazat?',
 'Co když to bloudění byla jen důkladná prohlídka lesa? Opravdu škrtáme i kilometry navíc?',
 'A kdo teď vysvětlí těm mokrým ponožkám, že to všechno bylo zbytečné?',
 'Poslední kontrola před cílem! Nedáme tomu výsledku ještě šanci doběhnout do síně slávy?',
 'Cílová páska je na dosah. Opravdu smazat celý zápis včetně kontrol, zpoždění a poznámky?'
];
function confirmDeletion(options,step=0){
 const {questions,title,target,keep,remove,onKeep,onRemove}=options;
 const last=step===questions.length-1;
 dialog(title,`<div class="deleteTarget">${target}</div>
 <div class="progressLabel">Kontrola ${step+1} z ${questions.length}</div>
 <div class="checkpoints" aria-hidden="true">${questions.map((_,i)=>`<i class="${i<=step?'passed':''}"></i>`).join('')}</div>
 <p class="question" id="question">${questions[step]}</p>
 <div class="deleteActions">${button(keep,'keep','secondary')}
 ${button(last?remove:(options.proceed??'Pokračovat '+icon('right',16)),'proceed',last?'danger':'primary')}</div>`);
 const cancel=modal.querySelector('[data-act=keep]');
 cancel.onclick=onKeep;
 cancel.setAttribute('aria-describedby','question');
 cancel.focus({preventScroll:true});
 const next=modal.querySelector('[data-act=proceed]');
 next.onclick=()=>{
  if(!modal.open||!modal.contains(next))return;
  if(!last){confirmDeletion(options,step+1);return}
  onRemove();
 };
}
function askDelete(e){
 if(!e)return;
 confirmDeletion({
  questions:eventQuestions,title:'Smazat běháček?',
  target:`<b>${h(e.name)}</b> · ${dateText(e)}`,
  keep:'Zachovat běháček',remove:'Ano, smazat běháček',onKeep:admin,
  async onRemove(){
   if(!events.includes(e))return;
   if(online){
    if(!await sendChange({action:'deleteEvent',eventId:e.id,revision:e.revision}))return;
   }else events=events.filter(a=>a.id!==e.id);
   if(event===e)location.hash=view;
   refresh('Běháček '+e.name+' byl smazán.');
  }
 });
}
function askDeleteRunner(e,run){
 if(!run||!isEditing(e)||!e.runs.includes(run))return;
 const editor=Array.from(modal.children),scroll=modal.scrollTop;
 confirmDeletion({
  questions:runnerQuestions,title:'Smazat účastníka?',
  target:`<b>${h(run.name)}</b><br><small>${h(e.name)} · ${dateText(e)}</small>`,
  keep:'Zachovat zápis',proceed:'Ano, smazat',remove:'Ano, smazat účastníka',
  onKeep(){
   modal.replaceChildren(...editor);
   modal.scrollTop=scroll;
   modal.querySelector('[data-act=delete-run]').focus({preventScroll:true});
  },
  async onRemove(){
   if(!events.includes(e)||!isEditing(e)||!e.runs.includes(run))return;
   if(online){
    if(!await sendChange({action:'deleteRun',eventId:e.id,id:run.id,revision:run.revision}))return;
   }else e.runs=e.runs.filter(r=>r!==run);
   refresh('Zápis „'+run.name+'“ byl smazán.',e.id);
  }
 });
}
const submit=label=>`<div class="end"><button type="submit" class="primary">${label}</button></div>`;
function newEvent(){
 const now=new Date(),date=new Date(now-now.getTimezoneOffset()*60000).toISOString().slice(0,10);
 dialog('Nový běháček',`<form id="new"><label>Místo nebo název<input name="name" required maxlength="80" pattern=".*\\S.*" autofocus placeholder="Např. Frýdlant"></label>
 <div class="pair"><label>Datum<input required name="date" type="date" value="${date}" max="9999-12-31"></label>
 <label>Počet kontrol<input name="size" type="number" min="1" max="300" required value="28"></label></div>
 <p class="fine">Kontroly se očíslují od 1. Zápis se otevře ihned.</p>${submit('Vytvořit běháček')}</form>`)
}
function runForm(e,i){
 if(!e||e.locked)return;
 if(i!==undefined&&(!isEditing(e)||!e.runs[i]))return;
 const run=e.runs[i],options=events.filter(a=>!a.locked);
 dialog(run?'Upravit běh':'Zapsat můj běh',`<form id="run" data-id="${e.id}" data-index="${run?i:''}">
 ${!run&&options.length>1?`<label>Běháček<select name="race">${options.map(a=>`<option value="${a.id}" ${a.id===e.id?'selected':''}>${h(a.name)} · ${dateText(a)}</option>`).join('')}</select></label>`:`<div class="selected">${h(e.name)} · ${dateText(e)}</div>`}
 <label>Jméno účastníka<input required maxlength="80" name="name" pattern=".*\\S.*" value="${h(run?.name)}" placeholder="Jméno nebo přezdívka" ${matchMedia('(max-width: 600px)').matches?'':'autofocus'}></label>
 <fieldset><legend>Nalezené kontroly <small id="found"></small></legend><div class="checks">${e.controls.map(k=>`<label><input type="checkbox" name="hit" value="${k}" ${run?.hit.includes(k)?'checked':''}><span>${k}</span></label>`).join('')}</div></fieldset>
 <label>Zpoždění v minutách<input type="number" inputmode="numeric" min="0" max="99999" name="minutes" value="${run?h(run.minutes):0}" ${run&&run.minutes===null?'placeholder="Neznámé"':'required'}></label>
 ${run?.fixed!=null?`<p class="fine">Původní srážka je ${run.fixed} b. Změnou minut ji přepočítáš podle aktuálních pravidel.</p>`:''}
 <label>Poznámka (nepovinná)<textarea name="note" rows="2" maxlength="700">${h(run?.note)}</textarea></label>
 ${online?'<p class="fine">Jméno i poznámka budou veřejné a zůstanou v historii GitHubu i po smazání. Klidně použij přezdívku.</p>':''}
 ${submit(run?'Uložit změny':'Uložit běh')}
 ${run?button(icon('trash',16)+'Smazat účastníka','delete-run','remove deleteRunner'):''}</form>`)
 if(run)modal.querySelector('[data-act=delete-run]').onclick=()=>askDeleteRunner(e,run);
 updateFound();
}
function updateFound(){
 $('#found').textContent=$$('input[name=hit]:checked').length+' / '+$$('input[name=hit]').length
}
const $$=sel=>document.querySelectorAll(sel);
modal.addEventListener('change',ev=>{
 const el=ev.target;
 if(el.name==='hit')updateFound();
 if(el.name==='race'){
  const f=new FormData(el.form);
  runForm(events.find(e=>e.id===el.value));
  for(const name of ['name','minutes','note'])$('#run').elements[name].value=f.get(name);
 }
});
modal.addEventListener('input',ev=>{if(ev.target.name==='name')ev.target.setCustomValidity('')});
modal.addEventListener('submit',async ev=>{
 ev.preventDefault();
 if(pending||readOnly)return;
 const form=ev.target,d=new FormData(form),name=d.get('name').trim();
 if(!name)return;
 if(form.id==='new'){
  const id=online?(form.dataset.newId??=crypto.randomUUID()):'b'+Date.now(),date=d.get('date');
  if(online){
   if(!await sendChange({action:'create',eventId:id,name,date,size:Number(d.get('size'))}))return;
  }else events.unshift({id,date,name,controls:Array.from({length:Number(d.get('size'))},(_,i)=>i+1),runs:[],locked:false});
  endEditing();
  refresh('Běháček je otevřený.',id);return;
 }
 const e=events.find(a=>a.id===form.dataset.id);
 if(!e||e.locked)return;
 const existing=form.dataset.index!=='';
 const i=existing?Number(form.dataset.index):e.runs.length;
 if(existing&&(!isEditing(e)||!e.runs[i]))return;
 if(e.runs.some((run,j)=>i!==j&&run.name.toLocaleLowerCase('cs')===name.toLocaleLowerCase('cs'))){
  const field=form.elements.namedItem('name');
  field.setCustomValidity('Jméno už je v tabulce. Uprav původní běh nebo jméno odliš.');
  field.reportValidity();return;
 }
 const old=e.runs[i],minutes=d.get('minutes')===''?null:Number(d.get('minutes'));
 const run={name,minutes,hit:d.getAll('hit').map(Number),note:d.get('note').trim(),bonus:old?.bonus||0};
 if(old&&old.minutes===minutes)run.fixed=old.fixed;
 if(online){
  const id=old?.id??(form.dataset.newId??=crypto.randomUUID());
  if(!await sendChange({...run,id,action:existing?'edit':'add',eventId:e.id,revision:old?.revision}))return;
  run.id=id;
 }else e.runs[i]=run;
 refresh('Změny jsou uložené.',e.id,existing?null:run);
});
document.addEventListener('input',ev=>{
 if(ev.target.id==='columnWidth'){
  if(!pending&&(projection||isEditing(event)))setColumnWidth(ev.target.valueAsNumber);
  return;
 }
 if(ev.target.id!=='description'||!isEditing(event))return;
 if(online){
  $('#descriptionStatus').textContent=dirtyDescription()?'Změny popisu uložíš tlačítkem Hotovo.':'Odkazy budou klikací.';
  return;
 }
 event.description=ev.target.value;
 save();
 $('#descriptionStatus').textContent=storageOK?'Uloženo v tomto prohlížeči.':'Uložení se nezdařilo. Změny platí jen do obnovení stránky.';
});
document.addEventListener('click',async ev=>{
 const el=ev.target.closest('[data-act]');
 if(!el)return;
 const {act,id,index,k}=el.dataset;
 if(pending)return;
 if(online&&(act==='admin'||act==='edit-controls'&&!isEditing(event))&&!signedIn()){
  if(!await signIn())return;
 }
 if(act==='toggle-note'){
  el.setAttribute('aria-expanded',String(el.getAttribute('aria-expanded')!=='true'));
  return;
 }
 if(act==='fit-columns'){
  if(projection||isEditing(event))setColumnWidth('fit');
  return;
 }
 if(dirtyDescription()&&!['finish-description','edit-controls','jump-description','jump','photo','close'].includes(act)){
  feedback('Nejdřív ulož popis tlačítkem Hotovo.');
  $('#description').focus();return;
 }
 const e=events.find(a=>a.id===id);
 switch(act){
  case 'project':toggleProjection();break;
  case 'photo':if(isEditing(event))photoEditor(event);break;
  case 'show-results':{
   if(!event||event.locked)return;
   shownResults=event.id;
   render();
   const title=$('.detail .top h2');
   if(title){title.tabIndex=-1;title.focus({preventScroll:true});title.scrollIntoView({block:'start'})}
   break;
  }
  case 'reload':location.reload();break;
  case 'delete':askDelete(e);break;
  case 'rules':rules();break;
  case 'jump':$('.controlBar').scrollIntoView();break;
  case 'add':runForm(e||active());break;
  case 'edit':runForm(event,Number(index));break;
  case 'close':modal.close();break;
  case 'logout':setOrganizer(null);endEditing();modal.close();render();toast('Odhlášeno.');break;
  case 'admin':if(editingId){endEditing();render()}admin();break;
  case 'new':newEvent();break;
  case 'lock':
   if(!e||e.archive)return;
   if(online){
    if(!await sendChange({action:'lock',eventId:id,locked:!e.locked,revision:e.revision}))return;
   }else e.locked=!e.locked;
   shownResults=null;receipt=null;
   endEditing();save();render();admin();toast(events.find(a=>a.id===id).locked?'Zápis uzamčen.':'Zápis otevřen.');break;
  case 'reset':dialog('Obnovit původní data?',`<p>Všechny místní změny a nové běhy se smažou. Původní soubor Excelu zůstane beze změny.</p><div class="actions">${button('Zrušit','admin')}${button('Obnovit data','confirm','primary')}</div>`);break;
  case 'confirm':events=structuredClone(initial);endEditing();location.hash=view;refresh('Původní data obnovena.');break;
  case 'jump-description':
   if(!isEditing(event))return;
   $('#description').focus({preventScroll:true});
   $('.eventInfo').scrollIntoView({block:'center'});
   break;
  case 'finish-description':
   if(online&&!await finishDescription())return;
   endEditing();render();
   $('.headline .primary')?.focus({preventScroll:true});
   break;
  case 'sort-column':{
   if(!event)return;
   const by=el.dataset.by,prev=controlOrder(event);
   const pref={by,dir:prev.by===by?-prev.dir:by==='number'?1:-1};
   sortCache.set(event.id,pref);
   try{localStorage.setItem(sortKey(event.id),JSON.stringify(pref))}catch{}
   const left=$('.matrix').scrollLeft;
   render();
   $('.matrix').scrollTo(left,0);
   $('.matrix [aria-sort] button').focus({preventScroll:true});
   break;
  }
  case 'edit-controls':{
   if(!event||event.locked)return;
   if(online&&!await finishDescription())return;
   const before=el.getBoundingClientRect().top;
   if(editingId===event.id)endEditing();
   else editingId=event.id;
   const {scrollLeft,scrollTop}=$('.matrix')||{};
   render();$('.matrix')?.scrollTo(scrollLeft,scrollTop);
   const control=$('[data-act=edit-controls]');
   if(editingId&&!$('.matrix'))$('.eventTitle').scrollIntoView({block:'nearest'});
   else if(control)window.scrollBy(0,control.getBoundingClientRect().top-before);
   control?.focus({preventScroll:true});
   break;
  }
  case 'toggle':
   if(!isEditing(event))return;
   const run=event.runs[index],hit=run.hit;
   const next=hit.includes(+k)?hit.filter(a=>a!==+k):[...hit,+k];
   if(online){
    const raceId=event.id;
    if(!await sendChange({...run,hit:next,action:'edit',eventId:raceId}))return;
    if(event?.id!==raceId){render();return}
   }else run.hit=next;
   save();
   // Preserve the scroll position inside both axes of the grid.
   const {scrollLeft,scrollTop}=$('.matrix');
   render();
   const current=online?event.runs.findIndex(r=>r.id===run.id):index;
   const target=$('[data-index="'+current+'"][data-k="'+k+'"]');
   $('.matrix').scrollTo(scrollLeft,scrollTop);
   target?.focus({preventScroll:true});
   toast(storageOK?'Návštěva upravena. Body přepočítány.':'Změna platí jen do obnovení stránky.');break;
  case 'points':case 'visits':{
   mode=act;const {scrollLeft,scrollTop}=$('.matrix');render();$('.matrix').scrollTo(scrollLeft,scrollTop);break;
  }
 }
});
window.addEventListener('hashchange',ev=>{
 if(dirtyDescription()&&!confirm('Odejít bez uložení popisu?')){history.replaceState(null,'',ev.oldURL);return}
 shownResults=null;
 if(receipt&&location.hash!=='#'+view+'/'+receipt.eventId)receipt=null;
 modal.close();endEditing();mode='points';render();window.scrollTo(0,0);
 if(receipt)showReceipt();
 if(online)loadResults()
});
if(!online)window.addEventListener('storage',e=>{if(e.key===key){endEditing();events=read();modal.close();render();toast('Data se změnila v jiném okně.')}})
render();
if(online)startSync();

