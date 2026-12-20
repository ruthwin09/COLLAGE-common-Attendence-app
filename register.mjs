import {db,get,all,run,field,check} from './db.mjs'
db.exec(`
create table if not exists marks(student integer references users(id), day text, period text collate nocase, present integer, faculty integer references users(id), primary key(student,day,period));
create table if not exists alerts(id integer primary key, student integer, day text, period text, status text default 'queued', provider text, unique(student,day,period));
`)
export function today(){
 return new Date(Date.now()+19800000).toISOString().slice(0,10)
}
export function register(u){
 if(u.role==='student') return {marks:all('select day,period,present from marks where student=? order by day desc,period',u.id)}
 return {
  roster:all("select id,name,login from users where campus=? and section=? and role='student' order by name",u.campus,u.section),
  rolls:all(`select day,period,sum(present) attended,count(*) total from marks join users on student=users.id
  where campus=? and section=? group by day,period order by day desc,period`,u.campus,u.section)
 }
}
export function record(u,b){
 check(u.role==='faculty')
 const period=field(b.period,48), day=today()
 check(b.day===day,'Refresh to take attendance for today')
 const {roster}=register(u)
 check(roster.length && roster.length===Object.keys(b.marks||{}).length,'Refresh the class list')
 db.exec('BEGIN IMMEDIATE')
 try{
  for(const {id} of roster){
   check(typeof b.marks[id]==='boolean','Mark every student')
   run('insert into marks values(?,?,?,?,?)',id,day,period,+b.marks[id],u.id)
   if(!b.marks[id]) run('insert into alerts(student,day,period) values(?,?,?)',id,day,period)
  }
  db.exec('COMMIT')
 }catch(e){db.exec('ROLLBACK');throw e}
}
