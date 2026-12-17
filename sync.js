// The standalone preview never calls these network endpoints.
const archiveURL='https://raw.githubusercontent.com/Benaa/behacek/results/index.json'
let generation=0
async function requestResults(url,op) {
  const options={cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(op?45000:14000)}
  if(op)Object.assign(options,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(op)})
  const response=await fetch(url,options)
  const data=await response.json()
  if(!response.ok||!Array.isArray(data))throw new Error(data.error||'Výsledky nejsou dostupné.')
  return data
}
async function loadResults(){
  if(!online||pending||modal.open||editingId)return
  const serial=++generation
  let next, state='ready'
  try{next=await requestResults(endpoint||archiveURL)}
  catch{
    state='fallback'
    try{if(endpoint)next=await requestResults(archiveURL)}catch{}
  }
  if(serial!==generation||pending||modal.open||editingId)return
  if(!next&&events.length){next=events;state='fallback'}
  if(!next)state='error'
  if(loadState===state&&JSON.stringify(events)===JSON.stringify(next))return
  loadState=state
  readOnly=!endpoint||state!=='ready'
  events=next||[]
  render()
}
function feedback(message){
  if(!modal.open){toast(message);return}
  let info=modal.querySelector('.syncInfo')
  if(!info){
    info=document.createElement('p')
    info.className='syncInfo'
    info.setAttribute('role','status')
    modal.append(info)
  }
  info.textContent=message
  if(message)info.scrollIntoView({block:'nearest'})
}
async function sendChange(op){
  if(!online||readOnly||pending)return false
  pending=true
  ++generation
  const page=$('#app')
  const controls=[...modal.querySelectorAll('input,select,button,textarea')].filter(el=>!el.disabled)
  page.inert=true
  controls.forEach(el=>el.disabled=true)
  feedback('Ukládám…')
  try{
    events=await requestResults(endpoint,op)
    feedback('')
    return true
  }catch(err){
    feedback(err.name==='Error'?err.message:'Chybí potvrzení zápisu. Zkontroluj připojení a zkus to znovu.')
    return false
  }finally{
    page.inert=false
    controls.forEach(el=>el.disabled=false)
    pending=false
  }
}
function dirtyDescription(){
  return online&&isEditing(event)&&$('#description')?.value!==(event.description||'')
}
async function finishDescription(){
  if(!dirtyDescription())return true
  return sendChange({action:'describe',eventId:event.id,previous:event.description||'',description:$('#description').value})
}
function startSync(){
  modal.addEventListener('cancel',ev=>{if(pending)ev.preventDefault()})
  window.addEventListener('beforeunload',ev=>{
    if(pending||dirtyDescription()){ev.preventDefault();ev.returnValue=''}
  })
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)loadResults()})
  loadResults()
}
