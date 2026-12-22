import {parseFeed} from './article-feed.mjs'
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
  const entries=parseFeed(await response.text(),root,prefix)
  if(!entries.length)throw Error('No matching items')
  return {name,items:entries}
 }catch(error){
  console.warn('::warning::'+name+' feed unavailable. Keeping previous links. '+error.message)
  const previous=saved.find(f=>f.name===name)
  if(!previous)throw error
  return previous
 }
}))
writeFileSync(file,JSON.stringify(output,null,2)+'\n')
