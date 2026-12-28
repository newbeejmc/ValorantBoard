// Run with node test.cjs. Simulates the DOM without making network requests.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict')
const html = fs.readFileSync('index.html','utf8')
const noop=()=>{}
function element(){
  const el={children:[],style:{setProperty:noop},classList:{toggle:noop},selectedIndex:0,
    append(b){this.children.push(b)},replaceChildren(){this.children=[]},
    getBoundingClientRect:()=>({width:720,height:720,left:0,top:0}),
    setPointerCapture:noop,close:noop,showModal:noop}
  const c=new Proxy({canvas:el},{get:(o,k)=>o[k]??noop})
  el.getContext=()=>c
  return el
}
const elements=Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],element()]))
const storage=new Map()
let requests=0
const sandbox={
  assert,window:{},document:{getElementById:id=>elements[id],querySelector:element,createElement:element},
  Image:class {},fetch:()=>Promise.reject(),clearInterval:noop,confirm:()=>true,
  localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
  requestAnimationFrame:()=>++requests,cancelAnimationFrame:noop
}
vm.runInNewContext(fs.readFileSync('board.js','utf8')+`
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
const data=JSON.parse(JSON.stringify(snapshot()))
$('clear').onclick();assert.equal(frames[1].length,0)
restore(data);assert.equal(frames[1].length,2)
assert.throws(()=>restore({...data,map:13}))
assert.throws(()=>restore({...data,custom:'https://example.org'}))
assert.equal(frames[1].length,2)
`,sandbox)
assert.equal(requests,3)
console.log('PASS: initialization, placement, independent steps, undo/redo, flip, drag coalescing, JSON round trip and validation')
