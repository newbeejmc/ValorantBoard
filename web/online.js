// Loaded only by the room server. The bundled offline page has no network code.
;(()=>{
  $('lobby').querySelector('h1').insertAdjacentHTML('afterend',`
    <div id="roomForm">
      <b>多人协作</b>
      <input id="nickname" placeholder="昵称" aria-label="昵称" maxlength="16">
      <input id="password" placeholder="密码（可选）" aria-label="房间密码" type="password" maxlength="64">
      <button class="primary" id="createRoom">创建房间</button>
      <input id="roomCode" placeholder="六位房间号" aria-label="房间号" maxlength="6" inputmode="numeric">
      <button id="joinRoom">加入房间</button><small id="joinStatus" role="status"></small>
    </div>`)
  $('start').textContent='单人模式　→'
  $('editor').querySelector('aside').insertAdjacentHTML('afterbegin',`
    <div id="roomBox" hidden>
      <div class="row"><b id="roomTitle"></b><button id="invite">复制邀请</button></div>
      <small id="net" role="status"></small> <small id="rtt"></small>
      <details open><summary id="people"></summary><div id="members"></div></details>
      <div class="row"><button id="leaveRoom">退出房间</button><button id="endRoom">关闭房间</button></div>
    </div>`)
  const lan=document.querySelector('meta[name="lan-address"]')?.content
  if(lan){
    const hint=document.createElement('small')
    hint.textContent='小程序连接地址 · '+lan
    $('roomBox').prepend(hint)
    $('roomForm').querySelector('b').textContent='局域网协作'
  }
  if(location.protocol==='https:')$('password').placeholder='房间密码（至少 8 位）'
  const socket=io({autoConnect:false,transports:['websocket','polling'],tryAllTransports:true})
  if(socket.cloud){
    $('roomForm').querySelector('b').textContent='公网协作 · 连续闲置 2 小时过期'
    $('password').placeholder='房间密码（至少 8 位）'
    $('joinStatus').textContent='每隔几秒同步编辑。请使用临时密码，不要上传敏感信息。'
  }
  setInterval(()=>{
    if(!session||!ready)return
    const start=performance.now()
    socket.timeout(4000).emit('rtt',null,err=>{
      $('rtt').textContent=err?'':(socket.cloud?socket.ms:Math.round(performance.now()-start))+' ms'
    })
  },5000)
  const roles={host:'房主',editor:'编辑',viewer:'观察'}
  let session=null,role='',pending=null
  $('roomCode').value=new URLSearchParams(location.search).get('room')||''
  const overlay=document.createElement('canvas')
  overlay.id='peers';overlay.width=overlay.height=S
  $('paper').append(overlay)
  $('roomBox').insertAdjacentHTML('beforeend','<label><input type="checkbox" id="cursors" checked> 显示队友指针</label>')
  const peers=new Map()
  if(socket.cloud)$('cursors').parentElement.hidden=true
  let lastMove=0,peerFrame=0
  function showPeers(){
    peerFrame=0
    const c=overlay.getContext('2d')
    c.clearRect(0,0,S,S)
    if(!session||playhead!==null)return
    for(const [id,data] of peers){
      if(Date.now()-data.time>2000){peers.delete(id);continue}
      if(data.step!==step||data.map!==map)continue
      if(data.obj)draw(c,data.obj)
      if(!$('cursors').checked)continue
      const [x,y]=screen(data.p)
      c.save();c.translate(x,y)
      c.fillStyle='hsl('+parseInt(id.slice(0,4),16)%360+' 86% 70%)'
      c.beginPath();c.moveTo(0,0);c.lineTo(8,29);c.lineTo(14,16);c.lineTo(28,11);c.closePath();c.fill()
      c.font='bold 20px system-ui';c.strokeStyle='#111';c.lineWidth=5
      c.strokeText(data.name,20,36,180);c.fillText(data.name,20,36,180)
      c.restore()
    }
  }
  function redrawPeers(){if(!peerFrame)peerFrame=requestAnimationFrame(showPeers)}
  $('cursors').onchange=redrawPeers
  socket.on('presence',data=>{
    if(!data.p)peers.delete(data.id)
    else peers.set(data.id,{...data,time:Date.now()})
    redrawPeers()
  })
  setInterval(()=>{if(peers.size)redrawPeers()},500)
  live.addEventListener('pointermove',e=>{
    if(!session||!ready||playhead!==null||performance.now()-lastMove<40)return
    lastMove=performance.now()
    const obj=drag?.obj
    socket.volatile.emit('presence',{map,step,p:pos(e),obj:obj?.p?.length&&obj.p.length<1500?obj:null})
  })
  function clearPreview(){if(session&&ready)socket.emit('presence',null)}
  live.addEventListener('pointerleave',clearPreview)
  live.addEventListener('pointerup',clearPreview)
  // Keep optimistic additions above committed items until the server orders them.
  const pendingAdds=new Set()
  let ready=false
  socket.on('recovering',message=>{
    if(!session)return
    ready=false
    if(drag)cancel()
    $('net').textContent=message
  })
  socket.on('recovered',()=>{
    if(session){ready=true;$('net').textContent='已连接 · 定时同步'}
  })
  function writable(){
    if(ready&&role!=='viewer')return true
    statusText(ready?'观察者只能查看':'正在连接，暂时不能编辑')
    return false
  }
  function replaceState(data){
    stop();if(drag)cancel()
    pendingAdds.clear();pick(null);past=[];future=[]
    const changed=map!==data.map
    map=data.map;frames=data.frames;lengths=data.lengths
    if(changed){step=0;tool('移动');labels();fetchMap()}
    render();roster()
  }
  function receive(p){
    if(!session||p.map!==map)return
    const list=frames[p.step],byId=new Map(list.map(o=>[o.id,o]))
    const moving=p.step===step&&drag?.index!==undefined?list[drag.index]:null
    for(const {id,after} of p.changes){
      if(after)byId.set(id,after)
      else byId.delete(id)
    }
    if(moving&&byId.get(moving.id)!==moving){cancel();statusText('其他成员已修改此对象')}
    const values=Array.from(byId.values())
    frames[p.step]=pendingAdds.size?values.filter(o=>!pendingAdds.has(o.id))
      .concat(values.filter(o=>pendingAdds.has(o.id))):values
    if(moving&&drag)drag.index=frames[p.step].indexOf(moving)
    if(p.duration!==undefined)lengths[p.step]=p.duration
    render();roster()
  }
  function sendPatch(p){
    const added=p.changes.filter(c=>!c.before).map(c=>c.id)
    for(const id of added)pendingAdds.add(id)
    socket.emit('patch',p,response=>{
      for(const id of added)pendingAdds.delete(id)
      if(!session||!response.error)return
      replaceState(response.state);statusText(response.error)
    })
  }
  function submit(next,times){
    if(!writable()){render();return}
    const old=new Map(frames[step].map(o=>[o.id,o]))
    const changes=[]
    for(const after of next){
      const before=old.get(after.id)??null
      old.delete(after.id)
      if(before!==after)changes.push({id:after.id,before,after})
    }
    for(const [id,before] of old)changes.push({id,before,after:null})
    const p={step,map,changes}
    if(times[step]!==lengths[step]){p.duration=times[step];p.previous=lengths[step]}
    if(!changes.length&&p.duration===undefined){render();roster();return}
    frames[step]=next;lengths=times
    past.push(p);future=[]
    if(past.length>80)past.shift()
    sendPatch(p);render();roster()
  }
  socket.on('patch',receive)
  socket.on('reset',replaceState)
  let renewal
  function lock(action){
    const request={step,id:action.obj.id}
    const reserve=()=>socket.emit('lock',request,ok=>{
      if(!ok&&drag===action){cancel();statusText('该对象正在被其他成员操作')}
    })
    reserve()
    renewal=setInterval(reserve,2000)
  }
  function release(){
    clearInterval(renewal)
    // The pointer-up handler commits in this turn. Release after its patch.
    queueMicrotask(()=>{if(socket.connected)socket.emit('release')})
  }
  function travelShared(from,to){
    if(!writable()||!from.length)return
    const original=from.at(-1)
    let p=original
    if(from===past){
      p={...original,changes:original.changes.map(({id,before,after})=>({id,before:after,after:before}))}
      if(p.duration!==undefined)[p.duration,p.previous]=[p.previous,p.duration]
    }
    const items=new Map(frames[p.step].map(o=>[o.id,o]))
    const conflict=p.changes.some(c=>JSON.stringify(items.get(c.id)??null)!==JSON.stringify(c.before))
    if(conflict||p.previous!==undefined&&p.previous!==lengths[p.step]){
      from.pop();render();return statusText('该操作涉及的内容已被修改，已跳过')
    }
    from.pop();to.push(original);step=p.step
    receive(p);sendPatch(p)
  }
  const shared={submit,writable,lock,release,travelShared,redrawPeers,clearPreview,changeMap(i){
    if(role!=='host'||!ready)return statusText('只有房主可以更换地图')
    if(confirm('切换将清空全员战术，继续？'))socket.emit('map',i)
    labels()
  }}
  let presenting=false
  function broadcast(){
    if(!ready||role!=='host')return
    presenting=playhead!==null
    socket.emit('playback',{step,t:playhead,playing:timer!=null,loop:$('loop').checked,rate:Number($('rate').value)})
  }
  for(const id of ['play','edit','steps','rate','loop','scrub']){
    $(id).addEventListener(id==='scrub'?'input':['rate','loop'].includes(id)?'change':'click',broadcast)
  }
  setInterval(()=>{if(presenting&&ready&&role==='host')broadcast()},1000)
  socket.on('playback',data=>{
    if(!session||role==='host')return
    if(data.t===null){stop();go(data.step);return}
    $('rate').value=String(data.rate);$('loop').checked=data.loop
    if(timer!=null&&data.playing&&Math.abs(playhead-data.t)<.15)return
    pause();seek(data.t)
    if(data.playing&&playhead!==null){
      clock=performance.now();timer=requestAnimationFrame(advance)
      $('play').textContent='Ⅱ 暂停'
    }
  })
  function showMembers(list){
    if(!session)return
    role=list.find(m=>m.id===session.id)?.role
    if(role==='viewer'&&drag)cancel()
    $('play').title=!socket.cloud&&role==='host'?'同步全员播放':'仅本机预览'
    $('mapName').disabled=$('clear').disabled=role!=='host'
    $('endRoom').hidden=role!=='host'
    $('people').textContent=(socket.cloud?'房间成员 ':'在线成员 ')+list.filter(m=>m.online).length+' / 10'
    $('members').replaceChildren()
    for(const m of list){
      const row=document.createElement('div'),label=document.createElement('span')
      row.className='row'
      label.textContent=(m.id===session.id?'我 · ':'')+m.name+' · '+(m.online?roles[m.role]:'离线')
      row.append(label)
      if(role==='host'&&m.id!==session.id){
        const select=document.createElement('select')
        select.setAttribute('aria-label','管理 '+m.name)
        for(const [value,text] of Object.entries({'':'管理',editor:'可编辑',viewer:'仅观察',host:'转让房主',kick:'移出'}))select.add(new Option(text,value))
        select.onchange=()=>{
          const action=select.value;select.value=''
          if(action&&(!['host','kick'].includes(action)||confirm('确认执行此操作？')))socket.emit('manage',{id:m.id,action})
        }
        row.append(select)
      }
      $('members').append(row)
    }
  }
  function leave(reason,explicit=false){
    if(explicit&&ready)socket.emit('leave')
    sessionStorage.removeItem('vb.room')
    presenting=false
    pendingAdds.clear();peers.clear();redrawPeers()
    clearInterval(renewal)
    collaboration=null;ready=false;$('mapName').disabled=$('clear').disabled=false
    session=null;pending=null;socket.disconnect()
    $('roomBox').hidden=true
    $('joinStatus').textContent=reason
    $('editor').hidden=true;$('lobby').hidden=false
    for(const id of ['library','deck','bench','import','defaultMap'])$(id).disabled=false
    stop();frames=empty();reset();tool('移动');setAgent('');labels()
    history.replaceState(null,'',location.pathname)
  }
  function enter(create){
    if(pending)return
    const name=$('nickname').value.trim()
    if(!name){$('joinStatus').textContent='请输入昵称';return}
    if(dirty&&!confirm('进入房间会清空当前未保存的单人战术，继续？'))return
    pending={create,name,map,code:$('roomCode').value.trim(),password:$('password').value}
    $('joinStatus').textContent='连接中…'
    socket.connect()
  }
  socket.on('connect',()=>{
    const request=session?{name:session.name,code:session.code,token:session.token}:pending
    if(!request)return
    socket.emit('enter',request,result=>{
      pending=null
      if(result.error){
        if(session)return leave(result.error)
        socket.disconnect();$('joinStatus').textContent=result.error;return
      }
      pendingAdds.clear();peers.clear();redrawPeers()
      session={name:request.name,code:result.code,id:result.id,token:result.token}
      sessionStorage.setItem('vb.room',JSON.stringify(session))
      $('password').value=''
      $('roomTitle').textContent='房间 '+session.code
      $('roomBox').hidden=false;$('net').textContent='已连接'
      $('roomCode').value=session.code
      history.replaceState(null,'','?room='+session.code)
      for(const id of ['library','deck','bench','import','defaultMap'])$(id).disabled=true
      collaboration=shared;ready=true;showMembers(result.members)
      stop();custom='';reset();map=result.state.map;frames=result.state.frames;lengths=result.state.lengths
      tool('移动');setAgent('');setTeam(side);fetchMap();openEditor()
    })
  })
  socket.on('members',showMembers)
  socket.on('closed',leave)
  socket.on('disconnect',()=>{$('rtt').textContent='';ready=false;if(session&&drag)cancel();if(session)$('net').textContent='连接中断，正在重连…'})
  socket.on('connect_error',()=>{$('joinStatus').textContent='房间服务不可用，正在重试…'})
  $('createRoom').onclick=()=>enter(true)
  $('joinRoom').onclick=()=>enter(false)
  $('invite').onclick=async()=>{
    const invite=lan?'http://'+lan+location.pathname+location.search:location.href
    try{await navigator.clipboard.writeText(invite);$('net').textContent='已复制邀请链接'}
    catch{prompt('复制邀请链接',invite)}
  }
  $('leaveRoom').onclick=()=>leave('已退出房间',true)
  $('endRoom').onclick=()=>{if(confirm('关闭房间并断开所有成员？'))socket.emit('manage',{action:'close'})}
  if(performance.getEntriesByType('navigation')[0]?.type==='reload'){
    const previous=JSON.parse(sessionStorage.getItem('vb.room')||'null')
    if(previous?.code===$('roomCode').value){session=previous;socket.connect()}
  }
  const home=$('home').onclick
  $('home').onclick=()=>session?leave('已退出房间',true):home()
})()
