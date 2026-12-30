// Engine.IO v4 + Socket.IO default namespace. Only WebSocket JSON events and acknowledgements.
const remote=require('./remote.js')
function endpoint(input){
  if(remote&&input.trim()===remote)return 'wss://'+remote+'/socket.io/?EIO=4&transport=websocket'
  const [host,port='4174',extra]=input.trim().split(':')
  const ip=host.split('.')
  if(extra!==undefined||ip.length!==4||!ip.every(n=>/^(0|[1-9]\d{0,2})$/.test(n)&&+n<256)||
    !/^[1-9]\d{0,4}$/.test(port)||+port>65535)return ''
  if(!(ip[0]==='10'||ip[0]==='192'&&ip[1]==='168'||ip[0]==='172'&&+ip[1]>=16&&+ip[1]<=31))return ''
  return 'ws://'+host+':'+port+'/socket.io/?EIO=4&transport=websocket'
}
function connect(url,credentials,notify){
  let task,timeout,retry,identity,serial=0,callbacks={},deadline=0,online=false,stopped=false
  function stop(){
    stopped=true
    clearTimeout(timeout);clearTimeout(retry)
    if(task){
      const old=task
      task=null
      old.close({fail(){}})
    }
  }
  function finish(reason){stop();notify('closed',reason)}
  function open(){
    if(stopped)return
    let alive=true,heartbeat=10000
    function watchdog(){
      clearTimeout(timeout)
      timeout=setTimeout(lost,heartbeat)
    }
    function lost(){
      if(!alive||stopped)return
      alive=false;online=false;callbacks={}
      clearTimeout(timeout)
      if(task){task.close({fail(){}});task=null}
      if(!identity)return finish('无法连接，请检查电脑地址和同一 Wi-Fi 下的网络权限')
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
    task=wx.connectSocket({url,success(){},fail:()=>setTimeout(lost,0)})
    task.onError(lost);task.onClose(lost)
    task.onMessage(({data})=>{
      if(!alive||stopped||typeof data!=='string')return
      if(data==='2'){watchdog();return send('3')}
      if(data[0]==='0')return send('40')
      if(data.startsWith('40')){
        emit('enter',identity||credentials,r=>{
          if(r.error)return finish(r.error)
          identity={code:r.code,token:r.token,name:credentials.name}
          credentials=identity
          deadline=0;online=true;heartbeat=45000;watchdog()
          notify('joined',r)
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
    })
  }
  const api={leave(){if(online)api.emit('leave',null);stop()}}
  open()
  return api
}
module.exports={endpoint,connect,remote}
