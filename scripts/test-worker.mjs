import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import worker from '../worker.js'
import {attribution} from '../src/attribution.js'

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
assert.equal((await get('?summary=today')).views,3)
assert.deepEqual(data.audience[0],[['Google',2]])
assert.equal((await send(new Request(endpoint+'?summary=today'))).headers.get('cache-control'),'no-store')
await visit({'x-portfolio':'active'})
await visit({'x-portfolio':'click','x-label':'GitHub'})
await visit({'x-portfolio':'certificate','x-label':'angular-basic'})
await visit({'x-portfolio':'engagement','x-seconds':'39','x-sample':'1','x-session-sample':'1'})
assert.equal((await visit({'x-portfolio':'click','x-label':'private'})).status,400)
const updated=await get('?days=1')
assert.equal(updated.insights.seconds,39)
assert.equal(updated.insights.sessionSeconds,39)
assert.equal(updated.paths.find(p=>p.path==='/').seconds,39)
await visit({'x-portfolio':'engagement','x-seconds':'21','x-sample':'1','x-page':'/contact'})
const timing=(await get('?days=1')).insights
assert.equal(timing.seconds,30)
assert.equal(timing.sessionSeconds,60)
assert.equal(updated.insights.certificates[0][1],1)
assert.equal(updated.insights.clicks[0][0],'GitHub')
assert.equal((await get('?summary=today')).active,1)
assert.equal(updated.totals[2],3)
const lifetime=async()=> (await get('?summary=today')).lifetime
assert.deepEqual(await lifetime(),{visits:1,sessions:2,views:3})
// Simulate a legacy database with hourly records from a prior day.
sql.exec("DELETE FROM traffic WHERE kind='lifetime'; UPDATE traffic SET hour='2020-01-01T10' WHERE kind='page'")
assert.equal((await get('?summary=today')).total,0)
assert.deepEqual(await lifetime(),{visits:1,sessions:2,views:3})
await visit()
sql.exec(readFileSync('migrations/0001_traffic.sql','utf8'))
await visit({'x-first':'0','x-session':'1'})
assert.deepEqual(await lifetime(),{visits:2,sessions:4,views:5})
assert.equal((await get('?summary=today')).total,1)
assert.equal((await get('')).total,2)
const tags=attribution(new URL(origin+'/?utm_source=linkedin&utm_medium=social&utm_campaign=portfolio_launch'),'https://google.com/')
assert.equal(tags.source,'LinkedIn')
assert.equal(attribution(new URL(origin),'https://www.linkedin.com/feed/').source,'LinkedIn')
assert.equal(attribution(new URL(origin+'/?utm_campaign=private-address'),'').campaign,'other')
const tagged={'x-source':tags.source,'x-medium':tags.medium,'x-campaign':tags.campaign,'x-referrer':'linkedin.com','x-page':'/homelab'}
await visit(tagged)
await visit({...tagged,'x-session':'0','x-first':'0'})
await visit({...tagged,'x-portfolio':'click','x-label':'Resume PDF'})
await visit({...tagged,'x-portfolio':'engagement','x-seconds':'42','x-sample':'1'})
const traffic=await get('?days=1')
for(const [i,label] of [[0,'LinkedIn'],[5,'social'],[6,'portfolio_launch'],[7,'linkedin.com'],[8,'/homelab']]){
 assert.equal(new Map(traffic.audience[i]).get(label),1)
}
assert.equal(new Map(traffic.insights.sourceClicks).get('LinkedIn · Resume PDF'),1)
assert.equal(new Map(traffic.insights.sourceTime).get('LinkedIn'),42)
for(const [index,path] of ['/projects/healthos','/resume','/contact'].entries()){
 await visit({'x-page':path,'x-stage':String(index+1),'x-session':'0','x-first':'0'})
}
const journey=(await get('?days=1')).insights.journey
assert.equal(journey.project,1)
assert.equal(journey.resume,1)
assert.equal(journey.contact,1)
const feedbackURL=origin+'/api/feedback'
const inbox={
 prepare(query){
  const bind=(...args)=>({bind,run:()=>({meta:sql.prepare(query).run(...args)})})
  return bind()
 },
 batch:queries=>queries.map(q=>q.run())
}
const submit=(changes={},sender=origin)=>{
 const body=JSON.stringify({message:'Private test',topic:'Question',rating:4,page:'/homelab',...changes})
 return send(new Request(feedbackURL,{method:'POST',body,headers:{origin:sender,'content-type':'application/json','content-length':String(Buffer.byteLength(body))}}),{TRAFFIC:inbox})
}
assert.equal((await send(new Request(feedbackURL))).status,405)
assert.equal((await submit({},'https://other.test')).status,403)
assert.equal((await submit({message:' '})).status,400)
assert.equal((await submit({rating:8})).status,400)
assert.equal((await submit({page:'/private?q=test'})).status,400)
assert.equal((await submit({website:'bot'})).status,204)
assert.equal((await submit()).status,201)
assert.equal((await submit({rating:0})).status,201)
assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM feedback').get().n,2)
assert.equal(sql.prepare('SELECT rating FROM feedback WHERE id=2').get().rating,null)
assert(!JSON.stringify(await get('?days=7')).includes('Private test'))
const {SignJWT,generateKeyPair,exportJWK}=await import('jose')
const {publicKey,privateKey}=await generateKeyPair('RS256')
const jwk=await exportJWK(publicKey)
const originalFetch=globalThis.fetch
globalThis.fetch=async()=>Response.json({keys:[{...jwk,kid:'test'}]})
const config={TRAFFIC:db,ACCESS_TEAM:'test',ACCESS_AUD:'dashboard',OWNER_EMAIL:'owner@example.com'}
const sign=email=>new SignJWT({email}).setProtectedHeader({alg:'RS256',kid:'test'}).setIssuer('https://test.cloudflareaccess.com').setAudience('dashboard').setExpirationTime('5m').sign(privateKey)
const ownerRequest=(token,action={})=>send(new Request(origin+'/api/owner',{method:'POST',headers:{origin,'Cf-Access-Jwt-Assertion':token},body:JSON.stringify({filter:'all',offset:0,...action})}),config)
assert.equal((await ownerRequest('')).status,403)
assert.equal((await ownerRequest(await sign('other@example.com'))).status,403)
const jwt=await sign(config.OWNER_EMAIL)
assert.equal((await (await ownerRequest(jwt)).json()).rows.length,2)
for(const status of ['reviewed','resolved','new']){
 const response=await ownerRequest(jwt,{id:2,status})
 assert.equal((await response.json()).rows[0].status,status)
}
globalThis.fetch=originalFetch
const {milestones,unlockDates}=await import('../src/view-milestones.js')
assert.equal(milestones(99).next,100)
assert.equal(milestones(100).next,250)
assert.equal(milestones(200000).next,300000)
const archive=await get('?summary=milestones')
assert.equal(archive.reduce((sum,row)=>sum+row.views,0),(await lifetime()).views)
assert.deepEqual(unlockDates([{day:'a',views:20},{day:'b',views:30}],[10,25,50],50),['a','b','b'])
assert.deepEqual(unlockDates([{day:'a',views:20}],[10],30),[])
sql.close()
console.log('First-party analytics SQLite tests passed')
