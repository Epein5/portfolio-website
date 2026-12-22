// Lay out intact, unscaled source cells for reference. No playback frames
// are derived from this sheet. Every new pose is a fresh full drawing.
const sharp = require("sharp")
const bounds = require("./bounds.json")
async function collect(name, ids) {
 const cells = []
 for (const [i,id] of ids.entries()) {
   const {file,cell:[left,top,right,bottom]}=bounds[id]
   const width=right-left,height=bottom-top
   if(height>887||width>592)throw Error('Unexpected source format '+id)
   cells.push({left:Math.round(i*1774/3),top:0,input:await sharp('raw/'+file).extract({left,top,width,height}).png().toBuffer()})
 }
 await sharp({create:{width:1774,height:887,channels:3,background:'#fff'}}).composite(cells).png().toFile('keys/'+name+'.png')
}
;(async()=>{
 await collect('resolveThrough',['AI3','AH3','AA2'])
 await collect('bassThrough',['O2','K2','N2'])
 await collect('pinkyThrough',['AI1','AH1','J2'])
 await collect('thirdBass',['O3','K3','M3'])
 await collect('releases',['X1','AU1','Z3'])
 await collect('restBass',['AJ2','M2','N3'])
})()
