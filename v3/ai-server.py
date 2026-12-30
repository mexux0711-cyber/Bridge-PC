"""Optional local smoke test with a previously obtained Bedrock Dedicated Server.

Run from the Android source root on Windows. No launcher, game client, personal
world, account or user project is needed. Only trusted generated fixtures run.
"""
import argparse
import ctypes
import hashlib
import io
import json
import math
import os
from pathlib import Path
import re
import secrets
import shutil
import subprocess
import threading
import time
import uuid
from zipfile import ZipFile


def stage_demo(qa, demo, digest, assets):
    """Only run a locally reviewed, byte-pinned Vigía release fixture."""
    contents = demo.read_bytes()
    if not digest or hashlib.sha256(contents).hexdigest() != digest.lower():
        raise RuntimeError('Specify the SHA-256 of the reviewed Vigía demo')
    with ZipFile(io.BytesIO(contents)) as archive:
        if len(archive.namelist()) > 80 or sum(f.file_size for f in archive.infolist()) > 20*1024**2:
            raise RuntimeError('Unexpected fixture size')
        for name in archive.namelist():
            if name.endswith('/'):
                continue
            match = re.fullmatch(r'Vigia (BP|RP)/([a-zA-Z0-9_./-]+)', name)
            if not match or any(p in ('', '.', '..') for p in match[2].split('/')):
                raise RuntimeError('Unexpected path in Vigía fixture')
            dest = (qa / match[1] / match[2]).resolve()
            if not dest.is_relative_to(qa / match[1]) or dest.exists():
                raise RuntimeError('Unsafe or ambiguous demo member')
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(archive.read(name))
    # A checksum alone is not approval to execute arbitrary add-on code.
    # Compare both source files with this checkout's own guardian generator.
    main = qa / 'BP/scripts/main.js'
    actor = qa / 'BP/scripts/superior_ai/5-vigia_vigia.js'
    expected = subprocess.check_output(['node', '--input-type=module', '-e', """
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const load=name=>import(pathToFileURL(resolve(process.argv[1],'entity-ai-'+name+'.js')));
const {scriptSource}=await load('output'),{template}=await load('model');
process.stdout.write(scriptSource(template('guardian','script'),'vigia:vigia'));
""", str(assets)]).decode('utf8').replace('\r\n','\n')
    manifest = json.loads((qa / 'BP/manifest.json').read_bytes())
    script_entries = [m.get('entry') for m in manifest['modules'] if m['type']=='script']
    if (script_entries != ['scripts/main.js'] or [f for f in (qa/'RP').rglob('*.js')]
            or set((qa/'BP').rglob('*.js')) != {main, actor}
            or actor.read_text('utf8') != expected
            or not re.fullmatch(r'// Superior Bridge · [a-f0-9-]{36} · added\n'
                                r'import "\./superior_ai/5-vigia_vigia\.js"; // Superior Bridge\n',
                                main.read_text('utf8'))):
        raise RuntimeError('Demo differs from the approved guardian generator')
    print('Validated UI-built Vigía pack', digest, flush=True)
    return {'script': 'vigia:vigia'}


def stage(path, assets, demo=None, digest=None):
    server = path.resolve(strict=True)
    binary = server / 'bedrock_server.exe'
    if os.name != 'nt' or hashlib.sha256(binary.read_bytes()).hexdigest() != (
            'b291c6ad67f821e3fedef46a0b6f11a18c9168de7b4f321c7db8d69ad3680cd0'):
        raise RuntimeError('This check needs the verified Windows BDS 1.26.71.1 distribution')
    name = 'sb19' + secrets.token_hex(4)
    qa = Path('build/qa19/server').resolve() / name
    qa.mkdir(parents=True, exist_ok=False)
    if demo:
        ids = stage_demo(qa, demo, digest, assets)
    else:
        subprocess.run(['node', 'v3/ai-server-fixture.mjs', str(qa), name, str(assets)], check=True)
        ids = json.loads((qa / 'ids.json').read_bytes())
    # Only the executable and read-only vanilla data are linked. World,
    # configuration, generated packs, logs and allowlist are private to this run.
    os.link(binary, qa / binary.name)
    for folder in ('data', 'definitions', 'behavior_packs', 'resource_packs'):
        for child in (server / folder).iterdir():
            if folder.endswith('_packs') and not child.name.startswith('vanilla') and child.name not in (
                    'server_library', 'server_ui_library', 'server_editor_library'):
                continue
            dest = qa / folder / child.name
            dest.parent.mkdir(parents=True, exist_ok=True)
            if child.is_dir():
                shutil.copytree(child, dest, copy_function=os.link)
            else:
                os.link(child, dest)
    for file in ('profanity_filter.wlist', 'packetlimitconfig.json'):
        shutil.copyfile(server / file, qa / file)
    world = qa / 'worlds' / name
    world.mkdir(parents=True)
    observer = qa / 'behavior_packs' / (name + 'observer')
    observer.mkdir()
    observer_id = str(uuid.uuid4())
    ver = [1, 0, 0]
    (observer / 'manifest.json').write_text(json.dumps({
        'format_version': 2,
        'header': {'name': 'SB19 observer', 'description': 'Isolated test observer',
                   'uuid': observer_id, 'version': ver, 'min_engine_version': [1,26,70]},
        'modules': [{'type':'script','language':'javascript','uuid':str(uuid.uuid4()),
                     'entry':'scripts/main.js','version':ver},
                    {'type':'data','uuid':str(uuid.uuid4()),'version':ver}],
        'dependencies': [{'module_name':'@minecraft/server','version':'2.4.0'}]}))
    for p, kind in [('BP', 'behavior'), ('RP', 'resource')]:
        manifest = json.loads((qa / p / 'manifest.json').read_bytes())['header']
        (qa / p).rename(qa / f'{kind}_packs' / name)
        key = {'pack_id': manifest['uuid'], 'version': manifest['version']}
        active = [key]
        if p == 'BP':
            active.append({'pack_id': observer_id, 'version': ver})
        (world / f'world_{kind}_packs.json').write_text(json.dumps(active), encoding='utf8')
    # The observer samples positions and real damage. It never controls the actors.
    folder = observer / 'scripts'
    folder.mkdir()
    (folder / 'main.js').write_text("""
import {world,system} from '@minecraft/server';
let profiling=false,prepared=false;
system.afterEvents.scriptEventReceive.subscribe(event=>{
 if(event.id==='sb19:profile')profiling=true;
});
world.afterEvents.entityHurt.subscribe(e=>{
 console.warn('SBDAMAGE '+JSON.stringify([system.currentTick,e.hurtEntity.typeId,e.damageSource.damagingEntity?.typeId,e.damage]));
});
world.afterEvents.dataDrivenEntityTrigger.subscribe(e=>{
 if(e.eventId==='sb_ai:phase')
  console.warn('SBPHASE '+JSON.stringify([system.currentTick,e.entity.typeId,e.getModifiers().flatMap(m=>m.addedComponentGroups)]));
});
system.runInterval(()=>{
 const dim=world.getDimension('overworld');
 if(!prepared){
  // Observe each chunk intersecting the platform before asking BDS to fill it.
  try{
   for(let x=-24;x<=24;x+=16)for(let z=-24;z<=24;z+=16)
    if(!dim.getBlock({x,y:140,z}))return;
  }catch{return}
  prepared=true;
  console.warn('SBREADY');
 }
 const list=dim.getEntities({location:{x:0,y:141,z:0},maxDistance:28});
 if(profiling){
  console.warn('SBTICK '+JSON.stringify([system.currentTick,list.filter(e=>e.typeId==='SENTRY_ID').length]));
  return;
 }
 const rows=list.filter(e=>e.typeId.startsWith('sb19')||e.typeId==='vigia:vigia'||e.typeId==='minecraft:zombie')
 .map(e=>[e.typeId,e.location.x,e.location.y,e.location.z,e.getComponent('minecraft:health')?.currentValue]);
 if(rows.length)console.warn('SBPOS '+JSON.stringify([system.currentTick,rows]));
},10);
""".replace('SENTRY_ID', ids['script']), encoding='utf8')
    config = qa / 'config' / 'default'
    config.mkdir(parents=True)
    (config / 'permissions.json').write_text('{"allowed_modules":["@minecraft/server","@minecraft/common"]}')
    (qa / 'allowlist.json').write_text('[]')
    (qa / 'permissions.json').write_text('[]')
    props = dict(line.split('=', 1) for line in (server / 'server.properties').read_text('utf8').splitlines()
                 if '=' in line and not line.startswith('#'))
    port = 54000 + 2 * secrets.randbelow(4500)
    props.update({'server-name': name, 'level-name': name, 'enable-lan-visibility': 'false',
                  'online-mode': 'true', 'allow-list': 'true', 'allow-cheats': 'true', 'max-players': '1',
                  'server-port': str(port), 'server-portv6': str(port+1), 'pause-when-empty-seconds': '-1',
                  'content-log-file-enabled': 'false', 'content-log-console-output-enabled': 'true',
                  'emit-server-telemetry': 'false', 'allow-inbound-script-debugging': 'false',
                  'allow-outbound-script-debugging': 'false', 'script-debugger-auto-attach': 'disabled'})
    (qa / 'server.properties').write_text(''.join(f'{k}={v}\n' for k, v in props.items()), encoding='utf8')
    print('Temporary world', name, flush=True)
    return qa, ids


def cpu_seconds(proc):
    # FILETIME stores the process's kernel and user CPU time in 100 ns units.
    times = [ctypes.c_ulonglong() for _ in range(4)]
    ok = ctypes.windll.kernel32.GetProcessTimes(ctypes.c_void_p(int(proc._handle)),
                                               *(ctypes.byref(t) for t in times))
    if not ok:
        raise ctypes.WinError()
    return (times[2].value + times[3].value) / 1e7


def measure(report, send, samples, actor_id):
    send('scriptevent sb19:profile start')
    send(f'kill @e[type={actor_id}]', 2)
    previous = 0
    for count in (0, 10, 50):
        for index in range(previous, count):
            send(f'summon {actor_id} {index%10*3-13} 141 {index//10*3-4}', .05)
        previous = count
        time.sleep(2)
        pos = len(samples)
        deadline = time.monotonic()+30
        while len(samples)-pos < 17 and time.monotonic() < deadline:
            time.sleep(.1)
        rows = samples[pos:pos+17]
        if len(rows) != 17 or any(row[1]!=count for row in rows):
            raise RuntimeError('Actor count or sample duration changed')
        ticks = rows[-1][0]-rows[0][0]
        wall = rows[-1][2]-rows[0][2]
        cpu = rows[-1][3]-rows[0][3]
        report('PROFILE ' + json.dumps(dict(scripted_guards=count, ticks=ticks,
                                             elapsed_s=round(wall, 3), server_cpu_s=round(cpu, 3),
                                             ticks_per_s=round(ticks/wall, 2))))


def run(qa, ids, profile=False):
    conf = (qa / 'server.properties').read_text('utf8').splitlines()
    if not all(line in conf for line in ('allow-list=true', 'online-mode=true', 'enable-lan-visibility=false',
                                         'level-name='+qa.name)) or json.loads((qa / 'allowlist.json').read_bytes()) != []:
        raise RuntimeError('Closed sandbox required')
    proc = subprocess.Popen([str(qa / 'bedrock_server.exe')], cwd=qa, stdin=subprocess.PIPE,
                            stdout=subprocess.PIPE, stderr=subprocess.STDOUT, encoding='utf8', errors='replace',
                            creationflags=subprocess.CREATE_NO_WINDOW)
    lines, samples = [], []

    def report(line):
        lines.append(line)
        print(line, flush=True)

    def collect():
        for line in proc.stdout:
            if 'SBTICK ' in line:
                tick, count = json.loads(line.split('SBTICK ',1)[1])
                samples.append((tick, count, time.monotonic(), cpu_seconds(proc)))
            report(line.rstrip())

    def send(cmd, delay=.35):
        report('>> ' + cmd)
        proc.stdin.write(cmd+'\n')
        proc.stdin.flush()
        time.sleep(delay)

    worker = threading.Thread(target=collect, daemon=True)
    worker.start()
    try:
        for _ in range(240):
            if proc.poll() is not None:
                raise RuntimeError('BDS quit')
            if any('Server started' in line for line in lines):
                break
            time.sleep(.5)
        else:
            raise TimeoutError('boot')
        send('list')
        send('gamerule domobspawning false')
        send('time set midnight')
        send('gamerule dodaylightcycle false')
        send('tickingarea add -32 140 -32 31 140 31 sb19 true')
        for _ in range(120):
            if any('SBREADY' in line for line in lines):
                break
            if proc.poll() is not None or any(' ERROR]' in line for line in lines):
                raise RuntimeError('Could not load test platform')
            time.sleep(.5)
        else:
            raise TimeoutError('Chunk preload')
        send('fill -24 140 -24 24 140 24 stone', 2)
        if any(' ERROR]' in line for line in lines):
            raise RuntimeError('Failed to build test platform')
        for i, (key, entity) in enumerate(ids.items()):
            if key != 'script':
                send(f'summon {entity} {-18+i*5} 141 -17')
        if 'boss' in ids:
            send(f'damage @e[type={ids["boss"]}] 32', 1)
        send('fill 4 141 -5 4 146 5 stone')
        send(f'summon {ids["script"]} 0 141 0', 1)
        send('summon zombie 8 141 0', .1)
        send('effect @e[type=zombie] slowness 15 200 true', 2)
        send('fill 4 141 -5 4 146 5 air', 6)
        send('kill @e[type=zombie]', 5)
        if 'guardian' in ids:
            send('summon zombie -14 141 -17', .1)
            send('effect @e[type=zombie] slowness 15 200 true', 5)
            send('kill @e[type=zombie]', 2)
        if profile:
            measure(report, send, samples, ids['script'])
    finally:
        if proc.poll() is None:
            send('stop')
            try:
                proc.wait(timeout=50)
            except subprocess.TimeoutExpired:
                proc.terminate()
                proc.wait()
        worker.join(3)
        (qa / 'evidence.log').write_text('\n'.join(lines)+'\n', encoding='utf8')
    if proc.returncode:
        raise RuntimeError('BDS did not stop cleanly')
    if any(' ERROR]' in s or '[Superior Bridge]' in s for s in lines):
        raise RuntimeError('Server or content error. Inspect evidence.log')
    records = [json.loads(x.split('SBPOS ',1)[1]) for x in lines if 'SBPOS ' in x]
    actual = {a[0] for _, group in records for a in group}
    missing = set(ids.values()) - actual
    if missing:
        raise RuntimeError('Missing actors '+repr(missing))
    damage = [json.loads(x.split('SBDAMAGE ',1)[1]) for x in lines if 'SBDAMAGE ' in x]
    if 'boss' in ids:
        phases = [json.loads(x.split('SBPHASE ',1)[1]) for x in lines if 'SBPHASE ' in x]
        injury = [tick for tick, target, _, amount in damage if target == ids['boss'] and amount > 0]
        if (len(injury) != 1 or len(phases) != 1 or phases[0][0] < injury[0]
                or phases[0][1] != ids['boss'] or 'sb_ai:enraged' not in phases[0][2]):
            raise RuntimeError('Unexpected boss phase after damage: '+repr(phases[:3]))
        print('One boss phase change at tick', phases[0][0])
    for role in ['script', 'guardian']:
        if role not in ids:
            continue
        hits = [tick for tick, target, source, amount in damage
                if target == 'minecraft:zombie' and source == ids[role] and amount > 0]
        if not hits or any(b-a < 20 for a, b in zip(hits, hits[1:])):
            raise RuntimeError('Missing hits or cooldown violation for '+role+': '+repr(hits))
        print(role, 'damaged the zombie at ticks', hits)
    poses = [row[1:4] for _, group in records for row in group if row[0] == ids['script']]
    post = poses[0]
    moved = [math.dist(pos, post) for pos in poses]
    before = lines[lines.index('>> summon zombie 8 141 0'):lines.index('>> fill 4 141 -5 4 146 5 air')]
    hidden = [json.loads(x.split('SBPOS ',1)[1]) for x in before if 'SBPOS ' in x and '"minecraft:zombie"' in x]
    still = [math.dist(row[1:4], post) for _, group in hidden for row in group if row[0] == ids['script']]
    if len(still) < 2 or max(still) > .2 or max(moved) < 4 or moved[-1] > 2:
        raise RuntimeError('Unexpected movement. Inspect evidence.log')
    print('Actors', len(ids), 'travel from post (max/final)', round(max(moved), 3), round(moved[-1], 3))
    print('Recorded wall, combat and return. Review evidence.log for the full observations.')


if __name__ == '__main__':
    args = argparse.ArgumentParser()
    args.add_argument('server', type=Path)
    args.add_argument('--assets', type=Path, default=Path('app/assets'))
    args.add_argument('--demo', type=Path, help='Use a reviewed, exported Vigía .mcaddon')
    args.add_argument('--sha256', help='Approved demo SHA-256')
    args.add_argument('--profile', action='store_true', help='Measure BDS with 0, 10 and 50 scripted guards')
    opts = args.parse_args()
    run(*stage(opts.server, opts.assets, opts.demo, opts.sha256), profile=opts.profile)
