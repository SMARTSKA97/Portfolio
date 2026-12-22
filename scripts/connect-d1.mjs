import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const cli='node_modules/wrangler/bin/wrangler.js'
const run=(...args)=>execFileSync(process.execPath,[cli,...args],{encoding:'utf8',stdio:['inherit','pipe','inherit']})
const name='portfolio-traffic'
const list=()=>JSON.parse(run('d1','list','--json')).find(db=>db.name===name)
const files=['wrangler.jsonc','wrangler.worker.jsonc']
const linked=files.flatMap(file=>JSON.parse(readFileSync(file,'utf8')).d1_databases||[])
 .filter(item=>item.binding==='TRAFFIC')
let db=list()
if(linked.some(item=>!db?.uuid||db.uuid!==item.database_id)){
 throw Error('Existing TRAFFIC database not found in this account. Check your Cloudflare account and database ID. No database was created or replaced.')
}
if(!db){
 console.log(run('d1','create',name,'--update-config=false'))
 db=list()
}
if(!db?.uuid)throw Error('Database ID unavailable')
console.log(run('d1','execute',name,'--remote','--file=migrations/0001_traffic.sql','--yes'))
for(const file of files){
 const config=JSON.parse(readFileSync(file,'utf8'))
 const other=(config.d1_databases||[]).filter(item=>item.binding!=='TRAFFIC')
 config.d1_databases=[...other,{binding:'TRAFFIC',database_name:name,database_id:db.uuid}]
 writeFileSync(file,JSON.stringify(config,null,2)+'\n')
}
console.log('TRAFFIC configured. Commit both Wrangler files and deploy.')
