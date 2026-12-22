// Diagnostic only. Test possible whole-picture translations against a still anchor.
const sharp=require('sharp')
const art={}
async function compare(ref,ids) {
 const names=ids.split(' ')
 for(const name of new Set([ref,...names]))if(!art[name])art[name]=await sharp('cards/'+name+'.png').extract({left:672,top:0,width:1056,height:1056}).greyscale().raw().toBuffer()
 function offset(key,left,top,right,bottom){
  let best=Infinity,delta=[0,0]
  const a=art[ref],b=art[key]
  for(let dy=-7;dy<=7;dy++)for(let dx=-9;dx<=9;dx++){
   let score=0
   for(let y=top;y<bottom;y+=4)for(let x=left;x<right;x+=4){
    const i=y*1056+x
    score+=Math.abs(a[i]-b[i-1056*dy-dx])
   }
   if(score<best){best=score;delta=[dx,dy]}
  }
  return delta.join(',')
 }
 console.log(ref,'\tfeet\tchest\tneck\thair')
 for(const id of names)console.log([id,offset(id,389,550,677,941),offset(id,409,210,665,344),offset(id,564,227,795,391),offset(id,443,60,612,189)].join('\t'))
}
;(async()=>{
 await compare('X1','BQ1')
 await compare('AU1','BQ2')
 await compare('Z3','BQ3')
 await compare('BI2','BM1 BM2 BM3 BP1 BP2 BP3')
 await compare('BF2','BN1 BN2 BN3 BO1 BO2 BO3')
 await compare('BI2','BK1 BK2 BK3 BL1 BL2 BL3')
 await compare('BH2','BJ1 BJ2 BJ3')
 await compare('AK2','BI1 BI2 BI3')
 await compare('Y2','BH1 BH2 BH3')
 await compare('AP1','BG1 BG2 BG3 AP1 AP2 AP3 BC1 BC2 BC3 BD1 BD2 BD3 BE1 BE2 BE3')
 await compare('X1','BF1 BF2 BF3')
 await compare('X1','J1 AI1 X1 X2 X3 AH1 J2 AH2 AI2 Y1 AI3 AA1 Y2 Y3 AH3 AA2 Z1 Z2 Z3 K2')
 await compare('K2','M2 N2 O2 AJ2 AK2 M3 N3 K3 O3 AJ3 AK3 M1 N1 K1 O1 AJ1 AK1')
 await compare('K2','AQ1 AQ2 AQ3 AR1 AR2 AR3 BA1 BA2 BA3 BB1 BB2 BB3 AP1 AP2 AP3 AV1 AV2 AV3 AW1 AW2 AW3 AY1 AY2 AY3 AU1 AX1 AU2 AN1 AN2 AU3 AN3 AX2 AO1 AX3 AS1 AS2 AS3 AO2 AT1 AZ1 AZ2 AZ3 AT2 AT3 AO3 AD1')
 await compare('M2','AC1 AF1 AE1 AE2 AC2 AE3 AC3 AD1 AL1 AF2 AD2 AF3 AD3 AL2 AL3 idle')
})()
