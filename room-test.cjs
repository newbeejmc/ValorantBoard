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
  await manage('editor')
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
