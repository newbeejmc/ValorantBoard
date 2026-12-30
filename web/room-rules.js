import core from '../miniprogram/shared/core.js'
const {catalog}=core
export {validStep,validPoint,validObject,locks,unlock,acquire,apply}
const validStep=(n)=>Number.isInteger(n)&&n>=0&&n<10
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const validPoint=(p)=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<100000)
const types=new Set(['站位','路线','画笔','烟雾','范围','文字','测距','安包','爆能器','警告','技能'])
function validObject(o){
  if(!o||!types.has(o.t)||typeof o.hero!=='string'||o.hero.length>80||!/^#[0-9a-f]{6}$/i.test(o.color))return false
  if(!Array.isArray(o.p)||!o.p.length||o.p.length>12000||!o.p.every(validPoint))return false
  if(o.angle!==undefined&&!Number.isFinite(o.angle))return false
  if(['站位','安包','爆能器','警告'].includes(o.t)&&o.p.length!==1)return false
  if(o.t==='站位'&&!o.p[0].every((n)=>n>=0&&n<1440))return false
  if(o.t==='测距'&&o.p.length!==2)return false
  if(o.t==='文字'&&(typeof o.text!=='string'||o.text.length>80))return false
  if(o.t==='技能'&&(!catalog.some((a)=>a.name===o.hero)||!['C','Q','E','X'].includes(o.key)||
    !Number.isFinite(o.radius)||o.radius<=0||o.radius>500))return false
  return true
}
const locks=new WeakMap()
function lockOwner(r,key){
  const lock=locks.get(r)?.get(key)
  if(lock&&lock.until>Date.now())return lock.member
}
function unlock(r,m){
  const table=locks.get(r)
  if(table)for(const [key,lock] of table)if(lock.member===m)table.delete(key)
}
function acquire(r,m,step,id){
  if(m.role==='viewer'||!validStep(step)||!r.frames[step].some(o=>o.id===id))return false
  const key=step+':'+id,owner=lockOwner(r,key)
  if(owner&&owner!==m)return false
  if(!locks.has(r))locks.set(r,new Map())
  unlock(r,m)
  locks.get(r).set(key,{member:m,until:Date.now()+5000})
  return true
}
function apply(r,m,p){
  if(m.role==='viewer'||!p||p.map!==r.map||!validStep(p.step)||!Array.isArray(p.changes)||p.changes.length>4000)return false
  const items=new Map(r.frames[p.step].map(o=>[o.id,o]))
  const seen=new Set()
  for(const change of p.changes){
    if(!change)return false
    const {id,before,after}=change
    if(typeof id!=='string'||!id.length||id.length>100||seen.has(id)||!same(items.get(id)??null,before))return false
    const owner=lockOwner(r,p.step+':'+id)
    if(owner&&owner!==m)return false
    seen.add(id)
    if(after===null)items.delete(id)
    else if(validObject(after)&&after.id===id)items.set(id,after)
    else return false
  }
  const next=Array.from(items.values())
  if(m.role!=='host'&&items.size===0&&r.frames[p.step].length>1)return false
  if(next.length>2000||next.filter(o=>o.t==='安包').length>1)return false
  if(p.duration!==undefined){
    if(p.previous!==r.lengths[p.step]||!Number.isFinite(p.duration)||p.duration<.25||p.duration>90)return false
    r.lengths[p.step]=p.duration
  }
  r.frames[p.step]=next;r.revision++
  return true
}
