"""Offline Chromium regression tests for the actual isolated editing surface."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
import json

ASSETS = Path(__file__).resolve().parents[1] / 'app/assets'
BOOT = r"""
css => {
 const root=document.getElementById('host').attachShadow({mode:'open'})
 const host=document.createElement('main'),style=document.createElement('style')
 host.style.cssText='position:absolute;inset:0;overflow:hidden'
 style.textContent=css
 root.append(style,host)
 const state=window.st={root,host,picks:[],edits:0,drag:[],events:[],menu:[],inspections:[],drops:[],zoom:1}
 const test=document.createElement('canvas');test.width=32;test.height=32
 const ctx=test.getContext('2d')
 ctx.fillStyle='#fff';ctx.fillRect(0,0,32,32)
 ctx.fillStyle='#fe253c';ctx.fillRect(6,8,8,10)
 const url=state.url=test.toDataURL('image/png')
 const api=state.api=SBCanvas.create(host,{
  select(ids){state.options.selected=ids;state.picks.push(ids);update()},
  change(next){state.edits++;state.doc=next;update()},
  interact(id,value){
   state.events.push([id,value])
   const el=state.doc.items.find(i=>i.id===id)
   if(el)el.value=value
   update()
  },
  drag(active){state.drag.push(active)},
  texture(){return url},
  context(id,x,y){state.menu.push([id,x,y])},
  inspect(id){state.inspections.push(id)},
  drop(type,x,y){state.drops.push([type,x,y])},
  zoom(z){state.zoom=z}
 })
 function update(){api.render(state.doc,state.options)}
 window.show=(next,options={})=>{
  state.doc=next
  state.options={selected:[],snap:false,grid:0,...options}
  update()
 }
 window.update=update
 window.demo=()=>show({kind:'json',id:'demo',width:480,height:270,items:[
  {id:'root',parent:null,type:'panel',from:'top_left',to:'top_left',w:'100%',h:'100%'},
  {id:'heading',parent:'root',type:'label',text:'Test',x:20,y:25,w:70,h:30,from:'top_left',to:'top_left'},
  {id:'image',parent:'root',type:'image',texture:'textures/ui/demo',x:155,y:40,w:42,h:42,from:'top_left',to:'top_left'},
  {id:'count',parent:'root',type:'label',text:'#level_number',bindings:[{binding_name:'#level_number'}],x:320,y:124,w:45,h:17,from:'top_left',to:'top_left'},
  {id:'bottom',parent:'root',type:'label',text:'Lock',x:20,y:160,w:75,h:25,from:'top_left',to:'top_left',locked:true}
 ]},{values:{'#level_number':9}})
 window.forms=preview=>show({kind:'ddui',id:'settings',title:'Settings',width:480,height:270,
  items:[
   {id:'hdr',type:'header',text:'Players'},
   {id:'toggle',type:'toggle',text:'Active',value:false},
   {id:'slider',type:'slider',text:'Volume',min:0,max:100,value:60},
   {id:'dropdown',type:'dropdown',text:'Mode',options:['Day','Night'],value:0},
   {id:'player',type:'textField',text:'Name',value:''},
   {id:'buy',type:'button',text:'Buy'},
   {id:'row',type:'multiButtonRow',buttons:[{text:'A'},{text:'B'}]}
  ]},{preview})
 demo()
}
"""


def boot(browser, mobile):
    page = browser.new_page(viewport={'width': 398 if mobile else 1080, 'height': 780 if mobile else 720},
                            is_mobile=mobile, has_touch=mobile)
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.set_content('<meta name="viewport" content="width=device-width, initial-scale=1">'
                     '<style>body{background:#14151a;margin:0;color:white}</style><div id="host"></div>')
    page.add_script_tag(path=ASSETS / 'ui-canvas.js')
    page.evaluate(BOOT, (ASSETS / 'ui-canvas.css').read_text(encoding='utf8'))
    return page


def center(page, selector):
    b = page.locator(selector).bounding_box()
    assert b, selector
    return (b['x']+b['width']/2, b['y']+b['height']/2)


def drag(page, src, dest):
    page.mouse.move(*src)
    page.mouse.down()
    page.mouse.move(*dest, steps=7)
    page.mouse.up()


def mouse_test(page):
    js = page.evaluate
    assert page.locator('[data-id=count] .sbc-label').inner_text() == '9'
    a, b = center(page, '[data-id=heading]'), center(page, '[data-id=image]')
    page.mouse.click(*a)
    assert js("st.options.selected") == ['heading']
    js("window.original=JSON.stringify(st.doc); window.first=st.doc")
    scale = js("st.zoom")
    drag(page, a, (a[0]+scale*20, a[1]+scale*10))
    assert js("JSON.stringify(first)===original && st.edits===1 && st.doc.items[1].x===40 && st.doc.items[1].y===35")
    assert js("st.drag") == [True, False]
    handle = center(page, '.sbc-handle[data-side=se]')
    drag(page, handle, (handle[0]+scale*12, handle[1]+scale*9))
    assert js("st.api.rect('heading')") == {'x': 40, 'y': 35, 'w': 82, 'h': 39}
    page.keyboard.down('Shift')
    page.mouse.click(*b)
    page.keyboard.up('Shift')
    assert js("st.options.selected") == ['heading', 'image']
    assert js("st.api.align('top')")
    assert js("st.api.rect('image').y===35")
    image = center(page, '[data-id=image]')
    drag(page, image, (image[0]+scale*7, image[1]+scale*8))
    assert js("st.api.rect('heading').y===43 && st.api.rect('image').y===43")
    js("st.options.selected=['bottom']; update()")
    assert not js("st.api.nudge(5,5)")
    assert js("""() => {
      const item=st.doc.items[1],before=st.api.rect(item.id)
      st.api.reanchor(item,'bottom_right','right_middle')
      update()
      return JSON.stringify(before)===JSON.stringify(st.api.rect(item.id))
    }""")
    page.mouse.move(300, 320)
    page.mouse.wheel(0, -125)
    page.wait_for_function("st.zoom>2.35")
    js("st.api.fit()")
    before = center(page, '[data-id=heading]')
    page.keyboard.down('Space')
    drag(page, before, (before[0]+18, before[1]+5))
    page.keyboard.up('Space')
    assert abs(center(page, '[data-id=heading]')[0]-before[0]-18) < 1
    js("st.api.fit();demo()")
    p = center(page, '[data-id=image]')
    page.mouse.click(*p, button='right')
    assert js("st.menu[0][0]==='image'")
    page.mouse.dblclick(*p)
    assert 'image' in js('st.inspections')
    js("st.options.grid=8; st.options.snap=true; update()")
    page.mouse.move(*p)
    page.mouse.down()
    page.mouse.move(p[0]+scale*63, p[1]+scale*74)
    page.wait_for_function("!st.root.querySelector('.sbc-v').hidden")
    page.mouse.up()
    assert js("st.api.rect('image').x===219")
    js("""() => {
     const dt=new DataTransfer()
     dt.setData('text/plain','label')
     st.root.querySelector('.sbc-stage').dispatchEvent(new DragEvent('drop',{dataTransfer:dt,clientX:540,clientY:360}))
    }""")
    assert js("st.drops[0]") == ['label', 240, 135]
    js("""demo(); st.doc.items[1].animation={type:'alpha',from:0,to:1,duration:1};
        update(); st.api.seek(.45)""")
    assert js("""st.root.querySelector('[data-id=heading] .sbc-face').style.opacity""") == '0.45'
    js('st.api.play()')
    page.wait_for_function("""Number(st.root.querySelector('[data-id=heading] .sbc-face').style.opacity)>.45""")
    assert js('st.api.pause()') > .45
    js("""demo(); st.options.preview=true
      st.doc.items[0].animation={type:'alpha',from:0,to:1,duration:1}
      st.doc.items[1].bindings=[{binding_type:'view',source_property_name:"(not (#hud_title_text_string = ''))",target_property_name:'#visible'}]
      st.options.values['#hud_title_text_string']=''
      update(); st.api.seek(.25)""")
    assert js("st.root.querySelector('[data-id=root]').style.opacity === '0.25'")
    assert js("st.root.querySelector('[data-id=heading]').hidden")
    js("st.options.values['#hud_title_text_string']='Hi';update()")
    assert not js("st.root.querySelector('[data-id=heading]').hidden")
    js("forms(false)")
    source = center(page, '[data-id=hdr]')
    dest = center(page, '[data-id=toggle]')
    drag(page, source, (dest[0], dest[1]+6))
    assert js("st.doc.items[1].id==='hdr' && !('x' in st.doc.items[1])")
    js("forms(true)")
    page.locator('input[type=checkbox]').click()
    page.locator('input[type=range]').focus()
    page.keyboard.press('ArrowRight')
    page.locator('select').select_option('1')
    page.locator('input[type=text]').fill('Alex')
    page.locator('[data-id=buy] button').click()
    page.locator('[data-id=row] button').last.click()
    assert js("st.events") == [['toggle', True], ['slider', 61], ['dropdown', 1],
                               ['player', 'Alex'], ['buy', None], ['row', 1]], js("st.events")
    js("""show({kind:'ddui',id:'photo',items:[
          {id:'photo',type:'image',tooltip:'Select photo',texture:'local',action:'select'},
          {id:'hidden',type:'button',text:'Hidden',visible:false}
       ]},{preview:true})""")
    assert page.locator('[data-id=hidden]').count() == 0
    photo = page.get_by_role('button', name='Select photo')
    photo.focus()
    page.keyboard.press('Enter')
    assert js("st.events.at(-1)[0]==='photo'")
    js("""() => {
     const host=document.createElement('div')
     host.style.cssText='position:absolute;inset:0 auto auto 0;width:280px;background:#25252d'
     st.root.append(host)
     st.tex=SBCanvas.textureEditor(host,st.url,{},patch=>{st.applied=patch})
    }""")
    page.locator('.sbc-texture button').last.wait_for()
    e = center(page, '.sbc-edge[data-edge="0"]')
    drag(page, e, (e[0]+25, e[1]))
    assert js("st.applied===undefined")
    page.locator('.sbc-texture button').nth(1).click()
    page.locator('.sbc-inputs input').first.fill('4')
    page.locator('.sbc-texture button').last.click()
    assert js("st.applied.uv[0]>0 && st.applied.nineSlice[0]===4"), js("st.applied")
    js("st.tex.destroy()")
    print('Pointer, snap, selection, zoom, reanchor, form reordering and interactions, UV, nine-slice and motion passed')


def touch_test(page):
    js = page.evaluate
    cdp = page.context.new_cdp_session(page)
    def send(kind, *points):
        cdp.send('Input.dispatchTouchEvent', {'type': 'touch'+kind, 'touchPoints': [
            {'id': i+1, 'x': x, 'y': y} for i, (x, y) in enumerate(points)]})
    a = center(page, '[data-id=heading]')
    send('Start', a)
    send('Move', (a[0]+30,a[1]+24))
    send('End')
    assert js("st.edits===1 && st.doc.items[1].x>40")
    a = center(page, '[data-id=image]')
    send('Start', a)
    page.wait_for_timeout(630)
    send('End')
    assert js("st.menu.length===1"), js("st.menu")
    z = js("st.zoom")
    send('Start', (120,390), (260,390))
    send('Move', (85,392), (297,395))
    send('End')
    assert js("st.zoom") > z*1.25
    assert js("st.edits===1")
    page.set_viewport_size({'width':780,'height':398})
    js("st.api.fit();forms(true)")
    page.locator('input[type=checkbox]').tap()
    assert js("st.events[0][1]===true")
    print('Touch drag, long press, pinch, rotation and preview toggle passed')


def performance(page):
    results = page.evaluate("""async () => {
     const frame=()=>new Promise(requestAnimationFrame), measurements=[]
     for(const n of [10,100,500,1000]) {
      const d={kind:'json',id:'load'+n,width:640,height:360,items:[]}
      for(let i=0;i<n;i++) d.items.push({id:'i'+i,parent:null,x:(i%40)*16,y:Math.floor(i/40)*14,
        w:15,h:10,type:i%7?'label':'image',text:''+i,texture:i%7?undefined:'local',from:'top_left',to:'top_left'})
      const draws=[],edits=[],median=a=>+a.sort((a,b)=>a-b)[2].toFixed(2)
      for(let i=0;i<5;i++){
       show({...d,items:[]})
       await frame()
       const start=performance.now()
       show(d,{selected:['i1']})
       const layout=st.host.offsetHeight
       draws.push(performance.now()-start)
       await frame()
       const t=performance.now()
       st.api.nudge(1,1)
       const h=st.host.offsetHeight
       edits.push(performance.now()-t)
       await frame()
      }
      measurements.push({items:n,draw:median(draws),edit:median(edits),heap:performance.memory?.usedJSHeapSize})
     }
     return measurements
    }""")
    assert page.locator('.sbc-item').count() == 1000
    print('Median of five runs in ms, final JS heap bytes', json.dumps(results))


if __name__ == '__main__':
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROME'),
                                     args=['--enable-precise-memory-info'])
        try:
            print('Chromium engine', browser.version)
            desktop = boot(browser, False)
            mouse_test(desktop)
            touch = boot(browser, True)
            touch_test(touch)
            performance(desktop)
            for p in (desktop, touch):
                p.evaluate('st.api.destroy()')
                assert not p.locator('.sbc-stage').count()
            assert not errors, errors
        finally:
            browser.close()
