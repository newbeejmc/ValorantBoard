// No user frames or undo history are modified by the benchmark.
function synthetic(lines=100){
  const items=agents.slice(0,10).map((a,i)=>({
    t:'站位',hero:a.name,color:colors[i%2],p:[[170+i%5*270,370+Math.floor(i/5)*600]]
  }))
  for(let i=0;i<lines;i++){
    const x=80+i*211%1150,y=100+i*97%1150
    items.push({t:'路线',hero:'',color:colors[i%2],p:[[x,y],[x+105,y+68]]})
  }
  return items
}
$('bench').onclick=async()=>{
  show('画布性能测试')
  const box=$('list'), out=document.createElement('div')
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=S
  box.append(canvas,out)
  const g=canvas.getContext('2d')
  const scene=synthetic()
  out.textContent='准备底图与英雄头像…'
  for(const item of scene)draw(g,item)
  const resources=[img,...portraits.values()]
  try{await Promise.all(resources.map(pic=>pic.decode()))}
  catch{out.textContent='素材解码失败，请检查本地资源。';return}
  const cache=document.createElement('canvas')
  cache.width=cache.height=S
  const layer=cache.getContext('2d')
  const paint=c=>{
    c.fillStyle='#19191b';c.fillRect(0,0,S,S)
    c.drawImage($('base'),0,0)
    for(const o of scene)draw(c,o)
  }
  paint(layer)
  const line={t:'路线',p:[[400,600],[0,0]],color:'#ffda76'}
  const reports=[]
  for(const cached of [false,true]){
    out.textContent=(cached?'缓存底图与标注':'每帧全量绘制')+' · 10 位英雄 + 100 条路线 · 采样 5 秒'
    const times=[],costs=[]
    let start,last,warm=15
    while(true){
      const now=await new Promise(requestAnimationFrame)
      if(!dialog.open||canvas.parentNode!==box)return
      if(document.hidden||now-last>1000){out.textContent='测试中断，请保持窗口可见后重试。';return}
      const before=performance.now()
      if(cached)g.drawImage(cache,0,0)
      else paint(g)
      line.p[1]=[720+510*Math.cos(now/500),720+510*Math.sin(now/500)]
      draw(g,line)
      if(warm-->0)continue
      if(start===undefined)start=now
      else times.push(now-last)
      last=now
      costs.push(performance.now()-before)
      if(now-start>=5000)break
    }
    const p95=a=>a.sort((a,b)=>a-b)[Math.ceil(a.length*.95)-1].toFixed(2)
    reports.push((cached?'缓存合成':'全量重绘')+'　'+(times.length*1000/(last-start)).toFixed(1)+' FPS · 帧间隔 P95 '+p95(times)+' ms · JS 提交 P95 '+p95(costs)+' ms')
  }
  out.textContent=reports.join('\n')+'\n合成场景，仅反映当前设备和窗口状态。'
}
