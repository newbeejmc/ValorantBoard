import { networkInterfaces } from 'node:os'
import {validStep,validPoint,validObject,locks,unlock,acquire,apply} from './room-rules.js'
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
const publicPort=proxy?(process.env.BOARD_PUBLIC_PORT||''):''
if(publicPort&&(!/^\d{1,5}$/.test(publicPort)||Number(publicPort)<1||Number(publicPort)>65535))throw Error('BOARD_PUBLIC_PORT must be a valid TCP port')
const publicOrigin=proxy?'https://'+domain+(publicPort?':'+publicPort:''):''
const icp=proxy?(process.env.BOARD_ICP||'').trim():''
if(icp&&!/^[\u4e00-\u9fffA-Za-z0-9 -]{6,50}$/.test(icp))throw Error('备案号格式不正确')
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
const shared='../miniprogram/shared/core.js'
site.set('/miniprogram/shared/core.js',readFileSync(new URL(shared,import.meta.url),'utf8'))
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
  if(name==='/index.html')data=data.replace("connect-src 'none'",proxy?"connect-src 'self' wss://"+domain+(publicPort?':'+publicPort:''):"connect-src 'self' ws://"+req.socket.localAddress+":"+address().port+" ws://localhost:"+address().port)
    .replace('</footer>',icp?'</footer><p style="text-align:center"><a style="color:#d5c9be" href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer">'+icp+'</a></p>':'</footer>')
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
  if(proxy)return done(null,!origin||origin===publicOrigin||origin==='https://servicewechat.com')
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
const attemptsByIp=new Map<string,{until:number,count:number}>()
function canEnter(socket:Socket){
  if(!proxy)return true
  const ip=String(socket.handshake.headers['x-forwarded-for']||socket.handshake.address).split(',').pop()!.trim()
  const now=Date.now()
  if(attemptsByIp.size>512)for(const [key,v] of attemptsByIp)if(v.until<=now)attemptsByIp.delete(key)
  let v=attemptsByIp.get(ip)
  if(!v||v.until<=now){v={until:now+60000,count:0};attemptsByIp.set(ip,v)}
  return ++v.count<=40
}
io.on('connection',socket=>{
  let room:Room|undefined,me:Member|undefined
  let attempts=0
  socket.on('enter',(data,ack)=>{
    if(typeof ack!=='function'||room)return
    const fail=(error:string)=>ack({error})
    if(proxy&&++attempts>5)return fail('请重新连接后再试')
    if(!data?.token&&!canEnter(socket))return fail('加入过于频繁，请稍后重试')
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
      member=Array.from(r.members.values()).find(m=>m.token===data.token)
      if(data.token&&!member)return fail('该身份已失效，请重新加入')
      // A refresh can arrive before the previous transport times out.
      if(member?.socket){
        member.socket.emit('closed','已在新连接中恢复房间')
        member.socket.disconnect(true)
      }
      if(!member&&hash(password,r.code)!==r.password)return fail('房间密码错误')
      if(!member&&!r.members.size)return fail('房间已过期，请重新创建')
      if(!member&&r.members.size>=10)return fail('房间已满')
    }
    if(!member)member={id:id(),name,token:id(),role:data.create?'host':'editor'}
    room=r;me=member;me.socket=socket
    const wasEmpty=r.emptySince
    r.members.set(me.id,me);r.emptySince=0
    if(wasEmpty)setTimeout(()=>{
      if(rooms.get(r.code)!==r||r.emptySince)return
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
    if(m.socket!==socket)return
    io.to(r.code).emit('presence',{id:m.id})
    unlock(r,m);m.socket=undefined
    if(!members(r).some(x=>x.online))r.emptySince=Date.now()
    roster(r)
    setTimeout(()=>{
      if(m.socket||!r.members.has(m.id)||rooms.get(r.code)!==r)return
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
