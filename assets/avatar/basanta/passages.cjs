// Crop whole recorded frames for close review. Each source frame is shown once.
// The audio stretches in time and retains pitch. One continuous cut per tap.
const fs=require('node:fs')
const {hits,fps}=require('./timeline.json')
const filters=[], labels=[]
for(const [i,h] of hits.filter(h=>h.hammer).entries()){
 const beg=h.hammer.prep-10, end=h.frame+14, length=2*(end-beg)/fps
 filters.push('[0:v]trim=start_frame='+beg+':end_frame='+end+',crop=560:320:940:210,setpts=2*(PTS-STARTPTS)[v'+i+']')
 filters.push('[1:a]atrim=start='+beg/fps+':end='+end/fps+',asetpts=PTS-STARTPTS,atempo=0.5,apad,atrim=duration='+length+',afade=t=in:d=0.025,afade=t=out:st='+(length-.07)+':d=0.07[a'+i+']')
 labels.push('[v'+i+'][a'+i+']')
}
filters.push(labels.join('')+'concat=n='+labels.length+':v=1:a=1[v][a]')
fs.writeFileSync('checks/hammer.ffgraph',filters.join(';\n')+'\n')
