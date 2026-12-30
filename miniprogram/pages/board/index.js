const {connect,endpoint,remote}=require('../../shared/socket.js')
const roles={host:'房主',editor:'编辑',viewer:'观察'}
const toast=title=>wx.showToast({title,icon:'none'})
function decodeURIComponentSafe(value){
  try{return decodeURIComponent(value)}catch{return ''}
}
let sequence=0
const {maps,catalog,geography,S,specs,specialSkills,rotatePoint,reflectPath,setBounds,snapPoint,legalPoint,sightDistance,framePlan,sampleFrames}=require('../../shared/core.js')
const teams=['#ff8569','#58ddbb']
const agents=catalog.map(a=>({name:a.name,pic:'/assets/agents/'+a.en.toLowerCase().replace('/','-')+'.png'}))
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const last=a=>a[a.length-1]
const tau=Math.PI*2
function info(i){
  const a=catalog[i]
  return {agent:i,color:a.color,skills:['C','Q','E','X'].map(key=>({key,name:a.skills[key][0]}))}
}
function path(c,points){
  c.beginPath();c.moveTo(...points[0])
  for(let i=1;i<points.length;i++)c.lineTo(...points[i])
  c.stroke()
}
function ring(c,x,y,r,alpha){
  c.beginPath();c.arc(x,y,r,0,tau);c.globalAlpha=alpha;c.fill();c.globalAlpha=1;c.stroke()
}
Page({
  data:{duration:1.5,durations:[.5,1,1.5,2,3,4,5,8,10,15,30],preview:false,playing:false,zoom:100,sight:false,extras:['朝向','测距','爆能器','警告'],sizeIndex:1,
    sizes:Array.from({length:15},(_,i)=>(40+i*10)+'%'),panel:false,ready:false,status:'',remote,address:remote,nick:'',password:'',issue:'',code:'',step:0,
    steps:Array.from({length:10},(_,i)=>'第 '+(i+1)+' 步'),map:0,names:maps.map(m=>m[0]),team:0,agents,...info(0),slot:'',mode:'英雄',
    tools:['英雄','移动','画笔','删除'],bounceMax:0,bounces:0,canUndo:false,count:0,
    loading:'正在载入地图',hint:'单指放置 · 双指缩放平移'},
  onLoad(q){
    if(q&&q.address&&endpoint(decodeURIComponentSafe(q.address))&&/^\d{6}$/.test(q.code)){
      this.setData({address:decodeURIComponentSafe(q.address),code:q.code,panel:true})
    }
  },
  onShareAppMessage(){
    const path='/pages/board/index'
    if(!this.data.ready)return {title:'无畏契约战术板',path}
    return {title:'加入战术房间 '+this.data.code,path:path+'?address='+encodeURIComponent(this.data.address.trim())+'&code='+this.data.code}
  },
  manage(e){
    if(!this.data.ready||this.data.role!=='host')return
    const {id}=e.currentTarget.dataset,room=this.room
    const member=this.data.members.find(m=>m.id===id)
    if(!member||id===this.me)return
    const actions=member.role==='viewer'?['editor']:['viewer']
    if(member.online)actions.push('host')
    actions.push('kick')
    const names={editor:'允许编辑',viewer:'设为观察',host:'转让房主',kick:'移出房间'}
    wx.showActionSheet({itemList:actions.map(k=>names[k]),success:res=>{
      const action=actions[res.tapIndex]
      const send=()=>{if(room===this.room&&this.data.ready)room.emit('manage',{action,id})}
      if(action==='host'||action==='kick')wx.showModal({title:names[action],content:'确认对 '+member.name+' 执行此操作？',success:r=>{if(r.confirm)send()}})
      else send()
    }})
  },
  closeRoom(){
    const room=this.room
    wx.showModal({title:'关闭房间',content:'所有成员将退出，房间战术会被删除。',success:r=>{
      if(r.confirm&&room===this.room&&this.data.role==='host')room.emit('manage',{action:'close'})
    }})
  },
  resetPeers(){
    clearInterval(this.pulse)
    this.peers=new Map();this.pingPending=false;this.showing=false;this.setData({latency:''})
  },
  monitor(){
    this.resetPeers()
    const ping=()=>{
      if(!this.data.ready)return
      const start=Date.now()
      if(this.pingPending)return
      this.pingPending=true
      this.room.emit('rtt',null,()=>{this.pingPending=false;this.setData({latency:(Date.now()-start)+' ms'})})
    }
    ping()
    let ticks=0
    this.pulse=setInterval(()=>{
      if(++ticks%10===0)ping()
      for(const [id,v] of this.peers)if(Date.now()-v.time>2000){this.peers.delete(id);this.schedule()}
    },500)
  },
  previewAt(p){
    if(!this.data.ready||this.lastSent&&Date.now()-this.lastSent<50)return
    this.lastSent=Date.now();this.showing=true
    const obj=this.temp.obj
    this.room.emit('presence',{step:this.data.step,map:this.data.map,p,obj:obj.p.length<1500?obj:null})
  },
  paintPeers(c){
    if(!this.data.ready||this.play||!this.peers)return
    for(const data of this.peers.values()){
      if(data.step!==this.data.step||data.map!==this.data.map)continue
      if(data.obj)this.paint(c,data.obj)
      const [x,y]=rotatePoint(data.p,this.turn())
      c.save();c.translate(x,y);c.scale(1/this.view.k,1/this.view.k)
      c.fillStyle='#73f5d0';c.fillRect(-7,-7,14,14)
      c.font='bold 32px sans-serif';c.lineWidth=6;c.strokeStyle='#111'
      c.strokeText(data.name,0,-31,250);c.fillText(data.name,0,-31,250)
      c.restore()
    }
  },
  copyStep(){
    const i=this.data.step
    if(!this.writable()||i===9||!this.items.length)return
    const items=this.items,target=this.frames[i+1]
    const copy=()=>{
      if(!this.writable()||items!==this.items||target!==this.frames[i+1])return
      this.selectStep(i+1);this.commit(items.slice())
    }
    if(!target.length)return copy()
    wx.showModal({title:'覆盖下一步？',content:'用当前站位和标注替换下一步。',success:r=>{if(r.confirm)copy()}})
  },
  changeDuration(e){
    const i=this.data.step,duration=this.data.durations[Number(e.detail.value)]
    if(!this.writable()||duration===this.lengths[i])return
    if(!this.room){this.lengths[i]=duration;this.setData({duration});return}
    const frames=this.frames,p={map:this.data.map,step:i,previous:this.lengths[i],duration,changes:[]}
    this.busy=true
    this.room.emit('patch',p,r=>{
      if(frames!==this.frames)return
      this.busy=false
      if(r.error){this.restore(r.state);toast(r.error)}
      else this.applyPatch(p)
    })
  },
  broadcast(){
    if(this.room&&this.data.ready&&this.data.role==='host'){
      this.room.emit('playback',{step:this.data.step,t:this.play?this.play.t:null,playing:!!this.play&&this.play.running,loop:false,rate:1})
    }
  },
  playback(r){
    if(r.t===null){this.endPreview();this.selectStep(r.step);return}
    this.cancel()
    const plan=framePlan(this.frames,this.lengths)
    if(!plan.total)return
    const state=this.play={...r,plan,running:r.playing,time:Date.now()}
    this.setData({preview:true,playing:r.playing})
    const tick=()=>{
      if(this.play!==state)return
      const now=Date.now()
      if(state.running)state.t+=(now-state.time)*state.rate/1000
      state.time=now
      if(state.t>=plan.total){
        if(state.loop)state.t%=plan.total
        else{state.t=plan.total;state.running=false;this.setData({playing:false})}
      }
      const sample=sampleFrames(state.t,plan,this.frames,this.lengths,this.data.step,o=>this.facing(o),o=>{
        if(o.t!=='技能')return
        const id=o.hero+o.key
        return (specialSkills[id]||{}).life||(specs[id]||{}).life
      })
      state.items=sample.objects
      const label=(sample.i+1)+' · '+state.t.toFixed(1)+'s'
      if(label!==this.data.elapsed)this.setData({elapsed:label})
      this.draw()
      if(state.running)this.canvas.requestAnimationFrame(tick)
    }
    tick()
  },
  togglePlay(){
    if(this.busy||!this.base||!this.frames.some(a=>a.length))return
    const s=this.play
    this.playback({t:s&&s.t<s.plan.total?s.t:0,playing:!s||!s.running,rate:1,loop:false})
    this.broadcast()
  },
  endPreview(){
    this.play=null;this.setData({preview:false,playing:false});this.draw()
  },
  backToEdit(){this.endPreview();this.broadcast()},
  toggleRoom(){this.setData({panel:!this.data.panel,issue:''})},
  fill(e){
    const field=e.currentTarget.dataset.field
    if(field==='address')this.clearProbe()
    this.setData({[field]:e.detail.value})
  },
  clearProbe(){
    this.check=null
    this.setData({checking:false,diagnosis:''})
  },
  probe(){
    if(this.data.checking||this.room)return
    const socket=endpoint(this.data.address)
    if(!socket)return this.setData({diagnosis:'请输入电脑网页显示的局域网地址'})
    const url=socket.split('/socket.io/')[0].replace(/^ws/,'http')+'/health'
    const check=this.check={}
    this.setData({checking:true,diagnosis:'',issue:''})
    const done=diagnosis=>{
      if(this.check!==check)return
      this.check=null
      this.setData({checking:false,diagnosis})
    }
    const fail=e=>done('微信请求失败 · '+String(e.errMsg||e.message||'请检查本地网络权限').slice(0,160))
    try{
      wx.request({url,method:'GET',timeout:6000,dataType:'text',fail,success:r=>{
        if(r.statusCode===200&&String(r.data).trim()==='ValorantBoard OK'){
          done('微信已连通战术板服务，可以尝试加入房间')
        }else done('HTTP '+r.statusCode+' · 未识别到战术板服务，请核对端口')
      }})
    }catch(e){fail(e)}
  },
  enter(e){
    if(this.room||!this.canvas)return
    const {address,nick,code,password,map}=this.data
    const url=endpoint(address),create=e.currentTarget.dataset.action==='create'
    if(!url||!nick.trim()||!create&&!/^\d{6}$/.test(code)){
      return this.setData({issue:'请检查连接地址、昵称及六位房号'})
    }
    this.cancel()
    this.endPreview()
    this.clearProbe()
    this.local={map,frames:this.frames,step:this.data.step,lengths:this.lengths,items:this.items,history:this.history,flip:this.flipSide}
    this.setData({status:'连接中',issue:''})
    this.room=connect(url,{create,name:nick,code,password,map},(event,r)=>{
      if(event==='transport')return this.setData({status:r})
      if(event==='closed')return this.exitRoom(r)
      if(event==='retry'){
        this.resetPeers();this.cancel();this.busy=false
        return this.setData({status:'重连中',ready:false})
      }
      if(event==='joined'){
        this.me=r.id
        this.setData({panel:false,password:'',ready:true,code:r.code,status:'已连接',transport:r.transport})
        this.monitor();this.roster(r.members);this.restore(r.state)
      }
      if(event==='presence'){
        if(r.p)this.peers.set(r.id,{...r,time:Date.now()})
        else this.peers.delete(r.id)
        this.schedule()
      }
      if(event==='members')this.roster(r)
      if(event==='reset')this.restore(r)
      if(event==='patch')this.applyPatch(r)
      if(event==='playback'&&!this.busy)this.playback(r)
    })
  },
  roster(list){
    const self=list.find(m=>m.id===this.me)
    if(!self)return
    if(self.role==='viewer')this.cancel()
    this.setData({members:list.map(m=>({...m,self:m.id===this.me,label:roles[m.role]})),role:self.role,roleName:roles[self.role],people:list.filter(m=>m.online).map(m=>m.name).join('、'),
      online:list.filter(m=>m.online).length})
  },
  restore(state){
    this.cancel();this.busy=false;this.frames=state.frames;this.lengths=state.lengths
    this.loadMap(state.map);this.selectStep(0)
  },
  selectStep(step){
    if(this.busy||!this.frames)return
    this.cancel();this.history=[];this.items=this.frames[step]
    this.setData({step,duration:this.lengths[step]});this.update()
  },
  pickStep(e){this.selectStep(Number(e.detail.value));this.broadcast()},
  leaveRoom(){this.exitRoom('')},
  onUnload(){this.check=null;clearInterval(this.pulse);this.play=null;this.release();if(this.room)this.room.leave()},
  exitRoom(issue){
    this.resetPeers()
    this.cancel()
    if(this.room)this.room.leave()
    this.room=null;this.frames=null;this.busy=false
    const {map,frames,lengths,step,items,history,flip}=this.local
    this.loadMap(map);this.frames=frames;this.lengths=lengths;this.items=items;this.history=history;this.flipSide=flip
    this.setData({ready:false,status:'',password:'',panel:!!issue,issue,step,duration:lengths[step],role:''})
    this.update()
  },
  writable(){return !this.play&&(!this.room||this.data.ready&&!this.busy&&this.data.role!=='viewer')},
  release(){
    if(this.showing&&this.room)this.room.emit('presence',null)
    this.showing=false;this.lastSent=0
    clearInterval(this.renew)
    if(this.renew&&this.room)this.room.emit('release',null)
    this.renew=null
  },
  lock(id){
    const drag=this.temp,request=()=>this.room.emit('lock',{id,step:this.data.step},ok=>{
      if(!ok&&this.temp===drag){this.cancel();toast('其他成员正在操作')}
    })
    this.renew=setInterval(request,2000);request()
  },
  applyPatch(p){
    if(p.duration!==undefined){
      this.lengths[p.step]=p.duration
      if(this.data.step===p.step)this.setData({duration:p.duration})
    }
    const items=new Map(this.frames[p.step].map(o=>[o.id,o]))
    for(const c of p.changes){
      if(c.after)items.set(c.id,c.after)
      else items.delete(c.id)
    }
    this.frames[p.step]=Array.from(items.values())
    if(p.step!==this.data.step)return
    this.items=this.frames[p.step]
    if(this.temp&&this.temp.index!==undefined){
      const id=this.temp.obj.id
      if(p.changes.some(c=>c.id===id))this.cancel()
      else this.temp.index=this.items.findIndex(o=>o.id===id)
    }
    this.refresh()
  },
  submit(changes,undo=false){
    this.temp=null
    if(!changes.length)return this.cancel()
    const patch={changes,map:this.data.map,step:this.data.step},frames=this.frames
    this.busy=true
    this.room.emit('patch',patch,r=>{
      if(this.frames!==frames)return
      this.busy=false
      if(r.error){this.restore(r.state);toast(r.error);return}
      if(undo)this.history.pop()
      else{
        this.history.push(changes.map(c=>({id:c.id,before:c.after,after:c.before})))
        if(this.history.length>50)this.history.shift()
      }
      this.applyPatch(patch)
    })
    this.release()
  },
  onReady(){
    this.items=[];this.history=[];this.icons={};this.flipSide=0
    this.createSelectorQuery().select('#radar').fields({node:true,size:true}).exec(res=>{
      const box=res[0]
      if(!box||!box.node){this.setData({loading:'画布未就绪，请重新编译'});return}
      this.canvas=box.node;this.ctx=this.canvas.getContext('2d')
      this.width=box.width;this.height=box.height
      this.loadMap(0)
    })
  },
  onResize(){
    if(!this.canvas)return
    this.createSelectorQuery().select('#radar').boundingClientRect(r=>{
      if(r&&r.width&&r.height){this.cancel();this.width=r.width;this.height=r.height;this.draw()}
    }).exec()
  },
  loadMap(i){
    this.play=null
    if(!this.room){
      this.frames=Array.from({length:10},()=>[])
      this.lengths=Array(10).fill(1.5)
    }
    this.setData({step:0,duration:this.lengths[0],preview:false,playing:false})
    this.view={x:0,y:0,k:1};this.gesture=null;this.setData({zoom:100})
    this.base=null;this.temp=null;this.items=[];this.history=[];this.flipSide=0
    this.setData({map:i,count:0,canUndo:false,loading:'正在载入地图',slot:'',mode:'英雄',bounceMax:0,hint:'单指放置 · 双指缩放平移'})
    const name=maps[i][1],pic=this.canvas.createImage()
    this.pending=pic;this.geo=geography[name]
    pic.onload=()=>{
      if(this.pending!==pic)return
      const c=this.ctx
      this.canvas.width=this.canvas.height=720
      c.drawImage(pic,0,0,720,720)
      const pixels=c.getImageData(0,0,720,720).data
      setBounds(pixels)
      this.mask=new Uint8Array(720*720)
      for(let i=0;i<this.mask.length;i++)this.mask[i]=pixels[i*4+3]<100?1:0
      this.base=pic;this.setData({loading:''});this.draw()
    }
    pic.onerror=()=>{if(this.pending===pic)this.setData({loading:'缺少本地地图，请运行 npm run setup'})}
    pic.src='/assets/maps/'+name.toLowerCase()+'.png'
  },
  changeMap(e){
    const i=Number(e.detail.value)
    if(i===this.data.map||!this.canvas)return
    if(this.room){
      if(!this.writable()||this.data.role!=='host')return toast('仅房主可切换地图')
      const current=this.frames
      return wx.showModal({title:'切换房间地图',content:'将清空所有成员的 10 步战术。',success:r=>{
        if(r.confirm&&current===this.frames)this.room.emit('map',i)
      }})
    }
    if(!this.frames.some(a=>a.length))return this.loadMap(i)
    wx.showModal({title:'切换地图',content:'切换后清空当前站位与标注。',success:r=>{if(r.confirm)this.loadMap(i)}})
  },
  turn(){return this.geo.turn+this.flipSide},
  flip(){this.flipSide=2-this.flipSide;this.cancel()},
  chooseTeam(e){this.setData({team:Number(e.currentTarget.dataset.i)})},
  chooseAgent(e){
    this.setData(info(Number(e.currentTarget.dataset.i)));this.mode('英雄')
  },
  mode(mode){
    this.cancel()
    this.setData({mode,slot:'',bounceMax:0,hint:({朝向:'从棋子拖向目标方向',测距:'拖动测量直线距离',爆能器:'轻触放置爆能器',警告:'轻触放置警告',英雄:'轻触放置，拖动已有棋子',移动:'拖动棋子或技能调整位置',画笔:'在地图上拖动绘制路线',删除:'点击要删除的对象'})[mode]})
  },
  selectTool(e){this.mode(e.currentTarget.dataset.tool)},
  chooseSkill(e){
    this.cancel()
    const slot=e.currentTarget.dataset.key,a=catalog[this.data.agent],id=a.name+slot
    const s=specialSkills[id]||{},bounceMax=s.optional?s.count:0
    const hint=s.type==='bounce'?'从己方棋子瞄准，松开发射':s.type==='guide'||s.type==='flight'?'拖动画出引导轨迹':specs[id]&&specs[id].r?'轻触地图选择技能落点':'轻触放置或拖动定向'
    this.setData({slot,mode:'技能',bounceMax,bounces:0,hint})
  },
  cycle(){this.setData({bounces:(this.data.bounces+1)%(this.data.bounceMax+1)})},
  commit(next){
    if(this.room){
      if(!this.writable())return this.cancel()
      const before=new Map(this.items.map(o=>[o.id,o])),changes=[]
      for(const o of next){
        if(!o.id)o.id=this.me+'-'+Date.now()+'-'+(++sequence)
        if(before.get(o.id)!==o)changes.push({id:o.id,before:before.get(o.id)||null,after:o})
        before.delete(o.id)
      }
      for(const [id,obj] of before)changes.push({id,before:obj,after:null})
      return this.submit(changes)
    }
    for(const o of next)if(!o.id)o.id='draft-'+(++sequence)
    this.history.push(this.items)
    if(this.history.length>50)this.history.shift()
    this.items=next;this.update()
  },
  update(){
    if(!this.room)this.frames[this.data.step]=this.items
    this.temp=null;this.refresh()
  },
  refresh(){
    this.setData({canUndo:!!this.history.length,count:this.items.filter(o=>o.t==='站位').length});this.draw()
  },
  undo(){
    if(!this.writable()||!this.history.length)return
    if(this.room)return this.submit(last(this.history),true)
    if(this.history.length){this.items=this.history.pop();this.update()}},
  clear(){
    if(!this.writable()||this.room&&this.data.role!=='host')return toast('仅房主可清空')
    const original=this.items
    if(this.items.length)wx.showModal({title:'清空战术板',content:'本次清空可撤销。',success:r=>{if(r.confirm&&this.items===original)this.commit([])}})
  },
  resetView(){
    this.cancel();this.view={x:0,y:0,k:1};this.setData({zoom:100});this.draw()
  },
  resizePiece(e){
    this.setData({sizeIndex:Number(e.detail.value)});this.draw()
  },
  toggleSight(){this.setData({sight:!this.data.sight});this.draw()},
  screenPoint(p){return [p.x*S/this.width,p.y*S/this.height]},
  pinch(e){
    const [a,b]=e.touches.map(p=>this.screenPoint(p))
    const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2,d=Math.max(1,dist(a,b))
    if(!this.gesture){
      this.cancel()
      const v=this.view
      this.gesture={x:(x-v.x)/v.k,y:(y-v.y)/v.k,d,k:v.k}
      return
    }
    const g=this.gesture,k=Math.max(1,Math.min(5,g.k*d/g.d))
    const limit=n=>Math.max(S*(1-k),Math.min(0,n))
    this.view={x:limit(x-g.x*k),y:limit(y-g.y*k),k}
    this.schedule()
  },
  point(e){
    const [x,y]=this.screenPoint(e.touches[0]||e.changedTouches[0]),v=this.view
    return rotatePoint([(x-v.x)/v.k,(y-v.y)/v.k],-this.turn())
  },
  start(e){
    if(e.touches.length===2&&this.base)return this.pinch(e)
    if(this.gesture)return
    if(!this.writable()||!this.base||e.touches.length!==1)return this.cancel()
    const p=this.point(e),{agent,mode,team,slot}=this.data
    let index=-1
    for(let i=this.items.length-1;i>=0;i--){
      const o=this.items[i]
      if((mode==='英雄'||mode==='朝向')&&o.t!=='站位')continue
      if(o.p.some(q=>dist(q,p)<Math.max(34*this.scale(),55/this.view.k))){index=i;break}
    }
    if(mode==='删除'){
      if(index>=0)this.erase=this.items[index]
      return
    }
    const a=catalog[agent],color=teams[team]
    if(mode==='朝向'&&index<0)return
    if(['移动','英雄','朝向'].includes(mode)&&index>=0){
      this.temp={orient:mode==='朝向',start:p,index,obj:this.items[index]}
      if(this.room)this.lock(this.items[index].id)
    }else if(mode==='移动')return
    else if(mode==='技能'){
      const id=a.name+slot,s=specialSkills[id]||{}
      const obj={t:'技能',hero:a.name,key:slot,team:color,color:a.color,p:[p],radius:5*this.geo.ppm,metric:!!specs[id],guided:['flight','guide'].includes(s.type)}
      if(s.type==='bounce'){
        const shooter=this.items.slice().reverse().find(o=>o.t==='站位'&&o.hero===a.name&&o.color===color)
        if(!shooter)return wx.showToast({title:'请先放置己方'+a.name,icon:'none'})
        obj.p=[shooter.p[0]];obj.bounces=s.optional?this.data.bounces:s.count
      }
      this.temp={obj,s,spec:specs[id],length:0}
    }else this.temp={obj:{t:mode==='英雄'?'站位':mode,color,hero:mode==='英雄'?a.name:'',p:[p]}}
    this.move(e)
  },
  move(e){
    if(e.touches.length===2&&this.base)return this.pinch(e)
    if(this.gesture)return
    if(!this.temp)return
    if(e.touches.length>1)return this.cancel()
    const p=this.point(e),{obj:o,index,start,s={},spec}=this.temp
    if(this.temp.orient){
      const [x,y]=o.p[0]
      if(dist(p,o.p[0])>4)this.temp.obj={...o,angle:Math.atan2(p[1]-y,p[0]-x)}
    }else if(index!==undefined){
      const points=this.items[index].p.map(([x,y])=>[x+p[0]-start[0],y+p[1]-start[1]])
      this.temp.obj={...o,p:points}
    }else if(s.type==='bounce')o.p=reflectPath(this.mask,o.p[0],p,o.bounces,(s.max||Infinity)*this.geo.ppm)
    else if(o.t==='画笔'||s.type==='guide'||s.type==='flight'){
      const prev=last(o.p),d=dist(prev,p),left=(s.max||Infinity)*this.geo.ppm-(this.temp.length||0)
      if(d>=3&&left>0){
        o.p.push(prev.map((v,i)=>v+(p[i]-v)*Math.min(1,left/d)))
        this.temp.length=(this.temp.length||0)+Math.min(left,d)
      }
    }else if(['站位','爆能器','警告'].includes(o.t)||(spec&&spec.r))o.p=[p]
    else o.p[1]=p
    this.previewAt(p)
    this.schedule()
  },
  schedule(){
    if(!this.scheduled){
      this.scheduled=true
      this.canvas.requestAnimationFrame(()=>{this.scheduled=false;this.draw()})
    }
  },
  end(e){
    if(this.gesture){
      if(!e.touches.length){this.gesture=null;this.setData({zoom:Math.round(this.view.k*100)})}
      return
    }
    if(this.erase){
      const target=this.erase;this.erase=null
      if(this.items.includes(target))this.commit(this.items.filter(o=>o!==target))
      return
    }
    if(!this.temp)return
    if(e.changedTouches&&e.changedTouches.length)this.move(e)
    if(!this.temp)return
    const {obj,index,s={},spec}=this.temp
    if(obj.t==='站位'){
      const p=snapPoint(obj.p[0])
      if(!p)return this.cancel()
      obj.p=[p]
    }else if((['画笔','测距'].includes(obj.t)||['bounce','guide','flight','lane','divide','screen'].includes(s.type)||spec&&(spec.length||spec.sector))&&
      (obj.p.length<2||obj.p.length===2&&dist(...obj.p)<3))return this.cancel()
    const next=this.items.slice()
    next[index===undefined?next.length:index]=obj;this.commit(next)
  },
  cancel(){this.erase=null;this.gesture=null;this.release();this.temp=null;this.draw()},
  facing(o){return o.angle===undefined?((o.color===teams[1]?1:-1)-this.geo.turn)*Math.PI/2:o.angle},
  drawSight(c,list){
    const smoke=[],walls=[],k=this.geo.ppm
    for(const o of list){
      const id=o.hero+o.key,m=specs[id]||{},s=specialSkills[id]||{}
      const a=o.p[0],b=last(o.p)
      if(o.t==='烟雾'||o.t==='技能'&&catalog.find(h=>h.name===o.hero).skills[o.key][1]==='烟'){
        smoke.push([...(o.guided?b:a),m.r*k||dist(a,b)||o.radius||78])
      }
      if(o.t!=='技能'||o.p.length<2||!['霓虹C','海神Q','不死鸟C','星礈X','蝰蛇E','贤者C','维斯Q'].includes(id))continue
      const t=Math.atan2(b[1]-a[1],b[0]-a[0]),u=Math.cos(t),v=Math.sin(t)
      const at=(d,h=0)=>[a[0]+d*u-h*v,a[1]+d*v+h*u]
      if(s.type==='lane')for(const side of [-1.75*k,1.75*k])walls.push([at(-1.5*k,side),at(45*k,side)])
      else if(s.type==='divide')walls.push([at(-2*S),at(2*S)])
      else if(s.type==='screen')walls.push([a,at(60*k)])
      else for(let i=1;i<o.p.length;i++)walls.push([o.p[i-1],o.p[i]])
    }
    c.save();c.globalAlpha=.2
    for(const o of list)if(o.t==='站位'&&legalPoint(o.p[0])){
      const [x,y]=o.p[0]
      c.fillStyle=o.color;c.beginPath();c.moveTo(...rotatePoint([x,y],this.turn()))
      for(let i=0;i<=60;i++){
        const t=this.facing(o)+103*Math.PI/180*(i/60-.5)
        const d=sightDistance(this.mask,x,y,t,35*k,smoke,walls)
        c.lineTo(...rotatePoint([x+d*Math.cos(t),y+d*Math.sin(t)],this.turn()))
      }
      c.fill()
    }
    c.restore()
  },
  scale(){return .8+.2*this.data.sizeIndex},
  draw(){
    if(!this.base)return
    const c=this.ctx
    c.clearRect(0,0,720,720);c.save();c.scale(.5,.5);c.translate(this.view.x,this.view.y);c.scale(this.view.k,this.view.k)
    c.lineCap='round';c.lineJoin='round';c.textAlign='center';c.textBaseline='middle'
    c.save();c.translate(S/2,S/2);c.rotate(this.turn()*Math.PI/2)
    c.drawImage(this.base,-S/2,-S/2,S,S);c.restore()
    c.font='bold 42px sans-serif';c.fillStyle='#e2d6c0'
    for(const [name,x,y] of this.geo.points)if(/^[ABC]$/.test(name))c.fillText(name,...rotatePoint([x,y],this.turn()))
    const list=(this.play&&this.play.items||this.items).slice()
    if(this.temp)list[this.temp.index===undefined?list.length:this.temp.index]=this.temp.obj
    if(this.data.sight)this.drawSight(c,list)
    for(const o of list)if(o.t!=='站位')this.paint(c,o)
    for(const o of list)if(o.t==='站位')this.paint(c,o)
    this.paintPeers(c)
    c.restore()
  },
  paint(c,o){
    const points=o.p.map(p=>rotatePoint(p,this.turn())),[x,y]=points[0],[u,v]=last(points)
    c.save();c.fillStyle=c.strokeStyle=o.color;c.lineWidth=7
    if(['画笔','路线','测距'].includes(o.t))path(c,points)
    if(['范围','烟雾'].includes(o.t))ring(c,x,y,dist(points[0],last(points))||o.radius||78,.28)
    if(['测距','文字','安包','爆能器','警告'].includes(o.t)){
      const label=o.t==='测距'?(dist(points[0],last(points))/this.geo.ppm).toFixed(1)+'m':o.t==='文字'?o.text:o.t
      c.font='bold 36px sans-serif';c.fillText(label,u,v)
    }
    if(o.t==='站位'){
      c.translate(x,y);c.scale(this.scale(),this.scale());c.translate(-x,-y)
      c.save();c.translate(x,y);c.rotate(this.facing(o)+this.turn()*Math.PI/2)
      c.beginPath();c.moveTo(53,0);c.lineTo(29,-14);c.lineTo(29,14);c.fill();c.restore()
      ring(c,x,y,34,1)
      const icon=this.icons[o.hero]
      if(icon&&icon.ready){
        c.beginPath();c.arc(x,y,31,0,tau);c.clip();c.drawImage(icon.pic,x-31,y-31,62,62)
      }else{
        if(!icon&&agents.some(a=>a.name===o.hero)){
          const pic=this.canvas.createImage(),entry=this.icons[o.hero]={pic}
          pic.onload=()=>{entry.ready=true;this.draw()}
          pic.src=agents.find(a=>a.name===o.hero).pic
        }
        c.fillStyle='#111';c.font='bold 30px sans-serif';c.fillText(o.hero[0]||"●",x,y)
      }
    }
    if(o.t==='技能'){
      const id=o.hero+o.key,s=specialSkills[id]||{},m=specs[id]||{},k=this.geo.ppm
      const d=dist(points[0],last(points)),angle=Math.atan2(v-y,u-x)
      if(points.length>1){
        c.save();c.translate(x,y);c.rotate(angle)
        if(s.type==='lane'){
          for(const side of [-1.75*k,1.75*k])path(c,[[-1.5*k,side],[45*k,side]])
        }else if(s.type==='divide')path(c,[[-2*S,0],[2*S,0]])
        else if(m.sector){
          const h=m.sector*Math.PI/360
          c.beginPath();c.moveTo(0,0);c.arc(0,0,m.reach?m.reach*k:d,-h,h);c.closePath()
          c.globalAlpha=.25;c.fill();c.globalAlpha=1;c.stroke()
        }else if(m.length){
          const len=Math.max(m.min*k,Math.min(d-m.offset*k,m.length*k))
          c.globalAlpha=.24;c.fillRect(m.offset*k,-m.width*k/2,len,m.width*k)
          c.globalAlpha=1;c.strokeRect(m.offset*k,-m.width*k/2,len,m.width*k)
        }else if(s.type==='screen')path(c,[[0,0],[60*k,0]])
        else {c.rotate(-angle);c.translate(-x,-y);path(c,points)}
        c.restore()
      }
      if(m.r||s.r){
        for(const [a,b] of s.both&&points.length>2?points.slice(1):[last(points)])ring(c,a,b,(m.r||s.r)*k,.25)
      }
      const tip=s.type==='bounce'||s.type==='flight'
      const [a,b]=tip?[u,v]:[x,y]
      c.translate(a,b);c.scale(this.scale(),this.scale());c.translate(-a,-b)
      ring(c,a,b,34,1);c.font='bold 38px sans-serif';c.fillStyle='#121416';c.fillText(o.key,a,b)
    }
    c.restore()
  }
})
