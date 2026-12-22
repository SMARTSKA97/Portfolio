const encode = bytes => btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
const part = obj => encode(new TextEncoder().encode(JSON.stringify(obj)))
const tokenUrl='https://oauth2.googleapis.com/token'
async function token(account){
 const now=Math.floor(Date.now()/1000)
 const claim=part({alg:'RS256',typ:'JWT'})+'.'+part({
  iss:account.client_email,scope:'https://www.googleapis.com/auth/analytics.readonly',
  aud:tokenUrl,iat:now,exp:now+600
 })
 const der=Uint8Array.from(atob(account.private_key.replace(/-----[^-]+-----|\s/g,'')),ch=>ch.charCodeAt(0))
 const key=await crypto.subtle.importKey('pkcs8',der,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign'])
 const signature=await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key,new TextEncoder().encode(claim))
 const response=await fetch(tokenUrl,{method:'POST',body:new URLSearchParams({
  grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion:claim+'.'+encode(new Uint8Array(signature))
 }),signal:AbortSignal.timeout(5000)})
 if(!response.ok)throw Error('Token unavailable')
 return (await response.json()).access_token
}
export default {
 async fetch(request,env,ctx){
  const url=new URL(request.url)
  if(url.pathname!=='/api/visitors')return env.ASSETS.fetch(request)
  if(request.method!=='GET')return new Response(null,{status:405})
  const propertyId=env.GA_PROPERTY_ID ?? '509355173'
  if(!env.GA_SERVICE_ACCOUNT||!/^\d+$/.test(propertyId)||!/^\d{4}-\d{2}-\d{2}$/.test(env.GA_START_DATE))return new Response(null,{status:204})
  const cacheKey=new Request(url.origin+'/api/visitors')
  const cached=await caches.default.match(cacheKey)
  if(cached)return cached
  try{
   const access=await token(JSON.parse(env.GA_SERVICE_ACCOUNT))
   const report=await fetch('https://analyticsdata.googleapis.com/v1beta/properties/'+propertyId+':runReport',{
    method:'POST',headers:{Authorization:'Bearer '+access,'Content-Type':'application/json'},
    body:JSON.stringify({dateRanges:[{startDate:env.GA_START_DATE,endDate:'today'}],metrics:[{name:'totalUsers'}]}),
    signal:AbortSignal.timeout(5000)
   })
   if(!report.ok)throw Error('Report unavailable')
   const total=Number((await report.json()).rows?.[0]?.metricValues?.[0]?.value)
   if(!Number.isSafeInteger(total)||total<0)throw Error('No data')
   const result=Response.json({total,since:env.GA_START_DATE},{headers:{'Cache-Control':'public, max-age=3600'}})
   ctx.waitUntil(caches.default.put(cacheKey,result.clone()))
   return result
  }catch{return new Response(null,{status:503})}
 }
}
