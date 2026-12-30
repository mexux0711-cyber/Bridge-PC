"""Compare trusted Windows portable archives with the matching checkout's WebView2 host.

python desktop/checks/profile.py path/to/portable.zip --revision COMMIT --runs 3
Use --revision working for a local pre-commit test. No existing WebView profile is opened.
"""
import argparse
import hashlib
import os
from pathlib import Path
import re
from statistics import median
import subprocess
import tempfile
from zipfile import ZipFile

root = Path(__file__).resolve().parents[2]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('archive', type=Path)
parser.add_argument('--revision', required=True)
parser.add_argument('--runs', type=int, default=3)
args = parser.parse_args()
if args.runs < 1:
    parser.error('At least one run is required.')
if args.revision != 'working' and not re.fullmatch('[0-9a-fA-F]{7,40}', args.revision):
    parser.error('Use a host commit hash or working.')
compiler = Path(os.environ['WINDIR']) / 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
print('Archive', hashlib.sha256(args.archive.read_bytes()).hexdigest(), 'host', args.revision, flush=True)
(root/'build/desktop').mkdir(parents=True, exist_ok=True)
samples = []
with tempfile.TemporaryDirectory(dir=root/'build/desktop') as temp:
    base = Path(temp)
    dist = base/'BridgePC'
    with ZipFile(args.archive) as archive:
        for item in archive.namelist():
            if not (base/item).resolve().is_relative_to(dist) or ':' in item:
                raise ValueError(item)
        archive.extractall(base)
    sources = []
    for f in ('BridgePC.cs', 'LivePort.cs', 'MinecraftTarget.cs'):
        path = 'desktop/host/'+f
        src = (root/path).read_bytes() if args.revision=='working' else subprocess.check_output(
            ['git', 'show', args.revision+':'+path], cwd=root)
        (base/f).write_bytes(src)
        sources.append(base/f)
    exe = dist/'Measure.exe'
    subprocess.run([compiler,'/nologo','/target:winexe','/platform:x64','/optimize+',
                    '/codepage:65001','/define:BRIDGE_CHECKS','/out:'+str(exe),
                    '/r:System.Windows.Forms.dll','/r:System.Drawing.dll','/r:System.Web.Extensions.dll',
                    '/r:'+str(dist/'Microsoft.Web.WebView2.Core.dll'),
                    '/r:'+str(dist/'Microsoft.Web.WebView2.WinForms.dll'),
                    '/win32manifest:'+str(root/'desktop/host/BridgePC.manifest'),
                    *sources, root/'desktop/checks/Measure.cs'], check=True)
    for i in range(args.runs):
        profile = base/('case-'+str(i))
        profile.mkdir()
        try:
            subprocess.run([exe,profile], check=True, timeout=150)
        finally:
            report = profile/'metrics.txt'
            if report.exists():
                print(report.read_text('utf-8'),flush=True)
        stages = {}
        for line in report.read_text('utf-8').splitlines():
            match = re.fullmatch(r'(\w+) (\d+) (\d+) (\d+)', line)
            if match:
                label = match.group(1)
                if label == 'ready' and 'ready' in stages:
                    label = 'reloaded'
                stages[label] = tuple(map(int,match.groups()[1:]))
        samples.append(stages)

print('Median of',args.runs,'profiles')
print('Stage interval_ms private_KiB sampled_cpu_ms_cumulative')
previous = None
for stage in samples[0]:
    elapsed = median(row[stage][0] - (row[previous][0] if previous else 0) for row in samples)
    print(stage,elapsed,median(row[stage][1] for row in samples),median(row[stage][2] for row in samples))
    previous = stage
