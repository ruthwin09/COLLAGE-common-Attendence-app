import {get,run} from './db.mjs'
const {TWILIO_SID:sid,TWILIO_TOKEN:token,TWILIO_FROM:from}=process.env
export const enabled=Boolean(sid && token && from)
let busy=false
export async function dispatch(){
 if(!enabled || busy)return
 busy=true
 try{
  const row=get(`select a.*,u.phone,c.name from alerts a join users u on u.id=a.student join campus c on c.id=u.campus
   where status='queued' order by a.id limit 1`)
  if(!row || !run("update alerts set status='sending' where id=? and status='queued'",row.id).changes)return
  let status='unknown', ref=null
  try{
   const res=await fetch('https://api.twilio.com/2010-04-01/Accounts/'+sid+'/Messages.json',{
    method:'POST',signal:AbortSignal.timeout(12000),
    headers:{Authorization:'Basic '+Buffer.from(sid+':'+token).toString('base64')},
    body:new URLSearchParams({From:from,To:row.phone,Body:row.name+': You were marked absent on '+row.day+' ('+row.period+'). Please contact your faculty if incorrect.'})
   })
   const result=await res.json()
   if(res.ok && result.sid){status='accepted';ref=result.sid}
   else if(res.status>=400 && res.status<500)status='failed'
  }catch{}
  run('update alerts set status=?,provider=? where id=?',status,ref,row.id)
 }finally{busy=false}
}
