import {getCollection} from 'astro:content'
const escape=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
export async function GET({url}:{url:URL}){
 const root=new URL(import.meta.env.SITE_URL||url.origin).origin
 const projects=await getCollection('projects',e=>!e.data.draft)
 const items=projects.map(e=>{
  const link=root+'/projects/'+e.id+'/'
  return '<item><title>'+escape(e.data.title)+'</title><link>'+link+'</link><guid>'+link+'</guid><description>'+escape(e.data.summary)+'</description></item>'
 })
 return new Response('<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>SKA97 · Projects</title><link>'+root+'/projects/</link><description>Project notes by Subhrajit Karmakar</description>'+items.join('')+'</channel></rss>',{headers:{'Content-Type':'application/rss+xml'}})
}