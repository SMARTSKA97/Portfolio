const el=id=>document.getElementById(id)
let filter='new',offset=0,busy=false
function add(parent,tag,text){
 const node=document.createElement(tag)
 node.textContent=text
 parent.append(node)
 return node
}
const duration=n=>n==null?'—':Math.floor(n/60)+'m '+n%60+'s'
function analytics({insights,series,totals,paths}){
 const metrics=el('metrics')
 metrics.replaceChildren()
 const previous=insights.previous[2]
 const change=previous?new Intl.NumberFormat('en',{style:'percent',signDisplay:'always'}).format(totals[2]/previous-1):'No baseline'
 for(const [name,value] of [['Views',totals[2]],['Change',change],['Avg session',duration(insights.sessionSeconds)],['Avg page',duration(insights.seconds)]]){
  add(add(metrics,'div',name),'strong',value)
 }
 const trend=el('trend')
 trend.replaceChildren()
 const max=Math.max(1,...series.map(row=>row[3]))
 for(const [date,,,views] of series){
  const bar=add(trend,'i','')
  bar.style.height=views?100*views/max+'%':'0'
  bar.title=date+' · '+views+' views'
  bar.setAttribute('role','img')
  bar.setAttribute('aria-label',bar.title)
 }
 const pages=el('pages')
 pages.replaceChildren()
 for(const page of paths.filter(p=>p.views>=10&&p.seconds!=null).sort((a,b)=>a.seconds-b.seconds).slice(0,5)){
  const row=add(pages,'div',page.path)
  row.className='row'
  add(row,'span',page.views+' views · '+duration(page.seconds))
 }
 if(!pages.children.length)pages.textContent='Waiting for more timed visits.'
}
function render({counts,rows}){
 const totals=Object.fromEntries(counts.map(c=>[c.status,c.n]))
 totals.all=counts.reduce((sum,c)=>sum+c.n,0)
 const filters=el('filters'),inbox=el('inbox')
 filters.replaceChildren()
 inbox.replaceChildren()
 for(const state of ['new','reviewed','resolved','all']){
  const button=add(filters,'button',state.toUpperCase()+' · '+(totals[state]||0))
  button.setAttribute('aria-pressed',String(state===filter))
  button.onclick=()=>load(state,0)
 }
 for(const item of rows){
  const card=add(inbox,'article','')
  add(card,'small',item.page+' · '+item.created_at+' UTC · '+item.status)
  add(card,'strong',item.topic+(item.rating?' · '+item.rating+'/5':''))
  add(card,'p',item.message)
  for(const [status,label] of [['new','Reopen'],['reviewed','Mark reviewed'],['resolved','Resolve']]){
   if(item.status!==status)add(card,'button',label).onclick=()=>load(filter,offset,{id:item.id,status})
  }
 }
 if(!rows.length)inbox.textContent='No messages in this view.'
 el('prev').disabled=!offset
 el('next').disabled=offset+20>=(totals[filter]||0)
}
async function load(state=filter,start=offset,action={},refresh=false){
 if(busy)return
 busy=true
 el('notice').textContent='Loading…'
 try{
  const res=await fetch('/api/owner',{method:'POST',redirect:'error',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({filter:state,offset:start,...action})})
  if(!res.ok)throw Error()
  const data=await res.json()
  filter=state
  offset=start
  render(data)
  el('panel').hidden=false
  el('notice').textContent=action.id?'Status updated.':''
  if(refresh){
   try{analytics(await (await fetch('/api/visitors?days='+el('days').value)).json())}
   catch{el('notice').textContent='Traffic unavailable. Refresh to retry.'}
  }
 }catch{
  el('panel').hidden=true
  el('inbox').replaceChildren()
  el('notice').textContent='Dashboard unavailable. Check Cloudflare Access and reload to sign in.'
 }finally{busy=false}
}
el('prev').onclick=()=>load(filter,offset-20)
el('next').onclick=()=>load(filter,offset+20)
el('refresh').onclick=el('days').onchange=()=>load(filter,offset,{},true)
el('lock').onclick=()=>location.replace('/cdn-cgi/access/logout')
window.addEventListener('pagehide',()=>{el('panel').hidden=true;el('inbox').replaceChildren()})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
load('new',0,{},true)
