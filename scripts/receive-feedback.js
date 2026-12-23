import {topics} from '../src/feedback-options.js'

const reply=status=>new Response(null,{status,headers:{'Cache-Control':'no-store'}})
export async function receiveFeedback(request,db,sections){
 if(request.method!=='POST')return reply(405)
 if(request.headers.get('origin')!==new URL(request.url).origin)return reply(403)
 if(request.headers.get('content-type')?.split(';')[0]!=='application/json')return reply(415)
 const size=Number(request.headers.get('content-length'))
 if(!size||size>8192)return reply(413)
 let data
 try{data=await request.json()}catch{return reply(400)}
 if(!data||typeof data.message!=='string'||!topics.includes(data.topic)||!sections.has(data.page))return reply(400)
 if(data.website)return reply(204)
 const message=data.message.trim()
 if(!message||message.length>1200||!Number.isInteger(data.rating)||data.rating<0||data.rating>5)return reply(400)
 if(!db)return reply(503)
 // Create the private inbox on the first submission without touching traffic history.
 try{
  if(db.postgres){
   const inserted=await db.prepare(`INSERT INTO feedback(page,topic,rating,message)
    SELECT ?,?,?,? WHERE (SELECT COUNT(*) FROM feedback WHERE created_at >=
     (now() AT TIME ZONE 'UTC') - interval '1 minute')<20`).bind(data.page,data.topic,data.rating||null,message).run()
   return reply(inserted.meta.changes?201:429)
  }
  const insert=db.prepare(`INSERT INTO feedback(page,topic,rating,message)
   SELECT ?,?,?,? WHERE (SELECT COUNT(*) FROM feedback WHERE created_at >= datetime('now','-1 minute'))<20`)
  const result=await db.batch([
   db.prepare(`CREATE TABLE IF NOT EXISTS feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    page TEXT NOT NULL,topic TEXT NOT NULL,rating INTEGER,message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','reviewed','resolved'))
   )`),
   db.prepare('CREATE INDEX IF NOT EXISTS feedback_created ON feedback(created_at)'),
   insert.bind(data.page,data.topic,data.rating||null,message)
  ])
  return reply(result[2].meta.changes?201:429)
 }catch{return reply(503)}
}
