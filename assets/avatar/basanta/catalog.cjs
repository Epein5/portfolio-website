const fs=require('node:fs'),path=require('node:path')
process.chdir(__dirname)
const {frames,cues,hits,fps}=require('./timeline.json'), {poses}=require('./poses.json')
let files=fs.readdirSync('raw').filter(n=>n.endsWith('.png')).sort()
let summary=['# Basanta · original artwork and prompts','',
'The built-in image generation tool made each complete figure on white paper. Prompts list input names in order. Links lead to bundled sources. Plain names refer to working crops or private references. The artwork and exposure tables are sufficient for playback and export.','',
'The five views supplied the identity. The [approved front](keys/front.png), four lift drawings and [palm contact](keys/low.png) also play directly. Read the [workflow](WORKFLOW.md) for timing and the instrument, music and gesture references.','',
'| Sheet | Drawings in the cut | Input order | Prompt |','| --- | --- | --- | --- |']
for(let name of files){
 let label=name.split('.')[0],p='raw/'+label+'.txt',sheet='raw/'+name
 let ids=Object.keys(poses).filter(id=>poses[id].file===sheet&&frames.includes(id))
 const refs=fs.readFileSync(p,'utf8').split('\n\n')[1].split('\n').map(s=>{
   if(s==='private face reference')return 'Private face reference'
   const ref=path.normalize(s)
   return fs.existsSync(ref)?'['+path.basename(ref)+']('+ref+')':path.basename(ref)
 }).join(' · ')
 summary.push('| ['+label+']('+sheet+') | '+(ids.join(', ')||'Study only')+' | '+refs+' | [Read]('+p+') |')
}
summary.push('', '## Guitar cable', '',
 'Each prop sheet contains complete drawings on transparency. The three variations use the standing lead as their only reference. See [plug positions and sheet crops](props/locations.json).', '',
 '| Sheet | Use | Source | Prompt |', '| --- | --- | --- | --- |')
for(const [sheet,role] of Object.entries({Lead:'Standing and playing',Lift:'Three low positions',Slack:'Two upright positions',Reel:'Three exit positions'})){
 const src='props/'+sheet
 for(const ext of ['.png','.txt'])if(!fs.existsSync(src+ext))throw Error('Missing drawing or prompt '+src+ext)
 const ref=sheet==='Lead'?'Text only':'[Lead](props/Lead.png)'
 summary.push('| ['+sheet+']('+src+'.png) | '+role+' | '+ref+' | [Read]('+src+'.txt) |')
}
fs.writeFileSync('PROMPTS.md',summary.join('\n')+'\n')
let exp=['frame_0\tseconds\tdrawing\tcue']
frames.forEach((id,i)=>exp.push([i,(i/fps).toFixed(4),id,cues.findLast(c=>c.frame<=i).text].join('\t')))
fs.writeFileSync('exposure.tsv',exp.join('\n')+'\n')
let score=['frame_0\tseconds\tdrawing\tshape\tgesture\tstrings\tcapo_relative\tphysical_frets\tpitches\tfingers_EADGBe\tlesson_s\tpinky_release_frame_0']
for(let h of hits)score.push([h.frame,(h.frame/fps).toFixed(4),h.id,h.shape,h.style,h.strings,h.notes.map(n=>n.fret).join(','),h.notes.map(n=>n.physicalFret||'capo').join(','),h.notes.map(n=>n.note).join(','),h.fingers.map(x=>x||'-').join(''),require('./timeline.json').bookmarks[h.lesson][0],h.releasePinky??'-'].join('\t'))
fs.writeFileSync('score.tsv',score.join('\n')+'\n')
