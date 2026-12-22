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
  const invalid=[]
  if(!env.GA_SERVICE_ACCOUNT)invalid.push('GA_SERVICE_ACCOUNT')
  if(!/^\d+$/.test(propertyId))invalid.push('GA_PROPERTY_ID')
  if(!/^\d{4}-\d{2}-\d{2}$/.test(env.GA_START_DATE))invalid.push('GA_START_DATE')
  if(invalid.length)return new Response(null,{status:204,headers:{
   'Cache-Control':'no-store','X-Visitor-Config-Error':invalid.join(', ')
  }})
  const days=url.searchParams.get('days')
  const custom=url.searchParams.has('from')
  const audience=url.searchParams.get('panel')==='audience'
  const invalidRange=()=>new Response(null,{status:400})
  if(days!==null&&!['1','7','30','90','180','365'].includes(days))return invalidRange()
  let range=days?period(Number(days),env.GA_START_DATE):null
  if(custom){
   const from=url.searchParams.get('from'),to=url.searchParams.get('to')
   const valid=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().startsWith(d)
   if(!valid(from)||!valid(to)||from>to||to>period(1,'').endDate||Date.parse(to)-Date.parse(from)>=365*86400000)return invalidRange()
   range={startDate:from<env.GA_START_DATE?env.GA_START_DATE:from,endDate:to}
  }
  if(range&&range.startDate>range.endDate)return Response.json({totals:[0,0,0]})
  const hourly=!audience&&range&&url.searchParams.get('interval')==='hour'
  if(hourly&&Date.parse(range.endDate)-Date.parse(range.startDate)>=7*86400000)return invalidRange()
  const cacheKey=new Request(url.origin+'/api/visitors'+(range?'?from='+range.startDate+'&to='+range.endDate+'&panel='+(audience?'audience':hourly?'hourly':'overview'):''))
  const cached=await caches.default.match(cacheKey)
  if(cached)return cached
  try{
   const access=await token(JSON.parse(env.GA_SERVICE_ACCOUNT))
   const query=range?(audience?audienceQuery(range):dashboardQuery(range,hourly)):{dateRanges:[{startDate:env.GA_START_DATE,endDate:'today'}],metrics:[{name:'totalUsers'}]}
   const method=range?'batchRunReports':'runReport'
   const report=await fetch('https://analyticsdata.googleapis.com/v1beta/properties/'+propertyId+':'+method,{
    method:'POST',headers:{Authorization:'Bearer '+access,'Content-Type':'application/json'},
    body:JSON.stringify(query),
    signal:AbortSignal.timeout(5000)
   })
   if(!report.ok)throw Error('Report unavailable')
   const data=await report.json()
   const payload=range?(audience?audienceData(data):dashboardData(data,range,hourly)):{total:count(data.rows?.[0]),since:env.GA_START_DATE}
   const result=Response.json(payload,{headers:{'Cache-Control':'public, max-age=3600'}})
   ctx.waitUntil(caches.default.put(cacheKey,result.clone()))
   return result
  }catch{return new Response(null,{status:503})}
 }
}

function period(days,since){
 const now=new Date(Date.now()+330*60000) // GA4 property timezone is India
 const endDate=now.toISOString().slice(0,10)
 now.setUTCDate(now.getUTCDate()-days+1)
 const start=now.toISOString().slice(0,10)
 return {startDate:start<since?since:start,endDate}
}

function dashboardQuery(range,hourly){
 const bucket=hourly?'dateHour':'date'
 const usage=['totalUsers','sessions','screenPageViews']
 function request(names,dimension){
  const report={dateRanges:[range],metrics:names.map(name=>({name}))}
  if(dimension)report.dimensions=[{name:dimension}]
  return report
 }
 return {requests:[
  request(usage),request(usage,bucket),{...request(['screenPageViews','sessions']),dimensions:[{name:'pagePath'},{name:bucket}],limit:25000},
  request(['sessions'],'sessionDefaultChannelGroup'),request(['sessions'],'deviceCategory')
 ]}
}

function count(row,i=0){
 const value=Number(row?.metricValues?.[i]?.value)
 if(!Number.isSafeInteger(value)||value<0)throw Error('Invalid count')
 return value
}

function dashboardData({reports},range,hourly){
 if(reports?.length!==5)throw Error('Incomplete report')
 const [summary,daily,pages,channels,devices]=reports
 const stats=row=>row?[count(row),count(row,1),count(row,2)]:[0,0,0]
 const byDate=new Map((daily.rows||[]).map(row=>[row.dimensionValues[0].value,stats(row)]))
 const series=[]
 for(let t=Date.parse(range.startDate);t<=Date.parse(range.endDate);t+=86400000){
  const day=new Date(t).toISOString().slice(0,10)
  const hours=day===period(1,'').endDate?new Date(Date.now()+330*60000).getUTCHours()+1:24
  for(let h=0;h<(hourly?hours:1);h++){
   const stamp=hourly?day+'T'+String(h).padStart(2,'0'):day
   series.push([stamp,...(byDate.get(stamp.replace(/[-T]/g,''))||[0,0,0])])
  }
 }
 function groups(report,labels){
  const totals=new Map()
  for(const row of report.rows||[]){
   const key=row.dimensionValues[0].value.replace(/\/$/,'')||'/'
   const label=labels.get(key)||'Other'
   totals.set(label,(totals.get(label)||0)+count(row))
  }
  return [...totals].sort((a,b)=>b[1]-a[1])
 }
 const sections=new Map([['/','Home'],['/about','About'],['/projects','Projects'],['/experience','Experience'],
  ['/homelab','Homelab'],['/beyond-code','Beyond code'],['/certifications','Certifications'],['/education','Education'],
  ['/writing','Writing'],['/contact','Contact'],['/uses','Tools'],['/resume','Résumé']])
 for(const slug of ['chronora','cubetrainer','cyclinganalyser','daily-deploy','developerintelligence','financial-planner','groupcart','healthos','homelab','lifeos','mdviewer','ultra-yatra','zenigma','work/e-invoice','work/ifms-billing','work/module-management','work/user-management','work/wbjit']){
  sections.set('/projects/'+slug,slug.split('/').pop().replaceAll('-',' '))
 }
 sections.set('/changelog','Changelog')
 const sources=['Direct','Organic Search','Organic Social','Referral','Email','Paid Search','Organic Video','Paid Social']
 const paths=new Map()
 for(const row of pages.rows||[]){
  let [path,day]=row.dimensionValues.map(d=>d.value)
  path=path.replace(/\/$/,'')||'/'
  if(!sections.has(path))path=path.startsWith('/projects/')?'/projects/*':'Other'
  if(!paths.has(path))paths.set(path,{path,title:sections.get(path)||(path==='Other'?'Other':'Project details'),views:0,sessions:0,trend:{}})
  const item=paths.get(path)
  item.views+=count(row)
  item.sessions+=count(row,1)
  item.trend[day]=(item.trend[day]||0)+count(row)
 }
 return {...range,paths:[...paths.values()].sort((a,b)=>b.views-a.views),totals:stats(summary.rows?.[0]),series,pages:groups(pages,sections),
  channels:groups(channels,new Map(sources.map(x=>[x,x]))),
  devices:groups(devices,new Map([['desktop','Desktop'],['mobile','Mobile'],['tablet','Tablet']]))}
}

const audienceFields=['sessionSource','browser','operatingSystem','screenResolution','countryId']
function audienceQuery(range){
 return {requests:audienceFields.map(name=>({
  dateRanges:[range],dimensions:[{name}],metrics:[{name:'sessions'}]
 }))}
}
function audienceData({reports}){
 if(reports?.length!==5)throw Error('Incomplete report')
 const trustedSources=['google','bing','duckduckgo','linkedin.com','github.com','facebook.com','instagram.com','reddit.com','t.co','chatgpt.com','(direct)','(not set)','newsletter','email']
 const regions=new Intl.DisplayNames('en',{type:'region'})
 function label(i,value){
  if(i===0)return trustedSources.includes(value.toLowerCase())?value.toLowerCase():'Other'
  if(i===3){
   if(!/^\d+x\d+$/.test(value))return 'Unknown'
   const w=Number(value.split('x')[0])
   return w<480?'Under 480 px':w<768?'480–767 px':w<1200?'768–1199 px':w<1920?'1200–1919 px':'1920 px and up'
  }
  if(i===4)return /^[A-Z]{2}$/.test(value)?regions.of(value):'Other'
  return /^[a-zA-Z0-9 .()+_-]{1,32}$/.test(value)?value:'Other'
 }
 return reports.map((report,i)=>{
  const totals=new Map()
  for(const row of report.rows||[]){
   const n=count(row)
   const key=i===4&&n<5?'Other':label(i,row.dimensionValues[0].value)
   totals.set(key,(totals.get(key)||0)+n)
  }
  return [...totals].sort((a,b)=>b[1]-a[1])
 })
}
