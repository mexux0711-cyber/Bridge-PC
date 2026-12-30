"""Transfer beta 8 project + personal template via Workshop in isolated profiles.

Usage: python3 transfer9.py [new assets directory or APK] [old assets directory or APK]
No listening sockets. Playwright serves APK content at the Android WebView origin.
The Android file-provider boundary is simulated. The app generates real archives.
"""
from base64 import b64decode
from contextlib import contextmanager
from hashlib import sha256
from io import BytesIO
import json
import mimetypes
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlparse, unquote
from zipfile import ZipFile
import sys

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parent
SITE = "https://appassets.androidplatform.net/"
import os
CHROME = Path(os.environ.get('CHROME',ROOT / "chrome"))
NEW = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else ROOT / "app/assets"
OLD = Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else ROOT / "BridgeMobile-beta8.apk"

# Capture exactly the base64 chunks passed by android.js to the native save dialog.
ANDROID = """
window.AndroidExport = {
  theme() {},
  begin(name,size) {
    window.transfer = {name,size,parts:[],complete:false};
    return true;
  },
  write(chunk) {transfer.parts.push(chunk); return true;},
  finish() {transfer.complete = true;},
  cancel() {throw Error('Export cancelled');}
}
"""

STATE = """async paths => {
  const app = (await import('/assets/main-eeb31a7b.js')).A.instance;
  const p = app.project;
  const files = {};
  for (const path of paths) {
    const bytes = await (await p.fileSystem.readFile(path)).arrayBuffer();
    const hash = await crypto.subtle.digest('SHA-256', bytes);
    files[path] = Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('');
  }
  return {name:p.name, target:p.config.get().targetVersion, files,
          cards:CreationFiles.records(p), projectCount:app.projects.length};
}"""
TEMPLATES = 'MobileTemplateStore.readLocal().rows.map(r=>r.t)'


@contextmanager
def launch(pw, profile, source, fresh=True):
    archive = ZipFile(source) if source.is_file() else None

    def route(req):
        url = req.request.url
        if not url.startswith(SITE):
            return req.abort()
        path = unquote(urlparse(url).path).lstrip("/") or "index.html"
        if ".." in Path(path).parts:
            return req.abort()
        try:
            payload = archive.read("assets/" + path) if archive else (source / path).read_bytes()
        except (KeyError, FileNotFoundError, IsADirectoryError):
            return req.fulfill(status=404)
        mime = mimetypes.guess_type(path)[0] or "application/octet-stream"
        return req.fulfill(body=payload, content_type=mime)

    errors = []
    ctx = pw.chromium.launch_persistent_context(
        user_data_dir=profile, executable_path=str(CHROME), args=['--no-sandbox'],
        is_mobile=True, has_touch=True, viewport={'width':390, 'height':808},
        locale='es-ES', service_workers='block')
    try:
        p = ctx.pages[0]
        p.set_default_timeout(18000)
        p.set_default_navigation_timeout(60000)
        p.on("pageerror", lambda e: errors.append(str(e)))
        p.on("dialog", lambda d: d.accept() if d.type == "beforeunload" else d.dismiss())
        p.route("**/*", route)
        p.add_init_script(ANDROID)
        p.goto(SITE + "index.html")
        if fresh:
            p.get_by_text("Nuevo proyecto", exact=True).first.wait_for()
            p.evaluate("openWorkshop('Proyectos')")
            p.get_by_text("Mis proyectos · 0", exact=True).wait_for()
            assert p.evaluate(TEMPLATES) == []
            assert p.evaluate("Object.keys(localStorage).every(k=>!k.startsWith('workshop.v3.'))")
        else:
            p.wait_for_function("typeof window.openWorkshop==='function'")
            p.evaluate("openWorkshop('Crear')")
            p.get_by_text('Mis creaciones',exact=True).wait_for()
        yield p
        assert not errors, errors
    except Exception:
        if p.locator("dialog[open]").count():
            print("Last workshop screen:", p.locator("dialog[open]").first.inner_text()[-650:])
        print("Runtime errors:", errors[:5])
        raise
    finally:
        ctx.close()
        if archive:
            archive.close()


def tap(p, label):
    p.get_by_role("button", name=label, exact=True).click()


def save(p):
    tap(p, "Revisar cambios")
    tap(p, "Añadir al proyecto")
    p.get_by_text("GUARDADO EN", exact=False).first.wait_for()


def export(p, label, extension):
    p.evaluate("window.transfer = null")
    tap(p, label)
    if extension == '.mcaddon':
        # Previous APKs hand off directly. Current builds review a saved block
        # before packaging. Never accept the override for a broken test project.
        p.wait_for_function("""window.transfer?.complete ||
            document.querySelector('[data-block-review]')?.shadowRoot?.querySelector('dialog[open]')""", timeout=35000)
        review = p.locator('[data-block-review] dialog[open]')
        if review.count():
            assert not review.locator('.warning').count(), review.inner_text()
            review.locator('button').last.click()
    p.wait_for_function('window.transfer?.complete', timeout=35000)
    data = p.evaluate("transfer")
    assert data["name"].endswith(extension)
    content = b"".join(b64decode(part, validate=True) for part in data["parts"])
    assert len(content) == data["size"] > 0
    return {'name':data['name'], 'buffer':content,
            'mimeType':'application/json' if extension.endswith('json') else 'application/octet-stream'}


def choose(p, label, file):
    with p.expect_file_chooser() as fc:
        tap(p, label)
    fc.value.set_files(file)


def prepare(p):
    tap(p, "Crear")
    tap(p, "Seguir un ejemplo · Gema lunar")
    p.get_by_label("Nombre del proyecto", exact=True).fill("Prueba traspaso")
    tap(p, "Crear proyecto")
    p.get_by_label("Dibujar textura").check()
    tap(p, "Coral")
    p.locator(".art-stage canvas").tap(position={"x":20, "y":20})
    save(p)
    tap(p, "Crear receta para Gema lunar")
    tap(p, "Aumentar cantidad")
    save(p)
    tap(p, "Crear otra cosa")
    p.locator(".option").filter(has_text="Bloque").click()
    p.get_by_label("Nombre en el juego").fill("Mosaico")
    p.get_by_label("Dibujar textura").check()
    tap(p, "Mosaico")
    save(p)
    tap(p, "Editor de nodos")
    p.locator(".flow-template").filter(has_text="Habilidad con recarga").first.click()
    p.locator(".fc-node").first.wait_for()
    expect(p.locator(".fc-node")).to_have_count(5)
    save(p)
    tap(p, "Guardar como plantilla")
    p.get_by_label("Nombre de la plantilla", exact=True).fill("Poder portátil")
    tap(p, "Guardar plantilla")
    p.locator(".tpl-row").filter(has_text="Poder portátil").first.click()
    tap(p, "Compartir plantilla")
    p.get_by_label("Autor o alias", exact=True).fill("QA")
    p.get_by_label("Licencia", exact=True).fill("CC0-1.0")
    tap(p, "Revisar contenido")
    template = export(p, "Exportar archivo", ".brtemplate.json")
    saved = json.loads(template["buffer"])
    assert saved["author"] == "QA" and saved["name"] == "Poder portátil"
    assert len(saved["options"]["flow"]["nodes"]) == 5
    tap(p, "Proyectos")
    backup = export(p, "Guardar copia .brproject", ".brproject")
    with ZipFile(BytesIO(backup["buffer"])) as z:
        assert z.testzip() is None
        files = {k:sha256(z.read(k)).hexdigest() for k in z.namelist()
                 if k.startswith(("BP/", "RP/")) and not k.endswith("/")}
        assert {'BP/manifest.json', 'RP/manifest.json', 'BP/items/gema_lunar.json',
                'BP/recipes/fabricar_gema_lunar.json', 'BP/blocks/mosaico.json',
                'BP/scripts/main.js', 'BP/scripts/taller_habilidad_con_recarga.js'} <= files.keys()
        assert sum(k.startswith("RP/textures/") and k.endswith(".png") for k in files) >= 2
        before = p.evaluate(STATE, list(files))
        assert before['files'] == files and before['target'] == '1.26.70'
        assert before['cards'] == json.loads(z.read("bridge-mobile-cards.json"))["rows"]
        assert len(before['cards']) == 4 and before['projectCount'] == 1
    print(f"Source profile exported {backup['name']} ({len(files)} pack files, 4 cards) and {template['name']}.", flush=True)
    return backup, template, before


def confirm(p, before):
    now = p.evaluate(STATE, list(before["files"]))
    for key in before:
        assert before[key] == now[key], f"Transfer changed {key}"
    expect(p.locator(".rowTitle")).to_have_count(4)
    expect(p.locator(".rowTitle canvas")).to_have_count(2)


def restore(p, backup, template, before):
    choose(p, "Abrir copia .brproject", backup)
    p.get_by_text("Mis creaciones", exact=True).wait_for(timeout=30000)
    confirm(p, before)
    assert p.evaluate(TEMPLATES) == [], "Personal templates should be transferred separately"
    tap(p, "Plantillas")
    tap(p, "Mis plantillas")
    choose(p, "Importar plantilla", template)
    tap(p, "Guardar en Mis plantillas")
    p.locator(".tpl-row").filter(has_text="Poder portátil").first.wait_for()
    assert p.evaluate(TEMPLATES) == [json.loads(template["buffer"])]
    print("Fresh profile imported all pack files, cards and the separate template. Reloading.", flush=True)
    p.reload()
    # A restored archive can open the project with no active editor tab.
    p.wait_for_function("typeof window.openWorkshop === 'function'")
    p.evaluate("openWorkshop('Crear')")
    p.get_by_text("Mis creaciones", exact=True).wait_for()
    confirm(p, before)
    assert p.evaluate(TEMPLATES) == [json.loads(template["buffer"])]
    p.locator(".rowTitle").filter(has_text="Habilidad con recarga").first.click()
    tap(p, "Nodos")
    p.locator(".fc-node").first.wait_for()
    expect(p.locator(".fc-node")).to_have_count(5)
    print("Fresh profile and reload preserved both manifests, all pack files byte for byte, "
          "both drawings, recipe, block, item, five-node script and personal template.", flush=True)


if __name__ == "__main__":
    with TemporaryDirectory(prefix="bridge-transfer-") as d, sync_playwright() as pw:
        with launch(pw, Path(d) / "beta8", OLD) as old_page:
            transfer = prepare(old_page)
        with launch(pw, Path(d) / "target", NEW) as new_page:
            restore(new_page, *transfer)
