import copy
import json
import pathlib
import re
import subprocess
import sys

import yaml

CAT_WORKFLOW = '.github/workflows/cat-ia-v1.yml'
PROVIDER_TEST = 'tests/photo-reform-provider.test.cjs'
RETAINED_STEP = 'photo-reform/1 server (closed by default) against a LOCAL fake provider, and its browser client without provider secrets'
TRIMMED_STEP = 'CatalogProductV1 core, and the guards of R03, R02-A and the photo project with the catalogue loaded'
NODE_TEST = 'node --test --test-concurrency=1'
INTAKE_WORKFLOW = '.github/workflows/multiformat-import.yml'
INTAKE_JOB = 'import-and-regressions'
INTAKE_UNIT_STEP = 'Unit regressions'
UNIT_FILE = r'tests/[a-z0-9][a-z0-9_-]*\.test\.cjs'


CONSOLIDATION_WORKFLOW = '.github/workflows/consolidation-regression.yml'
TERRAIN_WORKFLOW = '.github/workflows/point-8c-d-terrain.yml'
URBAN_SYNTAX = ('js/urban-context-core.js', 'js/urban-context-ui.js', 'js/osm-urban-provider.js')
URBAN_UNIT_TESTS = (
    'tests/urban-context-core.test.cjs', 'tests/osm-urban-provider.test.cjs',
    'tests/territory-runtime-urban.test.cjs', 'tests/scene-site-core.test.cjs',
)
URBAN_BROWSER_TEST = 'tests/paisaje-urbano.browser.test.cjs'
URBAN_PATHS = (
    *URBAN_SYNTAX, 'js/territory-map-adapter.mjs', 'js/scene-site-core.js',
    'js/scene-export-ui.js', 'js/pelicula-efectos-ui.js', *URBAN_UNIT_TESTS,
    URBAN_BROWSER_TEST, 'tests/fixtures/urban-context.cjs',
)
TERRAIN_UNIT_STEP = 'Contracts and unit tests'
TERRAIN_BROWSER_STEP = 'Synthetic terrain and navigation regressions'


def normalized(jobs):
    return json.dumps(jobs, sort_keys=True).replace(
        'github.event.pull_request.head.sha }}',
        'github.event.pull_request.head.sha || github.sha }}',
    )


def certified_duplicate(workflow, base, head):
    if workflow != CAT_WORKFLOW:
        return None
    expected = copy.deepcopy(base)
    pure = expected['jobs'].get('pure', {})
    if any(key in config for config in (base, pure) for key in ('env', 'defaults')):
        return None
    steps = pure.get('steps', [])
    retained = [i for i, step in enumerate(steps) if step.get('name') == RETAINED_STEP]
    trimmed = [i for i, step in enumerate(steps) if step.get('name') == TRIMMED_STEP]
    if len(retained) != 1 or len(trimmed) != 1 or retained[0] >= trimmed[0]:
        return None
    node_steps = [step for step in steps if step.get('uses', '').startswith('actions/setup-node@')]
    if node_steps != [{'uses': 'actions/setup-node@v4', 'with': {'node-version': '22.13.0'}}]:
        return None
    if steps.index(node_steps[0]) >= retained[0]:
        return None

    for index in (retained[0], trimmed[0]):
        step = steps[index]
        if set(step) != {'name', 'run'} or '\n' in step['run']:
            return None
        words = step['run'].split()
        if words[:3] != NODE_TEST.split() or words[3:].count(PROVIDER_TEST) != 1:
            return None
        if len(words) < 5 or not all(re.fullmatch(r'tests/[\w.-]+\.test\.cjs', path) for path in words[3:]):
            return None

    command = steps[trimmed[0]]['run']
    steps[trimmed[0]]['run'] = ' '.join(word for word in command.split() if word != PROVIDER_TEST)
    if expected != head:
        return None
    return {
        'job': 'pure',
        'test': PROVIDER_TEST,
        'command': NODE_TEST,
        'retainedStep': RETAINED_STEP,
        'trimmedStep': TRIMMED_STEP,
        'scope': 'one duplicate file invocation; the original file still runs in the same job',
    }


def certified_test_append(workflow, base, head, new_test):
    if workflow != INTAKE_WORKFLOW:
        return None
    expected = copy.deepcopy(base)
    old_steps = expected['jobs'][INTAKE_JOB]['steps']
    new_steps = head['jobs'].get(INTAKE_JOB, {}).get('steps', [])
    matches = [i for i, step in enumerate(old_steps) if step.get('name') == INTAKE_UNIT_STEP]
    if len(matches) != 1 or len(old_steps) != len(new_steps):
        return None
    i = matches[0]
    step, after = old_steps[i], new_steps[i]
    if set(step) != {'name', 'run'} or set(after) != set(step):
        return None
    command = step['run']
    if not re.fullmatch(NODE_TEST + f'(?: {UNIT_FILE})+', command):
        return None
    extension = re.fullmatch(re.escape(command) + f' ({UNIT_FILE})', after['run'])
    if extension is None:
        return None
    filename = extension[1]
    step['run'] = after['run']
    if expected != head or filename in command.split() or not new_test(filename):
        return None
    return {'job': INTAKE_JOB, 'step': INTAKE_UNIT_STEP, 'test': filename,
            'command': NODE_TEST, 'scope': 'one new regular test file appended; original invocations preserved'}


def certified_contract_timeout(workflow, base, head):
    if workflow != CONSOLIDATION_WORKFLOW:
        return None
    expected = copy.deepcopy(base)
    contract = expected['jobs'].get('contract', {})
    if contract.get('timeout-minutes') != '45':
        return None
    contract['timeout-minutes'] = '75'
    if expected != head:
        return None
    return {'job': 'contract', 'fromMinutes': 45, 'toMinutes': 75}


def certified_urban_terrain_coverage(workflow, base, head, regular_test):
    if workflow != TERRAIN_WORKFLOW:
        return None
    expected = copy.deepcopy(base)
    paths = expected['on'].get('pull_request', {}).get('paths', [])
    if paths.count(workflow) != 1 or any(path in paths for path in URBAN_PATHS):
        return None
    insertion = paths.index(workflow)
    paths[insertion:insertion] = URBAN_PATHS

    steps = expected['jobs'].get('terrain', {}).get('steps', [])
    units = [step for step in steps if step.get('name') == TERRAIN_UNIT_STEP]
    browsers = [step for step in steps if step.get('name') == TERRAIN_BROWSER_STEP]
    if len(units) != 1 or len(browsers) != 1:
        return None
    unit, browser = units[0], browsers[0]
    if set(unit) != {'name', 'run'} or set(browser) != {'name', 'run'}:
        return None
    syntax_anchor = 'node --check js/territory-placement-ui.js\n'
    unit_anchor = 'node --test tests/territory-integration.test.cjs\n'
    if unit['run'].count(syntax_anchor) != 1 or unit['run'].count(unit_anchor) != 1:
        return None
    if not re.fullmatch(NODE_TEST + r'(?: tests/[a-z0-9][a-z0-9_-]*\.browser\.test\.cjs)+', browser['run']):
        return None
    checks = ''.join(f'node --check {path}\n' for path in URBAN_SYNTAX)
    unit['run'] = unit['run'].replace(syntax_anchor, syntax_anchor + checks)
    unit['run'] = unit['run'].replace(unit_anchor, unit_anchor + 'node --test ' + ' '.join(URBAN_UNIT_TESTS) + '\n')
    browser['run'] += ' ' + URBAN_BROWSER_TEST

    tests = (*URBAN_UNIT_TESTS, URBAN_BROWSER_TEST)
    if expected != head or not all(regular_test(path) for path in tests):
        return None
    return {'job': 'terrain', 'newInvocations': tests, 'addedPaths': URBAN_PATHS}


def certified_base_resolution(workflow, base, head):
    # Validate the entire workflow including triggers, permissions and every step.
    target = {
        '.github/workflows/nav3d-pro-v1.yml': 'walk-controls-vs-master',
        '.github/workflows/presentation-ux-stability.yml': 'presentation-regressions-base',
    }.get(workflow)
    if not target or 'resolve-base' in base['jobs'] or target not in base['jobs']:
        return None
    expected = copy.deepcopy(base)
    job = expected['jobs'][target]
    old = '${{ github.event.pull_request.base.sha }}'
    new = '${{ needs.resolve-base.outputs.sha }}'
    checkouts = [step['with'] for step in job.get('steps', [])
                 if step.get('uses') == 'actions/checkout@v4' and step.get('with', {}).get('ref') == old]
    if len(checkouts) != 1 or 'needs' in job:
        return None
    if target == 'presentation-regressions-base':
        if job.get('env', {}).get('BASE_SHA') != old:
            return None
        job['env']['BASE_SHA'] = new
    checkouts[0]['ref'] = new
    job['needs'] = 'resolve-base'
    expected['jobs']['resolve-base'] = {
        'runs-on': 'ubuntu-latest',
        'outputs': {'sha': '${{ steps.base.outputs.sha }}'},
        'steps': [
            {'uses': 'actions/checkout@v4', 'with': {
                'ref': '${{ github.event.pull_request.base.sha || github.event.repository.default_branch }}'}},
            {'id': 'base', 'run': 'echo "sha=$(git rev-parse HEAD)" >> "$GITHUB_OUTPUT"'},
        ],
    }
    return {'job': target} if head == expected else None


def tree_entry(ref, path):
    return subprocess.check_output(['git', 'ls-tree', '--full-tree', ref, '--', path]).decode().strip()


def read(ref, workflow):
    return yaml.load(subprocess.check_output(['git', 'show', f'{ref}:{workflow}']), Loader=yaml.BaseLoader)


def main(base, head, output):
    files = subprocess.check_output(['git', 'ls-tree', '-r', '--name-only', base, '.github/workflows']).decode().splitlines()
    def regular_test(path):
        return tree_entry(head, path).startswith('100644 blob ')

    def new_test(path):
        return not tree_entry(base, path) and regular_test(path)

    results = []
    for workflow in files:
        before, after = read(base, workflow), read(head, workflow)
        result = {'workflow': workflow, 'existingTriggers': 'unchanged', 'dispatch': 'enabled'}
        if normalized(before['jobs']) == normalized(after['jobs']):
            result['jobsAndAssertions'] = 'unchanged except explicit head SHA fallback for dispatch'
        else:
            duplicate = certified_duplicate(workflow, before, after)
            addition = certified_test_append(workflow, before, after, new_test)
            timeout = certified_contract_timeout(workflow, before, after)
            urban_coverage = certified_urban_terrain_coverage(workflow, before, after, regular_test)
            baseline = certified_base_resolution(workflow, before, after)
            if baseline:
                result['jobsAndAssertions'] = 'pinned PR base or default branch SHA for manual comparisons'
                result['certifiedBaseResolution'] = baseline
            elif duplicate:
                result['jobsAndAssertions'] = 'unique test coverage preserved; one repeated invocation removed'
                result['certifiedDuplicate'] = duplicate
            elif addition:
                result['jobsAndAssertions'] = 'original invocations preserved; one new unit test file appended'
                result['certifiedTestAppend'] = addition
            elif timeout:
                result['jobsAndAssertions'] = 'blocking contract invocations preserved; timeout raised'
                result['certifiedContractTimeout'] = timeout
            elif urban_coverage:
                result['jobsAndAssertions'] = 'original terrain invocations preserved; urban checks added'
                result['existingTriggers'] = 'original trigger filters preserved; urban paths added'
                result['certifiedUrbanTerrainCoverage'] = urban_coverage
            else:
                raise SystemExit(workflow + ' changed execution contracts')
        if not all(k in after['on'] and after['on'][k] == v for k, v in before['on'].items()):
            if 'certifiedUrbanTerrainCoverage' not in result:
                raise SystemExit(workflow + ' changed previous triggers')
        if 'workflow_dispatch' not in after['on']:
            raise SystemExit(workflow + ' has no manual dispatch')
        results.append(result)
    pathlib.Path(output).write_text(json.dumps(results, indent=2) + '\n')
    duplicates = sum('certifiedDuplicate' in result for result in results)
    additions = sum('certifiedTestAppend' in result for result in results)
    timeouts = sum('certifiedContractTimeout' in result for result in results)
    urban = sum('certifiedUrbanTerrainCoverage' in result for result in results)
    print(f'{len(results)} original workflow contracts checked; {duplicates} certified duplicate invocations removed; '
          f'{additions} certified test additions; {timeouts} certified timeout changes; {urban} certified urban coverage additions')


if __name__ == '__main__':
    main(*sys.argv[1:])
