import {mockGithub,env,testEvents} from './mock-github.mjs'
import worker from './worker.mjs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const gh=mockGithub()
const eventId=crypto.randomUUID()
const password=crypto.randomUUID()
env.ADMIN_PASSWORD_SHA256=createHash('sha256').update(password).digest('hex')
let session
const call=(op,origin=env.SITE_ORIGIN,config=env,token=op?.action==='add'?null:session)=>worker.fetch(new Request(env.SITE_ORIGIN+'/api',
  op?{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},
    body:JSON.stringify(op.action==='login'?op:{eventId,...op})}:{}),config)
async function post(op,status=200){
  const res=await call(op),data=await res.json()
  assert.equal(res.status,status,data.error||'Unexpected response')
  return data
}
const race=async()=> (await (await call()).json()).find(e=>e.id===eventId)
const create={action:'create',name:'Test',date:'2026-12-17',size:4}
assert.equal((await call()).status,200)
for(const action of ['create','edit','deleteRun','photo','describe','lock','deleteEvent','other']){
  assert.equal((await call({...create,action})).status,401)
}
assert.equal((await call(create,env.SITE_ORIGIN,{...env,ADMIN_PASSWORD_SHA256:undefined})).status,503)
await post({action:'login',password:'incorrect'},401)
const started=Date.now()
const login=await post({action:'login',password})
assert.ok(login.expires>=started+43200000 && login.expires<=Date.now()+43200000)
session=login.token
assert.equal((await call(create,env.SITE_ORIGIN,env,session.replace(/^\d+/,String(login.expires+100000)))).status,401)
assert.equal((await call(create,env.SITE_ORIGIN,{...env,ADMIN_PASSWORD_SHA256:'0'.repeat(64)})).status,401)
const now=Date.now
try{
  Date.now=()=>login.expires-1
  assert.equal((await call({...create,date:'invalid'})).status,400)
  Date.now=()=>login.expires
  assert.equal((await call(create)).status,401)
}finally{Date.now=now}
assert.equal((await call(create,'https://example.com')).status,403)
assert.equal((await call(create,env.SITE_ORIGIN,{SITE_ORIGIN:env.SITE_ORIGIN})).status,503)
assert.equal((await call(create,env.SITE_ORIGIN,{...env,LIMITER:{limit:()=>({success:false})}})).status,429)
await post({...create,date:'2026-02-31'},400)
await post({...create,size:301},400)
await post({...create,eventId:'../../main'},400)
await post({...create,name:'A'.repeat(33000)},413)
await post(create)
await post(create)
assert.equal((await call({action:'deleteEvent',revision:1},env.SITE_ORIGIN,env,null)).status,401)
const run=name=>({action:'add',id:crypto.randomUUID(),hit:[1,3],minutes:2,name,note:'',bonus:100,fixed:-200})
const a=run('Alfa'),b=run('Beta'),c=run('C')
await Promise.all([post(a),post(b),post(c)])
assert.ok(gh.conflicts()>=2)
await post(a)
assert.equal((await race()).runs.length,3)
for(const r of (await race()).runs){
  assert.equal(r.bonus,0)
  assert.equal(r.fixed,undefined)
  assert.deepEqual(JSON.parse(gh.files()['events/'+eventId+'/runs/'+r.id+'.json']),r)
}
await post(run('ALFA'),409)
await post({...run('x'),hit:[1,1]},400)
await post({...run('x'),hit:[5]},400)
await post({...run('x'),minutes:null},400)
await post({...run('x'),minutes:-1},400)
const edit={...a,action:'edit',hit:[3],revision:1}
await post(edit)
await post({...edit,hit:[4]},409)
await post({action:'deleteRun',id:a.id,revision:1},409)
await post({action:'describe',description:'Mapa https://mapy.cz',previous:''})
await post({action:'describe',description:'Přepis',previous:''},409)
await post({action:'photo',previous:null,image:'bm90anBlZw=='},400)
await post({action:'photo',previous:'stale',image:null},409)
await post({action:'deleteEvent',revision:1},409)
const lock={action:'lock',locked:true,revision:(await race()).revision}
await post(lock)
await post({action:'photo',previous:null,image:null},409)
await post(run('Další'),409)
await post({...edit,revision:2},409)
await post({action:'deleteRun',id:a.id,revision:2},409)
await post({action:'lock',locked:false,revision:(await race()).revision})
await post({action:'deleteRun',id:a.id,revision:2})
assert.equal((await race()).runs.length,2)
assert.ok(!gh.files()['events/'+eventId+'/runs/'+a.id+'.json'])
await post({action:'deleteEvent',revision:(await race()).revision})
assert.equal(await race(),undefined)
assert.ok(!Object.keys(gh.files()).some(path=>path.includes(eventId)))
assert.deepEqual(JSON.parse(gh.files()['index.json']),testEvents)
if(testEvents.length){
  const first=testEvents[0],r=first.runs.find(r=>r.fixed>0)
  await post({action:'lock',eventId:first.id,locked:false,revision:first.revision})
  const after=await post({...r,action:'edit',eventId:first.id,hit:[],note:'OK'})
  assert.equal(after[0].runs.find(row=>row.id===r.id).fixed,r.fixed)
}
console.log('OK: public read/add, organizer login, session expiry, password rotation, branch writes, validation and locks.')
