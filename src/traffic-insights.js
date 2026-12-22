let geography
const palette=['var(--accent)','#69b4dc','#c594ef','#f8ae76']
function csv(data){
 const rows=[['Group','Label','Daily visitors','Sessions or entries','Views','Count']]
 for(const row of data.series)rows.push(['Traffic',...row])
 for(const p of data.paths)rows.push(['Page',p.path,'',p.sessions,p.views])
 const groups=['Channel','Device','Source','Browser','System','Width','Country','Medium','Campaign','Referring domain','Landing page','Certificate','Link','Click by source','Visible seconds per page by source']
 const values=[data.channels,data.devices,...data.audience,data.insights.certificates,data.insights.clicks,data.insights.sourceClicks,data.insights.sourceTime]
 values.forEach((items,i)=>items.forEach(([label,n])=>rows.push([groups[i],label,'','','',n])))
 for(const [label,n] of Object.entries(data.insights.journey))rows.push(['Session funnel',label,'','','',n])
 rows.push(['Engagement','Average session seconds','','','',data.insights.sessionSeconds])
 for(const p of data.paths)if(p.seconds!=null)rows.push(['Page average seconds',p.path,'','','',p.seconds])
 rows.push(['Engagement','Average visible seconds','','','',data.insights.seconds])
 const quote=v=>'"'+String(v??'').replace(/"/g,'""')+'"'
 const blob=new Blob([rows.map(row=>row.map(quote).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'})
 const a=document.createElement('a')
 a.href=URL.createObjectURL(blob)
 a.download='traffic-'+data.startDate+'-'+data.endDate+'.csv'
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}

async function map(data,find){
 const svg=find('#world'),out=find('#place')
 const scores=new Map(data.insights.countries)
 const max=Math.max(...scores.values(),1)
 const names=new Intl.DisplayNames('en',{type:'region'})
 const hint=scores.size?'Select a country to see sessions':'No country reached five sessions'
 out.textContent=hint
 svg.replaceChildren()
 const stamp=String(Math.random())
 svg.dataset.render=stamp
 try{
  geography??=fetch('/traffic-map.json').then(r=>r.json())
  const shapes=await geography
  if(svg.dataset.render!==stamp)return
  for(const [code,d] of Object.entries(shapes)){
   const path=document.createElementNS(svg.namespaceURI,'path')
   const n=scores.get(code)
   path.setAttribute('d',d)
   path.style.fill=n?'color-mix(in srgb,var(--accent) '+(25+75*n/max)+'%,var(--line))':'var(--line)'
   const show=()=>{out.textContent=names.of(code)+' · '+(n?n+' sessions':'No public count')}
   path.onpointerenter=path.onclick=show
   svg.append(path)
  }
 }catch{geography=null;out.textContent='Map unavailable · See country list below'}
}

export function renderInsights(data,{find,ranks,element,action,number,custom,hourly}){
 const {insights,devices,paths,series,totals}=data
 find('#export-traffic').onclick=()=>csv(data)
 find('#compare').textContent='Compared with the preceding period starting '+insights.before+' · IST'
 insights.previous.forEach((prior,i)=>{
  const delta=prior?Math.round((totals[i]-prior)*100/prior):null
  find('[data-metric="'+i+'"] .delta').textContent=delta===null?'No baseline':(delta>0?'+':'')+delta+'%'
 })
 const daily=new Map()
 for(const [stamp,,,views] of series){
  const day=stamp.slice(0,10)
  daily.set(day,(daily.get(day)||0)+views)
 }
 const [peak,high]=[...daily].sort((a,b)=>b[1]-a[1])[0]
 find('#peak').textContent=number(high)+(high===1?' view':' views')
 find('#peak-day').textContent=peak
 const duration=insights.sessionSeconds
 find('#session-time').textContent=duration==null?'—':Math.floor(duration/60)+'m '+duration%60+'s'
 find('#timed-sessions').textContent=(insights.measuredSessions||0)+' measured sessions'
 const seconds=insights.seconds
 find('#engaged').textContent=seconds==null?'—':Math.floor(seconds/60)+'m '+seconds%60+'s'
 const target=[10,25,50,100,250,500,1000,2500,5000,10000,25000,50000,100000].find(n=>n>totals[2])||Math.ceil((totals[2]+1)/100000)*100000
 find('#goal').textContent=number(totals[2])+' / '+number(target)
 find('#view-goal').max=target
 find('#view-goal').value=totals[2]
 const heat=find('#heat')
 heat.replaceChildren()
 const show=(day,n)=>find('#heat-value').textContent=day+' · '+number(n)+(n===1?' view':' views')
 show(peak,high)
 let week
 for(const [day,n] of daily){
  const weekday=(new Date(day).getUTCDay()+6)%7
  if(!week||weekday===0){
   week=element('div')
   heat.append(week)
  }
  const b=action('',()=>{
   hourly.setAttribute('aria-pressed','true')
   custom(day,day)
   find('#dates').scrollIntoView({block:'nearest'})
  })
  b.setAttribute('aria-label',day+' · '+n+' views, show hourly')
  b.onfocus=b.onpointerenter=()=>show(day,n)
  b.style.gridRow=String(weekday+1)
  b.style.setProperty('--level',(n?20+80*Math.sqrt(n/high):0)+'%')
  week.append(b)
 }
 const journey=find('#journey-steps')
 journey.replaceChildren()
 const counts=insights.journey
 for(const [key,label] of Object.entries({start:'Sessions started',project:'Project opened',resume:'Résumé viewed',contact:'Contact viewed'})){
  const n=counts[key]||0
  const percent=counts.start?Math.round(100*n/counts.start):null
  const row=element('div',label)
  row.style.setProperty('--ratio',Math.min(100,percent||0)+'%')
  row.append(element('b',number(n)+(percent===null?'':' · '+percent+'%')))
  journey.append(row)
 }
 const projects=paths.filter(p=>p.path.startsWith('/projects/')).map(p=>[p.title,p.views])
 ranks(find('#project-ranks'),projects,false,'views')
 ranks(find('#cert-ranks'),insights.certificates,false,'interactions')
 ranks(find('#click-ranks'),insights.clicks,false,'clicks')
 ranks(find('#source-clicks'),insights.sourceClicks,false,'clicks')
 const times=find('#source-time')
 times.replaceChildren()
 if(!insights.sourceTime.length)times.textContent='No measured pages yet'
 for(const [label,value] of insights.sourceTime){
  const row=element('div',label)
  row.className='rank'
  row.append(element('b',value+'s'))
  times.append(row)
 }
 const total=devices.reduce((a,b)=>a+b[1],0)
 const center=find('#ring strong'),legend=find('#legend')
 center.textContent=number(total)
 legend.replaceChildren()
 let offset=0
 const colors=devices.map(([label,n],i)=>{
  const start=offset
  offset+=100*n/total
  const b=action(label,()=>{center.textContent=number(n)})
  b.style.borderLeft='3px solid '+palette[i]
  b.append(element('span',Math.round(100*n/total)+'%'))
  b.onpointerenter=b.onfocus=b.onclick
  b.onpointerleave=b.onblur=()=>{center.textContent=number(total)}
  legend.append(b)
  return palette[i]+' '+start+'% '+offset+'%'
 })
 find('#ring').style.background=colors.length?'conic-gradient('+colors.join(',')+')':'var(--line)'
 map(data,find)
}
