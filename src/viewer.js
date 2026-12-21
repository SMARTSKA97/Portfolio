const $=s=>document.querySelector(s)
const search=$('#cert-search'),issuer=$('#issuer'),viewer=$('#viewer')
if(viewer){
 const rows=[...document.querySelectorAll('.credentials .entry')]
 const url=new URL(location.href)
 let items=[],index=0
 function update(){
  for(const row of rows)row.hidden=!!((issuer.value&&issuer.value!==row.dataset.issuer)||!row.dataset.keywords.toLowerCase().includes(search.value.trim().toLowerCase()))
  items=rows.filter(r=>!r.hidden&&r.querySelector('template'))
  const n=rows.filter(r=>!r.hidden).length
  $('#cert-count').textContent=n===0?'No matches':n+' credential'+(n===1?'':'s')
  for(const [k,v] of [['q',search.value],['issuer',issuer.value]])v?url.searchParams.set(k,v):url.searchParams.delete(k)
  history.replaceState(null,'',url)
 }
 function show(i){
  if(!items.length)return
  index=(i+items.length)%items.length
  const row=items[index]
  const content=$('#document')
  content.replaceChildren(row.querySelector('template').content.cloneNode(true))
  const media=content.querySelector('[data-src]')
  media.src=media.dataset.src
  $('#position').textContent=(index+1)+' / '+items.length
  $('#zoom').textContent='Zoom +'
  $('#zoom').hidden=media.tagName==='IFRAME'
  $('#prev').disabled=$('#next').disabled=items.length===1
  if(!viewer.open)viewer.showModal()
  viewer.scrollTop=0
  url.searchParams.set('open',row.dataset.id)
  history.replaceState(null,'',url)
 }
 function jump(id){
  if(!items.some(e=>e.dataset.id===id)){issuer.value=search.value='';update()}
  const n=items.findIndex(e=>e.dataset.id===id)
  if(n>=0)show(n)
 }
 for(const row of rows){
  const trigger=row.querySelector('[data-viewer]')
  if(!trigger)continue
  row.onclick=e=>{
   if(e.target.closest('a,button,dialog')||window.getSelection()?.toString())return
   trigger.click()
  }
 }
 for(const el of document.querySelectorAll('[data-viewer],[data-jump]'))el.onclick=()=>jump(el.dataset.viewer||el.dataset.jump)
 $('#prev').onclick=()=>show(index-1)
 $('#next').onclick=()=>show(index+1)
 $('#zoom').onclick=e=>e.target.textContent=$('.sheet').classList.toggle('zoom')?'Fit':'Zoom +'
 $('#full').onclick=e=>e.target.textContent=viewer.classList.toggle('full')?'Restore':'Fullscreen'
 $('#dismiss').onclick=()=>viewer.close()
 viewer.onclose=()=>{url.searchParams.delete('open');history.replaceState(null,'',url);$('#document').replaceChildren()}
 viewer.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();show(index+(e.key==='ArrowLeft'?-1:1))}}
 let start
 viewer.ontouchstart=e=>start=e.touches[0]
 viewer.ontouchend=e=>{
  if(!start||$('.sheet.zoom'))return
  const end=e.changedTouches[0],dx=end.clientX-start.clientX
  if(Math.abs(dx)>70&&Math.abs(dx)>Math.abs(end.clientY-start.clientY)*2)show(index+(dx<0?1:-1))
 }
 search.value=url.searchParams.get('q')||''
 issuer.value=url.searchParams.get('issuer')||''
 search.oninput=issuer.onchange=update
 $('#clear-certs').onclick=()=>{search.value=issuer.value='';update()}
 update()
 if(url.searchParams.has('open'))jump(url.searchParams.get('open'))
 for(const node of document.querySelectorAll('[data-expiry]')){
  const [year,month]=node.dataset.expiry.split('-').map(Number)
  const days=(Date.UTC(year,month,1)-Date.now())/86400000
  if(days<60)node.textContent=node.textContent.replace('Expires',days<=0?'Expired':'Expires soon ·')
 }
}
