// Layout of saved drawings for inspection only. Never used for playback.
const fs=require('node:fs'),sharp=require('sharp')
process.chdir(__dirname)
const [name,raw,how,kind='hands',scale='1']=process.argv.slice(2)
const spec={
 hands:[325,259,458,220],fret:[577,240,166,174],pick:[353,330,168,158],
 full:[228,32,620,928],exit:[70,30,810,924],jack:[338,393,232,167],vortex:[300,222,477,424],
}
const [left,top,w,h]=spec[kind],cols=Number(how),width=Math.round(w*Number(scale)),height=Math.round(h*Number(scale))
const ids=raw.split(/\s+/).filter(Boolean)
;(async()=>{
const input=[]
for(const [i,id] of ids.entries()){
 const part=await sharp('cards/'+id+'.png').extract({left:672+left,top,width:w,height:h}).resize({width,height}).png().toBuffer()
 input.push({input:part,left:(width+2)*(i%cols),top:(height+2)*Math.floor(i/cols)})
}
const path='checks/'+name
fs.writeFileSync(path+'.txt',ids.map((a,i)=>(i%cols===0?'\n':' ')+a).join('').trim()+'\n')
await sharp({create:{width:(width+2)*cols,height:(height+2)*Math.ceil(ids.length/cols),channels:3,background:'#dedfdc'}}).composite(input).png().toFile(path+'.png')
})()
