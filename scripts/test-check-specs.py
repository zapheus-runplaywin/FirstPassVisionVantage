#!/usr/bin/env python3
"""Tests scripts/check-specs.py, the check that keeps the specifications in
docs/specs joined to the code and tests they point at (docs/specs/README.md).

Builds a small repository in a temporary folder with one spec that passes,
then breaks it one way at a time and checks each break is caught: a renamed
file, a renamed test, a rule without its Decided or Tests line, a repeated id,
a test file no spec cites, a spec missing from the index, a known-gaps count
that's wrong, and AGENTS.md no longer pointing at the specs. Run by CI."""

import importlib.util
import shutil
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True  # keep scripts/__pycache__ out of the working tree
spec = importlib.util.spec_from_file_location('check_specs', HERE / 'check-specs.py')
check_specs = importlib.util.module_from_spec(spec)
spec.loader.exec_module(check_specs)

failures = []


def check(ok, message):
    print(('PASS ' if ok else 'FAIL ') + message)
    if not ok:
        failures.append(message)


RULES = """# Sample

**Rule prefix:** SAM

## Intent

What the sample part is for.

## Rules

### SAM-1 A coach opens a game without a code
The rule.
- Decided: Matt, 3 December 2026 (#1)
- Code: `apps/vision/src/lib/games.ts::followGame`
- Tests: `apps/vision/src/lib/__tests__/games.test.ts::follows by the game's id`, `packages/engine/src/seq.test.ts`, `scripts/test-tool.py`
- Guide: [Following a game](https://github.com/example/FirstPassHQ/blob/main/docs/user-guide.md#following-a-game-in-vision)

### SAM-2 A gap we know about
The rule.
- Decided: Matt, 3 December 2026 (#2)
- Tests: none yet
"""

FILES = {
    'docs/specs/README.md': '# Specifications\n\n<!-- known-gaps: 1 -->\n\n| [sample.md](sample.md) | SAM |\n',
    'docs/specs/sample.md': RULES,
    'apps/vision/src/lib/games.ts': 'export function followGame() {}\n',
    # A title in single quotes reads `game\'s` in the code; the spec writes `game's`.
    'apps/vision/src/lib/__tests__/games.test.ts': "it('follows by the game\\'s id', () => {});\n",
    'packages/engine/src/seq.test.ts': "it('finds gaps', () => {});\n",
    'scripts/test-tool.py': 'print("ok")\n',
    'apps/vision/node_modules/x/y.test.ts': "it('belongs to a package', () => {});\n",
    'AGENTS.md': 'Read the specs in `docs/specs/` before changing a part.\n',
}


def build(folder: Path, changes=None) -> Path:
    root = folder / 'repo'
    if root.exists():
        shutil.rmtree(root)
    files = dict(FILES)
    files.update(changes or {})
    for name, text in files.items():
        if text is None:
            continue
        path = root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding='utf-8')
    return root


def problems(folder: Path, changes=None) -> list[str]:
    return check_specs.check(build(folder, changes))[0]


def caught(folder: Path, changes, *words) -> bool:
    found = problems(folder, changes)
    return any(all(w in p for w in words) for p in found)


with tempfile.TemporaryDirectory() as tmp:
    t = Path(tmp)

    found, counts = check_specs.check(build(t))
    check(found == [], 'a spec whose every reference leads somewhere passes, and node_modules is left alone'
          + (f' (got {found})' if found else ''))
    check(counts == {'specs': 1, 'rules': 2, 'gaps': 1}, 'counts the specs, rules and known gaps')

    # References that stop leading anywhere.
    check(caught(t, {'apps/vision/src/lib/games.ts': None}, 'apps/vision/src/lib/games.ts does not exist'),
          'a file the spec names that was renamed or deleted')
    check(caught(t, {'apps/vision/src/lib/__tests__/games.test.ts': "it('follows a game', () => {});\n"},
                 "no longer contains \"follows by the game's id\""),
          'a test the spec names that was renamed')
    check(caught(t, {'docs/specs/sample.md': RULES.replace('- Code: `apps/vision/src/lib/games.ts::followGame`', '- Code: apps/vision/src/lib/games.ts')},
                 'Code line names nothing in backticks'),
          'a Code line without a reference in backticks')
    check(caught(t, {'docs/specs/sample.md': RULES.replace('(https://github.com/example/FirstPassHQ/blob/main/docs/user-guide.md#following-a-game-in-vision)', '(https://example.com)')},
                 'Guide line has no link to a user guide heading'),
          'a Guide line that links to no user guide heading')

    # Rules that are incomplete or clash.
    check(caught(t, {'docs/specs/sample.md': RULES.replace('- Decided: Matt, 3 December 2026 (#1)\n', '')},
                 'SAM-1', 'has no "- Decided:" line'),
          'a rule without its Decided line')
    check(caught(t, {'docs/specs/sample.md': RULES.replace('- Tests: none yet\n', '')},
                 'SAM-2', 'has no "- Tests:" line'),
          'a rule without its Tests line')
    check(caught(t, {'docs/specs/sample.md': RULES.replace('### SAM-2', '### SAM-1')},
                 'SAM-1', 'id already used'),
          'a rule id used twice')
    check(caught(t, {'docs/specs/sample.md': RULES.replace('### SAM-2', '### OTH-2')},
                 'prefix should be SAM'),
          "a rule with another spec's prefix")
    check(caught(t, {'docs/specs/sample.md': RULES.replace('**Rule prefix:** SAM\n', '')},
                 'has no "**Rule prefix:** XXX" line'),
          'a spec without its prefix line')
    check(caught(t, {'docs/specs/sample.md': RULES.replace('## Intent\n', '')},
                 'has no "## Intent" section'),
          'a spec without its intent')

    # Test files must be cited, and specs indexed.
    for new in ('apps/vantage/src/lib/new.test.ts', 'plugins/deck/test/new.test.ts',
                'scripts/package-tests/new.test.mjs', 'scripts/test-new.sh'):
        check(caught(t, {new: '// a test\n'}, f'{new} is cited by no spec'), f'a new test file no spec cites ({new})')
    check(caught(t, {'docs/specs/other.md': RULES.replace('SAM', 'OTH').replace('# Sample', '# Other')},
                 'docs/specs/other.md is not in the index'),
          'a new spec missing from the index')

    # Known gaps only change on purpose.
    check(caught(t, {'docs/specs/README.md': FILES['docs/specs/README.md'].replace('known-gaps: 1', 'known-gaps: 0')},
                 'records 0 known gaps but the specs have 1'),
          'a new "Tests: none" without raising the known-gaps count')
    check(caught(t, {'docs/specs/sample.md': RULES.replace('- Tests: none yet', '- Tests: `packages/engine/src/seq.test.ts`')},
                 'records 1 known gaps but the specs have 0'),
          'a closed gap without lowering the count')
    check(caught(t, {'docs/specs/sample.md': RULES.replace('- Tests: none yet', '- Tests: none, `x.ts`')},
                 '"Tests: none" lists tests'),
          '"Tests: none" that also lists tests')
    check(problems(t, {'docs/specs/sample.md': RULES.replace('- Tests: none yet', '- Tests: not testable: how a release is pressed'),
                       'docs/specs/README.md': FILES['docs/specs/README.md'].replace('known-gaps: 1', 'known-gaps: 0')}) == [],
          'a rule no test can hold, with its reason, is not a gap')
    check(caught(t, {'docs/specs/sample.md': RULES.replace('- Tests: none yet', '- Tests: not testable'),
                     'docs/specs/README.md': FILES['docs/specs/README.md'].replace('known-gaps: 1', 'known-gaps: 0')},
                 '"Tests: not testable" needs a reason'),
          '"Tests: not testable" without a reason')

    # Links and the pointer from AGENTS.md.
    check(caught(t, {'docs/specs/sample.md': RULES + '\nSee [the plan](plan.md).\n'},
                 'link to plan.md leads nowhere'),
          "a link to a file that isn't there")
    check(caught(t, {'AGENTS.md': 'Nothing about specs.\n'}, 'AGENTS.md must point at docs/specs/'),
          'AGENTS.md no longer pointing at the specs')

# The repository's own specs pass.
own, counts = check_specs.check(HERE.parent)
check(own == [], f"the repository's own specs pass ({counts.get('specs', 0)} specs, {counts.get('rules', 0)} rules)"
      + (f': {own[:5]}' if own else ''))

if failures:
    sys.exit(f'{len(failures)} spec check test(s) failed')
print('All spec check tests passed')
