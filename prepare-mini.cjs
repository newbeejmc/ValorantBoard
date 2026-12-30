// Keep the original art private. Rebuild small WeChat assets from the verified PNGs.
const fs=require('node:fs'),path=require('node:path')
const {crc32,deflateSync}=require('node:zlib')
const {pixels}=require('./web/radar.cjs')
const {maps,catalog}=require('./miniprogram/shared/core.js')
const file=path.join(__dirname,'project.config.json')
const config=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'')):
  {appid:'touristappid',projectname:'ValorantBoard',compileType:'miniprogram',setting:{es6:true,minified:true}}
if(config.miniprogramRoot!=='miniprogram/'){
  config.miniprogramRoot='miniprogram/'
  fs.writeFileSync(file,JSON.stringify(config,null,2)+'\n')
}
function int(n){const b=Buffer.alloc(4);b.writeUInt32BE(n);return b}
function chunk(type,data){
  const body=Buffer.concat([Buffer.from(type),data])
  return Buffer.concat([int(data.length),body,int(crc32(body))])
}
function avatar(png){
  const n=png.readUInt32BE(16),src=pixels(png,n),w=80
  const rows=Buffer.alloc(w*(4*w+1))
  for(let y=0;y<w;y++)for(let x=0;x<w;x++){
    const i=4*(Math.floor((y+.5)*n/w)*n+Math.floor((x+.5)*n/w))
    src.copy(rows,y*(4*w+1)+1+4*x,i,i+4)
  }
  const header=Buffer.concat([int(w),int(w),Buffer.from([8,6,0,0,0])])
  return Buffer.concat([png.subarray(0,8),chunk('IHDR',header),chunk('IDAT',deflateSync(rows)),chunk('IEND',Buffer.alloc(0))])
}
const dir=path.join(__dirname,'miniprogram','assets')
for(const [folder,names] of [['maps',maps.map(m=>m[1])],['agents',catalog.map(a=>a.en)]]){
  fs.mkdirSync(path.join(dir,folder),{recursive:true})
  for(const name of names){
    const asset=path.join(folder,name.toLowerCase().replace('/','-')+'.png')
    const bytes=fs.readFileSync(path.join(__dirname,'web','assets',asset))
    const target=path.join(dir,asset),out=folder==='maps'?bytes:avatar(bytes)
    if(!fs.existsSync(target)||!fs.readFileSync(target).equals(out))fs.writeFileSync(target,out)
  }
}
console.log('Prepared 13 maps and 30 portraits for WeChat')
