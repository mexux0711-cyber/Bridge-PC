// Exercise only a throwaway test key. Read schema bytes directly from the target.
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto'),vm=require('node:vm');
const path=require('node:path'),cp=require('node:child_process');
const root=process.argv[2]||'app/assets';
const {publicKey,privateKey}=crypto.generateKeyPairSync('ec',{namedCurve:'prime256v1'});
const publicSPKI=publicKey.export({format:'der',type:'spki'}).toString('base64');
const source=fs.readFileSync(path.join(root,'definitions.js'),'utf8').replace(/const publicKey='[^']+';/,"const publicKey='"+publicSPKI+"';");
const db={},ctx={TextDecoder,crypto:crypto.webcrypto,URL,atob,localStorage:{setItem:(k,v)=>db[k]=v,getItem:k=>db[k]}};
vm.runInNewContext(source,ctx);
const d=ctx.SuperiorDefinitions;
function signed(x){
 const data=Buffer.from(JSON.stringify(x));
 return {payload:data.toString('base64'),signature:crypto.sign('sha256',data,{key:privateKey,dsaEncoding:'ieee-p1363'}).toString('base64')};
}
const pack={format:1,revision:1,target:'1.26.80',components:['block','entity','item'].map(kind=>({kind,id:'minecraft:verified_test',since:'1.26.80',schema:{type:'object',properties:{enabled:{type:'boolean'}}}}))};
function schemas(){
 const b=cp.execFileSync(process.env.PYTHON||'python',['-c',"from zipfile import ZipFile;import sys;sys.stdout.buffer.write(ZipFile(sys.argv[1]).read('packages/minecraftBedrock/schemas.json'))",path.join(root,'packages.zip')],{maxBuffer:64000000});
 return JSON.parse(b);
}
(async()=>{
 const item=signed(pack);
 await assert.rejects(d.install({...item,payload:item.payload+'AAAA'}));
 await assert.rejects(d.install(signed({...pack,extra:'js'})));
 await assert.rejects(d.install(signed({...pack,components:[{...pack.components[0],schema:{type:'object',$ref:'https://example.org'}}]})));
 await d.install(item);
 await assert.rejects(d.install(item));
 const docs=schemas();await d.apply(docs);
 const fixture={'minecraft:block':{permutations:[{components:{'minecraft:verified_test':{enabled:true}}}]}};
 assert.equal(d.inspect(fixture,'1.26.80').length,0);assert.equal(d.inspect(fixture,'1.26.70').length,1);
 fixture['minecraft:block'].permutations[0].components['minecraft:verified_test'].enabled='yes';
 assert.equal(d.inspect(fixture,'1.26.80').length,1);
 assert.equal(d.failed,false);assert.equal(d.current?.revision,1);
 for(const kind of ['block','entity','item']){
  const uri='file:///data/packages/minecraftBedrock/schema/'+kind+'/main.json';
  const all=docs[uri].allOf;
  for(const value of ['1.26.70','1.26.71','1.26.79','1.26.80','1.26.81','1.26.100','1.27.0']){
   const found=all.filter(x=>{
    const f=x.if?.properties?.format_version;return f?.enum?.includes(value)||f?.pattern&&new RegExp(f.pattern).test(value);
   });
   assert.equal(found.length,1,kind+' '+value);
   const ref=new URL(found[0].then.$ref,uri).href;
   const p=docs[ref].properties['minecraft:'+kind].properties;
   for(const group of [p.components,p.permutations?.items.properties.components,p.component_groups?.allOf.at(-1).additionalProperties].filter(Boolean)){
    const index=docs[new URL(group.allOf.find(r=>r.$ref?.includes('/components/')).$ref,ref).href];
    assert.equal(!!(index.allOf?.[0]||index).properties['minecraft:verified_test'],d.number(value)>=d.number('1.26.80'));
   }
  }
 }
 await d.install(signed({...pack,revision:2}));
 await d.restore(1);assert.equal((await d.history()).active,1);
 await d.restore(2);
 const name=Object.keys(db)[0],corrupt=JSON.parse(db[name]);corrupt.list[0].signature='bogus';db[name]=JSON.stringify(corrupt);
 await d.apply(schemas());assert.equal(d.failed,true);assert.equal(d.current.revision,1);
 await d.restore(0);assert.equal((await d.history()).active,0);
 console.log('Signed additions, schema routing, forged data rejection, downgrade protection, fallback and rollback passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
