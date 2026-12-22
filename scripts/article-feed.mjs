import {Parser} from 'htmlparser2'
export function parseFeed(xml,root,prefix,now=Date.now()){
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
     let path
     try{path=new URL(item.link.trim(),root).pathname}catch{path=""}
     const time=Date.parse(item.pubDate)
     if(path.startsWith(prefix)&&item.title.trim()&&Number.isFinite(time)&&time<=now){
      entries.push({time,title:item.title.trim().slice(0,150),url:root+path,date:new Date(time).toISOString().slice(0,10)})
     }
     item=null
    }
    field=''
   }
  },{xmlMode:true,decodeEntities:true})
  parser.end(xml)
  const unique=new Map()
  for(const {time,...entry} of entries.sort((a,b)=>b.time-a.time)){
   if(!unique.has(entry.url))unique.set(entry.url,entry)
  }
  return [...unique.values()].slice(0,3)
}
