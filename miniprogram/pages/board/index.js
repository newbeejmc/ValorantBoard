const {connect,endpoint}=require('../../shared/socket.js')
const roles={host:'房主',editor:'编辑',viewer:'观察'}
const toast=title=>wx.showToast({title,icon:'none'})
let sequence=0
const {maps,catalog,geography,S,specs,specialSkills,rotatePoint,reflectPath,setBounds,snapPoint}=require('../../shared/core.js')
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
  data:{panel:false,ready:false,status:'',address:'',nick:'',password:'',issue:'',code:'',step:0,
    steps:Array.from({length:10},(_,i)=>'第 '+(i+1)+' 步'),map:0,names:maps.map(m=>m[0]),team:0,agents,...info(0),slot:'',mode:'英雄',
    tools:['英雄','移动','画笔','删除'],bounceMax:0,bounces:0,canUndo:false,count:0,
    loading:'正在载入地图',hint:'选择英雄，轻触地图放置'},
  toggleRoom(){this.setData({panel:!this.data.panel,issue:''})},
  fill(e){this.setData({[e.currentTarget.dataset.field]:e.detail.value})},
  enter(e){
    if(this.room||!this.canvas)return
    const {address,nick,code,password,map}=this.data
    const url=endpoint(address),create=e.currentTarget.dataset.action==='create'
    if(!url||!nick.trim()||!create&&!/^\d{6}$/.test(code)){
      return this.setData({issue:'请输入电脑内网 IP、昵称，加入时需填六位房号'})
    }
    this.cancel()
    this.local={map,items:this.items,history:this.history,flip:this.flipSide}
    this.setData({status:'连接中',issue:''})
    this.room=connect(url,{create,name:nick,code,password,map},(event,r)=>{
      if(event==='closed')return this.exitRoom(r)
      if(event==='retry'){
        this.cancel();this.busy=false
        return this.setData({status:'重连中',ready:false})
      }
      if(event==='joined'){
        this.me=r.id
        this.setData({panel:false,password:'',ready:true,code:r.code,status:'已连接'})
        this.roster(r.members);this.restore(r.state)
      }
      if(event==='members')this.roster(r)
      if(event==='reset')this.restore(r)
      if(event==='patch')this.applyPatch(r)
      if(event==='playback'&&!this.busy)this.selectStep(r.step)
    })
  },
  roster(list){
    const self=list.find(m=>m.id===this.me)
    if(!self)return
    if(self.role==='viewer')this.cancel()
    this.setData({role:self.role,roleName:roles[self.role],people:list.filter(m=>m.online).map(m=>m.name).join('、'),
      online:list.filter(m=>m.online).length})
  },
  restore(state){
    this.cancel();this.busy=false;this.frames=state.frames
    this.loadMap(state.map);this.selectStep(0)
  },
  selectStep(step){
    if(this.busy||!this.frames)return
    this.cancel();this.history=[];this.items=this.frames[step]
    this.setData({step});this.update()
  },
  pickStep(e){this.selectStep(Number(e.detail.value))},
  leaveRoom(){this.exitRoom('')},
  onUnload(){this.release();if(this.room)this.room.leave()},
  exitRoom(issue){
    this.cancel()
    if(this.room)this.room.leave()
    this.room=null;this.frames=null;this.busy=false
    const {map,items,history,flip}=this.local
    this.loadMap(map);this.items=items;this.history=history;this.flipSide=flip
    this.setData({ready:false,status:'',password:'',panel:!!issue,issue,step:0,role:''})
    this.update()
  },
  writable(){return !this.room||this.data.ready&&!this.busy&&this.data.role!=='viewer'},
  release(){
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
      if(r){this.width=r.width;this.height=r.height;this.draw()}
    }).exec()
  },
  loadMap(i){
    this.base=null;this.temp=null;this.items=[];this.history=[];this.flipSide=0
    this.setData({map:i,count:0,canUndo:false,loading:'正在载入地图',slot:'',mode:'英雄',bounceMax:0,hint:'选择英雄，轻触地图放置'})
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
    if(!this.items.length)return this.loadMap(i)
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
    this.setData({mode,slot:'',bounceMax:0,hint:({英雄:'轻触放置，拖动已有棋子',移动:'拖动棋子或技能调整位置',画笔:'在地图上拖动绘制路线',删除:'点击要删除的对象'})[mode]})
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
    this.history.push(this.items)
    if(this.history.length>50)this.history.shift()
    this.items=next;this.update()
  },
  update(){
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
  point(e){
    const p=e.touches[0]||e.changedTouches[0]
    return rotatePoint([p.x*S/this.width,p.y*S/this.height],-this.turn())
  },
  start(e){
    if(!this.writable()||!this.base||e.touches.length!==1)return this.cancel()
    const p=this.point(e),{agent,mode,team,slot}=this.data
    let index=-1
    for(let i=this.items.length-1;i>=0;i--){
      const o=this.items[i]
      if(mode==='英雄'&&o.t!=='站位')continue
      if(o.p.some(q=>dist(q,p)<55)){index=i;break}
    }
    if(mode==='删除'){
      if(index>=0)this.commit(this.items.filter((_,i)=>i!==index))
      return
    }
    const a=catalog[agent],color=teams[team]
    if((mode==='移动'||mode==='英雄')&&index>=0){
      this.temp={start:p,index,obj:this.items[index]}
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
    }else this.temp={obj:{t:mode==='英雄'?'站位':'画笔',color,hero:mode==='英雄'?a.name:'',p:[p]}}
    this.move(e)
  },
  move(e){
    if(!this.temp)return
    if(e.touches.length>1)return this.cancel()
    const p=this.point(e),{obj:o,index,start,s={},spec}=this.temp
    if(index!==undefined){
      const points=this.items[index].p.map(([x,y])=>[x+p[0]-start[0],y+p[1]-start[1]])
      this.temp.obj={...o,p:points}
    }else if(s.type==='bounce')o.p=reflectPath(this.mask,o.p[0],p,o.bounces,(s.max||Infinity)*this.geo.ppm)
    else if(o.t==='画笔'||s.type==='guide'||s.type==='flight'){
      const prev=last(o.p),d=dist(prev,p),left=(s.max||Infinity)*this.geo.ppm-(this.temp.length||0)
      if(d>=3&&left>0){
        o.p.push(prev.map((v,i)=>v+(p[i]-v)*Math.min(1,left/d)))
        this.temp.length=(this.temp.length||0)+Math.min(left,d)
      }
    }else if(o.t==='站位'||(spec&&spec.r))o.p=[p]
    else o.p[1]=p
    if(!this.scheduled){
      this.scheduled=true
      this.canvas.requestAnimationFrame(()=>{this.scheduled=false;this.draw()})
    }
  },
  end(e){
    if(!this.temp)return
    if(e.changedTouches&&e.changedTouches.length)this.move(e)
    if(!this.temp)return
    const {obj,index,s={},spec}=this.temp
    if(obj.t==='站位'){
      const p=snapPoint(obj.p[0])
      if(!p)return this.cancel()
      obj.p=[p]
    }else if((obj.t==='画笔'||['bounce','guide','flight','lane','divide','screen'].includes(s.type)||spec&&(spec.length||spec.sector))&&
      (obj.p.length<2||obj.p.length===2&&dist(...obj.p)<3))return this.cancel()
    const next=this.items.slice()
    next[index===undefined?next.length:index]=obj;this.commit(next)
  },
  cancel(){this.release();this.temp=null;this.draw()},
  draw(){
    if(!this.base)return
    const c=this.ctx
    c.clearRect(0,0,720,720);c.save();c.scale(.5,.5)
    c.lineCap='round';c.lineJoin='round';c.textAlign='center';c.textBaseline='middle'
    c.save();c.translate(S/2,S/2);c.rotate(this.turn()*Math.PI/2)
    c.drawImage(this.base,-S/2,-S/2,S,S);c.restore()
    c.font='bold 42px sans-serif';c.fillStyle='#e2d6c0'
    for(const [name,x,y] of this.geo.points)if(/^[ABC]$/.test(name))c.fillText(name,...rotatePoint([x,y],this.turn()))
    const list=this.items.slice()
    if(this.temp)list[this.temp.index===undefined?list.length:this.temp.index]=this.temp.obj
    for(const o of list)if(o.t!=='站位')this.paint(c,o)
    for(const o of list)if(o.t==='站位')this.paint(c,o)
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
      ring(c,a,b,30,1);c.font='bold 38px sans-serif';c.fillStyle='#121416';c.fillText(o.key,a,b)
    }
    c.restore()
  }
})
