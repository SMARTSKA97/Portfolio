import {appendFileSync} from 'node:fs'
const day=86400000
const now=Date.now()+330*60000
const ago=n=>new Date(now-n*day).toISOString().slice(0,10)
const start=ago(7),end=ago(1)
const url=new URL('/api/visitors','https://ska97homelab.uk')
url.search=new URLSearchParams({from:start,to:end}).toString()
const response=await fetch(url,{signal:AbortSignal.timeout(15000)})
if(!response.ok)throw Error('Traffic report unavailable: '+response.status)
const report=await response.json()
if(report.startDate!==start||report.endDate!==end||report.totals.length!==3||!report.totals.every(Number.isSafeInteger))throw Error('Unexpected reporting period or totals')
const lines=['## Portfolio traffic',start+' to '+end+' (IST)','', '| Metric | Week | Previous week | Change |','| --- | ---: | ---: | ---: |']
for(const [i,label] of ['Daily visits summed','Sessions','Page views'].entries()){
 const value=report.totals[i],prior=report.insights.previous[i]
 const change=prior?Math.round((value-prior)*100/prior)+'%':'No baseline'
 lines.push('| '+label+' | '+value+' | '+(Number.isSafeInteger(prior)?prior:'—')+' | '+change+' |')
}
lines.push('','### Most viewed pages')
for(const p of report.paths.slice(0,5)){
 if(/^\/[a-z0-9/-]*$/i.test(p.path)&&Number.isSafeInteger(p.views))lines.push('- '+p.path+' · '+p.views+' views')
}
if(!report.paths.length)lines.push('No page views recorded.')
const summary=lines.join('\n')+'\n'
console.log(summary)
if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,summary)
