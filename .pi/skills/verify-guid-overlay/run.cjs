#!/usr/bin/env node
// Run one journey in a disposable VS Code Extension Development Host.
const assert = require('node:assert/strict');
const { spawn, spawnSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { setTimeout: delay } = require('node:timers/promises');
const { chromium } = require('playwright-core');
const { seed, guid, journeys, palette } = require('./journeys.cjs');

const root = path.resolve(__dirname, '../../..');
const name = process.argv[2];
assert(Object.hasOwn(journeys, name), `Choose a journey: ${Object.keys(journeys).join(', ')}`);
const windows = process.platform === 'win32';
const code = process.env.VSCODE_EXE || path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Microsoft VS Code', 'Code.exe');
assert(fs.existsSync(code), 'Set VSCODE_EXE to the full path of the VS Code desktop executable (not the CLI)');
const bundle = path.join(root, 'out', 'extension.js');
const digest = () => createHash('sha256').update(fs.readFileSync(bundle)).digest('hex');
const build = digest();
const scratch = path.join(root, '.scratch');
fs.mkdirSync(scratch, { recursive: true });
const proof = fs.mkdtempSync(path.join(scratch, `proof-${name}-`));
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'guid-overlay-'));
const profile = path.join(work, 'profile');
const file = path.join(work, `${path.basename(work)}.txt`);
const settings = path.join(profile, 'User', 'settings.json');
const calls = path.join(work, 'calls');
// Parallel az queries must not contend for the same redirect on Windows.
function readCalls() {
  return fs.readdirSync(calls).sort()
    .map(f => fs.readFileSync(path.join(calls, f), 'utf8').trim()).join('\n');
}
const mode = name === 'aad' ? 'enabled' : name === 'auto' ? 'auto' : 'disabled';

function record(action, detail) {
  fs.appendFileSync(path.join(proof, 'events.jsonl'), JSON.stringify({ action, detail }) + '\n');
  console.log(action, detail ?? '');
}

// Exercise the real adapter at its CLI boundary. No installed az or account is needed.
function fixture() {
  fs.mkdirSync(path.join(profile, 'User'), { recursive: true });
  fs.writeFileSync(settings, JSON.stringify({
    'workbench.startupEditor': 'none', 'workbench.tips.enabled': false,
    'workbench.secondarySideBar.defaultVisibility': 'hidden', 'chat.disableAIFeatures': true,
    'update.mode': 'none', 'telemetry.telemetryLevel': 'off', 'extensions.autoUpdate': false,
    'extensions.autoCheckUpdates': false, 'editor.hover.delay': 150, 'editor.minimap.enabled': false,
    'guidVisualOverlay.aadLookupMode': mode, 'guidVisualOverlay.avatarStyle': 'bottts',
  }, null, 2));
  fs.writeFileSync(file, seed);
  fs.mkdirSync(calls);
  const user = '{"displayName":"Fixture User"}';
  if (windows) {
    fs.writeFileSync(path.join(work, 'az.cmd'), [
      '@echo off', '>>"%~dp0calls\\%2.txt" echo %1 %2 %5',
      `if "%2:%5"=="user:${guid}" (echo ${user}) else (echo {})`,
    ].join('\r\n') + '\r\n');
  } else {
    fs.writeFileSync(path.join(work, 'az'), `#!/bin/sh
echo "$1 $2 $5" >> "$GUID_CALLS/$2.txt"
if [ "$2:$5" = "user:${guid}" ]; then echo '${user}'; else echo '{}'; fi
`, { mode: 0o755 });
  }
  const env = { ...process.env, GUID_CALLS: calls, AZURE_CONFIG_DIR: path.join(work, 'azure') };
  for (const key of Object.keys(env)) {
    if (/^(path|node_path|electron_run_as_node|vscode_ipc_hook_cli)$/i.test(key)) delete env[key];
  }
  env.PATH = windows ? work + ';' + path.join(process.env.SystemRoot, 'System32') : work;
  return env;
}

async function run() {
  console.log('Evidence:', proof);
  let child, browser, page;
  try {
    const env = fixture();
    child = spawn(code, [
      '--new-window', '--locale=en', '--disable-extensions', '--disable-updates',
      '--skip-welcome', '--skip-release-notes', `--extensionDevelopmentPath=${root}`,
      `--user-data-dir=${profile}`, `--extensions-dir=${path.join(work, 'extensions')}`,
      '--remote-debugging-address=127.0.0.1', '--remote-debugging-port=0', file,
    ], { cwd: work, env, stdio: ['ignore', 'ignore', 'pipe'] });
    record('launch', { pid: child.pid, file, mode, root, build });
    // Take only the endpoint announced by this child. Never scan or reuse a port.
    let stderr = '', launchError;
    child.on('error', error => { launchError = error; });
    child.stderr.on('data', chunk => { stderr += chunk; });
    const deadline = Date.now() + 30000;
    while (!page && Date.now() < deadline) {
      if (launchError) throw launchError;
      if (child.exitCode !== null) throw new Error(`VS Code exited: ${stderr.slice(-1000)}`);
      const endpoint = stderr.match(/DevTools listening on (ws:\/\/127\.0\.0\.1:\d+\/devtools\/browser\/[\w-]+)/);
      if (endpoint && !browser) browser = await chromium.connectOverCDP(endpoint[1], { timeout: 10000 });
      page = browser?.contexts()[0].pages().find(p => p.url().includes('workbench'));
      if (!page) await delay(100);
    }
    assert(page, `No development workbench: ${stderr.slice(-1000)}`);
    page.setDefaultTimeout(10000);
    const shot = async label => page.screenshot({ path: path.join(proof, `${label}.png`), timeout: 5000 });
    // Doctor: match both the launched file and a command contributed by this build.
    await page.getByText(path.basename(file), { exact: true }).first().waitFor();
    await page.locator('.view-line').filter({ hasText: /^OverlaySeed$/ }).waitFor();
    const context = { page, shot, record, file, settings, readCalls };
    await palette(context, 'Insert GUID', 'doctor', 'Escape');
    assert.equal(digest(), build, 'Bundle changed during startup');
    record('doctor', await page.title());
    await journeys[name](context);
    const saved = fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
    record('file on disk', saved);
    if (name !== 'insert') assert.equal(saved, seed);
    if (mode === 'disabled') assert.equal(readCalls(), '', 'Unexpected directory access');
  } catch (error) {
    record('failure', error.message);
    if (page) await page.screenshot({ path: path.join(proof, 'failure.png'), timeout: 3000 }).catch(() => {});
    throw error;
  } finally {
    if (page && !page.isClosed()) await page.close().catch(() => {});
    if (browser) await browser.close().catch(() => {});
    for (let i = 0; i < 20 && child?.exitCode === null; i++) await delay(100);
    if (child?.pid && child.exitCode === null && child.signalCode === null) {
      if (windows) spawnSync('taskkill.exe', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true });
      else child.kill();
      for (let i = 0; i < 50 && child.exitCode === null && child.signalCode === null; i++) await delay(100);
      assert(child.exitCode !== null || child.signalCode !== null, `Check PID ${child.pid} before removing ${work}`);
    }
    if (fs.existsSync(calls)) record('fixture CLI (grouped by query)', readCalls());
    fs.rmSync(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 150 });
    record('cleanup', work);
  }
  record('PASS', name);
}

run().catch(error => { console.error(error); process.exitCode = 1; });
