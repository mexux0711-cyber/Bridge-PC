"""Compare the actual APK and Windows portable ZIP. Use locally built artifacts."""
import argparse
from hashlib import sha256
from pathlib import Path
import subprocess
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "app/assets"
CODE = ("bedrock-rules.js", "definitions.js", "creation-files.js", "blocks.js",
        "entity.js", "flow-model.js", "flow-engine.js", "assets/json.worker-f2d70086.js",
        "assets/jsoncParser-9d3282e2.js")
DESIGNER = ("ui-action-board.js", "ui-canvas.js", "ui-designer.js", "ui-forms.js",
            "ui-forms-worker.js", "ui-inspector.js", "ui-json.js", "ui-model.js",
            "ui-project.js", "ui-strings.js", "ui-studio.js", "ui-canvas.css",
            "ui-studio.css", "img/sb_gem.png", "img/sb_pixel.png")
DESIGNER += tuple(n+'.js' for n in ['entity-designer','entity-strings','entity-rules','entity-resources','entity-view','entity-project','entity-paint','entity-editor','entity-panels','entity-measure', 'library-core', 'library-core-graph', 'library-core-plan', 'library-store', 'library-ui']) + ('entity-editor.css','entity-view.css') + ('library.css', 'library-index.json', 'library-f3886c267fc46bc8f274b09fcbac7cd0ccbb5590e0f9079455aad696447f6d93.brresource.json')
TESTS = ("beta9.cjs", "changes/manifest-worker.cjs", "changes/bedrock-test.cjs",
         "changes/block-worker.cjs")


def require(condition, message):
    if not condition:
        raise ValueError(message)


def unpack(source, prefix, target):
    """Use fixed entry names only. Never execute a worker different from the reviewed one."""
    with zipfile.ZipFile(source) as package:
        names = package.namelist()
        for name in (*CODE, *DESIGNER, "packages.zip", "index.html", "assets/main-eeb31a7b.js"):
            key = prefix + name
            require(names.count(key) == 1, f"Missing or duplicate entry {key}")
            require(package.getinfo(key).file_size <= 32 * 1024**2, f"Oversize {key}")
            data = package.read(key)
            if name in CODE or name in DESIGNER:
                require(data == (ASSETS / name).read_bytes(), f"Unexpected packaged code {key}")
            elif name == "index.html":
                for script in ("bedrock-rules", "definitions", "quality-ui", "ui-designer", "entity-designer"):
                    require(f'"/{script}.js"'.encode() in data, f"Missing {script} include")
            elif name == "assets/main-eeb31a7b.js":
                revision = sha256((target / "packages.zip").read_bytes()).hexdigest()[:16]
                require(("savedDataForVersionMobile10_" + revision).encode() in data,
                        f"Stale editor cache signature in {key}")
                require(b"globalThis.SuperiorDefinitions?.apply(a)" in data and
                        b"globalThis.SuperiorDefinitions?.pattern" in data, f"Missing overlay hook in {key}")
                tree = data.split(b"class de{constructor", 1)[1].split(b"class ap extends Y", 1)[0]
                reviewed = (ASSETS / name).read_bytes().split(b"class de{constructor", 1)[1].split(b"class ap extends Y", 1)[0]
                require(tree == reviewed, f"Unexpected tree code in {key}")
            if name in CODE or name in ("packages.zip", "assets/main-eeb31a7b.js"):
                dest = target / name
                dest.parent.mkdir(parents=True, exist_ok=True)
                dest.write_bytes(data)
    # Repacking or changed ZIP timestamps must not mask content divergence.
    with zipfile.ZipFile(target / "packages.zip") as schemas:
        names = schemas.namelist()
        require(len(names) == len(set(names)), "Duplicate editor package entries")
        check_directories(names)
        require(sum(item.file_size for item in schemas.infolist()) <= 128 * 1024**2, "Oversize editor data")
        with zipfile.ZipFile(ASSETS / "packages.zip") as reviewed:
            for script in ("blockImages.js", "optionalModel.js"):
                path = "packages/minecraftBedrock/presetScript/" + script
                require(schemas.read(path) == reviewed.read(path), f"Unexpected preset script {path}")
        return {name: sha256(schemas.read(name)).hexdigest() for name in sorted(names)}


def check_directories(names):
    """The editor streams built-in presets into its virtual filesystem."""
    prefix = 'packages/minecraftBedrock/preset/block/'
    seen = set()
    for name in names:
        parent = name.rstrip('/').rpartition('/')[0] + '/'
        require(parent == '/' or parent in seen, f"Missing parent before {name}")
        if name.endswith('/'):
            seen.add(name)
    require(prefix + 'v1.20.80/basic/' in seen, 'Basic Block directory missing')


def run(source, prefix):
    with tempfile.TemporaryDirectory(prefix="superior-test-") as folder:
        files = unpack(source, prefix, Path(folder))
        report = {}
        for test in TESTS:
            result = subprocess.run(["node", test, folder], cwd=ROOT, text=True,
                                    encoding="utf8", stdout=subprocess.PIPE, check=True, timeout=180)
            report[test] = result.stdout
            print(source.name, result.stdout.strip(), flush=True)
        return files, report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("apk", type=Path)
    parser.add_argument("portable", type=Path)
    args = parser.parse_args()
    android, a_report = run(args.apk, "assets/")
    desktop, d_report = run(args.portable, "BridgePC/assets/")
    diff = [k for k in set(android) | set(desktop) if android.get(k) != desktop.get(k)]
    require(not diff, f"Different editor entries {sorted(diff)[:10]}")
    require(a_report == d_report, "Android and desktop test results differ")
    print(f"Verified {len(android)} identical editor entries, {len(CODE)} code assets, {len(DESIGNER)} designer assets and {len(TESTS)} suites.")


if __name__ == "__main__":
    main()
