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
function trace(a,b){
  const dx=b[0]-a[0],dy=b[1]-a[1]
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)))
  const min=threshold()
  for(let j=1;j<=n;j++){
    const x=a[0]+dx*j/n,y=a[1]+dy*j/n
    if(x<0||y<0||x>=S||y>=S||!clearance||clearance[(y>>1)*grid+(x>>1)]<min)
      return [a[0]+dx*(j-1)/n,a[1]+dy*(j-1)/n]
  }
  return b
}
// For blocked keyframe transitions, route through the eroded walkable area.
// Keep the result for the lifetime of the two immutable frames.
function routeBetween(a,b){
  const cached=routeCache.get(a)
  if(cached?.target===b)return cached.path
  const start=a.p[0],end=b.p[0]
  let path=[]
  if(legalPoint(start)&&legalPoint(end)){
    if(trace(start,end)===end)path=[start,end]
    else path=detour(start,end)
  }
  routeCache.set(a,{target:b,path})
  return path
}
function detour(start,end){
  const from=cell(start),to=cell(end),min=threshold()
  const parent=new Int32Array(clearance.length),queue=new Int32Array(clearance.length)
  queue[0]=from;parent[from]=from
  let tail=1
  const offsets=[-1,1,-grid,grid]
  for(let head=0;head<tail&&!parent[to];head++){
    const i=queue[head]
    for(let k=0;k<4;k++){
      const j=i+offsets[k]
      if(!parent[j]&&clearance[j]>=min){parent[j]=i;queue[tail++]=j}
    }
  }
  if(!parent[to])return []
  const raw=[end]
  for(let i=parent[to];i!==from;i=parent[i])raw.push(center(i))
  raw.push(start);raw.reverse()
  const path=[start]
  for(let i=0;i<raw.length-1;){
    let j=i+1
    let stride=2
    while(i+stride<raw.length&&trace(raw[i],raw[i+stride])===raw[i+stride]){
      j=i+stride;stride*=2
    }
    for(stride>>=1;stride;stride>>=1){
      if(j+stride<raw.length&&trace(raw[i],raw[j+stride])===raw[j+stride])j+=stride
    }
    path.push(raw[j]);i=j
  }
  return path
}
function pointOnRoute(a,b,t){
  const path=routeBetween(a,b)
  if(!path.length)return t<1?a.p[0]:b.p[0]
  let total=0
  const lengths=[]
  for(let i=1;i<path.length;i++){
    const d=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1])
    lengths.push(d);total+=d
  }
  let remaining=t*total
  for(let i=0;i<lengths.length;i++){
    const d=lengths[i]
    if(d&&remaining<=d){
      const p=path[i].map((x,j)=>x+(path[i+1][j]-x)*remaining/d)
      return legalPoint(p)?p:trace(path[i],p)
    }
    remaining-=d
  }
  return b.p[0]
}
