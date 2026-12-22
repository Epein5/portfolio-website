// Loopback only. No directory browser or arbitrary filesystem paths.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const types={
 '/':['index.html','text/html; charset=utf-8'],
 '/index.html':['index.html','text/html; charset=utf-8'],
 '/timeline.js':['timeline.js','application/javascript; charset=utf-8'],
 '/cards/BN1.png':['cards/BN1.png','image/png'],
 '/Preview.mp4':['Preview.mp4','video/mp4'],
 '/Aayush-Basanta.mp4':['Aayush-Basanta.mp4','video/mp4'],
 '/Basanta-guitar.m4a':['Basanta-guitar.m4a','audio/mp4']
}
const port=Number(process.env.PORT||4192)
http.createServer((req,res)=>{
 const target=req.url.split('?')[0]
 if(!['HEAD','GET'].includes(req.method)||!Object.hasOwn(types,target)||req.headers.host!=='127.0.0.1:'+port){res.writeHead(404);res.end();return}
 const [name,mime]=types[target]
 const file=path.join(__dirname,name)
 if(!fs.existsSync(file)){res.writeHead(404);res.end();return}
 const size=fs.statSync(file).size
 const range=req.headers.range
 let start=0,end=size-1,status=200
 res.setHeader('Content-Type',mime)
 res.setHeader('Cache-Control','no-cache, private')
 res.setHeader('Accept-Ranges','bytes')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Cross-Origin-Resource-Policy','same-origin')
 res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; frame-src 'none'; media-src 'self'; connect-src 'none'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'")
 if(range){
   let m=range.match(/^bytes=(\d*)-(\d*)$/)
   if(m){
     start=m[1]?Number(m[1]):Math.max(size-Number(m[2]),0)
     if(m[1]&&m[2])end=Math.min(end,Number(m[2]))
   }
   if(!m||start>end||start>=size){res.writeHead(416,{'Content-Range':'bytes */'+size});res.end();return}
   status=206;res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size)
 }
 res.setHeader('Content-Length',end-start+1)
 res.writeHead(status)
 if(req.method==='HEAD'){res.end();return}
 const stream=fs.createReadStream(file,{start,end})
 res.on('close',()=>stream.destroy());stream.on('error',()=>res.destroy());stream.pipe(res)
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/'))
