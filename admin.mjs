import {get,all,run,field,check,hash} from './db.mjs'
export function admin(action,b){
 if(action==='campus'){
  check(/^#[a-f0-9]{6}$/i.test(b.color),'Choose a brand colour')
  run('insert into campus(name,color) values(?,?)',field(b.name),b.color)
 }else if(action==='account'){
  check(['faculty','student'].includes(b.role))
  check(get('select id from campus where id=?',Number(b.campus)))
  if(b.role==='student') check(/^\+[1-9]\d{7,14}$/.test(b.phone),'Include country code, e.g. +919876543210')
  run('insert into users(login,hash,name,role,campus,section,phone) values(?,?,?,?,?,?,?)',
   field(b.login),hash(b.password),field(b.name),b.role,Number(b.campus),field(b.section),b.role==='student'?b.phone:null)
 }else if(action==='state'){
  return {campuses:all('select * from campus'),accounts:all('select name,login,role,campus,section from users order by campus,section,name'),
   alerts:all('select status,count(*) total from alerts group by status')}
 }else check(false)
}
