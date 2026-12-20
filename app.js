const $=id=>document.getElementById(id)
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const input=(name,label,type='text',attrs='')=>`<label>${label}<input required name="${name}" type="${type}" ${attrs}></label>`
const password=input('password','Password','password','minlength=12 maxlength=128')
const login=input('login','Login ID')
const form=(id,html,title)=>`<form id="${id}">${html}<button>${title}</button></form>`
const card=(title,html)=>`<article><h2>${title}</h2>${html}</article>`
const row=(a,b)=>`<div class="row"><div>${a}</div><div>${b}</div></div>`
const message=m=>{$('notice').textContent=m;window.scrollTo(0,0)}
let state
async function api(action,data={}){
 const res=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...data})})
 const obj=await res.json()
 if(res.status===401){signIn();return}
 if(!res.ok)throw Error(obj.error)
 return obj
}
function signIn(){
 $('exit').hidden=true
 document.documentElement.style.removeProperty('--brand')
 $('view').innerHTML='<article class="login"><h1>Welcome back</h1><p>Sign in with your campus account.</p>'+form('login',login+password,'Sign in')+'</article>'
}
function owner({campuses,accounts,enabled,alerts}){
 const options=campuses.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('')
 const setup=card('Add institution',form('campus',input('name','School or college')+input('color','Brand colour','color','value="#006955"'),'Create institution'))
 const account=options?card('Create account',form('account',
 '<label>Institution<select name="campus">'+options+'</select></label><label>Role<select name="role" id="role"><option value="student">Student</option><option value="faculty">Faculty</option></select></label>'+
 input('name','Full name')+input('section','Class / section · match exactly','text','placeholder="CSE · Sem 3 · B"')+
 input('phone','Student mobile','tel','placeholder="+919876543210"')+login+password,'Create login')):''
 return '<div class="grid"><div>'+card('SMS queue', '<p>'+(enabled?'Sender configured':'Sending paused · connect Twilio')+'</p>'+alerts.map(x=>row(x.status,x.total)).join(''))+
 (campuses.map(c=>card(esc(c.name),accounts.filter(x=>x.campus===c.id).map(x=>row(esc(x.name)+'<small>'+esc(x.login)+'</small>',esc(x.section)+' · '+x.role)).join('')||'No accounts yet')).join('')||card('Get started','Add your first school or college, then create logins for each class.'))+'</div><div>'+setup+account+'</div></div>'
}
function faculty({roster,rolls}){
 const list=roster.map(s=>row(esc(s.name)+'<small>'+esc(s.login)+'</small>',
 ['yes','no'].map(v=>`<label><input type="radio" name="${s.id}" value="${v}" required><span>${v==='yes'?'Present':'Absent'}</span></label>`).join(''))).join('')
 return card('Take attendance · '+roster.length, list?form('record',input('period','Period or subject','text','value="Full day" maxlength=48')+list,'Review and submit'):'Ask the administrator to add students to this section.')+
 card('Submitted rolls',rolls.map(r=>row(esc(r.period)+'<small>'+r.day+'</small>',r.attended+' / '+r.total+' present')).join('')||'No rolls yet')
}
function student({marks}){
 const n=marks.filter(m=>m.present).length
 return card('My attendance','<b>'+(marks.length?Math.round(n*100/marks.length)+'%':'—')+'</b><p>'+n+' present · '+(marks.length-n)+' absent</p>')+
 card('Attendance history',marks.map(m=>row(esc(m.period)+'<small>'+m.day+'</small>',m.present?'<span class="yes">Present</span>':'<span class="no">Absent</span>')).join('')||'Your attendance will appear here.')
}
async function render(){
 state=await api('state')
 if(!state)return
 const {user:u,campus,updated,today}=state
 $('exit').hidden=false
 document.documentElement.style.setProperty('--brand',campus?.color||'#006955')
 const timetable=card('Class timetable', (updated?'<p>Updated '+new Date(updated).toLocaleDateString()+'</p><a href="/timetable">Download PDF ↓</a>':'<p>No timetable published yet.</p>')+
 (u.role==='faculty'?form('publish',input('file','New PDF · up to 5 MB','file','accept="application/pdf"'),'Publish to class'):''))
 $('view').innerHTML='<small>'+u.role.toUpperCase()+' &nbsp; / &nbsp; '+today+'</small><h1>'+esc(campus?.name||'Institutions')+'</h1><p>'+esc(u.name)+(u.section?' · '+esc(u.section):'')+'</p>'+
 (u.role==='admin'?owner(state):'<div class="grid"><div>'+(u.role==='faculty'?faculty(state):student(state))+'</div>'+timetable+'</div>')
 if($('role'))$('role').onchange=()=>{
  const phone=$('account').elements.phone
  phone.disabled=phone.parentElement.hidden=$('role').value==='faculty'
 }
}
document.onsubmit=async e=>{
 e.preventDefault()
 const f=e.target,action=f.id,button=f.querySelector('button')
 let data=Object.fromEntries(new FormData(f))
 button.disabled=true
 try{
  if(action==='record'){
   const {period,...values}=data
   const count=Object.values(values).filter(x=>x==='no').length
   if(!confirm(period+' · '+count+' absent. This locks the roll and queues '+count+' SMS. Submit?'))return
   data={period,day:state.today,marks:Object.fromEntries(Object.entries(values).map(([id,v])=>[id,v==='yes']))}
  }
  if(action==='publish'){
   if(data.file.size>5242880)throw Error('Maximum PDF size is 5 MB')
   data={pdf:await new Promise((resolve,reject)=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(reader.result.split(',')[1])
    reader.onerror=()=>reject(Error('Cannot read file'))
    reader.readAsDataURL(data.file)
   })}
  }
  await api(action,data)
  await render()
  message(action==='login'||!state?'':'Saved successfully')
 }catch(err){message(err.message)}finally{button.disabled=false}
}
$('exit').onclick=async()=>{await api('logout');message('');signIn()}
render().catch(e=>message(e.message))
