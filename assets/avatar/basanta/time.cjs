// Each exposure is an intact drawing. The recording and its 109 markers
// are unchanged from take 05. The lesson supplies fingering and articulation.
const fs=require('node:fs'),assert=require('node:assert/strict')
process.chdir(__dirname)
const base=require('./take05.json')
const {fps,start,musicEnd,still,release,oneHand,smoke,sections,cues}=base
const frames=base.frames.slice(),hits=structuredClone(base.hits)
function ids(line){
 return line.trim().split(/\s+/).flatMap(token=>{
   const [id,count]=token.split('*')
   return Array(Number(count||1)).fill(id)
 })
}
const taken=new Set()
function put(frame,line){
 const pictures=ids(line)
 for(const [i,id] of pictures.entries()) {
   const f=frame+i
   assert(f>=start && f<musicEnd && !taken.has(f),'Overlap at '+f+' '+line)
   taken.add(f);frames[f]=id
 }
}
function after(i,offset,line){put(hits[i].frame+offset,line)}
function phrase(a,b,line){
 const d=hits[b].frame-hits[a].frame
 assert.equal(ids(line).length,d,'Length of phrase '+a+' to '+b+' should be '+d)
 after(a,0,line)
}
// Observations from bibekac's Basanta tutorial. The timestamps are lesson
// bookmarks, separate from h.sourceMs in the supplied recording.
// E is the G grip with its low string skipped. O leaves A free for the tap.
const bookmarks = {
 spread:[81,'Little finger on D4. Keep A3 and B3 down.'],
 resolve:[98,'Lift the little finger, then press D2 with the index.'],
 change:[209,'Keep the ring finger on B3. Move the index from D2 to A2.'],
 bass:[211,'Keep A2 down. The middle finger lands on A3, then the index relaxes.'],
 openD:[180,'Keep A3 and B3 down. Tap D2 with the index.'],
 openA:[186,'Let the A string ring open. The index taps fret 2.'],
 slap:[297,'Hold the pinky through the slap and start of the upstroke.'],
 chord:[302,'Lift the pinky and bring the index down to D2.'],
 repeat:[319,'Keep B3 down. Lift the index for open A, then tap A2.'],
 move:[321,'Move the middle finger from the bass edge to A3 and back.'],
 ring:[324,'The index holds A2 while the ring finger stays on B3.'],
}
function passage(i){
 if(i<3||i>=14&&i<=17)return 'spread'
 if(i<6||i>=18&&i<=20)return 'resolve'
 if(i<=8)return 'change'
 if(i<=13)return 'bass'
 if(i<=23)return 'openD'
 if(i<=28)return 'openA'
 if(i>=29&&i<=48||i>=70&&i<=89){
   const count=(i>=70?i-70:i-29)%10
   return count<4?'slap':'chord'
 }
 if([49,50,51,58,59,60,90,91,92,101,102,103].includes(i))return 'repeat'
 if(hits[i].shape==='C'||hits[i-1].shape==='C')return 'move'
 return 'ring'
}


// Anchor the ring on B3. Keep the pick parked once the A string sounds.
for (const i of [25,50,59,91,102]){
  phrase(i-1,i,i===25?'K1 N1 AK1 BL1*4 BL2':'K1 N1 AK1 BL1 BL2')
  after(i,0,i===25?'BL3*5':'BL3*2')
}
// The slap sits between two upstrokes. Keep the extended pinky on the
// initial return. Let go as the plectrum clears G so D can ring open in
// the recording. The index reaches D2 on the following Cadd9.
for(const i of [32,42,73,83]){
 const m=hits[i-1].frame, t=hits[i].frame, d=hits[i+1].frame
 put(m+2,t-m===6?'AY3 J2 AH1 BN3':'AY3 AH1 BN3')
 put(t,d-t===6?'BN2 BQ1 AI1 AI2 AI3 Y1':'BN2 BQ1 AI2 AI3 Y1')
 hits[i].releasePinky=t+1
}
// Matched full figures for each arm position in the two main strumming loops.
const replacement={
 AU1:'BQ2', Z3:'BQ3',
 X1:'BN1', X2:'BN2', X3:'BN3',
 Y1:'BH1', Y2:'BH2', Y3:'BH3',
 AK1:'BI1', AK2:'BI2', AK3:'BI3',
 AI3:'BJ1', AH3:'BJ2', AA2:'BJ3',
 AJ2:'BM1', M2:'BM2', N3:'BM3',
 AI1:'BO1', AH1:'BO2', J2:'BO3',
 O3:'BP1', K3:'BP2', M3:'BP3',
 O2:'BK1', K2:'BK2', N2:'BK3',
}
for(let i=start;i<release;i++) frames[i]=replacement[frames[i]]??frames[i]
const fingers={
 X:['','2','4','','3',''],Y:['','2','1','','3',''],O:['','','','','3',''],
 E:['','1','','','3',''],C:['','2','','','3','']
}
const hammerLog=[]
for(const [i,h] of hits.entries()){
 h.id=frames[h.frame]
 h.fingers=[...fingers[h.shape]]
 h.lesson=passage(i)
 if(h.style!=='hammer')continue
 const prev=hits[i-1],k='EADGBe'.indexOf(h.strings)
 assert(prev.strings.includes(h.strings))
 const from=base.shapes[prev.shape].tab[k],to=base.shapes[h.shape].tab[k]
 const finger={1:'Index',2:'Middle'}[h.fingers[k]]
 const motion=frames.slice(h.frame-2,h.frame+2)
 assert(finger&&to>from)
 assert.equal(new Set(motion.slice(0,3)).size,3)
 assert.equal(motion[2],motion[3])
 h.hammer={string:h.strings,from,to,finger,prep:prev.frame,landing:h.frame}
 hammerLog.push({time:h.sourceMs,frame:h.frame,...h.hammer,drawings:motion.join(' ')})
}
assert.equal(hammerLog.length,7)

const sync=['cue_1\tgesture\tdrawing\tsource_ms\tframe_0\terror_ms']
for (const [i,h] of hits.entries()) {
 const error=1000*h.offset/fps-(h.sourceMs-hits[0].sourceMs)
 assert(Math.abs(error)<=500/fps,'marker '+i+' error '+error)
 sync.push([i+1,h.style,h.id,h.sourceMs,h.frame,error.toFixed(2)].join('\t'))
}
const clip={...base,frames,cues,hits,sections,smoke,release,oneHand,still,bookmarks}
for(const id of new Set(frames))assert(fs.existsSync('figures/'+id+'.png'),'Missing drawing '+id)
const holds=['frame_0\tduration\tdrawing']
for(let i=0;i<frames.length;){
 let j=i+1
 while(frames[j]===frames[i])j++
 holds.push([i,j-i,frames[i]].join('\t'))
 i=j
}
fs.writeFileSync('checks/sync.tsv',sync.join('\n')+'\n')
fs.writeFileSync('checks/holds.tsv',holds.join('\n')+'\n')
fs.writeFileSync('checks/hammer.json',JSON.stringify(hammerLog,null,2)+'\n')
fs.writeFileSync('timeline.json',JSON.stringify(clip,null,2)+'\n')
fs.writeFileSync('timeline.js','window.clip = '+JSON.stringify(process.argv.includes('--mix')?{...clip,mixed:true}:clip)+';\n')
fs.writeFileSync('frames.ffconcat','ffconcat version 1.0\n'+frames.map(id=>"file 'cards/"+id+".png'\n").join(''))
console.log({frames:frames.length,duration:frames.length/fps,cues:hits.length,illustrations:new Set(frames).size,still,release,oneHand,smoke,hammerLog})
