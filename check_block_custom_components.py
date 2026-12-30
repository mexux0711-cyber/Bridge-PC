"""Compare block custom component diagnostics and exported bytes in both packages.
Run from the Android repository root with its Playwright QA dependencies and CHROME.
  python check_block_custom_components.py android.apk portable.zip --baseline
  python check_block_custom_components.py android-fixed.apk portable-fixed.zip
Use Python 3.10+ without -O. Baseline mode reports diagnostic gaps without failing
on those gaps. Both modes fail on unexpected changes to the test block or scripts.
Requires quality/{browser.py,block-deploy.py,block-rules-*.json} and transfer9.py.
The two input packages must be trusted. Only disposable, offline profiles are used.
"""
import argparse
import base64
import io
import json
import runpy
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile

QUALITY = Path("quality").resolve()
sys.path.insert(0, str(QUALITY))
import browser

SETUP = runpy.run_path(str(QUALITY / "block-deploy.py"))["setup"]
def fixture(key):
    return json.loads((QUALITY / ("block-rules-" + key + ".json")).read_text("utf8"))

if not __debug__:
    raise RuntimeError("Assertions must be enabled")

COMPONENT = "dr:music_producer"
MODULE = "scripts/producer.js"
BLOCK = "blockComponentRegistry"
ITEM = "itemComponentRegistry"

def registration(registry=BLOCK, component=COMPONENT):
    callback = "onPlace" if registry == BLOCK else "onUse"
    return ('import { system } from "@minecraft/server";\n'
            'system.beforeEvents.startup.subscribe((ev) => {\n'
            f'  ev.{registry}.registerCustomComponent("{component}", {{\n'
            f'    {callback}() {{ console.warn("sb19-probe"); }}\n'
            '  });\n});\n')

# Always inspect the actual files passed to deploy. No Bedrock scripts are run.
PROBE = r"""async ([doc, main, helper, inject])=>{
 const {original,fs,save,pr}=btest
 const entry=original.modules.find(m=>m.type==='script')?.entry
 if(main!==null && !entry)throw Error('Missing script fixture')
 const put=async(path,text)=>{
  await fs.writeFile('BP/'+path,text)
  await pr.updateFile(pr.absolutePath('BP/'+path))
 }
 if(helper!==null)await put('scripts/producer.js',helper)
 if(main!==null)await put(entry,main)
 await save(doc)
 const qa=await import('/quality-core.js')
 const analysis=await qa.analyze(await qa.snapshot(pr),{scripts:true})
 const output=LiveSync.deploy(await LiveCompiler.build(true)).files
 const report=await SBBlockAssist.check(pr,output)
 const read=k=>new TextDecoder().decode(output.get(k))
 const key=[...output.keys()].find(k=>k.endsWith('/tdtd.json'))
 if(!key)throw Error('Block missing from deployment')
 const prefix=key.slice(0,key.indexOf('blocks/'))
 const manifest=JSON.parse(read(prefix+'manifest.json'))
 const scripts=Object.fromEntries([...output.keys()].filter(k=>k.startsWith(prefix)&&k.endsWith('.js')).map(k=>[k.slice(prefix.length),read(k)]))
 const issues=rows=>rows.map(x=>[x.code,x.path,x.severity,x.component||x.keys||'',x.message,x.customId||''])
 const simulated={}
 if(inject){
  // Mutate copies of the final files, never the project or the real archive.
  for(const kind of ['unlinked','dropped']){
   const copy=new Map(output)
   if(kind==='unlinked')copy.set(prefix+entry,new TextEncoder().encode("export {};\n"))
   else{
    const changed=JSON.parse(read(key))
    delete changed['minecraft:block'].components['dr:music_producer']
    copy.set(key,new TextEncoder().encode(JSON.stringify(changed)))
   }
   simulated[kind]=issues((await SBBlockAssist.check(pr,copy)).findings)
  }
 }
 return {entry,manifest,scripts,simulated,doc:JSON.parse(read(key)),blocks:report.blocks,
         source:issues(analysis.results),deploy:issues(report.findings)}
}"""

def archive(page):
    page.evaluate("()=>btest.start()")
    page.wait_for_function("btest.error || document.querySelector('[data-block-review]')?.shadowRoot.querySelector('dialog[open]')")
    error=page.evaluate("btest.error")
    assert not error, error
    review=page.locator("[data-block-review]")
    dialog=review.locator("dialog")
    dialog.wait_for()
    warnings=dialog.locator(".warning").count()
    dialog.locator("button").last.click()
    raw=base64.b64decode(page.evaluate("btest.read()"))
    with ZipFile(io.BytesIO(raw)) as z:
        assert z.testzip() is None
        [path]=[p for p in z.namelist() if p.endswith("/tdtd.json")]
        root=path.split("blocks/")[0]
        return dict(doc=json.loads(z.read(path)),manifest=json.loads(z.read(root+"manifest.json")),
                    scripts={p[len(root):]:z.read(p).decode() for p in z.namelist()
                             if p.startswith(root) and p.endswith(".js")},warnings=warnings)


def run_suite(enabled, baseline, gaps):
    def exercise(page, pc, out, locale):
        label = "Windows" if pc else "Android"
        page.set_default_timeout(45000)
        init = SETUP.replace("scripts:false", "scripts:true") if enabled else SETUP
        page.evaluate(init, [fixture("repaired"), fixture("client")])
        results = {}

        def case(name, main=None, helper=None, problem=None, component=COMPONENT, params=None):
            doc = fixture("repaired")
            body = doc["minecraft:block"]
            if name == "permutation":
                body["description"]["states"] = {"dr:style": ["dry", "wet"]}
                body["permutations"] = [{
                    "condition": "q.block_state('dr:style') == 'wet'",
                    "components": {component: {"volume": 0.2}}
                }]
            elif name != "baseline":
                body["components"][component] = {} if params is None else params
            row = page.evaluate(PROBE, [doc, main, helper, name == "imported"])
            assert row["blocks"] == 1, row

            def check_pack(payload):
                assert payload["doc"] == doc, (label, name, payload["doc"])
                manifest = payload["manifest"]
                entries = [m["entry"] for m in manifest["modules"] if m["type"] == "script"]
                assert entries == ([row["entry"]] if enabled else []), entries
                if enabled:
                    assert any(d.get("module_name") == "@minecraft/server"
                               for d in manifest.get("dependencies", [])), manifest
                    assert payload["scripts"][entries[0]].strip() == main.strip(), payload["scripts"]
                    if helper:
                        assert payload["scripts"][MODULE].strip() == helper.strip(), payload["scripts"]
                else:
                    assert not payload["scripts"]

            def check_report(stage, rows, expected):
                codes = sorted((r[0], r[2]) for r in rows)
                results[name, stage] = codes
                custom = [r for r in rows if r[0].removeprefix("dist.").startswith("custom.block.")]
                if expected:
                    good = any(r[0].removeprefix("dist.") in expected
                               and r[2] in ("error", "warning")
                               and component in json.dumps(r, ensure_ascii=False) for r in custom)
                else:
                    good = not custom and not any(r[2] == "error" for r in rows)
                if not good:
                    gaps.append(f"{label} {name} {stage} expected {expected or 'clean'}, got {codes}")
                return codes

            check_pack(row)
            source = check_report("source", row["source"], problem)
            deploy = check_report("deploy", row["deploy"], problem)
            # A fixed editor may stop damaged examples before ZIP. Inspect them on the old version.
            warn = "-"
            if baseline or not problem:
                zipped = archive(page)
                check_pack(zipped)
                warn = zipped["warnings"]
                if not problem and warn:
                    gaps.append(f"{label} {name} unexpected ZIP warning")
            print(label, name, "source", source, "deploy", deploy, "ZIP warnings", warn, flush=True)
            for fault, issues in row["simulated"].items():
                expected = {"dist.custom.block.unreachable", "dist.custom.block.lost_registration"}
                if fault == "dropped":
                    expected = {"dist.custom.block.lost", "dist.component"}
                results[name, fault] = sorted((r[0], r[2]) for r in issues)
                print(" simulated", fault, results[name, fault], flush=True)
                if not any(r[0] in expected and r[2] == "error" and component in json.dumps(r)
                           for r in issues):
                    gaps.append(f"{label} {fault} expected a targeted export error")
            assert page.evaluate("btest.fs.readJSON(btest.path)") == doc

        if not enabled:
            case("baseline")
            case("no-module", problem={"custom.block.no_module"})
        else:
            blank = "export {};\n"
            linked = 'import "./producer.js";\n'
            case("no-registration", blank, problem={"custom.block.missing"})
            case("item-only", registration(ITEM), problem={"custom.block.item_only"})
            case("wrong-id", registration(BLOCK, "dr:ns"),
                 problem={"custom.block.missing", "custom.block.id_mismatch"})
            case("direct", registration())
            case("short-id", registration(BLOCK, "dr:ns"), component="dr:ns")
            case("detached", blank, registration(), problem={"custom.block.unreachable"})
            case("imported", linked, registration())
            case("params", linked, registration(), params={"volume": 0.4, "active": False})
            case("permutation", linked, registration())
        return results
    return exercise


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("apk", type=Path)
    parser.add_argument("portable_zip", type=Path)
    parser.add_argument("--baseline", action="store_true", help="Measure old release including invalid exports")
    args = parser.parse_args()
    gaps = []
    with TemporaryDirectory() as out, browser.sync_playwright() as pw:
        for enabled in (False, True):
            browser.exercise = run_suite(enabled, args.baseline, gaps)
            mobile = browser.run(pw, args.apk, False, Path(out))
            pc = browser.run(pw, args.portable_zip, True, Path(out))
            assert mobile == pc, (mobile, pc)
    print("Matched Android and Windows reports. Profiles were simulated. Bedrock was not run.")
    for gap in gaps:
        print("GAP", gap)
    if gaps and not args.baseline:
        raise SystemExit("Diagnostic checks failed: " + str(len(gaps)))
    print("Baseline diagnostic gaps:" if args.baseline else "Diagnostic gaps:", len(gaps))


if __name__ == "__main__":
    main()
