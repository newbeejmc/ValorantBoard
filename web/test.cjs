// Run with node test.cjs. Simulates the DOM without making network requests.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict')
const html = fs.readFileSync('index.html','utf8')
const noop=()=>{}
function element(){
  const el={children:[],style:{setProperty:noop},classList:{toggle:noop},selectedIndex:0,
    append(b){this.children.push(b)},replaceChildren(){this.children=[]},
    getBoundingClientRect:()=>({width:720,height:720,left:0,top:0}),
    setPointerCapture:noop,close:noop,showModal:noop}
  const c=new Proxy({canvas:el,getImageData:()=>({data:new Uint8Array(720*720*4).fill(255)})},{get:(o,k)=>o[k]??noop})
  el.getContext=()=>c
  return el
}
const elements=Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],element()]))
const storage=new Map()
let requests=0
const sandbox={
  assert,window:{},document:{createElement:element,getElementById:id=>elements[id],querySelector:element,createElement:element},
  Image:class {set src(value){assert.ok(value.startsWith('data:image/png;base64,'));this.naturalWidth=this.naturalHeight=1024;this.onload?.()}},fetch:()=>assert.fail('network access'),clearInterval:noop,confirm:()=>true,
  localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
  requestAnimationFrame:()=>++requests,cancelAnimationFrame:noop
}
sandbox.getRequests=()=>requests
sandbox.noop=noop
sandbox.radarPixels=require('./radar.cjs').pixels
sandbox.fs=fs
sandbox.performance=performance
sandbox.console=console
vm.runInNewContext(['art.js','../miniprogram/shared/core.js','bounds.js','tactics.js','editor.js','board.js','benchmark.js'].map(file=>fs.readFileSync(file,'utf8')).join('\n')+`
$('sight').checked=true
$('movement').checked=true
assert.equal(heroRadius(),12)
assert.equal($('maps').children.length,14)
assert.equal($('steps').children.length,10)
choose(12);$('start').onclick()
const event=(x,y)=>({clientX:x,clientY:y,button:0,pointerId:1})
tool('站位','先锋')
live.onpointerdown(event(60,90));live.onpointerup(event(60,90))
assert.equal(frames[0][0].p[0][0],120)
$('copy').onclick()
tool('移动')
live.onpointerdown(event(60,90));live.onpointerup(event(70,110))
assert.equal(frames[0][0].p[0][0],120)
assert.equal(frames[1][0].p[0][0],140)
$('undo').onclick();assert.equal(frames[1][0].p[0][0],120)
$('redo').onclick();assert.equal(frames[1][0].p[0][0],140)
flip(1);assert.equal(pos(event(650,610))[0],140)
tool('路线');live.onpointerdown(event(60,90))
for(let i=0;i<500;i++)live.onpointermove(event(i,90))
live.onpointerup(event(500,90))
assert.equal(frames[1][1].p[1][0],440)
assert.equal(raf,0);assert.equal(getRequests(),3)
const data=JSON.parse(JSON.stringify(snapshot()))
$('clear').onclick();assert.equal(frames[1].length,0)
restore(data);assert.equal(frames[1].length,2)
assert.throws(()=>restore({...data,map:13}))
assert.throws(()=>restore({...data,custom:'https://example.org'}))
assert.equal(frames[1].length,2)
assert.equal(agents.length,30)
assert.equal(Object.values(geography).flatMap(m=>m.points).length,300)
$('labels').selectedIndex=1
for(const a of agents){
  assert.ok(a.pic.startsWith('data:image/png;base64,iVBOR'))
  assert.equal(Object.keys(a.skills).join(''),'CQEX')
}
for(let i=0;i<maps.length;i++){
  assert.ok(mapFile(i).startsWith('data:image/png;base64,iVBOR'))
  choose(i)
  for(const s of [0,1]){
    flip(s)
    const [x,y]=screen([140,360])
    assert.equal(pos(event(x/2,y/2)).join(','),'140,360')
    const spawn=geo().points.find(p=>p[0]==='攻方')
    assert.equal(screen(spawn.slice(1))[1]>720,!s)
  }
}
choose(0);flip(0)
const sovaAt=(x,y,color=colors[team])=>({t:'站位',hero:'猎枭',color,p:[[x,y]],id:newId()})
frames[0].push(sovaAt(720,720))
for(const a of agents){
  tool('站位',a.name)
  for(const k of 'CQEX'){
    useSkill(k)
    live.onpointerdown(event(60,60));live.onpointerup(event(140,140))
    assert.equal(frames[0].at(-1).key,k)
    assert.equal(frames[0].at(-1).hero,a.name)
    assert.equal(frames[0].at(-1).color,a.color)
    assert.ok(a.skills[k][2])
  }
}
frames[0].shift()
assert.equal(frames[0].length,120)
restore(JSON.parse(JSON.stringify(snapshot())))
assert.equal(frames[0].length,120)
const broken=JSON.parse(JSON.stringify(snapshot()))
broken.frames[0][0].key='Z'
assert.throws(()=>restore(broken))
// Verify the map scale, orientation gestures, sight blockers and timeline.
assert.equal(Object.keys(specs).length,68)
assert.equal(Object.values(specs).filter(s=>s.r).length,52)
assert.equal(frames[0].filter(o=>metric(o)).length,68)
assert.equal(lookup('炼狱','E').r,4.15)
assert.equal(lookup('奇乐','X').r,32.5)
assert.equal(lookup('猎枭','Q').inner,1.5)
assert.equal(lookup('铁臂','X').width,18)
const bass=frames[0].find(o=>o.hero==='迷核'&&o.key==='X')
assert.equal(skillMeta(bass)[1],'扇')
assert.equal(metric(bass).sector,60)
assert.equal(metric({...bass,metric:false}).reach,40)
const wave={...bass,p:[[700,700],[720,700]]}
for(let i=0;i<maps.length;i++){
  map=i
  const r=40*geo().ppm
  const inside=(angle,d)=>inMetric(wave,metric(wave),700+d*Math.cos(angle),700+d*Math.sin(angle))
  assert.ok(inside(0,r)&&inside(Math.PI/6,r)&&inside(-Math.PI/6,r))
  assert.ok(!inside(0,r+1)&&!inside(.53,r/2)&&!inside(Math.PI,r/2))
  for(const view of [0,1]){
    side=view
    const arcs=[]
    const c=ctx('ink')
    c.arc=(...args)=>arcs.push(args)
    draw(c,wave)
    assert.ok(arcs.some(a=>a[2]===r&&Math.abs(a[4]-a[3]-Math.PI/3)<1e-7))
    c.arc=noop
    const [x,y]=screen(wave.p[0]),[u,v]=screen(wave.p[1])
    const g=sectorGeometry(metric(wave),x,y,u,v)
    assert.ok(Math.abs(Math.cos(g.axis)-(u-x)/20)<1e-7)
  }
}
map=0;side=0
custom='sample'
assert.ok(inMetric(wave,metric(wave),719,700))
assert.ok(!inMetric(wave,metric(wave),721,700))
custom=''
console.log('PASS: Bassquake 40 m / 60 degrees, all maps, both sides, legacy saves, custom image')
const solid=lookup('铁臂','E')
assert.equal(stripSize(solid,9999)[1],56*geo().ppm)
assert.equal(stripSize(solid,1)[1],8*geo().ppm)
custom='data:image/png;base64,abc'
assert.equal(lookup('炼狱','E'),null)
custom=''
frames=empty();reset()
tool('站位','捷风')
live.onpointerdown(event(100,100));live.onpointerup(event(100,100))
live.onpointerdown({...event(100,100),shiftKey:true});live.onpointerup(event(180,100))
assert.equal(frames[0][0].angle,0)
useSkill('C')
live.onpointerdown(event(50,50));live.onpointerup(event(90,90))
assert.equal(frames[0][1].p.length,2)
assert.ok(pathHit(frames[0][1],180+3.35*geo().ppm,180))
assert.ok(!pathHit(frames[0][1],180+5*geo().ppm,180))
assert.equal(ray(100,100,0,500,[[250,100,40]]),110)
mask[50*720+90]=1
assert.ok(ray(100,100,0,500,[])<=82)
mask=null
$('duration').value=2;$('duration').onchange()
$('undo').onclick();assert.equal(lengths[0],1.5)
$('redo').onclick();assert.equal(lengths[0],2)
$('copy').onclick()
tool('移动')
live.onpointerdown(event(100,100));live.onpointerup(event(300,100))
assert.equal(frames[0][0].id,frames[1][0].id)
assert.equal(sample(1).objects.find(o=>o.t==='站位').p[0][0],400)
assert.equal(frames[0][0].p[0][0],200)
assert.equal(sample(2.49).objects.length,2)
assert.equal(sample(2.5).objects.length,1)
const actor=frames[0][0]
{
  const saved=frames,savedStep=step
  const end=frames[1][0]
  frames=empty();frames[0]=[actor];frames[3]=[end];step=0
  assert.deepEqual(movementPairs(),[[actor,end,false]])
  const ink=ctx('ink'),arcs=[]
  ink.arc=(...args)=>arcs.push(args.slice(0,3))
  seek(1)
  assert.ok(arcs.some(([x,y,r])=>x===screen(end.p[0])[0]&&y===screen(end.p[0])[1]&&r===13))
  arcs.length=0
  $('movement').checked=false;$('movement').onchange()
  assert.ok(!arcs.some(([, ,r])=>r===13))
  ink.arc=noop;$('movement').checked=true;stop()
  step=3
  assert.deepEqual(movementPairs(),[[actor,end,true]])
  frames[3]=[{...end,id:'replacement'}]
  assert.equal(movementPairs().length,0)
  frames[3]=[actor]
  assert.equal(movementPairs().length,0)
  frames[0]=[{...actor,id:undefined}];frames[3]=[{...end,id:undefined}]
  assert.equal(movementPairs().length,1)
  frames=saved;step=savedStep;render()
}
assert.ok(Math.abs(interpolate({...actor,angle:6.2},{...actor,angle:.1},.5).angle-2*Math.PI)<.01)
const roundtrip=JSON.parse(JSON.stringify(snapshot()))
restore(roundtrip)
assert.equal(timeline().total,3.5)
assert.equal(frames[0][0].angle,0)
assert.throws(()=>restore({...roundtrip,lengths:[-1]}))
$('play').onclick();advance(clock+1000)
assert.ok(Math.abs(playhead-1)<.001)
$('play').onclick();assert.equal(timer,null)
$('scrub').value='2.25';$('scrub').oninput()
assert.equal(step,1)
$('rate').value=2
$('play').onclick();advance(clock+1000);assert.equal(playhead,3.5)
$('loop').checked=true
$('play').onclick();advance(clock+2000);assert.equal(playhead,0)
$('edit').onclick();assert.equal(playhead,null)
assert.equal(live.style.pointerEvents,'')
delete roundtrip.lengths
for(const frame of roundtrip.frames)for(const item of frame){delete item.id;delete item.angle;delete item.metric}
restore(roundtrip)
assert.equal(timeline().total,3)
assert.equal(sample(.75).objects.find(o=>o.t==='站位').p[0][0],400)
frames[step]=[{t:'路线',p:[[100,100],[300,300]]}]
assert.equal(hit([190,190]),0)
assert.equal(hit([290,120]),-1)

// Editor actions, including real plant masks generated from all bundled PNGs.
assert.equal($('mapName').children.length,13)
$('barriers').checked=true;$('plants').checked=true
let siteCount=0
for(let i=0;i<maps.length;i++){
  choose(i)
  const sites=new Map()
  for(const [y,row] of Object.entries(art.zones[radarKey()])){
    for(let j=0;j<row.length;j+=2){
      const p=[(row[j]+.5)*S/1024,(Number(y)+.5)*S/1024]
      sites.set(zoneAt(p),p)
    }
  }
  const expected=geo().points.filter(a=>/^[ABC]$/.test(a[0])).map(a=>a[0]).sort()
  assert.equal([...sites.keys()].sort().join(),expected.join())
  siteCount+=sites.size
  assert.equal(zoneAt([0,0]),'')
  assert.equal(new Set(buyLines[maps[i][1]].map(a=>a[0])).size,2)
  for(const view of [0,1]){
    flip(view)
    for(const [name,p] of sites){
      const [x,y]=screen(p)
      assert.equal(zoneAt(pos(event(x/2,y/2))),name)
    }
    assert.ok(Math.abs(metres(screen([0,0]),screen([geo().ppm*10,0]))-10)<.0001)
  }
}
assert.equal(siteCount,28)
choose(0);flip(0)
tool('安包')
live.onpointerdown(event(0,0));assert.equal(drag,null)
const rowY=Object.keys(art.zones.bind)[20],rowX=art.zones.bind[rowY][0]
const plant=event((rowX+.5)*720/1024,(Number(rowY)+.5)*720/1024)
live.onpointerdown(plant);live.onpointerup(plant)
assert.equal(frames[0][0].t,'安包')
tool('测距')
live.onpointerdown(event(100,100));live.onpointerup(event(200,100))
assert.equal(picked.t,'测距')
assert.equal(metres(...picked.p).toFixed(1),'23.5')
restore(JSON.parse(JSON.stringify(snapshot())))
tool('移动')
live.onpointerdown(event(150,100));live.onpointerup(event(150,100))
assert.equal(picked.t,'测距')
const del={key:'Delete',target:{tagName:'CANVAS'},preventDefault:noop}
window.onkeydown({...del,target:{tagName:'INPUT'}});assert.equal(frames[0].length,2)
window.onkeydown(del);assert.equal(frames[0].length,1)
$('undo').onclick();assert.equal(frames[0].length,2)
$('redo').onclick();assert.equal(frames[0].length,1)
$('copy').onclick();$('play').onclick()
const accept=confirm
confirm=()=>false
$('mapName').value='1';$('mapName').onchange()
assert.equal(map,0);assert.equal($('mapName').value,'0');assert.equal(frames[1].length,1)
confirm=accept
$('mapName').value='1';$('mapName').onchange()
assert.equal(map,1);assert.equal(step,0);assert.equal(playhead,null)
assert.equal(frames.flat().length,0);assert.equal(past.length+future.length,0)
$('undo').onclick();assert.equal(frames.flat().length,0)
$('heroSize').value='80';$('heroSize').oninput();assert.equal(heroRadius(),19.2)
custom='data:image/png;base64,abc';layerControls()
assert.equal(zoneAt([420,450]),'');assert.ok($('barriers').disabled)
custom='';layerControls()
console.log('PASS: 28 sites, barrier teams, map reset/cancel, selection, Delete, ruler, marker size')


// Exercise the boundary logic with a corridor, a cutout and all real radar files.
$('heroSize').value='50'
const pixels=new Uint8Array(720*720*4).fill(255)
for(let y=0;y<145;y++)for(let x=140;x<155;x++)pixels[4*(720*y+x)+3]=0
setBounds(pixels)
assert.ok(!legalPoint([275,200])&&!legalPoint([298,200]))
assert.ok(legalPoint([240,200]))
assert.ok(!legalPoint([-2,80])&&!legalPoint([1440,0]))
map=0;side=0;frames=empty();reset()
tool('站位','捷风')
live.onpointerdown(event(149,100))
assert.equal(drag.obj.p[0][0],298)
live.onpointerup(event(149,100))
assert.ok(legalPoint(frames[0][0].p[0])&&frames[0][0].p[0][0]>310)
$('undo').onclick()
live.ondrop({...event(-20,10),preventDefault:noop,dataTransfer:{getData:()=>'捷风'}})
assert.ok(legalPoint(frames[0][0].p[0]))
$('undo').onclick()
tool('站位','捷风')
live.onpointerdown(event(100,100));live.onpointerup(event(100,100))
tool('移动')
live.onpointerdown(event(100,100));live.onpointermove(event(210,100))
assert.equal(drag.obj.p[0][0],420)
live.onpointermove(event(149,100));preview()
assert.equal(drag.obj.p[0][0],298)
live.onpointerup(event(210,100))
assert.equal(frames[0][0].p[0][0],420)
live.onpointerdown(event(210,100));live.onpointerup(event(141,100))
assert.ok(legalPoint(frames[0][0].p[0])&&frames[0][0].p[0][0]<280)
$('undo').onclick()
assert.equal(frames[0][0].p[0][0],420)
$('redo').onclick()
$('heroSize').value='90';$('heroSize').oninput()
assert.ok(legalPoint(frames[0][0].p[0]))
$('undo').onclick();assert.ok(legalPoint(frames[0][0].p[0]))
const left={...frames[0][0],p:[[200,200]]},right={...left,p:[[400,200]]}
assert.ok(routeBetween(left,right).length>2)
for(let i=0;i<=100;i++)assert.ok(legalPoint(interpolate(left,right,i/100).p[0]))
frames[0]=[{...left,p:[[-500,1800]]}]
constrainFrames()
assert.ok(legalPoint(frames[0][0].p[0]))
$('heroSize').value='50';$('heroSize').oninput()

// Resizing is presentation-only. Place a hero near the map edge in two steps,
// with a real history and a selected object, then exercise every slider value.
frames=empty();reset();setBounds(pixels)
tool('站位','捷风')
live.onpointerdown(event(12,100));live.onpointerup(event(12,100))
$('copy').onclick();tool('移动')
live.onpointerdown(event(12,100));live.onpointerup(event(12,200))
assert.equal(frames[0][0].p[0].join(','),'24,200')
assert.equal(frames[1][0].p[0].join(','),'24,400')
$('undo').onclick();$('redo').onclick()
// Leave a redo entry so a resize cannot incorrectly clear it.
commit(frames[step].slice());$('undo').onclick()
assert.ok(past.length&&future.length)
pick(frames[1][0]);dirty=false
const resizeSnapshot=JSON.stringify(snapshot()),resizeFrames=frames
const resizeHistory=JSON.stringify([past,future]),resizeSelection=picked
const resizeRoute=routeBetween(frames[0][0],frames[1][0])
assert.ok(resizeRoute.length>=2)
const resizeSizes=[180,50,...Array.from({length:15},(_,i)=>40+i*10),50]
for(const pct of resizeSizes){
  $('heroSize').value=String(pct);$('heroSize').oninput()
  assert.equal(JSON.stringify(snapshot()),resizeSnapshot,'resize must not change exported data')
  assert.equal(frames,resizeFrames,'resize must not replace frames')
  assert.equal(JSON.stringify([past,future]),resizeHistory)
  assert.equal(dirty,false,'resize must not mark a saved tactic dirty')
  assert.equal(picked,resizeSelection)
  assert.ok(frames.slice(0,2).every(f=>legalPoint(f[0].p[0])))
  assert.equal(routeBetween(frames[0][0],frames[1][0]),resizeRoute)
  const arcs=[],c=ctx('ink')
  c.arc=(...args)=>arcs.push(args)
  draw(c,picked)
  c.arc=noop
  assert.ok(arcs.some(a=>a[2]===heroRadius()),'near-edge hero must remain visible at '+pct+'%')
}
assert.ok(restore(JSON.parse(resizeSnapshot)))
assert.equal(JSON.stringify(snapshot()),resizeSnapshot)
$('undo').onclick();assert.equal(JSON.stringify(snapshot()),resizeSnapshot)
// A slider update must also leave an in-progress drag as an uncommitted preview.
tool('移动');live.onpointerdown(event(12,200));live.onpointermove(event(24,220))
const resizeDrag=drag,resizeDraft=JSON.stringify(drag.obj)
$('heroSize').value='180';$('heroSize').oninput()
assert.equal(drag,resizeDrag)
assert.equal(JSON.stringify(drag.obj),resizeDraft)
assert.equal(JSON.stringify(snapshot()),resizeSnapshot)
live.onpointercancel();assert.equal(drag,null)
assert.equal(JSON.stringify(snapshot()),resizeSnapshot)

// The placement footprint must be independent of icon size. All three entry
// points (click placement, roster drop, moving an existing hero) still snap.
let referencePlacement
for(const pct of [40,50,180]){
  frames=empty();reset();setBounds(pixels)
  $('heroSize').value=String(pct);$('heroSize').oninput()
  tool('站位','捷风')
  live.onpointerdown(event(149,100));live.onpointerup(event(149,100))
  const placed=frames[0][0].p[0]
  assert.ok(legalPoint(placed)&&placed[0]>310)
  live.ondrop({...event(-20,10),preventDefault:noop,dataTransfer:{getData:()=>'捷风'}})
  const dropped=frames[0][1].p[0]
  assert.ok(legalPoint(dropped))
  tool('移动')
  const [x,y]=screen(placed)
  live.onpointerdown(event(x/2,y/2));live.onpointermove(event(141,100))
  assert.ok(drag?.obj)
  assert.equal(drag.obj.p[0].join(','),'282,200','preview remains unrestricted')
  live.onpointerup(event(141,100))
  const moved=frames[0][0].p[0]
  assert.ok(legalPoint(moved)&&moved[0]<280)
  const placementResult=JSON.stringify([placed,dropped,moved])
  if(referencePlacement)assert.equal(placementResult,referencePlacement)
  else referencePlacement=placementResult
  $('undo').onclick();assert.equal(frames[0][0].p[0].join(','),placed.join(','))
  $('redo').onclick();assert.equal(frames[0][0].p[0].join(','),moved.join(','))
}
console.log('PASS: resize preserves multi-step coordinates, export, history, selection and routes; fixed click/drop/move snapping')
$('heroSize').value='50';$('heroSize').oninput()
for(const [,name] of maps){
  const rgba=radarPixels(fs.readFileSync('assets/maps/'+name.toLowerCase()+'.png'))
  for(let y=0;y<720;y++)for(let x=0;x<720;x++){
    const i=((y*1024/720)|0)*1024+((x*1024/720)|0)
    pixels[4*(720*y+x)+3]=rgba[i*4+3]
  }
  setBounds(pixels)
  for(const p of [[-80,300],[0,0],[720,720],[1600,1900]]){
    const q=snapPoint(p)
    assert.ok(legalPoint(q),name)
    if(legalPoint(p))assert.equal(p,q)
  }
  let checked=0
  for(let y=0;y<S;y+=29)for(let x=0;x<S;x+=31){
    if(!legalPoint([x,y]))continue
    checked++
    for(let j=0;j<24;j++){
      const u=(x+12*Math.cos(j*Math.PI/12))>>1,v=(y+12*Math.sin(j*Math.PI/12))>>1
      assert.ok(pixels[(v*720+u)*4+3]>=128,name)
    }
  }
  assert.ok(checked>100,name)
  mask=new Uint8Array(720*720)
  for(let i=0;i<mask.length;i++)mask[i]=pixels[4*i+3]<100?1:0
  const from=snapPoint([720,720])
  const reflected=traceBolt(from,[from[0]+1000,from[1]],2)
  assert.ok(reflected.length>=3&&reflected.length<=4,name)
  assert.ok(reflected.every(([x,y])=>!mask[(y>>1)*720+(x>>1)]),name)
}
console.log('PASS: free drag, release snapping on 13 radars, fast drag, drop, resize, restore, detour')


// High Tide: click once, release capture, follow the cursor and finish on the second click.
const wallLength=o=>o.p.slice(1).reduce((sum,p,i)=>sum+metres(o.p[i],p),0)
const clickAt=(x,y)=>{
  live.onpointerdown(event(x,y));live.onpointerup(event(x,y));live.onlostpointercapture()
}
for(let i=0;i<maps.length;i++){
  choose(i);flip(i%2);frames=empty();reset()
  tool('站位','海神');useSkill('Q')
  clickAt(180,180)
  assert.ok(drag.following)
  live.onpointermove(event(380,180))
  live.onpointermove(event(380,480))
  preview()
  assert.ok(Math.abs(drag.distance/geo().ppm-60)<1e-7)
  const tip=drag.obj.p.at(-1)
  live.onpointermove(event(10,10))
  assert.equal(drag.obj.p.at(-1),tip)
  clickAt(400,500)
  assert.equal(drag,null)
  const first=frames[0][0]
  assert.equal(first.p.length,3)
  assert.ok(Math.abs(wallLength(first)-60)<1e-7)
  assert.equal(hit(first.p[1]),0)
  live.onpointerdown(event(50,100))
  live.onpointermove(event(75,130))
  live.onpointerup(event(150,160))
  assert.equal(frames[0].length,2)
  assert.equal(frames[0][1].p.length,3)
  assert.ok(wallLength(frames[0][1])<60)
  assert.equal(frames[0][0],first)
  clickAt(100,80)
  window.onkeydown({key:'Escape',preventDefault:noop})
  assert.equal(drag,null);assert.equal(frames[0].length,2)
}
$('undo').onclick();assert.equal(frames[0].length,1)
$('redo').onclick();assert.equal(frames[0].length,2)
restore(JSON.parse(JSON.stringify(snapshot())))
assert.ok(Math.abs(wallLength(frames[0][0])-60)<1e-7)
lengths[0]=20
assert.equal(sample(14.99).objects.length,2)
assert.equal(sample(15).objects.length,0)
console.log('PASS: guided High Tide on all maps, 60 m path limit, two casts, cancel, undo, save and expiry')

assert.equal(new Set(agents.map(a=>a.color)).size,30)
for(let i=0;i<maps.length;i++){
  choose(i);flip(i%2);frames=empty();reset()
  tool('站位','星礈');useSkill('X')
  clickAt(360,360)
  assert.ok(drag.anchor&&drag.following)
  assert.equal(frames[0].length,0)
  live.onpointermove(event(460,360));preview()
  assert.equal(drag.obj.p.length,2)
  clickAt(360,360);assert.ok(drag.following)
  clickAt(460,360);assert.equal(drag,null)
  const divide=frames[0][0]
  assert.equal(divide.color,'#b36aff')
  assert.equal(hit(pos(event(60,360))),0)
  assert.equal(hit(pos(event(650,360))),0)
  assert.equal(hit(pos(event(650,400))),-1)
  clickAt(90,90);window.onkeydown({key:'Escape',preventDefault:noop})
  assert.equal(drag,null);assert.equal(frames[0].length,1)
  tool('站位','霓虹');useSkill('C')
  live.onpointerdown(event(360,360));live.onpointerup(event(360,200))
  const lane=frames[0][1],k=geo().ppm
  const [[a,b],[d,e]]=skillSegments(lane)
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])/k
  assert.ok(Math.abs(dist(a,d)-3.5)<1e-6&&Math.abs(dist(b,e)-3.5)<1e-6)
  assert.ok(Math.abs(dist(a,b)-46.5)<1e-6)
  assert.equal(hit(b),1)
  const mid=[(a[0]+d[0]+b[0]+e[0])/4,(a[1]+d[1]+b[1]+e[1])/4]
  const across=Math.atan2(d[1]-a[1],d[0]-a[0])
  assert.ok(Math.abs(ray(...mid,across,100,[],skillSegments(lane))/k-1.75)<1e-6)
  tool('站位','不死鸟');useSkill('C')
  clickAt(160,160);live.onpointermove(event(180,160));clickAt(180,550)
  assert.ok(Math.abs(wallLength(frames[0][2])-21)<1e-6)
  restore(JSON.parse(JSON.stringify(snapshot())))
  lengths[0]=30
  assert.equal(sample(4).objects.length,2)
  assert.equal(sample(8).objects.length,1)
  assert.equal(sample(21).objects.length,0)
}
console.log('PASS: hero colors, two-click Divide, Fast Lane spacing, sight, Blaze and expiry on 13 maps')
frames=empty();reset()
tool('站位','迷核');useSkill('Q');clickAt(360,360)
for(let pct=40;pct<=180;pct+=10){
  $('heroSize').value=String(pct);$('heroSize').oninput()
  assert.equal($('heroScale').textContent,pct+'%')
  assert.equal(heroRadius(),24*pct/100)
  assert.equal(hit([720+heroRadius(),720]),0)
  assert.equal(hit([720+heroRadius()+6,720]),-1)
}
$('heroSize').value='50';$('heroSize').oninput()
$('spikeMark').onclick();clickAt(80,80)
$('warnMark').onclick();live.onpointerdown(event(100,100));live.onpointerup(event(140,150))
assert.equal(frames[0][1].t,'爆能器')
assert.equal(frames[0][2].t,'警告')
assert.equal(frames[0][2].p.length,1)
assert.equal(hit(pos(event(140,150))),2)
restore(JSON.parse(JSON.stringify(snapshot())))
tool('移动');live.onpointerdown(event(140,150));live.onpointerup(event(200,220))
assert.equal(hit(pos(event(200,220))),2)
removePicked();assert.equal(frames[0].length,2)
$('undo').onclick();assert.equal(frames[0].length,3)
console.log('PASS: 15 icon sizes, skill hit area, spike and warning placement, restore, move, delete, undo')
{
  frames=empty();reset();choose(0)
  for(const side of [0,1]){
    flip(side)
    mask=new Uint8Array(720*720)
    for(let y=0;y<720;y++){
      mask[y*720+99]=1
      mask[y*720+200]=1
    }
    const mouse=p=>event(...screen(p).map(v=>v/2))
    const archerPiece=sovaAt(300,700)
    frames[0].push(archerPiece)
    const cycle=p=>{
      live.onpointerdown({...mouse(p),button:2})
      live.onpointerup({...mouse(p),button:2})
      live.oncontextmenu({preventDefault:noop})
    }
    for(const [name,k,n] of [['猎枭','Q',0],['猎枭','Q',1],['猎枭','E',2],['霓虹','Q',1],['钛狐','Q',1],['钢锁','X',1],['夜露','Q',1]]){
      tool('站位',name);useSkill(k)
      const before=frames[0].length
      if(name==='猎枭'){
        live.onpointermove(mouse([760,700]))
        for(let i=0;i<n+3;i++)cycle([760,700])
        assert.equal(frames[0].length,before)
        assert.equal(arrowBounces,n)
      }else{
        $('bounceCount').value=String(n)
        live.onpointerdown(mouse([300,700]));live.onpointermove(mouse([760,700]))
      }
      preview()
      const previewPath=JSON.stringify(drag.obj.p)
      if(name==='猎枭'){
        assert.deepEqual(drag.obj.p[0],archerPiece.p[0])
        live.onpointerdown(mouse([760,700]))
        assert.equal(frames[0].length,before+1)
      }
      live.onpointerup(mouse([760,700]))
      const o=frames[0].at(-1)
      assert.equal(JSON.stringify(o.p),previewPath)
      assert.equal(o.p.length,n+2,name+k)
      assert.equal(o.p[1][0],399)
      if(n===2)assert.equal(o.p[2][0],200)
      assert.equal(impacts(o).length,name==='霓虹'?2:1)
      assert.ok(pathHit(o,350,700))
      if(name==='钢锁')assert.ok(wallLength(o)<=40.0001)
    }
    const oblique=traceBolt([300,700],[500,800],1)
    assert.ok(oblique[2][0]<oblique[1][0]&&oblique[2][1]>oblique[1][1])
    tool('站位','猎枭');useSkill('E')
    live.onpointermove(mouse([760,700]))
    window.onkeydown({key:'Escape',preventDefault:noop})
    assert.equal(drag,null);assert.equal(mode,'移动')
    frames[0]=frames[0].filter(o=>o!==archerPiece)
  }
  restore(JSON.parse(JSON.stringify(snapshot())))
  const bad=JSON.parse(JSON.stringify(snapshot()))
  bad.frames[0][0].bounces=3;assert.throws(()=>restore(bad))
  frames=empty();reset()
  const foe=sovaAt(240,700,colors[1-team])
  frames[0]=[foe]
  tool('站位','猎枭');useSkill('Q')
  clickAt(210,260);assert.equal(frames[0].length,1)
  const one=sovaAt(300,700),two=sovaAt(400,700)
  frames[0].push(one,two)
  clickAt(...screen(two.p[0]).map(v=>v/2))
  live.onpointermove(event(300,260));preview()
  assert.deepEqual(drag.obj.p[0],two.p[0])
  live.onpointermove(event(301,261))
  clickAt(330,250)
  const shot=frames[0].at(-1)
  assert.deepEqual(shot.p[0],two.p[0])
  assert.ok(Math.hypot(...shot.p.at(-1).map((v,i)=>v-pos(event(330,250))[i]))<1e-6)
  $('undo').onclick();assert.equal(frames[0].length,3)
  frames=empty();reset()
  console.log('PASS: Sova team, caster selection, hover, right-click cycle, instant shot, cancel, undo')
  for(const id of ['捷风C','黑梦C','猎枭C','钛狐C','盖可X','斯凯Q']){
    tool('站位',id.slice(0,-1));useSkill(id.at(-1))
    clickAt(180,180);live.onpointermove(event(210,180));clickAt(210,230)
    const o=frames[0].at(-1)
    assert.ok(o.guided);assert.equal(o.p.length,3)
    assert.ok(pathHit(o,...o.p[1]))
    assert.deepEqual(o.p.at(-1),pos(event(210,230)))
  }
  const smoke=frames[0][0],originalRay=ray
  let smokeCenter
  ray=(x,y,a,d,smokes)=>{smokeCenter=smokes[0].slice(0,2);return d}
  $('sight').checked=true
  drawSight(ctx('ink'),[smoke,{t:'站位',p:[snapPoint([720,720])],color:colors[0]}])
  ray=originalRay
  assert.deepEqual(smokeCenter,smoke.p.at(-1))
  restore(JSON.parse(JSON.stringify(snapshot())))
  assert.equal(frames[0][0].p.length,3)
}
console.log('PASS: real radar reflections, 0/1/2 bounces, flipped aim, double stun, six guided paths, smoke endpoint and saves')
const samples=[]
for(const n of [110,510,1010]){
  frames[step]=synthetic(n-10)
  const durations=[]
  for(let j=0;j<1100;j++){
    const start=performance.now()
    hit([-100,-100])
    if(j>=100)durations.push(performance.now()-start)
  }
  durations.sort((a,b)=>a-b)
  samples.push([n,durations[499].toFixed(4),durations[949].toFixed(4)])
}
console.log('Hit-test miss: objects, median ms, P95 ms',samples)
`,sandbox)

console.log('PASS: calibrated geometry, FOV, timed skills, interpolation, playback, legacy data, 13 maps, 30 agents, 120 abilities, 300 callouts, initialization, placement, independent steps, undo/redo, flip, drag coalescing, JSON round trip and validation')
