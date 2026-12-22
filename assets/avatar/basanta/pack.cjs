// Each exposure is one complete drawing. Registration only, in pixels.
const fs=require('node:fs'), sharp=require('sharp'), assert=require('node:assert/strict')
process.chdir(__dirname)
const b=require('./bounds.json')
const width=1056, height=1056, floor=931, middle=528, poses={}
for (let dir of ['cards','cels','checks','figures']) fs.mkdirSync(dir,{recursive:true})
function origin(id,file){poses[id]={file,original:true}}
origin('idle','keys/front.png')
origin('palm','keys/low.png')
for(let n=1;n<=4;n++) origin('rise'+n,'keys/raise-'+n+'.png')
function set(id,h=870,anchor=b[id].feet[2],dx=-4,base=b[id].box[3],floorY=floor){
 let {file,cell:[l,t,r,d],box:[x,y,X,Y]}=b[id]
 let rect={left:Math.max(l,x-4),top:Math.max(t,y-4)}
 rect.width=Math.min(r,X+5)-rect.left
 rect.height=Math.min(d,Y+5)-rect.top
 let scale=h/(base-y+1)
 poses[id]={file:'raw/'+file,rect,h,anchor,dx,base,scale,at:[Math.round(middle+dx+(rect.left-anchor)*scale),Math.round(floorY+1+(rect.top-base-1)*scale)]}
}
for(let id in b)if(/^[ABCE]\d/.test(id))set(id)
set('D1',839,311,66);set('D2',758,843,80);set('D3',647,352,92);set('D4',578,880,90)
set('AB1',555,405,96,524);set('AB2',554,1032,96,524);set('AB3',550,405,96,1155);set('AB4',571,1014,96,1155)
for(let id in b)if(/^(?:A[C-FH-Z]|B[A-Z])\d/.test(id))set(id,865,b[id].feet[2],0)
set('AG1',552,426,96,515);set('AG2',554,1033,96,505);set('AG3',558,405,96,1136);set('AG4',588,987,84,1142)
set('F1',555,405,96,524);set('F2',561,1032,96,524);set('F3',572,405,96,1160);set('F4',585,1014,96,1160)
set('G1',603,340,70,583);set('G2',644,785,13,574);set('G3',678,260,3,1353)
set('I1',687,300,18,605);set('I2',694,948,64,601);set('I3',705,395,116,1293);set('I4',716,974,150,1291)
set('G4',721,895,150,1365)
set('H1',747,354,155);set('H2',790,780,106);set('H3',837,292,83);set('H4',863,805,70)
for(let id in b)if('XYZJKLMNO'.includes(id[0])||id.startsWith('AA'))set(id,b[id].h,b[id].feet[2],'KLMNO'.includes(id[0])?0:-4)
for(let id in b)if('W'.includes(id[0]))set(id,868)
// Registration offsets are whole-drawing shifts. Measured against X1, K2
// and M2 respectively, using shoe outlines and shirt seams.
for(const id of ['BH1','BH2','BH3','BJ1','BJ2','BJ3'])set(id,869,b[id].feet[2],0)
const shifts={
  BH1:[-4,0],BH2:[-4,0],BH3:[-4,0],
  BL1:[4,-1],BL2:[4,0],BL3:[4,0],BJ1:[-1,0],BJ2:[-2,0],BJ3:[-4,0],
  BN1:[-4,-1],BN2:[-3,0],BN3:[-3,-1],BO1:[-2,0],BO2:[-2,0],BO3:[-4,0],
  BQ1:[-4,-1],BQ2:[5,0],BQ3:[-2,-1],
  BF1:[-3,-1],BF2:[-3,-1],BF3:[-3,-1],
  BA1:[3,0],BA2:[2,0],BA3:[3,0],
  AN1:[1,0],AN2:[1,0],AN3:[2,0],AU1:[3,0],AU2:[3,0],AU3:[3,0],
  AO1:[2,0],AO2:[1,1],AO3:[0,1],AS1:[2,0],AS2:[2,1],AS3:[1,1],
  AT1:[1,1],AT2:[0,1],AT3:[0,1],AP1:[1,0],AP2:[1,0],AP3:[2,0],
  AQ1:[1,0],AQ2:[0,0],AQ3:[1,0],AR1:[0,0],AR2:[0,0],AR3:[1,0],
  AV1:[4,0],AV2:[4,0],AV3:[5,0],AW1:[3,0],AW2:[3,0],AW3:[3,0],AX1:[2,0],AX2:[2,0],AX3:[2,0],
  X1:[0,-1],J1:[0,-1],Z1:[2,-2],Z2:[2,-2],Z3:[2,-2],
  AI1:[-3,0],AI2:[-3,0],AI3:[-2,0],AH1:[-3,-1],AH2:[-3,0],AH3:[-3,-1],
  AJ1:[-1,0],AJ2:[-1,0],AJ3:[0,0],AK3:[1,0],
  AC1:[-3,1],AF1:[-4,0],AE1:[-4,1],AE2:[-5,1],AC2:[-5,1],AE3:[-5,1],
  AC3:[-5,1],AD1:[-5,1],AL1:[-5,1],AF2:[-5,1],AD2:[-5,0],AF3:[-3,1],
  AD3:[-4,0],AL2:[-4,0],AL3:[-3,0],AM1:[-4,0],AM2:[-4,0],AM3:[-4,0],
}
for(const [name,[x,y]] of Object.entries(shifts)){
 if(!poses[name])continue
 const p=poses[name]
 p.at[0]+=x;p.at[1]+=y;p.registration=[x,y]
}
function blank(){return sharp({create:{width,height,channels:4,background:'#00000000'}})}
async function pack(id) {
 const pose=poses[id]
 let src=sharp(pose.file)
 if(pose.original) {
  const info=await src.metadata()
  pose.at=[Math.round(middle-info.width/2),floor-881]
 } else {
  src=src.extract(pose.rect)
  if(Math.round(pose.rect.height*pose.scale)!==pose.rect.height)src=src.resize({height:Math.round(pose.rect.height*pose.scale),kernel:'lanczos3'})
 }
 const {data,info}=await src.ensureAlpha().raw().toBuffer({resolveWithObject:true})
 if(!pose.original||id==='idle'){
  for(let i=0;i<data.length;i+=4)if(Math.min(data[i],data[i+1],data[i+2])>=244)data[i+3]=0
 }
 const [left,top]=pose.at
 pose.size=[info.width,info.height]
 const raw={width:info.width,height:info.height,channels:4}
 assert(left>0&&top>0&&left+info.width<width&&top+info.height<height,id+' '+[left,top,info.width,info.height])
 const target='figures/'+id+'.png'
 const cel=await blank().composite([{input:data,raw,left,top}]).png().toBuffer()
 fs.writeFileSync(target,cel)

}
;(async()=>{
 let ids=Object.keys(poses)
 for(let i=0;i<ids.length;i+=5)await Promise.all(ids.slice(i,i+5).map(pack))
 fs.writeFileSync('poses.json',JSON.stringify({width,height,floor,middle,poses},null,2)+'\n')
 console.log(ids.length+' saved full drawings')
})().catch(e=>{console.error(e);process.exitCode=1})
