import { networkInterfaces } from 'node:os'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { DatabaseSync } from 'node:sqlite'
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { randomBytes, randomInt, scryptSync } from 'node:crypto'
import { Server, type Socket } from 'socket.io'

type Role = 'host'|'editor'|'viewer'
type Member = { id:string, name:string, role:Role, socket?:Socket, token:string }
type Room = {
  code:string, password:string, members:Map<string,Member>, emptySince:number,
  map:number, frames:any[][], lengths:number[], revision:number
}
const rooms=new Map<string,Room>()
const id=()=>randomBytes(20).toString('hex')
const hash=(password:string,code:string)=>password?scryptSync(password,code,32).toString('hex'):''
const lan=process.argv.includes('--lan')
const proxy=process.argv.includes('--proxy')
const domain=proxy?(process.env.BOARD_PUBLIC_HOST||''):''
if(proxy&&(lan||!/^([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain))){
  throw Error('代理模式需要 BOARD_PUBLIC_HOST 域名，且不能与 --lan 同时启用')
}
const port=Number(process.env.PORT??(lan?4174:proxy?4175:4173))
const ipv4=(ip:string)=>ip.split('.').reduce((n,x)=>(n<<8)|Number(x),0)
const adapter=lan?Object.entries(networkInterfaces())
  .sort(([a],[b])=>Number(/wlan|wi-fi|无线/i.test(b))-Number(/wlan|wi-fi|无线/i.test(a)))
  .flatMap(([,list])=>list||[])
  .find(n=>n.family==='IPv4'&&!n.internal&&/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(n.address)
    &&(!process.env.BOARD_LAN_IP||process.env.BOARD_LAN_IP===n.address)):undefined
if(lan&&!adapter)throw Error('请连接局域网，或通过 BOARD_LAN_IP 指定本机私有 IPv4 地址')
const host=adapter?.address||'127.0.0.1'
function allowed(ip?:string){
  return !adapter||ip==='127.0.0.1'||!!ip&&((ipv4(ip)^ipv4(host))&ipv4(adapter.netmask))===0
}
const site=new Map<string,string>()
for(const path of ['index.html','board.css','art.js','bounds.js','tactics.js','editor.js','board.js','benchmark.js','online.js','online.css']){
  site.set('/'+path,readFileSync(new URL(path,import.meta.url),'utf8'))
}
type Change={id:string,before:any,after:any}
type Patch={step:number,map:number,changes:Change[],duration?:number,previous?:number}
const validStep=(n:number)=>Number.isInteger(n)&&n>=0&&n<10
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b)
const validPoint=(p:any)=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<100000)
const shared='../miniprogram/shared/core.js'
const {catalog}=createRequire(import.meta.url)(shared)
site.set('/miniprogram/shared/core.js',readFileSync(new URL(shared,import.meta.url),'utf8'))
const types=new Set(['站位','路线','画笔','烟雾','范围','文字','测距','安包','爆能器','警告','技能'])
function validObject(o:any){
  if(!o||!types.has(o.t)||typeof o.hero!=='string'||o.hero.length>80||!/^#[0-9a-f]{6}$/i.test(o.color))return false
  if(!Array.isArray(o.p)||!o.p.length||o.p.length>12000||!o.p.every(validPoint))return false
  if(o.angle!==undefined&&!Number.isFinite(o.angle))return false
  if(['站位','安包','爆能器','警告'].includes(o.t)&&o.p.length!==1)return false
  if(o.t==='站位'&&!o.p[0].every((n:number)=>n>=0&&n<1440))return false
  if(o.t==='测距'&&o.p.length!==2)return false
  if(o.t==='文字'&&(typeof o.text!=='string'||o.text.length>80))return false
  if(o.t==='技能'&&(!catalog.some((a:any)=>a.name===o.hero)||!['C','Q','E','X'].includes(o.key)||
    !Number.isFinite(o.radius)||o.radius<=0||o.radius>500))return false
  return true
}
const locks=new WeakMap<Room,Map<string,{member:Member,until:number}>>()
function lockOwner(r:Room,key:string){
  const lock=locks.get(r)?.get(key)
  if(lock&&lock.until>Date.now())return lock.member
}
function unlock(r:Room,m:Member){
  const table=locks.get(r)
  if(table)for(const [key,lock] of table)if(lock.member===m)table.delete(key)
}
function acquire(r:Room,m:Member,step:number,id:string){
  if(m.role==='viewer'||!validStep(step)||!r.frames[step].some(o=>o.id===id))return false
  const key=step+':'+id,owner=lockOwner(r,key)
  if(owner&&owner!==m)return false
  if(!locks.has(r))locks.set(r,new Map())
  unlock(r,m)
  locks.get(r)!.set(key,{member:m,until:Date.now()+5000})
  return true
}
function apply(r:Room,m:Member,p:Patch){
  if(m.role==='viewer'||!p||p.map!==r.map||!validStep(p.step)||!Array.isArray(p.changes)||p.changes.length>4000)return false
  const items=new Map(r.frames[p.step].map(o=>[o.id,o]))
  const seen=new Set<string>()
  for(const change of p.changes){
    if(!change)return false
    const {id,before,after}=change
    if(typeof id!=='string'||!id.length||id.length>100||seen.has(id)||!same(items.get(id)??null,before))return false
    const owner=lockOwner(r,p.step+':'+id)
    if(owner&&owner!==m)return false
    seen.add(id)
    if(after===null)items.delete(id)
    else if(validObject(after)&&after.id===id)items.set(id,after)
    else return false
  }
  const next=Array.from(items.values())
  if(m.role!=='host'&&items.size===0&&r.frames[p.step].length>1)return false
  if(next.length>2000||next.filter(o=>o.t==='安包').length>1)return false
  if(p.duration!==undefined){
    if(p.previous!==r.lengths[p.step]||!Number.isFinite(p.duration)||p.duration<.25||p.duration>90)return false
    r.lengths[p.step]=p.duration
  }
  r.frames[p.step]=next;r.revision++
  return true
}
const makeServer=()=>createServer((req,res)=>{
  if(!allowed(req.socket.remoteAddress)){res.writeHead(403);return res.end()}
  const path=(req.url||'/').split('?')[0]
  if(path==='/health'){
    res.writeHead(200,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'})
    return res.end('ValorantBoard OK')
  }
  if(path==='/favicon.ico'){res.writeHead(204);return res.end()}
  const name=path==='/'?'/index.html':path
  let data=site.get(name)
  if(!data||req.method!=='GET'){res.writeHead(404);return res.end()}
  if(name==='/index.html')data=data.replace("connect-src 'none'",proxy?"connect-src 'self' wss://"+domain:"connect-src 'self' ws://"+req.socket.localAddress+":"+address().port+" ws://localhost:"+address().port)
    .replace('</title>','</title>'+(lan?'<meta name="lan-address" content="'+host+':'+address().port+'">':''))
    .replace('</html>','<link rel="stylesheet" href="online.css"><script src="/socket.io/socket.io.js"></script><script src="online.js"></script></html>')
  const mime=name.endsWith('.css')?'text/css':name.endsWith('.js')?'text/javascript':'text/html'
  res.writeHead(200,{'Content-Type':mime+'; charset=utf-8','Cache-Control':'no-store'})
  res.end(data)
})
const http=makeServer()
function address(){return http.address() as {port:number}}
const io=new Server(http,{maxHttpBufferSize:1000000,allowRequest(req,done){
  const origin=req.headers.origin
  if(proxy)return done(null,!origin||origin==='https://'+domain||origin==='https://servicewechat.com')
  const local=origin==='http://'+req.socket.localAddress+':'+address().port
  const client=req.socket.localAddress===host&&lan?origin==='https://servicewechat.com':origin==='http://localhost:'+address().port
  done(null,allowed(req.socket.remoteAddress)&&(!origin||local||client))
}})
const members=(r:Room)=>Array.from(r.members.values(),m=>({id:m.id,name:m.name,role:m.role,online:!!m.socket}))
function roster(r:Room){persist(r);io.to(r.code).emit('members',members(r))}
function state(r:Room){return {map:r.map,frames:r.frames,lengths:r.lengths,revision:r.revision}}
// Only committed edits are persisted. Pointers, transient locks and previews stay in memory.
const db=new DatabaseSync(process.env.BOARD_DB||fileURLToPath(new URL(lan?'../rooms.sqlite-lan':proxy?'../rooms.sqlite-proxy':'../rooms.sqlite',import.meta.url)))
db.exec('CREATE TABLE IF NOT EXISTS rooms (code TEXT PRIMARY KEY, saved INTEGER, body TEXT)')
const write=db.prepare('INSERT OR REPLACE INTO rooms VALUES(?,?,?)')
const drop=db.prepare('DELETE FROM rooms WHERE code=?')
function persist(r:Room){
  if(!rooms.has(r.code))return
  const users=Array.from(r.members.values(),({id,name,token,role})=>({id,name,token,role}))
  write.run(r.code,Date.now(),JSON.stringify({...state(r),password:r.password,users}))
}
const expiry=3600000
db.prepare('DELETE FROM rooms WHERE saved<?').run(Date.now()-expiry)
for(const row of db.prepare('SELECT * FROM rooms').all()){
  const {users,...data}=JSON.parse(String(row.body))
  const code=String(row.code)
  rooms.set(code,{...data,code,emptySince:Number(row.saved),members:new Map(users.map((m:Member)=>[m.id,m]))})
}
function handoff(r:Room){
  const next=Array.from(r.members.values()).find(x=>x.socket)
  if(next&&!members(r).some(m=>m.role==='host'))next.role='host'
  roster(r)
}
function closeRoom(r:Room){
  rooms.delete(r.code);drop.run(r.code)
  io.to(r.code).emit('closed','房间已关闭')
  io.in(r.code).disconnectSockets(true)
}
io.on('connection',socket=>{
  let room:Room|undefined,me:Member|undefined
  let attempts=0
  socket.on('enter',(data,ack)=>{
    if(typeof ack!=='function'||room)return
    const fail=(error:string)=>ack({error})
    if(proxy&&++attempts>5)return fail('请重新连接后再试')
    const name=String(data?.name??'').trim().slice(0,16)
    if(!name)return fail('请输入昵称')
    const password=String(data.password??'').slice(0,64)
    let r:Room|undefined,member:Member|undefined
    if(proxy&&data.create&&password.trim().length<8)return fail('互联网房间密码至少 8 位')
    if(data.create){
      if(rooms.size>=100)return fail('房间数量已达上限')
      let code:string
      do{code=String(randomInt(100000,1000000))}while(rooms.has(code))
      r={code,password:hash(password,code),members:new Map(),emptySince:0,
        map:Number.isInteger(data.map)&&data.map>=0&&data.map<13?data.map:0,
        frames:Array.from({length:10},()=>[]),lengths:Array(10).fill(1.5),revision:0}
      rooms.set(code,r)
    }else{
      r=rooms.get(data.code)
      if(!r)return fail('房间不存在或已关闭')
      member=Array.from(r.members.values()).find(m=>m.token===data.token&&!m.socket)
      if(data.token&&!member)return fail('该身份已失效，请重新加入')
      if(!member&&hash(password,r.code)!==r.password)return fail('房间密码错误')
      if(!member&&!r.members.size)return fail('房间已过期，请重新创建')
      if(!member&&r.members.size>=10)return fail('房间已满')
    }
    if(!member)member={id:id(),name,token:id(),role:data.create?'host':'editor'}
    room=r;me=member;me.socket=socket
    const wasEmpty=r.emptySince
    r.members.set(me.id,me);r.emptySince=0
    if(wasEmpty)setTimeout(()=>{
      if(!rooms.has(r.code)||r.emptySince)return
      for(const m of r.members.values())if(!m.socket)r.members.delete(m.id)
      handoff(r)
    },30000).unref()
    if(!members(r).some(m=>m.role==='host'))me.role='host'
    socket.join(r.code)
    ack({code:r.code,id:me.id,token:me.token,state:state(r),members:members(r)})
    roster(r)
  })
  socket.on('rtt',(_,ack)=>{if(room&&typeof ack==='function')ack(true)})
  let lastMove=0
  socket.on('presence',data=>{
    if(!room||!me)return
    if(!data)return socket.to(room.code).emit('presence',{id:me.id})
    if(Date.now()-lastMove<25||!validPoint(data.p)||!validStep(data.step)||data.map!==room.map)return
    lastMove=Date.now()
    const obj=me.role!=='viewer'&&validObject(data.obj)&&data.obj.p.length<1500?data.obj:null
    socket.to(room.code).volatile.emit('presence',{id:me.id,name:me.name,map:room.map,step:data.step,p:data.p,obj})
  })
  socket.on('lock',(data,ack)=>{
    if(typeof ack==='function')ack(!!(room&&me&&data&&acquire(room,me,data.step,data.id)))
  })
  socket.on('release',()=>{if(room&&me)unlock(room,me)})
  socket.on('patch',(p,ack)=>{
    if(!room||!me||typeof ack!=='function')return
    if(!apply(room,me,p))return ack({error:'权限或对象状态已变化，已恢复房间数据',state:state(room)})
    persist(room)
    socket.to(room.code).emit('patch',p)
    ack({revision:room.revision})
  })
  socket.on('map',i=>{
    if(!room||me?.role!=='host'||!Number.isInteger(i)||i<0||i>=13||i===room.map)return
    locks.delete(room)
    room.map=i;room.frames=Array.from({length:10},()=>[]);room.lengths=Array(10).fill(1.5)
    room.revision++;persist(room);io.to(room.code).emit('reset',state(room))
  })
  socket.on('playback',data=>{
    if(!room||me?.role!=='host'||!data||!validStep(data.step)||![.25,.5,1,1.5,2].includes(data.rate))return
    if(data.t!==null&&(!Number.isFinite(data.t)||data.t<0||data.t>900))return
    socket.to(room.code).emit('playback',{step:data.step,t:data.t,playing:!!data.playing,rate:data.rate,loop:!!data.loop})
  })
  socket.on('manage',data=>{
    const r=room
    if(!r||me?.role!=='host'||!data)return
    if(data.action==='close')return closeRoom(r)
    const target=r.members.get(data.id)
    if(!target||target===me)return
    unlock(r,target)
    if(data.action==='kick'){
      r.members.delete(target.id)
      target.socket?.emit('closed','已被移出房间')
      target.socket?.disconnect(true)
    }else if(data.action==='host'&&target.socket){
      me.role='editor';target.role='host'
    }else if(['editor','viewer'].includes(data.action))target.role=data.action
    roster(r)
  })
  socket.on('leave',()=>{
    if(room&&me){
      room.members.delete(me.id)
      if(!room.members.size)closeRoom(room)
      else handoff(room)
    }
    socket.disconnect(true)
  })
  socket.on('disconnect',()=>{
    if(!room||!me)return
    const r=room,m=me
    io.to(r.code).emit('presence',{id:m.id})
    unlock(r,m);m.socket=undefined
    if(!members(r).some(x=>x.online))r.emptySince=Date.now()
    roster(r)
    setTimeout(()=>{
      if(m.socket||!r.members.has(m.id)||!rooms.has(r.code))return
      if(!members(r).some(x=>x.online))return
      r.members.delete(m.id)
      handoff(r)
    },30000).unref()
  })
})
setInterval(()=>{
  for(const r of rooms.values()){
    if(r.emptySince&&Date.now()-r.emptySince>expiry)closeRoom(r)
    else if(!r.emptySince)persist(r)
  }
},60000).unref()
function ready(){
  console.log('READY http://'+host+':'+address().port)
  if(lan&&port)console.log('PC: http://127.0.0.1:'+address().port+'  |  Phone: http://'+host+':'+address().port+'/health')
}
function failed(error:NodeJS.ErrnoException){
  console.error(error.code==='EADDRINUSE'?'Port '+port+' already in use. Close the previous server or set PORT.':error.message)
  process.exit(1)
}
http.on('error',failed).listen(port,host,()=>{
  if(!lan)return ready()
  // Both listeners share one namespace, member registry and lock table.
  const desktop=makeServer()
  io.attach(desktop)
  desktop.on('error',failed).listen(address().port,'127.0.0.1',ready)
})
