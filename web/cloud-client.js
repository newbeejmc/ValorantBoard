// The temporary website uses the same editor events as the LAN client.
function io(){
  const handlers=new Map()
  let auth=null,version=0,snapshot,interval,queue=Promise.resolve(),epoch=0,waiting=false
  let failures=0,idle=0
  const fire=(event,...args)=>handlers.get(event)?.(...args)
  function accept(data,own){
    if(data.unchanged){idle++;return}
    idle=0
    const old=snapshot
    snapshot=data.state;version=data.version
    fire('members',data.members)
    if(data.conflict||snapshot.map!==old.map){fire('reset',snapshot);return}
    for(let step=0;step<10;step++){
      const before=new Map(old.frames[step].map(o=>[o.id,o]))
      const changes=[],skip=new Set(own?.step===step?own.changes.map(c=>c.id):[])
      for(const after of snapshot.frames[step]){
        const id=after.id,prev=before.get(id)
        if(!skip.has(id)&&JSON.stringify(prev)!==JSON.stringify(after))changes.push({id,before:prev||null,after})
        before.delete(id)
      }
      for(const [id,prev] of before)if(!skip.has(id))changes.push({id,before:prev,after:null})
      const duration=snapshot.lengths[step]===old.lengths[step]?undefined:snapshot.lengths[step]
      if(changes.length||duration!==undefined)fire('patch',{map:snapshot.map,step,changes,duration})
    }
  }
  async function request(event,body){
    const start=performance.now()
    const credentials=event==='enter'?{code:body.code,token:body.token}:auth
    const res=await fetch('/api/room',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({event,body,...credentials,version}),signal:AbortSignal.timeout(15000),keepalive:event==='leave'})
    const data=await res.json()
    if(!res.ok)throw Error(data.error||'连接失败')
    client.ms=Math.round(performance.now()-start)
    return data
  }
  function poll(){
    clearTimeout(interval)
    interval=setTimeout(()=>{
      if(!auth)return
      if(document.hidden||waiting){poll();return}
      client.emit('sync')
    },idle>12?6500:2200)
  }
  const client={
    connected:false,cloud:true,
    on(k,fn){handlers.set(k,fn)},
    connect(){client.connected=true;fire('connect')},
    disconnect(){epoch++;clearTimeout(interval);auth=null;waiting=false;client.connected=false;queue=Promise.resolve()},
    timeout(){return client},
    emit(event,body,ack){
      if(event==='rtt')return ack(null,client.ms)
      if(event==='lock')return ack(true)
      if(event==='leave'){if(auth)request(event).catch(()=>{});return}
      if(!['enter','patch','map','sync','manage'].includes(event))return
      const gen=epoch
      queue=queue.then(async()=>{
        if(gen!==epoch)return
        clearTimeout(interval)
        waiting=true
        try{
          const data=await request(event,body)
          if(gen!==epoch)return
          failures=0
          if(event==='enter'){
            if(data.error)return ack(data)
            auth={token:data.token,code:data.code};snapshot=data.state;version=data.version;idle=0
            ack(data)
          }else{
            if(data.closed||data.error)return fire('closed',data.error||'房间已关闭')
            accept(data,event==='patch'?body:null)
            if(ack)ack(data.conflict?{error:data.conflict,state:data.state}:{revision:data.state?.revision})
          }
          if(auth)document.getElementById('net').textContent='已连接 · 定时同步'
        }catch(e){
          if(gen!==epoch)return
          if(event==='enter')return ack({error:e.message||'连接失败，请重试'})
          if(event!=='sync'||++failures>=4)return fire('closed','同步中断，请重新加入房间')
          document.getElementById('net').textContent='网络异常，正在重试'
        }finally{
          if(gen===epoch){waiting=false;if(auth)poll()}
        }
      })
    }
  }
  client.volatile=client
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&auth&&!waiting)client.emit('sync')})
  return client
}
