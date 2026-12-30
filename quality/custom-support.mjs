// Superior Bridge • IMe and Hirxs • GPL-3.0
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const {commands,firstError,summary}=await import(pathToFileURL(resolve(process.argv[2]||'app/assets','custom-block-ui.js')))
const b={id:'moon:desk',path:'pack/blocks/desk.json',format:'1.26.50'}
const use={id:'dr:music_producer',status:'unreachable'}
const row={level:'error',category:'Scripting',message:'[Scripting:error] callback failed dr:music_producer C:/Users/Owner/Downloads/project.js other@example.org token=123'}
const err=firstError([ {...row,message:'something unrelated'},row ],b,[use])
assert.equal(err,row)
assert.deepEqual(commands(b),['/give @s moon:desk','/setblock ~ ~1 ~ moon:desk'])
assert.deepEqual(commands({...b,id:'moon:desk\n/say bogus'}),[])
const msg=summary(b,{target:'1.26.70',server:'2.0.0'},[use],'event',err)
for(const v of [b.id, use.id,b.format,'1.26.70','2.0.0',b.path,'event','Scripting'])assert(msg.includes(v),v)
for(const v of ['Owner','token','@example','Downloads'])assert(!msg.includes(v))
assert(!summary({...b,path:'C:/Users/Name/work/abc.json'},{},[],'editor').includes('Name'))
console.log('Support summary uses the block ID and excludes private paths and log payloads')
