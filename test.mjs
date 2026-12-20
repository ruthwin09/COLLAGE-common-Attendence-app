import assert from 'node:assert/strict'
const password='example-only-987'
Object.assign(process.env,{DB:':memory:',ADMIN_PASSWORD:password,TWILIO_SID:'test',TWILIO_TOKEN:'test',TWILIO_FROM:'test'})
const http=global.fetch
let sent=0
global.fetch=async(url,options)=>{
 assert.match(url,/^https:\/\/api.twilio.com\//)
 assert.equal(options.body.get('To'),'+919000000001')
 assert.match(options.body.get('Body'),/absent/)
 sent++
 return Response.json({sid:'mock'})
}
const {server}=await import('./server.mjs')
const {dispatch}=await import('./sms.mjs')
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const url='http://127.0.0.1:'+server.address().port
async function call(cookie,action,data={},status=200){
 const res=await http(url+'/api',{method:'POST',headers:{cookie,'Content-Type':'application/json'},body:JSON.stringify({action,...data})})
 const result=await res.json()
 assert.equal(res.status,status,JSON.stringify(result))
 return action==='login'?res.headers.get('set-cookie').split(';')[0]:result
}
const login=login=>call('','login',{login,password})
try{
 await call('','state',{},401)
 const a=await login('admin')
 for(const campus of [1,2]){
  await call(a,'campus',{name:'Campus '+campus,color:'#123456'})
  for(const role of ['student','faculty'])await call(a,'account',{role,campus,name:role,login:role+campus,password,section:'B',phone:'+919000000001'})
 }
 const f=await login('faculty1'),s=await login('student1'),other=await login('student2')
 const {roster,today}=await call(f,'state')
 assert.equal(roster.length,1)
 const roll={day:today,period:'Full day',marks:{[roster[0].id]:false}}
 await call(s,'record',roll,400)
 await call(f,'campus',{},400)
 await call(f,'record',roll)
 await call(f,'record',roll,400)
 await dispatch()
 await dispatch()
 assert.equal(sent,1)
 assert.equal((await call(a,'state')).alerts[0].status,'accepted')
 assert.equal((await call(s,'state')).marks[0].present,0)
 assert.equal((await call(other,'state')).marks.length,0)
 await call(f,'publish',{pdf:Buffer.from('%PDF-1.4\n%%EOF').toString('base64')})
 for(const cookie of [s,other]){
  const r=await http(url+'/timetable',{headers:{cookie}})
  assert.equal(r.status,cookie===s?200:400)
 }
 await call(s,'logout')
 await call(s,'state',{},401)
 console.log('Integration checks passed')
}finally{server.close()}
