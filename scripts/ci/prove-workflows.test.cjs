const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const test = require('node:test');

test('the CAT duplicate proof permits exactly one repeated test under the original execution contract', () => {
  const script = String.raw`
import copy
import runpy
import sys

proof = runpy.run_path(sys.argv[1])
check = proof['certified_duplicate']
workflow = proof['CAT_WORKFLOW']
test_file = proof['PROVIDER_TEST']
command = proof['NODE_TEST']
base = {'jobs': {'pure': {'runs-on': 'ubuntu-latest', 'steps': [
    {'uses': 'actions/setup-node@v4', 'with': {'node-version': '22.13.0'}},
    {'name': proof['RETAINED_STEP'], 'run': command + ' tests/api.test.cjs ' + test_file},
    {'name': proof['TRIMMED_STEP'], 'run': command + ' tests/catalog.test.cjs ' + test_file},
]}}}
head = copy.deepcopy(base)
head['jobs']['pure']['steps'][2]['run'] = command + ' tests/catalog.test.cjs'
assert check(workflow, base, head)['test'] == test_file
assert check('.github/workflows/other.yml', base, head) is None
assert check(workflow, base, base) is None

for drift in ({'if': 'false'}, {'env': {'NODE_OPTIONS': '--experimental-test-isolation=none'}},
              {'working-directory': 'other'}, {'continue-on-error': 'true'},
              {'run': command + ' tests/api.test.cjs'}):
    mismatched = copy.deepcopy(base)
    mismatched['jobs']['pure']['steps'][1].update(drift)
    unsafe = copy.deepcopy(head)
    unsafe['jobs']['pure']['steps'][1].update(drift)
    assert check(workflow, mismatched, unsafe) is None

changed = copy.deepcopy(head)
changed['jobs']['pure']['steps'][2]['run'] = command + ' tests/new.test.cjs'
assert check(workflow, base, changed) is None
changed = copy.deepcopy(head)
changed['jobs']['pure']['runs-on'] = 'windows-latest'
assert check(workflow, base, changed) is None
for config in (base, head):
    config['env'] = {'NODE_OPTIONS': '--experimental-test-isolation=none'}
assert check(workflow, base, head) is None
`;
  assert.doesNotThrow(() => execFileSync('python', ['-B', '-c', script, path.join(__dirname, 'prove-workflows.py')]));
});

test('the additive proof certifies only a new unit file at the end of the intake step', () => {
  const script = String.raw`
import copy
import runpy
import sys

proof = runpy.run_path(sys.argv[1])
check = proof['certified_test_append']
workflow = proof['INTAKE_WORKFLOW']
job = proof['INTAKE_JOB']
file = 'tests/scan-alignment.test.cjs'
command = proof['NODE_TEST'] + ' tests/plan-intake.test.cjs'
base = {'on': {'pull_request': {}, 'workflow_dispatch': {}},
        'jobs': {job: {'runs-on': 'ubuntu-latest', 'steps': [
            {'name': 'Syntax', 'run': 'node --check js/plan-intake.js'},
            {'name': 'Unit regressions', 'run': command},
            {'name': 'Browser', 'run': 'node --test tests/upload.browser.test.cjs'},
        ]}}}
head = copy.deepcopy(base)
step = head['jobs'][job]['steps'][1]
step['run'] += ' ' + file
present = lambda path: path == file
assert check(workflow, base, head, present)['test'] == file
assert check(workflow, base, head, lambda path: False) is None
assert check('.github/workflows/other.yml', base, head, present) is None
for run in (proof['NODE_TEST'] + ' ' + file, command + ' tests/plan-intake.test.cjs',
            command + ' ' + file + ' tests/second.test.cjs',
            command + ' ' + file + ' || true', command + ' ' + file + '\nexit 0',
            proof['NODE_TEST'] + ' ' + file + ' tests/plan-intake.test.cjs',
            command + ' tests/../scan-alignment.test.cjs'):
    variant = copy.deepcopy(head)
    variant['jobs'][job]['steps'][1]['run'] = run
    assert check(workflow, base, variant, lambda path: True) is None
for context in ({'if': 'false'}, {'continue-on-error': 'true'}, {'working-directory': 'test'},
                {'env': {'NODE_OPTIONS': '--test-only'}}, {'shell': 'python'}):
    variant = copy.deepcopy(head)
    variant['jobs'][job]['steps'][1].update(context)
    assert check(workflow, base, variant, present) is None
variant = copy.deepcopy(head)
variant['jobs'][job]['steps'][0]['run'] += '\nnode --check js/scan-alignment.js'
assert check(workflow, base, variant, present) is None
variant = copy.deepcopy(head)
variant['on'].pop('pull_request')
assert check(workflow, base, variant, present) is None
`;
  assert.doesNotThrow(() => execFileSync('python', ['-B', '-c', script, path.join(__dirname, 'prove-workflows.py')]));
});


test('the Consolidation proof certifies only the 45-to-75 minute blocking timeout change', () => {
  const script = String.raw`
import copy
import runpy
import sys

proof = runpy.run_path(sys.argv[1])
check = proof['certified_contract_timeout']
workflow = proof['CONSOLIDATION_WORKFLOW']
base = {'on': {'pull_request': {}, 'workflow_dispatch': {}},
        'jobs': {'contract': {'timeout-minutes': '45', 'steps': [{'run': 'node --test'}]},
                 'historical': {'timeout-minutes': '60'}}}
head = copy.deepcopy(base)
head['jobs']['contract']['timeout-minutes'] = '75'
assert check(workflow, base, head) == {'job': 'contract', 'fromMinutes': 45, 'toMinutes': 75}
assert check('.github/workflows/other.yml', base, head) is None
for limit in ('44', '45', '76'):
    variant = copy.deepcopy(head)
    variant['jobs']['contract']['timeout-minutes'] = limit
    assert check(workflow, base, variant) is None
for key, value in (('continue-on-error', 'true'), ('steps', []), ('if', 'false')):
    variant = copy.deepcopy(head)
    variant['jobs']['contract'][key] = value
    assert check(workflow, base, variant) is None
variant = copy.deepcopy(head)
variant['on'].pop('pull_request')
assert check(workflow, base, variant) is None
variant = copy.deepcopy(head)
variant['jobs']['historical']['timeout-minutes'] = '90'
assert check(workflow, base, variant) is None
`;
  assert.doesNotThrow(() => execFileSync('python', ['-B', '-c', script, path.join(__dirname, 'prove-workflows.py')]));
});

test('the urban terrain proof preserves the original gates and adds only the named checks and paths', () => {
  const script = String.raw`
import copy
import runpy
import sys

proof = runpy.run_path(sys.argv[1])
check = proof['certified_urban_terrain_coverage']
workflow = proof['TERRAIN_WORKFLOW']
syntax = proof['URBAN_SYNTAX']
unit_tests = proof['URBAN_UNIT_TESTS']
browser_test = proof['URBAN_BROWSER_TEST']
tests = (*unit_tests, browser_test)
base = {'on': {'pull_request': {'branches': ['master'], 'paths': ['index.html', workflow]}, 'workflow_dispatch': {}},
        'jobs': {'terrain': {'timeout-minutes': '20', 'steps': [
            {'name': proof['TERRAIN_UNIT_STEP'], 'run': 'node --check js/territory-placement-ui.js\nnode --test tests/territory-integration.test.cjs\npython tests/terrain_schema.test.py\n'},
            {'name': proof['TERRAIN_BROWSER_STEP'], 'run': proof['NODE_TEST'] + ' tests/terrain.browser.test.cjs'},
        ]}}}
head = copy.deepcopy(base)
head['on']['pull_request']['paths'][1:1] = proof['URBAN_PATHS']
head['jobs']['terrain']['steps'][0]['run'] = (
    'node --check js/territory-placement-ui.js\n' +
    ''.join(f'node --check {path}\n' for path in syntax) +
    'node --test tests/territory-integration.test.cjs\n' +
    'node --test ' + ' '.join(unit_tests) + '\npython tests/terrain_schema.test.py\n'
)
head['jobs']['terrain']['steps'][1]['run'] += ' ' + browser_test
present = lambda path: path in tests
assert check(workflow, base, head, present)['newInvocations'] == tests
assert check('.github/workflows/other.yml', base, head, present) is None
assert check(workflow, base, head, lambda path: path in unit_tests) is None
for key in ('workflow_dispatch', 'pull_request'):
    variant = copy.deepcopy(head)
    variant['on'].pop(key)
    assert check(workflow, base, variant, present) is None
variant = copy.deepcopy(head)
variant['on']['pull_request']['paths'].remove('index.html')
assert check(workflow, base, variant, present) is None
variant = copy.deepcopy(head)
variant['jobs']['terrain']['steps'][1]['run'] = proof['NODE_TEST'] + ' ' + browser_test
assert check(workflow, base, variant, present) is None
variant = copy.deepcopy(head)
variant['jobs']['terrain']['steps'][0]['run'] += 'exit 0\n'
assert check(workflow, base, variant, present) is None
`;
  assert.doesNotThrow(() => execFileSync('python', ['-B', '-c', script, path.join(__dirname, 'prove-workflows.py')]));
});

test('manual baseline resolution preserves the PR base, comparisons and assertions', () => {
  const script = String.raw`
import copy, pathlib, runpy, sys, yaml
proof = runpy.run_path(sys.argv[1])
check = proof['certified_base_resolution']
for name, target in [('nav3d-pro-v1', 'walk-controls-vs-master'),
                     ('presentation-ux-stability', 'presentation-regressions-base')]:
    path = '.github/workflows/' + name + '.yml'
    head = yaml.load((pathlib.Path(sys.argv[1]).parents[2] / path).read_bytes(), Loader=yaml.BaseLoader)
    base = copy.deepcopy(head)
    del base['jobs']['resolve-base']
    job = base['jobs'][target]
    del job['needs']
    prev = '$' + '{{ github.event.pull_request.base.sha }}'
    refs = [s['with'] for s in job['steps'] if s.get('with', {}).get('ref') == '$' + '{{ needs.resolve-base.outputs.sha }}']
    assert len(refs) == 1
    refs[0]['ref'] = prev
    if name.startswith('presentation'):
        job['env']['BASE_SHA'] = prev
    assert check(path, base, head)['job'] == target
    assert not check('other.yml', base, head)
    for job_id in (target, 'resolve-base'):
        for drift in ({'if': 'false'}, {'continue-on-error': 'true'}, {'steps': []}):
            changed = copy.deepcopy(head)
            changed['jobs'][job_id].update(drift)
            assert not check(path, base, changed)
    changed = copy.deepcopy(head)
    changed['jobs']['resolve-base']['steps'][0]['with']['ref'] = 'master'
    assert not check(path, base, changed)
    changed = copy.deepcopy(head)
    changed['jobs'][target]['steps'][-1]['run'] = 'exit 0'
    assert not check(path, base, changed)
`;
  execFileSync('python', ['-B', '-c', script, path.join(__dirname, 'prove-workflows.py')]);
});
