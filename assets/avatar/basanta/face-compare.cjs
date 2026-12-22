const sharp=require('sharp'),fs=require('node:fs')
const {frames,start,musicEnd}=require('./timeline.json')
const ids=[...new Set(frames.slice(start,musicEnd))].sort()
;(async()=>{const composite=[]
for(const [i,id] of ids.entries()) composite.push({input:await sharp('cards/'+id+'.png').extract({left:1104,top:60,width:152,height:154}).resize(128).png().toBuffer(),left:i%9*130,top:Math.floor(i/9)*132})
await sharp({create:{width:1170,height:132*Math.ceil(ids.length/9),channels:3,background:'#eeefef'}}).composite(composite).png().toFile('checks/playing-faces.png')
fs.writeFileSync('checks/playing-faces.txt',ids.map((a,i)=>(i%9===0?'\n':' ')+a+'('+frames.filter(x=>x===a).length+')').join('').trim()+'\n')
})()
