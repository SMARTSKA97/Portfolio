import {PGlite} from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {importStatements} from '../neon/import.mjs'
import {database} from './neon.js'
import {inbox} from './owner.js'
import worker from '../worker.js'

const pg=new PGlite()
try{
 // PGlite names its ephemeral test database postgres.
 const schema=readFileSync('neon/portfolio.sql','utf8').replaceAll('analyticsdb','postgres')
 await pg.exec(schema)
 await pg.exec(schema)
 const restore=()=>pg.transaction(async tx=>{
  for(const [query,args] of importStatements([{hour:'2020-01-01T00',kind:'page',label:'/',hits:1,starts:1,browsers:1}],
   [{id:7,created_at:'2020-01-01 00:00:00',page:'/',topic:'Question',rating:null,message:'Private',status:'new'}]))await tx.query(query,args)
 })
 await restore()
 await assert.rejects(restore(),/Target must be empty/)
 await pg.exec('SET ROLE portfolio_app')
 const run=async(tx,text,args)=>{
  const result=await tx.query(text,args)
  return {rows:result.rows,rowCount:result.affectedRows}
 }
 const db=database({
  query:(text,args)=>({text,args,then:(ok,fail)=>run(pg,text,args).then(ok,fail)}),
  transaction:queries=>pg.transaction(async tx=>{
   const results=[]
   for(const {text,args} of queries)results.push(await run(tx,text,args))
   return results
  })
 })
 const origin='https://example.org'
 const request=(path,headers,body)=>new Request(origin+'/api/'+path,{method:headers?'POST':'GET',headers:{origin,...headers},body})
 const send=req=>worker.fetch(req,{TRAFFIC:db})
 const view={'user-agent':'Chrome','x-first':'1','x-session':'1','x-page':'/','x-portfolio':'view'}
 for(let i=0;i<2;i++)assert.ok((await send(request('visitors',view))).ok)
 await send(request('visitors',{...view,'x-portfolio':'engagement','x-seconds':'17','x-sample':'1'}))
 const report=async q=>(await send(request('visitors?'+q))).json()
 assert.deepEqual((await report('summary=today')).lifetime,{visits:3,sessions:3,views:3})
 assert.equal((await report('days=7')).insights.seconds,17)
 assert.equal((await report('summary=milestones')).at(-1).views,2)
 const body=JSON.stringify({page:'/',topic:'Question',rating:4,message:"It's private"})
 const submitted=await send(request('feedback',{'content-type':'application/json','content-length':String(body.length)},body))
 assert.equal(submitted.status,201)
 const result=await inbox(request('owner',{},JSON.stringify({filter:'all',offset:0,id:8,status:'resolved'})),db)
 assert.equal((await result.json()).rows[0].status,'resolved')
 await assert.rejects(pg.query("UPDATE portfolio.feedback SET message='modified'"),/permission denied/)
 await assert.rejects(pg.query('CREATE TABLE portfolio.unwanted(id int)'),/permission denied/)
 console.log('Postgres schema, metrics, inbox and role tests passed')
}finally{await pg.close()}
