const sharp=require('sharp')
const path=require('node:path')
async function cut(file,out,x1,x2,y1=0,y2=887) {
 await sharp(path.join(__dirname,'raw',file+'.png')).extract({left:x1,top:y1,width:x2-x1,height:y2-y1}).png().toFile(path.join(__dirname,'keys',out+'.png'))
}
const args=process.argv.slice(2);cut(args[0],args[1],...args.slice(2).map(Number))
