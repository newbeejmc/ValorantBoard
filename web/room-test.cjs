const {spawn}=require('node:child_process')
const assert=require('node:assert/strict')
const {once}=require('node:events')
const {io}=require('socket.io-client')
const server=spawn(process.execPath,['server.ts'],{env:{...process.env,PORT:'0',BOARD_DB:':memory:'},stdio:['ignore','pipe','inherit']})
const clients=[]
const timeout=setTimeout(()=>{server.kill();process.exit(1)},30000)
async function run(){
  const [line]=await once(server.stdout,'data')
  const url=line.toString().trim().split(' ')[1]
  assert.equal((await fetch(url+'/server.ts')).status,404)
  assert.match(await (await fetch(url)).text(),/online.js/)
  async function enter(data){
    const s=io(url,{transports:['websocket'],forceNew:true,reconnection:false})
    clients.push(s)
    const result=await s.timeout(2500).emitWithAck('enter',data)
    return {s,...result}
  }
  const a=await enter({create:true,name:'甲',map:3,password:'abc'})
  const params={name:'乙',code:a.code,password:'abc'}
  assert.equal(a.members[0].role,'host')
  assert.equal((await enter({...params,password:'bad'})).error,'房间密码错误')
  const b=await enter(params)
  assert.equal(b.members.length,2)
  assert.equal(b.state.map,3)
  const c=await enter({create:true,name:'丙'})
  assert.notEqual(c.code,a.code)
  const manage=async action=>{
    const event=once(b.s,'members')
    a.s.emit('manage',{id:b.id,action})
    const [list]=await event
    assert.equal(list.find(m=>m.id===b.id).role,action)
  }
  await manage('viewer')
  const item=id=>({id,t:'警告',hero:'',color:'#ffaa00',p:[[400,500]]})
  const add=id=>({map:3,step:0,changes:[{id,before:null,after:item(id)}]})
  const send=(s,p)=>s.timeout(2000).emitWithAck('patch',p)
  assert.ok((await send(b.s,add('x'))).error)
  await manage('editor')
  const results=await Promise.all([send(a.s,add('a')),send(b.s,add('b'))])
  assert.ok(results.every(r=>r.revision))
  const claim=(s,id)=>s.timeout(2000).emitWithAck('lock',{step:0,id})
  assert.equal(await claim(a.s,'a'),true)
  assert.equal(await claim(b.s,'a'),false)
  assert.equal(await claim(b.s,'b'),true)
  const remove={map:3,step:0,changes:[{id:'a',before:item('a'),after:null}]}
  assert.ok((await send(b.s,remove)).error)
  a.s.emit('release')
  await send(a.s,add('a'))
  assert.equal(await claim(b.s,'a'),true)
  b.s.emit('release')
  console.log('PASS per-object lock, conflict rejection and handoff')
  const stale=await send(a.s,add('a'))
  assert.equal(stale.state.frames[0].length,2)
  const bad=add('z');bad.changes[0].after.p=[[1,null]]
  assert.ok((await send(a.s,bad)).error)
  const d=await enter({...params,name:'丁'})
  assert.equal(d.state.frames[0].length,2)
  const e=await enter({code:c.code,name:'戊'})
  assert.equal(e.state.frames[0].length,0)
  console.log('PASS concurrent edits, stale rejection, late join, data validation, isolation')
  console.log('PASS rooms, password, isolation, membership, permissions')
  await manage('host')
  const closed=once(a.s,'closed')
  b.s.emit('manage',{action:'close'})
  await closed
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{
  for(const s of clients)s.disconnect()
  server.kill();clearTimeout(timeout)
})
