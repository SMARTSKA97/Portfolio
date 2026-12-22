const id=document.querySelector('meta[name=ga-id]')?.content
if(id&&/^G-[A-Z0-9]+$/.test(id)){
 const dialog=document.getElementById('privacy')
 document.getElementById('preferences').onclick=()=>dialog.showModal()
 let choice
 try{choice=localStorage.analytics}catch{}
 if(choice==='yes'&&!navigator.globalPrivacyControl){
  window.dataLayer=window.dataLayer||[]
  const container=document.querySelector('meta[name=ga-id]').dataset.container
  const script=document.createElement('script')
  script.async=true
  if(/^GTM-[A-Z0-9]+$/.test(container)){
   window.dataLayer.push({
    'gtm.start':Date.now(),event:'gtm.js',measurementId:id,
    page_location:location.origin+location.pathname
   })
   script.src='https://www.googletagmanager.com/gtm.js?id='+container
  }else if(!container){
   function gtag(){window.dataLayer.push(arguments)}
   gtag('js',new Date())
   gtag('config',id,{allow_google_signals:false,allow_ad_personalization_signals:false,page_location:location.origin+location.pathname})
   script.src='https://www.googletagmanager.com/gtag/js?id='+id
  }
  if(script.src)document.head.append(script)
 }
 for(const btn of dialog.querySelectorAll('[data-choice]'))btn.onclick=()=>{
  try{localStorage.analytics=btn.dataset.choice}catch{dialog.close();return}
  location.reload()
 }
 fetch('/api/visitors').then(r=>r.ok?r.json():null).then(data=>{
  if(!Number.isSafeInteger(data?.total))return
  const el=document.getElementById('visitors')
  el.textContent=data.total.toLocaleString()+' visitors since '+data.since+' · GA4'
  el.hidden=false
 }).catch(()=>{})
}
