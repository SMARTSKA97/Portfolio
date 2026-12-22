import test from 'node:test'
import {summarizeDashboard,offset} from './dashboard.mjs'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,writeFileSync,readFileSync,mkdirSync,unlinkSync,rmdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'
import {aggregate,readPages} from './stats.mjs'
const sample={id:1,start_date_local:'2026-01-01T00:15:00Z',distance:200000,moving_time:7200,total_elevation_gain:420,sport_type:'Ride',name:'Private activity'}
test('local years, overlap, indoor totals and privacy',()=>{
 const {activities:a}=aggregate([sample,{...sample,id:2,sport_type:'VirtualRide',start_date_local:'2025-12-31',distance:61000}],'2026-12-22')
 assert.equal(a.Ride[0][1],'261.00')
 assert.equal(a.Ride[0][6],1)
 assert.equal(a.Ride[1][0],1)
 assert.equal(a.Ride[2][1],'61.00')
 assert.equal(a['Endurance ride'][1][5],'200K × 1')
 assert.equal(a['Endurance ride'][2],null)
 assert(!JSON.stringify(a).includes(sample.name))
})
test('distance bands count one milestone per activity',()=>{
 const {activities:a}=aggregate(['Run','Walk','Swim'].map((sport_type,id)=>({...sample,id:id+1,sport_type,distance:[21098,2000,1500][id]})),'2026-12-22')
 assert.equal(a.Run[0][5],'Half marathon × 1')
 assert.equal(a.Walk[0][5],'2K × 1')
 assert.equal(a.Swim[0][5],'1,500 m × 1')
})
test('pagination continues until empty and aborts on failure',async()=>{
 assert.equal((await readPages(async i=>i<3?[{...sample,id:i}]:[])).length,2)
 await assert.rejects(readPages(async i=>{if(i===2)throw Error('rate limit');return [sample]}))
 assert.throws(()=>aggregate([sample,sample],'2026-12-22'))
 assert.throws(()=>aggregate([{...sample,distance:null}],'2026-12-22'))
})

test('Both imports protect snapshots, check duplicates and keep wellness private',()=>{
 const cwd=mkdtempSync(join(tmpdir(),'sports-test-'))
 const file=join(cwd,'src','activities.json')
 const token=join(cwd,'.env.strava-token')
 const mock=join(cwd,'mock.mjs')
 mkdirSync(join(cwd,'src'))
 writeFileSync(file,JSON.stringify(aggregate([], '2025-12-31')))
 writeFileSync(mock,`
 globalThis.fetch=async url=>{
  if(url instanceof URL){
   if(url.pathname.endsWith('/wellness'))return Response.json([{sleepSecs:25200,restingHR:50,hrv:46},{hrvSDNN:60,sleepSecs:null}])
   if(url.searchParams.get('newest').slice(0,4)!==String(new Date().getFullYear()))return Response.json([])
   const first={...${JSON.stringify(sample)},source:'UPLOAD',type:'Ride'}
   const second={...first,id:2,source:'OTHER'}
   if(process.env.FAIL==='conflict')second.distance+=10
   const records=[first,second]
   if(process.env.FAIL==='stub')records.push({id:3,source:'STRAVA'})
   return Response.json(records)
  }
  if(url.endsWith('/oauth/token'))return Response.json({access_token:'test',refresh_token:'rotated'})
  if(url.includes('page=1&'))return Response.json([${JSON.stringify(sample)}])
  if(process.env.FAIL==='yes')return new Response('',{status:429})
  return Response.json([])
 }`)
 function invoke(fail,...args){
  return spawnSync(process.execPath,['--import','./mock.mjs',resolve('scripts/sports.mjs'),...(['yes','no'].includes(fail)?['--strava']:[]),...args],{
   cwd,encoding:'utf8',env:{...process.env,FAIL:fail,INTERVALS_API_KEY:'test',STRAVA_CLIENT_ID:'1',STRAVA_CLIENT_SECRET:'test',STRAVA_REFRESH_TOKEN:'test'}
  })
 }
 try{
  const original=readFileSync(file,'utf8')
  assert.equal(invoke('yes').status,1)
  assert.equal(readFileSync(file,'utf8'),original)
  assert.equal(readFileSync(token,'utf8'),'rotated')
  const preview=invoke('no','--preview');assert.equal(preview.status,0,preview.stderr)
  assert.equal(readFileSync(file,'utf8'),original)
  const previewHealth=invoke('health','--wellness')
  assert.equal(previewHealth.status,0,previewHealth.stderr)
  assert.match(previewHealth.stdout,/Sleep 7.0 h across 1 day/)
  assert.match(previewHealth.stdout,/HRV .SDNN. 60.0/)
  for(const key of ['stub','conflict']){
   assert.equal(invoke(key,'--allow-decrease').status,1)
   assert.equal(readFileSync(file,'utf8'),original)
  }
  const icu=invoke('normal')
  assert.equal(icu.status,0,icu.stderr)
  assert.equal(JSON.parse(readFileSync(file,'utf8')).activities.Ride[0][0],1)
  assert(!readFileSync(file,'utf8').includes(sample.name))
  assert.equal(invoke('stub','--readable-only').status,0)
  const success=invoke('no')
  assert.equal(success.status,0,success.stderr)
  assert.equal(JSON.parse(readFileSync(file,'utf8')).activities.Ride[0][0],1)
 }finally{
  for(const path of [mock,token,file]){
   try{unlinkSync(path)}catch(err){if(err.code!=='ENOENT')throw err}
  }
  rmdirSync(join(cwd,'src'))
  rmdirSync(cwd)
 }
})


test('dashboard aggregates full weeks without exposing daily values or individual records',()=>{
 const end='2026-01-02'
 const rows=Array.from({length:84},(_,i)=>({id:offset(end,-i),sleepSecs:i<2?27000:null,hrv:60,ctl:22,atl:19,ctlLoad:12,comments:'private'}))
 const snapshot=summarizeDashboard(end,rows,[{...sample,type:'Ride'},{...sample,type:'Ride',id:2},{source:'STRAVA'}])
 assert.equal(snapshot.weeks.length,12)
 const last=snapshot.weeks.at(-1)
 assert.equal(last.sleep,null)
 assert.equal(last.form,3)
 assert.equal(last.load,84)
 assert.equal(last.sessions,1)
 assert.equal(snapshot.restricted,1)
 assert.equal(snapshot.duplicates,1)
 assert(!/private|start_date|comments|27000/i.test(JSON.stringify(snapshot)))
})
