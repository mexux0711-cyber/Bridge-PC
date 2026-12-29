"""Separate change detection from offline metadata comparison in CI."""
import json
import os
from pathlib import Path
import sys

from inventory import Package
from review import refresh, REVIEW
from upstream import CHANNELS, CACHE, discover

PROBE = CACHE / 'probe.json'


def changed(old, current):
    for channel in CHANNELS:
        for key in ('samples', 'schemas'):
            pinned = {k: v for k, v in old[channel][key].items() if k != 'content'}
            if pinned != current[channel][key]:
                return True
    return False


def main():
    if sys.argv[1:] == ['--prepare']:
        records = json.loads(PROBE.read_text(encoding='utf-8'))
        if not refresh(Package(), records):
            raise ValueError('Expected a changed snapshot')
        return
    if sys.argv[1:]:
        raise SystemExit('Usage: python bedrock/probe.py [--prepare]')
    current = discover()
    previous = json.loads((REVIEW / 'sources.json').read_text(encoding='utf-8'))
    result = changed(previous, current)
    print('New official data:', result)
    CACHE.mkdir(exist_ok=True, parents=True)
    PROBE.write_text(json.dumps(current), encoding='utf-8')
    if 'GITHUB_OUTPUT' in os.environ:
        with open(os.environ['GITHUB_OUTPUT'], 'a', encoding='utf-8') as output:
            print('changed=' + str(result).lower(), file=output)


if __name__ == '__main__':
    main()
