import {readFileSync,readdirSync,existsSync,writeFileSync,statSync} from 'node:fs'
import {Parser} from 'htmlparser2'
import assert from 'node:assert/strict'
const dir='src/content/certifications/'
const ids=new Set()
for(const file of readdirSync(dir).filter(f=>f.endsWith('.json'))){
 const c=JSON.parse(readFileSync(dir+file,'utf8'))
 if(c.draft)continue
 if(c.credentialId){
  assert(!ids.has(c.credentialId),'Repeated credential ID in '+file)
  ids.add(c.credentialId)
 }
 if(c.expires)assert(/^\d{4}-(0[1-9]|1[0-2])$/.test(c.expires)&&c.expires>=c.issued,'Invalid expiry in '+file)
 if(c.file?.endsWith('.pdf'))assert.equal(readFileSync('public'+c.file).toString('ascii',0,5),'%PDF-',file)
}
const files=readdirSync('dist',{recursive:true}).map(f=>f.replaceAll('\\','/')).filter(f=>f.endsWith('.html'))
import {site} from './site.mjs'
const pages=[],links=[],anchors=new Map()
for(const file of files){
 const route='/'+file.replace(/index\.html$/,'')
 const ids=new Set()
 const parser=new Parser({onopentag(tag,a){
  if(a.id){
   assert(!ids.has(a.id),file+' duplicate id '+a.id)
   ids.add(a.id)
  }
  if(a.rel==='canonical'||['og:url','og:image'].includes(a.property))
   assert.equal(new URL(a.href||a.content).origin,site,file+' invalid production metadata')
  for(const target of [a.href,a.src,a['data-src'],a.property==='og:image'?a.content:null]){
   if(!target||/^(mailto:|tel:|data:)/.test(target))continue
   const url=new URL(target,site+route)
   if(url.origin===site||url.hostname==='localhost')links.push([file,url])
  }
 }})
 parser.end(readFileSync('dist/'+file,'utf8'))
 anchors.set(file,ids)
 if(file!=='404.html'&&!file.startsWith('owner/'))pages.push('<url><loc>'+site+route+'</loc></url>')
}
writeFileSync('dist/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+pages.join('')+'</urlset>')
writeFileSync('dist/robots.txt','User-agent: *\nAllow: /\nSitemap: '+site+'/sitemap.xml\n')
for(const output of ['robots.txt','sitemap.xml','feed.xml']){
 const text=readFileSync('dist/'+output,'utf8')
 assert(text.includes(site)&&!text.includes('localhost'),output+' missing public origin')
}
for(const [from,url] of links){
 let target=decodeURIComponent(url.pathname).slice(1)
 assert(existsSync('dist/'+target),from+' → '+target)
 if(statSync('dist/'+target).isDirectory())target=(target?target.replace(/\/$/,'')+'/':'')+'index.html'
 assert(existsSync('dist/'+target),from+' → '+target)
 if(url.hash&&anchors.has(target))assert(anchors.get(target).has(decodeURIComponent(url.hash.slice(1))),from+' → '+url.hash)
}
console.log('Validated',files.length,'pages and',links.length,'internal references')

