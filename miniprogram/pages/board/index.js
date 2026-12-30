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
  data:{map:0,names:maps.map(m=>m[0]),team:0,agents,...info(0),slot:'',mode:'英雄',
    tools:['英雄','移动','画笔','删除'],bounceMax:0,bounces:0,canUndo:false,count:0,
    loading:'正在载入地图',hint:'选择英雄，轻触地图放置'},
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
    this.history.push(this.items)
    if(this.history.length>50)this.history.shift()
    this.items=next;this.update()
  },
  update(){
    this.temp=null;this.setData({canUndo:!!this.history.length,count:this.items.filter(o=>o.t==='站位').length});this.draw()
  },
  undo(){if(this.history.length){this.items=this.history.pop();this.update()}},
  clear(){
    if(this.items.length)wx.showModal({title:'清空战术板',content:'本次清空可撤销。',success:r=>{if(r.confirm)this.commit([])}})
  },
  point(e){
    const p=e.touches[0]||e.changedTouches[0]
    return rotatePoint([p.x*S/this.width,p.y*S/this.height],-this.turn())
  },
  start(e){
    if(!this.base||e.touches.length!==1)return this.cancel()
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
    }else if(mode==='移动')return
    else if(mode==='技能'){
      const id=a.name+slot,s=specialSkills[id]||{}
      const obj={t:'技能',hero:a.name,key:slot,team:color,color:a.color,p:[p]}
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
  cancel(){this.temp=null;this.draw()},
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
    if(o.t==='画笔')path(c,points)
    if(o.t==='站位'){
      ring(c,x,y,34,1)
      const icon=this.icons[o.hero]
      if(icon&&icon.ready){
        c.beginPath();c.arc(x,y,31,0,tau);c.clip();c.drawImage(icon.pic,x-31,y-31,62,62)
      }else{
        if(!icon){
          const pic=this.canvas.createImage(),entry=this.icons[o.hero]={pic}
          pic.onload=()=>{entry.ready=true;this.draw()}
          pic.src=agents.find(a=>a.name===o.hero).pic
        }
        c.fillStyle='#111';c.font='bold 30px sans-serif';c.fillText(o.hero[0],x,y)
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
