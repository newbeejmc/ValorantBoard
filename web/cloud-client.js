// The temporary website uses the same editor events as the LAN client.
function io(){
  const handlers=new Map()
  let auth=null,version=0,snapshot,interval,queue=Promise.resolve(),epoch=0,waiting=false
  let idle=0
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
  async function request(event,body,op){
    const start=performance.now()
    const credentials=event==='enter'?{code:body.code,token:body.token}:auth
    const res=await fetch('/api/room',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({event,body,...credentials,version,op}),signal:AbortSignal.timeout(15000),keepalive:event==='leave'})
    if(res.status===429||res.status>=500){
      throw Object.assign(Error('房间服务繁忙'),{wait:Number(res.headers.get('Retry-After'))*1000})
    }
    if(!res.ok)return {error:'请求未通过，请检查输入或战术大小'}
    const data=await res.json()
    if(data.retry)throw Error(data.error)
    client.ms=Math.round(performance.now()-start)
    return data
  }
  async function reliable(event,body,gen){
    const op=crypto.randomUUID()
    for(let n=0;gen===epoch;n++){
      try{return await request(event,body,op)}
      catch(e){
        if(gen!==epoch)return
        // Never repeat a create whose result might have been lost.
        if(event==='enter'&&(body.create||(!body.token&&n>=3)))throw e
        const wait=Math.min(60000,e.wait||Math.min(15000,800*2**n)+Math.random()*400)
        const label='网络或服务繁忙，'+Math.ceil(wait/1000)+' 秒后重试'
        if(auth)fire('recovering',label)
        else document.getElementById('joinStatus').textContent=label
        await new Promise(resolve=>setTimeout(resolve,wait))
      }
    }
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
          const data=await reliable(event,body,gen)
          if(gen!==epoch)return
          if(event==='enter'){
            if(data.error)return ack(data)
            auth={token:data.token,code:data.code};snapshot=data.state;version=data.version;idle=0
            ack(data)
          }else{
            if(data.closed||data.error)return fire('closed',data.error||'房间已关闭')
            if(data.replayed){
              snapshot=data.state;version=data.version
              fire('members',data.members);fire('reset',snapshot)
            }else accept(data,event==='patch'?body:null)
            if(ack)ack(data.conflict?{error:data.conflict,state:data.state}:{revision:data.state?.revision})
          }
          if(auth)fire('recovered')
        }catch(e){
          if(gen!==epoch)return
          if(event==='enter')return ack({error:e.message||'连接失败，请重试'})
          fire('recovering','同步异常，正在重新获取房间数据')
          version=-1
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
