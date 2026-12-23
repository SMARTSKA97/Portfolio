import {neon} from '@neondatabase/serverless'

// Only internal statement templates pass through here. Values stay bound separately.
export function postgres(text){
 let i=0
 return text.replace(/\b(traffic|feedback)\b/g,'portfolio.$1')
  .replace(/\?/g,()=>'$'+(++i))
  .replace(/\bcreated_at(?= AS utc|,message)/g,`to_char(created_at,'YYYY-MM-DD HH24:MI:SS') AS created_at`)
  .replace('AS created_at AS utc','AS utc')
  .replace("SUM(status='new')","COUNT(*) FILTER (WHERE status='new')")
}
const counts=new Set(['hits','browsers','starts','n','samples','views','visits','sessions','total','visitors','responses','unread','average_rating'])
function result({rows,rowCount}){
 for(const row of rows)for(const key of Object.keys(row)){
  if(counts.has(key)&&row[key]!=null)row[key]=Number(row[key])
 }
 return {results:rows,meta:{changes:rowCount}}
}
export function database(sql){
 function prepare(text){
  const query=postgres(text)
  function bind(...params){
   const execute=()=>sql.query(query,params,{fullResults:true})
   const all=async()=>result(await execute())
   return {bind,execute,all,run:all,first:async()=>(await all()).results[0]}
  }
  return bind()
 }
 return {postgres:true,prepare,batch:async items=>(await sql.transaction(items.map(s=>s.execute()),{fullResults:true})).map(result)}
}
export function portfolioDb(url){
 const target=new URL(url)
 if(target.pathname!=='/analyticsdb'||target.username!=='portfolio_app')throw Error('Expected portfolio_app on analyticsdb')
 return database(neon(url))
}
