const { spawnSync } = require('node:child_process');
const path = require('node:path');
let failed = false;
for (const member of ['M01','M02','M03','M04','M05','M06']) {
  const result = spawnSync(process.execPath, [path.join('scripts','run-member.cjs'), member, 'all'], { stdio: 'inherit', env: process.env });
  if (result.status !== 0) failed = true;
}
process.exit(failed ? 1 : 0);
