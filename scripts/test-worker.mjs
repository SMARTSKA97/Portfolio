import assert from 'node:assert/strict'
import worker from '../worker.js'
import {generateKeyPairSync} from 'node:crypto'
const req=new Request('https://example.test/api/visitors')
import {readFileSync} from 'node:fs'
for(const file of ['wrangler.jsonc','wrangler.worker.jsonc']){
 const {vars}=JSON.parse(readFileSync(new URL('../'+file,import.meta.url),'utf8'))
 const missing=await worker.fetch(req,vars,{})
 assert.equal(missing.status,204)
 assert.equal(missing.headers.get('X-Visitor-Config-Error'),'GA_SERVICE_ACCOUNT')
}
const missingDate=await worker.fetch(req,{GA_SERVICE_ACCOUNT:'dummy'}, {})
assert.equal(missingDate.headers.get('X-Visitor-Config-Error'),'GA_START_DATE')
assert.equal((await worker.fetch(new Request(req,{method:'POST'}),{},{})).status,405)
const {privateKey}=generateKeyPairSync('rsa',{modulusLength:2048})
const env={GA_PROPERTY_ID:'123',GA_START_DATE:'2026-01-01',GA_SERVICE_ACCOUNT:JSON.stringify({
 client_email:'analytics@example.test',private_key:privateKey.export({format:'pem',type:'pkcs8'})
})}
let cached
globalThis.caches={default:{match:async()=>cached?.clone(),put:async(_,r)=>{cached=r}}}
const ctx={waitUntil:promise=>promise}
globalThis.fetch=async(url,options)=>{
 if(url==='https://oauth2.googleapis.com/token'){
  assert.equal(options.body.get('assertion').split('.').length,3)
  return Response.json({access_token:'test'})
 }
 assert.equal(url,'https://analyticsdata.googleapis.com/v1beta/properties/123:runReport')
 assert.equal(JSON.parse(options.body).metrics[0].name,'totalUsers')
 return Response.json({rows:[{metricValues:[{value:'37'}]}]})
}
assert.deepEqual(await (await worker.fetch(req,env,ctx)).json(),{total:37,since:env.GA_START_DATE})
globalThis.fetch=async()=>{throw Error('Offline')}
assert.equal((await worker.fetch(req,env,ctx)).status,200)
cached=null
assert.equal((await worker.fetch(req,env,ctx)).status,503)
const drill=new Request(req.url+'?days=7')
assert.equal((await worker.fetch(new Request(req.url+'?days=3'),env,ctx)).status,400)
const row=(value,...counts)=>({dimensionValues:[{value}],metricValues:counts.map(value=>({value:String(value)}))})
globalThis.fetch=async(url,opts)=>{
 if(url.includes('oauth2'))return Response.json({access_token:'test'})
 assert(url.endsWith(':batchRunReports'))
 const {requests}=JSON.parse(opts.body)
 assert.equal(requests.length,5)
 const end=requests[0].dateRanges[0].endDate.replaceAll('-','')
 return Response.json({reports:[
  {rows:[row('',7,9,18)]},{rows:[row(end,3,4,6)]},
  {rows:['/about/','/sensitive'].map((path,i)=>({dimensionValues:[{value:path},{value:end}],metricValues:[{value:String(3+i)},{value:'2'}]}))},{rows:[row('Direct',8)]},{rows:[row('mobile',9)]}
 ]})
}
const detail=await (await worker.fetch(drill,{...env,GA_START_DATE:'2020-01-01'},ctx)).json()
assert.deepEqual(detail.totals,[7,9,18])
assert.equal(detail.series.length,7)
assert.deepEqual(detail.series.at(-1).slice(1),[3,4,6])
assert.deepEqual(detail.pages,[['Other',4],['About',3]])
assert.deepEqual(detail.devices,[['Mobile',9]])
globalThis.caches.default.match=async()=>undefined
const custom=q=>new Request(req.url+'?from=2026-01-01&to=2026-01-02&'+q)
const hourly=await (await worker.fetch(custom('interval=hour'),env,ctx)).json()
assert.equal(hourly.series.length,48)
assert.equal(hourly.series[1][0],'2026-01-01T01')
globalThis.fetch=async url=>url.includes('oauth2')?Response.json({access_token:'test'}):
 Response.json({reports:['private.example','Chrome','Linux','1920x1080','IN'].map(label=>({rows:[row(label,3)]}))})
const audience=await (await worker.fetch(custom('panel=audience'),env,ctx)).json()
assert.deepEqual(audience.map(rows=>rows[0][0]),['Other','Chrome','Linux','1920 px and up','Other'])
console.log('Visitor endpoint tests passed using mocked Google responses')
