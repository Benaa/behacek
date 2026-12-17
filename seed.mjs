// One-time import only. Never read or overwrite live results from a browser preview.
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs'
const events=JSON.parse(readFileSync('data.js','utf8').trim().slice('const initial = '.length,-1))
function write(path,data) {
  mkdirSync(path.slice(0,path.lastIndexOf('/')),{recursive:true})
  writeFileSync(path,JSON.stringify(data,null,2)+'\n')
}
for (const e of events) {
  e.revision=1
  e.locked=true
  const {runs,...meta}=e
  const dir='seed/events/'+e.id+'/'
  write(dir+'event.json',meta)
  for(const [i,r] of runs.entries()){
    r.id='excel-'+(i+1)
    r.revision=1
    write(dir+'runs/'+r.id+'.json',r)
  }
}
write('seed/index.json',events)
