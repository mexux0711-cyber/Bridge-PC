"""Exercise the PNG verification used by Project Diagnostics in offline Chromium."""
import json
import os
from pathlib import Path
import sys
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

root = Path(sys.argv[1] if len(sys.argv) > 1 else 'app/assets').resolve()
fixtures = Path(__file__).resolve().parent
site = 'https://diagnostics.test/'
source = (fixtures / 'block-rules-geometry.json').read_text(encoding='utf8')
client = (fixtures / 'block-rules-client.json').read_text(encoding='utf8')
expected = json.loads((fixtures / 'block-rules-repaired.json').read_text(encoding='utf8'))


def serve(route):
    url = route.request.url
    if not url.startswith(site):
        return route.abort()
    name = urlsplit(url).path.lstrip('/')
    if not name:
        return route.fulfill(content_type='text/html', body='<!doctype html><html lang="en"></html>')
    path = (root / name).resolve()
    if not path.is_relative_to(root) or path.suffix != '.js' or not path.is_file():
        return route.fulfill(status=404)
    return route.fulfill(body=path.read_bytes(), content_type='text/javascript')


test = r"""async ({source,client,alpha,fallback,invalid})=>{
 for(const api of ['pack-rules','validate','compat','script-files','bedrock-rules'])await import('/'+api+'.js');
 const {analyze,snapshot,plan}=await import('/quality-core.js');
 const c=document.createElement('canvas');c.width=c.height=16;
 const g=c.getContext('2d');g.fillStyle='#f00';g.fillRect(0,0,16,16);
 g.clearRect(15,15,1,1);g.globalAlpha=alpha;g.fillRect(15,15,1,1);
 const png=await new Promise(done=>c.toBlob(done,'image/png'));
 const atlas=JSON.stringify({texture_data:{dr_tdtd:{textures:'textures/blocks/tdtd'}}});
 const paths={'BP/blocks/tdtd.json':source,'RP/blocks.json':client,'RP/textures/terrain_texture.json':atlas,
  'RP/textures/blocks/tdtd.png':invalid?'broken':png,'RP/textures/blocks/unused.png':png};
 const read=[];
 const fs={
  async readdir(dir){
   const entries=new Map();
   for(const [path,value] of Object.entries(paths)){
    if(!path.startsWith(dir+'/'))continue;
    const [name,next]=path.slice(dir.length+1).split('/');
    entries.set(name,{name,kind:next?'directory':'file',getFile:()=>new File([value],name)});
   }
   return [...entries.values()];
  },
  async readFile(path){read.push(path);return new File([paths[path]],'tdtd.png',{type:'image/png'})}
 };
 globalThis.CreationFiles={root:(_,dir)=>dir};
 const ctx=await snapshot({fileSystem:fs,config:{get:()=>({targetVersion:'1.26.70'})}});
 const saved=globalThis.createImageBitmap;
 try{
  if(fallback)globalThis.createImageBitmap=undefined;
  const r=await analyze(ctx);
  const edits=plan(ctx.files,r.results);
  if(!invalid)await analyze(ctx);
  return {read,patched:edits.length?JSON.parse(edits[0].text):null};
 }finally{globalThis.createImageBitmap=saved}
}"""

if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROME'))
        try:
            page = browser.new_page(service_workers='block')
            page.route('**/*', serve)
            page.goto(site)
            for fallback in (False, True):
                for alpha, mode in [(1, 'opaque'), (0, 'alpha_test'), (0.5, 'blend'), (None, None)]:
                    result = page.evaluate(test, dict(source=source, client=client, alpha=alpha,
                                                     fallback=fallback, invalid=mode is None))
                    assert result['read'] == ['RP/textures/blocks/tdtd.png'], result
                    face = expected['minecraft:block']['components']['minecraft:material_instances']['*']
                    face['render_method'] = mode
                    assert result['patched'] == (expected if mode else None), result
            print('PNG decode, fallback, transparency, corrupt images and bounded reads passed.')
        finally:
            browser.close()
