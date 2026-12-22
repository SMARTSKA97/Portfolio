const demo=document.querySelector('.demo')
if(demo){
 const type=demo.dataset.demo
 const controls=[...demo.querySelectorAll('input,select,textarea')]
 const [first]=controls
 const output=demo.querySelector('output')
 const bars=demo.querySelector('.bars')
 function chart(values,active){
  bars.replaceChildren(...values.map((v,i)=>{
   const bar=document.createElement('div')
   bar.style.height=(v/Math.max(...values)*100)+'%'
   bar.title=String(v)
   bar.classList.toggle('active',active(i))
   return bar
  }))
 }
 if(type==='chronora')first.value=new Date(Date.now()+864000000).toISOString().slice(0,10)
 function update(){
  const values=controls.map(c=>Math.max(0,Number(c.value)||0))
  if(type==='financial-planner'){
   const [cash,debt,amount]=values
   const [y,m]=controls[3].value.split('-').map(Number)
   if(!m||!y||controls.some(c=>!c.validity.valid)){output.textContent='Choose a month and non-negative amounts.';return}
   const days=new Date(y,m,0).getDate()
   let count=0
   for(let day=1;day<=days;day++)if(new Date(y,m-1,day).getDay()===controls[4].selectedIndex)count++
   output.textContent=count+' payments · Remaining balance '+(cash-debt-count*amount).toLocaleString('en-IN',{style:'currency',currency:'INR'})
  }
  if(type==='healthos'){
   chart(first.selectedIndex?[]:[10,40,25,15,10],i=>i===1)
   output.textContent=first.selectedIndex?'No recorded history. Zone distribution is unavailable.':'Zones 1–5 · 10, 40, 25, 15 and 10 minutes. Most time was spent in zone 2.'
  }
  if(type==='cyclinganalyser'){
   const watts=Array.from({length:30},(_,i)=>Math.round(130+20*Math.sin(i*3)+(i%10<5?80:0)))
   const n=values[0]
   chart(watts,i=>i>=n&&i<n+5)
   output.textContent='Minutes '+n+'–'+(n+5)+' · '+Math.round(watts.slice(n,n+5).reduce((a,b)=>a+b)/5)+' W'
  }
  if(type==='chronora'){
   const now=new Date()
   const days=(first.valueAsNumber-Date.UTC(now.getFullYear(),now.getMonth(),now.getDate()))/86400000
   output.textContent=isNaN(days)?'Choose a date':days===0?'Today':Math.abs(days)+(Math.abs(days)===1?' day':' days')+(days>0?' remaining':' ago')
  }
  if(type==='cubetrainer'){
   demo.querySelector('.cube').style.transform='perspective(460px) rotateX(-24deg) rotateY('+first.value+'deg)'
   output.textContent=first.value+'° · F front, R right, B back, L left, U up, D down'
  }
  if(type==='mdviewer'){
   output.replaceChildren()
   for(const line of first.value.split('\n')){
    const el=document.createElement(line.startsWith('# ')?'strong':'div')
    line.replace(/^# /,'').split('**').forEach((part,i)=>{
     const node=document.createElement(i%2?'strong':'span')
     node.textContent=part
     el.append(node)
    })
    output.append(el)
   }
  }
 }
 demo.oninput=update
 update()
}
for(const image of document.querySelectorAll('.enlarge img,article img')){
 const trigger=image.closest('button')||document.createElement('button')
 if(!trigger.isConnected){image.replaceWith(trigger);trigger.append(image)}
 trigger.onclick=()=>{
  const dialog=document.createElement('dialog')
  dialog.className='shot-viewer'
  dialog.setAttribute('aria-label',image.alt||'Project preview')
  const close=document.createElement('button')
  close.textContent='Close ×'
  close.onclick=()=>dialog.close()
  dialog.append(close,image.cloneNode())
  document.body.append(dialog)
  dialog.onclose=()=>dialog.remove()
  dialog.showModal()
 }
}
