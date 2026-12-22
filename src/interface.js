const $=s=>document.querySelector(s)
const menu=$('#menu'), nav=$('#nav'), palette=$('#palette'), input=palette.querySelector('input')
function toggle(open){
 menu.setAttribute('aria-expanded',String(open))
 nav.classList.toggle('open',open)
 document.body.classList.toggle('drawer',open)
 if(open){nav.querySelector('a').focus();more.open=true}else more.open=false
}
$('#evolving')?.addEventListener('click',()=>{
 toggle(false)
 $('#status-dialog').showModal()
})
menu.onclick=()=>toggle(!nav.classList.contains('open'))
function search(){
 toggle(false)
 palette.showModal()
 input.focus()
 input.select()
}
$('#search').onclick=search
document.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();search()}
 if(e.key==='Escape'&&nav.classList.contains('open')){toggle(false);menu.focus()}
})
const more=$('#more')
function recent(){
 try{
 const last=JSON.parse(sessionStorage.visited||'[]')
 const links=[...palette.querySelectorAll('#results>a')]
 const recent=$('#recent')
 for(const path of last.filter(x=>x!==location.pathname)){
  const a=links.find(a=>a.pathname.replace(/\/$/,'')===path.replace(/\/$/,''))
  if(a){if(!recent.childElementCount)recent.innerHTML='<small>Recently viewed</small>';recent.append(a.cloneNode(true))}
 }
 sessionStorage.visited=JSON.stringify([...new Set([location.pathname,...last])].slice(0,4))
 }catch{}
}
recent()
const options=()=>[...palette.querySelectorAll('#results a,#results button')].filter(a=>!a.hidden&&a.offsetHeight)
input.oninput=()=>{
 const q=input.value.trim().toLowerCase()
 $('#recent').hidden=!!q
 const items=[...palette.querySelectorAll('#results>a,#results>button')]
 const direct=items.filter(a=>(a.textContent+' '+(a.dataset.terms||'')).toLowerCase().includes(q))
 for(const a of items){
  if(direct.length||q.length<4){
   a.hidden=!direct.includes(a)
   continue
  }
  let at=0
  for(const c of a.textContent.toLowerCase())if(c===q[at])at++
  a.hidden=at!==q.length
 }
 for(const title of palette.querySelectorAll('#results>small')){
  let next=title.nextElementSibling
  while(next&&next.tagName!=='SMALL'&&next.hidden)next=next.nextElementSibling
  title.hidden=!next||next.tagName==='SMALL'
 }
 palette.querySelector('p').hidden=options().length>0
}
palette.onkeydown=e=>{
 const matches=options()
 if(e.key==='Enter'&&e.target===input){e.preventDefault();matches[0]?.click()}
 if(['ArrowDown','ArrowUp'].includes(e.key)&&matches.length){
  e.preventDefault()
  const i=matches.indexOf(document.activeElement)
  matches[e.key==='ArrowDown'?(i+1)%matches.length:(i<=0?matches.length-1:i-1)].focus()
 }
}
palette.addEventListener('click',e=>{if(e.target.closest('a'))palette.close()})
$('[data-action=theme]').onclick=()=>{$('#theme').click();palette.close()}
async function copy(btn,text){
 const old=btn.textContent
 try{await navigator.clipboard.writeText(text);btn.textContent='Copied';setTimeout(()=>btn.textContent=old,1500)}
 catch{btn.textContent=text}
}
document.addEventListener('click',e=>{
 const btn=e.target.closest('[data-copy],[data-address]')
 if(btn)copy(btn,btn.dataset.copy||btn.dataset.address)
 if(!nav.classList.contains('open')&&!more.contains(e.target))more.open=false
})
document.addEventListener('keydown',e=>{if(e.key==='Escape')more.open=false})
const url=new URL(location.href)
const filter=$('#filter')
if(filter){
 const gallery=$('.gallery')
 const controls=[['q',filter],['category',$('#category')],['tool',$('#technology')]]
 for(const [key,control] of controls)control.value=url.searchParams.get(key)||''
 let featured=url.searchParams.has('featured'),list=url.searchParams.get('view')==='list'
 try{if(!url.searchParams.has('view'))list=localStorage.layout==='list'}catch{}
 const groups=[...document.querySelectorAll('.project-group')]
 function openFromHash(){
  const target=groups.find(group=>'#'+group.id===location.hash)
  if(target&&!target.hidden)target.open=true
 }
 addEventListener('hashchange',openFromHash)
 for(const group of groups)group.addEventListener('toggle',()=>{
  if(group.open)history.replaceState(null,'','#'+group.id)
 })
 function refresh(){
  let n=0
  const words=filter.value.toLowerCase().split(/[\s-]+/).filter(Boolean)
  const category=$('#category').value,tool=$('#technology').value
  for(const group of groups){
   let matches=0
   for(const row of group.querySelectorAll('[data-search]')){
    const text=row.dataset.search.toLowerCase()+' '+row.dataset.category.toLowerCase()
    row.hidden=!!((featured&&row.dataset.star!=='true')||(category&&category!==row.dataset.category)||(tool&&!JSON.parse(row.dataset.tags).includes(tool))||!words.every(word=>text.includes(word)))
    if(!row.hidden)matches++
   }
   group.querySelector('summary small').textContent=matches
   group.hidden=!matches
   n+=matches
  }
  if(!groups.some(g=>g.open&&!g.hidden)){
   const first=groups.find(g=>!g.hidden)
   if(first)first.open=true
  }
  for(const [key,c] of controls)c.value?url.searchParams.set(key,c.value):url.searchParams.delete(key)
  featured?url.searchParams.set('featured','1'):url.searchParams.delete('featured')
  url.searchParams.set('view',list?'list':'grid');url.hash=location.hash
  gallery.classList.toggle('list',list)
  $('#professional').classList.toggle('compact',list)
  $('#view').textContent=list?'Grid view':'List view'
  $('#featured').setAttribute('aria-pressed',String(featured))
  $('#count').textContent=n?n+' project'+(n===1?'':'s'):'No matches'
  history.replaceState(null,'',url)
 }
 for(const [,c] of controls)c.oninput=c.onchange=refresh
 $('#reset').onclick=()=>{featured=false;controls.forEach(([,c])=>c.value='');refresh()}
 $('#featured').onclick=()=>{featured=!featured;refresh()}
 $('#view').onclick=()=>{list=!list;try{localStorage.layout=list?'list':'grid'}catch{}refresh()}
 refresh()
 openFromHash()
 gallery.addEventListener('click',()=>{try{sessionStorage.projectList=JSON.stringify([location.search,scrollY])}catch{}})
 try{const [query,y]=JSON.parse(sessionStorage.projectList||'[]');if(!location.hash&&query===location.search)requestAnimationFrame(()=>scrollTo({top:y,behavior:'instant'}))}catch{}
}
try{
 if($('#all-work'))$('#all-work').href='/projects'+(JSON.parse(sessionStorage.projectList||'[]')[0]||'')
}catch{}
for(const item of document.querySelectorAll('[data-skill]'))if(item.dataset.skill===url.searchParams.get('skill')){item.open=true;item.scrollIntoView({block:'center'})}
let prevY=0
addEventListener('scroll',()=>{
 if(Math.abs(prevY-scrollY)>8){
 $('#bar').classList.toggle('away',scrollY>prevY&&scrollY>140&&!nav.classList.contains('open')&&!more.open)
 prevY=scrollY
 }
},{passive:true})
if($('.hero')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
 $('.hero').onpointermove=e=>$('.hero>svg').style.translate=((e.clientX/innerWidth-.5)*18)+'px 0'
}
$('.copy')?.addEventListener('click',async e=>{
 const email=e.currentTarget.dataset.email
 try{await navigator.clipboard.writeText(email);$('#feedback').textContent='Email copied.'}
 catch{$('#feedback').textContent=email}
})
function progress(){
 const range=document.documentElement.scrollHeight-innerHeight
 $('#progress').style.transform='scaleX('+(range>0?Math.min(1,Math.max(0,scrollY/range)):0)+')'
 $('#back').hidden=scrollY<450
}
addEventListener('scroll',progress,{passive:true})
addEventListener('resize',progress)
progress()
if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&'IntersectionObserver' in window){
 const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
  if(entry.isIntersecting){entry.target.classList.add('arrive');observer.unobserve(entry.target)}
 }))
 document.querySelectorAll('main section,.row,.entry').forEach(e=>{if(e.getBoundingClientRect().top>innerHeight)observer.observe(e)})
}

matchMedia('(max-width: 1000px)').addEventListener('change',()=>toggle(false))
addEventListener('pageshow',()=>toggle(false))
