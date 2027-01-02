#!/usr/bin/env node
// M01 viva launcher. The existing Cucumber profiles and step definitions remain authoritative.
const { spawnSync } = require('node:child_process');
const { mkdirSync } = require('node:fs');
const { randomUUID } = require('node:crypto');
const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const repo = path.resolve(__dirname, '..');
const usage = `Usage: node scripts/run-m01.cjs <API-001..API-016|UI-001..UI-016|api|ui|all> [--headed|--headless] [--dry-run]
Examples:
  node scripts/run-m01.cjs API-007
  node scripts/run-m01.cjs UI-012
  node scripts/run-m01.cjs ui --headed
  node scripts/run-m01.cjs all --dry-run`;

function parse(argv) {
  if (argv.length === 0 || (argv.length === 1 && ['--help', '-h'].includes(argv[0]))) {
    console.log(usage);
    return null;
  }
  const selection = argv[0].toUpperCase();
  const flags = argv.slice(1);
  const supported = new Set(['--headed', '--headless', '--dry-run']);
  for (const flag of flags) if (!supported.has(flag)) throw new Error(`Unsupported argument: ${flag}`);
  if (new Set(flags).size !== flags.length) throw new Error('Duplicate option');
  if (flags.includes('--headed') && flags.includes('--headless'))
    throw new Error('Choose either --headed or --headless');
  const match = /^(?:M01-)?(API|UI)-(\d{3})$/.exec(selection);
  let kind, caseId;
  if (match) {
    if (Number(match[2]) < 1 || Number(match[2]) > 16)
      throw new Error(`Invalid M01 test case: ${selection}`);
    kind = match[1].toLowerCase();
    caseId = `M01-${match[1]}-${match[2]}`;
  } else if (['API', 'UI', 'ALL'].includes(selection)) {
    kind = selection.toLowerCase();
  } else throw new Error(`Invalid M01 selection: ${argv[0]}`);
  const headless = flags.includes('--headed') ? false : flags.includes('--headless') ? true :
    !(kind === 'ui');
  return { kind, caseId, headless, dryRun: flags.includes('--dry-run') };
}

function requiredVariables(selection) {
  const needed = ['M01_ADMIN_USERNAME', 'M01_ADMIN_PASSWORD'];
  const named = new Set(['M01-API-001', 'M01-API-004', 'M01-API-011', 'M01-API-012',
    'M01-API-015', 'M01-UI-002', 'M01-UI-003', 'M01-UI-016']);
  const seeded = new Set(['M01-API-010', 'M01-API-013', 'M01-API-014',
    'M01-UI-011', 'M01-UI-012', 'M01-UI-013', 'M01-UI-014', 'M01-UI-015']);
  const included = selection.caseId ? [selection.caseId] :
    selection.kind === 'all' ? [...named, ...seeded] :
    [...named, ...seeded].filter(id => id.includes(`-${selection.kind.toUpperCase()}-`));
  if (included.some(id => named.has(id))) needed.push('M01_CLIENT_FIXTURE_PASSWORD');
  if (included.some(id => seeded.has(id)))
    needed.push('M01_DEFAULT_CLIENT_USERNAME', 'M01_DEFAULT_CLIENT_PASSWORD');
  return needed;
}

async function checkHealth(baseUrl) {
  try {
    const response = await fetch(new URL('/api/health', baseUrl),
      { signal: AbortSignal.timeout(5000) });
    const body = await response.json();
    return response.ok && body?.success === true &&
      body?.data?.status === 'UP' && body?.data?.database === 'UP';
  } catch { return false; }
}

async function main() {
  let selection;
  try { selection = parse(process.argv.slice(2)); }
  catch (error) { console.error(error.message + '\n' + usage); process.exitCode = 2; return; }
  if (!selection) return;
  const baseUrl = process.env.BASE_URL || 'http://localhost:8083';
  if (!selection.dryRun) {
    let url;
    try { url = new URL(baseUrl); }
    catch { console.error('BASE_URL must target http://localhost:8083.'); process.exitCode = 2; return; }
    if (url.protocol !== 'http:' || !['localhost', '127.0.0.1'].includes(url.hostname) ||
        url.port !== '8083' || (url.pathname !== '/' && url.pathname !== '')) {
      console.error('BASE_URL must target the approved local automation runtime on port 8083.');
      process.exitCode = 2; return;
    }
    if (!(await checkHealth(baseUrl))) {
      console.error('Application is unavailable. Start the lecturer-provided Task 3 JAR locally on port 8083, then retry.');
      process.exitCode = 2; return;
    }
    const missing = requiredVariables(selection).filter(name => !process.env[name]);
    if (missing.length) {
      console.error(`Missing environment variables: ${missing.join(', ')}`);
      console.error('Set them in the ignored local .env file or your terminal environment. See features/members/M01-224031A/VIVA_RUN_GUIDE.md.');
      process.exitCode = 2; return;
    }
  }
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const runId = `${stamp}-${process.pid}-${randomUUID().slice(0, 8)}`;
  const relativeReportDir = path.join('reports', 'm01', runId);
  const reportDir = path.join(repo, relativeReportDir);
  mkdirSync(reportDir, { recursive: true });
  const env = { ...process.env, BASE_URL: baseUrl, HEADLESS: String(selection.headless) };
  if (selection.kind !== 'api') {
    const screenshotRoot = process.env.M01_EVIDENCE_DIR || path.join(repo, 'reports', 'm01', 'screenshots');
    env.M01_EVIDENCE_DIR = path.join(screenshotRoot, runId);
  }
  const profile = `M01_${selection.kind.toUpperCase()}`;
  const packagePath = require.resolve('@cucumber/cucumber/package.json');
  const packageInfo = require(packagePath);
  const cli = path.resolve(path.dirname(packagePath), packageInfo.bin['cucumber-js']);
  const args = [cli, '--profile', profile];
  if (selection.caseId) args.push('--tags', `@${selection.caseId}`);
  if (selection.dryRun) args.push('--dry-run');
  args.push('--format', `json:${path.join(relativeReportDir, 'cucumber.json')}`,
    '--format', `html:${path.join(relativeReportDir, 'cucumber.html')}`);
  console.log(`Selection: ${selection.caseId || selection.kind.toUpperCase()}${selection.dryRun ? ' (dry run)' : ''}`);
  console.log(`Browser mode: ${selection.headless ? 'headless' : 'headed'}`);
  console.log(`JSON report: ${path.join(reportDir, 'cucumber.json')}`);
  console.log(`HTML report: ${path.join(reportDir, 'cucumber.html')}`);
  if (selection.kind !== 'api') console.log(`Screenshots: ${env.M01_EVIDENCE_DIR}`);
  const result = spawnSync(process.execPath, args, { cwd: repo, env, stdio: 'inherit' });
  if (result.error) console.error(`Cucumber could not start: ${result.error.message}`);
  process.exitCode = result.status ?? 1;
}
main().catch(error => { console.error(`Launcher error: ${error.message}`); process.exitCode = 1; });
