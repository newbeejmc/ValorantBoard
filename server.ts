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
const port=Number(process.env.PORT??4173)
const site=new Map<string,string>()
for(const path of ['index.html','board.css','art.js','catalog.js','bounds.js','tactics.js','editor.js','board.js','benchmark.js','online.js','online.css']){
  site.set('/'+path,readFileSync(new URL(path,import.meta.url),'utf8'))
}
const host='127.0.0.1'
const http=createServer((req,res)=>{
  const path=new URL(req.url||'/','http://localhost').pathname
  const name=path==='/'?'/index.html':path
  let data=site.get(name)
  if(!data||req.method!=='GET'){res.writeHead(404);return res.end()}
  if(name==='/index.html')data=data.replace("connect-src 'none'","connect-src 'self' ws://127.0.0.1:"+address().port+" ws://localhost:"+address().port)
    .replace('</html>','<link rel="stylesheet" href="online.css"><script src="/socket.io/socket.io.js"></script><script src="online.js"></script></html>')
  const mime=name.endsWith('.css')?'text/css':name.endsWith('.js')?'text/javascript':'text/html'
  res.writeHead(200,{'Content-Type':mime+'; charset=utf-8','Cache-Control':'no-store'})
  res.end(data)
})
function address(){return http.address() as {port:number}}
const io=new Server(http,{maxHttpBufferSize:1000000,allowRequest(req,done){
  const origin=req.headers.origin
  done(null,!origin||['http://127.0.0.1:','http://localhost:'].some(base=>origin===base+address().port))
}})
const members=(r:Room)=>Array.from(r.members.values(),m=>({id:m.id,name:m.name,role:m.role,online:!!m.socket}))
function roster(r:Room){io.to(r.code).emit('members',members(r))}
function state(r:Room){return {map:r.map,frames:r.frames,lengths:r.lengths,revision:r.revision}}
function closeRoom(r:Room){
  rooms.delete(r.code)
  io.to(r.code).emit('closed','房间已关闭')
  io.in(r.code).disconnectSockets(true)
}
io.on('connection',socket=>{
  let room:Room|undefined,me:Member|undefined
  socket.on('enter',(data,ack)=>{
    if(typeof ack!=='function'||room)return
    const fail=(error:string)=>ack({error})
    const name=String(data?.name??'').trim().slice(0,16)
    if(!name)return fail('请输入昵称')
    const password=String(data.password??'').slice(0,64)
    let r:Room|undefined,member:Member|undefined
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
      if(!member&&r.members.size>=10)return fail('房间已满')
    }
    if(!member)member={id:id(),name,token:id(),role:data.create?'host':'editor'}
    room=r;me=member;me.socket=socket
    r.members.set(me.id,me);r.emptySince=0
    socket.join(r.code)
    ack({code:r.code,id:me.id,token:me.token,state:state(r),members:members(r)})
    roster(r)
  })
  socket.on('manage',data=>{
    const r=room
    if(!r||me?.role!=='host'||!data)return
    if(data.action==='close')return closeRoom(r)
    const target=r.members.get(data.id)
    if(!target||target===me)return
    if(data.action==='kick'){
      r.members.delete(target.id)
      target.socket?.emit('closed','已被移出房间')
      target.socket?.disconnect(true)
    }else if(data.action==='host'&&target.socket){
      me.role='editor';target.role='host'
    }else if(['editor','viewer'].includes(data.action))target.role=data.action
    roster(r)
  })
  socket.on('disconnect',()=>{
    if(!room||!me)return
    const r=room,m=me
    m.socket=undefined
    if(!members(r).some(x=>x.online))r.emptySince=Date.now()
    roster(r)
    setTimeout(()=>{
      if(m.socket||!r.members.has(m.id)||!rooms.has(r.code))return
      r.members.delete(m.id)
      if(m.role==='host'){
        const next=Array.from(r.members.values()).find(x=>x.socket)
        if(next)next.role='host'
      }
      roster(r)
    },30000).unref()
  })
})
setInterval(()=>{
  for(const r of rooms.values())if(r.emptySince&&Date.now()-r.emptySince>3600000)closeRoom(r)
},60000).unref()
http.listen(port,host,()=>console.log('READY http://'+host+':'+address().port))
