"""Network-free tests. Run after bootstrap.py to include the packaged-app checks."""
from io import BytesIO
import json
from pathlib import Path
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch
from zipfile import ZipFile

from audit import checks, material_routes
from inventory import (DEFAULT_PACKAGE, KINDS, Package, ROOT, canonical, fields, resolve,
                       snapshots, delta, version)
from probe import changed
from review import (REVIEW, candidate, compare_rules, proposal, refresh, simple_schema)
from upstream import checked_zip, discover, form_facets, named_metadata, read_registry


class RegistryTests(unittest.TestCase):
    def test_references_and_branch_unions(self):
        docs = {'a/main.json': {'anyOf': [{'$ref': '../b%20c.json#/definitions/foo~1bar'},
                                         {'$ref': './main.json'}]},
                'b c.json': {'definitions': {'foo/bar': {'properties': {'one': {'type': 'number'}}}}}}
        self.assertEqual(resolve(docs, 'a/main.json', '../b%20c.json#/definitions/foo~1bar')[0], 'b c.json')
        self.assertEqual(list(fields(docs, 'a/main.json', docs['a/main.json'])), ['one'])
        with self.assertRaises(KeyError):
            resolve(docs, 'a/main.json', 'wrong.json')

    def test_semantic_delta(self):
        left = {'type': 'array', 'minItems': 1, 'items': {'type': 'integer', 'minimum': 0}}
        right = {'type': 'object', 'required': ['min'], 'properties': {'min': {'type': 'integer'}}}
        keys = {k for _, k, _, _ in compare_rules(left, right)}
        self.assertTrue({'type', 'items', 'minimum', 'properties', 'required'} <= keys)
        reference = {'components': {'type': 'object', 'properties': {'x': left}}}
        new = {'components': {'type': 'object', 'properties': {'x': right}}}
        a, b = (snapshots(d, {'sample': [('components', d['components'])]}) for d in (reference, new))
        self.assertIn(['sample/x', 'type', ['"array"'], ['"object"']], delta(a, b))

    def test_api_signature_and_enum(self):
        one = {'classes': [{'name': 'X', 'functions': [{'name': 'subscribe', 'arguments': []}]}]}
        two = {'classes': [{'name': 'X', 'functions': [{'name': 'subscribe', 'arguments': ['event']}]}]}
        name = 'classes/X/functions/subscribe'
        self.assertNotEqual(named_metadata(one)[name], named_metadata(two)[name])
        rules = list(compare_rules({'enum': [1, 2], 'default': False}, {'enum': [1], 'default': True}))
        self.assertEqual({k for _, k, _, _ in rules}, {'enum', 'default'})

    def test_block_gate_changes_are_typed(self):
        before = {'properties': {'ambient_occlusion': {'default': True, 'type': 'boolean'},
                                 'offset': {'default': {'y': False}}},
                  'dependentRequired': {'minecraft:geometry': []},
                  'x-runtime-constraint-description': 'Requires an experiment before version 1.21.60.'}
        after = {'properties': {'ambient_occlusion': {'default': 1, 'type': 'number',
                                                       'minimum': 0, 'maximum': 10},
                                'offset': {'default': {'y': 0}}},
                 'dependentRequired': {'minecraft:geometry': ['minecraft:material_instances']},
                 'x-runtime-constraint-description': 'This rule changed.'}
        diff = list(compare_rules(before, after))
        self.assertIn(['/properties/ambient_occlusion', 'default', True, 1], diff)
        self.assertIn(['/properties/offset', 'default', {'y': False}, {'y': 0}], diff)
        self.assertIn(['', 'dependentRequired', before['dependentRequired'], after['dependentRequired']], diff)
        self.assertEqual({row[1] for row in diff}, {'type', 'default', 'minimum', 'maximum',
                                                    'dependentRequired', 'x-runtime-constraint-description'})

    def test_inconsistent_default_not_proposed(self):
        for rule in ({'type': 'number', 'default': True},
                     {'type': 'integer', 'default': 0.5},
                     {'type': 'string', 'default': 'alpha', 'enum': ['beta']},
                     {'type': 'number', 'maximum': 10, 'default': 10.5},
                     {'type': 'number', 'minimum': 2, 'maximum': 1},
                     {'type': 'object', 'properties': {'x': {'type': 'boolean',
                          'description': 'Requires an experiment.'}}}):
            self.assertIsNone(simple_schema(rule), rule)
        self.assertEqual(simple_schema({'type': 'boolean', 'default': False})['default'], False)

    def test_form_restrictions(self):
        a = {'requiredExperiment': 'First', 'fields': [{'id': 'a/b', 'defaultValue': True}, {'id': 'b'}]}
        b = {'requiredExperiment': 'Second', 'versionIntroduced': '1.26.20', 'restrictions': ['base'],
             'fields': [{'id': 'b'}, {'id': 'a/b', 'defaultValue': 1}]}
        changed = list(compare_rules(a, b, form_facets))
        self.assertIn(['/fields/a~1b', 'defaultValue', True, 1], changed)
        self.assertEqual({row[1] for row in changed},
                         {'requiredExperiment', 'versionIntroduced', 'restrictions', 'defaultValue'})

    def test_versioned_material_reference(self):
        def material(filename, fields):
            mapping = {'minecraft:material_instances': [('component.json', {
                'additionalProperties': {'oneOf': [{'type': 'string'}, {'$ref': filename}]}})]}
            return snapshots({filename: {'properties': {'ambient_occlusion': fields}}}, mapping)
        before = material('1.26.10/material.json', {'type': 'boolean', 'default': True})
        after = material('1.26.20/material.json', {'type': 'number', 'default': 1, 'minimum': 0, 'maximum': 10})
        diff = delta(before, after)
        self.assertIn(['minecraft:material_instances/*/ambient_occlusion', 'default', ['true'], ['1']], diff)
        self.assertEqual({row[1] for row in diff}, {'default', 'type', 'minimum', 'maximum'})

    def test_numeric_order_and_beta_separation(self):
        self.assertGreater(version('v1.26.100.1'), version('v1.26.90.22-preview'))
        documents = {'server/item/' + n + '/Item Components.json': {'properties': {n: {}}}
                     for n in ('1.26.80', '1.26.100', 'beta')}
        self.assertEqual(list(read_registry(documents, 'item')[1]), ['1.26.100'])
        self.assertEqual(list(read_registry(documents, 'item', True)[1]), ['beta'])
        self.assertEqual(read_registry({}, 'block', True), (None, {}))
        with self.assertRaises(ValueError):
            read_registry({}, 'block')

    def test_release_metadata(self):
        def fake(url):
            if '/commits/' in url:
                return b'{"sha":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"}'
            names = ['v1.27.0.4-preview', 'v1.26.10.2', 'v1.26.100.1', 'invalid']
            return json.dumps([{'tag_name': t, 'draft': False, 'prerelease': t.endswith('-preview'),
                                'assets': [{'name': 'bedrock-samples-' + t + '-min.zip',
                                            'digest': 'sha256:' + '1' * 64}]} for t in names]).encode()
        with patch('upstream.fetch', side_effect=fake):
            data = discover()
        self.assertEqual(data['stable']['samples']['tag'], 'v1.26.100.1')
        self.assertEqual(data['preview']['schemas']['tag'], 'v1.27.0.4-preview')
        previous = json.loads(canonical(data))
        previous['stable']['schemas']['content'] = '0' * 64
        self.assertFalse(changed(previous, data))
        data['stable']['samples']['sha256'] = '2' * 64
        self.assertTrue(changed(previous, data))

    def test_tampered_cache(self):
        with tempfile.TemporaryDirectory() as folder:
            file = Path(folder) / 'archive.zip'
            with ZipFile(file, 'w') as z:
                z.writestr('archive/forms/a.json', '{}')
                z.comment = b'a' * 40
            with self.assertRaisesRegex(ValueError, 'checksum'):
                checked_zip(file, 'samples', {'sha256': 'b' * 64})
            with self.assertRaisesRegex(ValueError, 'commit'):
                checked_zip(file, 'schemas', {'commit': 'b' * 40})
            with self.assertRaisesRegex(ValueError, 'changed'):
                checked_zip(file, 'schemas', {'commit': 'a' * 40, 'content': 'b' * 64})

    def test_reject_unsafe_or_unsupported_rules(self):
        for rule in ({'type': 'string', 'pattern': '^x'}, {'type': 'object', 'properties': {'__proto__': {}}},
                     {'type': 'array', 'minItems': 1, 'items': {'type': 'number'}},
                     {'type': 'object', 'oneOf': []}, {'type': 'object', 'required': ['x']},
                     {'type': 'object', 'properties': {'x': {'$ref': 'https://invalid.invalid'}}},
                     {'type': 'boolean', 'default': None}, {'type': ['array', 'number']}):
            self.assertIsNone(simple_schema(rule))

    def test_review_candidate(self):
        identifier = 'minecraft:new_component'
        node = {'type': 'object', 'x-format-version': '1.26.80',
                'properties': {'max': {'type': 'integer', 'minimum': 0}}}
        matches = [('server/entity/1.26.80/Components.json', node)]
        old = SimpleNamespace(stable={k: ('', {}) for k in KINDS})
        new = SimpleNamespace(stable={k: ('', {}) for k in KINDS}, docs={},
                              records={k: {'tag': 'v1.26.80.1'} for k in ('samples', 'schemas')})
        new.stable['entity'][1][identifier] = matches
        editor = SimpleNamespace(stable='1.26.70', components=lambda k: {})
        result = candidate(editor, old, new, 3)
        self.assertEqual(result['components'][0]['schema']['properties']['max']['minimum'], 0)
        self.assertEqual(result['revision'], 3)
        node['description'] = 'Requires an experiment.'
        self.assertIsNone(proposal({}, matches, identifier, 'entity', '1.26.80'))
        del node['description']
        new.metadata = {'forms/entity/example.form.json': {
            'id': identifier, 'fields': [{'id': 'max', 'requiredExperiment': 'Upcoming Creator Features'}]}}
        self.assertFalse(candidate(editor, old, new, 4)['components'])
        new.metadata = {}
        new.records['schemas']['tag'] += '-preview'
        self.assertFalse(candidate(editor, old, new, 4)['components'])

    def test_no_change_is_idempotent(self):
        previous = json.loads((REVIEW / 'sources.json').read_text(encoding='utf-8'))
        before = {p.name: p.read_bytes() for p in REVIEW.iterdir() if p.is_file()}
        self.assertFalse(refresh(None, previous, offline=True))
        self.assertEqual({p.name: p.read_bytes() for p in REVIEW.iterdir() if p.is_file()}, before)

    def test_nested_zip_parity(self):
        def make_package(value, when):
            data = BytesIO()
            with ZipFile(data, 'w') as z:
                z.writestr(ROOT + 'formatVersions.json', '{"formatVersions":[],"currentStable":"1.26.70"}')
                z.writestr(ROOT + 'schemas.json', '{}')
                z.writestr('test', value)
                z.comment = when
            return data.getvalue()
        def make_outer(name, value, when):
            archive = BytesIO()
            with ZipFile(archive, 'w') as z:
                z.writestr(name, make_package(value, when))
            return Package(archive)
        android = make_outer('assets/packages.zip', b'one', b'first')
        windows = make_outer('BridgePC/assets/packages.zip', b'one', b'second')
        self.assertFalse(android.compare(windows))
        changed_peer = make_outer('assets/packages.zip', b'two', b'first')
        self.assertEqual(android.compare(changed_peer), ['test'])

    @unittest.skipUnless(DEFAULT_PACKAGE.exists(), 'Run bootstrap.py first')
    def test_editor_package(self):
        package = Package()
        self.assertGreaterEqual(len(checks(package)), 65)
        key = 'block/v1.26.0/components/mobile-1.26.50-material_instances.json'
        material = package.documents[key]['definitions']['material_instance']['properties']['ambient_occlusion']
        material['default'] = True
        with self.assertRaisesRegex(ValueError, '1.26.50'):
            material_routes(package)
        path = 'general/reference/identifiers.json'
        package.documents[path]['definitions']['voxel_shape_identifiers']['anyOf'][0]['$ref'] = 'typo.json'
        with self.assertRaisesRegex(ValueError, 'unresolved'):
            checks(package)


if __name__ == '__main__':
    unittest.main()
