"""Check viewport mouse and touch paths against the real canvas and Brisa assets."""
import argparse
import base64
from pathlib import Path
import json
import os
import zipfile

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
FIXTURE = ROOT / 'v3' / 'fixtures' / 'brisa_look.animation.json'


def assets_for_test():
    with zipfile.ZipFile(ROOT / 'examples' / 'Brisa.brproject') as z:
        geometry = json.loads(z.read('RP/models/entity/brisa.geo.json'))['minecraft:geometry'][0]
        texture = 'data:image/png;base64,' + base64.b64encode(z.read('RP/textures/entity/brisa_skin_1.png')).decode()
    clip = json.loads(FIXTURE.read_text('utf8'))['animations']['animation.brisa.brisa.look_around']
    assert sum(len(track) for channels in clip['bones'].values() for track in channels.values()) == 39
    return [geometry, texture, clip]


def run(browser, mobile, path, output):
    assets = Path(path)
    def read(name):
        if assets.is_file():
            with zipfile.ZipFile(assets) as z:
                return z.read(('assets/' if mobile else 'BridgePC/assets/')+name).decode()
        return (assets/name).read_text('utf8')
    page=browser.new_page(is_mobile=mobile,has_touch=mobile,viewport={'width':360,'height':350} if mobile else {'width':640,'height':560})
    errors=[]
    page.on('pageerror',lambda exc: errors.append(str(exc)))
    page.set_default_timeout(5000)
    page.set_content('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body,html,#rig{height:100%;margin:0}</style><div id="rig"></div>')
    page.add_style_tag(content=read('entity-view.css'))
    page.add_script_tag(content=read('entity-view.js'))
    page.evaluate("""async ([geometry,texture,animation])=>{
        const image=new Image(); image.src=texture; await image.decode();
        window.v=SuperiorEntityView.mount(document.querySelector('#rig'),{});
        window.animation=animation;window.geometry=geometry;
        window.events=[];window.frameLog=[];
        window.edit={bone:null,channel:'rotation',axis:1,
          onPick(name){events.push(['pick',name]);edit.bone=name;v.update({edit})},
          onTime(...args){frameLog.push(args)},
          onDrag(phase,axis,delta){
            events.push([phase,axis,delta]);
            if(phase==='move')v.update({override:[{bone:edit.bone,channel:'rotation',value:[-5,22+delta,-6]}]})
            if(['cancel','end'].includes(phase))v.update({override:null});
          }
        };
        v.update({geometry,texture:image,animation,edit,time:.8,running:false,loop:true});
        const canvas=document.querySelector('canvas');
        canvas.addEventListener('pointerdown',e=>window.pointer=e.pointerId);
        window.closest=(name)=>{
          const rect=canvas.getBoundingClientRect();
          const all=[];
          for(let y=2;y<rect.height;y+=3)for(let x=2;x<rect.width;x+=3){
            if(v.pick(x,y)===name)all.push([x+rect.x,y+rect.y])
          }
          return all[Math.floor(all.length*.55)]
        };
        window.green=()=>{
           const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
           const d=ctx.getImageData(0,0,w,h).data,rect=canvas.getBoundingClientRect();
           let best=-1,row=0;
           for(let k=0;k<d.length;k+=4){
             if(d[k]===118&&d[k+1]===226&&d[k+2]===164&&k/4%w>best){best=k/4%w;row=Math.floor(k/4/w)}
           }
           return best<0?null:[rect.x+best*rect.width/w,rect.y+row*rect.height/h]
        }
    }""",assets_for_test())
    page.wait_for_function("frameLog.length>0&&closest('head')")
    if mobile:page.touchscreen.tap(*page.evaluate("closest('head')"))
    else: page.mouse.click(*page.evaluate("closest('head')"))
    page.wait_for_function("events[0]?.[0]==='pick'&&events[0][1]==='head'&&green()")
    assert page.locator('.sev-line').is_hidden()
    out='mobile' if mobile else 'pc'
    page.screenshot(path=str(output / (out+'.png')))
    x,y=page.evaluate("green()")
    if mobile:
        cdp=page.context.new_cdp_session(page)
        def touch(kind,*points):
            cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[{'id':i+1,'x':pt[0],'y':pt[1]} for i,pt in enumerate(points)]})
        touch('touchStart',(x,y))
        touch('touchMove',(x-5,y+15))
        page.wait_for_function("events.some(e=>e[0]==='move')")
        touch('touchStart',(x-5,y+15),(x-70,y-30))
        touch('touchMove',(x-5,y+15),(x-95,y-40))
        touch('touchEnd')
        page.wait_for_function("events.at(-1)[0]==='cancel'")
        assert page.evaluate('v.scene("zoom")>1')
        page.evaluate("v.camera('perspective')")
    else:
        page.mouse.move(x,y)
        page.mouse.down()
        page.mouse.move(x-5,y+20,steps=3)
        page.mouse.up()
        page.wait_for_function("events.at(-1)[0]==='end'")
        assert page.evaluate("Math.abs(events.at(-1)[2])>0.01")
        page.mouse.move(x,y)
        page.mouse.down()
        page.mouse.move(x-5,y+20)
        page.keyboard.press('Escape')
        page.mouse.up()
        page.wait_for_function("events.at(-1)[0]==='cancel'")
        page.mouse.move(x,y)
        page.mouse.down()
        page.mouse.move(x-5,y+20)
        page.evaluate("document.querySelector('canvas').releasePointerCapture(window.pointer)")
        page.mouse.move(x-4,y+2)
        page.mouse.up()
        page.wait_for_function("events.filter(e=>e[0]==='cancel').length===2")
        page.mouse.move(40,120)
        page.mouse.down()
        page.mouse.move(10,140)
        page.mouse.up()
        page.mouse.wheel(0,-60)
        page.wait_for_function("v.scene('zoom')>1&&v.scene('yaw')!==.63")
    page.evaluate("""()=>{
       window.camera=[v.scene('yaw'),v.scene('zoom')];const copy=structuredClone(animation);
       copy.bones.head.rotation['0.80'][1]=30; v.update({animation:copy});
    }""")
    page.evaluate("()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))")
    assert page.evaluate("v.playback().time===.8&&v.scene('zoom')===camera[1]&&v.scene('yaw')===camera[0]")
    page.evaluate("v.update({time:2.98,running:true,speed:1})")
    page.wait_for_function("frameLog.some(([time,running])=>running&&time<.2)")
    page.evaluate("v.update({time:3,running:false})")
    page.wait_for_function("frameLog.at(-1)[0]===3")
    assert page.evaluate("v.playback().time===3")
    page.evaluate("v.update({edit:null,animation:null})")
    page.evaluate("v.update({animation,running:false})")
    assert page.locator('.sev-line').is_visible()
    print(out, 'picking, projected Y rotation, cancellation, preserved cursor, camera and loop passed', flush=True)
    page.evaluate("v.dispose()")
    assert not page.locator('canvas').count()
    assert not errors,errors
    page.close()

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ('mobile', 'desktop'):
        parser.add_argument(name, nargs='?', type=Path, default=ROOT / 'app' / 'assets')
    parser.add_argument('--out', type=Path, default=ROOT / 'build' / 'qa20' / 'viewport')
    args = parser.parse_args()
    args.out.mkdir(exist_ok=True, parents=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROME'))
        try:
            run(browser, False, args.desktop, args.out)
            run(browser, True, args.mobile, args.out)
        finally:
            browser.close()
