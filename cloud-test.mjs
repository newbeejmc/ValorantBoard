import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {transact} from './web/cloud.js'
const db=new Map()
const store={
  async read(k){return structuredClone(db.get(k))},
  async write(k,value,tag){
    if(db.get(k)?.tag!==tag)return false
    db.set(k,{tag:(tag||0)+1,data:JSON.parse(value)});return true
  },
  async remove(k,tag){return db.get(k)?.tag===tag&&db.delete(k)}
}
const live=process.argv.includes('--live')
const hosted=live||process.argv.includes('--blob')
const handler=hosted&&!live?(await import('./api/room.js')).default:null
async function call(request){
  if(!hosted)return transact(store,request)
  if(live){
    const origin='https://dsgtacticboard.vercel.app'
    const res=await fetch(origin+'/api/room',{method:'POST',headers:{origin,'content-type':'application/json'},
      body:JSON.stringify(request),signal:AbortSignal.timeout(20000)})
    assert.equal(res.status,200)
    return res.json()
  }
  const req={method:'POST',headers:{'content-type':'application/json'},socket:{remoteAddress:'test'},body:request}
  const res={setHeader(){},status(n){throw Error('backend status '+n)},json(data){return data}}
  return handler(req,res)
}
const password=crypto.randomUUID()
const enter=(name,code,password)=>call({event:'enter',code,body:{create:!code,name,password}})
const owner=await enter('web A',null,password)
assert.ok(owner.code)
const send=(m,event,body)=>call({code:owner.code,token:m.token,event,body})
try{
  const peer=await enter('web B',owner.code,password)
  assert.equal(peer.members.length,2)
  assert.equal(peer.members[0].token,undefined)
  const patch=id=>({map:0,step:0,changes:[{id,before:null,after:{t:'警告',id,hero:'',color:'#ff8569',p:[[340,500]]}}]})
  await Promise.all([send(owner,'patch',patch('a')),send(peer,'patch',patch('b'))])
  const state=await send(owner,'sync')
  assert.equal(state.state.frames[0].length,2)
  assert.ok((await send(peer,'patch',patch('a'))).conflict)
  await send(owner,'manage',{id:peer.id,action:'viewer'})
  assert.ok((await send(peer,'patch',patch('c'))).conflict)
  console.log('PASS concurrent writers, conflict and viewer',live?'public HTTPS':hosted?'private blob':'memory')
}finally{assert.ok((await send(owner,'manage',{action:'close'})).closed)}
if(!hosted){
  const leader=await enter('续期',null,password)
  const req={code:leader.code,token:leader.token,event:'sync'}
  const date=Date.now,start=date()
  try{
    for(let hour=1;hour<=5;hour++){
      Date.now=()=>start+hour*3600000
      assert.ok((await call(req)).state)
    }
    let attempts=0
    const slow={...store,write:(...args)=>++attempts<=5?false:store.write(...args)}
    const update={...req,op:crypto.randomUUID(),event:'map',body:2}
    assert.equal((await transact(slow,update)).state.map,2)
    assert.ok((await call(update)).replayed)
    Date.now=()=>start+8*3600000
    assert.match((await call(req)).error,/到期/)
    console.log('PASS 5h active lease, write contention, replay and idle expiry')
  }finally{Date.now=date}
  let failed=0
  const {chromium}=await import('playwright-core')
  const html=readFileSync('dist/index.html')
  const server=createServer(async(req,res)=>{
    if(req.url==='/api/room'){
      let body=''
      for await(const part of req)body+=part
      res.setHeader('Content-Type','application/json')
      const input=JSON.parse(body)
      const result=await call(input)
      if(input.event==='patch'&&failed++===0){
        res.writeHead(503);return res.end('Temporary outage after write')
      }
      return res.end(JSON.stringify(result))
    }
    res.setHeader('Content-Type','text/html;charset=utf-8');res.end(html)
  })
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  const browser=await chromium.launch({channel:'chrome'})
  try{
    const url='http://127.0.0.1:'+server.address().port
    const errors=[]
    const open=async name=>{
      const p=await browser.newPage({viewport:{width:1440,height:960}})
      p.setDefaultTimeout(11000)
      p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
      await p.goto(url);await p.fill('#nickname',name);await p.fill('#password',password)
      return p
    }
    const a=await open('甲'),b=await open('乙')
    await a.click('#createRoom');await a.waitForSelector('#roomBox')
    await b.fill('#roomCode',await a.inputValue('#roomCode'));await b.click('#joinRoom')
    await b.waitForSelector('#roomBox')
    const mark=async(p,selector,n)=>{
      await p.click(selector)
      const r=await p.locator('#live').boundingBox()
      await p.mouse.click(r.x+r.width*n,r.y+r.height*.5)
    }
    await mark(a,'#warnMark',.3)
    await a.waitForFunction(()=>document.querySelector('#net').textContent.includes('重试'))
    await mark(b,'#spikeMark',.6)
    await a.waitForFunction(()=>document.querySelector('#net').textContent.includes('已连接'))
    await b.context().setOffline(true)
    await b.waitForFunction(()=>document.querySelector('#net').textContent.includes('重试'))
    await b.context().setOffline(false)
    await b.waitForFunction(()=>document.querySelector('#net').textContent.includes('已连接'))
    for(const p of [a,b])await p.waitForFunction(()=>frames[0].length===2)
    await b.click('#undo');await a.waitForFunction(()=>frames[0].length===1&&frames[0][0].t==='警告')
    await b.reload();await b.waitForSelector('#roomBox')
    await a.locator('#members select').selectOption('viewer')
    await b.waitForFunction(()=>document.querySelector('#members').textContent.includes('观察'))
    a.once('dialog',d=>d.accept());await a.click('#endRoom')
    await b.waitForSelector('#roomForm')
    assert.deepEqual(errors,[])
    console.log('PASS independent Chrome sessions, web join, markers, undo, reload, permissions, close')
  }finally{await browser.close();server.close()}
}
