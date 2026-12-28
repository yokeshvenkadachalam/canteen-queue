#!/usr/bin/env node
// coverage-summary.mjs: turns lcov.info (written by "npm run coverage") into a table, and fails when too few lines run.
//   node tools/coverage-summary.mjs lcov.info --min 80
// In GitHub Actions the table is also added to the run's summary page (the file named by GITHUB_STEP_SUMMARY).
import { readFileSync, appendFileSync, existsSync } from 'node:fs';

const args = process.argv.slice(2);
let file = 'lcov.info';
let min = null;
function usage(code) {
  console.error('Usage: node tools/coverage-summary.mjs [lcov.info] [--min 80]');
  process.exit(code);
}
for (let i = 0; i < args.length; i += 1) {
  if (args[i] === '--min') {
    min = Number(args[i + 1]);
    i += 1;
  } else if (args[i] === '--help') usage(0);
  else if (args[i].startsWith('--')) usage(2);
  else file = args[i];
}
if (min !== null && !(min >= 0 && min <= 100)) usage(2);
if (!existsSync(file)) {
  console.error(`There is no ${file} here. Run "npm run coverage" first: it writes lcov.info.`);
  process.exit(2);
}

const records = [];
let current = null;
for (const raw of readFileSync(file, 'utf8').split(/\r?\n/)) {
  const line = raw.trim();
  if (line.startsWith('SF:')) current = { file: line.slice(3), LF: 0, LH: 0, FNF: 0, FNH: 0, BRF: 0, BRH: 0 };
  else if (line === 'end_of_record') {
    if (current) records.push(current);
    current = null;
  } else if (current) {
    const m = /^(LF|LH|FNF|FNH|BRF|BRH):(\d+)$/.exec(line);
    if (m) current[m[1]] = Number(m[2]);
  }
}
if (!records.length) {
  console.error(`${file} lists no files. Did the tests run?`);
  process.exit(2);
}

const cwd = process.cwd().replace(/\\/g, '/');
const show = (f) => {
  const unix = f.replace(/\\/g, '/');
  return unix.toLowerCase().startsWith(`${cwd.toLowerCase()}/`) ? unix.slice(cwd.length + 1) : unix;
};
const pct = (hit, found) => (found === 0 ? 100 : (hit / found) * 100);
const cell = (hit, found) => (found === 0 ? 'n/a' : `${pct(hit, found).toFixed(1)}% (${hit}/${found})`);
const total = records.reduce((t, r) => {
  for (const k of ['LF', 'LH', 'FNF', 'FNH', 'BRF', 'BRH']) t[k] += r[k];
  return t;
}, { LF: 0, LH: 0, FNF: 0, FNH: 0, BRF: 0, BRH: 0 });

const rows = records.map((r) => ({ ...r, name: show(r.file) })).sort((a, b) => (a.name < b.name ? -1 : 1));
const out = ['### Test coverage', '', '| File | Lines | Functions | Branches |', '|---|---:|---:|---:|'];
for (const r of rows) out.push(`| ${r.name} | ${cell(r.LH, r.LF)} | ${cell(r.FNH, r.FNF)} | ${cell(r.BRH, r.BRF)} |`);
out.push(`| **All files** | **${cell(total.LH, total.LF)}** | **${cell(total.FNH, total.FNF)}** | **${cell(total.BRH, total.BRF)}** |`);
const lineShare = pct(total.LH, total.LF);
const verdict = min === null ? '' : lineShare >= min ? 'PASS' : 'FAIL';
if (min !== null) out.push('', `Lines covered: ${lineShare.toFixed(1)}%, minimum ${min}%: **${verdict}**`);
const markdown = `${out.join('\n')}\n`;
console.log(markdown);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${markdown}\n`);
if (verdict === 'FAIL') {
  console.error(`Line coverage ${lineShare.toFixed(1)}% is below the minimum of ${min}%. Add tests for the uncovered lines.`);
  process.exit(1);
}
