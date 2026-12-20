import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {randomBytes} from 'node:crypto'
import {get,check,hash,field} from './db.mjs'
import {admin} from './admin.mjs'
import {today,register,record} from './register.mjs'
import {schedule,publish} from './schedule.mjs'
import {dispatch,enabled} from './sms.mjs'
const sessions=new Map(), attempts=new Map()
setInterval(()=>{
 for(const [id,s] of sessions)if(s.until<Date.now())sessions.delete(id)
 attempts.clear()
},60000).unref()
setInterval(dispatch,2000).unref()
export const server=createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'")
 const send=x=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(x??{}))}
 try{
  const path=req.url
  if(['/', '/app.js','/style.css'].includes(path)){
   res.setHeader('Content-Type',path==='/'?'text/html; charset=utf-8':path==='/app.js'?'text/javascript; charset=utf-8':'text/css')
   return res.end(readFileSync(path==='/'?'index.html':'.'+path))
  }
  const key=req.headers.cookie?.match(/(?:^|; )campus=([a-f0-9]+)/)?.[1]
  const session=sessions.get(key)
  const u=session?.until>Date.now()?get('select id,name,role,campus,section from users where id=?',session.id):null
  if(path==='/timetable' && u && u.campus){
   const doc=schedule(u,true)
   check(doc)
   res.setHeader('Content-Type','application/pdf')
   res.setHeader('Content-Disposition','attachment; filename="Timetable.pdf"')
   return res.end(doc.pdf)
  }
  check(path==='/api' && req.method==='POST' && req.headers['content-type']==='application/json')
  let body=''
  req.setEncoding('utf8')
  for await(const part of req){body+=part;check(body.length<7100000,'File too large')}
  const b=JSON.parse(body), a=b.action
  if(a==='login'){
   const login=field(b.login).toLowerCase()
   attempts.set(login,(attempts.get(login)||0)+1)
   check(attempts.get(login)<=10,'Try again in one minute')
   const account=get('select id,hash from users where login=?',login)
   check(account && hash(b.password,account.hash.split('.')[0])===account.hash,'Invalid login or password')
   const id=randomBytes(32).toString('hex')
   sessions.delete(key)
   sessions.set(id,{id:account.id,until:Date.now()+28800000})
   res.setHeader('Set-Cookie','campus='+id+'; HttpOnly; SameSite=Strict; Path=/'+(process.env.SECURE_COOKIE==='1'?'; Secure':''))
   return send({})
  }
  if(!u){res.statusCode=401;return send({error:'Sign in to continue'})}
  if(a==='logout'){sessions.delete(key);return send({})}
  if(a==='state')return send({user:u,today:today(),...(u.role==='admin'?{...admin(a,b),enabled}:{...register(u),campus:get('select * from campus where id=?',u.campus),updated:schedule(u)?.updated})})
  if(u.role==='admin')return send(admin(a,b))
  if(a==='record')record(u,b)
  else if(a==='publish')publish(u,b)
  else check(false)
  send({})
 }catch(e){
  res.statusCode=400
  send({error:e.message.startsWith('UNIQUE')?'Already saved. Check the period, institution or login.':e.code || e instanceof TypeError || e instanceof SyntaxError?'Check your input and try again':e.message})
 }
})
if(import.meta.main)server.listen(Number(process.env.PORT||3000),'127.0.0.1',()=>console.log('Campus Roll on http://127.0.0.1:'+server.address().port))
