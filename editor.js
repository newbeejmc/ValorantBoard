// Radar coordinates in the same raw 1440-unit frame as the saved objects.
// Community measurements and approximate doorway spans. See README for provenance.
const buyLines={
  Ascent:[[0,813,331,813,432],[0,920,520,989,520],[0,730,911,768,911],[0,696,1069,696,1104],[1,648,189,648,235],[1,619,464,619,492],[1,532,675,532,744],[1,532,926,532,963]],
  Breeze:[[0,322,761,384,761],[0,651,913,727,913],[0,893,914,930,914],[0,313,912,313,966],[1,664,286,664,314],[1,528,385,528,453],[1,175,598,231,598],[1,969,628,969,684],[1,1129,771,1329,771]],
  Fracture:[[0,881,126,881,226],[0,490,1162,490,1216],[1,210,513,210,551],[1,1097,519,1167,519],[1,309,663,361,663],[1,968,769,968,842],[1,162,892,224,892],[1,851,900,851,940],[1,1148,975,1239,975]],
  Haven:[[0,1014,494,1014,610],[0,994,621,994,665],[0,1028,816,1028,865],[0,988,1103,1031,1103],[1,734,167,734,218],[1,666,357,707,357],[1,679,710,679,752],[1,719,849,719,967],[1,737,1186,737,1241]],
  Lotus:[[0,920,963,962,963],[0,567,1030,567,1215],[0,700,1035,768,1035],[1,1255,623,1255,732],[1,1026,636,1111,636],[1,947,642,947,662],[1,604,733,653,733],[1,310,748,310,809]],
  Pearl:[[0,1007,903,1128,903],[0,532,966,616,966],[0,938,1018,938,1080],[0,336,1142,474,1142],[1,1161,604,1223,604],[1,673,669,673,759],[1,63,675,171,675],[1,951,700,1043,700]],
  Split:[[0,824,161,824,238],[0,852,605,895,605],[0,852,964,941,964],[0,893,1072,893,1205],[1,604,281,604,329],[1,604,453,604,555],[1,633,727,633,760],[1,666,920,710,920],[1,644,1287,644,1350]],
  Summit:[[0,340,843,412,843],[0,965,960,1049,960],[0,870,1031,910,1031],[1,662,499,725,499],[1,888,604,932,604],[1,552,614,552,656],[1,142,632,207,632],[1,1095,713,1203,713]],
  Sunset:[[0,938,810,938,854],[0,607,855,607,944],[0,1079,855,1079,944],[1,685,498,752,498],[1,1305,578,1347,578],[1,521,631,521,673],[1,966,653,1034,653],[1,123,829,188,829]],
  Bind:[[1,187,583,410,583],[1,410,533,511,533],[1,799,590,1044,590],[1,1051,590,1282,590],[0,223,878,468,878],[0,526,817,597,817],[0,728,817,775,817],[0,943,878,1274,878]],
  Abyss:[[1,814,7,814,238],[1,670,475,670,828],[1,814,936,814,1426],[0,986,50,986,439],[0,929,497,929,857],[0,986,994,986,1354]],
  Icebox:[[1,785,94,785,324],[1,785,497,785,778],[1,785,922,785,1318],[0,554,259,554,374],[0,554,454,554,691],[0,554,785,554,1318]],
  Corrode:[[0,947,356,947,483],[0,910,678,910,764],[0,876,958,876,1045],[1,760,245,760,311],[1,700,393,700,483],[1,638,690,638,753],[1,740,958,740,1045]]
}
let picked=null
const heroPercent=()=>Number($('heroSize').value)||50
const heroRadius=()=>24*heroPercent()/100
const markerTools=['爆能器','警告']
const radarKey=()=>maps[map][1].toLowerCase()
function zoneAt([x,y]){
  if(custom||x<0||x>=S||y<0||y>=S)return ''
  const row=art.zones[radarKey()][Math.floor(y*1024/S)]
  if(!row)return ''
  const px=x*1024/S
  for(let i=0;i<row.length;i+=2){
    if(px<row[i]||px>=row[i+1])continue
    let best='',dist=Infinity
    for(const [label,u,v] of geo().points){
      if(!/^[ABC]$/.test(label))continue
      const d=(u-x)**2+(v-y)**2
      if(d<dist){best=label;dist=d}
    }
    return best
  }
  return ''
}
function drawLayers(c){
  if(custom)return
  if($('plants').checked||mode==='安包'){
    c.save()
    c.scale(S/1024,S/1024)
    c.fillStyle='#ffd15c99'
    for(const [y,row] of Object.entries(art.zones[radarKey()])){
      for(let i=0;i<row.length;i+=2)c.fillRect(row[i],Number(y),row[i+1]-row[i],1)
    }
    c.restore()
  }
  if(!$('barriers').checked)return
  c.save()
  c.lineCap='butt'
  for(const [sideId,x,y,u,v] of buyLines[maps[map][1]]){
    // Restrict estimated spans to corridors, excluding transparent map space.
    const steps=Math.ceil(Math.hypot(u-x,v-y)/2)
    c.beginPath()
    let active=false
    for(let i=0;i<=steps;i++){
      const a=x+(u-x)*i/steps,b=y+(v-y)*i/steps
      const pass=!mask?.[(b>>1)*720+(a>>1)]
      if(pass&&active)c.lineTo(a,b)
      else if(pass)c.moveTo(a,b)
      active=pass
    }
    c.lineWidth=17;c.strokeStyle='#121721cc';c.stroke()
    c.lineWidth=10;c.strokeStyle=colors[sideId];c.stroke()
  }
  c.restore()
}
function layerControls(){
  for(const id of ['plants','barriers'])$(id).disabled=!!custom
  $('legend').hidden=!!custom||!$('barriers').checked
  $('precision').textContent=['Bind','Icebox','Abyss','Corrode'].includes(maps[map][1])?'估算':'社区测量'
  for(const [i,name] of tools.entries()){
    if(name==='测距'||name==='安包')$('tools').children[i].disabled=!!custom
  }
  if(custom&&['测距','安包'].includes(mode))tool('移动')
  background()
}
function metres(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1])/geo().ppm}
function drawRuler(c,o,x,y,u,v){
  c.strokeStyle='#ffdc80';c.lineWidth=4
  c.setLineDash([12,8]);c.moveTo(x,y);c.lineTo(u,v);c.stroke();c.setLineDash([])
  for(const [a,b] of [[x,y],[u,v]]){
    c.beginPath();c.arc(a,b,7,0,Math.PI*2);c.fillStyle='#ffdc80';c.fill()
  }
  c.font='bold 30px system-ui'
  const label=metres(o.p[0],o.p[1]||o.p[0]).toFixed(1)+' m'
  const center=Math.max(78,Math.min(S-78,(x+u)/2)),top=Math.max(25,(y+v)/2-30)
  c.fillStyle='#10141bec';c.fillRect(center-76,top-22,152,44)
  c.fillStyle='#ffdc80';c.fillText(label,center,top,142)
}
function drawMarker(c,type,x,y){
  c.save();c.translate(x,y)
  const warning=type==='警告'
  c.scale(1.15,warning?1.15:-1.15)
  c.beginPath();c.moveTo(0,-15);c.lineTo(16,13);c.lineTo(-16,13);c.closePath()
  c.fillStyle=warning?'#ffcc56':'#f5f7fa'
  c.strokeStyle='#101319';c.lineWidth=3;c.stroke();c.fill()
  c.fillStyle='#101319'
  if(warning){
    c.fillRect(-1.8,-5,3.6,10);c.fillRect(-1.8,7,3.6,3)
  }else{
    c.beginPath()
    for(const [a,b] of [[0,-10],[12,10],[6,10],[8,4],[0,-3],[-8,4],[-6,10],[-12,10]])c.lineTo(a,b)
    c.closePath();c.fill()
    c.fillRect(-1.6,0,3.2,7)
  }
  c.restore()
}
function drawSpike(c,x,y){
  c.save();c.translate(x,y);c.rotate(Math.PI/4)
  c.fillStyle='#ffda76';c.fillRect(-15,-15,30,30)
  c.strokeStyle='#15171a';c.lineWidth=4;c.strokeRect(-15,-15,30,30)
  c.rotate(-Math.PI/4);c.fillStyle='#131619';c.font='bold 22px system-ui'
  c.fillText('S',0,0);c.restore()
}
function plantHint(p){
  const site=zoneAt(p)
  statusText(site?site+' 点 · 可标记安包位置':'不在安包区内，请选择金色区域')
  return site
}
function pick(o){
  picked=o
  $('remove').disabled=!o
  const c=ctx('selection')
  c.clearRect(0,0,S,S)
  if(!o)return
  const [x,y]=screen(o.p[0])
  const r=['站位','技能'].includes(o.t)?heroRadius()+6:markerTools.includes(o.t)?24:32
  c.save();c.strokeStyle='#fff';c.lineWidth=4;c.setLineDash([9,5])
  c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.stroke();c.restore()
}
function removePicked(){
  if(!picked||drag||playhead!==null||!frames[step].includes(picked))return
  const next=frames[step].filter(o=>o!==picked)
  pick(null);commit(next);statusText('已删除选中对象 · Ctrl + Z 撤销')
}
function bindEditor(){
  for(const [i,[name]] of maps.entries()){
    const option=document.createElement('option')
    option.value=String(i);option.textContent=name
    $('mapName').append(option)
  }
  $('mapName').onchange=()=>choose(Number($('mapName').value))
  $('plants').onchange=$('barriers').onchange=layerControls
  $('heroSize').oninput=()=>{
    $('heroScale').textContent=heroPercent()+'%'
    // Icon scaling changes only presentation; keep positions, history, and geometry caches.
    render()
    if(drag?.obj){cancelAnimationFrame(raf);preview()}
  }
  $('spikeMark').onclick=()=>tool('爆能器')
  $('warnMark').onclick=()=>tool('警告')
  $('remove').onclick=removePicked
}
