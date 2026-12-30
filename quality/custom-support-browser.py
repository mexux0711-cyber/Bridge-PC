"""Run from Bridge-Movile: python quality/custom-support-browser.py [mobile.apk pc.zip]."""
import json
from pathlib import Path
import runpy
import sys

sys.path.insert(0,str(Path("quality").resolve()))
import browser

SETUP=runpy.run_path("quality/block-deploy.py")["setup"]
BLOCK="dr:tdtd"
CUSTOM="dr:music_producer"
PATH="BP/blocks/refurbished/testa/tdtd.json"
LOG="""[Blocks:error] foreign:other not found
[Blocks:warning] dr:tdtd missing texture
[Scripting:error] dr:music_producer not registered C:/Users/FakeUser/UnknownFolder/example.js user@example.invalid token=SAMPLE_ONLY
[Blocks:error] dr:tdtd invalid component
"""
STAGES=[
 ("editor","In Superior Bridge","En Superior Bridge"),
 ("output","In the exported pack","En el paquete exportado"),
 ("unknown","Minecraft does not know the ID","Minecraft no reconoce el ID"),
 ("invisible","Placed but invisible","Colocado pero invisible"),
 ("event","The action does not run","La acción no responde"),
 ("creative","Only in Creative","Solo en Creativo")
]
COMMANDS=["/give @s "+BLOCK,"/setblock ~ ~1 ~ "+BLOCK]

def exercise(p,pc,out,locale):
    p.set_default_timeout(30000)
    name="windows" if pc else "android"
    def label(en,es):
        return en if pc else es
    def fixture(k):
        return json.loads(Path(f"quality/block-rules-{k}.json").read_text("utf8"))
    doc=fixture("repaired")
    doc["minecraft:block"]["components"][CUSTOM]={}
    assert p.evaluate(SETUP,[doc,fixture("client")])
    # Intercept only this disposable page's clipboard. Never touch the OS clipboard.
    p.evaluate("""async()=>{
      window.testCopies=[];
      Object.defineProperty(navigator,"clipboard",{value:{writeText:async text=>{
       if(window.denyTestCopy)throw Error("Clipboard unavailable");
       window.testCopies.push(text)
      }}});
      await openWorkshop('Revisar')
    }""")
    panel=p.locator("[data-quality-panel]")
    issue=panel.locator('[data-code="custom.block.no_module"]')
    stages=panel.locator("section.results > article").first
    details=panel.locator("section.results > article").last
    picker=panel.locator("section.results select")
    def tap(en,es,root=None):
        (root or panel).get_by_role("button",name=label(en,es),exact=True).click()
    def first_step():
        stages.get_by_text(label("Where does it fail?","¿Dónde falla?"),exact=True).wait_for()
        assert stages.locator("button").count()==6
        assert picker.is_hidden() and details.is_hidden()
        assert not panel.locator('button[aria-pressed="true"]').count()
    def choose(key):
        stage,en,es=next(row for row in STAGES if row[0]==key)
        tap(en,es,stages)
        assert picker.is_visible() and details.is_visible()
        assert picker.locator("option:checked").text_content()==BLOCK+" · "+PATH
        assert stages.locator('[aria-pressed="true"]').inner_text()==label(en,es)
        assert details.locator("code").all_text_contents()==([] if key in ("editor","output") else COMMANDS)
        assert CUSTOM in details.inner_text()
        assert "19.1 · "+stage in details.locator("details pre").text_content()
    def shot(suffix):
        p.evaluate("document.fonts.ready")
        size=panel.locator("dialog").evaluate("(n)=>[n.scrollWidth,n.clientWidth,n.getBoundingClientRect().height,innerHeight]")
        assert size[0]<=size[1]+2 and size[2]<=size[3]+2,size
        p.screenshot(path=out/f"{name}-support-{suffix}.png")
    try:
        p.locator('[data-quality="0"]').first.click()
        issue.wait_for()
        assert CUSTOM in issue.inner_text() and PATH in issue.inner_text()
        tap("Diagnose in Minecraft","Diagnosticar en Minecraft",issue)
        first_step()
        for key,_,_ in STAGES:
            choose(key)
        assert "construction" in details.locator("pre").first.inner_text()
        for code in details.locator("code").all():
            code.locator("..").locator("button").click()
        assert p.evaluate("window.testCopies")==COMMANDS
        details.locator("pre").first.evaluate("el=>el.scrollIntoView({block:'center'})")
        shot("creative")
        print(locale,"PASS no_module → six stages, Creative metadata, two exact block commands",flush=True)
        tap("Content Log Analyzer","Analizador de registros",details)
        panel.locator("textarea").fill(LOG)
        tap("Analyze text","Analizar texto")
        panel.locator(".status").filter(has_text="Content Log").wait_for()
        tap("My block is missing","Mi bloque no aparece")
        first_step()
        choose("event")
        first=details.locator("p").filter(has_text=label("First matching log error","Primer error relacionado")).inner_text()
        assert "not registered" in first and CUSTOM in first and "FakeUser" in first,first
        details.locator("summary").click()
        summary=details.locator("details pre").inner_text()
        for text in ("19.1 · event",BLOCK,PATH,"JSON 1.26.50","Bedrock 1.26.70",CUSTOM+" · no_module","Scripting · not registered"):
            assert text in summary,summary
        for unsafe in ("FakeUser","UnknownFolder","example.js","example.invalid","token","SAMPLE_ONLY","C:/","foreign","invalid component"):
            assert unsafe not in summary,summary
        tap("Copy support summary","Copiar resumen para soporte",details)
        assert p.evaluate("window.testCopies")==COMMANDS+[summary]
        # Compare the synthetic sample above the preview against the sanitized summary.
        details.locator("details pre").evaluate("el=>el.scrollIntoView({block:'center'})")
        shot("summary")
        p.evaluate("window.denyTestCopy=true")
        details.locator("div.commands").last.locator("button").nth(1).click()
        assert details.locator("textarea[readonly]").input_value()==summary
        tap("Recheck","Volver a revisar",details)
        issue.wait_for()
        assert p.evaluate("btest.fs.readJSON(btest.path)")==doc
        assert p.evaluate("btest.fs.readJSON('BP/manifest.json')")==p.evaluate("btest.original")
        print(locale,"PASS linked log, first matching error, redacted copy, clipboard fallback, recheck and unchanged fixture",flush=True)
        return summary
    except Exception:
        if panel.count():
            print(panel.locator("dialog").inner_text()[:1600],flush=True)
        p.screenshot(path=out/f"{name}-support-failed.png")
        raise

if __name__=="__main__":
    browser.exercise=exercise
    folder=Path("build/qa191/support")
    folder.mkdir(parents=True,exist_ok=True)
    with browser.sync_playwright() as pw:
        a=browser.run(pw,Path(sys.argv[1] if len(sys.argv)>1 else 'app/assets'),False,folder)
        b=browser.run(pw,Path(sys.argv[2] if len(sys.argv)>2 else 'app/assets'),True,folder)
        assert a==b,(a,b)
        print("Support summaries are identical across both profiles.")
