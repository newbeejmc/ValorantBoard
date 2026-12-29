// Distances in metres, durations in seconds. References: wiki.playvalorant.com/en-us/<source>
const specs = {}
function circle(id,source,r,inner=0,cast=0,life=0,note=''){
  specs[id]={source,r,inner,cast,life,note}
}
function strip(id,source,length,width,offset=0,min=length){
  specs[id]={source,length,width,offset,min}
}
circle('盖可C','Mosh_Pit',6.2,5.5)
circle('黑梦Q','Seize',6.58)
circle('黑梦E','Haunt',30,0,0,1.5,'侦测上限')
circle('钛狐Q','Special_Delivery',5.25,1.25)
circle('钛狐E','Guided_Salvo',4.5,2.5,45)
circle('K/OC','FRAG-ment',4,1,0,4)
circle('K/OE','ZERO-point',15)
circle('K/OX','NULL-cmd',42.5,0,0,12,'脉冲')
circle('斯凯C','Regrowth',18)
circle('猎枭Q','Shock_Bolt',4,1.5)
circle('猎枭E','Recon_Bolt',30,0,0,0,'侦测上限')
circle('钢锁E','GravNet',6.5)
circle('尚勃勒E','Rendezvous',18,0,0,0,'传送锚点')
circle('尚勃勒C','Trademark',10,0,12,0,'搜索')
circle('零Q','Cyber_Cage',3.72,0,0,7.25)
circle('奇乐C','Nanoswarm',4.5,0,0,5)
circle('奇乐Q','Alarmbot',5.5,0,10,0,'侦测')
circle('奇乐X','Lockdown',32.5)
circle('维斯C','Razorvine',6.25)
circle('维斯X','Steel_Garden',28)
circle('禁灭E','Interceptor',18,0,7)
circle('禁灭Q','Chokehold',6.58)
circle('雷兹Q','Blast_Pack',5,2)
circle('雷兹E','Paint_Shells',5.5,2.5,0,0,'主雷')
circle('不死鸟Q','Hot_Hands',4.5,0,0,4)
circle('霓虹Q','Relay_Bolt',5)
circle('幻棱C','Saturate',6)
circle('捷风C','Cloudburst',3.35,0,0,2.5)
circle('迷核C','M-pulse',5.5)
circle('迷核E','Waveform',4.72,0,55.5,16.75)
circle('海神C','Storm_Surge',6)
circle('海神E','Cove',4.6,0,80,19.25)
circle('蝰蛇C','Snake_Bite',4.5,0,0,6.5)
circle('蝰蛇Q','Poison_Cloud',4.5)
circle('蝰蛇X','Viper%27s_Pit',9,0,7.25,0,'最大包络')
circle('星礈C','Gravity_Well',4.75)
circle('星礈Q','Nova_Pulse',4.75)
circle('星礈E','Nebula_/_Dissipate',4.75,0,0,14.25)
circle('炼狱C','Stim_Beacon',6,0,0,12)
circle('炼狱Q','Incendiary',4.5,0,0,8)
circle('炼狱E','Sky_Smoke',4.15,0,55,19.25)
circle('炼狱X','Orbital_Strike',9,0,60,3,'全尺寸')
circle('暮蝶Q','Meddle',4)
circle('暮蝶E','Ruse',4,0,60,14,'存活')
circle('幽影E','Dark_Cover',4.1,0,80,15)
strip('贤者C','Barrier_Orb',10.4,1.5)
strip('铁臂E','Fault_Line',56,8,8,8)
strip('铁臂X','Rolling_Thunder',32,18,8)
strip('铁臂C','Aftershock',10,6)
strip('猎枭X','Hunter%27s_Fury',66,3.52)
strip('海神X','Reckoning',34,21,8)
specs['迷核X']={source:'Bassquake',sector:60,reach:40}
circle('盖可E','Dizzy',45,0,0,0,'侦测上限')
circle('盖可X','Thrash',5,0,0,0,'扑击')
circle('斯凯Q','Trailblazer',3.5,0,0,0,'扑击')
circle('禁灭C','Crosscut',30,0,20,0,'传送')
circle('雷兹C','Boom_Bot',6,2,0,0,'爆炸')
circle('雷兹X','Showstopper',7,4)
circle('夜露E','Gatecrash',4,0,0,0,'侦测')
strip('黑梦X','Nightfall',40,20)
strip('钛狐X','Armageddon',32,12)
specs['钛狐X'].cast=52.5
strip('壹决X','Kill_Contract',36,15)
strip('幻棱X','Convergent_Paths',36,13.5,3)
strip('幽影Q','Paranoia',25,8.6)
strip('壹决Q','Undercut',34.875,6)
strip('钢锁Q','Sonic_Sensor',9,8)
strip('维斯Q','Shear',12,1,0,1)
Object.assign(specs['维斯Q'],{cast:15,life:6})
specs['奇乐E']={source:'Turret',sector:100,cast:4.5}
const lookup=(hero,key)=>custom?null:specs[hero+key]
function metric(o){
  if(o.t!=='技能')return null
  // Pre-sector saves contain the two endpoints of the former wall.
  if(specs[skillId(o)]?.sector)return specs[skillId(o)]
  return o.metric?lookup(o.hero,o.key):null
}
function describe(s){
  if(!s)return '示意 · 未校准'
  if(s.sector)return s.sector+'° 扇形 · '+(custom||!s.reach?'拖动示意半径'+(!custom&&s.cast?' · 施放 '+s.cast+' m':''):'半径 '+s.reach+' m')
  const size=s.r?(s.note||'')+'半径 '+s.r+' m'+(s.inner?' · 内圈 '+s.inner+' m':''):
    (s.min<s.length?s.min+'–':'')+s.length+' × '+s.width+' m'+(s.offset?' · 前移 '+s.offset+' m':'')
  return size+(s.cast?' · 施放 '+s.cast+' m':'')+(s.life?' · '+s.life+' s':'')
}
function stripSize(s,d){
  const k=geo().ppm
  return [s.offset*k,Math.max(s.min*k,Math.min(s.length*k,d-s.offset*k)),s.width*k]
}
function sectorGeometry(s,x,y,u,v){
  const axis=Math.atan2(v-y,u-x),half=s.sector*Math.PI/360
  const radius=custom||!s.reach?Math.hypot(u-x,v-y):s.reach*geo().ppm
  return {axis,half,radius}
}
function drawSector(c,s,x,y,u,v){
  if(x===u&&y===v)return
  const {axis,half,radius}=sectorGeometry(s,x,y,u,v)
  c.save()
  c.translate(x,y);c.rotate(axis)
  c.beginPath();c.moveTo(0,0);c.arc(0,0,radius,-half,half);c.closePath()
  c.globalAlpha=.18;c.fill()
  c.globalAlpha=.85;c.lineWidth=4;c.stroke()
  if(s.reach)for(let i=1;i<=4;i++){
    c.beginPath();c.arc(0,0,radius*i/4,-half,half)
    c.globalAlpha=.3+i*.16;c.lineWidth=3+i;c.stroke()
  }
  c.restore()
}
function drawMetric(c,o,s,x,y,u,v){
  if(s.sector)return drawSector(c,s,x,y,u,v)
  const k=geo().ppm
  c.lineWidth=3
  if(s.r){
    c.arc(x,y,s.r*k,0,Math.PI*2)
    c.globalAlpha=skillMeta(o)[1]==='烟'?.52:.19;c.fill()
    c.globalAlpha=1;c.stroke()
    if(s.inner){
      c.beginPath();c.setLineDash([8,6]);c.arc(x,y,s.inner*k,0,Math.PI*2);c.stroke();c.setLineDash([])
    }
  }else{
    const [gap,len,width]=stripSize(s,Math.hypot(u-x,v-y))
    c.save();c.translate(x,y);c.rotate(Math.atan2(v-y,u-x))
    c.globalAlpha=.32;c.fillRect(gap,-width/2,len,width)
    c.globalAlpha=1;c.strokeRect(gap,-width/2,len,width)
    const parts={'贤者C':4,'钛狐X':16}[skillId(o)]||1
    for(let i=1;i<parts;i++){
      const x=gap+len*i/parts
      c.beginPath();c.moveTo(x,-width/2);c.lineTo(x,width/2);c.stroke()
    }
    c.restore()
  }
}
function inMetric(o,s,x,y){
  const [a,b]=o.p[0],[u,v]=o.p.at(-1)
  if(s.sector){
    if(a===u&&b===v)return false
    const {axis,half,radius}=sectorGeometry(s,a,b,u,v)
    const d=Math.hypot(x-a,y-b)
    const forward=(x-a)*Math.cos(axis)+(y-b)*Math.sin(axis)
    return d<=radius+1e-7&&forward>=d*Math.cos(half)-1e-7
  }
  if(s.r)return Math.hypot(x-a,y-b)<=s.r*geo().ppm+4
  const d=Math.hypot(u-a,v-b)||1,[gap,len,width]=stripSize(s,d)
  const along=((x-a)*(u-a)+(y-b)*(v-b))/d
  return along>=gap&&along<=gap+len&&Math.abs((x-a)*(v-b)-(y-b)*(u-a))/d<=width/2+5
}
function showCast(c,o){
  const s=metric(o)||(!custom&&special(o))
  if(custom||!s?.cast)return
  const candidates=frames[step].filter(a=>a.t==='站位'&&a.hero===o.hero&&a.color===(o.team??o.color))
  if(candidates.length!==1)return
  const [x,y]=screen(candidates[0].p[0]),[u,v]=screen(o.p[0])
  const out=Math.hypot(x-u,y-v)>s.cast*geo().ppm
  c.save();c.beginPath();c.setLineDash([12,10]);c.lineWidth=4
  c.strokeStyle=out?'#ff4242':'#fff';c.arc(x,y,s.cast*geo().ppm,0,2*Math.PI);c.stroke();c.restore()
  statusText((out?'超出施放距离 · ':'')+skillHint(o.hero,o.key))
}

// The alpha mask is an approximation of opaque map boundaries, in raw radar coordinates.
let mask=null
function cacheMask(image){
  mask=null
  if(!image.naturalWidth)return
  const buffer=document.createElement('canvas')
  buffer.width=buffer.height=720
  const g=buffer.getContext('2d')
  const ratio=720/Math.max(image.naturalWidth,image.naturalHeight)
  const w=image.naturalWidth*ratio,h=image.naturalHeight*ratio
  g.drawImage(image,(720-w)/2,(720-h)/2,w,h)
  const pixels=g.getImageData(0,0,720,720).data
  setBounds(pixels)
  if(custom)return
  mask=new Uint8Array(720*720)
  for(let i=0;i<mask.length;i++)mask[i]=pixels[i*4+3]<100?1:0
}
const facing=o=>o.angle??((o.color===colors[1]?Math.PI/2:-Math.PI/2)-(custom?0:geo().turn)*Math.PI/2)
function ray(x,y,angle,limit,smokes,walls=[]){
  const dx=Math.cos(angle),dy=Math.sin(angle)
  for(const [[a,b],[u,v]] of walls){
    const wx=u-a,wy=v-b,det=dx*wy-dy*wx
    if(Math.abs(det)<1e-9)continue
    const t=((a-x)*wy-(b-y)*wx)/det,h=((a-x)*dy-(b-y)*dx)/det
    if(t>0&&t<limit&&h>=0&&h<=1)limit=t
  }
  for(const [u,v,r] of smokes){
    const a=u-x,b=v-y,along=a*dx+b*dy,disc=r*r-(a*dy-b*dx)**2
    if(a*a+b*b<r*r)return 0
    if(along>0&&disc>=0)limit=Math.min(limit,along-Math.sqrt(disc))
  }
  for(let d=2;d<limit;d+=3){
    const u=x+dx*d,v=y+dy*d
    if(u<0||v<0||u>=S||v>=S||mask?.[(v>>1)*720+(u>>1)])return d
  }
  return limit
}
function drawSight(c,list){
  if(!$('sight').checked)return
  const smokes=[],walls=[]
  for(const o of list){
    if(['霓虹C','海神Q','不死鸟C','星礈X','蝰蛇E','贤者C','维斯Q'].includes(skillId(o))){
      for(const segment of skillSegments(o))walls.push(segment)
    }
    if(o.t!=='烟雾'&&!(o.t==='技能'&&skillMeta(o)[1]==='烟'))continue
    const [x,y]=o.guided?o.p.at(-1):o.p[0],[u,v]=o.p.at(-1)
    smokes.push([x,y,metric(o)?.r*geo().ppm||Math.hypot(u-x,v-y)||o.radius||78])
  }
  const spread=(+$('fov').value||103)*Math.PI/180
  const limit=(+$('depth').value||35)*(custom?10:geo().ppm)
  for(const o of list){
    if(o.t!=='站位'||!legalPoint(o.p[0]))continue
    const [x,y]=o.p[0]
    c.save();c.beginPath();c.moveTo(...screen([x,y]))
    for(let i=0;i<=80;i++){
      const a=facing(o)+spread*(i/80-.5),d=ray(x,y,a,limit,smokes,walls)
      c.lineTo(...screen([x+d*Math.cos(a),y+d*Math.sin(a)]))
    }
    c.closePath();c.fillStyle=o.color;c.globalAlpha=.21;c.fill()
    c.strokeStyle=o.color;c.lineWidth=2;c.globalAlpha=.55;c.stroke();c.restore()
  }
}
function direction(c,o,x,y){
  c.save();c.translate(x,y);c.scale(heroRadius()/42,heroRadius()/42);c.rotate(facing(o)+turn()*Math.PI/2)
  c.beginPath();c.moveTo(66,0);c.lineTo(43,15);c.lineTo(43,-15);c.closePath()
  c.lineWidth=4;c.strokeStyle='#131416';c.stroke();c.fillStyle=o.color;c.fill();c.restore()
}

// Identity survives copying a step. Old files use team, agent and occurrence order.
let serial=0
const newId=()=>collaboration?crypto.randomUUID():Date.now().toString(36)+'-'+(++serial)
const defaults=()=>Array(10).fill(1.5)
let lengths=defaults(),playhead=null,clock=0
function timeline(){
  const entries=[]
  let total=0
  for(let i=0;i<10;i++)if(frames[i].length){
    entries.push({i,start:total})
    total+=lengths[i]
  }
  return {entries,total}
}
function tracks(items){
  const counts=new Map(),result=new Map()
  for(const o of items)if(o.t==='站位'){
    const group=o.color+':'+o.hero,n=counts.get(group)||0
    counts.set(group,n+1)
    result.set(o.id||group+':'+n,o)
  }
  return result
}
function interpolate(a,b,t){
  if(!b)return a
  const delta=facing(b)-facing(a)
  return {...a,p:[pointOnRoute(a,b,t)],
    angle:facing(a)+Math.atan2(Math.sin(delta),Math.cos(delta))*t}
}
function sample(time,plan=timeline()){
  const {entries}=plan
  const j=entries.findLastIndex(e=>e.start<=time)
  if(j<0)return {i:step,objects:[]}
  const {i,start}=entries[j],items=frames[i]
  const t=Math.min(1,(time-start)/lengths[i])
  const target=tracks(frames[entries[j+1]?.i]||[])
  const objects=items.filter(o=>{
    if(o.t==='站位')return false
    const life=special(o)?.life||metric(o)?.life
    if(!life||!o.id)return true
    let k=j
    while(k>0&&frames[entries[k-1].i].some(prev=>prev.id===o.id))k--
    return time-entries[k].start<life
  })
  for(const [id,a] of tracks(items))objects.push(interpolate(a,target.get(id),t))
  return {i,objects}
}
function movementPairs(){
  const {entries}=timeline()
  const j=entries.findIndex(e=>e.i===step)
  if(j<0)return []
  // The last step holds the arriving actors in place.
  const from=entries[j+1]?j:j-1
  if(from<0)return []
  const targets=tracks(frames[entries[from+1].i]),pairs=[]
  for(const [id,a] of tracks(frames[entries[from].i])){
    const b=targets.get(id)
    if(b&&(a.p[0][0]!==b.p[0][0]||a.p[0][1]!==b.p[0][1]))pairs.push([a,b,from!==j])
  }
  return pairs
}
function drawMovement(c,a,b,arrived){
  if(!legalPoint(a.p[0])||drag?.obj!==b&&!legalPoint(b.p[0]))return
  const path=drag?.obj===b?[a.p[0],b.p[0]]:routeBetween(a,b)
  if(path.length<2)return
  const [x,y]=screen(path.at(-2)),[u,v]=screen(b.p[0])
  const distance=Math.hypot(u-x,v-y)
  if(!distance)return
  const r=arrived?heroRadius()+4:13
  const dx=(u-x)/distance,dy=(v-y)/distance
  const tipX=u-dx*r,tipY=v-dy*r
  c.save()
  c.lineCap='round'
  for(const [color,width] of [['#101219',9],[a.color,5]]){
    c.strokeStyle=color;c.lineWidth=width
    if(distance>r||path.length>2){
      c.setLineDash([15,12])
      c.beginPath();c.moveTo(...screen(path[0]))
      for(let i=1;i<path.length-1;i++)c.lineTo(...screen(path[i]))
      if(distance>r)c.lineTo(tipX,tipY)
      c.stroke()
      c.setLineDash([])
      if(distance>r+heroRadius()+22){
        c.beginPath()
        for(const side of [-9,9]){
          c.moveTo(tipX,tipY)
          c.lineTo(tipX-15*dx-side*dy,tipY-15*dy+side*dx)
        }
        c.stroke()
      }
    }
    c.beginPath();c.arc(u,v,r,0,2*Math.PI);c.stroke()
  }
  c.restore()
}
function paint(objects){
  const c=ctx('ink')
  c.clearRect(0,0,S,S)
  drawSight(c,objects)
  for(const o of objects)if(o.t!=='站位')draw(c,o)
  if($('movement').checked){
    const moving=drag?.start&&frames[step][drag.index]
    for(const [a,b,arrived] of movementPairs()){
      if(a!==moving&&b!==moving)drawMovement(c,a,b,arrived)
    }
  }
  for(const o of objects)if(o.t==='站位')draw(c,o)
}
function updateTime(){
  const {total,entries}=timeline()
  const t=playhead??entries.find(e=>e.i===step)?.start??0
  $('scrub').max=total||1;$('scrub').value=t
  $('scrub').disabled=!total
  $('time').textContent=t.toFixed(2)+' / '+total.toFixed(2)+' s'
  $('duration').value=lengths[step]
  $('duration').disabled=playhead!==null
  $('copy').disabled=playhead!==null||step===9
  $('edit').disabled=playhead===null
}
function pause(){
  if(timer!=null)cancelAnimationFrame(timer)
  timer=null
  $('play').textContent=playhead===null?'▶ 播放':'▶ 继续'
}
function stop(){
  const wasPreview=playhead!==null
  playhead=null;pause()
  live.style.pointerEvents=''
  if(wasPreview){render();roster();statusText('已返回步骤 '+(step+1))}
}
function seek(t){
  pick(null)
  if(drag)cancel()
  const plan=timeline()
  if(!plan.total)return
  playhead=Math.max(0,Math.min(t,plan.total))
  const state=sample(playhead,plan)
  if(step!==state.i){step=state.i;roster()}
  highlight('steps',step)
  live.style.pointerEvents='none'
  paint(state.objects);updateTime()
  statusText('预览中 · 点击「编辑本步」返回关键帧')
}
function advance(now){
  if(playhead===null)return
  const target=playhead+Math.max(0,now-clock)/1000*(Number($('rate').value)||1)
  clock=now
  seek(target)
  if(playhead>=timeline().total){
    if(!$('loop').checked){pause();$('play').textContent='▶ 重播';return}
    seek(0)
  }
  timer=requestAnimationFrame(advance)
}
function bindTimeline(){
  $('movement').onchange=render
  $('play').onclick=()=>{
    if(timer!=null)return pause()
    const {total}=timeline()
    if(!total)return statusText('请先添加站位或标注')
    seek(playhead===null||playhead>=total?0:playhead)
    $('play').textContent='Ⅱ 暂停'
    clock=performance.now()
    timer=requestAnimationFrame(advance)
  }
  $('scrub').oninput=()=>{const t=+$('scrub').value;seek(t);pause()}
  $('edit').onclick=stop
  $('duration').onchange=()=>{
    const n=Number($('duration').value)
    if(!Number.isFinite(n)||n<.25||n>90)return updateTime()
    const next=lengths.slice()
    next[step]=n;commit(frames[step],next)
  }
  for(const id of ['sight','fov','depth'])$(id).oninput=()=>{
    $('viewInfo').textContent=$('fov').value+'° · '+$('depth').value+(custom?' 格':' m')
    render()
  }
}

// Shared raw coordinates for rendering, selection and sight occlusion.
const skillId=o=>o?.t==='技能'?o.hero+o.key:''
const specialSkills={
  猎枭Q:{type:'bounce',count:2,optional:true},
  猎枭E:{type:'bounce',count:2,optional:true},
  钛狐Q:{type:'bounce',count:1,optional:true},
  霓虹Q:{type:'bounce',count:1,both:true},
  钢锁X:{type:'bounce',count:1,max:40,r:6.5},
  夜露Q:{type:'bounce',count:1},
  捷风C:{type:'flight',tip:'引导烟雾 · 终点半径 3.35 m'},
  黑梦C:{type:'flight',max:25,life:2.5,tip:'搜索路线示意'},
  猎枭C:{type:'flight',life:7,tip:'遥控无人机 · 7 s'},
  钛狐C:{type:'flight',life:6,r:16,tip:'遥控无人机 · 脉冲半径 16 m'},
  斯凯Q:{type:'flight',life:6,tip:'遥控路线 · 终点半径 3.5 m'},
  盖可X:{type:'flight',life:6,tip:'遥控路线 · 终点半径 5 m'},
  铁臂Q:{type:'point',tip:'穿墙闪光 · 施放 35 m',cast:35},
  零E:{type:'point',tip:'摄像头 · 施放 20 m',cast:20},
  零X:{type:'point',tip:'选择遗体 · 施放 18 m',cast:18},
  维斯E:{type:'point',tip:'墙面闪光 · 施放 20 m',cast:20},
  贤者X:{type:'point',tip:'选择队友遗体 · 施放 12 m',cast:12},
  芮娜C:{type:'point',tip:'眼球 · 施放 10 m · 1.6 s',cast:10,life:1.6},
  斯凯E:{type:'guide',max:36,life:2,flight:true},
  遐思X:{type:'flight',life:6,tip:'鼠标引导 · 终点引爆 · 路径示意'},
  霓虹C:{type:'lane',tip:'双墙间距 3.5 m · 向前最多 45 m · 4 s',life:4},
  星礈X:{type:'divide',tip:'点击锚点，再点第二点确定全图分界线 · 21 s',life:21},
  蝰蛇E:{type:'screen',tip:'直线毒幕 · 60 m'},
  钢锁C:{type:'mesh',tip:'四向屏障 · 每臂 10 m · 30 s',life:30},
  海神Q:{type:'guide',max:60,life:15},
  不死鸟C:{type:'guide',max:21,life:8},
  捷风E:{type:'dash',tip:'基础冲刺 11 m'},
  零C:{type:'wire',tip:'绊线最长 15 m · 施放 20 m',cast:20},
  幽影C:{type:'point',tip:'传送落点 · 施放 15 m',cast:15},
  不死鸟X:{type:'point',tip:'回归点 · 10 s',life:10},
  芮娜E:{type:'move',tip:'无敌位移 · 1.5 s',life:1.5}
}
const special=o=>specialSkills[skillId(o)]
function skillHint(name,key){
  const s=specialSkills[name+key]
  if(!s)return describe(specs[name+key]?.sector?specs[name+key]:lookup(name,key))
  if(s.type==='bounce')return (s.optional?'可选 0–':'碰墙反弹 ')+s.count+' 次'+
    (s.both?' · 两次震荡':'')+(s.max&&!custom?' · 最长 '+s.max+' m':'')+
    (lookup(name,key)?.r?' · 半径 '+lookup(name,key).r+' m':'')
  if(s.max)return '鼠标引导 · 最长 '+s.max+(custom?' 格（示意）':' m')+' · '+s.life+' s'
  return custom?s.tip.replaceAll(' m',' 格')+' · 示意':s.tip
}
function skillSegments(o){
  const type=special(o)?.type
  if(type==='guide'||skillId(o)==='贤者C'&&custom)
    return o.p.slice(1).map((p,i)=>[o.p[i],p])
  const [x,y]=o.p[0],[u,v]=o.p.at(-1),d=Math.hypot(u-x,v-y)
  const k=custom?10:geo().ppm
  if(type==='mesh')return [-1,1].map(sign=>[[x-7.071*k,y-sign*7.071*k],[x+7.071*k,y+sign*7.071*k]])
  if(!d)return []
  const dx=(u-x)/d,dy=(v-y)/d
  const at=(along,side=0)=>[x+dx*along-dy*side,y+dy*along+dx*side]
  if(type==='lane'){
    const length=custom?d:ray(x,y,Math.atan2(dy,dx),45*k,[])
    return [-1,1].map(sign=>[at(-1.5*k,sign*1.75*k),at(length,sign*1.75*k)])
  }
  if(type==='divide')return [[at(-S*2),at(S*2)]]
  const length={screen:60*k,dash:11*k,wire:Math.min(d,15*k)}[type]
  if(length)return [[o.p[0],at(custom?d:length)]]
  const s=metric(o)
  if(s?.length&&['贤者C','维斯Q'].includes(skillId(o)))return [[o.p[0],at(stripSize(s,d)[1])]]
  return []
}
function drawnSegments(o){
  return ['lane','divide','screen','mesh','wire','dash'].includes(special(o)?.type)
}
function onSegment([x,y],[[a,b],[u,v]],radius){
  const dx=u-a,dy=v-b,t=Math.min(1,Math.max(0,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)))
  return Math.hypot(x-a-t*dx,y-b-t*dy)<=radius
}
function drawSegments(c,o,x,y,u,v){
  const type=special(o).type,segments=skillSegments(o),color=c.strokeStyle
  c.save()
  c.lineCap='butt'
  for(const [a,b] of segments){
    const [m,n]=screen(a),[j,h]=screen(b)
    c.beginPath();c.moveTo(m,n);c.lineTo(j,h)
    c.strokeStyle='#0e1424aa';c.lineWidth=type==='divide'?19:11;c.stroke()
    c.strokeStyle=color;c.lineWidth=type==='divide'?15:type==='wire'?3:8;c.stroke()
    if(type==='divide'){c.strokeStyle='#ebcbff';c.lineWidth=3;c.stroke()}
    if(type==='screen'){
      c.fillStyle='#d4ff85'
      for(let i=0;i<=30;i++){
        c.beginPath();c.arc(m+(j-m)*i/30,n+(h-n)*i/30,5,0,2*Math.PI);c.fill()
      }
    }
  }
  c.fillStyle='#fff';c.strokeStyle='#131725';c.lineWidth=2
  c.beginPath();c.arc(x,y,8,0,2*Math.PI);c.fill();c.stroke()
  if(segments.length&&type!=='mesh'){
    const end=type==='divide'?[u,v]:type==='lane'?
      screen(segments[0][1].map((q,i)=>(q+segments[1][1][i])/2)):screen(segments[0][1])
    c.translate(...end);c.rotate(Math.PI/4)
    c.fillStyle=type==='lane'?'#b84047':color;c.strokeStyle='#fff'
    c.fillRect(-7,-7,14,14);c.strokeRect(-7,-7,14,14)
  }
  c.restore()
}

// Work in the same raw 1440-unit coordinate space as the sight mask.
// Estimate the wall normal over neighbouring pixels to smooth diagonal edges.
function wallNormal(x,y,dx,dy){
  let nx=0,ny=0
  for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){
    const a=(x>>1)+i,b=(y>>1)+j
    if(i*i+j*j<=10&&a>=0&&a<720&&b>=0&&b<720&&mask[b*720+a]){
      nx+=i;ny+=j
    }
  }
  const length=Math.hypot(nx,ny)
  if(nx*dx+ny*dy<=length*.05)return [dx,dy]
  return [nx/length,ny/length]
}
function traceBolt(start,target,count,cap=Infinity){
  const path=[start]
  let [x,y]=start,dx=target[0]-x,dy=target[1]-y
  const distance=Math.hypot(dx,dy)
  if(!distance)return path
  dx/=distance;dy/=distance
  let left=Math.min(distance,cap)
  const blocked=(x,y)=>!custom&&mask?.[(y>>1)*720+(x>>1)]
  const inside=(x,y)=>x>=0&&x<S&&y>=0&&y<S
  if(!inside(x,y)||blocked(x,y))return path
  while(left>1e-6){
    const step=Math.min(1,left),u=x+step*dx,v=y+step*dy
    if(!inside(u,v))break
    if(blocked(u,v)){
      if(!count||Math.hypot(x-path.at(-1)[0],y-path.at(-1)[1])<1)break
      // Centre on the free side so a one-pixel wall has a nonzero normal.
      const [nx,ny]=wallNormal(x,y,dx,dy),dot=dx*nx+dy*ny
      dx-=2*dot*nx;dy-=2*dot*ny
      path.push([x,y]);count--
    }else{
      x=u;y=v;left-=step
    }
  }
  if(Math.hypot(x-path.at(-1)[0],y-path.at(-1)[1])>1e-6)path.push([x,y])
  return path
}
function impactSpec(o){
  const s=special(o)
  return metric(o)||(!custom&&s?.r?{r:s.r}:null)
}
function impacts(o){
  return special(o)?.both&&o.p.length>2?o.p.slice(1):[o.p.at(-1)]
}
function pathHit(o,x,y){
  const r=impactSpec(o)?.r*geo().ppm||heroRadius()
  if(impacts(o).some(([a,b])=>Math.hypot(a-x,b-y)<=r+4))return true
  const width=skillId(o)==='钢锁X'&&!custom?3*geo().ppm:10
  for(let i=1;i<o.p.length;i++)if(onSegment([x,y],[o.p[i-1],o.p[i]],width))return true
  return false
}
