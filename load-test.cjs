// Loopback transport test. Measures acknowledgement time, not rendering FPS or internet latency.
const {spawn}=require('node:child_process')
const {once}=require('node:events')
const {io}=require('socket.io-client')
const assert=require('node:assert/strict')
const server=spawn(process.execPath,['server.ts'],{env:{...process.env,PORT:'0',BOARD_DB:':memory:'},stdio:['ignore','pipe','inherit']})
const clients=[]
const timeout=setTimeout(()=>{server.kill();process.exit(1)},45000)
async function run(){
  const [line]=await once(server.stdout,'data')
  const url=line.toString().trim().split(' ')[1]
  let code
  const counts=Array(10).fill(0),latency=[]
  for(let i=0;i<=10;i++){
    const s=io(url,{transports:['websocket'],reconnection:false,forceNew:true})
    clients.push(s)
    const result=await s.timeout(4000).emitWithAck('enter',{name:'P'+i,create:i===0,code})
    if(i===10){assert.equal(result.error,'房间已满');break}
    assert.ok(result.code)
    code=result.code
    s.on('patch',()=>counts[i]++)
  }
  const start=performance.now()
  await Promise.all(clients.slice(0,10).map(async(s,i)=>{
    for(let j=0;j<20;j++){
      const id=i+'-'+j,after={id,t:'警告',hero:'',color:'#ffbb00',p:[[100+i*80,50+j*40]]}
      const begin=performance.now()
      const result=await s.timeout(5000).emitWithAck('patch',{map:0,step:0,changes:[{id,before:null,after}]})
      assert.ok(result.revision)
      latency.push(performance.now()-begin)
    }
  }))
  for(let i=0;i<100&&counts.some(n=>n<180);i++)await new Promise(resolve=>setTimeout(resolve,20))
  assert.ok(counts.every(n=>n===180))
  latency.sort((a,b)=>a-b)
  console.log('PASS 10 clients / 200 edits / 1800 deliveries / client 11 refused',
    {elapsedMs:Math.round(performance.now()-start),p95Ms:latency[189].toFixed(1)})
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{
  for(const s of clients)s.disconnect()
  server.kill();clearTimeout(timeout)
})
