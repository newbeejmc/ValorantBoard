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
const lookup=(hero,key)=>custom?null:specs[hero+key]
function metric(o){
  if(o.t!=='技能')return null
  // Pre-sector saves contain the two endpoints of the former wall.
  if(o.hero==='迷核'&&o.key==='X')return specs['迷核X']
  return o.metric?lookup(o.hero,o.key):null
}
function describe(s){
  if(!s)return '示意 · 未校准'
  if(s.sector)return s.sector+'° 扇形 · '+(custom?'拖动示意半径':'半径 '+s.reach+' m')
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
  const radius=custom?Math.hypot(u-x,v-y):s.reach*geo().ppm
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
  for(let i=1;i<=4;i++){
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
    c.globalAlpha=1;c.strokeRect(gap,-width/2,len,width);c.restore()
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
  const s=metric(o)
  if(!s?.cast)return
  const candidates=frames[step].filter(a=>a.t==='站位'&&a.hero===o.hero&&a.color===(o.team??o.color))
  if(candidates.length!==1)return
  const [x,y]=screen(candidates[0].p[0]),[u,v]=screen(o.p[0])
  const out=Math.hypot(x-u,y-v)>s.cast*geo().ppm
  c.save();c.beginPath();c.setLineDash([12,10]);c.lineWidth=4
  c.strokeStyle=out?'#ff4242':'#fff';c.arc(x,y,s.cast*geo().ppm,0,2*Math.PI);c.stroke();c.restore()
  statusText((out?'超出施放距离 · ':'')+describe(s))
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
function ray(x,y,angle,limit,smokes){
  const dx=Math.cos(angle),dy=Math.sin(angle)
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
  const smokes=[]
  for(const o of list){
    if(o.t!=='烟雾'&&!(o.t==='技能'&&skillMeta(o)[1]==='烟'))continue
    const [x,y]=o.p[0],[u,v]=o.p.at(-1)
    smokes.push([x,y,metric(o)?.r*geo().ppm||Math.hypot(u-x,v-y)||o.radius||78])
  }
  const spread=(+$('fov').value||103)*Math.PI/180
  const limit=(+$('depth').value||35)*(custom?10:geo().ppm)
  for(const o of list){
    if(o.t!=='站位'||!legalPoint(o.p[0]))continue
    const [x,y]=o.p[0]
    c.save();c.beginPath();c.moveTo(...screen([x,y]))
    for(let i=0;i<=80;i++){
      const a=facing(o)+spread*(i/80-.5),d=ray(x,y,a,limit,smokes)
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
const newId=()=>Date.now().toString(36)+'-'+(++serial)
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
    const life=isTide(o)&&o.guided?15:metric(o)?.life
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
