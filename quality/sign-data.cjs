// Offline maintainer command. A release reviewer provides an external signing
// key on stdin. Neither the scheduled audit nor app builds call this command.
const fs=require('node:fs'),crypto=require('node:crypto');
require('../app/assets/definitions.js');
(async()=>{
 if(process.argv.length!==5||process.argv[2]!=='--reviewed')throw Error('Usage: node quality/sign-data.cjs --reviewed reviewed.json output.json < external-private-key.pem');
 const file=process.argv[3],out=process.argv[4];
 if(fs.statSync(file).size>240000)throw Error('Review input too large');
 const data=SuperiorDefinitions.check(JSON.parse(fs.readFileSync(file,'utf8')));
 const raw=Buffer.from(JSON.stringify(data));
 const signature=crypto.sign('sha256',raw,{key:fs.readFileSync(0),dsaEncoding:'ieee-p1363'});
 const envelope={payload:raw.toString('base64'),signature:signature.toString('base64')};
 await SuperiorDefinitions.verify(envelope);
 fs.writeFileSync(out,JSON.stringify(envelope)+'\n',{flag:'wx'});
 console.log('Verified signed revision',data.revision,'for',data.target);
})().catch(()=>{console.error('Check reviewed data, signing key and output path. No new update published.');process.exitCode=1});
