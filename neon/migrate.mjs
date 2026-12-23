import {neon} from '@neondatabase/serverless'
import {execFileSync} from 'node:child_process'
import {importStatements} from './import.mjs'

function read(query){
 const out=execFileSync(process.execPath,['node_modules/wrangler/bin/wrangler.js','d1','execute','TRAFFIC','--remote','--json','--command',query],{encoding:'utf8',maxBuffer:16*1024*1024})
 const [result]=JSON.parse(out)
 if(!result?.success||!Array.isArray(result.results))throw Error('D1 read failed')
 return result.results
}
async function main(){
 const apply=process.argv.includes('--apply')
 const url=new URL(apply?process.env.NEON_ADMIN_URL:process.env.NEON_DATABASE_URL)
 delete process.env.NEON_ADMIN_URL
 delete process.env.NEON_DATABASE_URL
 if(url.pathname!=='/analyticsdb'||(apply?url.username==='portfolio_app':url.username!=='portfolio_app'))throw Error('Check migration role')
 const sql=neon(url.href)
 const traffic=read('SELECT hour,kind,label,hits,starts,browsers FROM traffic ORDER BY kind,hour,label')
 const feedback=read("SELECT name FROM sqlite_master WHERE type='table' AND name='feedback'").length?
  read('SELECT id,created_at,page,topic,rating,message,status FROM feedback ORDER BY id'):[]
 if(!traffic.length||traffic.some(r=>![r.hits,r.starts,r.browsers].every(Number.isSafeInteger)))throw Error('Invalid counters')
 const [{counters,messages}]=await sql.query('SELECT count(*)::int AS counters,(SELECT count(*)::int FROM portfolio.feedback) AS messages FROM portfolio.traffic')
 console.log('Source rows',traffic.length,feedback.length,'Target rows',counters,messages)
 if(!apply){
  if(counters||messages)throw Error('Nonempty destination')
  console.log('Dry run passed. Destination empty. No rows written.')
  return
 }
 if(counters||messages||process.env.ANALYTICS_PAUSED!=='1')throw Error('Check pause and empty destination')
 const queries=importStatements(traffic,feedback)
 if(Buffer.byteLength(JSON.stringify(queries))>8_000_000)throw Error('Snapshot too large')
 const [verified]=(await sql.transaction(queries.map(([text,args])=>sql.query(text,args||[])))).at(-1)
 if(verified.counters!==traffic.length||verified.messages!==feedback.length)throw Error('Check counts')
 console.log('Import complete. Counts verified. D1 unchanged.')
}
main().catch(e=>{
 console.error('Migration stopped. Check database URL and role, D1 login, pause, destination, snapshot size and row counts.',e.code||e.name)
 process.exitCode=1
})
