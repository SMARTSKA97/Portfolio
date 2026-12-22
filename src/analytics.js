import {attribution} from './attribution.js'
const landing=new URL(location.href)
const tags=attribution(landing,document.referrer)
let source=tags.source
function cleanLink(){
 const current=new URL(location.href)
 for(const key of [...current.searchParams.keys()])if(/^utm_/i.test(key))current.searchParams.delete(key)
 if(current.href!==location.href)history.replaceState(history.state,'',current.href)
}
const preferences=document.getElementById('privacy')
const blocked=navigator.globalPrivacyControl||navigator.doNotTrack==='1'
const key='portfolio.activity'
let enabled=false
try{enabled=!blocked&&localStorage.analytics!=='no'}catch{}
document.getElementById('preferences').onclick=()=>{
 preferences.querySelector('#tracking-state').textContent=blocked?'Off by browser preference':enabled?'Counting enabled':'Counting disabled'
 preferences.showModal()
}
for(const btn of preferences.querySelectorAll('[data-choice]'))btn.onclick=()=>{
 try{
  localStorage.analytics=btn.dataset.choice
  if(btn.dataset.choice==='no'){localStorage.removeItem(key);localStorage.removeItem('portfolio.pulse')}
  location.reload()
 }catch{preferences.close()}
}

async function collect(){
 if(!enabled||document.visibilityState!=='visible')return
 document.removeEventListener('visibilitychange',collect)
 try{
  if(localStorage.analytics==='no')return
  const now=Date.now()
  const day=Math.floor((now+330*60000)/86400000)
  const previous=JSON.parse(localStorage.getItem(key)||'{}')
  const first=previous.day!==day
  const campaignKey=[tags.source,tags.medium,tags.campaign].join('|')
  const newTag=tags.tagged&&campaignKey!==previous.campaignKey
  const session=!previous.last||now-previous.last>=1800000||newTag
  if(!session)source=previous.source||tags.source
  const path=location.pathname.replace(/\/$/,'')||'/'
  const prior=session?0:(previous.stage||0)
  const stage=path.startsWith('/projects/')&&prior===0?1:
   path==='/resume'&&prior===1?2:path==='/contact'&&prior===2?3:prior
  const headers={'X-Stage':String(stage>prior?stage:0),'X-Portfolio':'view','X-Page':location.pathname.replace(/\/$/,'')||'/',
   'X-First':first?'1':'0','X-Session':session?'1':'0',
   'X-Source':source,'X-Medium':tags.medium,'X-Campaign':tags.campaign,'X-Referrer':tags.host,'X-Width':String(screen.width)}
  const response=await fetch('/api/visitors',{method:'POST',headers,credentials:'omit',referrerPolicy:'origin',keepalive:true})
  if(response.ok){
   if(localStorage.analytics!=='no')localStorage.setItem(key,JSON.stringify({day,last:now,source,stage,measured:!session&&!!previous.measured,campaignKey:session?campaignKey:previous.campaignKey}))
   cleanLink()
   document.dispatchEvent(new Event('traffic-recorded'))
  }
 }catch{}
}
document.addEventListener('visibilitychange',collect)
collect()

function send(kind,extra={}){
 try{
  if(!enabled||localStorage.analytics==='no')return
  const headers={'X-Portfolio':kind,'X-Source':source,'X-Page':location.pathname.replace(/\/$/,'')||'/',...extra}
  fetch('/api/visitors',{method:'POST',headers,credentials:'omit',referrerPolicy:'origin',keepalive:true}).catch(()=>{})
 }catch{}
}
function pulse(){
 try{
  if(!enabled||document.hidden||localStorage.analytics==='no')return
  const minute=Math.floor(Date.now()/60000)
  if(minute-Number(localStorage.getItem('portfolio.pulse'))>=5){
   localStorage.setItem('portfolio.pulse',String(minute))
   send('active')
  }
 }catch{}
}
let visibleSince=document.hidden?null:performance.now(),sample=true
function elapsed(){
 if(visibleSince!==null){
  const seconds=Math.min(3600,Math.floor((performance.now()-visibleSince)/1000))
  if(seconds>0){
   try{
    if(localStorage.analytics==='no')return
    const visit=JSON.parse(localStorage.getItem(key)||'null')
    if(!visit)return
    send('engagement',{'X-Seconds':String(seconds),'X-Sample':sample?'1':'0','X-Session-Sample':visit.measured?'0':'1'})
    if(!visit.measured)localStorage.setItem(key,JSON.stringify({...visit,measured:true}))
   }catch{return}
   sample=false
  }
 }
 visibleSince=document.hidden?null:performance.now()
}
if(enabled){
 pulse()
 setInterval(pulse,15000)
 setInterval(elapsed,30000)
 document.addEventListener('visibilitychange',()=>{elapsed();pulse()})
 document.addEventListener('click',e=>{
  const card=e.target.closest('.entry[data-id]')
  if(card&&location.pathname.startsWith('/certifications')&&!e.target.closest('dialog')){
   send('certificate',{'X-Label':card.dataset.id})
   return
  }
  const link=e.target.closest('a[href]')
  const name=e.target.closest('button[data-email]')?'Copy email':
   link?.protocol==='mailto:'?'Email':link?.hostname==='github.com'?'GitHub':
   link?.origin===location.origin&&/^\/contact\/?$/.test(link.pathname)?'Contact':
   link?.origin===location.origin&&link.pathname==='/resume.pdf'?'Resume PDF':
   link?.origin===location.origin&&/resume|résumé/i.test(link.pathname)?'Résumé':null
  if(name)send('click',{'X-Label':name})
 },true)
}
