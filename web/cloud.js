import {randomBytes,randomInt,scrypt} from 'node:crypto'
import {promisify} from 'node:util'
import {apply} from './room-rules.js'

const id=()=>randomBytes(24).toString('hex')
const hash=async(p,salt)=>(await promisify(scrypt)(p,salt,32)).toString('hex')
const validMap=n=>Number.isInteger(n)&&n>=0&&n<13
const blank=map=>({map,frames:Array.from({length:10},()=>[]),lengths:Array(10).fill(1.5),revision:0})
const error=message=>({error:message})
const period=2*3600000

// Each mutation reads a fresh snapshot and commits against that exact ETag.
// A competing writer forces a re-read and per-object validation before retry.
export async function transact(store,request){
  const {event,body,token,version}=request
  const enter=event==='enter',create=enter&&body?.create===true
  const password=String(body?.password??'').slice(0,64)
  const name=String(body?.name??'').trim().slice(0,16)
  if(enter&&!name)return error('请输入昵称')
  if(create&&password.trim().length<8)return error('公网测试请设置至少 8 位房间密码')
  for(let attempt=0;attempt<5;attempt++){
    const code=create?String(randomInt(100000,1000000)):request.code
    if(typeof code!=='string'||!/^\d{6}$/.test(code))return error('请输入六位房间号')
    const key='rooms/v1/'+code+'.json'
    const current=await store.read(key)
    let room=current?.data
    if(room&&room.expires<Date.now()){
      await store.remove(key,current.tag)
      if(create)continue
      return error('房间已到期')
    }
    if(create){
      if(room)continue
      const salt=id()
      room={salt,password:await hash(password,salt),members:[],state:blank(validMap(body.map)?body.map:0),
        version:0,expires:Date.now()+period}
    }
    if(!room)return error('房间不存在或已关闭')
    const members=room.members
    let me=members.find(m=>m.token===token)
    let dirty=false
    if(enter&&!token){
      if(!create&&await hash(password,room.salt)!==room.password)return error('房间密码错误')
      if(members.length>=10)return error('房间已满')
      me={name,id:id(),token:id(),role:create?'host':'editor'}
      members.push(me);dirty=true
    }
    if(!me)return error('身份已失效或已被移出，请重新加入')
    const host=me.role==='host'
    const info=()=>({version:room.version,members:members.map(({id,name,role})=>({id,name,role,online:true})),state:room.state})
    let remove=false
    if(event==='sync'&&version===room.version)return {unchanged:true}
    if(event==='patch'){
      if(!apply(room.state,me,body))return {...info(),conflict:'内容或权限已变化，已恢复服务器版本'}
      dirty=true
    }else if(event==='map'&&host&&validMap(body)){
      room.state=blank(body);dirty=true
    }else if(event==='manage'&&host&&body){
      const target=members.find(m=>m.id===body.id)
      if(body.action==='close')remove=true
      else if(target&&target!==me){
        if(body.action==='kick')members.splice(members.indexOf(target),1)
        else if(['viewer','editor','host'].includes(body.action)){
          if(body.action==='host')me.role='editor'
          target.role=body.action
        }
        dirty=true
      }
    }else if(event==='leave'){
      members.splice(members.indexOf(me),1)
      if(!members.length)remove=true
      else if(host)members[0].role='host'
      dirty=true
    }else if(!enter&&event!=='sync')return {...info(),conflict:'没有此操作权限'}
    if(remove){
      if(await store.remove(key,current.tag))return {closed:true}
      continue
    }
    if(dirty){
      room.version++
      const data=JSON.stringify(room)
      if(Buffer.byteLength(data)>600000)return error('房间容量已满，请减少标记')
      if(!await store.write(key,data,current?.tag))continue
    }
    return {...info(),...(enter?{id:me.id,token:me.token,code}:{})}
  }
  return error('房间忙，请重新连接')
}
