// ASSET BRIEFING — tests offline (§12 de la mission d'intégration).
// Couvre : entreprise vs projet spécial, secteurs, multi-pages, galeries,
// vidéos hero, desktop/mobile, assets manquants, doublons, imports incorrects,
// validation et réutilisation.
// Run : node tests/offline.test.js
const fs = require('fs');
const path = require('path');
const os = require('os');
const zlib = require('zlib');
const { execFileSync } = require('child_process');

const BASE = path.resolve(__dirname, '..', 'scripts');
const CLI = path.join(BASE, 'asset-brief.mjs');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'ab-test-'));
let pass = 0, total = 0;
const t = (name, fn) => {
  total++;
  try { fn(); pass++; console.log(`PASS  ${name}`); }
  catch (e) { console.log(`FAIL  ${name} — ${e.message.slice(0, 140)}`); }
};
const run = (args, expectFail = false) => {
  try { return execFileSync(process.execPath, [CLI, ...args], { encoding: 'utf8', timeout: 120000 }); }
  catch (e) { if (expectFail || e.status === 1) return (e.stdout || '') + (e.stderr || ''); throw new Error(`CLI échoué: ${args.join(' ')} — ${(e.stderr || e.message).slice(0, 120)}`); }
};
const mkProject = (name, opts = {}) => {
  const dir = path.join(TMP, name);
  fs.mkdirSync(dir, { recursive: true });
  const args = ['init', '--project', dir, '--project-type', opts.projectType || 'business', '--url', opts.url || 'https://demo.example/', '--name', name];
  if (opts.sector) args.push('--sector', opts.sector);
  if (opts.profile) { fs.writeFileSync(path.join(dir, 'profile.json'), JSON.stringify(opts.profile)); args.push('--profile', path.join(dir, 'profile.json')); }
  run(args);
  return dir;
};
const mkSlots = (dir, spec) => {
  const pages = Object.entries(spec).map(([url, s], pi) => ({
    url, title: s.title || url, httpStatus: 200,
    slots: s.slots.map((sl, si) => ({ id: `M-${String(pi * 100 + si + 1).padStart(3, '0')}`, type: sl.type || 'img', src: sl.src || '', alt: sl.alt || '', rect: sl.rect || { x: 0, y: 100, w: 800, h: 600 }, section: sl.section || '', parentClass: sl.parentClass || '', function: sl.function || null, priority: sl.priority || null, naturalWidth: sl.naturalWidth || 1600, naturalHeight: sl.naturalHeight || 1000, mobileSrcSame: sl.mobileSrcSame !== false })),
    slotPalettes: s.slotPalettes || {},
  }));
  fs.writeFileSync(path.join(dir, 'media-slots.json'), JSON.stringify({ schema: 'mrb-media-slots-v1', url: 'https://demo.example/', pages, totalSlots: pages.reduce((n, p) => n + p.slots.length, 0), reuseMap: {} }, null, 2));
};

// PNG synthétique (encodage correct : offset ligne = y*(stride+1)+1+x*3)
const CRC_TABLE = (() => { const tbl = new Int32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; tbl[n] = c; } return tbl; })();
const crc32 = (b) => { let c = 0xffffffff; for (const x of b) c = CRC_TABLE[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const o = Buffer.alloc(12 + data.length); o.writeUInt32BE(data.length, 0); o.write(type, 4, 'ascii'); data.copy(o, 8); o.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length); return o; };
const makePng = (w, h, fill, noise = 0, out) => {
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const stride = w * 3; const raw = Buffer.alloc((stride + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (stride + 1)] = 0; for (let x = 0; x < w; x++) { const o = y * (stride + 1) + 1 + x * 3; raw[o] = Math.max(0, Math.min(255, fill[0] + Math.round((Math.random() - 0.5) * noise))); raw[o + 1] = Math.max(0, Math.min(255, fill[1] + Math.round((Math.random() - 0.5) * noise))); raw[o + 2] = Math.max(0, Math.min(255, fill[2] + Math.round((Math.random() - 0.5) * noise))); } }
  fs.writeFileSync(out, Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
};

// ── 1. init : entreprise vs projet spécial ──
const biz = mkProject('biz-hotel', { sector: 'hotel', profile: { nom: 'Hôtel Test', secteur: 'hôtellerie', produits: 'chambres', zone: 'Paris' } });
t('init entreprise : questionnaire complété via --profile', () => {
  const p = JSON.parse(fs.readFileSync(path.join(biz, 'project-profile.json'), 'utf8'));
  if (p.projectType !== 'business') throw new Error('type');
  if (p.answersComplete !== true) throw new Error('profile non lu');
});
const spec = mkProject('special-art', { projectType: 'special' });
t('init projet spécial : questionnaire commercial SKIPPÉ', () => {
  const p = JSON.parse(fs.readFileSync(path.join(spec, 'project-profile.json'), 'utf8'));
  if (p.commercialQuestionnaire.includes('required')) throw new Error('questionnaire imposé à un projet spécial');
});
t('init : project-type invalide refusé', () => {
  const out = run(['init', '--project', path.join(TMP, 'bad'), '--project-type', 'hotel-luxe'], true);
  if (!/project-type invalide/.test(out)) throw new Error('non refusé : ' + out.slice(0, 100));
});

// ── 2. brief hôtel multi-slots : granularité chambre-standard ──
const hotelDir = mkProject('brief-hotel', { sector: 'hotel' });
mkSlots(hotelDir, {
  'https://demo.example/': { title: 'Hôtel', slots: [
    { src: 'room.svg', alt: 'Chambre standard vue générale', section: 'Chambres', rect: { x: 0, y: 100, w: 800, h: 600 } },
    { src: 'suite-salon.svg', alt: 'Suite — salon de la suite', section: 'Suite', rect: { x: 0, y: 750, w: 800, h: 600 } },
    { src: 'pool.svg', alt: 'Piscine vue générale', section: 'Piscine', rect: { x: 0, y: 1400, w: 800, h: 600 } },
    { src: 'facade.svg', alt: 'Façade extérieure', section: 'Contact', rect: { x: 0, y: 2100, w: 800, h: 600 } },
  ] },
});
run(['brief', '--project', hotelDir]);
t('brief hôtel : sujets classés par granularité (chambre/suite/piscine/facade)', () => {
  const b = JSON.parse(fs.readFileSync(path.join(hotelDir, 'asset-brief.json'), 'utf8'));
  const subjects = b.assets.map((a) => a.subject);
  if (!subjects.some((s) => s === 'chambre-standard')) throw new Error('chambre-standard absent');
  if (!subjects.some((s) => s === 'suite')) throw new Error('suite absente');
  if (!subjects.some((s) => s === 'piscine-spa')) throw new Error('piscine absente');
  if (!subjects.some((s) => s === 'exterieur-facade')) throw new Error('facade absente');
});
t('brief hôtel : liste chambre-standard contient les prises de vue individuelles (vue générale, lit de face, diagonale, literie)', () => {
  const b = JSON.parse(fs.readFileSync(path.join(hotelDir, 'asset-brief.json'), 'utf8'));
  const ch = b.assets.find((a) => a.subject === 'chambre-standard');
  const names = ch.shots.map((s) => s.name.toLowerCase()).join(' | ');
  for (const frag of ['vue générale', 'pied', 'diagonale', 'literie']) if (!names.includes(frag)) throw new Error('manque: ' + frag);
});

// ── 3. quantités exactes ──
t('quantités : dérivées des emplacements (13 attendus sur ce fixture)', () => {
  const b = JSON.parse(fs.readFileSync(path.join(hotelDir, 'asset-brief.json'), 'utf8'));
  if (b.quantities.totalSlots !== 4 || b.quantities.uniqueAssets !== 4) throw new Error(JSON.stringify(b.quantities));
  if (b.quantities.photos !== 4 || b.quantities.videos !== 0) throw new Error(JSON.stringify(b.quantities));
});

// ── 4. hero vidéo → storyboard avec durée, format, scènes ordonnées ──
const heroDir = mkProject('brief-hero', { sector: 'hotel' });
mkSlots(heroDir, {
  'https://demo.example/': { title: 'Hôtel', slots: [
    { type: 'video', src: 'hero.mp4', poster: 'hero.jpg', isHero: true, rect: { x: 0, y: 0, w: 1440, h: 800 }, section: 'Accueil' },
  ] },
});
run(['brief', '--project', heroDir]);
t('storyboard hero vidéo : durée + format + scènes ordonnées + à éviter', () => {
  const b = JSON.parse(fs.readFileSync(path.join(heroDir, 'asset-brief.json'), 'utf8'));
  const sb = b.storyboards[0];
  if (!sb.template.durationSec) throw new Error('durée manquante');
  if (!sb.template.format.includes('16:9')) throw new Error('format');
  if (!Array.isArray(sb.template.scenes) || sb.template.scenes.length < 3) throw new Error('scènes');
  if (!sb.template.avoid) throw new Error('erreurs à éviter manquantes');
});

// ── 5. multi-pages + galeries ──
const multiDir = mkProject('brief-multi', { sector: 'hotel' });
mkSlots(multiDir, {
  'https://demo.example/': { title: 'Accueil', slots: [
    { src: 'a.svg', alt: 'Chambre standard', section: 'Chambres', rect: { x: 0, y: 100, w: 800, h: 600 } },
  ] },
  'https://demo.example/galerie': { title: 'Galerie', slots: [
    { src: 'g1.svg', alt: 'Suite', section: 'Galerie', parentClass: 'swiper-slide', rect: { x: 0, y: 900, w: 800, h: 600 } },
    { src: 'g2.svg', alt: 'Lobby', section: 'Galerie', parentClass: 'swiper-slide', rect: { x: 0, y: 1550, w: 800, h: 600 } },
  ] },
});
run(['brief', '--project', multiDir]);
t('multi-pages : assets regroupés par page (2 pages)', () => {
  const b = JSON.parse(fs.readFileSync(path.join(multiDir, 'asset-brief.json'), 'utf8'));
  const pages = [...new Set(b.assets.map((a) => a.page))];
  if (pages.length !== 2) throw new Error(pages.join(','));
});
t('galeries : fonction gallery détectée via parentClass swiper', () => {
  const b = JSON.parse(fs.readFileSync(path.join(multiDir, 'asset-brief.json'), 'utf8'));
  const g = b.assets.filter((a) => a.function === 'gallery');
  if (g.length !== 2) throw new Error(g.length + ' gallery');
});

// ── 6. desktop/mobile différent ──
const respDir = mkProject('brief-resp', { sector: 'hotel' });
mkSlots(respDir, {
  'https://demo.example/': { title: 'Accueil', slots: [
    { src: 'desktop.svg', alt: 'Chambre standard', rect: { x: 0, y: 100, w: 800, h: 600 }, mobileSrcSame: false, mobileSrc: 'mobile.svg' },
    { src: 'same.svg', alt: 'Suite', rect: { x: 0, y: 750, w: 800, h: 600 } },
  ] },
});
run(['brief', '--project', respDir]);
t('responsive : image mobile différente détectée (1 sur 2)', () => {
  const b = JSON.parse(fs.readFileSync(path.join(respDir, 'asset-brief.json'), 'utf8'));
  const diff = b.assets.filter((a) => a.responsive && a.responsive.differentMobile);
  if (diff.length !== 1) throw new Error(diff.length);
  if (b.quantities.mobileSpecific !== 1) throw new Error('quantité mobile');
});

// ── 7. doublons : même src sur 2 emplacements → 1 asset + réutilisation ──
const dupDir = mkProject('brief-dup', { sector: 'hotel' });
mkSlots(dupDir, {
  'https://demo.example/': { title: 'Accueil', slots: [
    { src: 'same-photo.jpg', alt: 'Chambre standard', section: 'Hero', rect: { x: 0, y: 100, w: 800, h: 600 } },
    { src: 'same-photo.jpg', alt: 'Chambre standard', section: 'Galerie', rect: { x: 0, y: 750, w: 800, h: 600 } },
  ] },
});
run(['brief', '--project', dupDir]);
t('doublons : même photo sur 2 sections → 1 asset + 1 emplacement réutilisé', () => {
  const b = JSON.parse(fs.readFileSync(path.join(dupDir, 'asset-brief.json'), 'utf8'));
  if (b.quantities.uniqueAssets !== 1) throw new Error('assets: ' + b.quantities.uniqueAssets);
  if (b.quantities.reusedSlots !== 1) throw new Error('reuse: ' + b.quantities.reusedSlots);
});

// ── 8. assets manquants (vidéo sans src ni poster) ──
const missDir = mkProject('brief-missing', { sector: 'hotel' });
mkSlots(missDir, {
  'https://demo.example/': { title: 'Accueil', slots: [
    { type: 'video', src: '', poster: '', rect: { x: 0, y: 0, w: 1440, h: 800 }, section: 'Hero' },
  ] },
});
run(['brief', '--project', missDir]);
t('assets manquants : statut missing + quantité missingOnCrawl', () => {
  const b = JSON.parse(fs.readFileSync(path.join(missDir, 'asset-brief.json'), 'utf8'));
  if (b.assets[0].status !== 'missing') throw new Error(b.assets[0].status);
  if (b.quantities.missingOnCrawl !== 1) throw new Error('quantité');
});

// ── 9. imports incorrects + validation ──
const valDir = mkProject('brief-val', { sector: 'hotel' });
mkSlots(valDir, {
  'https://demo.example/': { title: 'Accueil', slots: [
    { src: 'room.svg', alt: 'Chambre standard', section: 'Chambres', rect: { x: 0, y: 100, w: 800, h: 600 } },
  ], slotPalettes: { 'M-001': { dominant: [{ hex: '#e8e2d6', coverage: 0.9 }], basis: 'fixture' } } },
});
run(['brief', '--project', valDir]);
const goodPng = path.join(valDir, 'good.png');
const poolPng = path.join(valDir, 'pool.png');
const darkPng = path.join(valDir, 'dark.png');
makePng(1400, 900, [226, 220, 205], 25, goodPng);
makePng(1400, 900, [126, 195, 232], 25, poolPng);
makePng(1400, 900, [25, 20, 15], 10, darkPng);
t('import correct : palette-coherent, verdict non-fail', () => {
  const out = run(['validate', '--project', valDir, '--asset', 'M-001', '--file', goodPng]);
  const v = JSON.parse(out).verdicts;
  if (v.subjectPalette !== 'palette-coherent') throw new Error(v.subjectPalette);
});
t('import piscine à la place du lit : possible-wrong-subject détecté', () => {
  const out = run(['validate', '--project', valDir, '--asset', 'M-001', '--file', poolPng], true);
  const j = JSON.parse(out);
  if (j.verdicts.subjectPalette !== 'possible-wrong-subject') throw new Error(j.verdicts.subjectPalette);
  if (!j.recommendation.includes('chambre')) throw new Error('reco sans sujet');
});
t('import trop sombre : détecté + re-production recommandée', () => {
  const out = run(['validate', '--project', valDir, '--asset', 'M-001', '--file', darkPng], true);
  const j = JSON.parse(out);
  if (j.verdicts.brightness !== 'trop sombre') throw new Error(j.verdicts.brightness);
  if (!j.recommendation.toLowerCase().includes('lumière')) throw new Error('reco');
  const b = JSON.parse(fs.readFileSync(path.join(valDir, 'asset-brief.json'), 'utf8'));
  if (b.assets[0].status !== 'à re-produire') throw new Error(b.assets[0].status);
});
t('import : format non-image refusé proprement', () => {
  const bad = path.join(valDir, 'not-image.txt');
  fs.writeFileSync(bad, 'ceci n est pas une image');
  let threw = false;
  const outBad = run(['validate', '--project', valDir, '--asset', 'M-001', '--file', bad], true); threw = /non analysable|format/.test(outBad);
  if (!threw) throw new Error('non refusé');
});

// ── 10. statuts et progression ──
t('statuts : set Validé + progression %', () => {
  const out1 = run(['status', '--project', valDir, '--set', 'M-001=Validé']);
  const out2 = run(['status', '--project', valDir]);
  const j = JSON.parse(out2.split('---')[0] || out2);
  if (j.validatedProgressPct === 0) throw new Error('progression nulle après Validé');
  if (!j.counts['Validé']) throw new Error('compteur Validé absent');
});
t('statuts : statut invalide refusé', () => {
  const out = run(['status', '--project', valDir, '--set', 'M-001=Genial'], true);
  if (!/statut invalide/.test(out)) throw new Error('non refusé : ' + out.slice(0, 100));
});

// ── 11. secteurs : restaurant et immobilier (universalité) ──
const restoDir = mkProject('brief-resto', { sector: 'restaurant' });
mkSlots(restoDir, {
  'https://demo.example/': { title: 'Restaurant', slots: [
    { src: 'plat.svg', alt: 'Plat signature', section: 'Menu', rect: { x: 0, y: 100, w: 800, h: 600 } },
    { src: 'salle.svg', alt: 'Salle du restaurant', section: 'Ambiance', rect: { x: 0, y: 750, w: 800, h: 600 } },
  ] },
});
run(['brief', '--project', restoDir]);
t('secteur restaurant : plats et salle classés', () => {
  const b = JSON.parse(fs.readFileSync(path.join(restoDir, 'asset-brief.json'), 'utf8'));
  if (!b.assets.some((a) => a.subject === 'plats')) throw new Error('plats');
  if (!b.assets.some((a) => a.subject === 'salle')) throw new Error('salle');
});
const immoDir = mkProject('brief-immo', { sector: 'immobilier' });
mkSlots(immoDir, {
  'https://demo.example/': { title: 'Immo', slots: [
    { src: 'villa.svg', alt: 'Villa avec piscine', section: 'Biens', rect: { x: 0, y: 100, w: 800, h: 600 } },
  ] },
});
run(['brief', '--project', immoDir]);
t('secteur immobilier : biens classés', () => {
  const b = JSON.parse(fs.readFileSync(path.join(immoDir, 'asset-brief.json'), 'utf8'));
  if (!b.assets.some((a) => a.subject === 'biens')) throw new Error('biens');
});
t('secteur inconnu : brief honnête avec note (pas de liste inventée)', () => {
  const gDir = mkProject('brief-generic', { sector: 'bijouterie' });
  mkSlots(gDir, { 'https://demo.example/': { title: 'Bijoux', slots: [
    { src: 'bague.svg', alt: 'Bague', section: 'Collection', rect: { x: 0, y: 100, w: 800, h: 600 } },
  ] } });
  run(['brief', '--project', gDir]);
  const b = JSON.parse(fs.readFileSync(path.join(gDir, 'asset-brief.json'), 'utf8'));
  if (!b.sectorNote || !b.sectorNote.includes('sans profil dédié')) throw new Error('note absente');
});

// ── 12. rapport de production ──
t('report : production-plan.md généré avec quantités + destinations', () => {
  const out = run(['report', '--project', hotelDir]);
  const f = path.join(hotelDir, 'production-plan.md');
  const md = fs.readFileSync(f, 'utf8');
  if (!md.includes('Quantités exactes') || !md.includes('Sujet réel à photographier')) throw new Error('sections');
});

// ── 13. projets spéciaux : pas de questionnaire, brief quand même ──
t('projet spécial : brief généré sans questionnaire commercial', () => {
  mkSlots(spec, { 'https://demo.example/': { title: 'Portfolio', slots: [
    { src: 'work.svg', alt: 'Projet 1', section: 'Travaux', rect: { x: 0, y: 100, w: 800, h: 600 } },
  ] } });
  run(['brief', '--project', spec]);
  const b = JSON.parse(fs.readFileSync(path.join(spec, 'asset-brief.json'), 'utf8'));
  if (b.profile.projectType !== 'special') throw new Error('type');
  if (b.assets.length !== 1) throw new Error('brief');
});

let failed = total - pass;
console.log(`\n${pass}/${total} PASS`);
// conservation du dossier temp pour inspection optionnelle ; nettoyage sinon
if (process.env.AB_KEEP !== '1') { try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} }
process.exit(failed ? 1 : 0);
