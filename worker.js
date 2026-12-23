import {portfolioDb} from './scripts/neon.js'
import {receiveFeedback} from './scripts/receive-feedback.js'
import {campaigns,media,hosts,sources,channelFor} from './src/attribution.js'
import {certificates} from './scripts/traffic-labels.js'
const sections=new Map([['/','Home'],['/about','About'],['/projects','Projects'],['/experience','Experience'],
  ['/homelab','Homelab'],['/beyond-code','Beyond code'],['/certifications','Certifications'],['/education','Education'],
  ['/writing','Writing'],['/contact','Contact'],['/uses','Tools'],['/resume','Résumé']])
 for(const slug of ['chronora','cubetrainer','cyclinganalyser','daily-deploy','developerintelligence','financial-planner','groupcart','healthos','homelab','lifeos','mdviewer','ultra-yatra','zenigma','work/e-invoice','work/ifms-billing','work/module-management','work/user-management','work/wbjit']){
  sections.set('/projects/'+slug,slug.split('/').pop().replaceAll('-',' '))
 }
 sections.set('/changelog','Changelog')
 sections.set('/privacy','Privacy')
 sections.set('/recruiter','Recruiter overview')
 sections.set('/colophon','Behind the portfolio')
 sections.set('/now','Now')
function period(days,since){
 const now=new Date(Date.now()+330*60000) // Reporting day starts at midnight in Kolkata
 const endDate=now.toISOString().slice(0,10)
 now.setUTCDate(now.getUTCDate()-days+1)
 const start=now.toISOString().slice(0,10)
 return {startDate:start<since?since:start,endDate}
}


const fields=['channel','device','source','browser','system','width','country','medium','campaign','referrer','landing']
const ok=()=>new Response(null,{status:204})
const fail=status=>new Response(null,{status,headers:{'Cache-Control':'no-store'}})
function dimensions(request,ua){
 const ref=request.headers.get('x-source')
 const source=sources.includes(ref)?ref:'Direct'
 const channel=channelFor(source)
 const allowed=(header,list)=>list.includes(request.headers.get(header))?request.headers.get(header):'other'
 const browser=/Edg/.test(ua)?'Edge':/Firefox|FxiOS/.test(ua)?'Firefox':/Chrome|CriOS/.test(ua)?'Chrome':/Safari/.test(ua)?'Safari':'Other'
 const system=/Android/.test(ua)?'Android':/iPhone|iPad/.test(ua)?'iOS':/Windows/.test(ua)?'Windows':/Macintosh/.test(ua)?'macOS':/Linux/.test(ua)?'Linux':'Other'
 const device=/iPad|Tablet|Android(?!.*Mobile)/.test(ua)?'Tablet':/Mobile|iPhone/.test(ua)?'Mobile':'Desktop'
 const w=Number(request.headers.get('x-width'))
 const width=!(w>0)?'Unknown':w<480?'Under 480 px':w<768?'480–767 px':w<1200?'768–1199 px':w<1920?'1200–1919 px':'1920 px and up'
 const country=request.cf?.country
 return [channel,device,source,browser,system,width,/^[A-Z]{2}$/.test(country)?country:'Other',
  request.headers.get('x-medium')?allowed('x-medium',media):'Untagged',
  request.headers.get('x-campaign')?allowed('x-campaign',campaigns):'Untagged',
  allowed('x-referrer',hosts)==='other'?'Unknown or internal':allowed('x-referrer',hosts),request.headers.get('x-page')]
}

async function record(request,db,url){
 if(request.headers.get('origin')!==url.origin)return fail(403)
 const ua=request.headers.get('user-agent')||''
 if(!ua||/bot|crawler|spider|preview|headless/i.test(ua)||request.headers.get('sec-gpc')==='1'||request.headers.get('dnt')==='1')return ok()
 const path=request.headers.get('x-page')
 if(!sections.has(path))return fail(400)
 const hour=new Date(Date.now()+330*60000).toISOString().slice(0,13)
 const first=Number(request.headers.get('x-first')==='1')
 const session=Number(request.headers.get('x-session')==='1')
 const increment=db.prepare(`INSERT INTO traffic(hour,kind,label,hits,starts,browsers) VALUES(?,?,?,1,?,?)
 ON CONFLICT(kind,hour,label) DO UPDATE SET hits=traffic.hits+1,starts=traffic.starts+excluded.starts,browsers=traffic.browsers+excluded.browsers`)
 const kind=request.headers.get('x-portfolio')
 if(kind==='active'){
  const minute=Math.floor(Date.now()/60000)
  await db.batch([increment.bind(String(minute),'active','pulse',0,0),
   db.prepare("DELETE FROM traffic WHERE kind='active' AND hour<?").bind(String(minute-5))])
  return ok()
 }
 const origin=request.headers.get('x-source')
 const source=sources.includes(origin)?origin:'Other'
 if(kind==='engagement'){
  const seconds=Number(request.headers.get('x-seconds'))
  if(!Number.isInteger(seconds)||seconds<1||seconds>3600)return fail(400)
  const sample=Number(request.headers.get('x-sample')==='1')
  await db.batch([increment.bind(hour,kind,'visible',seconds,sample),increment.bind(hour,'sourceTime',source,seconds,sample),
   increment.bind(hour,'pageTime',path,seconds,sample),
   increment.bind(hour,'sessionTime','visible',seconds,Number(request.headers.get('x-session-sample')==='1'))])
  return ok()
 }
 if(kind==='click'||kind==='certificate'){
  const label=request.headers.get('x-label')
  if(kind==='certificate'?!certificates.has(label):!['GitHub','Résumé','Resume PDF','Contact','Copy email','Email'].includes(label))return fail(400)
  const events=[increment.bind(hour,kind,label,1,0)]
  if(kind==='click')events.push(increment.bind(hour,'sourceClick',source+' · '+label,1,0))
  await db.batch(events)
  return ok()
 }
 if(kind!=='view')return fail(400)
 // Seed once from existing hourly history, then update both counters in the same transaction.
 const seed=db.prepare(`INSERT INTO traffic(hour,kind,label,hits,starts,browsers)
 SELECT 'all','lifetime','site',
 (SELECT COALESCE(SUM(hits),0) FROM traffic WHERE kind='page'),
 (SELECT COALESCE(SUM(starts),0) FROM traffic WHERE kind='page'),
 (SELECT COALESCE(SUM(browsers),0) FROM traffic WHERE kind='page')
 WHERE NOT EXISTS (SELECT 1 FROM traffic WHERE kind='lifetime' AND hour='all' AND label='site')`)
 const writes=[seed,increment.bind('all','lifetime','site',session,first),increment.bind(hour,'page',path,session,first)]
 if(session)writes.push(increment.bind(hour,'journey','start',1,0))
 const stage=request.headers.get('x-stage')
 const step=stage==='1'&&path.startsWith('/projects/')?'project':
  stage==='2'&&path==='/resume'?'resume':stage==='3'&&path==='/contact'?'contact':null
 if(step)writes.push(increment.bind(hour,'journey',step,1,0))
 if(session)dimensions(request,ua).forEach((value,i)=>writes.push(increment.bind(hour,fields[i],value,1,0)))
 await db.batch(writes)
 return ok()
}

function audience(rows){
 const regions=new Intl.DisplayNames('en',{type:'region'})
 return fields.map(field=>{
  const totals=new Map()
  for(const {kind,label,n} of rows){
   if(kind!==field)continue
   const name=field==='country'?(n<5||label==='Other'?'Other':regions.of(label)):label
   totals.set(name,(totals.get(name)||0)+n)
  }
  return [...totals].sort((a,b)=>b[1]-a[1])
 })
}

async function report(db,url){
 const q=url.searchParams,days=q.get('days')
 const panel=q.get('panel')==='audience'
 const hourly=q.get('interval')==='hour'
 const today=period(1,'').endDate
 if(q.get('summary')==='milestones'){
  const {results}=await db.prepare(`SELECT substr(hour,1,10) AS day,SUM(hits) AS views
   FROM traffic WHERE kind='page' GROUP BY day ORDER BY day`).all()
  return results
 }
 if(q.get('summary')==='today'){
  const row=await db.prepare("SELECT SUM(browsers) AS total,SUM(hits) AS views FROM traffic WHERE kind='page' AND hour BETWEEN ? AND ?").bind(today+'T00',today+'T23').first()
  const pulse=await db.prepare("SELECT SUM(hits) AS n FROM traffic WHERE kind='active' AND hour>=?").bind(String(Math.floor(Date.now()/60000)-4)).first()
  const events=await db.prepare("SELECT SUM(hits) AS n FROM traffic WHERE kind IN ('engagement','click','certificate') AND hour BETWEEN ? AND ?").bind(today+'T00',today+'T23').first()
  const lifetime=await db.prepare("SELECT browsers AS visits,starts AS sessions,hits AS views FROM traffic WHERE kind='lifetime' AND hour='all' AND label='site'").first()
   ?? await db.prepare("SELECT COALESCE(SUM(browsers),0) AS visits,COALESCE(SUM(starts),0) AS sessions,COALESCE(SUM(hits),0) AS views FROM traffic WHERE kind='page'").first()
  return {today,total:row.total||0,views:row.views||0,active:pulse.n||0,events:events.n||0,lifetime}
 }
 if(!q.has('from')&&days===null){
  const row=await db.prepare("SELECT SUM(browsers) AS total, SUM(hits) AS views, MIN(hour) AS since FROM traffic WHERE kind='page'").first()
  return {total:row?.total||0,views:row?.views||0,since:row?.since?.slice(0,10)||today}
 }
 if(days!==null&&!['1','7','30','90','180','365'].includes(days))return null
 const {startDate,endDate}=q.has('from')?{startDate:q.get('from'),endDate:q.get('to')}:period(Number(days),'')
 const valid=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().startsWith(d)
 if(!valid(startDate)||!valid(endDate)||startDate>endDate||endDate>today||Date.parse(endDate)-Date.parse(startDate)>=(hourly?7:365)*86400000)return null
 const bounds=[startDate+'T00',endDate+'T23']
 const {results}=await db.prepare("SELECT kind,label,SUM(starts) AS n,SUM(browsers) AS samples FROM traffic WHERE kind!='page' AND hour BETWEEN ? AND ? GROUP BY kind,label").bind(...bounds).all()
 const categories=audience(results)
 if(panel)return categories.slice(2)
 const {results:rows}=await db.prepare(`SELECT substr(hour,1,?) AS stamp,label,SUM(hits) AS views,SUM(starts) AS starts,SUM(browsers) AS browsers
 FROM traffic WHERE kind='page' AND hour BETWEEN ? AND ? GROUP BY stamp,label`).bind(hourly?13:10,...bounds).all()
 const series=new Map(),paths=new Map(),totals=[0,0,0]
 const end=Math.min(Date.parse(endDate)+86400000-1,Date.now()+330*60000)
 for(let t=Date.parse(startDate);t<=end;t+=hourly?3600000:86400000){
  const key=new Date(t).toISOString().slice(0,hourly?13:10)
  series.set(key,[key,0,0,0])
 }
 for(const {stamp,label,views,starts,browsers} of rows){
  const slot=series.get(stamp)
  if(!slot)continue
  for(const [i,n] of [browsers,starts,views].entries()){totals[i]+=n;slot[i+1]+=n}
  if(!paths.has(label))paths.set(label,{path:label,title:sections.get(label)||'Other',views:0,sessions:0,trend:{}})
  const item=paths.get(label)
  item.views+=views
  item.sessions+=starts
  item.trend[stamp.replace(/[-T]/g,'')]=views
 }
 const duration=Date.parse(endDate)-Date.parse(startDate)+86400000
 const before=new Date(Date.parse(startDate)-duration).toISOString().slice(0,10)
 const previous=await db.prepare("SELECT SUM(browsers) AS visitors,SUM(starts) AS sessions,SUM(hits) AS views FROM traffic WHERE kind='page' AND hour>=? AND hour<?").bind(before,startDate).first()
 const grouped=kind=>results.filter(r=>r.kind===kind).map(r=>[kind==='certificate'?certificates.get(r.label)||'Other':r.label,r.n]).sort((a,b)=>b[1]-a[1])
 const sessionTime=results.find(r=>r.kind==='sessionTime')
 for(const row of results){
  if(row.kind==='pageTime'&&row.samples&&paths.has(row.label))paths.get(row.label).seconds=Math.round(row.n/row.samples)
 }
 const time=results.find(r=>r.kind==='engagement')
 const countries=results.filter(r=>r.kind==='country'&&r.n>=5&&r.label!=='Other').map(r=>[r.label,r.n])
 const sourceTime=results.filter(r=>r.kind==='sourceTime'&&r.samples).map(r=>[r.label,Math.round(r.n/r.samples)])
 const insights={journey:Object.fromEntries(grouped('journey')),sourceTime,sourceClicks:grouped('sourceClick'),previous:[previous.visitors,previous.sessions,previous.views],before,
  clicks:grouped('click'),certificates:grouped('certificate'),countries,
  sessionSeconds:sessionTime?.samples?Math.round(sessionTime.n/sessionTime.samples):null,
  measuredSessions:sessionTime?.samples||0,
  seconds:time?.samples?Math.round(time.n/time.samples):null}
 return {insights,startDate,endDate,totals,series:[...series.values()],paths:[...paths.values()].sort((a,b)=>b.views-a.views),channels:categories[0],devices:categories[1],audience:categories.slice(2)}
}

import {owner} from './scripts/owner.js'

export default {
 async fetch(request,env,ctx){
  const url=new URL(request.url)
  if(['/api/visitors','/api/feedback','/api/owner'].includes(url.pathname)){
   if(env.ANALYTICS_PAUSED==='1'&&request.method!=='GET')return fail(503)
   if(env.ANALYTICS_DB==='neon'){
    try{env={...env,TRAFFIC:portfolioDb(env.NEON_DATABASE_URL)}}
    catch{return fail(503)}
   }else if(env.ANALYTICS_DB&&env.ANALYTICS_DB!=='d1')return fail(503)
  }
  if(url.pathname==='/api/owner')return owner(request,env)
  if(url.pathname==='/api/feedback')return receiveFeedback(request,env.TRAFFIC,sections)
  if(url.pathname!=='/api/visitors')return env.ASSETS.fetch(request)
  if(!['POST','GET'].includes(request.method))return fail(405)
  if(!env.TRAFFIC)return fail(503)
  try{
   if(request.method==='POST')return await record(request,env.TRAFFIC,url)
   const body=await report(env.TRAFFIC,url)
   if(!body)return fail(400)
   return Response.json(body,{headers:{'Cache-Control':'no-store'}})
  }catch(error){
   console.error('Traffic database request failed',error.name)
   return fail(503)
  }
 }
}
