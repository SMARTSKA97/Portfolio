import {existsSync,readFileSync,renameSync,writeFileSync} from 'node:fs'
import {createServer} from 'node:http'
import {randomUUID} from 'node:crypto'
import {updateDashboard} from './dashboard.mjs'
import {aggregate,readPages} from './stats.mjs'

const file='src/activities.json'
const credentials='.env.strava-token'
if(existsSync('.env.sports'))process.loadEnvFile('.env.sports')
const {STRAVA_CLIENT_ID:client_id,STRAVA_CLIENT_SECRET:client_secret}=process.env
function save(name,value){
 writeFileSync(name+'.tmp',value,{mode:0o600})
 renameSync(name+'.tmp',name)
}
async function authorize(){
 const state=randomUUID()
 const redirect_uri='http://127.0.0.1:48761/callback'
 const query=new URLSearchParams({client_id,redirect_uri,state,response_type:'code',scope:'activity:read_all',approval_prompt:'force'})
 return new Promise((resolve,reject)=>{
  const server=createServer((req,res)=>{
   const url=new URL(req.url,redirect_uri)
   const params=url.searchParams
   if(url.pathname!='/callback'||params.get('state')!==state){res.writeHead(400).end();return}
   const code=params.get('code')
   const granted=code&&params.get('scope')?.split(',').includes('activity:read_all')
   res.setHeader('Content-Type','text/plain')
   res.end(granted?'Authorisation received. Return to your terminal.':'Full activity permission was not granted.')
   stop()
   if(granted)resolve({grant_type:'authorization_code',code})
   else reject(Error('Activity read permission required for all-time totals.'))
  })
  const timer=setTimeout(()=>{stop();reject(Error('Authorisation timed out.'))},300000)
  function stop(){clearTimeout(timer);server.close()}
  server.on('error',err=>{stop();reject(err)})
  server.listen(48761,'127.0.0.1',()=>console.log('Open this link to authorise Strava in your browser:\nhttps://www.strava.com/oauth/authorize?'+query))
 })
}
async function strava(now){
 if(!client_id||!client_secret)throw Error('Set STRAVA_CLIENT_ID and STRAVA_CLIENT_SECRET in .env.sports. See SPORTS.md.')
 const refresh_token=existsSync(credentials)?readFileSync(credentials,'utf8').trim():process.env.STRAVA_REFRESH_TOKEN
 const grant=refresh_token&&!process.argv.includes('--connect')?{grant_type:'refresh_token',refresh_token}:await authorize()
 const response=await fetch('https://www.strava.com/oauth/token',{method:'POST',body:new URLSearchParams({client_id,client_secret,...grant}),signal:AbortSignal.timeout(30000)})
 if(!response.ok)throw Error('Strava authorisation failed. Check app settings or run npm run sports -- --connect.')
 const token=await response.json()
 if(!token.access_token||!token.refresh_token)throw Error('Missing Strava token.')
 save(credentials,token.refresh_token)
 const before=Math.floor(now.getTime()/1000)
 return readPages(async page=>{
  const response=await fetch('https://www.strava.com/api/v3/athlete/activities?per_page=200&page='+page+'&before='+before,{
   headers:{Authorization:'Bearer '+token.access_token},signal:AbortSignal.timeout(30000)
  })
  if(response.status===429)throw Error('Strava rate limit reached. Retry later. Snapshot unchanged.')
  if(!response.ok)throw Error('Strava request failed (HTTP '+response.status+'). Snapshot unchanged.')
  console.log('Fetched page '+page)
  return response.json()
 })
}

async function intervalData(resource,oldest,newest){
 const key=process.env.INTERVALS_API_KEY?.trim()
 if(!key)throw Error('Add INTERVALS_API_KEY to .env.sports. See SPORTS.md. No data changed.')
 const url=new URL('https://intervals.icu/api/v1/athlete/0/'+resource)
 url.search=new URLSearchParams({oldest,newest})
 const auth='Basic '+Buffer.from('API_KEY:'+key).toString('base64')
 const response=await fetch(url,{headers:{Authorization:auth,Accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(60000)})
 if(!response.ok)throw Error('Intervals.icu returned HTTP '+response.status+'. '+([401,403].includes(response.status)?'Check the personal API key.':response.status===429?'Retry after the rate limit resets.':'Check your connection and retry.'))
 const batch=await response.json()
 if(!Array.isArray(batch))throw Error('Unexpected Intervals.icu response.')
 return batch
}

async function wellness(asOf){
 const start=new Date(asOf+'T00:00:00Z')
 start.setUTCDate(start.getUTCDate()-27)
 const rows=await intervalData('wellness',start.toISOString().slice(0,10),asOf)
 console.log('Local preview only · 28 days through '+asOf)
 for(const [field,label,unit] of [['sleepSecs','Sleep','h'],['restingHR','Resting heart rate','bpm'],['hrv','HRV','ms'],['hrvSDNN','HRV (SDNN)','ms']]){
  const values=rows.map(row=>row[field]).filter(n=>Number.isFinite(n)&&n>0)
  if(!values.length){console.log(label,'No readings');continue}
  const mean=values.reduce((a,b)=>a+b,0)/values.length
  console.log(label,(field==='sleepSecs'?mean/3600:mean).toFixed(1),unit,'across',values.length,values.length===1?'day':'days')
 }
}

async function intervals(asOf){
 const rows=[], starts=new Map(), sources=new Map()
 let restricted=0,duplicates=0,conflicts=0
 const year=Number(asOf.slice(0,4))
 for(let end=year;end>=1970;){
  const first=end<2000?1970:end-1
  const oldest=first+'-01-01',newest=end===year?asOf:end+'-12-31'
  const batch=await intervalData('activities',oldest,newest)
  for(const activity of batch){
   const {id,type,start_date_local,distance,moving_time,total_elevation_gain,trainer,source}=activity
   const origin=String(source||'unknown').toUpperCase()
   sources.set(origin,(sources.get(origin)||0)+1)
   if(!type||origin==='STRAVA'){restricted++;continue}
   const key=type+'|'+start_date_local
   const previous=starts.get(key)
   if(previous && previous.source!==origin){
    if(previous.distance===distance && previous.moving_time===moving_time && previous.total_elevation_gain===total_elevation_gain && !!previous.trainer===!!trainer){
     duplicates++
     continue
    }
    conflicts++
   }
   const record={id,type,sport_type:type,start_date_local,distance,moving_time,total_elevation_gain,trainer}
   starts.set(key,{...record,source:origin})
   rows.push(record)
  }
  end=first-1
 }
 for(const [source,count] of sources)console.log(source,count,'records')
 console.log('Exact cross-source duplicates removed:',duplicates)
 if(conflicts)throw Error(conflicts+' conflicting activities share a sport and start time. Review duplicates in Intervals.icu before updating.')
 if(restricted)console.warn(restricted,'restricted or unreadable records.')
 return {rows,incomplete:restricted>0}
}

async function run(){
 const now=new Date()
 const asOf=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kolkata'}).format(now)
 if(process.argv.includes('--dashboard'))return updateDashboard(asOf,intervalData,process.argv.includes('--preview'))
 if(process.argv.includes('--wellness'))return wellness(asOf)
 const useStrava=process.argv.includes('--strava')||process.argv.includes('--connect')
 const {rows,incomplete}=useStrava?{rows:await strava(now),incomplete:false}:await intervals(asOf)
 const snapshot=aggregate(rows,asOf)
 const old=JSON.parse(readFileSync(file,'utf8'))
 let smaller=false
 for(const [sport,periods] of Object.entries(snapshot.activities)){
  const total=periods[0]?.[0]||0
  console.log(sport,total,periods[0]?.[1]||0,'km')
  if(total<(old.activities[sport][0]?.[0]||0))smaller=true
 }
 if(incomplete&&!process.argv.includes('--readable-only'))throw Error('Incomplete history. Restricted activities cannot be imported. Existing totals preserved. Review source counts in SPORTS.md before using --readable-only.')
 if(!Object.values(snapshot.activities).some(v=>v[0]))throw Error('No supported activities found.')
 if(process.argv.includes('--preview')){
  console.log(smaller?'Preview only. Some counts are below the saved totals.':'Preview only. No totals saved.')
  return
 }
 if(smaller&&!process.argv.includes('--allow-decrease'))throw Error('Some counts decreased. Check the account and permissions. Use --allow-decrease only if expected.')
 save(file,JSON.stringify(snapshot,null,2)+'\n')
 console.log('Updated '+file+' through '+asOf)
}
run().catch(err=>{console.error(err.message);process.exitCode=1})
