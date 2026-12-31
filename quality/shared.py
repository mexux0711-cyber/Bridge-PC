"""One content-addressed editor snapshot, vendored in each repository."""
import argparse, hashlib, json, subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
LOCK='quality/editor.lock.json'
# Exclude the two native launchers, application versions, docs and signing inputs.
PREFIXES=('app/assets/','v3/','changes/','validator/','script-update/','quality/','bedrock/')
EXACT={'diagnostic_20_1.mjs','matrix.mjs','duplicate.py','repair.py','slab_reuse.py','check_animation_20_1.py','check_placement_20_1.py','check_registration_paths.py','check_block_custom_components.py','check_entity_dimensions.py','check_entity_import_order.py','dependencies.json','community.json','beta9.cjs','beta9.py','beta9-tree.js','checks3.cjs',
       'script-import-test.py','script-index-test.py','transfer9.py','.github/workflows/quality.yml'}
def tracked(base):
    names=subprocess.check_output(['git','-C',str(base),'ls-files','-z'],text=True).split('\0')
    return sorted(p for p in names if (p in EXACT or p.startswith(PREFIXES)) and p!=LOCK
                  and p!='app/assets/android.js' and not p.endswith('.md')
                  and not p.startswith('bedrock/review/') and p!='bedrock/stable.json')
def checksum(p):
    if not p.is_file():return None
    data=p.read_bytes()
    return hashlib.sha256(data if b'\0' in data else data.replace(b'\r\n',b'\n')).hexdigest()
def snapshot(base):
    return {'format':1,'version':'2026.12.30.13','files':{p:checksum(base/p) for p in tracked(base)}}
def main():
    parser=argparse.ArgumentParser(description=__doc__)
    modes=parser.add_mutually_exclusive_group()
    modes.add_argument('--lock',action='store_true',help='Record reviewed, git-indexed files from the authoring checkout.')
    modes.add_argument('--sync',type=Path,help='Copy locked sources to an adjacent checkout with no pending shared edits.')
    modes.add_argument('--peer',type=Path,help='Check a second independent checkout.')
    opts=parser.parse_args()
    lock=ROOT/LOCK
    if opts.lock:
        snap=snapshot(ROOT)
        if None in snap['files'].values():raise SystemExit('Missing indexed input')
        lock.write_bytes((json.dumps(snap,indent=2)+'\n').encode())
    expected=json.loads(lock.read_text())
    def verify(root):
        actual=snapshot(root)
        bad=sorted(set(actual['files'].items())^set(expected['files'].items()))
        if bad or (root/LOCK).read_bytes()!=lock.read_bytes():raise SystemExit('Divergent shared files: '+str(bad[:12]))
    verify(ROOT)
    if opts.sync:
        dest=opts.sync.resolve(strict=True)
        if dest==ROOT or not (dest/'desktop/build.py').is_file():raise SystemExit('Expected Windows repository')
        changed=set(subprocess.check_output(['git','-C',str(dest),'diff','--name-only','HEAD'],text=True).splitlines())
        todo=[]
        tracked_dest=set(tracked(dest))
        for name in [*expected['files'],LOCK]:
            path=dest/name
            if not path.resolve().is_relative_to(dest) or path.is_symlink():raise SystemExit('Unsafe target')
            if checksum(path)==checksum(ROOT/name):continue
            if name in changed or (path.exists() and name not in tracked_dest and name!=LOCK):raise SystemExit('Review local changes: '+name)
            todo.append(name)
        for name in todo:
            (dest/name).parent.mkdir(parents=True,exist_ok=True)
            (dest/name).write_bytes((ROOT/name).read_bytes())
        print('Copied',len(todo),'reviewed files. Inspect and git add them before checking --peer.')
    if opts.peer:verify(opts.peer.resolve(strict=True))
    print('Shared editor',expected['version'],len(expected['files']),'inputs',checksum(lock))
if __name__=='__main__':main()
