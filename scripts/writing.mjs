import {Parser} from 'htmlparser2'
import {readFileSync,writeFileSync} from 'node:fs'
const file='src/writing.json'
const saved=JSON.parse(readFileSync(file,'utf8'))
const feeds=[
 ['Ultra Yatra','https://ultra-yatra.ska97homelab.uk','/blog/'],
 ['Daily Deploy','https://thedailydeploy.ska97homelab.uk','/journal/']
]
const output=await Promise.all(feeds.map(async ([name,root,prefix])=>{
 try{
  const response=await fetch(root+'/rss.xml',{signal:AbortSignal.timeout(12000)})
  if(!response.ok)throw Error('HTTP '+response.status)
  const entries=[]
  let item,field
  const parser=new Parser({
   onopentag(tag){
    if(tag==='item')item={title:'',link:'',pubDate:''}
    field=tag
   },
   ontext(text){if(item&&Object.hasOwn(item,field))item[field]+=text},
   onclosetag(tag){
    if(tag==='item'&&item){
     const path=new URL(item.link.trim()).pathname
     const time=Date.parse(item.pubDate)
     if(path.startsWith(prefix)&&item.title.trim()&&Number.isFinite(time)){
      entries.push({title:item.title.trim().slice(0,150),url:root+path,date:new Date(time).toISOString().slice(0,10)})
     }
     item=null
    }
    field=''
   }
  },{xmlMode:true,decodeEntities:true})
  parser.end(await response.text())
  if(!entries.length)throw Error('No matching items')
  return {name,items:entries.sort((a,b)=>b.date.localeCompare(a.date)).slice(0,3)}
 }catch(error){
  console.warn(name,error.message)
  const previous=saved.find(f=>f.name===name)
  if(!previous)throw error
  return previous
 }
}))
writeFileSync(file,JSON.stringify(output,null,2)+'\n')
