import {execFileSync} from 'node:child_process'
const [action='new',id]=process.argv.slice(2)
const columns='id,created_at AS utc,page,topic,rating,message,status'
let sql
if(action==='new'||action==='all'){
 sql='SELECT '+columns+' FROM feedback '+(action==='new'?"WHERE status='new' ":'')+'ORDER BY id DESC LIMIT 50'
}else if(action==='summary'){
 sql="SELECT page,COUNT(*) AS responses,ROUND(AVG(rating),1) AS average_rating,SUM(status='new') AS unread FROM feedback GROUP BY page ORDER BY responses DESC"
}else if(['reviewed','resolved','reopen'].includes(action)&&/^[1-9][0-9]*$/.test(id)){
 sql="UPDATE feedback SET status='"+(action==='reopen'?'new':action)+"' WHERE id="+id
}else throw Error('Use new, all, summary, reviewed ID, resolved ID or reopen ID.')
let response
if(process.env.ANALYTICS_DB==='neon'){
 const {portfolioDb}=await import('./neon.js')
 response=await portfolioDb(process.env.NEON_DATABASE_URL).prepare(sql).run()
}else{
if(process.env.ANALYTICS_DB&&process.env.ANALYTICS_DB!=='d1')throw Error('Invalid database selection')
const result=execFileSync(process.execPath,['node_modules/wrangler/bin/wrangler.js','d1','execute','TRAFFIC','--remote','--json','--command',sql],{encoding:'utf8'})
response=JSON.parse(result)[0]
if(!response.success)throw Error('Feedback query failed')
}
if(action==='summary')console.table(response.results)
else if(action==='all'||action==='new'){
 if(!response.results.length)console.log('No matching feedback.')
 for(const entry of response.results){
  console.log('#'+entry.id,entry.utc+' UTC',entry.page,entry.topic,entry.rating?entry.rating+'/5':'Unrated',entry.status)
  console.log(JSON.stringify(entry.message)+'\n')
 }
}else console.log('Feedback rows updated:',response.meta.changes)
