'use strict'
const $ = id => document.getElementById(id)
const maps = [
 ['源工重镇','Bind','2c9d57ec-4431-9c5e-2939-8f9ef6dd5cba'],
 ['隐世修所','Haven','2bee0dc9-4ffe-519b-1cbd-7fbe763a6047'],
 ['霓虹町','Split','d960549e-485c-e861-8d71-aa9d1aed12a2'],
 ['亚海悬城','Ascent','7eaecc1b-4337-bbf6-6ab9-04b8f06b3319'],
 ['森寒冬港','Icebox','e2ad5c54-4114-a870-9641-8ea21279579a'],
 ['微风岛屿','Breeze','2fb9a4fd-47b8-4e7d-a969-74b4046ebd53'],
 ['裂变峡谷','Fracture','b529448b-4d60-346e-e89e-00a4c527a405'],
 ['深海明珠','Pearl','fd267378-4d1d-484f-ff52-77821ed10dc2'],
 ['莲华古城','Lotus','2fe4ed3a-450a-948b-6d6b-e89a78e680a9'],
 ['日落之城','Sunset','92584fbe-486a-b1b2-9faa-39b0f486b498'],
 ['幽邃地窟','Abyss','224b0a95-48b9-f703-1bd8-67aca101a61f'],
 ['晶蚀之地','Corrode','1c18ab1f-420d-0d8b-71d0-77ad3c439115'],
 ['顶峰亭阁','Summit','756da597-416b-c0f2-f47b-afbdf28670bc']
]
const mapFile=i=>art.maps[maps[i][1].toLowerCase()]
const tools = ['移动','站位','路线','画笔','烟雾','范围','文字','测距','安包','橡皮']
const empty = () => Array.from({length:10},()=>[])
let collaboration=null
let map=0, side=0, step=0, team=0, mode='移动', hero='', frames=empty()
let past=[], future=[], drag=null, raf=0, timer, scale=1, pan=[0,0], custom='', img, dirty=false
const colors=['#ff8569','#58ddbb'], portraits=new Map()
const S=1440, live=$('live'), dialog=document.querySelector('dialog')
for(const id of ['base','ink','live','selection']) $(id).width=$(id).height=S
const ctx=id=>$(id).getContext('2d')
const statusText=s=>$('status').textContent=s
function button(parent,label,fn) {
  const b=document.createElement('button')
  b.textContent=label
  b.onclick=fn
  parent.append(b)
  return b
}
function highlight(id,i) {
  Array.from($(id).children).forEach((b,j)=>b.classList.toggle('active',i===j))
}
function pair(a,b,i) {
  $(a).classList.toggle('active',!i)
  $(b).classList.toggle('active',!!i)
}
const geo=()=>geography[maps[map][1]]
const turn=()=> (custom?0:geo().turn)+side*2
function rotatePoint([x,y],n){
  switch((n+4)%4){
    case 1:return [S-y,x]
    case 2:return [S-x,S-y]
    case 3:return [y,S-x]
    default:return [x,y]
  }
}
function callouts(c,n){
  if(custom||$('labels').selectedIndex===2)return
  c.save()
  c.scale(n/S,n/S)
  c.textAlign='center'; c.textBaseline='middle'
  c.lineWidth=7;c.lineJoin='round';c.strokeStyle='#14151ae6'
  for(const [title,x,y,major] of geo().points){
    if(!major&&($('labels').selectedIndex!==1||n<S))continue
    const [u,v]=screen([x,y])
    c.fillStyle=major?'#ffce98':'#f2f5ff'
    c.font=major?'bold 40px system-ui':'26px system-ui'
    const p=[title,Math.max(52,Math.min(S-52,u)),Math.max(24,Math.min(S-24,v)),major?98:126]
    c.strokeText(...p);c.fillText(...p)
  }
  c.restore()
}
$('labels').onchange=background
function background() {
  for(const id of ['preview','base']) {
    const c=ctx(id), n=c.canvas.width
    c.clearRect(0,0,n,n)
    c.save()
    c.translate(n/2,n/2)
    if(img?.naturalWidth) {
      c.rotate(turn()*Math.PI/2)
      const k=n/Math.max(img.naturalWidth,img.naturalHeight)
      const w=k*img.naturalWidth,h=k*img.naturalHeight
      c.drawImage(img,-w/2,-h/2,w,h)
      if(id==='base'){c.translate(-S/2,-S/2);drawLayers(c)}
    } else {
      c.fillStyle='#ac9990'
      c.textAlign='center'
      c.font='bold '+n/15+'px system-ui'
      c.fillText(maps[map][1].toUpperCase(),0,0)
      c.font=n/38+'px system-ui'
      c.fillText(img?.complete?'底图不可用 · 可导入本地图片':'加载底图中 · 可先编辑',0,n/15)
    }
    c.restore()
    if(img?.naturalWidth)callouts(c,n)
  }
}
function fetchMap() {
  const next=img=new Image()
  $('labels').disabled=!!custom
  $('defaultMap').disabled=!custom
  mask=null;resetBounds()
  layerControls()
  next.onload=next.onerror=()=>{if(next===img){cacheMask(next);constrainFrames();background();render()}}
  $('depth').oninput()
  if(mode==='技能'&&key&&selected)useSkill(key)
  else if(mode==='技能')tool('移动')
  next.fetchPriority='high'
  next.src=custom||mapFile(map)
  background()
}
function labels(){
  $('name').textContent=maps[map][0]
  $('mapName').value=String(map)
  $('code').textContent=maps[map][1].toUpperCase()
  $('flip').textContent=side?'防守':'进攻'
  $('view').textContent='↑　'+$('flip').textContent+'方视角'
  highlight('maps',map)
  pair('atk','def',side)
}
function choose(i){
  if(collaboration&&i!==map)return collaboration.changeMap(i)
  if(drag)cancel()
  if(i!==map){
    if((dirty||custom||frames.some(a=>a.length))&&!confirm('切换地图将清空当前战术的全部步骤和标注，已保存的存档会保留。继续吗？')){
      labels();return
    }
    stop();pick(null)
    map=i;custom='';frames=empty();reset()
    setAgent('');tool('移动');fetchMap();roster()
  }
  labels()
}
maps.forEach(([name],i)=>{
  const b=button($('maps'),name,()=>choose(i))
  b.style.setProperty('--pic','url('+mapFile(i)+')')
})
button($('maps'),'随机选图 ⤨',()=>choose((map+1+Math.floor(Math.random()*12))%13))
function flip(value){
  if(drag)cancel()
  side=value
  labels(); background(); render(); zoom(1)
}
$('atk').onclick=()=>flip(0)
$('def').onclick=()=>flip(1)
$('flip').onclick=()=>flip(1-side)
function openEditor(){
  $('lobby').hidden=true; $('editor').hidden=false
  labels(); render(); roster()
}
$('start').onclick=()=>{setTeam(side);openEditor()}
$('home').onclick=()=>{if(drag)cancel();stop();page=-1;$('editor').hidden=true;$('lobby').hidden=false}
function setTeam(i){
  if(drag?.aim)cancel()
  team=i;pair('red','green',i);$('color').value=colors[i]
}
$('red').onclick=()=>setTeam(0)
$('green').onclick=()=>setTeam(1)
let selected=null, key='',archer=null,cursor=null,arrowBounces=0
function setAgent(name){
  selected=agents.find(a=>a.name===name)||null
  $('skills').hidden=!selected
  if(!selected)return
  $('skills').style.setProperty('--skill',selected.color)
  $('agentName').textContent=name+' · '+['决斗','先锋','控场','哨卫'][selected.role-3]
  const box=$('buttons')
  box.replaceChildren()
  for(const [slot,[label,shape]] of Object.entries(selected.skills)){
    const b=button(box,slot+' '+label,()=>useSkill(slot))
    b.title=selected.skills[slot][2]+' · '+skillHint(name,slot)
  }
}
function useSkill(slot){
  if(!selected||!selected.skills[slot])return
  const source=picked||archer
  tool('技能',selected.name)
  key=slot
  highlight('buttons','CQEX'.indexOf(slot))
  const [label,shape]=selected.skills[key]
  const spec=shape==='扇'?specs[hero+key]:lookup(hero,key)
  const hint=skillHint(hero,key),s=specialSkills[hero+key]
  $('measure').textContent=selected.skills[key][2]+' · '+hint
  if(aimingArrow()){
    archer=source
    arrowBounces=0
    arrowHint()
    if(cursor&&playhead===null)aimArrow(cursor)
    return
  }
  if(s?.type==='bounce'){
    const panel=$('bouncePanel')
    panel.hidden=!s.optional||!!custom
    if(!panel.hidden){
      const previous=Number($('bounceCount').value)||0
      $('bounceCount').replaceChildren()
      for(let i=0;i<=s.count;i++){
        const option=document.createElement('option')
        option.value=String(i);option.textContent=i+' 次'
        $('bounceCount').append(option)
      }
      $('bounceCount').value=String(Math.min(s.count,previous))
    }
    return statusText(label+' · 单击标落点，拖动瞄准，拖得越远飞得越远'+(custom?' · 自定义图仅示意直线':' · 按二维墙面反弹'))
  }
  if(s?.type==='guide'||s?.type==='flight')return statusText(label+' · 点击起点，移动鼠标引导，再次点击完成 · Esc 取消')
  if(s)return statusText(label+' · '+hint+(shape==='点'?' · 点击放置':s.type==='divide'?' · Esc 取消':' · 拖动定向'))
  $('sizeBox').hidden=!!spec||!['烟','区'].includes(shape)
  if(spec)return statusText(label+' · '+describe(spec)+(spec.r?' · 点击放置':' · 拖动定向'))
  statusText(hero+' · '+label+'　'+({烟:'点击放烟或拖动调半径',区:'点击放置或拖动调整范围',点:'点击标记目标',线:'拖动绘制方向',墙:'拖动绘制作用线'})[shape]+' · 示意')
}
function tool(t,h=''){
  if(drag?.guiding||drag?.anchor||drag?.bolt)cancel()
  archer=null
  const updatePlants=(t==='安包')!==(mode==='安包')
  pick(null)
  key='';$('measure').textContent='';$('bouncePanel').hidden=true
  if(h&&selected?.name!==h)setAgent(h)
  highlight('buttons',-1);$('sizeBox').hidden=true
  mode=t;hero=h;$('orient').classList.toggle('active',t==='朝向');highlight('tools',tools.indexOf(t))
  if(updatePlants)background()
  highlight('markers',markerTools.indexOf(t))
  const tips={爆能器:'点击或拖动标记爆能器位置 · 正式安包请使用「安包」',警告:'点击或拖动标记危险位置',安包:'点击金色安包区域标记 · 每步一个爆能器',测距:'在地图上拖动测量水平直线距离',移动:'点击选择 · Delete 删除 · Shift 拖动转向'}
  statusText(tips[t]||(h?'点击地图放置 '+h:t+' · 中键拖动平移，滚轮缩放'))
  roster()
}
tools.forEach(t=>button($('tools'),t,()=>tool(t)))
function read(key){
  try{return JSON.parse(localStorage.getItem('vb.'+key))||[]}catch{return []}
}
function write(key,value){
  try{localStorage.setItem('vb.'+key,JSON.stringify(value));return true}
  catch{alert('本地存储不可用或已满，请导出 JSON。');return false}
}
const agents=catalog.map(a=>({...a,pic:art.agents[a.en.toLowerCase().replace('/','-')]}))
const skillMeta=o=>agents.find(a=>a.name===o.hero)?.skills[o.key]
function roster(){
  const box=$('agents'), filter=$('role').selectedIndex, fav=read('fav')
  const q=($('search').value||'').toLowerCase().trim()
  const signature=JSON.stringify([filter,q,fav,hero,filter===1?frames[step].filter(o=>o.t==='站位').map(o=>o.hero):null])
  if(signature===roster.last)return
  roster.last=signature
  box.replaceChildren()
  for(const {name,role,pic,en} of agents){
    if(q&&!(name+' '+en).toLowerCase().includes(q))continue
    if(filter===1&&!frames[step].some(o=>o.hero===name&&o.t==='站位')||filter===2&&!fav.includes(name)||filter>2&&role!==filter)continue
    const b=button(box,(fav.includes(name)?'★ ':'')+name,()=>tool('站位',name))
    b.classList.toggle('active',name===hero)
    b.title='点击后在地图放置，右键收藏'
    b.draggable=true
    b.ondragstart=e=>e.dataTransfer.setData('text/plain',name)
    b.oncontextmenu=e=>{
      e.preventDefault()
      write('fav',fav.includes(name)?fav.filter(n=>n!==name):[...fav,name]);roster()
    }
    if(pic)b.style.setProperty('--pic','url('+pic+')')
  }
  if(!box.children.length)box.textContent=q?'未找到英雄':filter===2?'右键英雄加入偏爱':'当前步骤尚未放置英雄'
}
$('search').oninput=roster
$('role').onchange=roster
$('agents').onwheel=e=>{if(e.deltaY){e.preventDefault();$('agents').scrollLeft+=e.deltaY}}
function screen(p){return rotatePoint(p,turn())}
// A guided wall follows the cursor through terrain. Limit travel along the polyline,
// including bends, in unrotated board coordinates.
const isGuided=o=>['guide','flight'].includes(special(o)?.type)
const guideScale=()=>custom?10:geo().ppm
function extendGuide(p,final=false){
  const path=drag.obj.p,[x,y]=path.at(-1)
  const dx=p[0]-x,dy=p[1]-y,d=Math.hypot(dx,dy)
  const left=(special(drag.obj).max??Infinity)*guideScale()-drag.distance
  if(left<1e-7||d<1e-7||(!final&&d<3&&d<left))return
  const ratio=Math.min(1,left/d)
  path.push([x+dx*ratio,y+dy*ratio])
  drag.distance+=Math.min(d,left)
}
function finishGuide(p){
  extendGuide(p,true)
  const {obj,distance}=drag
  if(distance<4){if(!drag.following)cancel();return}
  if(skillId(obj)==='不死鸟C'&&distance<guideScale()){cancel();return statusText('火墙长度至少 1 '+(custom?'格':'m'))}
  cancel()
  commit([...frames[step],obj])
  statusText(skillMeta(obj)[0]+' · 已放置 '+(distance/guideScale()).toFixed(1)+(custom?' 格':' m')+' · 点击可再次释放')
}
function drawTrajectory(c,o){
  const s=special(o),spec=impactSpec(o)
  c.save()
  if(skillId(o)==='钢锁X'&&!custom){
    c.beginPath();c.moveTo(...screen(o.p[0]))
    for(const p of o.p.slice(1))c.lineTo(...screen(p))
    c.lineWidth=6*geo().ppm;c.globalAlpha=.2;c.stroke();c.globalAlpha=1
  }
  drawGuide(c,o)
  for(const p of impacts(o)){
    const [x,y]=screen(p)
    c.beginPath()
    if(spec)drawMetric(c,o,spec,x,y,x,y)
    drawBadge(c,o,x,y,spec)
  }
  if(s.type==='bounce'){
    for(let i=1;i<o.p.length-1;i++){
      const [x,y]=screen(o.p[i])
      c.beginPath();c.arc(x,y,s.both?heroRadius()+3:7,0,Math.PI*2)
      c.lineWidth=3;c.strokeStyle='#fff';c.stroke()
    }
    if(drag?.bolt&&drag.obj===o){
      const length=o.p.slice(1).reduce((d,p,i)=>d+Math.hypot(p[0]-o.p[i][0],p[1]-o.p[i][1]),0)
      statusText(skillMeta(o)[0]+' · '+(length/guideScale()).toFixed(1)+(custom?' 格 · 直线示意':' m · 反弹 '+Math.max(0,o.p.length-2)+' / '+o.bounces+' 次')+(drag.aim?' · 右键切换 · 左键发射':' · 松开确认'))
    }
  }
  c.restore()
}
function drawGuide(c,o){
  c.save()
  const [x,y]=screen(o.p[0]),[u,v]=screen(o.p.at(-1))
  c.beginPath();c.moveTo(x,y)
  for(let i=1;i<o.p.length;i++)c.lineTo(...screen(o.p[i]))
  const flight=special(o).flight||special(o).type!=='guide'
  if(flight)c.setLineDash([10,10])
  c.strokeStyle='#10172abb';c.lineWidth=14;c.stroke()
  c.strokeStyle=c.fillStyle;c.lineWidth=flight?5:9;c.stroke();c.setLineDash([])
  c.beginPath();c.arc(x,y,7,0,Math.PI*2);c.fillStyle='#ecfaff';c.fill()
  c.beginPath();c.arc(u,v,6,0,Math.PI*2);c.fill()
  if(drag?.guiding&&drag.obj===o){
    const used=drag.distance/guideScale()
    const max=special(o).max??Infinity,label=used.toFixed(1)+(isFinite(max)?' / '+max:'')+' '+(custom?'格':'m')
    const tx=Math.max(96,Math.min(S-96,u)),ty=Math.max(32,y===v?v+46:v-40)
    c.font='bold 26px system-ui';c.strokeStyle='#101928';c.lineWidth=7
    c.strokeText(label,tx,Math.min(S-20,ty))
    c.fillStyle=used>=max-.001?'#ffbe76':'#eaf8ff';c.fillText(label,tx,Math.min(S-20,ty))
    statusText(skillMeta(o)[0]+' · '+label+(used>=max-.001?' · 已达上限，点击完成':' · 再次点击完成')+' · Esc 取消')
  }
  c.restore()
}
function drawSkill(c,o,x,y,u,v){
  if(drawnSegments(o))return drawSegments(c,o,x,y,u,v)
  if(o.bounces!==undefined||o.guided&&special(o)?.type==='flight')return drawTrajectory(c,o)
  if(isGuided(o)&&o.guided)return drawGuide(c,o)
  const [label,shape]=skillMeta(o)
  const d=Math.hypot(u-x,v-y)
  const spec=metric(o)
  if(spec)drawMetric(c,o,spec,x,y,u,v)
  else if(shape==='烟'||shape==='区'){
    c.arc(x,y,d||o.radius,0,Math.PI*2)
    if(shape==='区')c.setLineDash([14,9])
    c.lineWidth=5;c.stroke();c.setLineDash([])
    c.globalAlpha=shape==='烟'?.52:.18;c.fill();c.globalAlpha=1
  }else if(shape==='墙'||shape==='线'){
    c.moveTo(x,y);c.lineTo(u,v)
    if(shape==='墙')c.lineWidth=20
    else{
      const a=Math.atan2(v-y,u-x)
      for(const offset of [-.52,.52]){
        c.moveTo(u,v);c.lineTo(u-36*Math.cos(a+offset),v-36*Math.sin(a+offset))
      }
    }
    c.stroke()
  }
  drawBadge(c,o,x,y,spec)
}
function drawBadge(c,o,x,y,spec){
  const label=skillMeta(o)[0]
  c.save()
  // Point effects use distinct silhouettes without implying a measured radius.
  const effect=skillMeta(o)[2],radius=heroRadius()
  const base=effect==='闪光'||effect==='致盲'?34:
    effect==='治疗'||effect==='复活'?28:
    ['陷阱','摄像头','传送','回归点','瞄准'].includes(effect)?32:25
  c.save();c.translate(x,y);c.scale(radius/base,radius/base);c.translate(-x,-y)
  c.beginPath()
  if(effect==='闪光'||effect==='致盲'){
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8,r=i%2?21:34
      c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)
    }
    c.closePath()
  }else if(effect==='治疗'||effect==='复活'){
    c.rect(x-12,y-28,24,56);c.rect(x-28,y-12,56,24)
  }else if(['陷阱','摄像头','传送','回归点','瞄准'].includes(effect)){
    c.moveTo(x,y-32);c.lineTo(x+32,y);c.lineTo(x,y+32);c.lineTo(x-32,y);c.closePath()
  }else c.arc(x,y,25,0,Math.PI*2)
  c.fill()
  c.restore()
  c.fillStyle='#121417';c.font='bold '+radius*1.2+'px system-ui';c.fillText(o.key,x,y)
  c.fillStyle='#fff';c.strokeStyle='#141519';c.lineWidth=4;c.font='bold '+Math.min(23,radius+4)+'px system-ui'
  const text=o.hero+' · '+label+(spec?.sector?(' '+(!custom&&spec.reach?spec.reach+'m·':'')+spec.sector+'°'):spec?.r?' '+spec.r+'m':'')
  c.strokeText(text,x,y+radius+15,200);c.fillText(text,x,y+radius+15,200)
  c.restore()
}
function draw(c,o){
  const [x,y]=screen(o.p[0]), [u,v]=screen(o.p.at(-1))
  c.save()
  c.lineCap=c.lineJoin='round'
  c.lineWidth=8
  c.strokeStyle=c.fillStyle=o.t==='技能'?agents.find(a=>a.name===o.hero).color:o.color
  c.textAlign='center'; c.textBaseline='middle'
  c.font='bold 34px system-ui'
  c.beginPath()
  if(o.t==='测距'){if(!custom)drawRuler(c,o,x,y,u,v)}
  else if(markerTools.includes(o.t))drawMarker(c,o.t,x,y)
  else if(o.t==='安包'){if(!custom)drawSpike(c,x,y)}
  else if(o.t==='技能')drawSkill(c,o,x,y,u,v)
  else if(o.t==='站位'){
    if(o!==drag?.obj&&!legalPoint(o.p[0]))return c.restore()
    const radius=heroRadius(),inner=radius-1.5
    direction(c,o,x,y)
    c.beginPath();c.arc(x,y,radius,0,Math.PI*2);c.fill()
    c.strokeStyle='#101219';c.lineWidth=1.25;c.stroke()
    const src=o.hero&&agents.find(a=>a.name===o.hero)?.pic
    if(src&&!portraits.has(src)){
      const pic=new Image()
      pic.onload=render
      portraits.set(src,pic);pic.src=src
    }
    const pic=portraits.get(src)
    if(pic?.naturalWidth){
      c.beginPath();c.arc(x,y,inner,0,Math.PI*2);c.clip()
      c.fillStyle='#282831';c.fill();c.drawImage(pic,x-inner,y-inner,inner*2,inner*2)
    }else{
      c.fillStyle='#151515';c.font='bold '+radius+'px system-ui';c.fillText(o.hero||'●',x,y,inner*2)
    }
  }else if(o.t==='文字'){
    c.strokeStyle='#111';c.strokeText(o.text,x,y,600);c.fillText(o.text,x,y,600)
  }else if(['烟雾','范围'].includes(o.t)){
    c.arc(x,y,Math.hypot(u-x,v-y)||78,0,Math.PI*2)
    if(o.t==='范围')c.setLineDash([16,12])
    c.stroke();c.globalAlpha=o.t==='烟雾'?.46:.13;c.fill()
  }else{
    c.moveTo(x,y)
    for(const p of o.p)c.lineTo(...screen(p))
    if(o.t==='路线'){
      const a=Math.atan2(v-y,u-x)
      for(const d of [-.5,.5]){c.moveTo(u,v);c.lineTo(u-38*Math.cos(a+d),v-38*Math.sin(a+d))}
    }
    c.stroke()
  }
  c.restore()
}
function render(){
  collaboration?.redrawPeers()
  if(playhead!==null)return seek(playhead)
  pick(!drag&&frames[step].includes(picked)?picked:null)
  paint(drag?frames[step].filter((o,i)=>i!==drag.index):frames[step])
  updateTime()
  highlight('steps',step)
  Array.from($('steps').children).forEach((b,i)=>b.classList.toggle('filled',!!frames[i].length))
  $('undo').disabled=!past.length
  $('redo').disabled=!future.length
  $('copy').disabled=step===9
}
function commit(next,times=lengths){
  stop()
  if(drag)cancel()
  page=-1
  if(collaboration)return collaboration.submit(next,times)
  past.push({step,frames,lengths})
  lengths=times
  if(past.length>80)past.shift()
  frames=frames.slice(); frames[step]=next
  future=[];dirty=true;render();roster()
}
function travel(from,to){
  if(drag)cancel()
  stop()
  if(collaboration)return collaboration.travelShared(from,to)
  if(!from.length)return
  to.push({step,frames,lengths})
  const last=from.pop()
  frames=last.frames;lengths=last.lengths;step=last.step;dirty=true;constrainFrames();render();roster()
}
$('undo').onclick=()=>travel(past,future)
$('redo').onclick=()=>travel(future,past)
$('clear').onclick=()=>{stop();commit([])}
function go(i){pick(null);if(drag)cancel();step=i;render();roster()}
frames.forEach((_,i)=>button($('steps'),i+1,()=>{stop();go(i)}))
$('copy').onclick=()=>{
  stop()
  if(frames[step+1].length&&!confirm('覆盖下一步？'))return
  pick(null);step++;commit(frames[step-1])
}
bindTimeline()
function zoom(n){
  scale=Math.max(1,Math.min(4,n))
  const limit=($('paper').offsetWidth||0)*(scale-1)/2
  pan=pan.map(v=>Math.min(limit,Math.max(-limit,v)))
  $('paper').style.transform='translate(-50%,-50%) translate('+pan[0]+'px,'+pan[1]+'px) scale('+scale+')'
  $('zoom').textContent=Math.round(scale*100)+'%'
}
$('plus').onclick=()=>zoom(scale+.25)
$('minus').onclick=()=>zoom(scale-.25)
$('zoom').onclick=()=>zoom(1)
live.onwheel=e=>{e.preventDefault();if(!drag)zoom(scale-Math.sign(e.deltaY)*.25)}
function pos(e){
  const r=live.getBoundingClientRect()
  return rotatePoint([(e.clientX-r.left)*S/r.width,(e.clientY-r.top)*S/r.height],-turn())
}
function hit([x,y],skipActors=false){
  return frames[step].findLastIndex(o=>{
    const [a,b]=o.p[0],[u,v]=o.p[o.p.length-1]
    if(o.t==='路线'&&((x<a-24&&x<u-24)||(x>a+24&&x>u+24)||(y<b-24&&y<v-24)||(y>b+24&&y>v+24)))return false
    if(o.t==='技能'){
      const shape=skillMeta(o)[1]
      if(Math.hypot(x-a,y-b)<heroRadius()+4)return true
      if(o.bounces!==undefined||o.guided&&special(o)?.type==='flight')return pathHit(o,x,y)
      if(shape==='点'&&!metric(o)&&!drawnSegments(o))return false
      if(drawnSegments(o))return skillSegments(o).some(line=>onSegment([x,y],line,12))
      if(metric(o))return inMetric(o,metric(o),x,y)
      if(['烟','区'].includes(shape))return Math.hypot(x-a,y-b)<(Math.hypot(u-a,v-b)||o.radius)+8
    }
    if(custom&&['测距','安包'].includes(o.t))return false
    if(markerTools.includes(o.t))return Math.hypot(x-a,y-b)<=20
    if(o.t==='安包')return Math.hypot(x-a,y-b)<25
    if(o.t==='文字')return Math.abs(x-a)<Math.min(310,o.text.length*18)&&Math.abs(y-b)<32
    if(['范围','烟雾'].includes(o.t))return Math.hypot(x-a,y-b)<(Math.hypot(u-a,v-b)||78)+10
    if(o.t==='站位')return !skipActors&&Math.hypot(x-a,y-b)<heroRadius()+4
    // Reject distant segments before projecting the cursor onto a line.
    for(let i=0;i<o.p.length;i++){
      const [m,n]=o.p[i], [j,k]=o.p[i+1]||o.p[i]
      if((x<m-24&&x<j-24)||(x>m+24&&x>j+24)||
         (y<n-24&&y<k-24)||(y>n+24&&y>k+24))continue
      const dx=j-m,dy=k-n
      const t=Math.max(0,Math.min(1,((x-m)*dx+(y-n)*dy)/(dx*dx+dy*dy||1)))
      if((x-m-t*dx)**2+(y-n-t*dy)**2<576)return true
    }
    return false
  })
}
function aimingArrow(){
  return mode==='技能'&&hero==='猎枭'&&(key==='Q'||key==='E')
}
function resolveArcher(p){
  const allies=frames[step].filter(o=>o.t==='站位'&&o.hero==='猎枭'&&o.color===colors[team])
  if(!allies.length){
    archer=null
    statusText('请先放置当前阵营的猎枭，再选择箭技能')
  }else if(allies.length===1)archer=allies[0]
  else if(!allies.includes(archer)){
    archer=p&&allies.findLast(o=>Math.hypot(o.p[0][0]-p[0],o.p[0][1]-p[1])<=heroRadius()+4)
    if(archer)pick(archer)
    statusText(archer?'已选择猎枭 · 移动鼠标瞄准':'有多名己方猎枭 · 先点击要发射的棋子')
    return false
  }
  return !!archer
}
function arrowHint(){
  $('measure').textContent=custom?'自定义图 · 直线示意':'反弹 '+arrowBounces+' 次 · 右键切换'
  if(resolveArcher())statusText('移动鼠标瞄准 · 左键发射 · Esc 取消')
}
function aimArrow(p,fire=false){
  if(!resolveArcher(fire?p:null))return
  if(!drag){
    const obj={t:'技能',hero,key,team:colors[team],color:selected.color,
      metric:!!lookup(hero,key),radius:(Number($('radius').value)||5)*guideScale()}
    drag={aim:true,bolt:true,obj}
  }
  drag.target=p
  if(!fire){
    if(!raf)raf=requestAnimationFrame(preview)
    return
  }
  // Resolve the click synchronously even when the last hover frame is pending.
  preview()
  const {obj}=drag
  if(obj.p.length<2)return
  obj.id=newId()
  commit([...frames[step],obj])
  tool('移动');pick(obj)
  statusText(skillMeta(obj)[0]+' · 已发射，实际反弹 '+(obj.p.length-2)+' 次')
}
function preview(){
  raf=0
  const c=ctx('live')
  c.clearRect(0,0,S,S)
  if(drag?.aim){
    const o=drag.obj
    o.bounces=arrowBounces
    o.p=traceBolt(archer.p[0],drag.target,arrowBounces)
    if(o.p.length<2)return statusText('请将鼠标移到猎枭身外瞄准')
  }
  if(drag?.obj){
    if(drag.obj.t==='站位'){
      drawSight(c,[...frames[step].filter(o=>o.t!=='站位'),drag.obj])
      if(drag.start&&$('movement').checked){
        const original=frames[step][drag.index]
        const prev=frames.slice(0,step).findLast(items=>items.length)
        const id=original.id||[...tracks(frames[step])].find(([,o])=>o===original)?.[0]
        const start=prev&&tracks(prev).get(id)
        drawMovement(c,start||original,drag.obj,true)
      }
    }
    if(drag.obj.t==='技能')showCast(c,drag.obj)
    draw(c,drag.obj)
  }
}
live.onpointerdown=e=>{
  if(collaboration&&e.button!==1&&!collaboration.writable())return
  if(aimingArrow()&&playhead===null&&(!drag||drag.aim)&&e.button!==1){
    cursor=pos(e)
    if(e.button===0)aimArrow(cursor,true)
    else if(e.button===2&&!custom){
      arrowBounces=(arrowBounces+1)%3
      arrowHint();aimArrow(cursor)
    }
    return
  }
  if(drag?.following&&e.button===0){
    if(drag.guiding)return finishGuide(pos(e))
    const {obj}=drag,[x,y]=obj.p[0],[u,v]=pos(e)
    if(Math.hypot(u-x,v-y)<8)return statusText('请在锚点外选择第二点')
    obj.p[1]=[u,v]
    commit([...frames[step],obj]);pick(obj)
    return
  }
  if(drag||e.button>1)return
  if(playhead!==null)return
  live.focus?.({preventScroll:true});pick(null)
  const p=pos(e), orient=e.shiftKey||mode==='朝向'
  const actor=orient||mode==='移动'&&!e.altKey?frames[step].findLastIndex(o=>
    o.t==='站位'&&Math.hypot(o.p[0][0]-p[0],o.p[0][1]-p[1])<heroRadius()+4):-1
  const index=orient||actor>=0?actor:mode==='移动'||mode==='橡皮'?hit(p,e.altKey):-1
  if(!orient&&mode==='安包'&&e.button===0&&!plantHint(p))return
  if(orient){
    if(index<0)return statusText('从棋子中心向目标方向拖动')
    drag={index,orient:true,obj:frames[step][index]}
    render()
  }else if(e.button===1||mode==='移动'&&index<0){
    drag={pan:[e.clientX-pan[0],e.clientY-pan[1]]}
  }else if(mode==='橡皮'){
    if(index>=0)commit(frames[step].filter((_,i)=>i!==index))
    return
  }else if(mode==='移动'){
    const obj=frames[step][index]
    if(obj.hero){setAgent(obj.hero);highlight('buttons',-1);$('sizeBox').hidden=true;if(colors.includes(obj.team??obj.color))setTeam(colors.indexOf(obj.team??obj.color))}
    drag={index,start:p,obj}
    render()
  }else{
    const obj={id:newId(),t:mode,p:[p],color:mode==='站位'?colors[team]:$('color').value,hero}
    if(mode==='技能'){
      obj.key=key;obj.color=selected.color;obj.team=colors[team];obj.metric=!!lookup(hero,key)
      obj.radius=(Number($('radius').value)||5)*(custom?10:geo().ppm)
    }
    if(mode==='文字'){
      obj.text=prompt('输入战术说明')?.trim().slice(0,80)
      if(obj.text){commit([...frames[step],obj]);pick(obj)}
      return
    }
    drag={obj}
    if(special(obj)?.type==='divide')drag.anchor=true
    const s=special(obj)
    if(s?.type==='bounce'){
      drag.bolt=true
      obj.bounces=custom?0:s.optional?Number($('bounceCount').value):s.count
    }
    if(isGuided(obj)){
      obj.guided=true
      drag.guiding=true;drag.distance=0
    }
  }
  if(drag.index!==undefined)collaboration?.lock(drag)
  drag.id=e.pointerId
  live.setPointerCapture(e.pointerId)
  preview()
}
live.onpointerleave=()=>{
  cursor=null
  if(drag?.aim)cancel()
}
live.onpointermove=e=>{
  cursor=pos(e)
  if(aimingArrow()&&playhead===null&&(!drag||drag.aim))return aimArrow(cursor)
  if(!drag&&mode==='安包'&&playhead===null)plantHint(pos(e))
  if(!drag||drag.id!==e.pointerId)return
  if(drag.bolt){
    const o=drag.obj,s=special(o)
    o.p=traceBolt(o.p[0],pos(e),o.bounces,!custom&&s.max?s.max*geo().ppm:Infinity)
    if(!raf)raf=requestAnimationFrame(preview)
    return
  }
  if(drag.guiding){
    extendGuide(pos(e))
    if(!raf)raf=requestAnimationFrame(preview)
    return
  }
  if(drag.pan){
    pan=[e.clientX-drag.pan[0],e.clientY-drag.pan[1]]
    zoom(scale);return
  }
  const p=pos(e), o=drag.obj
  if(drag.orient){
    const [x,y]=o.p[0]
    if(Math.hypot(p[0]-x,p[1]-y)>4)drag.obj={...o,angle:Math.atan2(p[1]-y,p[0]-x)}
  }else if(drag.start){
    const orig=frames[step][drag.index]
    const points=orig.p.map(([x,y])=>[x+p[0]-drag.start[0],y+p[1]-drag.start[1]])
    drag.obj={...orig,p:points}
  }else if(o.t==='画笔'){
    const [x,y]=o.p.at(-1)
    if(Math.hypot(x-p[0],y-p[1])>3)o.p.push(p)
  }else if(o.t==='安包'){o.p=[p];plantHint(p)}
  else if(o.t==='站位'||markerTools.includes(o.t))o.p=[p]
  else if(o.t==='技能'&&(metric(o)?.r||!metric(o)&&skillMeta(o)[1]==='点'))o.p=[p]
  else o.p[1]=p
  if(!raf)raf=requestAnimationFrame(preview)
}
function cancel(){
  collaboration?.clearPreview()
  if(drag?.index!==undefined)collaboration?.release()
  drag=null;cancelAnimationFrame(raf);preview();render()
}
live.onpointerup=e=>{
  if(!drag||drag.aim||drag.id!==e.pointerId)return
  if(drag.bolt){
    live.onpointermove(e)
    const {obj}=drag,[x,y]=obj.p[0],[u,v]=pos(e)
    if(Math.hypot(x-u,y-v)<8){
      obj.p=[[x,y]]
      delete obj.bounces
      if(skillId(obj)==='钢锁X')obj.bounces=0
    }else if(obj.p.length<2){
      cancel();return statusText('请从地图内的空地开始瞄准')
    }
    preview();commit([...frames[step],obj]);pick(obj)
    return
  }
  if(drag.guiding){
    const p=pos(e)
    const [x,y]=drag.obj.p[0]
    if(!drag.following&&drag.distance<8&&Math.hypot(p[0]-x,p[1]-y)<8){
      drag.following=true;drag.obj.p.length=1;drag.distance=0
      preview()
    }else finishGuide(p)
    return
  }
  if(drag.anchor){
    const [x,y]=drag.obj.p[0],[u,v]=pos(e)
    if(Math.hypot(u-x,v-y)<8){
      drag.following=true;drag.obj.p.length=1;preview()
      return statusText('已选锚点 · 移动鼠标预览星墙，再次点击确认 · Esc 取消')
    }
  }
  live.onpointermove(e)
  const {obj,index,orient}=drag
  cancel()
  if(!obj)return
  if(obj.t==='站位'&&!orient){
    const point=placement(obj.p[0])
    if(!point)return
    obj.p=[point]
  }
  if(orient){if(obj.angle===frames[step][index].angle)return}
  else if(index!==undefined&&obj.p[0][0]===frames[step][index].p[0][0]&&obj.p[0][1]===frames[step][index].p[0][1])return pick(frames[step][index])
  if(obj.t==='测距'&&(!obj.p[1]||metres(...obj.p)<.1))return statusText('请拖动至少 0.1 米')
  if(obj.t==='安包'&&!plantHint(obj.p[0]))return
  if(obj.t==='技能'&&index===undefined){
    const [x,y]=obj.p[0],[u,v]=obj.p.at(-1)
    if(Math.hypot(u-x,v-y)<8){
      if(metric(obj)?.sector||metric(obj)?.length||!metric(obj)&&['墙','线'].includes(skillMeta(obj)[1]))return statusText('请拖动绘制技能方向')
      obj.p=[obj.p[0]]
    }
  }
  const a=frames[step].slice()
  const target=obj.t==='安包'?a.findIndex(o=>o.t==='安包'):index
  a[target==null||target<0?a.length:target]=obj
  commit(a);pick(obj)
}
live.onlostpointercapture=()=>{if(drag&&!drag.aim&&!drag.following)cancel()}
live.onpointercancel=()=>{if(drag)cancel()}
live.oncontextmenu=e=>{
  if(aimingArrow()){e.preventDefault();return}
  if(drag?.guiding||drag?.anchor||drag?.bolt){e.preventDefault();cancel();statusText('已取消施放')}
}
live.ondragover=e=>e.preventDefault()
live.ondrop=e=>{
  if(collaboration&&!collaboration.writable())return
  e.preventDefault()
  const name=e.dataTransfer.getData('text/plain')
  if(playhead!==null)return
  if(!agents.some(a=>a.name===name))return
  tool('移动');setAgent(name)
  const point=placement(pos(e))
  if(point)commit([...frames[step],{id:newId(),t:'站位',hero:name,color:colors[team],p:[point]}])
}

function reset(){
  page=-1;pick(null)
  stop();lengths=defaults();past=[];future=[];step=0;dirty=false;zoom(1);cancel()
}
const snapshot=()=>({version:1,map,side,step,custom,frames,lengths})
function save(book){
  stop()
  const label=prompt('名称',maps[map][0]+' · '+(step+1))?.trim()
  if(!label)return
  const data=snapshot()
  if(book==='deck'){data.frames=empty();data.frames[step]=frames[step]}
  if(write(book,[...read(book),{label,data}])){
    if(book==='library')dirty=false
    statusText('已保存到'+(book==='deck'?'讲解册':'战术手册'))
  }
}
$('save').onclick=()=>save('library')
$('add').onclick=()=>save('deck')
function restore(d){
  if(d?.version!==1||!Number.isInteger(d.map)||!maps[d.map]||![0,1].includes(d.side)||
    !Number.isInteger(d.step)||d.step<0||d.step>=10||!Array.isArray(d.frames)||d.frames.length!==10||
    typeof d.custom!=='string'||(d.custom&&!/^data:image\/(png|jpeg|webp);base64,/.test(d.custom)))throw Error()
  if(d.lengths!==undefined&&(!Array.isArray(d.lengths)||d.lengths.length!==10||
      d.lengths.some(n=>!Number.isFinite(n)||n<.25||n>90)))throw Error()
  let count=0
  for(const a of d.frames){
    if(!Array.isArray(a)||a.length>2000)throw Error()
    const ids=new Set()
    for(const o of a){
      if(o.t==='测距'&&o.p?.length!==2||(o.t==='安包'||markerTools.includes(o.t))&&o.p?.length!==1)throw Error()
      if(o.angle!==undefined&&!Number.isFinite(o.angle))throw Error()
      if(o.id!==undefined){
        if(typeof o.id!=='string'||!o.id||o.id.length>100||ids.has(o.id))throw Error()
        ids.add(o.id)
      }
      if(o.bounces!==undefined&&(special(o)?.type!=='bounce'||!Number.isInteger(o.bounces)||
        o.bounces<0||o.bounces>special(o).count||o.p.length>o.bounces+2))throw Error()
      if(o.metric!==undefined&&typeof o.metric!=='boolean')throw Error()
      if(o.t==='技能'){
        if(!/^[CQEX]$/.test(o.key)||!skillMeta(o)||!Number.isFinite(o.radius)||o.radius<=0||o.radius>500)throw Error()
      }else if(!tools.slice(1,-1).includes(o.t)&&!markerTools.includes(o.t))throw Error()
      if(!/^#[0-9a-f]{6}$/i.test(o.color)||
        typeof o.hero!=='string'||o.hero.length>80||o.t==='文字'&&(typeof o.text!=='string'||o.text.length>80)||
        !Array.isArray(o.p)||!o.p.length||(count+=o.p.length)>200000||
        !o.p.every(p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<100000)))throw Error()
    }
  }
  if(dirty&&!confirm('放弃当前未保存的修改？'))return false
  reset()
  ;({map,side,step,custom,frames}=d)
  lengths=d.lengths??defaults()
  setAgent('');setTeam(side);fetchMap();openEditor();tool('移动');dialog.close()
  return true
}
let page=-1
function present(i){
  const list=read('deck')
  if(list[i]&&restore(list[i].data)){
    page=i;statusText('讲解册 '+(i+1)+' / '+list.length+' · '+list[i].label+'　← → 翻页')
  }
}
function show(title){
  if(drag)cancel()
  stop()
  $('title').textContent=title
  $('list').replaceChildren()
  dialog.showModal()
}
function browse(key){
  show(key==='deck'?'讲解册':'战术手册')
  const list=read(key)
  if(!list.length)$('list').textContent='还没有记录，进入战术板后保存即可。'
  list.forEach(({label,data},i)=>{
    const row=document.createElement('div')
    row.className='row';$('list').append(row)
    button(row,(i+1)+'　'+label,()=>key==='deck'?present(i):restore(data))
    button(row,'删除',()=>{
      if(confirm('删除这条记录？')&&write(key,list.filter((_,j)=>j!==i)))browse(key)
    })
  })
}
$('deck').onclick=$('pages').onclick=()=>browse('deck')
$('library').onclick=$('saves').onclick=()=>browse('library')
$('close').onclick=()=>dialog.close()
$('help').onclick=()=>{
  show('使用说明')
  $('list').textContent='猎枭 Q/E 自动从己方棋子瞄准，右键切换 0/1/2 次反弹，左键发射。钛狐 Q 可选反弹次数，拖动瞄准。霓虹 Q、钢锁 X、夜露 Q 自动反弹一次。地图按二维近似。\n捷风 C、黑梦 C、猎枭 C、钛狐 C、斯凯 Q、盖可 X 点击起点，移动引导，再点一次完成。\n棋子与技能图标可按 10% 调节，默认 50%。缩放只改变显示及点击范围，拖放和推演使用固定站位判定。爆能器和警告可自由放置，安包仍需放在包区。\n星礈 X 先点锚点，再点第二点定向。霓虹 C 从站位拖出双墙。技能按英雄配色。\n不死鸟 C 火墙与海神 Q 狂潮：点击起点后移动鼠标，第二次点击结束。也可按住拖画。按 Esc 或右键取消。内置地图火墙上限 21 米，狂潮上限 60 米。\n编辑器左上角可直接切图。移动工具点选后按 Delete 删除，Esc 取消选择。测距工具拖出直线，安包工具点击金色区域。自定义底图不提供测距、安包与屏障。\n选英雄后按 C / Q / E / X。标有米数的技能按内置地图比例放置，圆形拖动改变落点，直线拖动定向。自定义图和未校准技能用示意。\n按住 Shift 拖动棋子或选朝向工具，视野近似遮挡，不含高低差。\n复制步骤再移动同一棋子。每步设置过渡秒数，最后一步停留。拖动时间轴预览，点击编辑本步返回。\n选地图和视角后开始推演。底图加载失败时可导入本地图片。\n拖动英雄上图，或点击英雄再点地图。右键英雄收藏。\n移动工具优先拖动棋子，按 Alt 可选下方标注。滚轮缩放，中键平移，点击百分比复位。\n复制到下一步后调整站位，播放会跳过空步骤。\nCtrl + Z 撤销，Ctrl + Y 重做。讲解册打开后用方向键翻页。\n本机保存受浏览器容量限制，重要战术请导出 JSON 备份。'
}
window.onkeydown=e=>{
  if(aimingArrow()&&e.key==='Escape'){e.preventDefault();tool('移动');statusText('已取消瞄准');return}
  if(drag?.aim&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&/^[cqex]$/i.test(e.key)){
    useSkill(e.key.toUpperCase());return
  }
  if(e.key==='Escape'&&(drag?.guiding||drag?.anchor||drag?.bolt)){e.preventDefault();cancel();statusText('已取消施放');return}
  if(dialog.open||$('editor').hidden||drag||['SELECT','INPUT'].includes(e.target.tagName)||e.isComposing)return
  if(e.key==='Escape'){pick(null);return}
  if(e.key==='Delete'&&picked&&!e.repeat){e.preventDefault();removePicked();return}
  if(!e.ctrlKey&&!e.altKey&&!e.metaKey&&selected&&/^[cqex]$/i.test(e.key))useSkill(e.key.toUpperCase())
  if(e.ctrlKey&&['z','y'].includes(e.key)){e.preventDefault();$(e.key==='z'?'undo':'redo').click()}
  if(page>=0&&['ArrowLeft','ArrowRight'].includes(e.key))present(page+(e.key==='ArrowLeft'?-1:1))
}
window.onbeforeunload=e=>{if(dirty){e.preventDefault();e.returnValue=''}}
function download(blob,ext){
  if(!blob)return alert('导出失败')
  const a=document.createElement('a')
  a.download=maps[map][1]+'-'+(step+1)+'.'+ext
  a.href=URL.createObjectURL(blob);a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
$('json').onclick=()=>download(new Blob([JSON.stringify(snapshot())],{type:'application/json'}),'json')
$('png').onclick=()=>{
  if(!img?.naturalWidth&&!confirm('底图未就绪，仍要导出标注？'))return
  const c=document.createElement('canvas')
  c.width=c.height=S
  const g=c.getContext('2d')
  g.fillStyle='#141517';g.fillRect(0,0,S,S)
  if(img?.naturalWidth)g.drawImage($('base'),0,0)
  g.drawImage($('ink'),0,0)
  c.toBlob(b=>download(b,'png'))
}
$('load').onclick=()=>$('data').click()
$('data').onchange=async e=>{
  const file=e.target.files[0];e.target.value=''
  if(!file)return
  try{
    if(file.size>24000000)throw Error()
    restore(JSON.parse(await file.text()))
  }catch{alert('请使用本版导出的有效 JSON 文件（最大 24 MB）。')}
}
$('import').onclick=()=>$('image').click()
$('image').onchange=async e=>{
  const file=e.target.files[0];e.target.value=''
  if(!file)return
  try{
    const bitmap=await createImageBitmap(file)
    const c=document.createElement('canvas'),k=Math.min(1,S/Math.max(bitmap.width,bitmap.height))
    c.width=Math.max(1,Math.round(bitmap.width*k));c.height=Math.max(1,Math.round(bitmap.height*k))
    c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height);bitmap.close()
    custom=c.toDataURL('image/webp',.92);dirty=true;fetchMap()
  }catch{alert('无法读取图片')}
}
$('defaultMap').onclick=()=>{
  if(!custom||!confirm('恢复内置地图并保留标注？请复核位置。'))return
  custom='';dirty=true;fetchMap()
}
$('radius').oninput=()=>$('size').textContent=$('radius').value
$('orient').onclick=()=>tool('朝向')
bindEditor();labels();setTeam(0);tool('移动');render();fetchMap()
