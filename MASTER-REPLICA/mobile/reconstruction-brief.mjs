#!/usr/bin/env node
// RECONSTRUCTION BRIEF — agrège les sorties validées des quatre modules mobiles
// en un brief de reconstruction structuré (§4 de la mission d'intégration).
// Banner absolu : le moteur de reconstruction ne doit JAMAIS inventer ce que
// les preuves ne couvrent pas. Chaque section porte ses unknowns et sa confiance.
//
// Usage : node mobile/reconstruction-brief.mjs --app <pkg> [--evidence <dir>]

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CONFIG = JSON.parse(fs.readFileSync(path.join(HERE, 'pipeline.config.json'), 'utf8'));
const sha1 = (f) => crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex');
const sha256 = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const mustRead = (f) => { if (!fs.existsSync(f)) throw new Error(`preuve requise absente : ${f}`); return JSON.parse(fs.readFileSync(f, 'utf8')); };

const args = {};
for (let i = 2; i < process.argv.length; i++) {
  if (process.argv[i] === '--app') args.app = process.argv[++i];
  else if (process.argv[i] === '--evidence') args.evidence = process.argv[++i];
  else args._ = (args._ || []).concat(process.argv[i]);
}
const app = args.app || 'com.android.settings';
const evDir = path.resolve(args.evidence || path.join(CONFIG.modules.reconBridge, 'evidence', app));
const outDir = path.resolve(args.out || path.join(CONFIG.outputRoot, app, 'brief'));
fs.mkdirSync(outDir, { recursive: true });

const evidenceRefs = [];
const ref = (label, file) => {
  if (!fs.existsSync(file)) throw new Error(`preuve référencée absente : ${file}`);
  const entry = { label, file, sha256: sha256(file), bytes: fs.statSync(file).size };
  evidenceRefs.push(entry);
  return entry;
};

// ── MRB ──
const mrb = {
  navigationGraph: mustRead(path.join(evDir, 'navigation-graph.json')),
  state: mustRead(path.join(evDir, 'state.json')),
  screenInventoryMd: ref('screen-inventory', path.join(evDir, 'screen-inventory.md')).file,
  interactionInventoryMd: ref('interaction-inventory', path.join(evDir, 'interaction-inventory.md')).file,
  evidenceManifest: ref('evidence-manifest', path.join(evDir, 'evidence-manifest.json')).file,
};
const mrbManifest = JSON.parse(fs.readFileSync(mrb.evidenceManifest, 'utf8'));

// ── MRE ──
const mreDir = path.join(CONFIG.modules.reEngine, 'output', app);
const mre = {
  screenSpecs: mustRead(path.join(mreDir, 'screen-specifications.json')),
  components: mustRead(path.join(mreDir, 'component-inventory.json')),
  navAnalysis: mustRead(path.join(mreDir, 'navigation-analysis.json')),
  interactions: mustRead(path.join(mreDir, 'interaction-specifications.json')),
  designSystem: mustRead(path.join(mreDir, 'design-system-observations.json')),
  traceability: ref('mre-traceability', path.join(mreDir, 'evidence-traceability.json')).file,
};

// ── MVM ──
const vmDir = path.join(CONFIG.modules.visualMotion, 'output', app);
const mvm = {
  states: fs.existsSync(path.join(vmDir, 'states', 'visual-states.json'))
    ? mustRead(path.join(vmDir, 'states', 'visual-states.json')) : { status: 'insufficient-evidence', reason: 'états non capturés pour cette app' },
  motion: fs.existsSync(path.join(vmDir, 'motion', 'animation-observations.json'))
    ? mustRead(path.join(vmDir, 'motion', 'animation-observations.json')) : { status: 'insufficient-evidence', reason: 'transitions non enregistrées pour cette app' },
  responsiveMd: fs.existsSync(path.join(vmDir, 'responsive', 'responsive-comparison.md'))
    ? ref('responsive-comparison', path.join(vmDir, 'responsive', 'responsive-comparison.md')).file : null,
};

// ── QA ──
const qaDir = path.join(CONFIG.modules.qaEngine, 'results', app);
const qa = fs.existsSync(path.join(qaDir, 'test-results.json'))
  ? mustRead(path.join(qaDir, 'test-results.json'))
  : { summary: { total: 0, PASS: 0, FAIL: 0, BLOCKED: 0, 'NOT TESTED': 0 }, status: 'insufficient-evidence', reason: 'aucune exécution QA pour cette app' };
const qaCoverage = fs.existsSync(path.join(qaDir, 'coverage-report.md'))
  ? ref('qa-coverage', path.join(qaDir, 'coverage-report.md')).file : null;

// ── Unknowns + confiance (agrégés depuis chaque module, jamais devinés) ──
const unknowns = [];
for (const l of mrbManifest.limitations || []) unknowns.push({ source: 'mrb', id: l.id || null, unknown: l.limitation });
for (const s of Object.values(mre.designSystem)) if (s && s.status === 'not-observable') unknowns.push({ source: 'mre', unknown: `${s.status}: ${s.reason || ''}` });
if (mvm.motion?.observations) for (const o of mvm.motion.observations) if (o.error) unknowns.push({ source: 'mvm', unknown: o.error });
for (const nt of qa.notTested || []) unknowns.push({ source: 'qa', unknown: `${nt.id}: ${nt.description}` });

const confidence = {
  screens: { level: 'high', basis: `${mrbManifest.summary.screens} écrans capturés (SHA-256 manifest) + hiérarchies XML` },
  navigation: { level: mrbManifest.summary.edges > 0 ? 'medium' : 'low', basis: `${mrbManifest.summary.edges} arêtes du graphe — couverture partielle par budgets` },
  components: { level: mre.components.recurring.length ? 'medium' : 'low', basis: `${mre.components.recurring.length} composants récurrents (signature structurelle ≥2 écrans)` },
  designColors: { level: 'medium', basis: 'palette mesurée par pixels, quantification /16 (à affiner avant usage final)' },
  typography: { level: 'unknown', basis: 'non observable depuis les preuves (pas d OCR) — v2 : ressources APK' },
  motion: { level: 'estimated', basis: 'durée/direction/easing estimés depuis frames du rendu observable — jamais les animations internes' },
  statesCoverage: { level: qa.status === 'insufficient-evidence' ? 'unknown' : 'medium', basis: `${qa.summary.PASS} PASS QA / ${qa.summary.total}` },
};

const brief = {
  schema: 'mre-reconstruction-brief-v1',
  appPackage: app,
  generatedAt: new Date().toISOString(),
  banner: 'RECONSTRUCTION RESTRICTION: reconstruct ONLY what this brief documents. The reconstruction engine must not invent missing functionality, screens, states, typography, colors, or animations. Absence of evidence = do not build.',
  sections: {
    screenInventory: {
      screens: Object.entries(mrb.state.screens).map(([id, s]) => ({ id, depth: s.depth ?? null, elementCount: s.elementCount ?? null, texts: (s.texts || []).slice(0, 15) })),
      totalScreens: Object.keys(mrb.state.screens).length,
      inventoryFile: mrb.screenInventoryMd,
    },
    navigationMap: { nodes: mrb.navigationGraph.nodes, edges: mrb.navigationGraph.edges, analysis: mre.navAnalysis },
    componentInventory: mre.components,
    designObservations: mre.designSystem,
    motionObservations: { observations: mvm.motion.observations || [], method: mvm.motion.method || null, status: mvm.motion.observations ? 'estimated-from-rendering' : 'insufficient-evidence' },
    interactionSpecifications: mre.interactions,
    responsiveObservations: { file: mvm.responsiveMd, status: mvm.responsiveMd ? 'measured' : 'insufficient-evidence' },
    qaFindings: { summary: qa.summary, resultsFile: qaCoverage || null, notTested: qa.notTested || [] },
  },
  unknowns,
  confidence,
  evidenceRefs,
  reviewGate: {
    status: 'awaiting-user-review',
    howToApprove: 'créer approval.json dans ce dossier : {"approvedBy":"<nom>","at":"<iso>","scope":"<app>"} — le handoff vers la reconstruction reste bloqué sans lui',
  },
};

const briefFile = path.join(outDir, 'mobile-reconstruction-brief.json');
fs.writeFileSync(briefFile, JSON.stringify(brief, null, 2));

const L = [];
L.push(`# Reconstruction Handoff — ${app}`, '');
L.push(`Généré ${brief.generatedAt} par le Mobile Pipeline (MASTER-REPLICA).`, '');
L.push(`> **RESTRICTION ABSOLUE** : reconstruire UNIQUEMENT ce que ce brief documente.`, '> Ne rien inventer : écrans, états, typographie, couleurs, animations absents = ne pas construire.', '');
L.push(`## Étendue`, '', `- Écrans : ${brief.sections.screenInventory.totalScreens}`, `- Arêtes de navigation : ${brief.sections.navigationMap.edges.length}`, `- Composants récurrents : ${mre.components.recurring.length}`, `- QA : ${qa.summary.PASS} PASS / ${qa.summary.FAIL} FAIL / ${qa.summary.BLOCKED} BLOCKED / ${qa.summary['NOT TESTED']} NOT TESTED`, '');
L.push(`## Niveaux de confiance`, '');
for (const [k, v] of Object.entries(confidence)) L.push(`- **${k}** : ${v.level} — ${v.basis}`);
L.push('', `## Unknowns (${unknowns.length})`, '');
for (const u of unknowns) L.push(`- [${u.source}] ${u.unknown}`);
L.push('', `## Preuves (${evidenceRefs.length} références SHA-256)`, '');
for (const e of evidenceRefs) L.push(`- ${e.label} : \`${e.file}\``);
L.push('', `## Revue`, '', `Statut : **awaiting-user-review**. Créer \`approval.json\` dans ${outDir} pour débloquer le handoff.`, '');
fs.writeFileSync(path.join(outDir, 'mobile-reconstruction-handoff.md'), L.join('\n'));
console.log(`brief écrit : ${briefFile}`);
console.log(`handoff écrit : ${path.join(outDir, 'mobile-reconstruction-handoff.md')}`);
