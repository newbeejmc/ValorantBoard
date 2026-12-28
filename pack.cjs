// Bundle only PNGs from this project's local asset folders, so file:// exports remain origin-clean.
const fs=require('node:fs')
const {plantRows}=require('./radar.cjs')
const art={zones:{}}
for(const folder of ['maps','agents']){
  art[folder]={}
  for(const entry of fs.readdirSync('assets/'+folder).sort()){
    if(!/^[a-z-]+\.png$/.test(entry))continue
    const bytes=fs.readFileSync('assets/'+folder+'/'+entry)
    if(bytes.readUInt32BE(0)!==0x89504e47)throw Error(entry)
    if(folder==='maps')art.zones[entry.slice(0,-4)]=plantRows(bytes)
    art[folder][entry.slice(0,-4)]='data:image/png;base64,'+bytes.toString('base64')
  }
}
if(Object.keys(art.maps).length!==13||Object.keys(art.agents).length!==30)throw Error('Incomplete assets')
fs.writeFileSync('art.js','const art = '+JSON.stringify(art,null,1)+'\n')
