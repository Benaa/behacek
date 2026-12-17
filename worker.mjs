// Cloudflare Worker. Writes are restricted to the results branch.
const repo = 'https://api.github.com/repos/Benaa/behacek'
const branch = 'results'
const site = 'https://benaa.github.io'
const file = 'index.json'
const changed = 'Mezitím někdo upravil stejný záznam. Obnov stránku a zkontroluj výsledek.'
class Problem extends Error {
  constructor(status, message) { super(message); this.status = status }
}
function check(ok, message = 'Zkontroluj údaje ve formuláři.', status = 400) {
  if (!ok) throw new Problem(status, message)
}
function string(value, max) {
  check(typeof value === 'string' && value.length <= max)
  return value.trim()
}
function nameOf(value) {
  const name = string(value, 80).normalize('NFC')
  check(name.length && !/[\x00-\x1f]/.test(name))
  return name
}
const integer = (n, min, max) => Number.isSafeInteger(n) && n >= min && n <= max
const safeId = id => typeof id === 'string' && /^[a-z0-9-]{1,48}$/.test(id)
const newId = id => safeId(id) && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id)
const entry = (path, data) => ({
  path, mode:'100644', type:'blob',
  ...(data == null ? {sha:null} : {content:JSON.stringify(data,null,2)+'\n'})
})
const raceFile = e => 'events/'+e.id+'/event.json'
const runFile = (e,r) => 'events/'+e.id+'/runs/'+r.id+'.json'
const photoFile = e => 'events/'+e.id+'/'+e.photo+'.jpg'

// Accept the bounded 900 x 600 JPEG exported by the crop editor.
function validatePhoto(value) {
  const invalid='Vyber platný obrázek a zkus to znovu.'
  check(typeof value==='string' && value.length<=160000 && value.length%4===0,invalid)
  let bytes
  try { bytes=atob(value) } catch { throw new Problem(400,invalid) }
  const byte=i=>bytes.charCodeAt(i)
  const word=i=>byte(i)*256+byte(i+1)
  check(bytes.length>=100 && word(0)===0xffd8 && word(bytes.length-2)===0xffd9,invalid)
  let frame=false
  for(let i=2;i+4<bytes.length;){
    const marker=byte(i+1),len=word(i+2)
    check(byte(i)===255 && len>=2 && i+len+2<=bytes.length,invalid)
    if(marker===0xc0||marker===0xc2){
      check(len>=11 && word(i+5)===600 && word(i+7)===900,invalid)
      frame=true
    }else if(marker===0xda){
      check(frame,invalid)
      return
    }
    i+=2+len
  }
  throw new Problem(400,invalid)
}

function mutation(events, op, photoSha) {
  check(op && safeId(op.eventId))
  let race = events.find(e => e.id === op.eventId)
  const files = []
  if (op.action === 'create') {
    check(newId(op.eventId) && integer(op.size,1,300))
    const date = string(op.date,10), name = nameOf(op.name)
    check(/^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) &&
      new Date(date).toISOString().slice(0,10) === date)
    if (race && race.name === name && race.date === date && race.controls.length === op.size) return []
    check(!race, changed, 409)
    race = {id:op.eventId, name, date, locked:false, revision:0, runs:[],
      controls:Array.from({length:op.size},(_,i)=>i+1)}
    events.unshift(race)
    events.sort((a,b)=>b.date.localeCompare(a.date))
  } else {
    check(race, 'Běháček už neexistuje. Obnov stránku.',409)
    if (op.action === 'deleteEvent') {
      check(op.revision === race.revision,changed,409)
      events.splice(events.indexOf(race),1)
      files.push(entry(raceFile(race)),...race.runs.map(r=>entry(runFile(race,r))))
      if(race.photo)files.push(entry(photoFile(race)))
      race = null
    } else if (op.action === 'lock') {
      check(!race.archive && typeof op.locked === 'boolean')
      if (race.locked === op.locked) return []
      check(op.revision === race.revision,changed,409)
      race.locked = op.locked
    } else {
      check(!race.locked && !race.archive,'Běháček je uzamčený. Změnu nelze uložit.',409)
      if (op.action === 'photo') {
        check((race.photo||null)===op.previous,changed,409)
        if((race.photo||null)===photoSha)return []
        if(race.photo)files.push(entry(photoFile(race)))
        if(photoSha){
          race.photo=photoSha
          files.push({path:photoFile(race),mode:'100644',type:'blob',sha:photoSha})
        }else delete race.photo
      } else if (op.action === 'describe') {
        check((race.description||'') === op.previous,changed,409)
        race.description = string(op.description,2500)
      } else {
        check(['add','edit','deleteRun'].includes(op.action) && safeId(op.id))
        const old = race.runs.find(r=>r.id===op.id)
        if (op.action !== 'add') check(old && old.revision === op.revision,changed,409)
        if (op.action === 'deleteRun') {
          race.runs.splice(race.runs.indexOf(old),1)
          files.push(entry(runFile(race,old)))
        } else {
          const {minutes,hit} = op
          const name=nameOf(op.name), note=string(op.note,700)
          check(integer(minutes,0,99999) || (old?.minutes===null && minutes===null))
          check(Array.isArray(hit) && hit.length <= race.controls.length &&
            new Set(hit).size === hit.length && hit.every(k=>race.controls.includes(k)),
            'Některá kontrola chybí nebo je zadaná dvakrát.')
          if (op.action === 'add') {
            check(newId(op.id))
            // A retry after a lost response must not create another runner.
            if (old && old.name===name && old.note===note && old.minutes===minutes &&
                JSON.stringify(old.hit)===JSON.stringify(hit)) return []
            check(!old,changed,409)
          }
          check(!race.runs.some(r=>r!==old && r.name.normalize('NFC').toLocaleLowerCase('cs')===name.toLocaleLowerCase('cs')),
            'Jméno už je v tabulce. Uprav původní běh nebo jméno odliš.',409)
          const run = {id:op.id,name,hit,minutes,note,bonus:old?.bonus||0,revision:(old?.revision||0)+1}
          if (old && old.minutes===minutes && old.fixed!=null) run.fixed=old.fixed
          if (old) race.runs[race.runs.indexOf(old)]=run
          else race.runs.push(run)
          files.push(entry(runFile(race,run),run))
        }
      }
    }
  }
  if (race) {
    race.revision++
    const {runs,...meta}=race
    files.push(entry(raceFile(race),meta))
  }
  files.push(entry(file,events))
  check(new TextEncoder().encode(files.at(-1).content).length < 950000,
    'Archiv je příliš velký. Kontaktuj pořadatele.',413)
  return files
}

async function github(env, path, method='GET', body, raw=false) {
  const res = await fetch(repo+path,{
    method, redirect:'manual', cache:'no-store',
    headers:{Accept:raw?'application/vnd.github.raw+json':'application/vnd.github+json',
      'Authorization':'Bearer '+env.GITHUB_TOKEN,'User-Agent':'Behacek-Worker',
      'Content-Type':'application/json','X-GitHub-Api-Version':'2022-11-28'},
    body:body ? JSON.stringify(body) : undefined
  })
  if (method==='PATCH' && [409,422].includes(res.status)) {
    await res.body?.cancel()
    return null
  }
  if (!res.ok) {
    console.error('GitHub',method,path.split('?')[0],res.status)
    throw new Problem(503,'Úložiště je dočasně nedostupné. Zkus to za chvíli.')
  }
  return res.json()
}
async function transact(env, operation) {
  let photoSha=null
  for (let attempt=0;attempt<7;attempt++) {
    const head = await github(env,'/git/ref/heads/'+branch)
    const sha = head.object.sha
    const events = await github(env,'/contents/'+file+'?ref='+sha,'GET',undefined,true)
    if (!operation) return events
    if(operation.action==='photo' && operation.image!==null && !photoSha){
      const race=events.find(e=>e.id===operation.eventId)
      check(race && !race.locked && !race.archive,'Běháček není otevřený.',409)
      check((race.photo||null)===operation.previous,changed,409)
      validatePhoto(operation.image)
      const blob=await github(env,'/git/blobs','POST',{encoding:'base64',content:operation.image})
      check(/^[0-9a-f]{40}$/.test(blob.sha),'Obrázek se nepodařilo uložit.',502)
      photoSha=blob.sha
    }
    const files = mutation(events,operation,photoSha)
    if (!files.length) return events
    const base = await github(env,'/git/commits/'+sha)
    const tree = await github(env,'/git/trees','POST',{base_tree:base.tree.sha,tree:files})
    const commit = await github(env,'/git/commits','POST',{
      message:'Běháček · '+operation.action+' · '+operation.eventId, tree:tree.sha,parents:[sha]})
    // Never force. A concurrent commit requires re-reading and re-validating this operation.
    if (await github(env,'/git/refs/heads/'+branch,'PATCH',{sha:commit.sha,force:false})) return events
    await new Promise(resolve=>setTimeout(resolve,80+Math.random()*180*(attempt+1)))
  }
  throw new Problem(409,'Zapisuje víc účastníků najednou. Zkus to prosím znovu.')
}
async function readOperation(req) {
  check(req.headers.get('content-type')?.split(';')[0]==='application/json' && req.body)
  check(Number(req.headers.get('content-length')||0)<=164000,'Zápis je příliš dlouhý.',413)
  const reader=req.body.getReader(), decoder=new TextDecoder()
  let size=0, data=''
  for (;;) {
    const {value,done}=await reader.read()
    if (done) break
    size+=value.length
    check(size<=164000,'Zápis je příliš dlouhý.',413)
    data+=decoder.decode(value,{stream:true})
  }
  let op
  try { op=JSON.parse(data+decoder.decode()) } catch { throw new Problem(400,'Chybná data.') }
  check(op && typeof op.action==='string' && (op.action==='login'||safeId(op.eventId)))
  check(size<=32768||op.action==='photo','Zápis je příliš dlouhý.',413)
  return op
}
// Only a new run is public. Sign a short-lived organizer session on login.
const enc = new TextEncoder()
const lifetime = 12 * 60 * 60 * 1000
const hex = bytes => Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
const unhex = value => new Uint8Array(value.match(/../g).map(s=>parseInt(s,16)))
async function authorize(req,env,op) {
  const hash=env.ADMIN_PASSWORD_SHA256
  check(typeof hash==='string' && /^[a-f0-9]{64}$/.test(hash),'Přihlášení pořadatele není nastavené.',503)
  const key=await crypto.subtle.importKey('raw',unhex(hash),{name:'HMAC',hash:'SHA-256'},false,['sign','verify'])
  const signed=expires=>enc.encode('behacek:admin:'+expires)
  if(op.action==='login'){
    check(typeof op.password==='string' && op.password.length>0 && op.password.length<=256,'Zadej heslo pořadatele.',401)
    const candidate=await crypto.subtle.digest('SHA-256',enc.encode(op.password))
    const expected=unhex(hash)
    let diff=0
    const actual=new Uint8Array(candidate)
    for(let i=0;i<32;i++)diff|=actual[i]^expected[i]
    check(diff===0,'Heslo není správné. Zkus to znovu.',401)
    const expires=Date.now()+lifetime
    const signature=await crypto.subtle.sign('HMAC',key,signed(expires))
    return {token:expires+'.'+hex(signature),expires}
  }
  const match=/^Bearer (\d{13})\.([a-f0-9]{64})$/.exec(req.headers.get('authorization')||'')
  check(match && Number(match[1])>Date.now() &&
    await crypto.subtle.verify('HMAC',key,unhex(match[2]),signed(match[1])),
    'Pro tuto změnu se přihlas jako pořadatel.',401)
}
export default {
  async fetch(req,env) {
    const origin=env.SITE_ORIGIN||site
    const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers':'Content-Type, Authorization','Access-Control-Max-Age':'3600','Cache-Control':'no-store','Vary':'Origin'}
    try {
      check(new URL(req.url).pathname==='/api','Neznámá adresa.',404)
      if (req.method==='OPTIONS') return new Response(null,{status:204,headers})
      check(['GET','POST'].includes(req.method),'Nepodporovaná metoda.',405)
      const write=req.method==='POST'
      if (write) check(req.headers.get('Origin')===origin,'Neplatný původ zápisu.',403)
      check(env.GITHUB_TOKEN,'Zápis zatím není připojený.',503)
      if (env.LIMITER) {
        const key=req.headers.get('cf-connecting-ip')+':'+req.method
        check((await env.LIMITER.limit({key})).success,'Chvilku vyčkej a zkus to znovu.',429)
      }
      const op=write?await readOperation(req):null
      if(op && op.action!=='add'){
        const session=await authorize(req,env,op)
        if(session)return Response.json(session,{headers})
      }
      const events=await transact(env,op)
      return Response.json(events,{headers})
    } catch (error) {
      const known=error instanceof Problem
      return Response.json({error:known?error.message:'Spojení se nezdařilo. Zkus to znovu.'},
        {status:known?error.status:502,headers})
    }
  }
}
