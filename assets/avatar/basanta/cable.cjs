// Register complete transparent pencil drawings against the unchanged full-body film.
// All cable shapes are saved drawings. No curves, body parts or intermediate
// poses are computed here. One held cel covers the entire playing section.
const sharp=require('sharp'),fs=require('fs'),assert=require('node:assert/strict')
process.chdir(__dirname)
const clip=require('./timeline.json'), base=require('./poses.json')
const height=1056,width=2400,margin=(width-1056)/2
const source={
 low:['Lift',0,300,1746,183],
 lift:['Lift',300,550,1746,417],
 swing:['Lift',550,887,1746,639],
 tall:['Slack',0,472,1519,106],
 curve:['Slack',472,962,1548,502],
 play:['Lead',0,818,1883,17],
 wave:['Reel',0,375,1463,24],
 pull:['Reel',375,702,1463,405],
 tail:['Reel',702,1060,1463,744]
}
// Measured guitar jack (x,y) in the unchanged square figure drawings. Place
// the complete plug just behind the rim. Each sheet is scaled uniformly.
const hold=['play',396,486,.591]
const timing={
 AN1:hold,AN2:['play',402,482,.594],AN3:['play',405,482,.595],AU1:hold,AU2:hold,AU3:['play',401,483,.594],
 AO1:['play',412,483,.596],AS1:['play',412,483,.596],
 AS2:['wave',410,469,.941],AS3:['pull',465,438,.85],AO2:['pull',480,425,.77],
 AT1:['tail',499,426,.82],AT2:['tail',511,425,.64],AT3:['tail',519,418,.41],
 AX1:hold, AX2:['play',406,481,.596], AX3:['play',412,483,.596],AZ1:['tail',505,425,.76],AZ2:['tail',510,425,.69],AZ3:['tail',513,425,.65],
 AB4:['low',723,918,.82],G1:['low',724,918,.82],AG4:['lift',711,896,.82],G2:['lift',722,889,.82],
 G3:['swing',672,754,.98],I1:['swing',654,740,1.05],I2:['swing',520,740,1.05],
 I3:['tall',521,664,.82],I4:['tall',499,635,.90],H1:['tall',447,640,.89],
 H2:['curve',420,635,.74],H3:['curve',414,550,.92],H4:['play',385,505,.57],
 AC1:hold,AF1:hold,AE1:['play',401,491,.585],
 AE2:['wave',449,448,.93],AC2:['pull',469,438,.86],
 AE3:['tail',493,425,.82],AC3:['tail',515,419,.54]
}
for(let id of new Set(clip.frames.slice(clip.start-6,clip.musicEnd+6)))timing[id]=hold
const unique=new Map()
async function lead([key,x,y,scale]){
 const [file,t,b,px,py]=source[key],png='props/'+file+'.png'
 const img=sharp(png),meta=await img.metadata()
 let left=margin+x-Math.round(scale*px), top=y-Math.round(scale*(py-t))
 const w=Math.round(meta.width*scale)
 const strip=await img.extract({left:0,top:t,width:meta.width,height:b-t})
   .resize({width:w,kernel:'lanczos3'}).png().toBuffer()
 const size=await sharp(strip).metadata()
 const cut={left:Math.max(0,-left),top:Math.max(0,-top)}
 left=Math.max(0,left);top=Math.max(0,top)
 cut.width=Math.min(w-cut.left,width-left);cut.height=Math.min(size.height-cut.top,height-top)
 const input=await sharp(strip).extract(cut).png().toBuffer()
 return {left,top,input}
}
async function stage(id){
 const actor={input:'figures/'+id+'.png',left:margin,top:0},items=[]
 if(timing[id]){
   const name=timing[id].join('/')
   if(!unique.has(name))unique.set(name,lead(timing[id]))
   items.push(await unique.get(name))
 }
 items.push(actor)
 const png=await sharp({create:{width,height,channels:4,background:'#00000000'}}).composite(items).png().toBuffer()
 fs.writeFileSync('cels/'+id+'.png',png)
 await sharp(png).flatten({background:'#fff'}).png().toFile('cards/'+id+'.png')
}
;(async()=>{
 const ids=process.argv.slice(2).length?process.argv.slice(2):Object.keys(base.poses)
 for(let i=0;i<ids.length;i+=5)await Promise.all(ids.slice(i,i+5).map(stage))
 fs.writeFileSync('props/locations.json',JSON.stringify({width,height,margin,source,timing},null,2)+'\n')
 for(let id of clip.frames.slice(clip.start,clip.musicEnd))assert.equal(timing[id],hold)
 console.log(ids.length+' registered drawings, '+unique.size+' plug placements')
})().catch(e=>{console.error(e);process.exitCode=1})
