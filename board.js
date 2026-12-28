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
const url = i => 'https://media.valorant-api.com/maps/'+maps[i][2]+'/'
const tools = ['移动','站位','路线','画笔','烟雾','范围','文字','橡皮']
const empty = () => Array.from({length:10},()=>[])
let map=0, side=0, step=0, team=0, mode='移动', hero='', frames=empty()
let past=[], future=[], drag=null, raf=0, timer, scale=1, pan=[0,0], custom='', img, dirty=false
const colors=['#ff8569','#58ddbb'], portraits=new Map()
const S=1440, live=$('live'), dialog=document.querySelector('dialog')
for(const id of ['base','ink','live']) $(id).width=$(id).height=S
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
function background() {
  for(const id of ['preview','base']) {
    const c=ctx(id), n=c.canvas.width
    c.clearRect(0,0,n,n)
    c.save()
    c.translate(n/2,n/2)
    if(img?.naturalWidth) {
      if(side)c.rotate(Math.PI)
      const k=n/Math.max(img.naturalWidth,img.naturalHeight)
      const w=k*img.naturalWidth,h=k*img.naturalHeight
      c.drawImage(img,-w/2,-h/2,w,h)
    } else {
      c.fillStyle='#ac9990'
      c.textAlign='center'
      c.font='bold '+n/15+'px system-ui'
      c.fillText(maps[map][1].toUpperCase(),0,0)
      c.font=n/38+'px system-ui'
      c.fillText(img?.complete?'底图不可用 · 可导入本地图片':'加载底图中 · 可先编辑',0,n/15)
    }
    c.restore()
  }
}
function fetchMap() {
  const next=img=new Image()
  next.crossOrigin='anonymous'
  next.onload=next.onerror=()=>{if(next===img)background()}
  next.fetchPriority='high'
  next.src=custom||url(map)+'displayicon.png'
  background()
}
function labels(){
  $('name').textContent=$('mapName').textContent=maps[map][0]
  $('code').textContent=maps[map][1].toUpperCase()
  $('flip').textContent=side?'防守':'进攻'
  $('view').textContent='↑　'+$('flip').textContent+'方视角'
  highlight('maps',map)
  pair('atk','def',side)
}
function choose(i){
  if(drag)cancel()
  if(i!==map){
    if(dirty&&!confirm('切换地图将丢弃未保存的编辑，继续吗？'))return
    map=i; custom=''; frames=empty(); reset(); fetchMap()
  }
  labels()
}
maps.forEach(([name],i)=>{
  const b=button($('maps'),name,()=>choose(i))
  b.style.setProperty('--pic','url('+url(i)+'listviewicon.png)')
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
$('home').onclick=()=>{stop();page=-1;$('editor').hidden=true;$('lobby').hidden=false}
function setTeam(i){
  team=i;pair('red','green',i);$('color').value=colors[i]
}
$('red').onclick=()=>setTeam(0)
$('green').onclick=()=>setTeam(1)
function tool(t,h=''){
  mode=t;hero=h;highlight('tools',tools.indexOf(t))
  statusText(h?'点击地图放置 '+h:t+' · 中键拖动平移，滚轮缩放')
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
let agents=['捷风 雷兹 芮娜 夜露 霓虹 壹决 不死鸟','猎枭 铁臂 斯凯 K/O 盖可 黑梦','布史东 幽影 蝰蛇 星礈 海神 暮蝶','贤者 零 奇乐 钱包 钢锁 维斯'].flatMap((s,i)=>s.split(' ').map(name=>({name,role:i+3})))
function roster(){
  const box=$('agents'), filter=$('role').selectedIndex, fav=read('fav')
  box.replaceChildren()
  for(const {name,role,pic} of agents){
    if(filter===1&&!frames[step].some(o=>o.hero===name)||filter===2&&!fav.includes(name)||filter>2&&role!==filter)continue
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
  if(!box.children.length)box.textContent=filter===2?'右键英雄加入偏爱':'当前步骤尚未放置英雄'
}
$('role').onchange=roster
$('agents').onwheel=e=>{if(e.deltaY){e.preventDefault();$('agents').scrollLeft+=e.deltaY}}
async function loadAgents(){
  try{
    const response=await fetch('https://valorant-api.com/v1/agents?language=zh-CN&isPlayableCharacter=true')
    const {data}=await response.json()
    const roles=[/决斗|Duelist/i,/先锋|Initiator/i,/控场|Controller/i,/哨卫|Sentinel/i]
    const list=data.filter(a=>a.role).map(a=>({name:a.displayName,pic:a.displayIcon,role:roles.findIndex(r=>r.test(a.role.displayName))+3}))
    if(list.length){agents=list;roster();render()}
  }catch{/* 离线时保留内置名单 */}
}

function screen([x,y]){return side?[S-x,S-y]:[x,y]}
function draw(c,o){
  const [x,y]=screen(o.p[0]), [u,v]=screen(o.p.at(-1))
  c.save()
  c.lineCap=c.lineJoin='round'
  c.lineWidth=8
  c.strokeStyle=c.fillStyle=o.color
  c.textAlign='center'; c.textBaseline='middle'
  c.font='bold 34px system-ui'
  c.beginPath()
  if(o.t==='站位'){
    c.arc(x,y,42,0,Math.PI*2); c.fill()
    c.strokeStyle='#171719';c.lineWidth=4;c.stroke()
    const src=o.hero&&agents.find(a=>a.name===o.hero)?.pic
    if(src&&!portraits.has(src)){
      const pic=new Image()
      pic.crossOrigin='anonymous'
      pic.onload=render
      portraits.set(src,pic);pic.src=src
    }
    const pic=portraits.get(src)
    if(pic?.naturalWidth){
      c.beginPath();c.arc(x,y,34,0,Math.PI*2);c.clip()
      c.fillStyle='#282831';c.fill();c.drawImage(pic,x-34,y-34,68,68)
    }else{
      c.fillStyle='#151515';c.fillText(o.hero||'●',x,y,76)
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
  const c=ctx('ink')
  c.clearRect(0,0,S,S)
  frames[step].forEach((o,i)=>{if(i!==drag?.index)draw(c,o)})
  highlight('steps',step)
  Array.from($('steps').children).forEach((b,i)=>b.classList.toggle('filled',!!frames[i].length))
  $('undo').disabled=!past.length
  $('redo').disabled=!future.length
  $('copy').disabled=step===9
}
function commit(next){
  if(drag)cancel()
  page=-1
  past.push({step,frames})
  if(past.length>80)past.shift()
  frames=frames.slice(); frames[step]=next
  future=[];dirty=true;render();roster()
}
function travel(from,to){
  if(drag)cancel()
  stop()
  if(!from.length)return
  to.push({step,frames})
  const last=from.pop()
  frames=last.frames;step=last.step;dirty=true;render();roster()
}
$('undo').onclick=()=>travel(past,future)
$('redo').onclick=()=>travel(future,past)
$('clear').onclick=()=>{stop();commit([])}
function stop(){
  clearInterval(timer);timer=null;$('play').textContent='▶ 播放'
  live.style.pointerEvents=''
}
function go(i){if(drag)cancel();step=i;render();roster()}
frames.forEach((_,i)=>button($('steps'),i+1,()=>{stop();go(i)}))
$('copy').onclick=()=>{
  stop()
  if(frames[step+1].length&&!confirm('覆盖下一步？'))return
  step++;commit(frames[step-1])
}
$('play').onclick=()=>{
  if(timer)return stop()
  const order=frames.map((a,i)=>a.length?i:-1).filter(i=>i>=0)
  if(!order.length)return statusText('请先添加站位或标注')
  $('play').textContent='Ⅱ 暂停'
  live.style.pointerEvents='none'
  go(order.shift())
  timer=setInterval(()=>order.length?go(order.shift()):stop(),1500)
}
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
  return screen([(e.clientX-r.left)*S/r.width,(e.clientY-r.top)*S/r.height])
}
function hit([x,y]){
  return frames[step].findLastIndex(o=>{
    const [a,b]=o.p[0],[u,v]=o.p.at(-1)
    if(o.t==='文字')return Math.abs(x-a)<Math.min(310,o.text.length*18)&&Math.abs(y-b)<32
    if(['范围','烟雾'].includes(o.t))return Math.hypot(x-a,y-b)<(Math.hypot(u-a,v-b)||78)+10
    if(o.t==='站位')return Math.hypot(x-a,y-b)<46
    return o.p.some(([m,n],i)=>{
      const [j,k]=o.p[i+1]||[m,n], dx=j-m,dy=k-n
      const t=Math.max(0,Math.min(1,((x-m)*dx+(y-n)*dy)/(dx*dx+dy*dy||1)))
      return Math.hypot(x-m-t*dx,y-n-t*dy)<24
    })
  })
}
function preview(){
  raf=0
  const c=ctx('live')
  c.clearRect(0,0,S,S)
  if(drag?.obj)draw(c,drag.obj)
}
live.onpointerdown=e=>{
  if(drag||e.button>1)return
  const p=pos(e), index=hit(p)
  if(e.button===1||mode==='移动'&&index<0){
    drag={pan:[e.clientX-pan[0],e.clientY-pan[1]]}
  }else if(mode==='橡皮'){
    if(index>=0)commit(frames[step].filter((_,i)=>i!==index))
    return
  }else if(mode==='移动'){
    drag={index,start:p,obj:frames[step][index]}
    render()
  }else{
    const obj={t:mode,p:[p],color:mode==='站位'?colors[team]:$('color').value,hero}
    if(mode==='文字'){
      obj.text=prompt('输入战术说明')?.trim().slice(0,80)
      if(obj.text)commit([...frames[step],obj])
      return
    }
    drag={obj}
  }
  drag.id=e.pointerId
  live.setPointerCapture(e.pointerId)
  preview()
}
live.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return
  if(drag.pan){
    pan=[e.clientX-drag.pan[0],e.clientY-drag.pan[1]]
    zoom(scale);return
  }
  const p=pos(e), o=drag.obj
  if(drag.start){
    const orig=frames[step][drag.index]
    drag.obj={...orig,p:orig.p.map(([x,y])=>[x+p[0]-drag.start[0],y+p[1]-drag.start[1]])}
  }else if(o.t==='画笔'){
    const [x,y]=o.p.at(-1)
    if(Math.hypot(x-p[0],y-p[1])>3)o.p.push(p)
  }else if(o.t==='站位')o.p=[p]
  else o.p[1]=p
  if(!raf)raf=requestAnimationFrame(preview)
}
function cancel(){
  drag=null;cancelAnimationFrame(raf);preview();render()
}
live.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return
  live.onpointermove(e)
  const {obj,index}=drag
  cancel()
  if(!obj)return
  const a=frames[step].slice()
  a[index??a.length]=obj
  commit(a)
}
live.onlostpointercapture=()=>{if(drag)cancel()}
live.ondragover=e=>e.preventDefault()
live.ondrop=e=>{
  e.preventDefault()
  const name=e.dataTransfer.getData('text/plain')
  if(agents.some(a=>a.name===name))commit([...frames[step],{t:'站位',hero:name,color:colors[team],p:[pos(e)]}])
}

function reset(){
  page=-1
  stop();past=[];future=[];step=0;dirty=false;zoom(1);cancel()
}
const snapshot=()=>({version:1,map,side,step,custom,frames})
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
  let count=0
  for(const a of d.frames){
    if(!Array.isArray(a)||a.length>2000)throw Error()
    for(const o of a){
      if(!tools.slice(1,-1).includes(o.t)||!/^#[0-9a-f]{6}$/i.test(o.color)||
        typeof o.hero!=='string'||o.hero.length>80||o.t==='文字'&&(typeof o.text!=='string'||o.text.length>80)||
        !Array.isArray(o.p)||!o.p.length||(count+=o.p.length)>200000||
        !o.p.every(p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<100000)))throw Error()
    }
  }
  if(dirty&&!confirm('放弃当前未保存的修改？'))return false
  reset()
  ;({map,side,step,custom,frames}=d)
  setTeam(side);fetchMap();openEditor();tool('移动');dialog.close()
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
  $('list').textContent='选地图和视角后开始推演。底图加载失败时可导入本地图片。\n拖动英雄上图，或点击英雄再点地图。右键英雄收藏。\n移动工具可拖动标注。滚轮缩放，中键平移，点击百分比复位。\n复制到下一步后调整站位，播放会跳过空步骤。\nCtrl + Z 撤销，Ctrl + Y 重做。讲解册打开后用方向键翻页。\n本机保存受浏览器容量限制，重要战术请导出 JSON 备份。'
}
window.onkeydown=e=>{
  if(dialog.open||$('editor').hidden||drag||e.target.tagName==='SELECT')return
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
labels();setTeam(0);tool('移动');render();fetchMap();loadAgents()
