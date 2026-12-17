// Details and list rows use the same 3:2 image. Only the rendered crop is saved.
document.addEventListener('error',ev=>{
 const img=ev.target;
 if(!img.matches?.('img.eventPhoto'))return;
 const e=events.find(a=>a.id===img.dataset.event);
 if(e)img.outerHTML=illustration(e);
},true);

function photoEditor(e){
 if(!isEditing(e))return;
 dialog('Obrázek běháčku',`<div class="photoEditor">
  <div class="photoPreview">${eventArt(e)}</div>
  <label class="photoZoom" hidden>Přiblížení
   <input type="range" min="1" max="3" step="0.05" value="1">
  </label>
  <input type="file" id="photoFile" accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif" hidden>
  <button type="button" class="secondary choosePhoto">${icon('camera')}Vybrat obrázek</button>
  <p class="fine photoHint" role="status">Vyber fotku nebo obrázek z telefonu či počítače.</p>
  ${e.photo?'<button type="button" class="resetPhoto">Vrátit původní ilustraci</button>':''}
  ${online?'<p class="fine">Uložený výřez bude veřejný a zůstane v historii GitHubu.</p>':''}
  <div class="photoActions">${button('Zrušit','close','secondary')}<button type="button" class="primary savePhoto" disabled>Uložit obrázek</button></div>
 </div>`);
 const preview=$('.photoPreview'),hint=$('.photoHint'),file=$('#photoFile'),choose=$('.choosePhoto');
 const zoom=$('.photoZoom input'),reset=$('.resetPhoto'),apply=$('.savePhoto');
 let photo=null,canvas=null,x=0,y=0,base=1,drag=null;
 const clamp=(n,limit)=>Math.max(0,Math.min(limit,n));
 function paint(){
  const scale=base*Number(zoom.value);
  const w=canvas.width/scale,h=canvas.height/scale;
  x=clamp(x-w/2,photo.width-w)+w/2;
  y=clamp(y-h/2,photo.height-h)+h/2;
  const ctx=canvas.getContext('2d',{alpha:false});
  ctx.fillStyle='white';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(photo,x-w/2,y-h/2,w,h,0,0,canvas.width,canvas.height);
 }
 function crop(image){
  photo=image;
  x=image.width/2;y=image.height/2;
  canvas=document.createElement('canvas');
  canvas.width=900;canvas.height=600;
  canvas.tabIndex=0;
  canvas.setAttribute('aria-label','Výřez obrázku. Posouvej tažením nebo šipkami.');
  base=Math.max(canvas.width/image.width,canvas.height/image.height);
  zoom.value=1;zoom.parentElement.hidden=false;
  preview.replaceChildren(canvas);
  paint();
  zoom.oninput=paint;
  canvas.onpointerdown=ev=>{
   canvas.setPointerCapture(ev.pointerId);
   drag={id:ev.pointerId,x:ev.clientX,y:ev.clientY};
  };
  canvas.onlostpointercapture=()=>{drag=null};
  canvas.onpointermove=ev=>{
   if(drag?.id!==ev.pointerId)return;
   const factor=canvas.width/canvas.clientWidth/(base*Number(zoom.value));
   x-=(ev.clientX-drag.x)*factor;y-=(ev.clientY-drag.y)*factor;
   drag.x=ev.clientX;drag.y=ev.clientY;paint();
  };
  canvas.onkeydown=ev=>{
   if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(ev.key))return;
   ev.preventDefault();
   const step=25/(base*Number(zoom.value));
   x+=((ev.key==='ArrowLeft')-(ev.key==='ArrowRight'))*step;
   y+=((ev.key==='ArrowUp')-(ev.key==='ArrowDown'))*step;
   paint();
  };
  hint.textContent='Posuň obrázek tažením. Stejný výřez se použije v přehledu.';
  apply.disabled=false;
 }
 choose.onclick=()=>file.click();
 file.onchange=async()=>{
  const selected=file.files[0];
  if(!selected)return;
  file.value='';
  if(selected.size>25*1024*1024){hint.textContent='Vyber obrázek do 25 MB.';return}
  if(!/^image\/(jpeg|png|webp|avif|heic|heif)$/.test(selected.type)){
   hint.textContent='Nepodporovaný formát. Zkus JPG, PNG nebo WebP.';return;
  }
  const url=URL.createObjectURL(selected);
  const wasDisabled=apply.disabled;
  choose.disabled=apply.disabled=true;
  if(reset)reset.disabled=true;
  hint.textContent='Načítám obrázek…';
  try{
   const image=new Image();
   image.src=url;
   await image.decode();
   if(!image.width||!image.height)throw new Error();
   if(modal.open&&preview.isConnected)crop(image);
  }catch{
   apply.disabled=wasDisabled;
   hint.textContent='Obrázek nejde přečíst. Vyber jinou fotku ve formátu JPG nebo PNG.';
  }
  finally{
   URL.revokeObjectURL(url);
   choose.disabled=false;
   if(reset)reset.disabled=false;
  }
 };
 if(reset)reset.onclick=()=>{
  photo=canvas=null;drag=null;
  preview.innerHTML=illustration(e);
  zoom.parentElement.hidden=true;
  hint.textContent='Po uložení se vrátí původní ilustrace.';
  apply.disabled=false;
 };
 apply.onclick=async()=>{
  if(pending||!isEditing(e)||!events.includes(e))return;
  let data=null;
  if(canvas){
   for(const quality of [.86,.76,.63,.5,.38,.28]){
    data=canvas.toDataURL('image/jpeg',quality);
    if(data.length<=160023)break;
   }
   if(!data.startsWith('data:image/jpeg;base64,')||data.length>160023){
    hint.textContent='Obrázek se nepodařilo zmenšit. Zkus jinou fotku.';return;
   }
  }
  const draft=$('#description')?.value;
  if(online){
   if(!await sendChange({action:'photo',eventId:e.id,previous:e.photo||null,image:data?.split(',')[1]||null}))return;
  }else{
   const previous=e.photo;
   if(data)e.photo=data;else delete e.photo;
   save();
   if(!storageOK){
    if(previous)e.photo=previous;else delete e.photo;
    hint.textContent='V prohlížeči není místo pro obrázek. Původní obrázek zůstal zachovaný.';return;
   }
  }
  modal.close();render();
  if(online&&draft!=null&&event?.id===e.id&&$('#description'))$('#description').value=draft;
  $('.changeCover')?.focus({preventScroll:true});
  toast(data?'Obrázek je uložený.':'Původní ilustrace je zpět.');
 };
}
