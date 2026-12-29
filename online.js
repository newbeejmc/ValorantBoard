// Loaded only by the loopback server. The bundled offline page has no network code.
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
      <small id="net" role="status"></small>
      <details open><summary id="people"></summary><div id="members"></div></details>
      <div class="row"><button id="leaveRoom">退出房间</button><button id="endRoom">关闭房间</button></div>
    </div>`)
  const socket=io({autoConnect:false,transports:['websocket']})
  const roles={host:'房主',editor:'编辑',viewer:'观察'}
  let session=null,role='',pending=null
  $('roomCode').value=new URLSearchParams(location.search).get('room')||''
  let ready=false
  function writable(){
    if(ready&&role!=='viewer')return true
    statusText(ready?'观察者只能查看':'正在连接，暂时不能编辑')
    return false
  }
  function replaceState(data){
    stop();if(drag)cancel()
    pick(null);past=[];future=[]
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
    frames[p.step]=Array.from(byId.values())
    if(moving&&drag)drag.index=frames[p.step].indexOf(moving)
    if(p.duration!==undefined)lengths[p.step]=p.duration
    render();roster()
  }
  function sendPatch(p){
    socket.emit('patch',p,response=>{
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
    if(!changes.length&&p.duration===undefined)return
    frames[step]=next;lengths=times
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
  const shared={submit,writable,lock,release,changeMap(i){
    if(role!=='host'||!ready)return statusText('只有房主可以更换地图')
    if(confirm('切换将清空全员战术，继续？'))socket.emit('map',i)
    labels()
  }}
  function showMembers(list){
    if(!session)return
    role=list.find(m=>m.id===session.id)?.role
    if(role==='viewer'&&drag)cancel()
    $('mapName').disabled=$('clear').disabled=role!=='host'
    $('endRoom').hidden=role!=='host'
    $('people').textContent='在线成员 '+list.filter(m=>m.online).length+' / 10'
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
  function leave(reason){
    clearInterval(renewal)
    collaboration=null;ready=false;$('mapName').disabled=$('clear').disabled=false
    session=null;pending=null;socket.disconnect()
    $('roomBox').hidden=true
    $('joinStatus').textContent=reason
    $('editor').hidden=true;$('lobby').hidden=false
    for(const id of ['library','deck','bench','import','defaultMap'])$(id).disabled=false
    stop();frames=empty();reset();tool('移动')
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
      session={name:request.name,code:result.code,id:result.id,token:result.token}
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
  socket.on('disconnect',()=>{ready=false;if(session&&drag)cancel();if(session)$('net').textContent='连接中断，正在重连…'})
  socket.on('connect_error',()=>{$('joinStatus').textContent='本机服务不可用，正在重试…'})
  $('createRoom').onclick=()=>enter(true)
  $('joinRoom').onclick=()=>enter(false)
  $('invite').onclick=async()=>{
    try{await navigator.clipboard.writeText(location.href);$('net').textContent='已复制本机邀请链接'}
    catch{prompt('复制本机邀请链接',location.href)}
  }
  $('leaveRoom').onclick=()=>leave('已退出房间')
  $('endRoom').onclick=()=>{if(confirm('关闭房间并断开所有成员？'))socket.emit('manage',{action:'close'})}
  const home=$('home').onclick
  $('home').onclick=()=>session?leave('已退出房间'):home()
})()
