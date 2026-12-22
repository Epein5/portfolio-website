// Test the audio actually heard in the exported MP4, cuts and audio-only file.
const fs = require('node:fs'), assert=require('node:assert/strict')
const {spawnSync}=require('node:child_process')
process.chdir(__dirname)
const {fps,hits,start,musicEnd,smoke,frames}=require('../timeline.json')
const meta=require('./events.json'), sr=meta.sampleRate, seconds=t=>Math.round(t*sr)
const errors=hits.map(h=>Math.abs((h.frame-start)/fps-(h.sourceMs-hits[0].sourceMs)/1000))
assert(Math.max(...errors)<=.5/fps)
assert.equal(hits.length,109)
const pcm=(name,filter='anull')=>{
  const p=spawnSync(process.env.FF||'ffmpeg',['-v','error','-i',name,'-map','0:a:0','-af',filter,'-ac','2','-ar',String(sr),'-f','f32le','-'],{maxBuffer:36e6})
  if(p.status!==0)throw Error(String(p.stderr))
  return new Float32Array(p.stdout.buffer,p.stdout.byteOffset,p.stdout.length/4)
}
const full=pcm('../Aayush-Basanta.mp4'), intro=pcm('../Basanta-guitar.m4a')
const open=pcm('../Ink-summon.mp4'),exit=pcm('../Guitar-vortex.mp4')
const src=pcm('basantaa.mp3','aresample=48000,atrim=end=55.434,highpass=f=27:p=2')
// Inspect the low notes in the supplied recording, on either side of each
// tap. Use a narrow pitch window around each transcribed bass note to
// distinguish it from other strings ringing out. Reference is around +49 cents.
// Spectral evidence does not determine a finger number or a unique string.
const hz=n=>440*2**((n-69+.49)/12)
const analysis=['source_ms\tframe_0\tstring\tfrom_relative\tto_relative\tbefore_hz\tafter_hz\tfinger_plan']
function findTone(t,midi){
 const first=seconds(t),L=seconds(.088)
 const data=Array.from({length:L},(_,i)=>.25*(src[2*(i+first)]+src[2*(i+first)+1])*(1-Math.cos(2*Math.PI*i/(L-1))))
 const expected=hz(midi)
 let amp=-1,freq
 for(let f=Math.floor(expected-9); f<=expected+9;f+=.25){
  let c=0,s=0
  const phase=2*Math.PI*f/sr
  for(let i=0;i<L;i++){
   c+=data[i]*Math.cos(phase*i)
   s+=data[i]*Math.sin(phase*i)
  }
  const mag=Math.hypot(c,s)
  if(mag>amp){amp=mag;freq=f}
 }
 assert(amp>1&&Math.abs(freq-expected)<6,'Check pitch near '+t.toFixed(3)+' seconds')
 return freq
}
for(const [i,h] of hits.entries()){
 if(!h.hammer)continue
 const m=h.hammer,t=h.sourceMs/1000
 const before=findTone(t-.094,hits[i-1].notes.find(n=>n.string===m.string).midi)
 const after=findTone(t+.009,h.notes[0].midi)
 assert(after>before)
 analysis.push([h.sourceMs,h.frame,m.string,m.from,m.to,before,after,m.finger].join('\t'))
}
fs.writeFileSync('../checks/tones.tsv',analysis.join('\n')+'\n')
const first=pcm('summon-effects.wav'),last=pcm('exit-effects.wav')
const peak=(a,t=0,end=a.length/2/sr)=>{
 let p=0
 for(let i=seconds(t)*2;i<seconds(end)*2;i++)p=Math.max(p,Math.abs(a[i]))
 return p
}
function correlate(a,b,t1,t2,d){
  let aa=0,bb=0,ab=0
  for(let i=0,j=seconds(t1)*2,k=seconds(t2)*2;i<seconds(d)*2;i++){
    const x=a[j+i], y=b[k+i]
    aa+=x*x;bb+=y*y;ab+=x*y
  }
  return ab/Math.sqrt(aa*bb)
}
const metrics={}
for(const [name,arr,sec] of [['film',full,frames.length/fps],['intro',intro,55.434-.265],['ending',exit,frames.length/fps-(musicEnd-72)/fps],['opening',open,6.8]]){
 assert(Math.abs(arr.length/2/sr-sec)<.024,name+' length')
 assert(peak(arr)<.99,name+' overload')
}
for(const [name,a,b,t1,t2,d] of [
 ['palm',full,first,3.11,3.11,1.9],
 ['firstPick',full,src,5.375,.434,1.5],
 ['firstStrum',full,src,32.399,27.458,1.6],
 ['finalChord',full,src,59.091,54.150,1.1],
 ['vortex',full,last,smoke/fps,0,1.8],
 ['introFile',intro,src,.169,.434,24],
 ['summonClip',open,src,5.375,.434,.99],
 ['vortexClip',exit,src,0,52.434,2.6],
 ['vortexEffect',exit,last,3+(smoke-musicEnd)/fps,0,1.8]
]){
 const similarity=correlate(a,b,t1,t2,d)
 metrics[name]=Number(similarity.toFixed(6))
 assert(similarity>.98,name+' audio match '+similarity)
}
assert.equal(src.length/2,seconds(55.434))
assert(peak(full,musicEnd/fps+.025,smoke/fps-.025)<.0002,'Residual music after fade')
assert(peak(exit,3.025,3+(smoke-musicEnd)/fps-.025)<.0002,'Residual music in exit')
assert(!fs.readFileSync('../index.html','utf8').match(/<iframe|iframe_api|<script[^>]*https?:|demo/i))
console.log({duration:frames.length/fps,musicStart:start/fps,cutoff:meta.sourceCutoff,
 musicEnd:musicEnd/fps,vortex:smoke/fps,cues:hits.length,
 meanCueErrorMs:+(errors.reduce((a,b)=>a+b)*1000/errors.length).toFixed(2),
 maxCueErrorMs:+(Math.max(...errors)*1000).toFixed(2),
 samplePeakDb:+(20*Math.log10(peak(full))).toFixed(2),correlations:metrics})
