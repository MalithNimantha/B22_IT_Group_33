#!/usr/bin/env node
// Group 33 Cucumber launcher. Each member runs in a separate process.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { randomUUID } = require('node:crypto');

const repo = path.resolve(__dirname, '..');
const membersRoot = path.join(repo, 'features', 'members');
const reportsRoot = path.join(repo, 'reports', 'group');
require('dotenv').config({ path: path.join(repo, '.env') });
const memberIds = [...fs.readdirSync(membersRoot, { withFileTypes: true })]
  .filter(item => item.isDirectory() && /^M\d{2}-/.test(item.name))
  .map(item => item.name.slice(0, 3)).sort();
const usage = [
  'Usage: node scripts/run-tests.cjs <M01..M06> <API-012|UI-005|api|ui|all> [--dry-run] [--headed|--headless]',
  '       node scripts/run-tests.cjs all --dry-run',
  '       node scripts/run-tests.cjs all --allow-group-live [--headed|--headless]',
  'A full-group live run requires separate approval and the explicit --allow-group-live flag.',
].join('\n');

function fail(message) { console.error(message + '\n' + usage); process.exitCode = 2; }
function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
function walkFeatures(directory) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(item => {
    const full = path.join(directory, item.name);
    return item.isDirectory() ? walkFeatures(full) : item.isFile() && item.name.endsWith('.feature') ? [full] : [];
  }).sort();
}
function verifiedLatestPath() {
  fs.mkdirSync(reportsRoot, { recursive: true });
  const realRepo = fs.realpathSync.native(repo);
  const realRoot = fs.realpathSync.native(reportsRoot);
  const expectedRoot = path.join(realRepo, 'reports', 'group');
  if (path.normalize(realRoot).toLowerCase() !== path.normalize(expectedRoot).toLowerCase())
    throw new Error('Report root resolves outside the repository; latest was not removed.');
  const latest = path.join(reportsRoot, 'latest');
  if (fs.existsSync(latest)) {
    const stat = fs.lstatSync(latest);
    if (!stat.isDirectory() || stat.isSymbolicLink() ||
        path.normalize(fs.realpathSync.native(latest)).toLowerCase() !==
          path.normalize(path.join(realRoot, 'latest')).toLowerCase())
      throw new Error('latest is not a normal directory at the verified report path.');
  }
  return latest;
}
function acquireLatestLock() {
  verifiedLatestPath();
  const lock = path.join(reportsRoot, '.latest.lock');
  let descriptor;
  try { descriptor = fs.openSync(lock, 'wx'); }
  catch (error) {
    if (error.code === 'EEXIST')
      throw new Error('Another live group report run may be active (.latest.lock exists). Verify it has stopped before removing a stale lock manually.');
    throw error;
  }
  fs.writeSync(descriptor, JSON.stringify({ pid: process.pid, startedUtc: new Date().toISOString() }));
  return () => { fs.closeSync(descriptor); fs.unlinkSync(lock); };
}
function prepareLatestDirectory() {
  const latest = verifiedLatestPath();
  if (fs.existsSync(latest)) fs.rmSync(latest, { recursive: true });
  fs.mkdirSync(latest);
  return latest;
}
async function livePrerequisites() {
  const base = process.env.BASE_URL || 'http://localhost:8083';
  try {
    const url = new URL(base);
    if (!['http:', 'https:'].includes(url.protocol)) return 'BASE_URL must use HTTP or HTTPS.';
    const response = await fetch(new URL('/api/health', url), { signal: AbortSignal.timeout(5000) });
    const body = await response.json();
    if (!response.ok || body?.success !== true ||
        body?.data?.status !== 'UP' || body?.data?.database !== 'UP')
      return 'Application or database health is not UP at BASE_URL.';
  } catch { return 'Application health is unavailable at BASE_URL.'; }
  return null;
}
function discover(member, kind) {
  const root = fs.readdirSync(membersRoot).find(name => name.startsWith(member + '-'));
  if (!root) return [];
  const files = kind === 'all'
    ? [...walkFeatures(path.join(membersRoot, root, 'api')), ...walkFeatures(path.join(membersRoot, root, 'ui'))]
    : walkFeatures(path.join(membersRoot, root, kind));
  const found = [];
  for (const file of files) {
    const type = path.relative(path.join(membersRoot, root), file).split(path.sep)[0].toUpperCase();
    let tags = [];
    for (const [index, line] of fs.readFileSync(file, 'utf8').split(/\r?\n/).entries()) {
      if (/^\s*@/.test(line)) { tags.push(...line.match(/@[\w-]+/g) ?? []); continue; }
      const scenario = /^\s*Scenario(?: Outline| Template)?:\s*(.+)$/.exec(line);
      if (scenario) {
        const ids = tags.map(tag => {
          const qualified = /^@(M\d{2})-(API|UI)-(\d{3})$/.exec(tag);
          if (qualified && qualified[1] === member && qualified[2] === type)
            return { id: tag.slice(1), tag };
          const short = /^@(API|UI)(\d{3})$/.exec(tag);
          if (short && short[1] === type)
            return { id: member + '-' + short[1] + '-' + short[2], tag };
          return null;
        }).filter(Boolean);
        found.push({ member, kind: type.toLowerCase(), name: scenario[1].trim(),
          file: path.relative(repo, file), line: index + 1, ids, tags });
        tags = [];
      } else if (line.trim() && !/^\s*#/.test(line)) {
        // Scenario tags must be immediately above their scenario, except for comments/blank lines.
        tags = [];
      }
    }
  }
  return found;
}
function parseArgs(argv) {
  if (!argv.length || argv.includes('--help') || argv.includes('-h')) return { help: true };
  const flags = argv.filter(x => x.startsWith('--'));
  const allowed = new Set(['--dry-run', '--headed', '--headless', '--allow-group-live']);
  if (flags.some(x => !allowed.has(x)) || new Set(flags).size !== flags.length)
    throw new Error('Unknown or repeated option.');
  if (flags.includes('--headed') && flags.includes('--headless'))
    throw new Error('Choose --headed or --headless.');
  const target = argv[0].toUpperCase();
  const group = target === 'ALL';
  if (!group && !memberIds.includes(target)) throw new Error('Unknown member ' + target + '.');
  if (group && argv.some((x, i) => i > 0 && !x.startsWith('--')))
    throw new Error('The group selection takes no case or kind.');
  if (!group && (!argv[1] || argv.slice(2).some(x => !x.startsWith('--'))))
    throw new Error('Provide a case ID or api, ui, all for ' + target + '.');
  const selection = group ? 'all' : argv[1];
  const caseMatch = /^(API|UI)-(\d{3})$/i.exec(selection);
  const kind = group ? 'all' : caseMatch ? caseMatch[1].toLowerCase() : selection.toLowerCase();
  if (!['api', 'ui', 'all'].includes(kind)) throw new Error('Invalid test selection ' + selection + '.');
  if (!group && flags.includes('--allow-group-live'))
    throw new Error('--allow-group-live applies only to the full group.');
  return { group, member: group ? null : target, kind,
    caseId: caseMatch ? target + '-' + caseMatch[1].toUpperCase() + '-' + caseMatch[2] : null,
    dryRun: flags.includes('--dry-run'),
    headless: flags.includes('--headed') ? false : flags.includes('--headless') ? true :
      process.env.HEADLESS !== 'false',
    allowGroupLive: flags.includes('--allow-group-live') };
}
function statusOf(steps, dryRun) {
  const statuses = steps.map(step => String(step.result?.status ?? '').toLowerCase());
  if (statuses.includes('undefined') || statuses.includes('ambiguous')) return 'Infrastructure error';
  if (dryRun) return 'Discovered only';
  if (statuses.includes('failed')) return 'Failed';
  if (statuses.length && statuses.every(s => s === 'passed')) return 'Passed';
  return 'Pending/Blocked';
}
function recordedAssertions(steps) {
  const result = [];
  for (const step of steps) {
    for (const attachment of [...(step.embeddings ?? []), ...(step.attachments ?? [])]) {
      const mime = attachment.mime_type ?? attachment.mediaType ?? '';
      if (!mime.includes('json')) continue;
      try {
        const raw = attachment.data ?? attachment.body;
        const body = attachment.encoding === 'BASE64' || attachment.encoding === 'base64'
          ? Buffer.from(raw, 'base64').toString('utf8') : raw;
        const parsed = JSON.parse(body);
        if (Array.isArray(parsed?.assertionResults))
          for (const item of parsed.assertionResults)
            if (Object.hasOwn(item, 'expected') && Object.hasOwn(item, 'actual'))
              result.push({ id: item.id, expected: item.expected, actual: item.actual, passed: item.passed });
      } catch { /* Non-assertion attachment; the original member report retains it. */ }
    }
  }
  return result;
}
function readReport(file, member, dryRun) {
  if (!fs.existsSync(file)) return { error: 'Cucumber JSON report missing', scenarios: [] };
  try {
    const features = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!Array.isArray(features)) throw new Error('JSON root is not a feature array');
    const scenarios = features.flatMap(feature => (feature.elements ?? [])
      .filter(element => element.type === 'scenario')
      .map(element => {
        const steps = element.steps ?? [];
        const statuses = steps.map(step => step.result?.status ?? 'unknown');
        const failureDetails = steps.filter(step => step.result?.error_message)
          .map(step => step.result.error_message);
        return { member, feature: feature.name, name: element.name,
          status: statusOf(steps, dryRun),
          executed: !dryRun && statuses.some(s => !['skipped', 'unknown'].includes(String(s).toLowerCase())),
          durationNs: steps.reduce((sum, step) => sum + Number(step.result?.duration ?? 0), 0),
          steps: steps.map(step => ({ name: (step.keyword ?? '') + (step.name ?? ''),
            status: step.result?.status ?? 'unknown', error: step.result?.error_message ?? null,
            attachments: (step.embeddings?.length ?? 0) + (step.attachments?.length ?? 0) })),
          failures: failureDetails, assertions: recordedAssertions(steps) };
      }));
    return { scenarios };
  } catch (error) { return { error: 'Unreadable Cucumber JSON: ' + error.message, scenarios: [] }; }
}
function summaryHtml(run) {
  const rows = run.members.map(entry => {
    const counts = { Passed: 0, Failed: 0, 'Pending/Blocked': 0, 'Infrastructure error': 0 };
    for (const s of entry.scenarios) if (Object.hasOwn(counts, s.status)) counts[s.status]++;
    const link = entry.reportPresent ? '<a href="' + escapeHtml(entry.member) + '/cucumber.html">Cucumber HTML and attachments</a>' : 'Report unavailable';
    return '<tr><td>' + escapeHtml(entry.member) + '</td><td>' + escapeHtml(entry.selection) +
      '</td><td>' + entry.discovered + '</td><td>' + entry.scenarios.filter(s => s.executed).length +
      '</td><td>' + counts.Passed + '</td><td>' + counts.Failed + '</td><td>' + counts['Pending/Blocked'] +
      '</td><td>' + counts['Infrastructure error'] +
      '</td><td>' + escapeHtml(entry.outcome) + '</td><td>' + link + '</td></tr>';
  }).join('');
  const details = run.members.flatMap(entry => entry.scenarios.map(s => {
    const steps = s.steps.map(step => '<li><span class="state">' + escapeHtml(step.status) +
      '</span> ' + escapeHtml(step.name) + (step.attachments ? ' (' + step.attachments + ' attachment(s))' : '') +
      (step.error ? '<pre>' + escapeHtml(step.error) + '</pre>' : '') + '</li>').join('');
    const assertions = s.assertions.length ? '<details><summary>Recorded expected and actual values</summary><pre>' +
      escapeHtml(JSON.stringify(s.assertions, null, 2)) + '</pre></details>' : '';
    return '<details><summary>' + escapeHtml(entry.member + ' · ' + s.name + ' · ' + s.status) +
      '</summary><p>Feature: ' + escapeHtml(s.feature) + '; step duration: ' +
      (s.durationNs / 1e9).toFixed(3) + 's. Full API evidence and screenshots, when attached, are in the ' +
      '<a href="' + escapeHtml(entry.member) + '/cucumber.html">member report</a>.</p><ol>' +
      steps + '</ol>' + assertions + '</details>';
  })).join('');
  return '<!doctype html><html lang="en"><meta charset="utf-8"><title>Group 33 Cucumber summary</title>' +
    '<style>body{font:15px system-ui,sans-serif;max-width:1200px;margin:32px auto;padding:0 20px;color:#18212b}' +
    'table{border-collapse:collapse;width:100%}th,td{border:1px solid #aab3bd;padding:8px;text-align:left}' +
    'th{background:#e8edf3}tr:nth-child(even){background:#f6f8fa}details{margin:12px 0;padding:10px;border:1px solid #cbd3dc}' +
    'pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#f3f5f7;padding:10px}.state{font-weight:bold}' +
    '</style><h1>Group 33 Cucumber execution</h1><p>Selection: ' + escapeHtml(run.selection) +
    ' · Started: ' + escapeHtml(run.startedUtc) + ' · Finished: ' + escapeHtml(run.finishedUtc) +
    ' · Duration: ' + (run.durationMs / 1000).toFixed(2) + 's</p><p><strong>' +
    (run.dryRun ? 'Dry run: scenarios were discovered, not executed.' :
      'Live execution: results below come from this invocation only.') +
    '</strong> Missing implementations and infrastructure errors are not passes.</p>' +
    '<table><thead><tr><th>Member</th><th>Selection</th><th>Discovered</th><th>Executed</th>' +
    '<th>Passed</th><th>Failed</th><th>Pending/Blocked</th><th>Infrastructure</th><th>Run outcome</th><th>Detailed evidence</th>' +
    '</tr></thead><tbody>' + rows + '</tbody></table><h2>Scenario and step results</h2>' + details +
    '</html>';
}
async function main() {
  let choice;
  try { choice = parseArgs(process.argv.slice(2)); } catch (error) { fail(error.message); return; }
  if (choice.help) { console.log(usage); return; }
  if (choice.group && !choice.dryRun && !choice.allowGroupLive) {
    fail('Full-group live execution is unverified and blocked. Use all --dry-run, or obtain approval and explicitly use --allow-group-live.');
    return;
  }
  const selected = choice.group ? memberIds : [choice.member];
  const inventory = selected.map(member => ({ member, scenarios: discover(member, choice.group ? 'all' : choice.kind) }));
  if (choice.caseId) {
    const matches = inventory[0].scenarios.filter(s => s.ids.some(id => id.id === choice.caseId));
    if (matches.length !== 1 || matches[0].ids.filter(id => id.id === choice.caseId).length !== 1) {
      fail(matches.length ? 'Ambiguous case ID ' + choice.caseId + ': ' +
        matches.map(s => s.file + ':' + s.line).join(', ') :
        'No implemented scenario has case ID ' + choice.caseId + '.');
      return;
    }
    inventory[0].scenarios = matches;
  }
  if (!choice.group && !inventory[0].scenarios.length) {
    fail('No implemented ' + choice.kind + ' scenarios found for ' + choice.member + '.');
    return;
  }
  const cucumberPackage = require.resolve('@cucumber/cucumber/package.json');
  const cli = path.resolve(path.dirname(cucumberPackage),
    require(cucumberPackage).bin['cucumber-js']);
  const profiles = require(path.join(repo, 'cucumber.cjs'));
  for (const item of inventory) {
    if (item.scenarios.length &&
        !profiles[item.member + '_' + (choice.group ? 'ALL' : choice.kind.toUpperCase())]) {
      fail('Missing Cucumber profile for ' + item.member + '.');
      return;
    }
  }
  if (!fs.existsSync(cli)) { fail('Installed Cucumber CLI is unavailable.'); return; }
  let releaseLock;
  try {
    if (!choice.dryRun) {
      releaseLock = acquireLatestLock();
      const problem = await livePrerequisites();
      if (problem) { fail(problem + ' Previous latest report was preserved.'); return; }
    }
  const runId = new Date().toISOString().replace(/[:.]/g, '-') + '-' + process.pid + '-' + randomUUID().slice(0, 8);
  const runDir = choice.dryRun
    ? path.join(reportsRoot, 'dry-runs', runId)
    : prepareLatestDirectory();
  if (choice.dryRun) fs.mkdirSync(runDir, { recursive: true });
  const started = Date.now();
  const run = { selection: choice.group ? 'All members' : choice.caseId ?? choice.member + ' ' + choice.kind,
    dryRun: choice.dryRun, startedUtc: new Date(started).toISOString(), members: [] };
  let exitCode = 0;
  for (const item of inventory) {
    const member = item.member, output = path.join(runDir, member);
    fs.mkdirSync(output, { recursive: true });
    const json = path.join(output, 'cucumber.json'), html = path.join(output, 'cucumber.html');
    if (!item.scenarios.length) {
      run.members.push({ member, selection: choice.group ? 'all' : choice.kind, discovered: 0,
        scenarios: [], outcome: 'Missing implementation', reportPresent: false });
      exitCode = Math.max(exitCode, 2);
      console.error(member + ': no implemented scenarios; not counted as passed.');
      continue;
    }
    const kind = choice.group ? 'ALL' : choice.kind.toUpperCase();
    const args = [cli, '--profile', member + '_' + kind];
    if (choice.caseId) {
      const scenario = item.scenarios.find(s => s.ids.some(id => id.id === choice.caseId));
      args.push('--tags', scenario.ids.find(id => id.id === choice.caseId).tag);
    }
    if (choice.dryRun) args.push('--dry-run');
    args.push('--format', 'progress',
      '--format', 'json:' + path.relative(repo, json),
      '--format', 'html:' + path.relative(repo, html));
    console.log(member + ': ' + (choice.caseId ?? kind) + (choice.dryRun ? ' (dry run)' : ''));
    const result = spawnSync(process.execPath, args, {
      cwd: repo, env: { ...process.env, HEADLESS: String(choice.headless) },
      stdio: 'inherit', windowsHide: false,
    });
    const parsed = readReport(json, member, choice.dryRun);
    const reportPresent = fs.existsSync(json) && fs.existsSync(html) && !parsed.error;
    const failed = parsed.scenarios.filter(s => s.status === 'Failed').length;
    const blocked = parsed.scenarios.filter(s => s.status === 'Pending/Blocked').length;
    const infrastructure = parsed.scenarios.filter(s => s.status === 'Infrastructure error').length;
    const outcome = result.error || !reportPresent || infrastructure ||
      (result.status !== 0 && (choice.dryRun || (!failed && !blocked)))
      ? 'Infrastructure/report failure' :
      choice.dryRun ? 'Discovered only' :
      failed || blocked ? 'Functional failures or blocked scenarios' : 'Passed';
    if (outcome === 'Infrastructure/report failure')
      console.error(member + ': ' + (parsed.error ?? result.error?.message ?? 'Cucumber/report failure'));
    run.members.push({ member, selection: choice.caseId ?? kind.toLowerCase(),
      discovered: item.scenarios.length, scenarios: parsed.scenarios, outcome, reportPresent,
      processExitCode: result.status, error: parsed.error ?? result.error?.message ?? null });
    if (outcome === 'Infrastructure/report failure') exitCode = Math.max(exitCode, 2);
    else if (result.status !== 0 || failed || blocked)
      exitCode = Math.max(exitCode, result.status || 1);
    console.log(member + ' JSON: ' + (reportPresent ? json : 'unavailable'));
    console.log(member + ' HTML: ' + (reportPresent ? html : 'unavailable'));
  }
  run.finishedUtc = new Date().toISOString();
  run.durationMs = Date.now() - started;
  fs.writeFileSync(path.join(runDir, 'summary.json'), JSON.stringify(run, null, 2));
  fs.writeFileSync(path.join(runDir, 'summary.html'), summaryHtml(run));
  console.log('Current-invocation summary: ' + path.join(runDir, 'summary.json'));
  console.log((choice.group ? 'Consolidated' : 'Execution') + ' HTML summary: ' + path.join(runDir, 'summary.html'));
  process.exitCode = exitCode;
  } finally { releaseLock?.(); }
}
if (require.main === module)
  main().catch(error => { console.error('Report preparation failed: ' + error.message); process.exitCode = 2; });
module.exports = { statusOf, readReport, summaryHtml, prepareLatestDirectory, verifiedLatestPath,
  acquireLatestLock };
