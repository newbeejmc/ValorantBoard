// Run once with Node 20+ after cloning. Only verified static PNGs are written.
const fs=require('node:fs')
const {createHash}=require('node:crypto')
const sources=[["ParthParikh-240906/C9","frontend/assets/maps","31f03bcb2c6b8d7f1fdd8a01bb0f7b1fa263738e"],["Eduschm/valorant-aim-analyzer","frontend/public/assets/agents","13f360bb5ab434a7bc7c39b6ebb469e7683e9772"],["kien-ngtt196/vct-formline","vct_images/agents","4632f795562ce01597d7e367656ae3c46310f3db"]]
const hashes=require('./assets.sha256.json')
async function prepare(){
  for(const [path,expected] of Object.entries(hashes)){
    if(!/^(maps|agents)\/[a-z-]+\.png$/.test(path))throw Error('Unexpected asset name')
    const target='assets/'+path
    const [folder,file]=path.split('/')
    const [repo,dir,rev]=sources[folder==='maps'?0:file==='hush.png'?2:1]
    const exists=fs.existsSync(target)
    let bytes
    if(exists)bytes=fs.readFileSync(target)
    else{
      const url='https://raw.githubusercontent.com/'+repo+'/'+rev+'/'+dir+'/'+file
      const res=await fetch(url,{signal:AbortSignal.timeout(30000)})
      if(!res.ok)throw Error(path+' HTTP '+res.status)
      bytes=Buffer.from(await res.arrayBuffer())
    }
    if(createHash('sha256').update(bytes).digest('hex')!==expected)throw Error('Image checksum mismatch: '+target)
    if(!exists){
      fs.mkdirSync('assets/'+folder,{recursive:true})
      fs.writeFileSync(target,bytes,{flag:'wx'})
    }
  }
  console.log('Verified '+Object.keys(hashes).length+' local PNGs')
  require('./build.cjs')
  require('../prepare-mini.cjs')
}
prepare().catch(e=>{console.error(e);process.exitCode=1})
