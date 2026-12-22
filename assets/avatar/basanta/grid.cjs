const sharp=require('sharp')
process.chdir(__dirname)
const ids=(process.argv[2]?process.argv[2]:[...new Set(require('./timeline.json').frames)].join(' ')).split(' ')
const cols=Number(process.argv[3])||8,w=Number(process.argv[4])||152,h=Math.round(w/0.78)
;(async()=>{
const cuts=await Promise.all(ids.map(async(id,i)=>({input:await sharp('cards/'+id+'.png').extract({left:788,top:0,width:824,height:1056}).resize({width:w}).png().toBuffer(),left:i%cols*(w+1),top:Math.floor(i/cols)*(h+1)})))
await sharp({create:{width:(w+1)*cols,height:Math.ceil(ids.length/cols)*(h+1),channels:3,background:'#dedfdc'}}).composite(cuts).png().toFile('checks/'+(process.argv[5]||'sequence')+'.png')
})()
