#!/usr/bin/env node
// check-workflow.mjs: reads your GitHub Actions workflow files and points out what Task 2 still needs.
//   node tools/check-workflow.mjs          (checks .github/workflows/*.yml and *.yaml)
//   node tools/check-workflow.mjs --md     (a Markdown table for your write-up)
// It reads the files as text, so it cannot catch every YAML mistake: the Actions tab on GitHub has the final word.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const dir = path.join(process.cwd(), '.github', 'workflows');
const results = [];
const add = (status, check, detail) => results.push({ status, check, detail });
const CURRENT = { 'actions/checkout': 7, 'actions/setup-node': 7 };

const files = existsSync(dir) ? readdirSync(dir).filter((f) => /\.ya?ml$/.test(f)) : [];
if (!files.length) {
  add('FAIL', 'Workflow file', 'no .yml file in .github/workflows: copy the starter ci.yml there');
} else {
  add('PASS', 'Workflow file', files.join(', '));
  const raw = files.map((f) => readFileSync(path.join(dir, f), 'utf8')).join('\n');
  const tabs = raw.split('\n').map((l, i) => [l, i + 1]).filter(([l]) => /^\t| \t/.test(l)).map(([, n]) => n);
  if (tabs.length) add('FAIL', 'Indentation', `tab characters on line(s) ${tabs.slice(0, 5).join(', ')}: YAML needs spaces`);
  // Drop comments, so a TODO comment does not count as done.
  const code = raw.split('\n').map((l) => l.replace(/(^|\s)#.*$/, '$1')).join('\n');
  const has = (re) => re.test(code);

  const onPr = has(/^\s*pull_request\b/m) || has(/on:\s*\[[^\]]*\bpull_request\b/);
  const onPush = has(/^\s*push\s*:/m) || has(/on:\s*\[[^\]]*\bpush\b/);
  if (onPr && onPush) add('PASS', 'Triggers', 'runs on pushes and on pull requests');
  else add('FAIL', 'Triggers', `${onPr ? '' : 'pull_request is missing (required checks run on pull requests). '}${onPush ? '' : 'push is missing.'}`.trim());
  if (has(/pull_request_target/)) add('WARN', 'Triggers', 'pull_request_target runs with your secrets on code from forks; use pull_request');

  for (const action of ['actions/checkout', 'actions/setup-node']) {
    const m = new RegExp(`uses:\\s*${action}@v(\\d+)`).exec(code);
    if (!m) add('FAIL', action, 'not used');
    else if (Number(m[1]) >= 5) add('PASS', action, `v${m[1]}${Number(m[1]) < CURRENT[action] ? ` (v${CURRENT[action]} is the newest)` : ''}`);
    else add('WARN', action, `v${m[1]} is old and runs on an old Node.js; use v${CURRENT[action]}`);
  }
  add(has(/node-version:\s*['"]?\d+/) ? 'PASS' : 'WARN', 'Node.js version', has(/node-version:/) ? 'set' : 'say which version: node-version: 26');
  if (has(/\bnpm ci\b/)) add('PASS', 'Install', 'npm ci installs exactly what package-lock.json lists');
  else if (has(/\bnpm (install|i)\b/)) add('WARN', 'Install', 'npm install can change versions: use npm ci');
  else add('FAIL', 'Install', 'no npm ci step');
  add(has(/npm run lint|\beslint\b/) ? 'PASS' : 'FAIL', 'Lint', has(/npm run lint|\beslint\b/) ? 'runs the linter' : 'add a step: npm run lint');
  add(has(/npm (run )?test\b|npm run coverage|node --test/) ? 'PASS' : 'FAIL', 'Tests', has(/npm (run )?test\b|npm run coverage|node --test/) ? 'runs the tests' : 'add a step: npm test');
  add(has(/cache:\s*['"]?npm/) || has(/actions\/cache@/) ? 'PASS' : 'FAIL', 'Dependency cache',
    has(/cache:\s*['"]?npm/) || has(/actions\/cache@/) ? 'npm downloads are cached between runs' : 'Task 2 step 4: add cache: npm under setup-node');
  add(has(/npm run coverage|--experimental-test-coverage/) ? 'PASS' : 'FAIL', 'Coverage', has(/npm run coverage|--experimental-test-coverage/) ? 'the tests run with coverage' : 'Task 2 step 4: run npm run coverage');
  add(has(/GITHUB_STEP_SUMMARY|coverage-summary/) ? 'PASS' : 'WARN', 'Coverage table', has(/GITHUB_STEP_SUMMARY|coverage-summary/) ? 'shown on the run summary' : 'add node tools/coverage-summary.mjs lcov.info --min 80');
  add(has(/^\s*permissions\s*:/m) ? 'PASS' : 'WARN', 'Permissions', has(/^\s*permissions\s*:/m) ? 'the token gets only what the workflow asks for' : 'add permissions: contents: read');
  add(has(/timeout-minutes\s*:/) ? 'PASS' : 'WARN', 'Time limit', has(/timeout-minutes\s*:/) ? 'set' : 'add timeout-minutes: 10 (a stuck job can otherwise run for hours)');
  if (/echo[^\n]*\$\{\{\s*secrets\./.test(code)) add('FAIL', 'Secrets in logs', 'a step echoes a secret: never print secrets');

  const jobs = [];
  const all = code.split('\n');
  const start = all.findIndex((l) => /^jobs\s*:/.test(l));
  for (const l of start >= 0 ? all.slice(start + 1) : []) {
    if (/^\S/.test(l)) break;
    const job = /^ {2}([\w-]+)\s*:\s*$/.exec(l);
    if (job) jobs.push({ id: job[1], name: job[1] });
    const name = /^ {4}name\s*:\s*['"]?([^'"]+?)['"]?\s*$/.exec(l);
    if (name && jobs.length) jobs.at(-1).name = name[1];
  }
  if (jobs.length) add('INFO', 'Check names', `pick these when you make the check required: ${jobs.map((j) => `"${j.name}"`).join(', ')}`);
}

if (process.argv.includes('--md')) {
  console.log('| Check | Result | Detail |\n|---|---|---|');
  for (const r of results) console.log(`| ${r.check} | ${r.status} | ${r.detail.replace(/\|/g, '\\|')} |`);
} else {
  for (const r of results) console.log(`${r.status.padEnd(5)} ${r.check}: ${r.detail}`);
}
const fails = results.filter((r) => r.status === 'FAIL').length;
console.log(`\n${fails} FAIL. ${fails ? 'Fix the FAIL lines, push, and watch the Actions tab.' : 'The workflow has every part Task 2 asks for.'}`);
process.exitCode = fails ? 1 : 0;
