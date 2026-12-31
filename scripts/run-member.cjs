const { spawnSync } = require('node:child_process');
const { mkdirSync } = require('node:fs');
const path = require('node:path');
const members = new Set(['M01','M02','M03','M04','M05','M06']);
const member = process.argv[2]?.toUpperCase();
const kind = process.argv[3]?.toLowerCase() || 'all';
if (!members.has(member) || !['api','ui','all'].includes(kind)) {
  console.error('Usage: npm run member -- M01 api|ui|all');
  process.exit(2);
}
const output = path.join('reports', member);
mkdirSync(output, { recursive: true });
const cli = path.join('node_modules','@cucumber','cucumber','bin','cucumber-js');
const result = spawnSync(process.execPath, [
  cli, '--profile', `${member}_${kind.toUpperCase()}`,
  '--format', `json:${path.join(output, `${kind}.json`)}`,
  '--format', `html:${path.join(output, `${kind}.html`)}`,
], { stdio: 'inherit', env: process.env });
process.exit(result.status ?? 1);
