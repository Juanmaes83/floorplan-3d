#!/usr/bin/env python3
"""SCULPT · SOURCE EXACT: verify a stone register against pinned donor checkouts.

Reads the stone register (JSON), checks that every cited donor path exists at the
pinned commit of its donor, records the Git object type and SHA of each path and
writes a source manifest. It never copies, executes or modifies donor content.

Usage (from the repository root):
  python3 -I scripts/sculpt/verify-donor-manifest.py REGISTER.json MANIFEST.json \
      --donor pascal=/abs/path/to/pascal-checkout [--donor plugin-x=/abs/path ...]

Each donor in the register declares `commit`; the checkout given for it must
contain that commit. Exit code 1 if any path or commit is missing.
"""
import json
import subprocess
import sys


def git(repo, *args):
    return subprocess.run(['git', '-C', repo, *args], capture_output=True, text=True)


def main(argv):
    if len(argv) < 3:
        print(__doc__)
        return 2
    register_path, manifest_path = argv[1], argv[2]
    checkouts = {}
    rest = argv[3:]
    while rest:
        if rest[0] != '--donor' or len(rest) < 2 or '=' not in rest[1]:
            print('bad arguments: ' + ' '.join(rest))
            return 2
        key, path = rest[1].split('=', 1)
        checkouts[key] = path
        rest = rest[2:]
    with open(register_path, encoding='utf-8') as fh:
        register = json.load(fh)
    donors = {d['id']: d for d in register['donors']}
    errors = []
    for donor_id, donor in donors.items():
        if donor.get('access') != 'cloned':
            continue
        repo = checkouts.get(donor_id)
        if not repo:
            errors.append(f'{donor_id}: no checkout given')
            continue
        if git(repo, 'cat-file', '-e', donor['commit'] + '^{commit}').returncode != 0:
            errors.append(f'{donor_id}: commit {donor["commit"]} not present')
    entries = []
    for stone in register['stones']:
        for src in stone.get('source', []):
            donor = donors.get(src['donor'])
            if donor is None:
                errors.append(f'{stone["id"]}: unknown donor {src["donor"]}')
                continue
            if donor.get('access') != 'cloned':
                continue
            repo = checkouts.get(src['donor'])
            if not repo:
                continue
            for path in src['paths']:
                spec = donor['commit'] + ':' + path.rstrip('/')
                kind = git(repo, 'cat-file', '-t', spec)
                sha = git(repo, 'rev-parse', spec)
                if kind.returncode != 0 or sha.returncode != 0:
                    errors.append(f'{stone["id"]}: missing {src["donor"]}:{path}')
                    continue
                entries.append({
                    'stone': stone['id'],
                    'donor': src['donor'],
                    'commit': donor['commit'],
                    'path': path,
                    'type': kind.stdout.strip(),
                    'sha': sha.stdout.strip(),
                })
    # Donor tests cited as ISOLATE baseline evidence belong to the main donor (`pascal`).
    main = checkouts.get('pascal')
    for stone in register['stones']:
        for path in stone.get('baseline_files', []):
            if not main:
                break
            spec = donors['pascal']['commit'] + ':' + path.rstrip('/')
            if git(main, 'cat-file', '-e', spec).returncode != 0:
                errors.append(f'{stone["id"]}: missing baseline test pascal:{path}')
    manifest = {
        'schema': 'rubik-sota.sculpt-source-manifest/1.0',
        'register': register_path,
        'note': 'Git object identities at the pinned donor commits. Read-only snapshot: nothing was copied into RUBIK.',
        'entries': entries,
        'errors': errors,
    }
    with open(manifest_path, 'w', encoding='utf-8') as fh:
        json.dump(manifest, fh, ensure_ascii=False, indent=1)
        fh.write('\n')
    print(f'{len(entries)} paths verified, {len(errors)} errors')
    for err in errors:
        print('ERROR ' + err)
    return 1 if errors else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
