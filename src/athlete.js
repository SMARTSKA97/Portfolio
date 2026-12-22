const root=document.querySelector('#athlete')
const $=selector=>root.querySelector(selector)
const weeks=JSON.parse(root.dataset.weeks)
const groups=[...root.querySelectorAll('[data-group]')]
const ranges=[...root.querySelectorAll('[data-range]')]
const cards=[...root.querySelectorAll('[data-metric]')]
const totals=new Set(['distance','duration','elevation','sessions','load','active'])
const date=day=>new Date(day+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'})
const number=n=>n.toLocaleString('en-US',{maximumFractionDigits:1})
const mean=values=>values.length?values.reduce((a,b)=>a+b,0)/values.length:null
const field=$('.ath-field'),plot=$('#trend-plot')
let period=weeks.length,card=cards[0],selected=period-1
let rows,values,average
function format(item,n){
 if(!Number.isFinite(n))return 'No data'
 const {metric,unit}=item.dataset
 if(metric==='duration'||metric==='sleep'){
  const m=Math.round(metric==='sleep'?n/60:n)
  return Math.floor(m/60).toLocaleString('en-US')+'h '+String(m%60).padStart(2,'0')+'m'
 }
 return (metric==='form'&&n>0?'+':'')+number(metric==='steps'?Math.round(n):n)+(unit?' '+unit:'')
}
let mode='ridge',peak=0
const styles=root.querySelectorAll('[data-view]')
// A slope-limited cubic stays between adjacent samples and leaves gaps intact.
function series(data,x,y){
 const delta=i=>Number.isFinite(data[i])&&Number.isFinite(data[i+1])?y(data[i+1])-y(data[i]):0
 function slope(i){
  const a=delta(i-1),b=delta(i)
  return a*b>0?2*a*b/(a+b):0
 }
 return data.map((v,i)=>{
  if(!Number.isFinite(v))return ''
  if(!Number.isFinite(data[i-1]))return 'M'+x(i)+' '+y(v)
  const dx=(x(i)-x(i-1))/3
  return `C${x(i-1)+dx} ${y(data[i-1])+slope(i-1)/3} ${x(i)-dx} ${y(v)-slope(i)/3} ${x(i)} ${y(v)}`
 }).join('')
}
function spark(item,data){
 const valid=data.filter(Number.isFinite)
 const min=Math.min(...valid),max=Math.max(...valid)
 const x=i=>4+88*i/(period-1),y=v=>min===max?18:31-(v-min)*26/(max-min)
 const path=series(data,x,y)
 const last=data.findLastIndex(Number.isFinite)
 const bars=['sessions','active','steps','duration','load','sdnn'].includes(item.dataset.metric)
 item.querySelector('svg').innerHTML=bars?data.map((n,i)=>Number.isFinite(n)?
  `<rect x="${(i+.15)*96/period}" y="${33-30*n/(max||1)}" width="${.7*96/period}" height="${30*n/(max||1)}" rx="2" fill="currentColor" opacity="${.4+.6*(i+1)/period}"/>`:'').join(''):
  `<path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="${path}"/>`+
  (last<0?'':`<circle cx="${x(last)}" cy="${y(data[last])}" r="3.4" fill="currentColor"/>`)
}
function draw(){
 const w=field.clientWidth,h=field.clientHeight
 if(!w)return
 const valid=values.filter(Number.isFinite)
 const bottom=Math.min(0,...valid),top=Math.max(0,...valid)
 const step=(top-bottom||1)/4
 const precision=10**Math.floor(Math.log10(step))
 const interval=Math.ceil(step/precision*2)*precision/2
 const low=Math.floor(bottom/interval)*interval
 const high=Math.max(low+4*interval,Math.ceil(top/interval)*interval)
 const x=i=>(i+.5)*w/period,y=v=>(high-v)*h/(high-low)
 const ticks=Array.from({length:Math.round((high-low)/interval)+1},(_,i)=>high-i*interval)
 $('#ath-axis').replaceChildren(...ticks.map(v=>{
  const el=document.createElement('div')
  el.textContent=number(v)
  return el
 }))
 const curve=series(values,x,y)
 const stride=Math.max(1,Math.ceil(62*period/w))
 const labels=rows.map((row,i)=>{
  if((period-1-i)%stride!==0)return ''
  const pos=Math.max(22,Math.min(w-22,x(i)))
  return `<text x="${pos}" y="${h+20}" text-anchor="middle" fill="var(--muted)" font-size="11">${date(row.to)}</text>`
 }).join('')
 const points=values.map((v,i)=>Number.isFinite(v)?`<circle cx="${x(i)}" cy="${y(v)}" r="3.5" fill="var(--bg)" stroke="var(--tone)" stroke-width="2"/>`:'').join('')
 const contours=Array.from({length:19},(_,i)=>{
  const k=(i+1)/20
  return `<path d="${curve}" transform="translate(0 ${y(0)*k}) scale(1 ${1-k})" fill="none" stroke="url(#spectrum)" opacity="${.44*(1-k)}" vector-effect="non-scaling-stroke"/>`
 }).join('')
 const bw=Math.min(74,w/period*.65)
 const bars=values.map((v,i)=>{
  if(!Number.isFinite(v))return ''
  const top=Math.min(y(v),y(0)),height=Math.abs(y(v)-y(0))
  return `<g class="column" style="--delay:${i*28}ms;transform-origin:${x(i)}px ${y(0)}px">
   <rect x="${x(i)-bw/2}" y="${top}" width="${bw}" height="${height}" rx="${Math.min(7,height/2)}" fill="url(#bar-paint)"/>
   <path d="M${x(i)-bw*.4} ${y(v)}h${bw*.8}" stroke="var(--tone)" stroke-width="3" stroke-linecap="round"/></g>`
 }).join('')
 const line=$('#ath-line')
 line.setAttribute('viewBox','0 0 '+w+' '+h)
 line.innerHTML=`<defs>
 <linearGradient id="spectrum"><stop stop-color="var(--secondary)"/><stop offset=".67" stop-color="var(--tone)"/></linearGradient>
 <linearGradient id="bar-paint" x2="0" y2="1"><stop stop-color="var(--tone)" stop-opacity=".85"/><stop offset="1" stop-color="var(--secondary)" stop-opacity=".18"/></linearGradient>
 <pattern id="ath-dots" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="var(--muted)" opacity=".24"/></pattern></defs>
 <rect width="${w}" height="${h}" fill="url(#ath-dots)"/>
 ${ticks.map(v=>`<path d="M0 ${y(v)}H${w}" stroke="${v===0?'var(--muted)':'var(--line)'}"/>`).join('')}
 ${labels}
 ${mode==='bars'?bars:`<g class="ridges">${contours}</g><path class="crest" d="${curve}" pathLength="1" stroke="url(#spectrum)" fill="none" stroke-width="3" stroke-linecap="round"/>${points}`}
 ${average===null?'':`<path d="M0 ${y(average)}H${w}" stroke="var(--muted)" stroke-dasharray="5 6"/>`}
 <g id="ath-cursor"></g>`
 cursor=i=>{
  const v=values[i]
  $('#ath-cursor').innerHTML=`<path d="M${x(i)} 0V${h}" stroke="var(--tone)" opacity=".6" stroke-dasharray="3 3"/>
  ${Number.isFinite(v)?`<g transform="translate(${x(i)} ${y(v)})"><circle r="13" fill="var(--tone)" opacity=".17"/><circle r="6" fill="var(--tone)" stroke="var(--bg)" stroke-width="2"/></g>`:''}`
 }
 cursor(selected)
}
let cursor=()=>{}
function inspect(i){
 selected=i
 const row=rows[i],v=row[card.dataset.metric]
 $('#week-date').textContent=date(row.from)+' – '+date(row.to)
 $('#week-value').textContent=format(card,v)
 const prev=rows[i-1]?.[card.dataset.metric]
 const delta=Number.isFinite(v)&&Number.isFinite(prev)?v-prev:null
 const change=delta===null?'':format(card,Math.abs(delta)).replace(/^\+/,'').replace(/^0h 0?/,'')
 $('#week-change').textContent=delta===null?'':format(card,v)===format(card,prev)?'Same as last week':(delta>0?'↑ ':'↓ ')+change+' vs prior week'
 ;[...plot.children].forEach((el,j)=>el.setAttribute('aria-pressed',String(j===i)))
 cursor(i)
 ;[...$('#ath-blocks').children].forEach((el,j)=>el.setAttribute('aria-pressed',String(j===i)))
}
function render(){
 rows=weeks.slice(-period)
 const {category,metric}=card.dataset
 $('.ath-board').dataset.section=category
 for(const g of groups)g.setAttribute('aria-pressed',String(g.dataset.group===category))
 for(const r of ranges)r.setAttribute('aria-pressed',String(+r.dataset.range===period))
 for(const item of cards){
  item.hidden=item.dataset.category!==category
  item.setAttribute('aria-pressed',String(item===card))
  if(item.hidden)continue
  const key=item.dataset.metric
  const data=rows.map(row=>row[key])
  const valid=data.filter(Number.isFinite)
  const value=totals.has(key)&&valid.length?valid.reduce((a,b)=>a+b,0):mean(valid)
  item.querySelector('strong').textContent=format(item,value)
  spark(item,data)
 }
 const factor=metric==='duration'?60:metric==='sleep'?3600:1
 values=rows.map(row=>Number.isFinite(row[metric])?row[metric]/factor:null)
 const valid=values.filter(Number.isFinite)
 average=mean(valid)
 peak=values.indexOf(Math.max(...valid))
 const best=$('#best-week')
 best.disabled=peak<0
 best.textContent=peak<0?'No readings':'Peak · '+format(card,rows[peak][metric])+' ↗'
 best.onclick=()=>inspect(peak)
 const label=card.querySelector('.metric-label').textContent
 const units=factor>1?'hours':card.dataset.unit
 $('#metric-name').textContent=label+' · '+(totals.has(metric)?'total':'avg')
 const display=card.querySelector('strong').textContent
 $('#metric-value').textContent=display
 $('#ath-dates').textContent=date(rows[0].from)+' – '+date(rows.at(-1).to)+(units?' · '+units:'')
 $('#ath-mean').textContent=average===null?'No readings':'Weekly mean '+format(card,average*factor)
 plot.replaceChildren(...rows.map((row,i)=>{
  const el=document.createElement('button')
  el.type='button'
  el.setAttribute('aria-label',date(row.from)+' – '+date(row.to)+', '+label+' '+format(card,row[metric]))
  el.onfocus=el.onclick=el.onpointerenter=()=>inspect(i)
  el.onkeydown=event=>{
   if(!['ArrowLeft','ArrowRight'].includes(event.key))return
   event.preventDefault()
   plot.children[i+(event.key==='ArrowRight'?1:-1)]?.focus()
  }
  return el
 }))
 const active=rows.reduce((a,r)=>a+r.active,0)
 const percent=Math.round(active/(7*period)*100)+'%'
 $('#ath-ring').dataset.text=percent
 $('#ath-ring').style.setProperty('--filled',percent)
 $('#ath-days').textContent=active+' of '+period*7
 $('#ath-blocks').replaceChildren(...rows.map((row,i)=>{
  const column=document.createElement('button')
  column.type='button'
  column.onclick=column.onfocus=column.onpointerenter=()=>inspect(i)
  column.title=date(row.from)+' – '+date(row.to)+' · '+row.active+' active days'
  column.setAttribute('aria-label',column.title)
  for(let i=0;i<7;i++){
   const block=document.createElement('i')
   if(i<row.active)block.className='done'
   column.append(block)
  }
  return column
 }))
 draw()
 inspect(selected)
}
for(const button of styles)button.onclick=()=>{
 mode=button.dataset.view
 for(const option of styles)option.setAttribute('aria-pressed',String(button===option))
 draw()
}
for(const g of groups)g.onclick=()=>{card=cards.find(c=>c.dataset.category===g.dataset.group);render()}
for(const r of ranges)r.onclick=()=>{period=+r.dataset.range;selected=period-1;render()}
for(const c of cards)c.onclick=()=>{card=c;render()}
render()
new ResizeObserver(draw).observe(field)
