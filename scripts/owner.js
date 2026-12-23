import {createRemoteJWKSet,jwtVerify} from 'jose'
let keys,domain
const reply=(status,data={})=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','Vary':'Authorization'}})

export async function owner(request,{TRAFFIC:db,ACCESS_TEAM:team,ACCESS_AUD:audience,OWNER_EMAIL:email}){
 if(request.method!=='POST')return reply(405)
 if(request.headers.get('origin')!==new URL(request.url).origin)return reply(403)
 if(!db||!team||!/^[a-z0-9-]+$/.test(team)||!audience||!email)return reply(503)
 const token=request.headers.get('Cf-Access-Jwt-Assertion')
 if(!token)return reply(403)
 try{
  const issuer='https://'+team+'.cloudflareaccess.com'
  if(domain!==issuer){
   keys=createRemoteJWKSet(new URL(issuer+'/cdn-cgi/access/certs'))
   domain=issuer
  }
  const {payload}=await jwtVerify(token,keys,{issuer,audience,algorithms:['RS256'],requiredClaims:['exp','email']})
  if(payload.email.toLowerCase()!==email.trim().toLowerCase())return reply(403)
 }catch{return reply(403)}
 return inbox(request,db)
}

export async function inbox(request,db){
 const data=await request.json().catch(()=>null)
 const states=['new','reviewed','resolved']
 if(!data||!['all',...states].includes(data.filter)||!Number.isSafeInteger(data.offset)||data.offset<0)return reply(400)
 try{
  if(!db.postgres&&!await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='feedback'").first())return reply(200,{rows:[],counts:[]})
  if(data.id!==undefined){
   if(!Number.isSafeInteger(data.id)||data.id<1||!states.includes(data.status))return reply(400)
   await db.prepare('UPDATE feedback SET status=? WHERE id=?').bind(data.status,data.id).run()
  }
  const {results:counts}=await db.prepare('SELECT status,COUNT(*) AS n FROM feedback GROUP BY status').all()
  const {results:rows}=await db.prepare("SELECT id,page,topic,rating,created_at,message,status FROM feedback WHERE (?='all' OR status=?) ORDER BY id DESC LIMIT 20 OFFSET ?").bind(data.filter,data.filter,data.offset).all()
  return reply(200,{rows,counts})
 }catch{return reply(503)}
}
