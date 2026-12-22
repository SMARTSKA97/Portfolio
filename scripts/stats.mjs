const groups={
 Ride:['Ride','VirtualRide','GravelRide','MountainBikeRide','Handcycle','Velomobile'],
 'Endurance ride':[],
 Run:['Run','TrailRun','VirtualRun'],
 Swim:['Swim'],
 Walk:['Walk']
}
const bands={
 Ride:[50000,100000], 'Endurance ride':[200000,300000,400000],
 Run:[5000,10000,21097.5], Swim:[50,100,200,400,800,1500], Walk:[2000]
}
const fmt=(n,digits=0)=>n.toLocaleString('en-US',{minimumFractionDigits:digits,maximumFractionDigits:digits})
function duration(seconds){
 const minutes=Math.floor(seconds/60)
 return fmt(Math.floor(minutes/60))+'h '+String(minutes%60).padStart(2,'0')+'m'
}
function summarize(name,rows){
 if(!rows.length)return null
 const sum=(key,items=rows)=>items.reduce((v,row)=>v+row[key],0)
 const indoor=rows.filter(x=>x.trainer||x.sport_type?.startsWith('Virtual'))
 const counts=new Map()
 let longest=0
 for(const {distance} of rows){
  longest=Math.max(longest,distance)
  const band=bands[name].findLast(n=>n<=distance)
  if(band)counts.set(band,(counts.get(band)||0)+1)
 }
 const splits=bands[name].filter(n=>counts.has(n)).map(n=>{
  const label=name==='Swim'?fmt(n)+' m':n===21097.5?'Half marathon':n/1000+'K'
  return label+' × '+counts.get(n)
 }).join(' · ')
 return [rows.length,fmt(sum('distance')/1000,2),duration(sum('moving_time')),fmt(sum('total_elevation_gain')),fmt(longest/1000,2),splits,
  ...(indoor.length?[indoor.length,fmt(sum('distance',indoor)/1000,2),duration(sum('moving_time',indoor))]:[])]
}
export function aggregate(rows,asOf){
 const buckets=Object.fromEntries(Object.keys(groups).map(k=>[k,[]]))
 const ids=new Set()
 for(const row of rows){
  if(!row.id||ids.has(row.id))throw Error('Missing or duplicated activity ID. Retry the sync.')
  ids.add(row.id)
  const sport=Object.keys(groups).find(k=>groups[k].includes(row.sport_type||row.type))
  if(!sport)continue
  if(!/^\d{4}-\d{2}-\d{2}/.test(row.start_date_local)||['distance','moving_time','total_elevation_gain'].some(k=>!Number.isFinite(row[k])||row[k]<0))
   throw Error('Invalid activity data. Snapshot unchanged.')
  if(row.start_date_local.slice(0,10)>asOf)continue
  buckets[sport].push(row)
  if(sport==='Ride'&&row.distance>=200000)buckets['Endurance ride'].push(row)
 }
 const year=Number(asOf.slice(0,4))
 const activities={}
 for(const [name,items] of Object.entries(buckets)){
  activities[name]=[null,year,year-1].map(y=>summarize(name,y?items.filter(row=>row.start_date_local.startsWith(String(y)+'-')):items))
 }
 return {asOf,activities}
}

export async function readPages(load){
 const all=[]
 for(let page=1;;page++){
  const rows=await load(page)
  if(!Array.isArray(rows))throw Error('Unexpected Strava response.')
  if(!rows.length)return all
  all.push(...rows)
 }
}
