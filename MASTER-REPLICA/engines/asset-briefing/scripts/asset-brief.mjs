#!/usr/bin/env node
// ASSET BRIEF — transformation des emplacements médias en besoins de production
// ultra-précis, calcul des quantités, validation des imports, statuts.
// Zéro invention : quantités et sujets dérivent des emplacements réels du site.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
const require_ = createRequire(import.meta.url);
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const png = require_(path.join(HERE, 'png-cjs.cjs'));
const SLEEP = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (m) => process.stdout.write(`[asset-brief] ${m}\n`);
const sha256 = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const sq = String.fromCharCode(39);

function parseArgs(argv) {
  const a = {};
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--project') a.project = argv[++i];
    else if (k === '--url') a.url = argv[++i];
    else if (k === '--project-type') a.projectType = argv[++i];
    else if (k === '--sector') a.sector = argv[++i];
    else if (k === '--name') a.name = argv[++i];
    else if (k === '--profile') a.profile = argv[++i];
    else if (k === '--asset') a.asset = argv[++i];
    else if (k === '--file') a.file = argv[++i];
    else if (k === '--set') a.set = argv[++i];
    else if (k === '--status') a.status = argv[++i];
    else a._ = (a._ || []).concat(k);
  }
  return a;
}

function projectFile(p, name) { return path.join(path.resolve(p), name); }
function loadProject(p) {
  const f = projectFile(p, 'project-profile.json');
  if (!fs.existsSync(f)) throw new Error(`projet introuvable : ${f} (lance init d\'abord)`);
  return JSON.parse(fs.readFileSync(f, 'utf8'));
}
function saveJson(f, data) { fs.writeFileSync(f, typeof data === 'string' ? data : JSON.stringify(data, null, 2)); return f; }
function loadSector(name) {
  const hotel = path.join(HERE, '..', 'sectors', 'hotel.json');
  const other = path.join(HERE, '..', 'sectors', 'other-sectors.json');
  if (name === 'hotel') return JSON.parse(fs.readFileSync(hotel, 'utf8'));
  const o = JSON.parse(fs.readFileSync(other, 'utf8'));
  if (o[name]) return { sector: name, ...o[name] };
  // secteur inconnu : profil générique honnête (granularité par fonction de slot)
  return { sector: name || 'generic', subjectClassifier: [], shotLists: {}, videoTemplates: [], note: 'secteur sans profil dédié — les besoins dérivent des emplacements détectés (fonction + position), granularité à enrichir' };
}

// ── init ──
function cmdInit(args) {
  if (!args.project || !args.projectType) throw new Error(`init: --project et --project-type business|special requis`);
  if (!['business', 'special'].includes(args.projectType)) throw new Error(`project-type invalide : ${args.projectType}`);
  const profile = {
    schema: 'mrb-project-profile-v1', url: args.url || null, projectType: args.projectType,
    sector: args.sector || null, name: args.name || null, createdAt: new Date().toISOString(),
    commercialQuestionnaire: args.projectType === 'business' ? 'required' : 'skipped (projet spécial)',
    answers: {},
  };
  if (args.projectType === 'business') {
    // questionnaire commercial — rempli par --profile (JSON) ou stocké vide à compléter
    if (args.profile) {
      profile.answers = JSON.parse(fs.readFileSync(path.resolve(args.profile), 'utf8'));
      profile.answersComplete = true;
    } else {
      profile.answersComplete = false;
      profile.requiredAnswers = ['nom exact de l entreprise', 'secteur d activité', 'description de l activité', 'produits et services', 'adresse ou zone géographique', 'clientèle cible', 'logo et identité visuelle existante', 'site internet existant'];
    }
  }
  fs.mkdirSync(path.resolve(args.project), { recursive: true });
  const f = saveJson(projectFile(args.project, 'project-profile.json'), profile);
  console.log(`profil projet écrit : ${f}`);
  return 0;
}

// ── brief ──
/** Classification de fonction si le crawl ne l a pas fournie (même logique). */
function classifyFunction(s) {
  if (s.type === 'video' && s.isHero) return { function: 'hero-video', priority: 'must' };
  if (s.type === 'img' && s.rect && s.rect.h > 480 && s.rect.y < 600) return { function: 'hero-image', priority: 'must' };
  if (/gallery|slider|carousel|swiper/i.test(s.parentClass || '')) return { function: 'gallery', priority: 'must' };
  if (/product|produit|item/i.test((s.alt || '') + (s.parentClass || ''))) return { function: 'product', priority: 'must' };
  if (/logo|icon/i.test((s.src || '') + (s.alt || ''))) return { function: 'icon-logo', priority: 'should' };
  if (/background|bg|cover/i.test(s.src || '')) return { function: 'background', priority: 'should' };
  return { function: 'content', priority: 'should' };
}
function cmdBrief(args) {
  const profile = loadProject(args.project);
  const slotsFile = projectFile(args.project, 'media-slots.json');
  if (!fs.existsSync(slotsFile)) throw new Error('media-slots.json absent — lance scripts/media-crawl.mjs analyze d\'abord');
  const slots = JSON.parse(fs.readFileSync(slotsFile, 'utf8'));
  const sector = loadSector(profile.sector || (profile.projectType === 'special' ? null : null));

  const assets = [];
  const reuseAssets = {};
  for (const page of slots.pages) {
    for (const s of page.slots || []) {
      const srcKey = s.src || s.poster || '';
      // déduplication : même fichier source déjà traité → réutilisation référencée
      if (srcKey && reuseAssets[srcKey]) {
        reuseAssets[srcKey].usedOn.push({ page: page.url, section: s.section || '', slotId: s.id });
        continue;
      }
      // classifier le sujet réel via le secteur (textes du slot : alt, section)
      const haystack = `${s.alt || ''} ${s.section || ''} ${s.parentClass || ''}`.toLowerCase();
      let subject = null, shots = null;
      // scoring : alt×2 + src×2 + section×1 — le meilleur score gagne (évite
      // qu un mot du titre de section capture tous les slots de la page)
      let bestScore = 0, bestSubject = null;
      for (const c of sector.subjectClassifier || []) {
        let score = 0;
        for (const k of c.keywords) {
          const kk = k.toLowerCase();
          if ((s.alt || '').toLowerCase().includes(kk)) score += 2;
          if ((s.src || s.poster || '').toLowerCase().includes(kk)) score += 2;
          if ((s.section || '').toLowerCase().includes(kk)) score += 1;
        }
        if (score > bestScore) { bestScore = score; bestSubject = c.subject; }
      }
      if (bestSubject) { subject = bestSubject; shots = (sector.shotLists || {})[bestSubject]; }
      else if (s.function === 'hero-video' && profile.sector) {
        // fallback sectoriel pour le hero vidéo (extérieur de l établissement)
        const heroSubject = (sector.shotLists && (sector.shotLists['exterieur-facade'] ? 'exterieur-facade' : Object.keys(sector.shotLists)[0])) || null;
        if (heroSubject) { subject = 'hero-' + heroSubject; shots = sector.shotLists[heroSubject]; }
      }
      const ratio = s.naturalWidth && s.naturalHeight ? (s.naturalWidth / s.naturalHeight).toFixed(2) : (s.rect && s.rect.h ? (s.rect.w / s.rect.h).toFixed(2) : null);
      const asset = {
        id: s.id, type: s.type, page: page.url, pageTitle: page.pageTitle, section: s.section || '',
        function: s.function || classifyFunction(s).function, priority: s.priority || classifyFunction(s).priority,
        srcReference: srcKey, alt: s.alt || null,
        dimensions: s.naturalWidth ? { width: s.naturalWidth, height: s.naturalHeight } : (s.rect ? { width: s.rect.w, height: s.rect.h } : null),
        aspectRatio: ratio,
        responsive: s.mobileSrcSame === false ? { differentMobile: true, mobileSrc: s.mobileSrc } : { differentMobile: false },
        subject: subject || 'subject-unknown (classifier sans correspondance — besoins à préciser avec l\'entreprise)',
        shots: shots || null,
        status: s.type === 'video' && !s.src && !s.poster ? 'missing' : 'to-produce',
        validation: null,
      };
      assets.push(asset);
      if (srcKey) reuseAssets[srcKey] = { assetId: s.id, usedOn: [{ page: page.url, section: s.section || '', slotId: s.id }] };
    }
  }

  // storyboards vidéo (si des slots vidéo existent)
  const videoSlots = assets.filter((a) => a.type === 'video');
  const storyboards = videoSlots.map((v, i) => {
    const tpl = (sector.videoTemplates || [])[i % Math.max(1, (sector.videoTemplates || []).length)];
    return {
      assetId: v.id, destination: { page: v.page, section: v.section }, template: tpl || null,
      status: 'à filmer — guide de production dérivé du template secteur ' + (profile.sector || ''),
      format: tpl ? tpl.format || '16:9' : '16:9',
      scenes: tpl ? tpl.scenes : ['scènes à définir avec l\'entreprise'],
      camera: tpl ? tpl.camera || null : null,
      lighting: tpl ? tpl.lighting || null : null,
      avoid: tpl ? tpl.avoid || null : null,
    };
  });

  // quantités exactes (dérivées, jamais arbitraires)
  const quantities = {
    totalSlots: slots.totalSlots,
    uniqueAssets: assets.length,
    reusedSlots: Object.values(reuseAssets).reduce((n, r) => n + r.usedOn.length - 1, 0),
    reuseNote: 'les emplacements partageant le même fichier source sont regroupés — une seule production couvre plusieurs sections',
    byPriority: {
      must: assets.filter((a) => a.priority === 'must').length,
      should: assets.filter((a) => a.priority === 'should').length,
    },
    photos: assets.filter((a) => a.type === 'img' || a.type === 'background').length,
    videos: videoSlots.length,
    mobileSpecific: assets.filter((a) => a.responsive && a.responsive.differentMobile).length,
    missingOnCrawl: assets.filter((a) => a.status === 'missing').length,
  };

  const brief = {
    schema: 'mrb-asset-brief-v1', project: path.resolve(args.project),
    profile: { projectType: profile.projectType, sector: profile.sector, name: profile.name, questionnaire: profile.commercialQuestionnaire },
    generatedAt: new Date().toISOString(),
    assets, storyboards, quantities,
    sectorNote: sector.note || null,
  };
  saveJson(projectFile(args.project, 'asset-brief.json'), brief);
  console.log(`brief : ${assets.length} assets uniques (${quantities.photos} photos, ${quantities.videos} vidéos, ${quantities.reusedSlots} emplacements réutilisés) — asset-brief.json`);
  return 0;
}

// ── validate ──
/** Normalise un import (PNG/JPEG/WebP) en PNG analysable via ffmpeg. */
function normalizeToPng(file, outPng) {
  const sig = fs.readFileSync(file).slice(0, 8);
  if (sig.readUInt32BE(0) === 0x89504e47) { fs.copyFileSync(file, outPng); return 'png-direct'; }
  try {
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', file, outPng], { timeout: 60000 });
    return 'ffmpeg-normalized';
  } catch (e) { throw new Error(`format non analysable (ni PNG ni convertissable) : ${e.message.slice(0, 90)}`); }
}

function analyzeImport(pngPath) {
  const img = png.decode(fs.readFileSync(pngPath));
  // luminosité moyenne
  let lum = 0, n = 0;
  for (let y = 0; y < img.height; y += 4) for (let x = 0; x < img.width; x += 4) {
    const i = (y * img.width + x) * img.channels;
    lum += 0.2126 * img.data[i] + 0.7152 * img.data[i + 1] + 0.0722 * img.data[i + 2]; n++;
  }
  lum = Math.round(lum / n);
  // netteté : variance des différences horizontales (proxy Laplacien — estimation)
  let sharpAcc = 0, sn = 0;
  for (let y = 1; y < img.height; y += 4) for (let x = 1; x < img.width; x += 4) {
    const i = (y * img.width + x) * img.channels;
    const prev = img.data[i - img.channels];
    sharpAcc += Math.abs(img.data[i] - prev); sn++;
  }
  const sharpMean = sharpAcc / Math.max(1, sn);
  const sharpness = sharpMean < 4 ? 'trop flou (variance de contour quasi nulle)' : sharpMean < 10 ? 'netteté faible' : 'netteté acceptable';
  const dominant = png.dominantColors(img, { x: 0, y: Math.round(img.height * 0.1), w: img.width, h: Math.round(img.height * 0.8) }, 12, 5);
  return { width: img.width, height: img.height, brightness: lum, brightnessVerdict: lum < 60 ? 'trop sombre' : lum > 210 ? 'trop clair / surexposé' : 'exposition acceptable', sharpness, sharpMean: Number(sharpMean.toFixed(1)), dominantColorsMeasured: dominant };
}

function cmdValidate(args) {
  const dir = path.resolve(args.project);
  const brief = JSON.parse(fs.readFileSync(projectFile(args.project, 'asset-brief.json'), 'utf8'));
  const asset = brief.assets.find((a) => a.id === args.asset);
  if (!asset) throw new Error(`asset inconnu : ${args.asset}`);
  if (!args.file || !fs.existsSync(args.file)) throw new Error('--file requis (fichier importé à valider)');
  const normPng = path.join(dir, 'imports', path.basename(args.file).replace(/\.[^.]+$/, '') + '.png');
  fs.mkdirSync(path.dirname(normPng), { recursive: true });
  const how = normalizeToPng(path.resolve(args.file), normPng);
  const a = analyzeImport(normPng);

  // dimensions vs slot
  const d = asset.dimensions || {};
  const dimOk = d.width ? Math.abs(a.width - d.width) / d.width < 0.35 : null;
  const ratioImport = a.width / a.height;
  const ratioOk = asset.aspectRatio ? Math.abs(ratioImport - parseFloat(asset.aspectRatio)) < 0.25 : null;

  // correspondance de sujet : distance palette import ↔ palette de la zone du slot sur la capture de référence
  // (méthode : les dominantes du slot ont été mesurées par le crawl via screenshots de page ; approximation honnête :
  //  comparer aux dominantes du slot si enregistrées, sinon utiliser la palette générale de la page capturée)
  const slotsFile = projectFile(args.project, 'media-slots.json');
  const slots = fs.existsSync(slotsFile) ? JSON.parse(fs.readFileSync(slotsFile, 'utf8')) : null;
  let subjectCheck = { status: 'not-verifiable', reason: 'palette du slot non enregistrée lors du crawl (relance analyze avec --slots-palette)' };
  if (slots) {
    const mergedPalettes = {};
    for (const pg of slots.pages || []) Object.assign(mergedPalettes, pg.slotPalettes || {});
    if (!mergedPalettes[asset.id]) {
      subjectCheck = { status: 'not-verifiable', reason: 'palette du slot non enregistrée pour ce slot' };
    } else {
    const ref = mergedPalettes[asset.id].dominant.map((c) => c.hex);
    const imp = a.dominantColorsMeasured.map((c) => c.hex);
    const dist = (h1, h2) => Math.abs(parseInt(h1.slice(1, 3), 16) - parseInt(h2.slice(1, 3), 16)) + Math.abs(parseInt(h1.slice(3, 5), 16) - parseInt(h2.slice(3, 5), 16)) + Math.abs(parseInt(h1.slice(5, 7), 16) - parseInt(h2.slice(5, 7), 16));
    const minDist = Math.min(...imp.map((h) => Math.min(...ref.map((r) => dist(h, r)))));
    subjectCheck = minDist < 110 ? { status: 'palette-coherent', minDist } : { status: 'possible-wrong-subject', minDist, reason: 'palette de l import éloignée de la palette du slot — vérifier le sujet (ex: photo de piscine à la place du lit)' };
    }
  }

  const verdicts = {
    dimensions: dimOk === null ? 'unknown' : dimOk ? 'ok' : 'mismatch',
    aspectRatio: ratioOk === null ? 'unknown' : ratioOk ? 'ok' : 'mismatch',
    resolution: a.width >= 1200 ? 'ok' : 'basse résolution',
    brightness: a.brightnessVerdict,
    sharpness: a.sharpness,
    subjectPalette: subjectCheck.status,
  };
  const hardFail = verdicts.brightness === 'trop sombre' || verdicts.sharpness.startsWith('trop flou') || verdicts.subjectPalette === 'possible-wrong-subject';
  const validation = { assetId: args.asset, file: path.resolve(args.file), fileSha256: sha256(args.file), normalizedPng: normPng, normalizeHow: how, verdicts, recommendation: hardFail
    ? 'nouvelle prise de vue recommandée : ' + [verdicts.brightness === 'trop sombre' ? 'rapprocher la lumière ou utiliser un flash doux' : null, verdicts.sharpness.startsWith('trop flou') ? 'stabiliser l appareil' : null, verdicts.subjectPalette === 'possible-wrong-subject' ? 're-vérifier que le sujet correspond à : ' + (asset.subject || '?') : null].filter(Boolean).join(' ; ')
    : 'acceptable — revue humaine recommandée avant statut validé' };
  asset.validation = validation;
  asset.status = hardFail ? 'à re-produire' : 'à vérifier';
  saveJson(projectFile(args.project, 'asset-brief.json'), brief);
  console.log(JSON.stringify(validation, null, 2));
  return hardFail ? 1 : 0;
}

// ── status ──
function cmdStatus(args) {
  const brief = JSON.parse(fs.readFileSync(projectFile(args.project, 'asset-brief.json'), 'utf8'));
  if (args.set) {
    const [id, st] = args.set.split('=');
    const allowed = ['À produire', 'À importer', 'Importé', 'À vérifier', 'Validé', 'Non disponible'];
    if (!allowed.includes(st)) throw new Error(`statut invalide (${allowed.join(', ')})`);
    const a = brief.assets.find((x) => x.id === id);
    if (!a) throw new Error(`asset inconnu : ${id}`);
    a.status = st;
    saveJson(projectFile(args.project, 'asset-brief.json'), brief);
    console.log(`${id} → ${st}`);
    return 0;
  }
  const counts = {};
  const LEGIT = ['PASS', 'to-produce', 'À produire', 'À importer', 'Importé', 'À vérifier', 'Validé', 'Non disponible', 'missing', 'à re-produire', 'DYNAMIC'];
  for (const a of brief.assets) counts[a.status] = (counts[a.status] || 0) + 1;
  const progress = brief.assets.length ? Math.round(((counts['Validé'] || 0) / brief.assets.length) * 100) : 0;
  console.log(JSON.stringify({ total: brief.assets.length, counts, validatedProgressPct: progress }, null, 2));
  return 0;
}

// ── report ──
function cmdReport(args) {
  const brief = JSON.parse(fs.readFileSync(projectFile(args.project, 'asset-brief.json'), 'utf8'));
  const q = brief.quantities;
  const L = [];
  L.push(`# Plan de production photographique & vidéo — ${brief.profile.name || brief.project}`, '',
    `Généré ${brief.generatedAt} · secteur : ${brief.profile.sector || 'générique'} · projet : ${brief.profile.projectType}`,
    `**Quantités dérivées des emplacements réels du site** — jamais arbitraires.`, '',
    `## Quantités exactes`, '', `- Emplacements médias détectés : **${q.totalSlots}**`,
    `- Assets uniques à produire : **${q.uniqueAssets}** (emplacements réutilisés regroupés : ${q.reusedSlots})`,
    `- Photos : **${q.photos}** · Vidéos : **${q.videos}**`,
    `- Obligatoires (must) : **${q.byPriority.must}** · Optionnelles (should) : **${q.byPriority.should}**`,
    `- Formats mobile spécifiques : **${q.mobileSpecific}**`, '');
  const byPage = {};
  for (const a of brief.assets) (byPage[a.pageTitle || a.page] = byPage[a.pageTitle || a.page] || []).push(a);
  for (const [page, list] of Object.entries(byPage)) {
    L.push(`## ${page}`, '');
    for (const a of list) {
      L.push(`### ${a.id} — ${a.function} (${a.priority})`, '',
        `- **Destination** : ${a.page} → section « ${(a.section || '').slice(0, 50)} »`,
        `- **Sujet réel à photographier** : ${a.subject}`,
        a.dimensions ? `- **Dimensions demandées** : ${a.dimensions.width}x${a.dimensions.height} (ratio ${a.aspectRatio})` : '- **Dimensions** : à mesurer sur l élément',
        `- **Responsive** : ${a.responsive.differentMobile ? 'image mobile DIFFÉRENTE requise (' + a.responsive.mobileSrc + ')' : 'même image mobile et desktop'}`,
        a.shots ? `- **Prises de vue détaillées** :` + a.shots.map((s) => `\n  - [${s.id}] ${s.name} — ${s.framing || ''} (${s.priority})${s.notes ? ' — ' + s.notes : ''}`).join('') : '',
        `- **Statut** : ${a.status}`, '');
    }
  }
  if (brief.storyboards.length) {
    L.push(`## Storyboards vidéo`, '');
    for (const sb of brief.storyboards) {
      L.push(`### ${sb.assetId} — ${sb.template ? sb.template.name : ''}`, '',
        `- Destination : ${sb.destination.page} → ${sb.destination.section}`,
        `- Durée : ${sb.template ? sb.template.durationSec : 'à définir'} · Format : ${sb.format}`,
        sb.scenes ? `- Scènes (dans l ordre) :` + sb.scenes.map((s, i) => `\n  ${i + 1}. ${s}`).join('') : '',
        sb.camera ? `- Caméra : ${sb.camera}` : '',
        sb.lighting ? `- Lumière : ${sb.lighting}` : '',
        sb.avoid ? `- À éviter : ${sb.avoid.join(', ')}` : '', '');
    }
  }
  L.push(`## Limites honnêtes`, '', '- Éclairage et composition : estimations visuelles, pas des mesures.', '- La correspondance de sujet par palette est indicative (ex : détecte une piscine à la place d un lit) — revue humaine requise.', '- Les références visuelles illustratives ne sont pas des photos de l entreprise.', '');
  const f = saveJson(projectFile(args.project, 'production-plan.md'), L.join('\n'));
  console.log(`production-plan.md écrit : ${f}`);
  return 0;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const [cmd] = args._ || [];
  try {
    if (cmd === 'init') return cmdInit(args);
    if (cmd === 'brief') return cmdBrief(args);
    if (cmd === 'validate') return cmdValidate(args);
    if (cmd === 'status') return cmdStatus(args);
    if (cmd === 'report') return cmdReport(args);
    console.log('Usage: node scripts/asset-brief.mjs <init|brief|validate|status|report> [--project <dir>] ...');
    return 0;
  } catch (e) {
    console.error(`asset-brief: ${e.message}`);
    return 1;
  }
}
import { pathToFileURL } from 'node:url';
const isMain = import.meta.url === pathToFileURL(process.argv[1] || '').href;
if (isMain) process.exit(await main());

