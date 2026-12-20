import {DatabaseSync} from 'node:sqlite'
import {randomBytes,scryptSync} from 'node:crypto'
import {mkdirSync} from 'node:fs'
mkdirSync('data',{recursive:true})
export const db=new DatabaseSync(process.env.DB || 'data/campus.sqlite')
db.exec(`
pragma journal_mode=WAL;
create table if not exists campus(id integer primary key, name text unique, color text);
create table if not exists users(id integer primary key, login text unique collate nocase, hash text, name text, role text, campus integer references campus(id), section text, phone text);
`)
export const get=(sql,...args)=>db.prepare(sql).get(...args)
export const all=(sql,...args)=>db.prepare(sql).all(...args)
export const run=(sql,...args)=>db.prepare(sql).run(...args)
export function check(ok,message='Access denied'){
 if(!ok) throw new Error(message)
}
export function field(value,max=80){
 check(typeof value==='string' && value.trim() && value.length<=max,'Check required fields and length')
 return value.trim()
}
export function hash(password,salt=randomBytes(16).toString('hex')){
 check(typeof password==='string' && password.length>=12 && password.length<=128,'Use a password of 12–128 characters')
 return salt+'.'+scryptSync(password,salt,64).toString('hex')
}
if(!get("select id from users where role='admin'")){
 run("insert into users(login,hash,name,role) values('admin',?,'Platform owner','admin')",hash(process.env.ADMIN_PASSWORD))
}
