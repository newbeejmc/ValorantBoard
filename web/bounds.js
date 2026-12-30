function constrainFrames(){
  if(!clearance)return
  let changed=false
  frames=frames.map(items=>items.map(o=>{
    if(o.t!=='站位'||legalPoint(o.p[0]))return o
    const point=snapPoint(o.p[0])
    if(!point)return o
    changed=true
    return {...o,p:[point]}
  }))
  if(changed){
    pick(null);dirty=true
    statusText('已将越界英雄移至地图内，请复核站位')
  }
}
function placement(p){
  const result=snapPoint(p)
  if(!result)statusText(clearance?'地图中没有足够的合法站位空间':'底图尚未加载，暂时无法放置英雄')
  else if(result!==p)statusText('已吸附到最近可放置位置')
  return result
}
