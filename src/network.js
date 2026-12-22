const map=document.querySelector('.net-map')
const wires=map.querySelector('.wires')
const nodes=new Map([...map.querySelectorAll('.station')].map(btn=>[btn.dataset.device,btn]))
const detail=document.querySelector('#net-detail')
const choices=[...document.querySelectorAll('[data-dest]')]
let selected='tv', destination='internet'

function ancestors(id){
 const chain=[]
 while(id && !chain.includes(id)){
  chain.push(id)
  id=nodes.get(id).dataset.parent
 }
 return chain
}
function draw(){
 if(!map.offsetWidth)return
 const active=nodes.get(selected)
 const start=ancestors(selected)
 const guest=start.includes('guest')
 const allowed=new Set(['internet'])
 if(start.includes('personal'))allowed.add('server')
 if(start.includes('personal')||start.includes('iot'))allowed.add('dns')
 if(!allowed.has(destination))destination='internet'
 for(const button of choices){
  button.disabled=!allowed.has(button.dataset.dest)
  button.setAttribute('aria-pressed',String(destination===button.dataset.dest))
 }
 for(const btn of document.querySelectorAll('[data-trip]'))btn.setAttribute('aria-pressed',String(btn.dataset.trip===selected+' '+destination))
 const end=ancestors(destination)
 const junction=start.find(id=>end.includes(id))
 const route=start.slice(0,start.indexOf(junction)+1).concat(end.slice(0,end.indexOf(junction)).reverse())
 const bounds=map.getBoundingClientRect()
 const points=new Map()
 for(const [id,node] of nodes){
  const box=node.querySelector(':scope > svg').getBoundingClientRect()
  points.set(id,[(box.left+box.right)/2-bounds.left,(box.top+box.bottom)/2-bounds.top])
  node.classList.toggle('on-path',route.includes(id))
  node.setAttribute('aria-pressed',String(id===selected))
 }
 function link(a,b){
  const [x,y]=points.get(a),[u,v]=points.get(b)
  const mid=(y+v)/2
  const child=nodes.get(a).dataset.client?a:nodes.get(b).dataset.client?b:null
  if(child){
   const parent=nodes.get(child).dataset.parent
   const [cx,cy]=points.get(child)
   const [px,py]=points.get(parent)
   const rail=px-bounds.width*.145
   const bend=py+(points.get([...nodes.keys()].find(id=>nodes.get(id).dataset.parent===parent))[1]-py)*0.62
   return a===child ? 'H'+rail+' V'+bend+' H'+px+' V'+py : 'V'+bend+' H'+rail+' V'+cy+' H'+cx
  }
  // Keep curves below the parent's label, including on the return path.
  const bend=mid+Math.min(16,Math.abs(y-v)/5)
  return 'C'+x+' '+bend+' '+u+' '+bend+' '+u+' '+v
 }
 wires.replaceChildren()
 function path(d,kind){
  const line=document.createElementNS('http://www.w3.org/2000/svg','path')
  line.setAttribute('d',d)
  line.setAttribute('class',kind)
  line.setAttribute('pathLength','100')
  wires.append(line)
 }
 const move=id=>'M'+points.get(id).join(' ')
 for(const [id,node] of nodes){
  const parent=node.dataset.parent
  if(parent)path(move(parent)+link(parent,id),'wire')
 }
 if(route.length>1){
  const d=move(selected)+route.slice(1).map((id,i)=>link(route[i],id)).join(' ')
  path(d,'lit')
  wires.style.setProperty('--speed',(route.length*1.25)+'s')
  path(d,'signal')
 }
 detail.querySelector('strong').textContent=route.map(id=>nodes.get(id).innerText.trim()).join(' → ')
 const tips={
  internet:'The request leaves through OpenWrt, ZTE and the ISP. The response travels back to the device.',
  server:'The device reaches my Ubuntu server over the LAN. This local request stays inside the home network.',
  dns:'AdGuard checks the domain. A cached answer can return locally. On a cache miss AdGuard may query an upstream resolver. Select Internet to trace the separate request for content.'
 }
 detail.querySelector('p').textContent=active.dataset.client?(guest?'Guest devices have internet access only in this example. ':'' )+tips[destination]:active.dataset.detail
}
for(const button of choices)button.onclick=()=>{destination=button.dataset.dest;draw()}
for(const [id,button] of nodes)button.onclick=()=>{selected=id;draw()}
new ResizeObserver(draw).observe(map)

for(const button of document.querySelectorAll('[data-trip]')){
 button.onclick=()=>{
  const [device,target]=button.dataset.trip.split(' ')
  selected=device
  destination=target
  draw()
 }
}
