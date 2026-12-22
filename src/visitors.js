import {renderInsights} from './traffic-insights.js'
import {setupMilestones} from './view-milestones.js'
const trigger=document.querySelector('#visitors')
const modal=document.querySelector('#traffic')
if(trigger&&modal){
 const find=selector=>modal.querySelector(selector)
 const updateViews=setupMilestones(find)
 const scrub=find('#scrub')
 const metrics=[...modal.querySelectorAll('[data-metric]')]
 const labels=['daily visitors','sessions','page views']
 const number=n=>n.toLocaleString()
 const date=day=>new Date(day.slice(0,10)+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'})+(day.includes('T')?' '+day.slice(-2)+':00':'')
 let metric=0,days=30,data,request
 const tabs=[...modal.querySelectorAll('[role=tab]')]
 function selectTab(active){
  for(const tab of tabs){
   const selected=tab===active
   tab.tabIndex=selected?0:-1
   tab.setAttribute('aria-selected',String(selected))
   find('#'+tab.getAttribute('aria-controls')).hidden=!selected
  }
 }
 tabs.forEach((tab,i)=>{
  tab.onclick=()=>selectTab(tab)
  tab.onkeydown=e=>{
   if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
   e.preventDefault()
   const next=tabs[e.key==='Home'?0:e.key==='End'?1:1-i]
   selectTab(next)
   next.focus()
  }
 })
 let visible=false,summaryRequest,lastVersion
 async function sync(force=false){
  if(document.hidden||(!force&&!visible&&!modal.open))return
  if(summaryRequest&&!force)return
  summaryRequest?.abort()
  const controller=new AbortController()
  summaryRequest=controller
  try{
   const response=await fetch('/api/visitors?summary=today',{cache:'no-store',signal:controller.signal})
   if(!response.ok)throw Error()
   const result=await response.json()
   if(controller.signal.aborted||!Number.isSafeInteger(result.total)||!result.today)return
   find('#active-count').textContent=(result.active??0)+' active · 5 min'
   const version=result.today+'-'+result.views+'-'+result.events
   const lifetime=result.lifetime
   if(lifetime&&['visits','sessions','views'].every(key=>Number.isSafeInteger(lifetime[key]))){
    trigger.querySelector('span').textContent=number(lifetime.visits)+(lifetime.visits===1?' all-time visit':' all-time visits')
    trigger.title='Open visitor analytics'
    for(const key of ['visits','sessions','views'])find('#all-'+key).textContent=number(lifetime[key])
    find('#lifetime').hidden=false
    updateViews(lifetime.views)
   }
   const changed=version!==lastVersion
   lastVersion=version
   today=result.today
   from.max=to.max=today
   if(modal.open&&changed&&(days||to.value===today))load(true)
  }catch{
   if(!controller.signal.aborted&&modal.open)find('#freshness').textContent='Update delayed'
  }finally{
   if(summaryRequest===controller)summaryRequest=null
  }
 }
 function inspect(){
  const i=Number(scrub.value)
  const row=data.series[i]
  const value=date(row[0])+' · '+number(row[metric+1])+' '+labels[metric]
  find('output').textContent=value
  scrub.setAttribute('aria-valuetext',value)
  find('.plot rect[data-index]').removeAttribute('data-index')
  const bar=find('.plot svg').children[i]
  bar.setAttribute('data-index','')
 }
 function chart(){
  const values=data.series.map(row=>row[metric+1])
  const max=Math.max(1,...values)
  const width=900/values.length
  const svg=find('.plot svg')
  svg.replaceChildren(...values.map((value,i)=>{
   const bar=document.createElementNS('http://www.w3.org/2000/svg','rect')
   const h=value?Math.max(3,156*value/max):1
   const w=Math.min(width*.78,68)
   for(const [name,v] of Object.entries({x:(i+.5)*width-w/2,y:160-h,width:w,height:h,rx:Math.min(4,w/3),fill:'var(--accent)'}))bar.setAttribute(name,v)
   return bar
  }))
  svg.firstChild.setAttribute('data-index','')
  inspect()
 }
 scrub.oninput=inspect
 scrub.onpointermove=e=>{
  if(e.pointerType!=='mouse')return
  scrub.value=Math.floor(e.offsetX/scrub.clientWidth*data.series.length)
  inspect()
 }
 metrics.forEach((button,i)=>button.onclick=()=>{
  metric=i
  metrics.forEach(b=>b.setAttribute('aria-pressed',String(b===button)))
  chart()
 })
 function render(){
  find('#period').textContent=date(data.startDate)+' – '+date(data.endDate)+' · IST'
  metrics.forEach((btn,i)=>btn.querySelector('strong').textContent=number(data.totals[i]))
  scrub.max=data.series.length-1
  scrub.value=scrub.max
  chart()
  const axis=find('.axis')
  axis.replaceChildren()
  const size=data.series.length
  for(const i of new Set([0,Math.floor(size/2),size-1])){
   const tick=document.createElement('span')
   tick.textContent=date(data.series[i][0])
   axis.append(tick)
  }
  renderPages()
  ranks(boxes[0],data.channels)
  ranks(boxes[1],data.devices)
  find('#report').hidden=false
 }
 const boxes=[...modal.querySelectorAll('.breakdowns section>div')]
 function element(tag,text){
  const node=document.createElement(tag)
  if(text!=null)node.textContent=text
  return node
 }
 function action(text,handler){
  const b=element('button',text)
  b.type='button'
  b.onclick=handler
  return b
 }
 function ranks(box,rows,all=false,unit='sessions'){
  box.replaceChildren()
  const total=rows.reduce((sum,r)=>sum+r[1],0)
  if(!total){box.textContent='No '+unit+' reported';return}
  rows.slice(0,all?rows.length:5).forEach(([label,n],i)=>{
   const share=(100*n/total).toFixed(1)+'%'
   const info=element('div',number(n)+' of '+number(total)+' '+unit+' · Rank '+(i+1)+' of '+rows.length)
   info.className='insight'
   info.hidden=true
   const button=action(null,()=>{
    info.hidden=!info.hidden
    button.setAttribute('aria-expanded',String(!info.hidden))
   })
   button.setAttribute('aria-expanded','false')
   button.className='rank'
   button.style.setProperty('--share',share)
   button.append(element('small',share),element('span',label),element('b',number(n)))
   box.append(button,info)
  })
  if(rows.length>5)box.append(action(all?'Show less':'Show more',()=>ranks(box,rows,!all,unit)))
 }
 const filter=find('.paths input'),mode=find('#mode'),more=find('#more-pages')
 let table=false,expanded=false
 function renderPages(){
  const list=find('#pages')
  list.replaceChildren()
  const q=filter.value.trim().toLowerCase()
  const pages=data.paths.filter(p=>(p.path+' '+p.title).toLowerCase().includes(q))
  if(!pages.length)list.textContent='No matching pages'
  more.hidden=pages.length<=5
  more.textContent=expanded?'Show less':'Show more'
  const grid=element('table')
  if(table&&pages.length){
   const head=grid.createTHead().insertRow()
   for(const title of ['Path','Title','Entries','Views'])head.append(element('th',title))
   list.append(grid)
  }
  for(const page of pages.slice(0,expanded?pages.length:5)){
   const values=data.series.map(([day])=>page.trend[day.replace(/[-T]/g,'')]||0)
   const max=Math.max(...values)
   const peak=data.series[values.indexOf(max)][0]
   const info=element('div',page.title+' · '+number(page.sessions)+' entries · Peak '+number(max)+' views on '+date(peak)+(page.seconds==null?' · No timing samples yet':' · Average visible time '+Math.floor(page.seconds/60)+'m '+page.seconds%60+'s'))
   info.hidden=true
   info.className='insight'
   const button=action(page.path,()=>{
    info.hidden=!info.hidden
    button.setAttribute('aria-expanded',String(!info.hidden))
   })
   button.setAttribute('aria-expanded','false')
   if(table){
    const row=grid.insertRow()
    row.insertCell().append(button)
    for(const val of [page.title,number(page.sessions),number(page.views)])row.insertCell().textContent=val
    const cell=grid.insertRow().insertCell()
    cell.colSpan=4
    cell.append(info)
   }else{
    button.className='pathline'
    const ns='http://www.w3.org/2000/svg'
    const svg=document.createElementNS(ns,'svg')
    svg.setAttribute('viewBox','0 0 360 40')
    svg.setAttribute('preserveAspectRatio','none')
    svg.setAttribute('aria-hidden','true')
    const line=document.createElementNS(ns,'polyline')
    const points=values.length===1?[values[0],values[0]]:values
    line.setAttribute('points',points.map((v,i)=>[360*i/(points.length-1),38-35*v/Math.max(1,max)]).join(' '))
    line.setAttribute('stroke','currentColor')
    line.setAttribute('stroke-width','2')
    line.setAttribute('vector-effect','non-scaling-stroke')
    line.setAttribute('fill','none')
    svg.append(line)
    button.replaceChildren(element('span',page.path),svg,element('b',number(page.views)+(page.views===1?' view':' views')))
    list.append(button,info)
   }
  }
 }
 filter.oninput=()=>{expanded=false;renderPages()}
 mode.onclick=()=>{table=!table;mode.setAttribute('aria-pressed',String(table));renderPages()}
 more.onclick=()=>{expanded=!expanded;renderPages()}
 const [from,to]=modal.querySelectorAll('#dates input')
 const iso=t=>new Date(t).toISOString().slice(0,10)
 let today=iso(Date.now()+330*60000)
 const dayMs=86400000
 from.max=to.max=today
 const hourly=find('#hourly')
 hourly.onclick=()=>{
  hourly.setAttribute('aria-pressed',String(hourly.getAttribute('aria-pressed')!=='true'))
  load()
 }
 let query
 function custom(start,end){
  if(start>end||end>today||Date.parse(end)-Date.parse(start)>=365*dayMs){
   find('[role=status]').textContent='Choose up to 365 days ending today or earlier.'
   return
  }
  days=null
  from.value=start
  to.value=end
  ranges.forEach(b=>b.setAttribute('aria-pressed','false'))
  load()
 }
 find('#dates').onsubmit=e=>{e.preventDefault();custom(from.value,to.value)}
 modal.querySelectorAll('[data-shift]').forEach(btn=>btn.onclick=()=>{
  if(!from.value||!to.value)return
  const start=Date.parse(from.value),end=Date.parse(to.value)
  const step=(end-start+dayMs)*Number(btn.dataset.shift)
  const next=Math.min(end+step,Date.parse(today))
  custom(iso(next-(end-start)),iso(next))
 })
 modal.querySelectorAll('[data-current]').forEach(btn=>btn.onclick=()=>{
  const d=new Date(today)
  custom(btn.dataset.current==='week'?iso(+d-((d.getUTCDay()+6)%7)*dayMs):today.slice(0,8)+'01',today)
 })
 async function load(quiet=false){
  if(days){from.value=iso(Date.parse(today)-(days-1)*dayMs);to.value=today}
  query=days?'days='+days:'from='+from.value+'&to='+to.value
  hourly.disabled=Date.parse(to.value)-Date.parse(from.value)>=7*dayMs
  if(hourly.disabled)hourly.setAttribute('aria-pressed','false')
  if(hourly.getAttribute('aria-pressed')==='true')query+='&interval=hour'
  find('[data-shift="1"]').disabled=to.value===today
  request?.abort()
  request=new AbortController()
  const {signal}=request
  const status=find('[role=status]')
  if(!quiet){
   status.textContent='Loading traffic…'
   find('#export-traffic').hidden=true
   find('#report').hidden=true
   find('#period').textContent=''
   find('#freshness').textContent=''
  }
  find('.retry').hidden=true
  try{
   const response=await fetch('/api/visitors?'+query,{signal,cache:'no-store'})
   if(response.status!==200)throw Error()
   const next=await response.json()
   if(signal.aborted)return
   find('#freshness').textContent='Updated '+new Date().toLocaleTimeString('en-GB')
   if(quiet&&!find('#report').hidden&&JSON.stringify(next)===JSON.stringify(data))return
   data=next
   if(!data.totals.some(Boolean)){
    find('#export-traffic').hidden=true
   find('#report').hidden=true
    status.textContent='No visits recorded for this period yet.'
    return
   }
   status.textContent=''
   render()
   find('#export-traffic').hidden=false
   renderInsights(data,{find,ranks,element,action,number,custom,hourly})
   data.audience.forEach((rows,i)=>ranks(boxes[i+2],rows))
  }catch{
   if(signal.aborted)return
   status.textContent='Traffic reports are temporarily unavailable.'
   find('.retry').hidden=false
  }
 }
 const ranges=modal.querySelectorAll('[data-days]')
 ranges.forEach(btn=>btn.onclick=()=>{
  ranges.forEach(b=>b.setAttribute('aria-pressed',String(btn===b)))
  days=Number(btn.dataset.days)
  load()
 })
 trigger.onclick=()=>{modal.showModal();load()}
 modal.onclose=()=>request?.abort()
 find('.retry').onclick=()=>load()
 document.addEventListener('traffic-recorded',()=>sync(true))
 document.addEventListener('visibilitychange',()=>sync())
 new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting
  if(visible)sync()
 }).observe(trigger)
 setInterval(()=>sync(),15000)
 sync(true)
}
