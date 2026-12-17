import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import worker from './worker.mjs'
import {createServer} from 'node:http'
import {createHash} from 'node:crypto'

export const env={GITHUB_TOKEN:'simulated',SITE_ORIGIN:'http://127.0.0.1:8767'}
export const testEvents=existsSync('seed/index.json') ? JSON.parse(readFileSync('seed/index.json','utf8')) : []
export function mockGithub(){
  let seq=0, head='start',conflicts=0
  const files={'index.json':JSON.stringify(testEvents)},blobs=new Map()
  for(const {runs,...e} of testEvents){
    const dir='events/'+e.id+'/'
    files[dir+'event.json']=JSON.stringify(e)
    for (const r of runs)files[dir+'runs/'+r.id+'.json']=JSON.stringify(r)
  }
  const commits={start:{tree:{sha:'t0'}}},trees={t0:files}
  const repo='https://api.github.com/repos/Benaa/behacek/'
  globalThis.fetch=async (url,opt)=>{
    assert.ok(url.startsWith(repo))
    assert.equal(opt.redirect,'manual')
    assert.equal(opt.headers.Authorization,'Bearer simulated')
    const path=url.slice(repo.length),data=opt.body?JSON.parse(opt.body):null
    if(path==='git/ref/heads/results')return Response.json({object:{sha:head}})
    if(path.startsWith('contents/index.json?ref=')){
      assert.equal(opt.headers.Accept,'application/vnd.github.raw+json')
      return new Response(trees[commits[path.split('=')[1]].tree.sha]['index.json'])
    }
    if(path.startsWith('git/commits/'))return Response.json(commits[path.split('/').pop()])
    if(path==='git/blobs'){
      const bytes=Buffer.from(data.content,'base64')
      const sha=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')
      blobs.set(sha,bytes)
      return Response.json({sha})
    }
    if(path==='git/trees'){
      const sha='t'+ ++seq, next=trees[sha]={...trees[data.base_tree]}
      for(const row of data.tree){
        assert.ok(/^index\.json$|^events\/[a-z0-9-]+\/((event|runs\/[a-z0-9-]+)\.json|[a-f0-9]{40}\.jpg)$/.test(row.path))
        if(row.sha===null){assert.ok(row.path in next);delete next[row.path]}
        else next[row.path]=row.sha?blobs.get(row.sha):row.content
      }
      return Response.json({sha})
    }
    if(path==='git/commits'){
      const sha='c'+ ++seq
      commits[sha]={tree:{sha:data.tree},parent:data.parents[0]}
      return Response.json({sha})
    }
    if(path==='git/refs/heads/results'){
      assert.equal(opt.method,'PATCH')
      assert.equal(data.force,false)
      if(commits[data.sha].parent!==head){
        conflicts++
        return Response.json({}, {status:conflicts%2?422:409})
      }
      head=data.sha
      return Response.json({ok:true})
    }
    throw new Error('Unexpected request')
  }
  return {files:()=>trees[commits[head].tree.sha], conflicts:()=>conflicts}
}
if(process.argv.includes('--serve')){
  const password=process.env.MOCK_PASSWORD||crypto.randomUUID()
  env.ADMIN_PASSWORD_SHA256=createHash('sha256').update(password).digest('hex')
  if(!process.env.MOCK_PASSWORD)console.log('Heslo jen pro místní simulaci:',password)
  const gh=mockGithub()
  const html=readFileSync('docs/index.html','utf8').replace(
    /<script id="behacek-config">[\s\S]*?<\/script>/,
    "<script>window.BEHACEK_API='/api'</script>")
  assert.ok(html.includes("window.BEHACEK_API='/api'")&&!html.includes('.workers.dev/api'))
  createServer(async(req,res)=>{
    const path=req.url.split('?')[0]
    if(path==='/api'){
      const chunks=[]
      for await(const part of req)chunks.push(part)
      const request=new Request(env.SITE_ORIGIN+'/api',{method:req.method,headers:req.headers,
        body:chunks.length?Buffer.concat(chunks):undefined})
      const reply=await worker.fetch(request,env)
      res.writeHead(reply.status,Object.fromEntries(reply.headers))
      res.end(await reply.text())
    }else if(/^\/events\/[a-z0-9-]+\/[a-f0-9]{40}\.jpg$/.test(path)&&gh.files()[path.slice(1)]){
      res.setHeader('content-type','image/jpeg')
      res.end(gh.files()[path.slice(1)])
    }else if(path==='/behacek-qr.pdf'){
      res.setHeader('content-type','application/pdf')
      res.end(readFileSync('docs/behacek-qr.pdf'))
    }else if(path==='/'){
      res.setHeader('content-type','text/html; charset=utf-8')
      res.end(html)
    }else{res.writeHead(404);res.end()}
  }).listen(8767,'127.0.0.1',()=>console.log('Simulace na '+env.SITE_ORIGIN))
}
