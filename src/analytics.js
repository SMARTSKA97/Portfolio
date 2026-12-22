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

function source(){
 if(!document.referrer)return 'Direct'
 const ref=new URL(document.referrer)
 if(ref.origin===location.origin)return 'Internal'
 const host=ref.hostname.replace(/^www\./,'')
 if(/^google\./.test(host))return 'Google'
 if(['linkedin.com','github.com','bing.com','duckduckgo.com'].includes(host))
  return {'linkedin.com':'LinkedIn','github.com':'GitHub','bing.com':'Bing','duckduckgo.com':'DuckDuckGo'}[host]
 return ['instagram.com','facebook.com','t.co','x.com','reddit.com'].includes(host)?'Social':'Referral'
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
  const session=!previous.last||now-previous.last>=1800000
  const headers={'X-Portfolio':'view','X-Page':location.pathname.replace(/\/$/,'')||'/',
   'X-First':first?'1':'0','X-Session':session?'1':'0',
   'X-Source':source(),'X-Width':String(screen.width)}
  const response=await fetch('/api/visitors',{method:'POST',headers,credentials:'omit',referrerPolicy:'origin',keepalive:true})
  if(response.ok){
   if(localStorage.analytics!=='no')localStorage.setItem(key,JSON.stringify({day,last:now}))
   document.dispatchEvent(new Event('traffic-recorded'))
  }
 }catch{}
}
document.addEventListener('visibilitychange',collect)
collect()

function send(kind,extra={}){
 try{
  if(!enabled||localStorage.analytics==='no')return
  const headers={'X-Portfolio':kind,'X-Page':location.pathname.replace(/\/$/,'')||'/',...extra}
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
   send('engagement',{'X-Seconds':String(seconds),'X-Sample':sample?'1':'0'})
   sample=false
  }
 }
 visibleSince=document.hidden?null:performance.now()
}
if(enabled){
 pulse()
 setInterval(pulse,15000)
 setInterval(elapsed,60000)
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
   link?.origin===location.origin&&/resume|résumé/i.test(link.pathname)?'Résumé':null
  if(name)send('click',{'X-Label':name})
 },true)
}
