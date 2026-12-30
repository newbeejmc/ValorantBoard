import {get,put,del} from '@vercel/blob'
import {transact} from '../web/cloud.js'

const access='private'
async function conditional(operation){
  try{await operation();return true}
  catch(e){
    if(e.name==='BlobPreconditionFailedError'||e.constructor.name==='BlobPreconditionFailedError')return false
    throw e
  }
}
const store={
  async read(key){
    const file=await get(key,{access,useCache:false})
    if(!file)return null
    if(!file.blob.etag)throw Error('missing etag')
    return {tag:file.blob.etag,data:await new Response(file.stream).json()}
  },
  write(key,value,tag){
    return conditional(()=>put(key,value,{access,addRandomSuffix:false,contentType:'application/json',
      ...(tag?{allowOverwrite:true,ifMatch:tag}:{allowOverwrite:false})}))
  },
  remove(key,tag){return conditional(()=>del(key,{ifMatch:tag}))}
}

const limits=new Map()
export default async function handler(req,res){
  res.setHeader('Cache-Control','private,no-store')
  if(req.method==='GET')return res.json({service:'board-rooms',configured:!!process.env.BLOB_READ_WRITE_TOKEN})
  if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json')||
    (req.headers.origin&&req.headers.origin!=='https://'+req.headers.host))return res.status(403).end()
  const data=req.body
  if(!data||typeof data!=='object'||Buffer.byteLength(JSON.stringify(data))>800000)return res.status(400).end()
  const now=Date.now(),kind=data.event==='enter'?'join':data.event==='sync'?'poll':'edit'
  const key=(req.headers['x-real-ip']||req.socket.remoteAddress)+':'+kind
  if(limits.size>2000)for(const [k,v] of limits)if(v.until<=now)limits.delete(k)
  let quota=limits.get(key)
  if(!quota||quota.until<=now){quota={until:now+60000,n:0};limits.set(key,quota)}
  if(++quota.n>({join:30,poll:400,edit:300})[kind]){
    res.setHeader('Retry-After',String(Math.ceil((quota.until-now)/1000)))
    return res.status(429).json({error:'请求过快，请稍后重试'})
  }
  try{return res.json(await transact(store,data))}
  catch(e){console.error('storage',e.constructor.name);return res.status(503).json({error:'房间服务暂不可用，请稍后重试'})}
}
