import {db,get,run,check} from './db.mjs'
db.exec('create table if not exists schedules(campus integer,section text,pdf blob,updated text,primary key(campus,section))')
export function publish(u,b){
 check(u.role==='faculty')
 const pdf=Buffer.from(b.pdf,'base64')
 check(pdf.length<=5*1024*1024 && pdf.subarray(0,5).toString()==='%PDF-' && pdf.includes('%%EOF'),'Choose a PDF up to 5 MB')
 run('insert or replace into schedules values(?,?,?,?)',u.campus,u.section,pdf,new Date().toISOString())
}
export function schedule(u,download=false){
 return get('select '+(download?'pdf':'updated')+' from schedules where campus=? and section=?',u.campus,u.section)
}
