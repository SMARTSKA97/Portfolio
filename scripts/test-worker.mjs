import assert from 'node:assert/strict'
import worker from '../worker.js'
import {generateKeyPairSync} from 'node:crypto'
const req=new Request('https://example.test/api/visitors')
assert.equal((await worker.fetch(req,{},{})).status,204)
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
console.log('Visitor endpoint tests passed using mocked Google responses')
