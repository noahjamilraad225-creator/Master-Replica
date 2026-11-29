#!/usr/bin/env node
// MOBILE PIPELINE — orchestrateur contrôlé des quatre modules mobiles
// indépendants. N'intègre AUCUN module dans les moteurs protégés : il les
// appelle par leurs CLI documentées.
//
// Usage :
//   node mobile/pipeline.mjs status --app <pkg>
//   node mobile/pipeline.mjs run    --app <pkg> [--resume] [--skip a,b]
//   node mobile/pipeline.mjs brief  --app <pkg>
//   node mobile/pipeline.mjs verify --app <pkg>
//
// Étapes : 1 connect (infra) → 2 bridge-discover → 3 evidence-validate
// → 4 mre-analyze → 5 mvm-states/motion/analyze → 6 mqa-generate/run
// → 7 brief → 8 awaiting-user-review (STOP) → 9 handoff (approval.json).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { execFileSync, spawn } from 'node:child_process';

const require_ = createRequire(import.meta.url);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const CONFIG = JSON.parse(fs.readFileSync(path.join(HERE, 'pipeline.config.json'), 'utf8'));
const ADB_PATH = process.env.MRB_ADB || path.join(process.env.ANDROID_HOME || 'C:/Users/noahj/AppData/Local/Android/Sdk', 'platform-tools', 'adb.exe');
const EMU_AVD = 'Medium_Phone_API_37.0';

const SLEEP = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (m) => process.stdout.write(`[pipeline ${new Date().toISOString().slice(11, 19)}] ${m}\n`);

function parseArgs(argv) {
  const a = { skip: [] };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--app') a.app = argv[++i];
    else if (k === '--skip') a.skip = String(argv[++i]).split(',').map((s) => s.trim());
    else if (k === '--resume') a.resume = true;
    else a._ = (a._ || []).concat(k);
  }
  return a;
}

function stateFile(app) { return path.join(CONFIG.outputRoot, app, 'pipeline-state.json'); }
function loadState(app) {
  const f = stateFile(app);
  if (fs.existsSync(f)) return JSON.parse(fs.readFileSync(f, 'utf8'));
  return { schema: 'mre-pipeline-state-v1', app, steps: {}, startedAt: null, completedAt: null };
}
function saveState(app, st) {
  const f = stateFile(app);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const tmp = f + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(st, null, 2));
  fs.renameSync(tmp, f);
}
function markStep(app, st, name, status, detail) {
  st.steps[name] = { status, detail: String(detail || '').slice(0, 200), at: new Date().toISOString() };
  saveState(app, st);
  log(`étape ${name} : ${status}${detail ? ' — ' + String(detail).slice(0, 90) : ''}`);
}
function evidenceDir(app) { return path.join(CONFIG.modules.reconBridge, 'evidence', app); }

function run(cmdArgs, cwd, timeoutMs = 600000) {
  return execFileSync(process.execPath, cmdArgs, { encoding: 'utf8', cwd, timeout: timeoutMs, maxBuffer: 64 * 1024 * 1024 });
}

// ── P3+P7 : infra — device absent → cold boot émulateur ; Appium down → relance ──
async function ensureInfra(device) {
  const r = { device, emulatorLaunched: false, appiumWasDown: false, appiumRelaunched: false };
  let devs = [];
  try {
    const out = execFileSync(ADB_PATH, ['devices'], { encoding: 'utf8', timeout: 15000 });
    devs = out.split(/\r?\n/).filter((l) => /^\S+\s+device\s*$/.test(l)).map((l) => l.split(/\s+/)[0]);
  } catch (_) {}
  if (!devs.length) {
    log('  aucun device → cold boot émulateur ' + EMU_AVD);
    const emuExe = path.join(process.env.ANDROID_HOME || 'C:/Users/noahj/AppData/Local/Android/Sdk', 'emulator', 'emulator.exe');
    spawn(emuExe, ['-avd', EMU_AVD, '-no-snapshot-load'], { stdio: 'ignore', detached: true });
    r.emulatorLaunched = true;
    const t0 = Date.now();
    let booted = false;
    while (Date.now() - t0 < 180000 && !booted) {
      await SLEEP(6000);
      try { booted = execFileSync(ADB_PATH, ['-s', 'emulator-5554', 'shell', 'getprop', 'sys.boot_completed'], { encoding: 'utf8', timeout: 10000 }).trim() === '1'; } catch (_) {}
    }
    if (!booted) throw new Error('émulateur non booté en 3 min');
    try { execFileSync(ADB_PATH, ['-s', 'emulator-5554', 'shell', 'wm', 'dismiss-keyguard'], { timeout: 10000 }); } catch (_) {}
    await SLEEP(4000);
  }
  // Appium : fetch direct (pipeline ESM, top-level fetch natif)
  let ready = false;
  try {
    const res = await fetch(CONFIG.appiumBase + '/status', { signal: AbortSignal.timeout(8000) });
    ready = /"ready"\s*:\s*true/.test(await res.text());
  } catch (_) {}
  if (!ready) {
    r.appiumWasDown = true;
    log('  Appium down → relance automatique avec log persistant');
    spawn(process.env.APPIUM_CMD || 'appium', ['--address', '127.0.0.1', '--port', '4723', '--session-override', '--relaxed-security', '--log', path.join(HERE, '..', 'appium-server.log')], { stdio: 'ignore', detached: true });
    const t0 = Date.now();
    while (Date.now() - t0 < 60000 && !ready) {
      await SLEEP(4000);
      try {
        const res = await fetch(CONFIG.appiumBase + '/status', { signal: AbortSignal.timeout(5000) });
        ready = /"ready"\s*:\s*true/.test(await res.text());
      } catch (_) {}
    }
    r.appiumRelaunched = ready;
    if (!ready) throw new Error('Appium non ready après relance automatique');
  }
  return r;
}

// ── commandes ──
function resultsDirFor(args) {
  const graph = JSON.parse(fs.readFileSync(path.join(path.resolve(args.evidence), 'navigation-graph.json'), 'utf8'));
  const d = path.resolve(args.results || path.join(CONFIG.outputRoot, 'qa', graph.appPackage || 'unknown'));
  fs.mkdirSync(d, { recursive: true });
  return d;
}

async function cmdStatus(args) {
  const app = args.app || 'com.android.settings';
  const st = loadState(app);
  console.log(JSON.stringify({ app, evidenceDir: evidenceDir(app), evidenceExists: fs.existsSync(evidenceDir(app)), steps: st.steps }, null, 2));
  return 0;
}

async function cmdRun(args) {
  const app = args.app || 'com.android.settings';
  const cfg = CONFIG;
  const outDir = path.join(cfg.outputRoot, app);
  fs.mkdirSync(outDir, { recursive: true });
  const st = loadState(app);
  if (!st.startedAt) { st.startedAt = new Date().toISOString(); }
  if (!args.resume) { st.steps = {}; }
  saveState(app, st);

  const infra = await ensureInfra(cfg.device);
  log(`  infra : device ${infra.device}, émulateur lancé: ${infra.emulatorLaunched}, Appium down avant: ${infra.appiumWasDown}`);

  const R = path.resolve(cfg.modules.reconBridge);
  const RE = path.resolve(cfg.modules.reEngine);
  const QA = path.resolve(cfg.modules.qaEngine);
  const VM = path.resolve(cfg.modules.visualMotion);
  const evDir = evidenceDir(app);
  const skip = (name) => (args.skip || []).includes(name) || st.steps[name]?.status === 'PASS';

  const stepsPlan = [
    { name: 'evidence-validate', desc: 'validation des preuves', run: async () => {
      run([path.join(R, 'tests', 'validate-evidence.js'), evDir], R, 180000);
    } },
    { name: 'mre-analyze', desc: 'spécifications structurées', run: async () => {
      run([path.join(RE, 'bin', 'mre.js'), 'analyze', '--evidence', evDir, '--out', path.join(RE, 'output', app)], RE, 300000);
    } },
    { name: 'mvm-states', desc: 'états visuels sûrs', run: async () => {
      run([path.join(VM, 'bin', 'mvm.js'), 'states', '--device', cfg.device, '--app', app], VM, 420000);
    } },
    { name: 'mvm-motion', desc: 'transitions enregistrées + frames', run: async () => {
      let labels = null;
      try {
        const g = JSON.parse(fs.readFileSync(path.join(evDir, 'navigation-graph.json'), 'utf8'));
        const safe = [...new Set(g.edges.filter((e) => e.action.text && e.to).map((e) => e.action.text))].slice(0, 3);
        if (safe.length) labels = safe.join(';');
      } catch (_) {}
      const margs = [path.join(VM, 'bin', 'mvm.js'), 'motion', '--device', cfg.device, '--app', app, '--transitions', String(cfg.budgets.motionTransitions)];
      if (labels) margs.push('--labels', labels);
      run(margs, VM, 480000);
    } },
    { name: 'mvm-analyze', desc: 'analyse visuelle des captures', run: async () => {
      run([path.join(VM, 'bin', 'mvm.js'), 'analyze', '--evidence', evDir, '--out', path.join(VM, 'output', app)], VM, 300000);
    } },
    { name: 'mqa-generate', desc: 'génération de la suite QA', run: async () => {
      run([path.join(QA, 'bin', 'mqa.js'), 'generate', '--evidence', evDir], QA, 120000);
    } },
    { name: 'mqa-run', desc: 'exécution QA whitelist-first', run: async () => {
      run([path.join(QA, 'bin', 'mqa.js'), 'run', '--evidence', evDir, '--deadline-min', String(cfg.budgets.qaDeadlineMin), '--max-tests', String(cfg.budgets.qaMaxTests)], QA, (cfg.budgets.qaDeadlineMin + 10) * 60000);
    } },
  ];

  for (const step of stepsPlan) {
    if (skip(step.name) || (args.skip || []).includes(step.name)) { log(`↷ étape ${step.name} ignorée`); continue; }
    log(`▶ ${step.name} — ${step.desc}`);
    markStep(app, st, step.name, 'running');
    try {
      await step.run();
      markStep(app, st, step.name, 'PASS');
    } catch (e) {
      markStep(app, st, step.name, 'FAIL', e.message);
      log('pipeline arrêté sur échec (relancer avec --resume)');
      return 1;
    }
  }

  // étape 7 : brief de reconstruction
  markStep(app, st, 'brief', 'running');
      run([path.join(HERE, 'reconstruction-brief.mjs'), '--app', app, '--evidence', evDir], HERE, 180000);
  markStep(app, st, 'brief', 'PASS');
  // étape 8 : STOP — attente d'approbation humaine
  markStep(app, st, 'awaiting-user-review', 'STOP');
  log('étape 8 : brief prêt — EN ATTENTE DE REVUE UTILISATEUR (approval.json pour débloquer le handoff)');
  return 0;
}

async function cmdBrief(args) {
  const app = args.app || 'com.android.settings';
  const evDir = evidenceDir(app);
  const briefArgs = ['--app', app, '--evidence', evDir];
  run([path.join(HERE, 'reconstruction-brief.mjs'), ...briefArgs], HERE, 180000);
  return 0;
}

async function cmdVerify(args) {
  const checks = [];
  const check = (name, ok, detail) => { checks.push({ name, ok, detail: String(detail || '').slice(0, 120) }); log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`); };
  for (const [name, dir] of Object.entries(CONFIG.modules)) {
    check(`module présent : ${name}`, fs.existsSync(dir), dir);
  }
  const R = path.resolve(CONFIG.modules.reconBridge);
  const qaDir = path.join(CONFIG.outputRoot, 'qa', args.app || 'com.android.settings');
  const resFile = path.join(qaDir, 'test-results.json');
  if (fs.existsSync(resFile)) {
    const res = JSON.parse(fs.readFileSync(resFile, 'utf8'));
    check('QA results présents', res.summary.total > 0, JSON.stringify(res.summary));
  }
  const failed = checks.filter((c) => !c.ok);
  console.log(JSON.stringify({ checks, failed: failed.length }, null, 1));
  return failed.length ? 1 : 0;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const [cmd] = args._ || [];
  const app = args.app || 'com.android.settings';
  try {
    if (cmd === 'status') return await cmdStatus(args);
    if (cmd === 'run') return await cmdRun(args);
    if (cmd === 'brief') return await cmdBrief(args);
    if (cmd === 'verify') return await cmdVerify(args);
    console.log('Usage: node mobile/pipeline.mjs <status|run|brief|verify> --app <pkg> [--resume] [--skip a,b]');
    return 0;
  } catch (e) {
    console.error(`pipeline: ${e.message}`);
    return 1;
  }
}
process.exit(await main());
