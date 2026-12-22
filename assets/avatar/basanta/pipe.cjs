const fs=require('fs'), {once}=require('node:events')
const {frames}=require('./timeline.json')
const cache={}
;(async()=>{for(const id of frames){
  if(!(id in cache))cache[id]=fs.readFileSync('cards/'+id+'.png')
  if(!process.stdout.write(cache[id]))await once(process.stdout,'drain')
}})()
