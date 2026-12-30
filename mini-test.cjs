// Run the real Page handlers against Chrome Canvas 2D with a minimal WeChat API adapter.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {chromium}=require('playwright-core')
const {maps,catalog}=require('./miniprogram/shared/core.js')
const root=path.resolve('miniprogram')
const read=p=>fs.readFileSync(path.join(root,p),'utf8')
const config=JSON.parse(fs.readFileSync('project.config.json','utf8'))
assert.equal(config.miniprogramRoot,'miniprogram/')
assert.equal(config.compileType,'miniprogram')
const entry=JSON.parse(read('app.json')).pages[0]
// Compile on Windows when the installed WeChat SDK exposes its local compilers.
const sdk=process.env.WECHAT_WCC_DIR||path.join(process.env['ProgramFiles(x86)']||'','Tencent','微信web开发者工具','resources','app.asar.unpacked','node_modules','wcc-exec')
if(fs.existsSync(path.join(sdk,'wcc.exe'))){
  const {execFileSync}=require('node:child_process')
  const compile=(exe,args)=>execFileSync(path.join(sdk,exe),args,{cwd:root,encoding:'utf8',windowsHide:true})
  assert.match(compile('wcc.exe',['-d','./'+entry+'.wxml']),/\$gwx/)
  assert.match(compile('wcsc.exe',['./app.wxss']),/radar/)
  console.log('PASS WeChat WCC and WCSC compilation')
}else console.log('SKIP WeChat compilers (set WECHAT_WCC_DIR)')
const code=read(entry+'.js')
JSON.parse(read(entry+'.json'))
const wxml=read(entry+'.wxml')
assert.equal(maps.length,13);assert.equal(catalog.length,30)
const files=fs.readdirSync(root,{recursive:true}).filter(p=>fs.statSync(path.join(root,p)).isFile())
const size=files.reduce((n,p)=>n+fs.statSync(path.join(root,p)).size,0)
assert.ok(size<2*1024*1024)
const assets={}
for(const p of files.filter(p=>p.endsWith('.png'))){
  assets['/'+p.replaceAll('\\','/')]='data:image/png;base64,'+fs.readFileSync(path.join(root,p)).toString('base64')
}
assert.equal(Object.keys(assets).length,43)
async function crossDevice(browser,page,url){
  const web=await browser.newPage({viewport:{width:1440,height:960}})
  const errors=[]
  web.on('pageerror',e=>errors.push(e.message))
  web.setDefaultTimeout(7000);page.setDefaultTimeout(7000)
  await web.goto('http://127.0.0.1:'+new URL(url).port)
  assert.equal(await web.locator('meta[name="lan-address"]').getAttribute('content'),new URL(url).host)
  assert.equal(await page.evaluate(()=>fetch('/health').then(r=>r.text())),'ValorantBoard OK')
  await web.fill('#nickname','电脑');await web.fill('#password','test-lan')
  await web.click('#createRoom');await web.waitForSelector('#roomBox')
  const code=await web.inputValue('#roomCode')
  await page.evaluate(code=>{
    wx.connectSocket=({url})=>{
      const sock=window.socket=new WebSocket(url)
      return {send:o=>sock.send(o.data),close:()=>sock.close(),
        onError:f=>sock.onerror=f,onClose:f=>sock.onclose=f,onMessage:f=>sock.onmessage=f}
    }
    window.touch=(x,y)=>({touches:[{x,y}],changedTouches:[{x,y}]})
    window.place=()=>{board.mode('英雄');board.start(touch(140,130));board.end(touch(140,130))}
    place()
    board.setData({address:location.host,nick:'手机',code,password:'test-lan'})
    board.enter({currentTarget:{dataset:{action:'join'}}})
  },code)
  await page.waitForFunction(()=>board.data.ready&&board.base&&board.data.online===2)
  await page.waitForFunction(()=>board.data.latency)
  await page.evaluate(()=>{
    const link=board.onShareAppMessage().path
    if(!link.includes(board.data.code)||link.includes('test-lan'))throw Error('share')
    board.mode('画笔');board.start(touch(100,100));board.move(touch(125,125))
  })
  await web.waitForFunction(()=>document.querySelector('#peers').getContext('2d').getImageData(0,0,1440,1440).data.some(n=>n))
  await page.evaluate(()=>{board.cancel();place()})
  await web.waitForFunction(()=>frames[0].some(o=>o.t==='站位'))
  const rect=await web.locator('#live').boundingBox()
  await web.click('#warnMark')
  await web.mouse.move(rect.x+rect.width*.4,rect.y+rect.height*.4)
  await page.waitForFunction(()=>board.peers.size>0)
  await web.mouse.click(rect.x+rect.width*.3,rect.y+rect.height*.4)
  await page.waitForFunction(()=>board.items.length===2&&!board.busy)
  await page.evaluate(()=>board.undo())
  await web.waitForFunction(()=>frames[0].length===1&&frames[0][0].t==='警告')
  await page.waitForFunction(()=>!board.busy)
  await page.evaluate(()=>{
    board.chooseSkill({currentTarget:{dataset:{key:'C'}}})
    board.start(touch(60,60));board.end(touch(160,140))
  })
  await web.waitForFunction(()=>frames[0].some(o=>o.key==='C'))
  await web.click('#copy')
  await page.waitForFunction(()=>board.frames[1].length===2)
  await page.evaluate(()=>{board.selectStep(1);place()})
  await web.waitForFunction(()=>frames[1].length===3)
  await web.click('#play')
  await page.waitForFunction(()=>board.play&&board.play.t>0)
  await web.click('#play');await web.click('#edit')
  await page.waitForFunction(()=>!board.play)
  await page.evaluate(()=>socket.close())
  await page.waitForFunction(()=>board.data.status==='重连中')
  await web.locator('#members select').selectOption('viewer')
  await page.waitForFunction(()=>board.data.ready&&board.data.role==='viewer')
  await page.evaluate(()=>place())
  assert.equal(await page.evaluate(()=>board.items.length),2)
  web.once('dialog',d=>d.accept())
  await web.selectOption('#mapName','1')
  await page.waitForFunction(()=>board.base&&board.data.map===1&&!board.items.length)
  await page.evaluate(()=>board.leaveRoom())
  await page.waitForFunction(()=>board.base&&board.items.length===1&&!board.room)
  await web.waitForFunction(()=>document.getElementById('members').children.length===1)
  await page.evaluate(()=>{
    wx.connectSocket=o=>{o.fail({errMsg:'WebSocket unavailable'})}
    wx.request=o=>{
      const ctrl=new AbortController()
      fetch(o.url,{method:o.method,headers:o.header,body:o.data,signal:ctrl.signal})
        .then(async r=>o.success({data:await r.text(),statusCode:r.status})).catch(o.fail)
      return {abort:()=>ctrl.abort()}
    }
    board.setData({address:location.origin+'/health',password:'test-lan'})
    board.probe()
  })
  await page.waitForFunction(()=>board.data.diagnosis.includes('微信已连通'))
  await page.evaluate(()=>{
    const request=wx.request
    wx.request=o=>o.fail({errMsg:'request:fail url not in domain list'})
    board.probe()
    if(!board.data.diagnosis.includes('domain list')||board.data.checking)throw Error('probe failure')
    wx.request=request
    board.enter({currentTarget:{dataset:{action:'join'}}})
  })
  await page.waitForFunction(()=>board.data.ready&&board.data.transport==='HTTP 长轮询'&&board.base)
  await page.evaluate(()=>place())
  await web.waitForFunction(()=>frames[0].some(o=>o.t==='站位'))
  await web.click('#warnMark')
  await web.mouse.click(rect.x+rect.width*.4,rect.y+rect.height*.5)
  await page.waitForFunction(()=>board.items.length===2&&!board.busy)
  await page.evaluate(()=>board.leaveRoom())
  await web.waitForFunction(()=>document.getElementById('members').children.length===1)
  console.log('PASS in-app health check, error reporting, WebSocket unavailable, HTTP polling join, bidirectional edits and leave')
  assert.deepEqual(errors,[])
  console.log('PASS LAN web + mini Page: password, bidirectional edits, personal undo, skills, steps, reconnect, viewer, reset and draft restore')
}
async function main(){
  let server
  const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
  try{
    const page=await browser.newPage(),errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    let url
    if(process.argv.includes('--lan')){
      server=require('node:child_process').spawn(process.execPath,['web/server.ts','--lan'],{
        env:{...process.env,PORT:'0',BOARD_DB:':memory:'},stdio:['ignore','pipe','inherit']})
      const ready=await Promise.race([
        require('node:events').once(server.stdout,'data'),
        require('node:events').once(server,'exit').then(()=>{throw Error('LAN unavailable')})
      ])
      url=String(ready[0]).trim().split(' ')[1]
      // Establish an actual LAN origin before installing the Page adapter.
      await page.goto(url+'/online.css')
    }
    await page.setContent('<canvas id="radar"></canvas>')
    await page.evaluate(images=>{
      window.module={exports:{}}
      window.require=()=>module.exports
      const node=document.querySelector('canvas')
      node.createImage=()=>{
        const pic=new Image(),src=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src')
        Object.defineProperty(pic,'src',{set(url){if(!images[url])throw Error(url);src.set.call(pic,images[url])}})
        return pic
      }
      node.requestAnimationFrame=requestAnimationFrame.bind(window)
      window.wx={showModal:o=>o.success({confirm:true}),showToast:o=>{throw Error(o.title)}}
      window.Page=options=>{
        window.board=options
        board.setData=d=>Object.assign(board.data,d)
        board.createSelectorQuery=()=>({
          select(){return this},fields(){return this},exec(cb){cb([{node,width:360,height:360}])}
        })
      }
    },assets)
    for(const source of [read('shared/core.js'),"window.core=module.exports;window.module={exports:{}}",read('shared/remote.js'),"window.remoteHost=module.exports;window.module={exports:{}};window.require=()=>window.remoteHost",read('shared/socket.js'),"window.require=p=>p.includes('socket')?module.exports:window.core",code])await page.addScriptTag({content:'(function(){'+source+'\n})()'})
    await page.evaluate(handlers=>{
      for(const name of handlers)if(typeof board[name]!=='function')throw Error(name)
      board.onReady()
    },Array.from(wxml.matchAll(/(?:bind|catch)\w+="(\w+)"/g),m=>m[1]))
    for(let i=0;i<13;i++){
      if(i)await page.evaluate(i=>board.changeMap({detail:{value:i}}),i)
      await page.waitForFunction(()=>board.base&&!board.data.loading,null,{timeout:4000})
      await page.evaluate(()=>{
        const b=board,touch=(x,y)=>({touches:[{x,y}],changedTouches:[{x,y}]})
        b.start(touch(0,0));b.end(touch(0,0))
        if(!core.legalPoint(b.items[0].p[0]))throw Error('snap')
        b.flip();b.undo()
        if(b.items.length)throw Error('undo')
      })
    }
    await page.evaluate(()=>{
      const b=board,evt=dataset=>({currentTarget:{dataset}})
      const touch=(x,y)=>({touches:[{x,y}],changedTouches:[{x,y}]})
      for(let i=0;i<30;i++){
        b.chooseAgent(evt({i}))
        b.start(touch(140,130));b.end(touch(140,130))
        for(const key of 'CQEX'){
          b.chooseSkill(evt({key}))
          if(b.data.bounceMax)b.cycle()
          b.start(touch(60,60));b.move(touch(130,150));b.end(touch(260,210))
          const o=b.items.at(-1)
          if(o.key!==key||o.hero!==b.data.agents[i].name)throw Error('skill '+i+key)
          b.undo()
        }
        b.clear()
      }
      b.mode('画笔');b.start(touch(50,50));b.end(touch(90,80))
      b.mode('删除');b.start(touch(50,50));b.end(touch(50,50))
      if(b.items.length)throw Error('erase')
    })
    await page.waitForFunction(()=>Object.values(board.icons).filter(o=>o.ready).length===30)
    await page.evaluate(()=>{
      const b=board,t=(...xs)=>({touches:xs.map(x=>({x,y:180})),changedTouches:[]})
      b.mode('警告');b.start(t(180));b.end(t(180))
      b.mode('删除');b.start(t(180));b.start(t(130,230));b.move(t(100,300));b.end(t(100));b.end(t())
      if(b.items.length!==1||b.data.zoom!==200||b.point(t(200))[0]!==b.items[0].p[0][0])throw Error('pinch')
      b.resetView();b.clear()
      for(const mode of ['测距','爆能器','警告','英雄']){
        b.mode(mode);b.start(t(180));b.move(t(240));b.end(t())
        if(!b.items.length)throw Error(mode)
        if(mode==='英雄'){
          b.toggleSight();b.resizePiece({detail:{value:14}})
          const [x,y]=core.rotatePoint(b.items[0].p[0],b.turn())
          b.mode('朝向');b.start({touches:[{x:x/4,y:y/4}]});b.move(t(30));b.end(t())
          if(!Number.isFinite(b.items[0].angle))throw Error('facing')
          b.toggleSight();b.resizePiece({detail:{value:1}})
        }
        b.clear()
      }
    })
    console.log('PASS pinch anchor, delete cancellation, scale, direction, sight, markers and distance')
    await page.evaluate(()=>{
      const b=board,t=x=>({touches:[{x,y:120}],changedTouches:[]})
      b.mode('英雄');b.start(t(80));b.end(t(80))
      b.copyStep();b.changeDuration({detail:{value:4}})
      if(b.frames[1][0].id!==b.frames[0][0].id||b.lengths[1]!==3)throw Error('copy')
      const [x,y]=core.rotatePoint(b.items[0].p[0],b.turn())
      b.start({touches:[{x:x/4,y:y/4}]});b.move(t(230));b.end(t(230))
      b.playback({t:.75,rate:1,playing:false})
      if(!core.legalPoint(b.play.items[0].p[0])||b.writable())throw Error('timeline')
      b.backToEdit();b.clear();b.selectStep(0);b.clear()
    })
    console.log('PASS offline timeline copy, duration, legal interpolation, preview guard')
    if(url)await crossDevice(browser,page,url)
    assert.deepEqual(errors,[])
    console.log('PASS mini Page adapter: 13 maps, 30 agents, 120 skills, canvas, flip, snapping, undo, pen, delete;',size,'bytes')
  }finally{if(server)server.kill();await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
