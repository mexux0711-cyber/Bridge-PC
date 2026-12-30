// Superior Bridge · GPL-3.0. Keep the offline index honest on both platforms.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {webcrypto} from 'node:crypto';
if(!globalThis.crypto)globalThis.crypto=webcrypto;
const root=process.argv[2]||'app/assets';
const data=p=>readFile(root+'/'+p);
const store=await import('data:text/javascript;base64,'+(await data('library-store.js')).toString('base64'));
const index=store.validateIndex(JSON.parse(await data('library-index.json')));
assert(index.items.some(r=>r.identifier==='brisa:brisa'));
for(const row of index.items){
 const bytes=await data(row.file);
 assert.equal(bytes.byteLength,row.size);
 assert.equal(await store.sha(bytes),row.hash);
 const {manifest,files}=JSON.parse(bytes);
 for(const key of ['id','identifier','target','type','author','description','name','version','license'])assert.equal(row[key],manifest[key]);
 assert.equal(manifest.origin,'');
 for(const [i,f] of files.entries()){
  assert.equal(f.path,manifest.files[i].path);
  assert.equal(await store.sha(Buffer.from(f.data,'base64')),manifest.files[i].sha256);
 }
 for(const patch of [{license:''},{file:'../README.md'},{size:0},{size:36*1024*1024},{type:'remote'},{hash:'abcd'},{version:'1e3'}])
  assert.throws(()=>store.validateIndex({...index,items:[{...row,...patch}]}));
 assert.throws(()=>store.validateIndex({...index,items:[row,row]}));
}
assert(store.compare('1.26.9','1.26.70')<0);
for(const invalid of ['ZIP','superior-library-backup/1\n00000002[]','superior-library-backup/1\n99999999'])
 await assert.rejects(store.readBackup(new Blob([invalid]),()=>assert.fail('unexpected decoder')));
console.log('Offline library index, files, metadata, digests, malformed backups and version order passed.');
