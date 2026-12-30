"""Exercise Behavior in the real offline editor. The host and touch device are simulated.

python v3/ai-ui-test.py app/assets app/assets
python v3/ai-ui-test.py mobile.apk portable.zip --large 500
Requires Playwright and CHROME. Chromium heap readings exclude the host and GPU.
"""
import argparse
from io import BytesIO
import json
import os
from pathlib import Path
import runpy
from statistics import median
from time import perf_counter
from zipfile import ZipFile, ZIP_DEFLATED

from playwright.sync_api import expect, sync_playwright

api = runpy.run_path('v3/entity-browser.py')


def seed(browser, path, out, count):
    """Build a synthetic project using the same config and manifests as Quick start."""
    with api['session'](browser, path, True, out, 'fixture') as p:
        a = api['start'](p, True, None)
        a.locator('[data-ai-preset=advanced]').wait_for()
        api['action'](a, 'close')
        a.wait_for(state='detached')
        api['workshop'](p, 'Proyectos')
        source = api['unpack'](api['export'](p, True, '.brproject'))
    data = BytesIO()
    with ZipFile(data, 'w', ZIP_DEFLATED) as archive:
        for name, value in source.items():
            archive.writestr(name, value)
        for i in range(count):
            actor = {'description': {'identifier': f'brisa:test_{i}', 'is_summonable': True},
                     'components': {'minecraft:type_family': {'family': ['actor', f'family_{i}']},
                                    'minecraft:health': {'value': 20, 'max': 20}}}
            archive.writestr(f'BP/entities/test_{i}.json',
                             json.dumps({'format_version': '1.21.130', 'minecraft:entity': actor}))
    return data.getvalue()


def snapshot(cdp):
    cdp.send('HeapProfiler.collectGarbage')
    result = cdp.send('Memory.getDOMCounters')
    result['heapBytes'] = cdp.send('Runtime.getHeapUsage')['usedSize']
    result['visibilityListeners'] = cdp.send('Runtime.evaluate', {
        'expression': '(getEventListeners(document).visibilitychange || []).length',
        'includeCommandLineAPI': True})['result']['value']
    return result


def run(p, pc, out, key, data, count):
    cdp = p.context.new_cdp_session(p)
    begin = perf_counter()
    a = api['start'](p, pc, data)
    p.set_default_timeout(15000)

    def by(k, v):
        return a.locator(f'[data-ai-{k}="{v}"]')

    def act(v):
        by('action', v).click()

    def tab(v):
        by('view', v).click()

    def read(v):
        return by('field', v)

    def shot(v):
        if not data:
            p.wait_for_timeout(180)
            p.screenshot(path=out/(key+'-'+v+'.png'))

    def elapsed(start):
        return round((perf_counter()-start)*1000)

    launch = by('preset', 'advanced')
    launch.wait_for()
    metrics = dict(extraEntities=count, projectToGalleryMs=elapsed(begin), gallery=snapshot(cdp))
    if data:
        api['field'](a, 'search').fill(f'brisa:test_{count-1}')
        expect(a.locator(f'[data-actor="brisa:test_{count-1}"]')).to_have_count(1)
    assert not p.evaluate("performance.getEntriesByType('resource').some(r=>r.name.endsWith('/entity-ai-ui.js'))")
    before = perf_counter()
    launch.click()
    read('range').wait_for()
    metrics['firstGuidedMs'] = elapsed(before)
    shot('guided')
    before = perf_counter()
    tab('nodes')
    by('state', 'watch').wait_for()
    metrics['nodesMs'] = elapsed(before)
    metrics['nodes'] = snapshot(cdp)
    expect(a.locator('[data-ai-state]')).to_have_count(6)
    expect(a.locator('[data-ai-edge]')).to_have_count(15)
    shot('nodes')
    # Measure the synchronous input-to-inspector work separately from Playwright IPC.
    times = a.locator('.fc-stage').evaluate("""el=>{
        const rows=[...el.querySelectorAll('[data-ai-edge]')],times=[];
        for(const r of rows){
            if(r.getBoundingClientRect().width<15)throw Error('Hidden transition '+r.title);
            const start=performance.now();
            r.click();
            const panel=el.closest('.ai-workspace').querySelector('[data-ai-field=priority]');
            if(!panel.offsetWidth)throw Error('missing inspector');
            times.push(performance.now()-start);
        }
        return times;
    }""")
    metrics['inspectMedianMs'] = round(median(times), 2)
    metrics['inspectMaxMs'] = round(max(times), 2)
    edge = by('edge', 'watch_alert_detect')
    if pc:
        edge.click()
    else:
        edge.tap()
    read('priority').fill('7')
    shot('edge')
    act('add-condition')
    read('condition-0-type').select_option('visible')
    tab('guided')
    tab('nodes')
    expect(read('priority')).to_have_value('7')
    expect(read('condition-0-type')).to_have_value('visible')
    if not pc:
        p.set_viewport_size({'width': 808, 'height': 390})
        expect(read('priority')).to_have_value('7')
        shot('landscape')
        p.set_viewport_size({'width': 390, 'height': 808})
    act('remove-condition')
    tab('test')
    act('step')
    current = a.locator('[data-ai-current]')
    expect(current).to_have_attribute('data-ai-current', 'watch')
    read('visible').check()
    act('step')
    expect(current).to_have_attribute('data-ai-current', 'alert')
    expect(a.locator('.ai-acquired:visible')).to_contain_text('zombie A')
    shot('test')
    act('second')
    expect(current).to_have_attribute('data-ai-current', 'chase')
    read('visible').uncheck()
    act('second')
    act('second')
    read('visible').check()
    act('second')
    expect(a.locator('[data-ai-signals]')).to_have_attribute('data-ai-signals', '1')
    shot('chase')
    assert by('state', 'chase').evaluate("""e=>{
        const r=e.getBoundingClientRect(),p=e.closest('.fc-stage').getBoundingClientRect();
        return r.left>=p.left-1&&r.right<=p.right+1&&r.top>=p.top-1&&r.bottom<=p.bottom+1
    }""")
    act('second-actor')
    act('second')
    expect(current).to_have_attribute('data-ai-current', 'watch')
    act('actor-0')
    # A continued advancing while we observed B. It reached melee at 4.4 seconds.
    expect(current).to_have_attribute('data-ai-current', 'attack')
    expect(a.locator('[data-ai-signals]')).to_have_attribute('data-ai-signals', '1')
    # Leaving Test during playback must detach the visibility listener each time.
    checks = []
    for i in range(3):
        tab('test')
        before = current.inner_text()
        act('play')
        expect(current).not_to_have_text(before)
        api['panel'](a, 'general')
        expect(a.locator('.ai-root')).to_have_count(0)
        checks.append(snapshot(cdp))
        api['panel'](a, 'ai')
        current.wait_for()
    metrics['afterLeavingTest'] = checks
    assert len({s['visibilityListeners'] for s in checks}) == 1, checks
    tab('nodes')
    act('add-state')
    read('name').fill('Noise')
    read('name').blur()
    a.locator('.fc-fit').click()
    by('state', 'watch').click()
    act('duplicate')
    expect(a.locator('[data-ai-state]')).to_have_count(8)
    act('arrange')
    shot('more')
    api['action'](a, 'undo')
    api['action'](a, 'redo')
    expect(a.locator('[data-ai-state]')).to_have_count(8)
    api['panel'](a, 'general')
    print('PASS', key, json.dumps(metrics), flush=True)
    return metrics


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('mobile', type=Path)
    parser.add_argument('pc', type=Path)
    parser.add_argument('--out', type=Path, default=Path('build/qa19/ai-view'))
    parser.add_argument('--large', type=int, default=500, help='Synthetic entities in second profile, zero to skip')
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.environ['CHROME'])
        results = {'browser': b.version, 'mobile': str(args.mobile), 'pc': str(args.pc)}
        for count in ([0, args.large] if args.large else [0]):
            data = seed(b, args.pc, args.out, count) if count else None
            for pc in (True, False):
                key = ('desktop' if pc else 'touch') + ('-large' if count else '')
                with api['session'](b, args.pc if pc else args.mobile, pc, args.out, key) as page:
                    results[key] = run(page, pc, args.out, key, data, count)
                (args.out/'timings.json').write_text(json.dumps(results, indent=2), encoding='utf-8')
        b.close()
