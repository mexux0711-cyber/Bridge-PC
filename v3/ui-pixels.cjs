// Original procedural artwork for the HUD examples. No game assets.
const fs=require('node:fs'), z=require('node:zlib'), {join}=require('node:path')
function uint(i) {const b=Buffer.alloc(4);b.writeUInt32BE(i>>>0);return b}
function chunk(name,data) {
 const bytes=Buffer.concat([Buffer.from(name),data])
 let crc=0xffffffff
 for(const b of bytes){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
 return Buffer.concat([uint(data.length),bytes,uint(~crc)])
}
function write(file,n,color) {
 const bytes=[]
 for(let y=0;y<n;y++){
  bytes.push(0)
  for(let x=0;x<n;x++)bytes.push(...Buffer.from(color(x,y),'hex'))
 }
 fs.writeFileSync(join(__dirname,'../app/assets/img',file+'.png'),Buffer.concat([
  Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([uint(n),uint(n),Buffer.from([8,6,0,0,0])])),
  chunk('IDAT',z.deflateSync(Buffer.from(bytes))),chunk('IEND',Buffer.alloc(0))]))
}
write('sb_pixel',4,()=> 'ffffffff')
write('sb_gem',16,(x,y)=>{
 const d=Math.abs(7.5-x)+Math.abs(7.5-y)*.85
 return d>7?'00000000':d>6?'491825ff':y<6&&x<7?'ffd8baff':y<7?'ff675aff':x<8?'ed1934ff':'9e0b28ff'
})
