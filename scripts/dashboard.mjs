import {writeFileSync,renameSync} from 'node:fs'

export function offset(day,days){
 const d=new Date(day+'T00:00:00Z')
 d.setUTCDate(d.getUTCDate()+days)
 return d.toISOString().slice(0,10)
}
function mean(rows,key,positive=false){
 const values=rows.map(r=>r[key]).filter(v=>Number.isFinite(v)&&(!positive||v>0))
 // Suppress sparse samples so one person's daily reading never becomes a weekly average.
 return values.length>=3?Math.round(values.reduce((a,b)=>a+b,0)/values.length*10)/10:null
}
export function summarizeDashboard(end,health,activities){
 const weeks=[]
 const days=new Map()
 for(const row of health){
  if(!row.id||days.has(row.id))throw Error('Invalid or repeated wellness day.')
  days.set(row.id,row)
 }
 const seen=new Set()
 let restricted=0,duplicates=0
 const workouts=[]
 for(const a of activities){
  if(!a.type||a.source==='STRAVA'){restricted++;continue}
  if(!a.start_date_local||!Number.isFinite(a.moving_time)||a.moving_time<0)throw Error('Invalid workout duration or date.')
  const key=[a.type,a.start_date_local,a.distance,a.moving_time].join('|')
  if(seen.has(key)){duplicates++;continue}
  seen.add(key)
  workouts.push(a)
 }
 for(let i=11;i>=0;i--){
  const to=offset(end,-i*7),from=offset(to,-6)
  const rows=[...days.values()].filter(x=>x.id>=from&&x.id<=to)
  const sessions=workouts.filter(x=>x.start_date_local.slice(0,10)>=from&&x.start_date_local.slice(0,10)<=to)
  function sum(key,scale=1){
   const valid=sessions.filter(r=>Number.isFinite(r[key])&&r[key]>=0)
   return Math.round(valid.reduce((a,b)=>a+b[key],0)/scale*10)/10
  }
  const load=rows.map(r=>r.ctlLoad).filter(Number.isFinite)
  weeks.push({from,to,active:new Set(sessions.map(r=>r.start_date_local.slice(0,10))).size,
   distance:sum('distance',1000),duration:sum('moving_time',60),elevation:sum('total_elevation_gain'),sessions:sessions.length,
   sleep:mean(rows,'sleepSecs',true),hrv:mean(rows,'hrv',true),sdnn:mean(rows,'hrvSDNN',true),
   resting:mean(rows,'restingHR',true),steps:mean(rows,'steps',true),fitness:mean(rows,'ctl'),fatigue:mean(rows,'atl'),
   form:mean(rows.filter(x=>Number.isFinite(x.ctl)&&Number.isFinite(x.atl)).map(x=>({v:x.ctl-x.atl})),'v'),
   load:load.length===7?Math.round(load.reduce((a,b)=>a+b,0)):null})
 }
 if(!weeks.some(w=>w.sleep!==null||w.hrv!==null||w.fitness!==null))throw Error('Insufficient wellness history. Dashboard unchanged.')
 return {end,restricted,duplicates,weeks}
}
export async function updateDashboard(today,request,preview){
 const end=offset(today,-1)
 const start=offset(end,-83)
 const health=await request('wellness',start,end)
 const activities=await request('activities',start,end)
 const data=summarizeDashboard(end,health,activities)
 console.log('12 weeks through',end,'· restricted records:',data.restricted,'· duplicates:',data.duplicates)
 if(preview)return
 const file='src/athlete.json'
 writeFileSync(file+'.tmp',JSON.stringify(data,null,2)+'\n')
 renameSync(file+'.tmp',file)
 console.log('Updated '+file)
}
