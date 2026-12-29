// Superior Bridge · IMe and hirxs · GPL-3.0
// Type-check actual generated modules, not handwritten API approximations.
// Resolve TypeScript locally or use the path supplied in TSC_LIB. No downloads.
'use strict';
const ts=require(process.env.TSC_LIB||'typescript');
const path=require('node:path');
const assert=require('node:assert/strict');
require('../app/assets/flow-engine.js');
require('../app/assets/flow-model.js');
require('../app/assets/ui-forms.js');
const F=SBForms;
const dir=path.resolve(__dirname,'../script-update/types');
const file=p=>path.resolve(__dirname,p).replaceAll('\\','/');
const icon={texture:'textures/ui/ok',pack:'ed7e36c1-2992-430f-92d4-422e895e2429'};
const normalize=s=>s.replaceAll('\\','/');
let count=0;
for(const [api] of Object.entries(F.versions)){
 const minor=Number(api.split('.')[1]);
 const keys=['players','menu','dialogue','form'];
 if(minor)keys.push('shop','settings','calculator','category','confirm','score');
 const documents=keys.map(k=>({...F.template(k),uiVersion:api}));
 const modal=documents.find(d=>d.form==='ModalFormData');
 for(const type of F.types(modal))modal.items.push(F.control(type,'field_'+type));
 if(minor){
  const all=F.template('dynamic','dynamic');
  all.uiVersion=api;
  all.items=F.types(all).map(type=>{
   const i=F.control(type,'input_'+type);
   if(type==='image')Object.assign(i,icon,{action:'message',message:'Icon'});
   if(type==='label'||type==='button')i.translate='sb.form.'+type;
   if(type==='header')Object.assign(i,{translate:'sb.form.score',bind:{source:'$score',property:'text',op:'value'}});
   if(minor>=3&&type==='button')Object.assign(i,icon);
   if(minor>=3&&['label','header','textField','slider','toggle','dropdown'].includes(type))i.tooltip='Hint';
   return i;
  });
  for(const action of F.actions){
   const button={...F.control('button','click_'+action),action,tooltip:'Test',item:'minecraft:apple',amount:1,price:2,
    objective:'coins',failure:'Failed',target:'input_label',actionValue:'hello'};
   if(action==='set')Object.assign(button,{actionValue:true,target:'input_toggle'});
   if(['enable','disable'].includes(action))button.target='input_toggle';
   if(action==='open')button.target='settings';
   if(action==='message')button.condition={source:'input_toggle',op:'eq',value:true};
   if(action==='buy')button.condition={source:'$score',op:'gte',value:1};
   all.items.push(button);
  }
  documents.push(all);
  for(const doc of documents)if(doc.kind==='ddui'){
   doc.onOpen={action:'message',message:'Open'};
   doc.onClose={action:'sound',actionValue:'random.orb'};
  }
  if(minor>=3)Object.assign(documents.find(d=>d.form==='MessageBox').items[0],icon);
  if(minor>=4)documents.find(d=>d.form==='MessageBox').items.push(F.control('button','third'));
 }
 const virtual=new Map();
 for(const doc of documents)for(const ext of ['js','ts']){
  const sample={...doc,path:'BP/scripts/'+doc.id+'.'+ext};
  const plan=F.generate(sample);
  assert.deepEqual(plan.issues.filter(x=>x.severity==='error'),[],JSON.stringify(plan.issues));
  virtual.set(file(doc.id+'_'+ext+'.'+ext),plan.source);count++;
 }
 for(const server of ['2.0.0','2.12.0']){
 const opts={target:ts.ScriptTarget.ES2021,module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,
  skipLibCheck:true,allowJs:true,checkJs:true,noEmit:true,strict:true,types:[],
  paths:{
   '@minecraft/server':[path.join(dir,'server-'+server+'.d.ts')],
   '@minecraft/server-ui':[path.join(dir,'server-ui-'+api+'.d.ts')],
   '@minecraft/common':[path.join(dir,'common-1.3.0.d.ts')]
  }};
 const host=ts.createCompilerHost(opts),read=host.readFile,exists=host.fileExists;
 host.readFile=p=>virtual.get(normalize(p))??read(p);
 host.fileExists=p=>virtual.has(normalize(p))||exists(p);
 const program=ts.createProgram([...virtual.keys()],opts,host);
 const issues=ts.getPreEmitDiagnostics(program).filter(d=>!(d.file?.fileName?.endsWith('.js')&&[7006,7034,7005,7053].includes(d.code)));
 if(issues.length){
  console.log('server-ui '+api+', server '+server);
  process.stderr.write(ts.formatDiagnostics(issues.slice(0,20),host));
  process.exitCode=1;
 }
 }
}
if(!process.exitCode)console.log('TypeScript '+ts.version+' verified '+count+' generated modules with the five pinned stable UI releases against server 2.0.0 and 2.12.0.');
