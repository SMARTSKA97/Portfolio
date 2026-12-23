const thresholds=[10,25,50,100,250,500,1000,2500,5000,10000,25000,50000,100000]
const number=n=>n.toLocaleString()
export function milestones(views){
 const goals=thresholds.filter(n=>n<=views)
 for(let n=200000;n<=views;n+=100000)goals.push(n)
 return {goals,next:thresholds.find(n=>n>views)??goals.at(-1)+100000}
}

export function unlockDates(rows,goals,views){
 let sum=0
 const dates=[]
 for(const {day,views:count} of rows){
  sum+=count
  while(goals[dates.length]<=sum)dates.push(day)
 }
 // A partial archive cannot reliably date earlier crossings.
 return sum>=views?dates:[]
}

export function setupMilestones(find){
 const history=find('#history'),list=find('#badges'),bar=find('#view-goal')
 let last,earned=[],revision=0,timer
 async function timeline(){
  const id=++revision
  list.replaceChildren()
  if(!earned.length){list.textContent='The first badge unlocks at 10 views.';return}
  list.textContent='Loading milestones…'
  let dates=[]
  try{
   const response=await fetch('/api/visitors?summary=milestones')
   if(response.ok)dates=unlockDates(await response.json(),earned,last)
  }catch{}
  if(id!==revision)return
  list.replaceChildren()
  earned.forEach((goal,i)=>{
   const item=document.createElement('li'),badge=document.createElement('b'),date=document.createElement('small')
   badge.textContent='◆ '+number(goal)+' views'
   date.textContent=dates[i]?new Date(dates[i]+'T00:00:00Z').toLocaleDateString('en-GB',{dateStyle:'medium',timeZone:'UTC'}):'Date unavailable'
   item.append(badge,date)
   list.prepend(item)
  })
 }
 history.addEventListener('show-history',timeline)
 return views=>{
  if(views===last)return
  const {goals,next}=milestones(views)
  const changed=goals.length!==earned.length
  if(last!==undefined&&views>last&&changed&&goals.length){
   const notice=find('#unlocked')
   notice.textContent='✦ '+number(goals.at(-1))+' views reached!'
   clearTimeout(timer)
   timer=setTimeout(()=>notice.textContent='',7000)
  }
  last=views
  earned=goals
  find('#waiting').hidden=true
  find('#view-track').hidden=false
  find('#goal').textContent=number(views)+' / '+number(next)
  bar.setAttribute('aria-valuemax',String(next))
  bar.setAttribute('aria-valuenow',String(views))
  bar.querySelector('i').style.width=100*views/next+'%'
  find('#remaining').textContent=Math.floor(100*views/next)+'% · '+number(next-views)+' more to go'
  history.querySelector('h3').textContent='Milestone history · '+goals.length+' earned'
  if(changed&&!find("#awards-panel").hidden)timeline()
 }
}
