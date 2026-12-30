// Engine.IO v4 + Socket.IO default namespace. JSON events and acknowledgements.
const remote=require('./remote.js')
function endpoint(input){
  input=input.trim().replace(/^http:\/\//i,'').replace(/\/(health)?$/,'')
  if(remote&&input.trim()===remote)return 'wss://'+remote+'/socket.io/?EIO=4&transport=websocket'
  const [host,port='4174',extra]=input.trim().split(':')
  const ip=host.split('.')
  if(extra!==undefined||ip.length!==4||!ip.every(n=>/^(0|[1-9]\d{0,2})$/.test(n)&&+n<256)||
    !/^[1-9]\d{0,4}$/.test(port)||+port>65535)return ''
  if(!(ip[0]==='10'||ip[0]==='192'&&ip[1]==='168'||ip[0]==='172'&&+ip[1]>=16&&+ip[1]<=31))return ''
  return 'ws://'+host+':'+port+'/socket.io/?EIO=4&transport=websocket'
}
// Keep a single GET and a single ordered POST in flight, as required by Engine.IO.
function polling(url,receive,fail){
  const base=url.replace(/^ws:/,'http:').replace('transport=websocket','transport=polling')
  let sid='',reading,writing,closed=false,n=0,leaving=false
  const queue=[]
  function request(method,data,done){
    const target=base+'&t='+Date.now()+'-'+(++n)+(sid?'&sid='+encodeURIComponent(sid):'')
    return wx.request({url:target,method,data,timeout:40000,dataType:'text',responseType:'text',
      header:{'content-type':'text/plain;charset=UTF-8'},
      success:r=>{
        if(closed)return
        if(r.statusCode!==200)return fail({errMsg:'HTTP '+r.statusCode})
        done(r.data)
      },fail:e=>{if(!closed)fail(e)}})
  }
  function read(){
    reading=request('GET',undefined,text=>{
      if(typeof text!=='string')return fail({errMsg:'响应格式不正确'})
      for(const packet of text.split('\x1e')){
        if(closed)return
        if(!sid){
          try{if(packet[0]==='0')sid=JSON.parse(packet.slice(1)).sid}catch{}
          if(!sid)return fail({errMsg:'地址不是战术板服务'})
        }
        receive({data:packet})
      }
      if(!closed)read()
    })
  }
  function flush(){
    if(closed||writing||!queue.length)return
    writing=request('POST',queue.shift(),()=>{
      writing=null
      if(leaving&&!queue.length){closed=true;reading.abort();return}
      flush()
    })
  }
  read()
  return {
    send({data}){
      if(data.startsWith('42["presence",')&&queue.length&&queue[queue.length-1].startsWith('42["presence",'))queue.pop()
      queue.push(data);flush()
    },
    close({graceful}={}){
      if(graceful&&writing){leaving=true;return}
      closed=true;if(reading)reading.abort();if(writing)writing.abort()
    }
  }
}
function detail(e){
  return String(e&&(e.errMsg||e.reason||e.code)||'连接超时').slice(0,100)
}
function connect(url,credentials,notify){
  let task,timeout,retry,identity,serial=0,callbacks={},deadline=0,online=false,stopped=false
  let fallback=false,firstError=''
  function stop(graceful=false){
    stopped=true
    clearTimeout(timeout);clearTimeout(retry)
    if(task){
      const old=task
      task=null
      if(typeof old.close==='function')old.close({graceful,fail(){}})
    }
  }
  function finish(reason){stop();notify('closed',reason)}
  function open(){
    if(stopped)return
    let alive=true,heartbeat=10000,enterSent=false
    function watchdog(){
      clearTimeout(timeout)
      timeout=setTimeout(lost,heartbeat)
    }
    function lost(e){
      if(!alive||stopped)return
      alive=false;online=false;callbacks={}
      clearTimeout(timeout)
      if(task&&typeof task.close==='function')task.close({fail(){}})
      task=null
      if(!fallback&&!enterSent&&url.startsWith('ws:')&&typeof wx.request==='function'){
        firstError=detail(e);fallback=true
        notify('transport','正在尝试 HTTP')
        retry=setTimeout(open,0)
        return
      }
      if(!identity){
        const reason=fallback?'WS '+firstError+' · HTTP '+detail(e):'WS '+detail(e)
        return finish(enterSent?'房间未确认，请检查房号后重试。'+reason:
          '微信无法连接。请检查本地网络权限，手机开热点时可改连同一路由器。'+reason)
      }
      if(!deadline)deadline=Date.now()+26000
      if(Date.now()>=deadline)return finish('连接超时，请重新加入')
      notify('retry')
      retry=setTimeout(open,1200)
    }
    function send(data){if(task&&alive)task.send({data,fail:lost})}
    function emit(event,payload,ack){
      if(!alive||stopped)return
      const id=ack?++serial:''
      if(ack)callbacks[id]=ack
      send('42'+id+JSON.stringify([event,payload]))
    }
    api.emit=emit
    watchdog()
    function receive({data}){
      if(!alive||stopped||typeof data!=='string')return
      if(data==='2'){watchdog();return send('3')}
      if(data[0]==='0')return send('40')
      if(data.startsWith('40')){
        enterSent=true
        emit('enter',identity||credentials,r=>{
          if(r.error)return finish(r.error)
          identity={code:r.code,token:r.token,name:credentials.name}
          credentials=identity
          deadline=0;online=true;heartbeat=45000;watchdog()
          notify('joined',{...r,transport:fallback?'HTTP 长轮询':'WebSocket'})
        })
      }else if(data.startsWith('43')){
        const i=data.indexOf('['),id=data.slice(2,i),cb=callbacks[id]
        delete callbacks[id]
        if(cb)cb(JSON.parse(data.slice(i))[0])
      }else if(data.startsWith('42')){
        const [event,body]=JSON.parse(data.slice(2))
        if(event==='closed')finish(body)
        else if(online)notify(event,body)
      }else if(data==='1'||data.startsWith('41')||data.startsWith('44'))lost()
    }
    try{
      if(fallback)task=polling(url,receive,lost)
      else{
        task=wx.connectSocket({url,success(){},fail:e=>setTimeout(()=>lost(e),0)})
        if(!task||!task.onMessage)return
        task.onError(lost);task.onClose(lost);task.onMessage(receive)
      }
    }catch(e){setTimeout(()=>lost({errMsg:e.message}),0)}
  }
  const api={leave(){if(online)api.emit('leave',null);stop(online&&fallback)}}
  open()
  return api
}
module.exports={endpoint,connect,remote}
