const {spawn}=require('node:child_process')
const {once}=require('node:events')
const {io}=require('socket.io-client')
const assert=require('node:assert/strict')
const domain='board.example.test'
const ctx={module:{},require:name=>{assert.equal(name,'./remote.js');return domain}}
require('node:vm').runInNewContext(require('node:fs').readFileSync('miniprogram/shared/socket.js','utf8'),ctx)
const {endpoint}=ctx.module.exports
assert.ok(endpoint(domain).startsWith('wss://'+domain+'/'))
assert.equal(endpoint('bad.example.test'),'')
assert.ok(endpoint('192.168.1.10').startsWith('ws://192.168.1.10:4174/'))
const server=spawn(process.execPath,['web/server.ts','--proxy'],{
  env:{...process.env,PORT:'0',BOARD_PUBLIC_HOST:domain,BOARD_PUBLIC_PORT:'27604',BOARD_DB:':memory:',BOARD_ICP:'TEST-ICP-ONLY'},
  stdio:['ignore','pipe','inherit']})
const sockets=[]
const limit=setTimeout(()=>{server.kill();process.exit(1)},20000)
async function run(){
  const [line]=await once(server.stdout,'data')
  const url=line.toString().trim().split(' ')[1]
  assert.equal(new URL(url).hostname,'127.0.0.1')
  const html=await (await fetch(url)).text()
  assert.ok(html.includes('wss://'+domain+':27604')&&!html.includes('ws://localhost'))
  assert.ok(html.includes('TEST-ICP-ONLY')&&html.includes('https://beian.miit.gov.cn/'))
  const client=origin=>{
    const s=io(url,{forceNew:true,transports:['websocket'],reconnection:false,extraHeaders:{Origin:origin}})
    sockets.push(s)
    return s
  }
  await once(client('https://wrong.example.test:27604'),'connect_error')
  await once(client('https://'+domain),'connect_error')
  const web=client('https://'+domain+':27604')
  await once(web,'connect')
  const enter=(s,data)=>s.timeout(3000).emitWithAck('enter',data)
  assert.ok((await enter(web,{name:'A',create:true})).error)
  const password='test-only'
  const result=await enter(web,{name:'A',create:true,password})
  assert.ok(result.code)
  const mini=client('https://servicewechat.com')
  await once(mini,'connect')
  const peer=await enter(mini,{name:'B',code:result.code,password})
  assert.equal(peer.members.length,2)
  const reset=once(mini,'reset')
  web.emit('map',1)
  assert.equal((await reset)[0].map,1)
  const replacement=client('https://'+domain+':27604')
  await once(replacement,'connect')
  const restored=await enter(replacement,{name:'A',code:result.code,token:result.token})
  assert.equal(restored.id,result.id)
  assert.equal(restored.members.length,2)
  assert.equal(restored.state.map,1)
  const poll=io(url,{forceNew:true,transports:['polling'],reconnection:false,extraHeaders:{Origin:'https://'+domain+':27604'}})
  sockets.push(poll)
  await once(poll,'connect')
  assert.equal((await enter(poll,{name:'C',code:result.code,password})).members.length,3)
  console.log('PASS ICP footer, overlap reconnect and polling fallback')
  console.log('PASS loopback proxy backend, WSS policy, origin rejection, password and two clients')
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{
  clearTimeout(limit)
  sockets.forEach(s=>s.disconnect());server.kill()
})
