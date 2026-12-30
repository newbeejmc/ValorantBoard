// The pinned radar assets are non-interlaced 8-bit RGBA PNGs.
// Decode at build time so the offline board can query the original pixels.
const {inflateSync}=require('node:zlib')
const size=1024
function pixels(png,size=1024){
  if(png.readUInt32BE(16)!==size||png.readUInt32BE(20)!==size||
    png[24]!==8||png[25]!==6||png[28]!==0)throw Error('Unsupported radar format')
  const parts=[]
  for(let i=8;i<png.length;i+=12+png.readUInt32BE(i)){
    if(png.toString('ascii',i+4,i+8)==='IDAT')parts.push(png.subarray(i+8,i+8+png.readUInt32BE(i)))
  }
  const stride=size*4,raw=inflateSync(Buffer.concat(parts),{maxOutputLength:(stride+1)*size})
  const out=Buffer.alloc(stride*size)
  for(let y=0,i=0,j=0;y<size;y++){
    const filter=raw[i++]
    if(filter>4)throw Error('Invalid PNG filter')
    for(let x=0;x<stride;x++,j++){
      const a=x<4?0:out[j-4], b=y?out[j-stride]:0, c=x<4||!y?0:out[j-stride-4]
      const da=Math.abs(b-c),db=Math.abs(a-c),dc=Math.abs(a+b-2*c)
      const paeth=da<=db&&da<=dc?a:db<=dc?b:c
      out[j]=raw[i++]+(filter===0?0:filter===1?a:filter===2?b:filter===3?(a+b)>>1:paeth)
    }
  }
  return out
}
function plantRows(png){
  const data=pixels(png),rows={}
  for(let y=0;y<size;y++){
    let inside=false
    for(let x=0;x<=size;x++){
      const i=(y*size+x)*4
      const gold=x<size&&data[i+3]>175&&Math.abs(data[i]-data[i+1])<12&&data[i]-data[i+2]>15
      if(gold!==inside){
        (rows[y]??=[]).push(x)
        inside=gold
      }
    }
  }
  if(!Object.keys(rows).length)throw Error('No plant zones found')
  return rows
}
module.exports={plantRows,pixels}
