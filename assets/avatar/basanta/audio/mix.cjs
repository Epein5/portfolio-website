// Master only the supplied studio performance and the two saved effect stems.
// There is no synthetic guitar signal here. Times refer to gapless MP3 decode.
const fs=require('node:fs'),assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const {spawnSync}=require('node:child_process')
process.chdir(__dirname)
const {fps,frames,start,musicEnd,smoke,hits}=require('../timeline.json')
const sr=48000, step=sr/fps, samples=step*frames.length, end=step*musicEnd
const origin=step*start-Math.round(sr*hits[0].sourceMs/1000)
const cutoff=end-origin
assert.equal(cutoff,Math.round(55.434*sr))
const input='basantaa.mp3'
const sha256=createHash('sha256').update(fs.readFileSync(input)).digest('hex')
assert.equal(sha256,'73273b8794a8503093645f36611f35b7a6beb80994c23e18224bbad6757837d6','This cue sheet requires the supplied basantaa.mp3.')
function pcm(file,filter){
 const result=spawnSync(process.env.FF||'ffmpeg',['-v','error','-i',file,'-map','0:a:0','-af',filter,'-ar','48000','-ac','2','-f','f32le','-'],{maxBuffer:32e6})
 if(result.status!==0)throw Error(String(result.stderr))
 return new Float32Array(result.stdout.buffer,result.stdout.byteOffset,result.stdout.length/4)
}
const song=pcm(input,'aresample=48000,atrim=end_sample='+cutoff+',highpass=f=27:p=2')
const palm=pcm('summon-effects.wav','anull'), tail=pcm('exit-effects.wav','anull')
assert.equal(song.length,cutoff*2)
assert.equal(palm.length,start*step*2)
assert.equal(tail.length,(samples-smoke*step)*2)
const mix=new Float32Array(samples*2), guitar=new Float32Array((end-origin)*2)
mix.set(palm);mix.set(tail,smoke*step*2)
const ramp=x=>.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(x,1)))
let peak=0
for(let i=0;i<cutoff;i++){
 const t=i/sr
 // Keep the quieter picking audible. Smoothly return to the strum level
 // in the space before the first chord, without changing pitch or tempo.
 const db=3.8-5.6*ramp((t-25.70)/1.56)
 const g=10**(db/20)*ramp((t-.265)/.150)*ramp((cutoff-1-i)/(.172*sr))
 for(let ch=0;ch<2;ch++){
   const value=song[i*2+ch]*g
   guitar[2*i+ch]=value
   mix[(i+origin)*2+ch]+=value
   peak=Math.max(peak,Math.abs(mix[(i+origin)*2+ch]))
 }
}
assert(peak>.4&&peak<.93)
assert.equal(guitar.at(-1),0)
fs.writeFileSync('mix.f32',Buffer.from(mix.buffer))
fs.writeFileSync('intro.f32', Buffer.from(guitar.buffer,2*Math.round(sr*.265)*4))
const data={input,sha256,sampleRate:sr,frames:frames.length,firstAttack:hits[0].sourceMs/1000,
 movieFirstNote:start/fps,sourceCutoff:cutoff/sr,movieCutoff:musicEnd/fps,sourceStartInMovie:origin/sr,
 firstStrum:hits.find(h=>h.style==='down').sourceMs/1000,vortex:smoke/fps,
 musicPeakDb:20*Math.log10(peak),duration:samples/sr}
fs.writeFileSync('events.json',JSON.stringify(data,null,2)+'\n')
console.log(data)
