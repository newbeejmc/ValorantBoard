const {chromium}=require('playwright-core')
const {spawn}=require('node:child_process')
const {once}=require('node:events')
const assert=require('node:assert/strict')
const server=spawn(process.execPath,['server.ts'],{env:{...process.env,PORT:'0',BOARD_DB:':memory:'},stdio:['ignore','pipe','inherit']})
let browser
async function main(){
  const [line]=await once(server.stdout,'data')
  const url=line.toString().trim().split(' ')[1]
  browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true})
  const errors=[]
  const open=async name=>{
    const page=await browser.newPage({viewport:{width:1440,height:960}})
    page.setDefaultTimeout(6000)
    page.on('pageerror',err=>{errors.push(err.message);console.log(err.message)})
    page.on('console',msg=>{if(msg.type()==='error')console.log(msg.text().slice(0,160))})
    await page.goto(url)
    await page.fill('#nickname',name)
    return page
  }
  const a=await open('队长'),b=await open('队员')
  await a.click('#createRoom')
  await a.waitForSelector('#roomBox')
  const code=await a.inputValue('#roomCode')
  await b.fill('#roomCode',code);await b.click('#joinRoom')
  await a.waitForFunction(()=>document.getElementById('members').children.length===2)
  const point=async(page,x,y)=>{
    const rect=await page.locator('#live').boundingBox()
    return [rect.x+rect.width*x,rect.y+rect.height*y]
  }
  await a.click('#warnMark');await b.click('#spikeMark')
  await Promise.all([a.mouse.click(...await point(a,.3,.4)),b.mouse.click(...await point(b,.65,.55))])
  for(const page of [a,b])await page.waitForFunction(()=>frames[0].length===2)
  const objects=page=>page.evaluate(()=>frames[0].map(o=>o.id).sort())
  assert.deepEqual(await objects(a),await objects(b))
  console.log('PASS two independent browser contexts, simultaneous markers')
  for(const page of [a,b])await page.locator('#tools button').first().click()
  await a.mouse.move(...await point(a,.3,.4));await a.mouse.down()
  await a.waitForTimeout(120)
  await b.mouse.move(...await point(b,.3,.4));await b.mouse.down()
  await b.waitForFunction(()=>document.getElementById('status').textContent.includes('其他成员操作'))
  await b.mouse.up()
  await a.mouse.move(...await point(a,.5,.5));await a.mouse.up()
  await b.waitForFunction(()=>Math.abs(frames[0].find(o=>o.t==='警告').p[0][0]-720)<4)
  console.log('PASS browser lock and synchronized move')
  assert.deepEqual(errors,[])
}
main().catch(err=>{console.error(err);process.exitCode=1}).finally(async()=>{
  await browser?.close()
  server.kill()
})
