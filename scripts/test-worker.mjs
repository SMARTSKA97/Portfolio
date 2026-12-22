import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import worker from '../worker.js'

const sql=new DatabaseSync(':memory:')
sql.exec(readFileSync('migrations/0001_traffic.sql','utf8'))
const db={
 prepare(text){
  const statement=sql.prepare(text)
  function bind(...args){
   return {bind,first:()=>statement.get(...args),all:()=>({results:statement.all(...args)}),run:()=>statement.run(...args)}
  }
  return bind()
 },
 batch:items=>items.map(q=>q.run())
}
const origin='https://portfolio.test'
const endpoint=origin+'/api/visitors'
globalThis.caches={default:{match:async()=>undefined,put:async()=>{}}}
const send=(request,env={TRAFFIC:db})=>worker.fetch(request,env,{waitUntil:()=>{}})
const get=async query=>(await send(new Request(endpoint+query))).json()
const visit=(headers={})=>send(new Request(endpoint,{method:'POST',headers:{
 origin,'user-agent':'Chrome','x-portfolio':'view','x-page':'/','x-session':'1','x-first':'1','x-source':'Google',...headers
}}))
assert.equal((await send(new Request(endpoint),{})).status,503)
assert.equal((await visit({origin:'https://other.test'})).status,403)
assert.equal((await visit({'x-page':'/private?x=1'})).status,400)
await visit({'sec-gpc':'1'})
await visit({'user-agent':'ExampleBot'})
assert.equal((await get('')).views,0)
await visit()
await visit({'x-first':'0','x-session':'0'})
await visit({'x-first':'0','x-page':'/projects'})
const data=await get('?days=7')
assert.deepEqual(data.totals,[1,2,3])
assert.equal(data.paths[0].views,2)
assert.deepEqual(data.channels,[['Search',2]])
assert.equal((await get('?days=1&interval=hour')).series.at(-1)[3],3)
assert.deepEqual((await get('?days=7&panel=audience'))[0],[['Google',2]])
assert.equal((await send(new Request(endpoint+'?days=365&interval=hour'))).status,400)
assert.equal((await get('')).total,1)
sql.close()
console.log('First-party analytics SQLite tests passed')
