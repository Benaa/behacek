import {mockGithub,env,testEvents} from './mock-github.mjs'
import worker from './worker.mjs'
import assert from 'node:assert/strict'
const gh=mockGithub()
const eventId=crypto.randomUUID()
const call=(op,origin=env.SITE_ORIGIN,config=env)=>worker.fetch(new Request(env.SITE_ORIGIN+'/api',
  op?{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({eventId,...op})}:{}),config)
async function post(op,status=200){
  const res=await call(op),data=await res.json()
  assert.equal(res.status,status,data.error||'Unexpected response')
  return data
}
const race=async()=> (await (await call()).json()).find(e=>e.id===eventId)
const create={action:'create',name:'Test',date:'2026-12-17',size:4}
assert.equal((await call(create,'https://example.com')).status,403)
assert.equal((await call(create,env.SITE_ORIGIN,{SITE_ORIGIN:env.SITE_ORIGIN})).status,503)
assert.equal((await call(create,env.SITE_ORIGIN,{...env,LIMITER:{limit:()=>({success:false})}})).status,429)
await post({...create,date:'2026-02-31'},400)
await post({...create,size:301},400)
await post({...create,eventId:'../../main'},400)
await post({...create,name:'A'.repeat(33000)},413)
await post(create)
await post(create)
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
console.log('OK: concurrent branch writes, retries, validation, revisions, locks, descriptions, edits and deletes.')
