// The 720² raster is always in unrotated map coordinates. One cell is two board units.
const grid=720
let clearance=null,nearest=null,routeCache=new WeakMap()
const cell=([x,y])=>Math.floor(y/2)*grid+Math.floor(x/2)
const center=i=>[2*(i%grid)+1,2*Math.floor(i/grid)+1]
const threshold=()=>heroRadius()+4
function resetBounds(){
  clearance=nearest=null
  routeCache=new WeakMap()
}
function setBounds(pixels){
  resetBounds()
  // A conservative distance transform. Weights 1.84 and 2.60 keep the
  // octagonal approximation within Euclidean distance in board units.
  const min=Math.min
  const d=clearance=new Float32Array(grid*grid)
  for(let y=0;y<grid;y++){
    for(let x=0;x<grid;x++){
      const i=y*grid+x
      if(!x||!y||x===grid-1||y===grid-1||pixels[i*4+3]<128)continue
      d[i]=min(d[i-1]+1.84,d[i-grid]+1.84,d[i-grid-1]+2.60,d[i-grid+1]+2.60)
    }
  }
  for(let i=d.length-grid-2;i>grid;i--){
    if(d[i])d[i]=min(d[i],d[i+1]+1.84,d[i+grid]+1.84,d[i+grid-1]+2.60,d[i+grid+1]+2.60)
  }
}
function legalPoint(p){
  return !!clearance&&p[0]>=0&&p[1]>=0&&p[0]<S&&p[1]<S&&clearance[cell(p)]>=threshold()
}
// Cache legal horizontal spans once per map and marker radius. Compare against
// the original release position, even when it is outside the canvas.
function snapPoint(p){
  if(!clearance)return null
  if(legalPoint(p))return p
  if(!nearest){
    nearest=[]
    const limit=threshold()
    for(let y=0;y<grid;y++){
      let start=-1
      for(let x=0;x<=grid;x++){
        if(x<grid&&clearance[y*grid+x]>=limit){
          if(start<0)start=x
        }else if(start>=0){
          // Cell rectangles are half open. Keep the result just inside.
          nearest.push([start*2,x*2-1e-5,y*2,y*2+2-1e-5])
          start=-1
        }
      }
    }
  }
  const [x,y]=p
  let best=Infinity,point=null
  for(const [left,right,top,bottom] of nearest){
    const v=Math.max(top,Math.min(bottom,y))
    const dy=(v-y)**2
    if(dy>=best)continue
    const u=Math.max(left,Math.min(right,x))
    const distance=dy+(u-x)**2
    if(distance<best){best=distance;point=[u,v]}
  }
  return point
}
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
function fitSize(){
  nearest=null;routeCache=new WeakMap()
  if(drag)cancel()
  constrainFrames()
  render()
}
function placement(p){
  const result=snapPoint(p)
  if(!result)statusText(clearance?'地图中没有足够空间，请缩小英雄图标':'底图尚未加载，暂时无法放置英雄')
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
