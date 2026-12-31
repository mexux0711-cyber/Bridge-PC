import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
for(const k of ['script-files','bedrock-rules','blocks','block-visual','block-preview','creation-files'])await import(pathToFileURL(resolve(process.argv[2]||'app/assets',k+'.js')))
const B=BedrockBasics.block,base={id:'dr:bell',name:'Bell',slug:'bell',namespace:'dr',texture:'obsidian',light:5,seconds:2.5,format_version:'1.26.70'},six='minecraft:sixteen_way_rotation',half='minecraft:vertical_half',b='minecraft:block',g='minecraft:geometry',tf='minecraft:transformation',pp='minecraft:placement_position',pd='minecraft:placement_direction',c='minecraft:cardinal_direction',face='minecraft:block_face',light='minecraft:light_emission';
let attempts=0,errors=0;
for(const orientation of [4,16])for(const rotateModel of [true,false])for(const slab of [true,false])for(const rotation of [0,90,180,270]){
 const o={...base,visual:{orientation,rotateModel,verticalHalf:true,slab,rotation,blockFace:true,permutations:[{state:half,value:'top',light:12,texture:'gold_block',rotation:90},{state:orientation===16?six:c,value:orientation===16?'4':'west',rotation:270},{state:face,value:'south',rotation:0,light:6},{state:half,value:'bottom',light:8}]}};
 const body=B.build(o)[b];
 for(const i of B.placementStates(o.visual)[0].values.split(','))for(const side of ['top','bottom'])for(const dir of B.directions){
 const on={[orientation===16?six:c]:i,[half]:side,[face]:dir};
 const matches=body.permutations.filter(({condition})=>condition.split(' && ').every(piece=>{const [,state,value]=piece.match(/'([^']+)'\) == '?([^']+)/);return on[state]===value}))
 const active=Object.assign({},body.components,...matches.map(b=>b.components)),view=BlockPreview.state(o,on);
 const T=active[tf]||{},degs=T.rotation?.[1]||0,angle=degs+(active[g]?.n_way_visual_rotation?.y?180-22.5*Number(i):0),lift=Math.round((T.translation?.[1]||0)*16)
 const actualTexture=active['minecraft:material_instances']?.['*'].texture;
 if((view.rotation-angle)%360!==0||view.light!==active[light]||(view.lift||0)!==lift||actualTexture!==(view.texture||o.texture)||(degs-(view.boxRotation??view.rotation))%360!==0)errors++;
 attempts++;
 }
}
console.log({attempts,errors})

if(errors||attempts!==3840)process.exitCode=1
