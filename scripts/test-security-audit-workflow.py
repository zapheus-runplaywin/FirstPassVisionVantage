#!/usr/bin/env python3
"""Checks the Security audit workflow still does what ENG-8 says: runs on
every merge to main, every week and on pull requests that change packages,
and fails on any high or critical advisory in pnpm-lock.yaml. Plain text
checks, so it needs no YAML library."""

import re
import sys
from pathlib import Path

WORKFLOW = Path(__file__).resolve().parent.parent / '.github' / 'workflows' / 'security-audit.yml'


def problems(text: str) -> list[str]:
    found = []
    on = text.split('\non:\n', 1)[1].split('\njobs:\n', 1)[0] if '\non:\n' in text else ''
    if not re.search(r'push:\n\s+branches: \[main\]', on):
        found.append('does not run on pushes to main')
    if not re.search(r'schedule:\n\s+- cron: ', on):
        found.append('has no weekly schedule')
    paths = re.search(r'pull_request:\n\s+paths: \[([^\]]*)\]', on)
    for needed in ("'pnpm-lock.yaml'", "'pnpm-workspace.yaml'", "'**/package.json'"):
        if not paths or needed not in paths.group(1):
            found.append(f'pull requests that change {needed} are not checked')
    run = re.findall(r'run: (.*)', text)
    if not any(re.fullmatch(r'pnpm audit --audit-level (high|moderate|low)', r.strip()) for r in run):
        found.append('does not run "pnpm audit --audit-level high" over the whole lockfile')
    if 'continue-on-error' in text:
        found.append('lets the audit fail without failing the run')
    return found


def self_test(good: str) -> list[str]:
    failures = []
    cases = {
        'the workflow as it is passes': (good, 0),
        'no push to main': (good.replace('branches: [main]', 'branches: [dev]'), 1),
        'lockfile left out': (good.replace("'pnpm-lock.yaml', ", ''), 1),
        'prod only': (good.replace('pnpm audit --audit-level high', 'pnpm audit --prod --audit-level high'), 1),
        'critical only': (good.replace('pnpm audit --audit-level high', 'pnpm audit --audit-level critical'), 1),
        'allowed to fail': (good.replace('        run: pnpm audit', '        continue-on-error: true\n        run: pnpm audit'), 1),
    }
    for label, (text, expected) in cases.items():
        got = len(problems(text))
        if got != expected:
            failures.append(f'FAIL self-test "{label}": expected {expected} problem(s), got {got}')
        else:
            print(f'PASS self-test "{label}"')
    return failures


def main() -> int:
    text = WORKFLOW.read_text()
    failures = self_test(text)
    for p in problems(text):
        failures.append(f'FAIL .github/workflows/security-audit.yml {p}')
    for f in failures:
        print(f)
    if not failures:
        print('PASS the Security audit workflow checks the whole lockfile on main, weekly and on package changes')
    return 1 if failures else 0


if __name__ == '__main__':
    sys.exit(main())
