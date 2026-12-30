"""End-to-end checks for block registration control flow in Superior Bridge.

Run from the Bridge-Movile root with Python 3.10+, Playwright and CHROME set.
    python check_registration_paths.py mobile.apk pc.zip --baseline
    python check_registration_paths.py new.apk new.zip
Uses the repository's check_block_custom_components.py and quality harness.
Use trusted editor packages only. Test scripts are analyzed as text, never run.
Baseline mode only relaxes expected diagnostics. It does not mask payload errors.
"""
import argparse
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

if not __debug__:
    raise RuntimeError("Run without -O")
sys.path.insert(0, str(Path.cwd()))
import check_block_custom_components as qa

CATALOG = r"""async id=>{
  const {inspectProject}=await import('/custom-block.js')
  const scan=await inspectProject(btest.pr)
  return {status:scan.uses.filter(x=>x.id===id).map(x=>x.status),
          eligible:scan.records.some(x=>x.id===id && x.eligible)}
}"""
CALL = 'e.blockComponentRegistry.registerCustomComponent("dr:music_producer",{onPlace(){}});'


def js(before="", after="", asynchronous=False):
    prefix = "async " if asynchronous else ""
    return ('import {system} from "@minecraft/server";\n'
            'system.beforeEvents.startup.subscribe(' + prefix + 'e=>{\n' +
            before + '\n' + CALL + '\n' + after + '\n});\n')


CASES = [
    ("direct", js(), {"ok"}),
    ("early-return", js("return;"), {"missing", "unreachable"}),
    ("always-return", js("if (true) return;"), {"missing", "unreachable", "unverified"}),
    ("feature-off", js("const enabled=false; if (!enabled) return;"),
     {"unverified", "missing", "unreachable"}),
    ("conditional", js("if (Math.random() < 0.5) return;"), {"unverified"}),
    ("false-guard", js("if (false) return;"), {"ok"}),
    ("plain-await", js("await Promise.resolve();", asynchronous=True), {"phase", "unverified"}),
    ("assigned-await", js("const ready=await Promise.resolve(true);", asynchronous=True),
     {"phase", "unverified"}),
    ("nested-function", js("async function unused(){await Promise.resolve();}"), {"ok"}),
    ("after-register", js(after="return;"), {"ok"}),
]


def run_suite(issues):
    def exercise(page, pc, out, locale):
        page.set_default_timeout(45000)
        label = "Windows" if pc else "Android"
        block = qa.fixture("repaired")
        block["minecraft:block"]["components"][qa.COMPONENT] = {}
        page.evaluate(qa.SETUP.replace("scripts:false", "scripts:true"),
                      [block, qa.fixture("client")])
        results = []
        for name, script, accepted in CASES:
            row = page.evaluate(qa.PROBE, [block, script, None, False])
            assert row["blocks"] == 1 and row["doc"] == block, (label, name, row)
            assert row["scripts"][row["entry"]].strip() == script.strip(), (label, name)
            scan = page.evaluate(CATALOG, qa.COMPONENT)
            ok = accepted == {"ok"}
            matched = len(scan["status"]) == 1 and scan["status"][0] in accepted
            matched = matched and scan["eligible"] == ok
            summary = [name, scan["status"], scan["eligible"]]
            for stage in ("source", "deploy"):
                codes = [(r[0].removeprefix("dist.").removeprefix("custom.block."), r[2])
                         for r in row[stage]
                         if r[0].removeprefix("dist.").startswith("custom.block.")
                         and qa.COMPONENT in str(r)]
                summary.append(sorted(codes))
                if ok:
                    matched = matched and not codes and not any(r[2] == "error" for r in row[stage])
                else:
                    matched = matched and any(code in accepted and severity == "warning"
                                              for code, severity in codes)
                    matched = matched and not any(severity == "error" for _, severity in codes)
            if not matched:
                issues.append((label, name))
            print("PASS" if matched else "GAP", label, summary, flush=True)
            results.append(summary)
        return results
    return exercise


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("apk", type=Path)
    parser.add_argument("portable", type=Path)
    parser.add_argument("--baseline", action="store_true")
    args = parser.parse_args()
    issues = []
    qa.browser.exercise = run_suite(issues)
    with TemporaryDirectory() as tmp, qa.browser.sync_playwright() as pw:
        a = qa.browser.run(pw, args.apk, False, Path(tmp))
        b = qa.browser.run(pw, args.portable, True, Path(tmp))
        assert a == b, "Profiles disagree"
    print("Diagnostic gaps:", issues)
    if issues and not args.baseline:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
