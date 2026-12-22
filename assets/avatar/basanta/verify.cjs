const fs=require('node:fs'),assert=require('node:assert/strict'),sharp=require('sharp')
const {spawnSync}=require('node:child_process')
process.chdir(__dirname)
const {frames,fps,hits,tuning,shapes,capo,musicEnd,start}=require('./timeline.json')
const paperTrack=require('./take05.json')
const notes=hits.flatMap(h=>h.notes)
const poses=require('./poses.json').poses
const review=process.argv.includes('--review')
const out=spawnSync(process.env.FF||'ffmpeg',['-v','error','-i',review?'checks/review.mp4':'Aayush-Basanta.mp4','-an','-vf','scale=2400:1056:in_color_matrix=bt709:out_range=full,format=rgb24,scale=225:100:flags=area','-pix_fmt','gray','-f','rawvideo','-'],{maxBuffer:52e6})
if(out.status!==0)throw Error(String(out.stderr))
assert.equal(out.stdout.length,22500*frames.length)
;(async()=>{
 // A single area sampler for both inputs keeps ink strokes comparable at 100px.
 const ids=[...new Set(frames)], art=new Map()
 const reference=spawnSync(process.env.FF||'ffmpeg',['-v','error','-f','image2pipe','-c:v','png','-framerate',String(fps),'-i','pipe:0','-an','-vf','format=rgb24,scale=225:100:flags=area','-pix_fmt','gray','-f','rawvideo','-'],{maxBuffer:52e6,input:Buffer.concat(ids.map(id=>fs.readFileSync('cards/'+id+'.png')))})
 assert.equal(reference.status,0,String(reference.stderr))
 assert.equal(reference.stdout.length,22500*ids.length)
 for(let id of new Set(frames)){
  const p=poses[id]
  assert(p.at[0]>=0&&p.at[1]>=0&&p.at[0]+p.size[0]<=1056&&p.at[1]+p.size[1]<=1056)
  const k=ids.indexOf(id)
  art.set(id,reference.stdout.subarray(k*22500,k*22500+22500))
  let cel=await sharp('cels/'+id+'.png').metadata()
  assert(cel.hasAlpha&&cel.width===2400&&cel.height===1056)
 }
 let max=0,mean=0, worst='', seal=0
 for(let [j,id] of frames.entries()){
  let a=art.get(id),err=0
  const paper=out.stdout[j*22500];assert(paper>=251);const scale=255/paper
  for(let i=0;i<22500;i++)err+=Math.abs(a[i]-out.stdout[j*22500+i]*scale)
  err/=22500;if(err>max)worst=j+' / '+id;if(id==='AG2')seal=Math.max(seal,err);max=Math.max(err,max);mean+=err/frames.length
  assert(err<.32,j+' / '+id+' mean luminance error '+err)
 }
 assert(frames[0]==='idle'&&frames.at(-1)==='idle')
 for(let [index,h] of hits.entries()){
  assert.deepEqual(h.notes,paperTrack.hits[index].notes)
  assert.equal(h.id,frames[h.frame])
  assert.equal(h.offset,h.frame-start)
  for(let n of h.notes){
   const i='EADGBe'.indexOf(n.string)
   assert.equal(tuning[i]+capo+shapes[h.shape].tab[i],n.midi)
   if(h.style==='hammer'){const prev=hits[index-1].notes.find(old=>old.string===n.string);assert(prev&&n.midi>prev.midi)}
  }
 }
 function cadence({start,musicEnd,frames}){
  let count=0,maximum=0,held=0
  for(let n=start;n<musicEnd;n++){
   if(n===start||frames[n]!==frames[n-1]){count++;held=0}
   maximum=Math.max(maximum,++held)
  }
  return {posesInOrder:count,longestExposure:maximum}
 }
 const cut=require('./timeline.json')
 const listed=hits.filter(h=>h.style==='hammer')
 assert.equal(capo,2)
 assert.equal(hits.length,109)
 assert.deepEqual(frames.slice(cut.release),paperTrack.frames.slice(cut.release))
 assert(frames.slice(musicEnd,cut.release).every(id=>id==='BQ2'))
 assert.deepEqual(listed.map(h=>[h.hammer.string,h.hammer.from,h.hammer.to,h.hammer.finger]),
   [['A',2,3,'Middle'],['D',0,2,'Index'],...Array(5).fill(['A',0,2,'Index'])])
 assert.deepEqual(hits.filter(h=>h.releasePinky).map(h=>h.frame),[807,897,1154,1241])
 for(let i=0;i<hits.length;i++){
   const h=hits[i]
   assert.equal(h.frame,paperTrack.hits[i].frame)
   assert.equal(h.sourceMs,paperTrack.hits[i].sourceMs)
   assert(cut.bookmarks[h.lesson])
   assert.equal(h.fingers[4],'3')
   if(h.releasePinky){
     assert.equal(hits[i-1].style,'mute')
     assert.equal(h.releasePinky,h.frame+1)
     assert.deepEqual(frames.slice(h.frame-1,h.frame+2),['BN3','BN2','BQ1'])
     assert.equal(hits[i+1].shape,'Y')
   }
   for(const n of h.notes)assert.equal(n.physicalFret,n.fret?capo+n.fret:null)
 }
 assert.equal(listed.length,7)
 assert.equal(cut.release-cut.still,Math.round(fps*2.5))
 assert.equal(cut.still,musicEnd)
 assert.equal(new Set(frames.slice(cut.still,cut.release)).size,1)
 assert(cut.release<cut.oneHand && cut.oneHand+6<=cut.smoke)
 assert.deepEqual(frames.slice(0,start),paperTrack.frames.slice(0,start))
 assert.deepEqual(frames.slice(cut.smoke+22),paperTrack.frames.slice(paperTrack.smoke+22))
 assert.equal(frames.length-cut.smoke,48)
 let changed=0
 for(let f=start;f<musicEnd;f++)if(frames[f]!==paperTrack.frames[f])changed++
 console.log('Changed playing exposures',changed)
 const strokes=[]
 for(const h of listed){
  const m=h.hammer
  assert.equal(m.landing,h.frame)
  assert(m.to>m.from)
  const moves=frames.slice(h.frame-2,h.frame+2)
  assert.equal(new Set(moves.slice(0,3)).size,3)
  assert.equal(moves[2],moves[3])
  // Compare the entire picking hand and picking area during the tap.
  // The other hand is the only hand that should articulate on this note.
  const phase=moves.slice(0,3)
  const hand=async id=>(await sharp('figures/'+id+'.png').extract({left:300,top:266,width:470,height:234})
     .flatten({background:'#fff'}).removeAlpha().raw().toBuffer())
  const buffers=await Promise.all(phase.map(hand))
  function position(buf,lo,hi,bot,top){
   let xx=0,yy=0,n=0
   for(let y=top;y<bot;y++)for(let x=lo;x<hi;x++){
    let k=(y*470+x)*3
    if(buf[k]>161&&buf[k]-buf[k+1]>30&&buf[k+1]-buf[k+2]>22){
     xx+=x;yy+=y;n++
    }
   }
   assert(n>100)
   return [xx/n,yy/n]
  }
  const pick=buffers.map(b=>position(b,86,214,230,95))
  const delta=Math.max(...pick.map(p=>Math.hypot(p[0]-pick[0][0],p[1]-pick[0][1])))
  const ink=[];
  for(let i=1;i<=2;i++){
   let diff=0
   // Look at the actual finger area. This only checks that it changes.
   for(let y=29;y<97;y++)for(let x=308;x<367;x++){
    const k=3*(y*470+x)
    if(Math.abs(buffers[i][k]-buffers[i-1][k])>50)diff++
   }
   ink.push(diff)
  }
  assert(Math.min(...ink)>12,'Static fretting hand at '+h.frame)
  assert(delta<1.5,'Picking wrist moves at '+h.frame+' by '+delta)
  strokes.push([h.frame,m.string,m.from,m.to,phase.join(' '),delta.toFixed(2),...ink].join('\t'))
 }
 fs.writeFileSync('checks/hammer.tsv',['frame_0\tstring\tfrom\tto\tdrawings\tpick_hand_shift_px\tfret_area_changed_pixels_1\tfret_area_changed_pixels_2',...strokes].join('\n')+'\n')

 const loc=require('./props/locations.json')
 for(const id of new Set(frames.slice(start,musicEnd))){
  assert.deepEqual(loc.timing[id],loc.timing.BN1)
  const {data}=await sharp('cels/'+id+'.png').extract({left:0,top:875,width:1,height:130}).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  assert(data.some((v,i)=>i%4===3&&v>180),'Lead must leave left edge on '+id)
 }
 for(const id of new Set(frames.slice(start,cut.smoke+4))){
  const [,x,y]=loc.timing[id]
  const src=await sharp('figures/'+id+'.png').extract({left:x-1,top:y-1,width:3,height:3}).ensureAlpha().raw().toBuffer()
  assert(src.every((v,i)=>i%4!==3||v>180),'Jack anchor must meet the body on '+id)
 }
 assert(!loc.timing.idle)
 assert(!/<iframe|iframe_api|<script[^>]*https?:/i.test(fs.readFileSync('index.html','utf8')))
 if(review){
   const quiet=spawnSync(process.env.FF||'ffmpeg',['-v','error','-i','checks/review.mp4','-map','0:a:0','-af','atrim=start=5.45:end=63.75','-f','s16le','-ar','8000','-ac','1','-'],{maxBuffer:2e6})
   assert.equal(quiet.status,0)
   assert(quiet.stdout.length>920000 && quiet.stdout.every(sample=>sample===0),'Expected silence between effects')
 }else{
  const handsClip=spawnSync(process.env.FF||'ffmpeg',['-v','error','-i','Hammer-ons.mp4','-an','-vf','scale=32:18','-pix_fmt','gray','-f','rawvideo','-'],{maxBuffer:2e6})
  assert.equal(handsClip.status,0,String(handsClip.stderr))
  const expected=listed.reduce((sum,h)=>sum+h.frame-h.hammer.prep+24,0)
  assert.equal(handsClip.stdout.length,32*18*expected)
  console.log('Half-speed review frames',expected)
 }
 const old=cadence(paperTrack),current=cadence(cut)
 assert(current.longestExposure<=12&&current.posesInOrder>old.posesInOrder)
 assert.deepEqual(frames.slice(cut.impact,cut.reveal).filter((p,i,a)=>!i||a[i-1]!==p),['palm','AB1','AG1','AB2','AG2'])
 assert.equal(cut.fps,24)
 assert.deepEqual(hits.map(h=>[h.shape,h.strings,h.style]),paperTrack.hits.map(h=>[h.shape,h.strings,h.style]))
 console.log({old,current})
 console.log({length:frames.length/fps,frames:frames.length,celCount:art.size,meanLumaError:mean,maxLumaError:max,worst,maxAG2Error:seal,pitchedNotes:notes.length,cues:hits.length,hammer:hits.filter(h=>h.style==='hammer').length,pickedSection:(hits.find(h=>h.style==='down').frame-start)/fps})
})().catch(e=>{console.error(e);process.exitCode=1})
