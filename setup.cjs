const path=require('node:path')
process.chdir(path.join(__dirname,'web'))
require('./web/setup.cjs')
