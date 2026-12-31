"""Superior Bridge 20.1 regression checks. Run from the Bridge-Movile checkout.

Use Python 3.10+, Playwright and CHROME as in v3/animation-browser.py.
python check_animation_20_1.py mobile.apk pc.zip --baseline
python check_animation_20_1.py candidate.apk portable.zip
Only trusted editor packages should be used. These offline profiles do not run Minecraft.
Baseline mode reports known gaps. Strict mode exits 1 when any gap remains.
"""
import argparse
import json
import os
from pathlib import Path
import runpy
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright, expect

if not __debug__:
    raise RuntimeError("Run without -O")
qa = runpy.run_path("v3/animation-browser.py")
ui = qa["ui"]
change = qa["change"]
FILENAME = "RP/animations/brisa_look_around.animation.json"
CLIP = "animation.brisa.brisa.look_around"


def exported_project(page, pc):
    if not pc:
        return ui["export"](page, pc, ".brproject")
    with page.expect_download() as event:
        ui["transfer9"].tap(page.locator(ui["WORKSHOP"]), "Save .brproject backup")
    download = event.value
    assert download.suggested_filename.endswith(".brproject") and not download.failure()
    return download.path().read_bytes()


def rotation(data):
    return json.loads(data)["animations"][CLIP]["bones"]["head"]["rotation"]


def timeline_check(page, pc, out, label, gaps):
    studio = qa["enter"](page, pc, qa["base"])
    ui["action"](studio, "animation-create")
    qa["select_head"](page, pc, studio)

    def tool(name):
        return qa["control"](studio, name)

    change(tool("duration"), 2)
    tool("add").click()
    change(tool("time"), 1)
    change(tool("axis-1"), 20)
    expected = {"0": [0, 0, 0], "1": [0, 30, 0]}
    for fps in (12, 20, 24, 25, 48, 60, 30):
        change(tool("time"), 0)
        tool("grid").select_option(str(fps))
        for _ in range(fps):
            if fps == 30:
                tool("frame-next").click()
            else:
                tool("rotation").press("ArrowRight")
        shown = float(tool("time").input_value().replace(",", "."))
        actual = page.evaluate("preview.playback().time")
        change(tool("axis-1"), 30)
        positions = tool("key").evaluate_all("els=>els.map(el=>Number(el.dataset.time))")
        change(tool("time"), 0)
        change(tool("time"), 1)
        y = qa["values"](studio)[1]
        valid = shown == 1 and sorted(positions) == [0, 1] and y == 30
        print(label, fps, "shown", shown, "internal", actual, "keys", positions, "Y at 1", y, flush=True)
        if not valid:
            gaps.append(f"{label}/{fps}fps")
        if fps != 30:
            tool("undo").click()
            qa["wait_frame"](page)
            expect(tool("key")).to_have_count(2)
    tool("use").select_option("idle")
    tool("review").click()
    reviewed = qa["save"](page, studio, out, label, FILENAME, qa["original"])
    ui["workshop"](page, "Proyectos")
    project = ui["unpack"](exported_project(page, pc))
    assert project[FILENAME] == reviewed, "Reviewed and saved JSON differ"
    resources = ui["unpack"](qa["resource_pack"](page, pc))
    for kind, data in (("brproject", reviewed), ("mcpack", resources[FILENAME.removeprefix("RP/")])):
        track = rotation(data)
        print(label, kind, track, flush=True)
        if track != expected:
            gaps.append(f"{label}/{kind}/30fps")


def relative_check(page, pc, label, gaps):
    studio = qa["enter"](page, pc, qa["base"])
    name = "animation.brisa.brisa.relative_probe"
    bone = {"relative_to": {"rotation": "entity"}, "position": [1, 2, 3]}
    doc = {"format_version": "1.8.0", "animations": {name: {
        "animation_length": 1, "bones": {"head": bone}
    }}}
    with page.expect_file_chooser() as event:
        ui["action"](studio, "animation-import")
    event.value.set_files({"name": "relative_probe.animation.json", "mimeType": "application/json",
                           "buffer": json.dumps(doc).encode()})
    idle = ui["field"](studio, "idle")
    idle.locator(f'option[value="{name}"]').wait_for(state="attached")
    idle.select_option(name)
    ui["action"](studio, "edit-idle")
    qa["select_head"](page, pc, studio)

    def tool(key):
        return qa["control"](studio, key)

    change(tool("time"), 0.5)
    axis = tool("axis-1")
    initial = axis.is_enabled()
    if initial:
        change(axis, 10)
        qa["wait_frame"](page)
        locked = axis.is_disabled()
        print(label, "relative rotation initially editable, locked after writing:", locked, flush=True)
        if locked or qa["values"](studio)[1] != 10:
            gaps.append(f"{label}/relative-rotation")
    else:
        print(label, "relative rotation is protected from the first edit", flush=True)
        expect(tool("add")).to_be_disabled()
    tool("position").click()
    expect(axis).to_be_enabled()
    assert qa["values"](studio) == [1, 2, 3]



def overlay_check(page, pc, label, gaps):
    studio = qa["enter"](page, pc, qa["base"])
    idle = ui["field"](studio, "idle")
    overlay = ui["field"](studio, "custom")
    original = idle.input_value()
    assert original == "animation.brisa.brisa.idle"
    assert overlay.input_value() == ""
    option = overlay.locator('option[value="' + original + '"]')
    if option.count() == 0 or option.is_disabled():
        print(label, "duplicate overlay is unavailable", flush=True)
        return
    overlay.select_option(original)
    qa["wait_frame"](page)
    if overlay.input_value() != original:
        assert idle.input_value() == original
        print(label, "duplicate overlay was not applied", flush=True)
        return
    ui["action"](studio, "review")
    apply = studio.locator('[data-action="apply"]')
    error = studio.locator(".ed-error:visible, [role=alert]:visible")
    for _ in range(120):
        if apply.count() and apply.first.is_visible():
            break
        if error.count() and not apply.count():
            print(label, "review raised", error.first.inner_text(), flush=True)
            return
        page.wait_for_timeout(100)
    expect(apply).to_be_visible()
    if apply.is_disabled():
        print(label, "review blocked a duplicate overlay", flush=True)
        return
    ui["action"](studio, "apply")
    studio.locator('[data-action="done"]').wait_for(timeout=15000)
    ui["action"](studio, "done")
    studio.wait_for(state="detached")
    ui["workshop"](page, "Proyectos")
    project = ui["unpack"](exported_project(page, pc))
    client = json.loads(project[ui["RP"]])["minecraft:client_entity"]["description"]
    aliases = client["animations"]
    states = json.loads(project[ui["MOTION"]])["animation_controllers"][aliases["bridge_motion"]]["states"]
    active = client["scripts"]["animate"]
    assert aliases["idle"] == original and "bridge_motion" in active
    overlap = (aliases.get("custom") == original and "idle" in states["idle"]["animations"]
               and any(e == "custom" or isinstance(e, dict) and "custom" in e for e in active))
    print(label, "idle/overlay overlap", overlap, aliases, active, flush=True)
    if overlap:
        gaps.append(f"{label}/duplicate-overlay")


def main():
    opt = argparse.ArgumentParser(description=__doc__)
    opt.add_argument("apk", type=Path)
    opt.add_argument("portable", type=Path)
    opt.add_argument("--baseline", action="store_true")
    args = opt.parse_args()
    gaps = []
    with TemporaryDirectory() as tmp, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ["CHROME"])
        for pc, label, source in ((False, "Android", args.apk), (True, "Windows", args.portable)):
            with ui["session"](browser, source, pc, Path(tmp), label + "-frames") as page:
                timeline_check(page, pc, Path(tmp), label, gaps)
            with ui["session"](browser, source, pc, Path(tmp), label + "-relative") as page:
                relative_check(page, pc, label, gaps)
            with ui["session"](browser, source, pc, Path(tmp), label + "-overlay") as page:
                overlay_check(page, pc, label, gaps)
        browser.close()
    print("Gaps", gaps)
    if gaps and not args.baseline:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
