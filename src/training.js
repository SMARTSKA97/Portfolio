const plot=document.querySelector('#plot')
const stats=JSON.parse(plot.dataset.activities)
const periods=[...document.querySelectorAll('#periods button')]
const measure=document.querySelector('#measure')
const snapshot=document.querySelector('#snapshot').dateTime
const snapshotYear=Number(snapshot.slice(0,4))
let period=0
function refreshDate(){
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kolkata'}).format(new Date())
 const year=Number(today.slice(0,4))
 const date=new Date(snapshot+'T00:00:00Z').toLocaleDateString('en-GB',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'})
 periods[0].textContent='All time · through '+date
 periods[1].textContent=year===snapshotYear?'Year to date · '+snapshotYear:'Jan – '+date
 periods[2].textContent=String(snapshotYear-1)
 document.querySelector('#snapshot').textContent='Last supplied '+date+(today>snapshot?' · New activities are not synced':'')
}
function chart(){
 const key=Number(measure.value)
 const data=Object.entries(stats).map(([name,records])=>{
  const raw=records[period]?.[key]
  let value=Number(String(raw??0).replaceAll(',',''))
  if(raw&&key===2){
   const time=raw.replaceAll(',','')
   value=Number(time.match(/(\d+)h/)?.[1]||0)+Number(time.match(/(\d+)m/)?.[1]||0)/60
  }
  return {name,value,raw}
 })
 const max=Math.max(...data.map(d=>d.value),1)
 plot.replaceChildren()
 for(const {name,value,raw} of data){
  const row=document.createElement('div')
  const label=document.createElement('strong')
  label.textContent=name
  const track=document.createElement('div')
  track.className='track'
  const bar=document.createElement('div')
  bar.style.width=100*value/max+'%'
  track.append(bar)
  const text=document.createElement('output')
  text.textContent=raw==null?'No activity':value.toLocaleString('en-US',{maximumFractionDigits:2})
  row.append(label,track,text)
  plot.append(row)
 }
}
periods.forEach((btn,i)=>btn.onclick=()=>{
 period=i
 periods.forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)))
 document.querySelectorAll('.sessions').forEach((el,j)=>el.hidden=i!==j)
 chart()
})
measure.onchange=chart
refreshDate()
addEventListener('pageshow',refreshDate)
document.addEventListener('visibilitychange',refreshDate)
chart()
for(const btn of document.querySelectorAll('[data-award]')){
 btn.onclick=()=>{
  const popup=document.getElementById(btn.dataset.award)
  popup.showModal()
 }
}
