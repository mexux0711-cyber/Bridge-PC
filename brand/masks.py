"""Check the compiled PNG layers and preview common masks without a device.

Usage: python brand/masks.py path/to/SuperiorBridge-2.7.54-beta12.apk
Requires Playwright and CHROME. No images or scripts are fetched.
"""
from base64 import b64encode
import hashlib
import json
import os
from pathlib import Path
import sys
from zipfile import ZipFile

from playwright.sync_api import sync_playwright

APK = Path(sys.argv[1])
OUT = Path('build/review')
OUT.mkdir(parents=True,exist_ok=True)
with ZipFile(APK) as z:
    layers = []
    for suffix in ('ic_foreground.png','ic_monochrome.png'):
        (path,) = [entry for entry in z.namelist() if entry.startswith('res/') and entry.endswith('/'+suffix)]
        layers.append('data:image/png;base64,' + b64encode(z.read(path)).decode())

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'))
    page = browser.new_page(viewport={'width':972,'height':544}, device_scale_factor=1)
    page.set_content("""<!doctype html><html lang=en><meta charset=utf-8>
      <style>
      * { box-sizing:border-box }
      body { margin:0; background:#f7f7fa; color:#151517; font:16px 'Segoe UI',sans-serif }
      header { padding:27px 44px 26px; font-size:25px; font-weight:650; letter-spacing:-.4px }
      main { display:grid; grid-template-columns:repeat(4,1fr); text-align:center }
      section { display:grid; place-items:center; gap:12px; padding:18px 0 24px }
      .plate { width:144px;height:144px;overflow:hidden;background:#101010;position:relative }
      .plate div { width:216px;height:216px;position:absolute;top:-36px;left:-36px;background-size:contain }
      .themed { background:#222226;color:#fafafa }
      .themed .plate { background:#f5d5d9 }
      .themed .plate div { background:#611925;mask-size:contain;mask-repeat:no-repeat }
      span { color:#717177;font-size:16px;float:right;font-weight:400;margin-top:7px }
      </style><header>Superior Bridge <span>Android · Adaptive icon mask preview</span></header><main></main>""")
    result=page.evaluate("""async layers=>{
      const stats=[]
      for (let k=0;k<2;k++) {
        const img=new Image()
        img.src=layers[k]
        await img.decode()
        if(img.width!==432 || img.height!==432) throw Error('Expected xxxhdpi layers')
        const canvas=document.createElement('canvas')
        canvas.width=canvas.height=432
        const ctx=canvas.getContext('2d')
        ctx.drawImage(img,0,0)
        const rgba=ctx.getImageData(0,0,432,432).data
        let radius=0,count=0
        for(let y=0;y<432;y++)for(let x=0;x<432;x++){
          if(!rgba[(y*432+x)*4+3])continue
          count++
          const r=Math.hypot(Math.abs(x-215.5)+.5,Math.abs(y-215.5)+.5)
          radius=Math.max(radius,r)
        }
        if(count===0 || radius>132) throw Error('Layer outside the 66 dp circle or empty')
        stats.push({layer:k?'monochrome':'foreground',nontransparent:count,radiusDp:radius/4})
        // At 2 display pixels per dp the 72 dp viewport masks the 108 dp canvas.
        for(const [label,shape] of [['Circle','50%'],['Rounded square','24%'],['Squircle','smooth'],['Teardrop','50% 50% 12% 50%']]){
          const el=document.createElement('section')
          if(k)el.className='themed'
          const plate=document.createElement('div')
          plate.className='plate'
          if(shape==='smooth'){
            plate.style.clipPath='path("M72 0 C131 0 144 13 144 72 S131 144 72 144 S0 131 0 72 S13 0 72 0 Z")'
          }else plate.style.borderRadius=shape
          const glyph=document.createElement('div')
          glyph.style[k?'maskImage':'backgroundImage']='url("'+img.src+'")'
          plate.appendChild(glyph)
          el.append(plate,document.createTextNode(k?'Themed · '+label:label))
          document.querySelector('main').appendChild(el)
        }
      }
      return stats
    }""",layers)
    page.screenshot(path=OUT/'adaptive.png',full_page=True)
    browser.close()

record = dict(apkSha256=hashlib.sha256(APK.read_bytes()).hexdigest(),
              layers=result, safeDiameterDp=66, physicalLauncherVerified=False)
(OUT/'adaptive.json').write_text(json.dumps(record,indent=2)+'\n',encoding='utf-8')
print(record)
