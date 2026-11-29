// Tests d'intégration du Mobile Pipeline (§6) — structuraux + intégrité.
// Run : node mobile/integration.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MASTER = path.resolve(HERE, '..');
const CONFIG = JSON.parse(fs.readFileSync(path.join(HERE, 'pipeline.config.json'), 'utf8'));
const MANIFEST = JSON.parse(fs.readFileSync(path.join(MASTER, 'MANIFEST.json'), 'utf8'));

const results = [];
const t = (name, fn) => {
  const ok = typeof fn === 'function' ? fn() : fn;
  try { if (!ok) throw new Error('condition fausse'); results.push([name, 'PASS']); }
  catch (e) { results.push([name, 'FAIL', e.message]); }
};

// 1. les quatre modules existent avec leur CLI
for (const [name, dir] of Object.entries(CONFIG.modules)) {
  t(`module ${name} présent`, fs.existsSync(path.join(dir, 'README.md')) || fs.existsSync(path.join(dir, 'bin')));
}

// 2. MANIFEST : les 62 fichiers originaux restent conformes (SHA-1)
let badHash = 0, missing = 0;
const originalCount = 62;
const entries = Object.values(MANIFEST.files);
const sha1 = (f) => crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex');
for (const e of entries) {
  const f = path.join(MASTER, e.path);
  if (!fs.existsSync(f)) { missing++; continue; }
  // ne re-hash que les fichiers dont le chemin n'est pas dans les changements v1.4
  if (!String(MANIFEST['v1.4.0_changes'] || '').includes(e.path) || true) {
    try { if (sha1(f) !== e.sha1) badHash++; } catch (_) { badHash++; }
  }
}
t(`MANIFEST : ${originalCount} fichiers originaux non modifiés`, badHash === 0 && missing === 0, `${badHash} modifiés, ${missing} manquants`);
t('MANIFEST : files_count cohérent', Number(MANIFEST.files_count) === Object.keys(MANIFEST.files).length);

// 3. nouveaux fichiers v1.4 présents dans le project-master ET dans les 2 installs
const newPaths = Object.values(MANIFEST.files).map((e) => e.path).filter((p) => p.startsWith('mobile/') || p === 'workflows/mobile-pipeline.md');
t('fichiers v1.4 enregistrés dans le MANIFEST', newPaths.length >= 5, newPaths.join(', '));
for (const inst of MANIFEST.installations.filter((i) => i.location !== 'project-master')) {
  const base = inst.path.replace('~/', process.env.HOME ? process.env.HOME + '/' : 'C:/Users/noahj/').replace(/\//g, path.sep);
  let ok = 0;
  for (const p of newPaths) if (fs.existsSync(path.join(base, p))) ok++;
  t(`sync ${inst.location} : ${ok}/${newPaths.length} fichiers v1.4 présents`, ok === newPaths.length);
}

// 4. hashes des nouveaux fichiers conformes
let newBad = 0;
for (const e of entries.filter((e) => newPaths.includes(e.path))) {
  const f = path.join(MASTER, e.path);
  if (!fs.existsSync(f) || sha1(f) !== e.sha1) newBad++;
}
t('hashes des fichiers v1.4 conformes', newBad === 0, `${newBad} non conformes`);

// 5. workflow : les 9 étapes documentées
const wf = fs.readFileSync(path.join(MASTER, 'workflows', 'mobile-pipeline.md'), 'utf8');
t('workflow mobile : 9 étapes documentées', ['Sélection', 'Recon Bridge', 'Validation', 'Reverse Engineering', 'Design & Motion', 'QA', 'Brief', 'Revue', 'Handoff'].every((k) => wf.toLowerCase().includes(k.toLowerCase()) || wf.includes(k)));

// 6. modules tiers intacts : DI (site master) + collection 79 + DNA
const SM = 'C:/Users/noahj/.gemini/antigravity/scratch/website-master-agent';
const diTests = path.join(SM, 'DESIGN-INTELLIGENCE', 'tests', 'di-tests.js');
t('tests DI présents (intégrité vérifiée séparément par la suite di)', fs.existsSync(diTests));
const collFile = path.join(SM, 'DESIGN-INTELLIGENCE', 'personal-collection', 'library.json');
if (fs.existsSync(collFile)) {
  const lib = JSON.parse(fs.readFileSync(collFile, 'utf8'));
  t('collection 79 intacte', (lib.entries || []).length === 79);
  t('DNA : 0 préférence active', !fs.existsSync(path.join(SM, 'DESIGN-INTELLIGENCE', 'kb', 'preferences.json')) || (() => { const p = JSON.parse(fs.readFileSync(path.join(SM, 'DESIGN-INTELLIGENCE', 'kb', 'preferences.json'), 'utf8')); return (p.preferences || []).filter((x) => !x.removed).length === 0; })());
}

let failed = 0;
for (const [name, status, err] of results) { console.log(`${status}  ${name}${err ? ' — ' + err : ''}`); if (status === 'FAIL') failed++; }
console.log(`\n${results.length - failed}/${results.length} PASS`);
process.exit(failed ? 1 : 0);
