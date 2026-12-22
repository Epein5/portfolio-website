const sharp=require('sharp'),fs=require('node:fs')
process.chdir(__dirname)
const layout={
 AG:[[0,610,1254],[0,625,1254]],
 AB:[[0,610,1254],[0,634,1254]],
 A:[[0,360,710,1055,1402,1774]],B:[[0,376,716,1050,1420,1774]],C:[[0,360,710,1055,1409,1774]],
 D:[[0,530,1060],[0,810,1484]],E:[[0,440,887,1335,1774]],
 F:[[0,614,1254],[0,616,1254]],G:[[0,557,1122],[0,648,1402]],
 H:[[0,514,1024],[0,723,1536]],I:[[0,589,1199],[0,624,1312]],
 W:[[0,491,1024],[0,710,1536]],T:[[0,560,1122],[0,658,1402]]
}
const out={}
;(async()=>{
for(const file of fs.readdirSync('raw').filter(n=>n.endsWith('.png')).sort()){
 const k=file.split('-')[0],{data,info:{width:w,height:h}}=await sharp('raw/'+file).removeAlpha().raw().toBuffer({resolveWithObject:true})
 const [x,y=[0,h]]=layout[k]|| (k==='W'?[[0,Math.floor(w/2),w],[0,Math.floor(h/2),h]]:[[0,Math.round(w/3),Math.round(w*2/3),w]])
 console.log(file,w,h)
 let n=0
 for(let j=0;j<y.length-1;j++)for(let i=0;i<x.length-1;i++){
  n++
  const l=x[i],r=x[i+1],t=y[j],b=y[j+1]
  function bounds(y0=t,y1=b,x0=l,x1=r,v=202) {
   let X=0,Y=0,x=w,y=h,s=0,c=0
   for(let q=y0;q<y1;q++)for(let p=x0;p<x1;p++){const z=(q*w+p)*3
    if(Math.min(data[z],data[z+1],data[z+2])<v){x=Math.min(x,p);y=Math.min(y,q);X=Math.max(X,p);Y=Math.max(Y,q);s+=p;c++}
   }
   return {x,y,X,Y,mid:Math.round((X+x)/2),mass:Math.round(s/c)}
  }
  const bbox=bounds(),{x:a,y:z,X:A,Y:Z}=bbox
  const ht=Z-z+1,head=bounds(z,z+Math.min(66,Math.floor(ht*.079)),l,r,90)
  const shoes=bounds(Z-Math.ceil(ht*.053),Z+1,l,r,130),mid=shoes.mid
  const left=bounds(Z-Math.ceil(ht*.053),Z+1,l,mid,130),right=bounds(Z-Math.ceil(ht*.053),Z+1,mid,r,130)
  const id=k+n
  console.log(id,'x',a,A,'y',z,Z,'h',ht,'hair',head.mid,'feet',left.mid,right.mid,mid,'edge',Math.min(a-l,r-A,z-t,b-Z))
  out[id]={file,cell:[l,t,r,b],box:[a,z,A,Z],h:ht,head:head.mid,feet:[left.mid,right.mid,mid]}
 }
}
fs.writeFileSync('bounds.json',JSON.stringify(out,null,2)+'\n')
})()
