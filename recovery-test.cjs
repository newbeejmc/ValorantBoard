const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {spawn}=require('node:child_process')
const {once}=require('node:events')
const assert=require('node:assert/strict')
const {io}=require('socket.io-client')
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'vb-test-'))
const db=path.join(dir,'test.sqlite')
let server,socket
async function open(){
  server=spawn(process.execPath,['server.ts'],{env:{...process.env,PORT:'0',BOARD_DB:db},stdio:['ignore','pipe','inherit']})
  const [line]=await once(server.stdout,'data')
  socket=io(line.toString().trim().split(' ')[1],{transports:['websocket'],reconnection:false})
}
async function close(){
  socket?.disconnect()
  if(server?.exitCode===null){const done=once(server,'exit');server.kill();await done}
}
async function test(){
  await open()
  const name='房主'
  const {code,token}=await socket.timeout(3000).emitWithAck('enter',{create:true,name})
  await socket.timeout(3000).emitWithAck('patch',{map:0,step:0,changes:[],previous:1.5,duration:6})
  await close()
  await open()
  const user=await socket.timeout(3000).emitWithAck('enter',{code,token,name})
  assert.equal(user.members[0].role,'host')
  assert.equal(user.state.lengths[0],6)
  console.log('PASS SQLite recovery after server restart')
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{
  await close()
  for(const file of [db,db+'-journal'])if(fs.existsSync(file))fs.unlinkSync(file)
  fs.rmdirSync(dir)
})
