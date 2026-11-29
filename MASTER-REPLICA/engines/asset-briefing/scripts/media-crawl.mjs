#!/usr/bin/env node
// MEDIA CRAWL — analyse le site de référence et inventorie CHAQUE emplacement
// média (img, video, background) par page et par section, desktop + mobile.
// Respecte robots.txt et les limites. Ne modifie jamais la cible.
//
// Usage : node scripts/media-crawl.mjs analyze --url <url> --project <p> [--max-pages 6] [--max-slots 80]

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
const require_ = createRequire(import.meta.url);
import { fileURLToPath } from 'node:url';
const png = require_(path.join(path.dirname(fileURLToPath(import.meta.url)), 'png-cjs.cjs'));
const SLEEP = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (m) => process.stdout.write(`[media-crawl] ${m}\n`);

function resolvePlaywright() {
  const candidates = [
    process.env.REPLICA_WS && path.join(process.env.REPLICA_WS, 'node_modules', 'playwright'),
    path.join(os.homedir(), '.cache', 'replicate-web-ui', 'node_modules', 'playwright'),
  ].filter(Boolean);
  for (const p of candidates) if (fs.existsSync(p)) return require_(p);
  throw new Error('Playwright introuvable — workspace machine requis (voir moteurs existants)');
}

function parseArgs(argv) {
  const a = { maxPages: 6, maxSlots: 80 };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--url') a.url = argv[++i];
    else if (k === '--project') a.project = argv[++i];
    else if (k === '--max-pages') a.maxPages = +argv[++i];
    else if (k === '--max-slots') a.maxSlots = +argv[++i];
    else if (k === '--out') a.out = argv[++i];
    else a._ = (a._ || []).concat(k);
  }
  return a;
}

async function robotsAllows(url) {
  try {
    const origin = new URL(url).origin;
    const res = await fetch(origin + '/robots.txt', { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    const text = await res.text();
    let inStar = false;
    const pathOf = new URL(url).pathname;
    for (const line of text.split(/\r?\n/)) {
      const clean = line.split('#')[0].trim();
      if (/^user-agent:/i.test(clean)) inStar = clean.split(':')[1].trim() === '*';
      else if (inStar && /^disallow:/i.test(clean)) {
        const rule = clean.split(':')[1].trim();
        if (rule === '/' || (rule && pathOf.startsWith(rule))) return `Disallow: ${rule}`;
      }
    }
    return null;
  } catch (_) { return null; }
}

function classifySlot(slot, idx, pageCtx) {
  // fonction déduite de la position + contexte (estimation déclarée)
  if (slot.type === 'video' && slot.isHero) return { function: 'hero-video', priority: 'must' };
  if (slot.type === 'img' && slot.rect && slot.rect.h > 480 && slot.rect.y < 600) return { function: 'hero-image', priority: 'must' };
  if (/gallery|slider|carousel|swiper/i.test(slot.parentClass || '')) return { function: 'gallery', priority: 'must' };
  if (/product|produit|item/i.test(slot.alt + slot.parentClass)) return { function: 'product', priority: 'must' };
  if (/logo|icon/i.test(slot.src + slot.alt)) return { function: 'icon-logo', priority: 'should' };
  if (/background|bg|cover/i.test(slot.src)) return { function: 'background', priority: 'should' };
  return { function: 'content', priority: 'should' };
}

export async function crawl(args) {
  const playwright = resolvePlaywright();
  const dir = path.resolve(args.project);
  fs.mkdirSync(dir, { recursive: true });

  const robots = await robotsAllows(args.url);
  if (robots) throw new Error(`robots.txt interdit l'exploration : ${robots} — jamais contourné`);

  const browser = await playwright.chromium.launch();
  const pagesOut = [];
  const visited = new Set();
  const queue = [args.url];
  let slotCounter = 0;

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    while (queue.length && visited.size < args.maxPages) {
      const pageUrl = queue.shift();
      if (visited.has(pageUrl)) continue;
      visited.add(pageUrl);
      const page = await context.newPage();
      let httpStatus = null;
      try {
        const resp = await page.goto(pageUrl, { waitUntil: 'domcontentloaded', timeout: 45000 });
        httpStatus = resp ? resp.status() : null;
        if (httpStatus >= 403) { log(`HTTP ${httpStatus} sur ${pageUrl} — bloqué, enregistré, non contourné`); await page.close(); continue; }
        await SLEEP(3000);
        const title = await page.title();
        // extraction des emplacements médias (extraction in-page)
        const slots = await page.evaluate(() => {
          const out = [];
          const rectOf = (el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y + scrollY), w: Math.round(r.width), h: Math.round(r.height) }; };
          const sectionOf = (el) => {
            let e = el;
            for (let k = 0; k < 8 && e; k++) {
              const h = e.querySelector ? [...(e.querySelectorAll ? e.querySelectorAll('h1,h2,h3') : [])] : [];
              if (h && h.length) return (h[0].innerText || h[0].textContent || '').trim().slice(0, 60);
              e = e.parentElement;
            }
            return document.title || '';
          };
          for (const img of [...document.querySelectorAll('img')]) {
            const r = rectOf(img);
            if (r.w < 24 || r.h < 24) continue;
            out.push({ type: 'img', src: img.currentSrc || img.src, alt: img.alt || '', rect: r, parentClass: (img.parentElement && img.parentElement.className || '').toString().slice(0, 80), section: sectionOf(img), naturalWidth: img.naturalWidth, naturalHeight: img.naturalHeight });
          }
          for (const vid of [...document.querySelectorAll('video')]) {
            const r = rectOf(vid);
            const hero = r.h >= 400 && r.y < 300 && (vid.autoplay || vid.muted || vid.loop);
            out.push({ type: 'video', src: vid.currentSrc || vid.src || (vid.querySelector('source') ? vid.querySelector('source').src : ''), poster: vid.poster || '', rect: r, muted: vid.muted, loop: vid.loop, autoplay: vid.autoplay, isHero: hero, section: sectionOf(vid), parentClass: (vid.parentElement && vid.parentElement.className || '').toString().slice(0, 80) });
          }
          for (const el of [...document.querySelectorAll('*')]) {
            const cs = getComputedStyle(el);
            const bg = cs.backgroundImage;
            if (bg && bg.includes('url(') && bg !== 'none') {
              const r = el.getBoundingClientRect();
              if (r.w > 80 && r.h > 80) {
                const src = bg.slice(bg.indexOf('url(') + 4, bg.lastIndexOf(')')).replace(/["']/g, '');
                out.push({ type: 'background', src, rect: { x: Math.round(r.x), y: Math.round(r.y + scrollY), w: Math.round(r.width), h: Math.round(r.height) }, section: sectionOf(el), parentClass: (el.className || '').toString().slice(0, 80) });
              }
              if (out.filter((s) => s.type === 'background').length > 12) break;
            }
          }
          return out;
        });

        // capture pleine page pour la référence visuelle de la page
        const shotName = `page-${visited.size}-${new URL(pageUrl).pathname.replace(/\W+/g, '_').slice(0, 24) || 'home'}.png`;
        const shotPath = path.join(dir, 'captures', shotName);
        fs.mkdirSync(path.dirname(shotPath), { recursive: true });
        await page.screenshot({ path: shotPath, fullPage: true });


        // suite
        const kept = [];
        for (const s of slots.slice(0, args.maxSlots)) {
          slotCounter++;
          const id = `M-${String(slotCounter).padStart(3, '0')}`;
          const cls = classifySlot(s, slotCounter, title);
          const rec = { id, page: pageUrl, pageTitle: title, ...s, ...cls, desktopSrc: s.src, mobileSrcSame: true };
          // responsive : comparer le src au viewport mobile pour le même emplacement (approx par ordre DOM)
          kept.push(rec);
        }
        pagesOut.push({ url: pageUrl, title, httpStatus, screenshot: path.relative(dir, shotPath).split(path.sep).join('/'), slots: kept });
        // P5 : palettes mesurées PAR SLOT depuis la capture pleine page
        let fullImg = null;
        try { fullImg = png.decode(fs.readFileSync(shotPath)); } catch (_) { fullImg = null; }
        if (fullImg) {
          const slotPalettes = {};
          for (const s of kept.slice(0, 30)) {
            if (!s.rect) continue;
            const x = Math.min(fullImg.width - 2, Math.max(0, s.rect.x + 2));
            const y = Math.min(fullImg.height - 2, Math.max(0, s.rect.y + 2));
            const w = Math.min(fullImg.width - x - 1, s.rect.w);
            const h = Math.min(fullImg.height - y - 1, s.rect.h);
            if (w < 10 || h < 10) continue;
            try {
              const d = png.dominantColors(fullImg, { x, y, w, h }, 8, 4);
              if (d.length) slotPalettes[s.id] = { dominant: d, basis: 'measured (capture pleine page, rect du slot)' };
            } catch (_) {}
          }
          if (Object.keys(slotPalettes).length) {
            const pg2 = pagesOut[pagesOut.length - 1];
            pg2.slotPalettes = slotPalettes;
          }
        }

        // enrichir la file : liens internes
        const internal = await page.evaluate(() => {
          const out = [];
          for (const a of [...document.querySelectorAll('a[href]')]) {
            try {
              const u = new URL(a.href, location.href);
              if (u.hostname !== location.hostname) continue;
              if (u.pathname === location.pathname) continue;
              if (/\.(pdf|jpg|png|zip)$/i.test(u.pathname)) continue;
              out.push(u.origin + u.pathname);
            } catch (_) {}
          }
          return out;
        });
        for (const l of internal) if (!visited.has(l) && !queue.includes(l)) queue.push(l);
      } catch (e) {
        pagesOut.push({ url: pageUrl, error: String(e).slice(0, 140) });
      }
      await page.close();
    }

    // responsive : re-visiter la homepage en mobile et comparer les src des slots images
    if (pagesOut.length) {
      const home = pagesOut.find((p) => p.url === args.url);
      if (home && home.slots) {
        const mp = await context.newPage();
        await mp.setViewportSize({ width: 390, height: 844 });
        await mp.goto(args.url, { waitUntil: 'domcontentloaded', timeout: 45000 });
        await SLEEP(2500);
        const mobileSrcs = await mp.evaluate(() => [...document.querySelectorAll('img')].map((i) => ({ src: i.currentSrc || i.src, alt: i.alt || '' })));
        for (const s of home.slots) {
          if (s.type !== 'img') continue;
          const m = mobileSrcs.find((x) => x.alt === s.alt && x.src !== s.desktopSrc);
          if (m) s.mobileSrcSame = false, s.mobileSrc = m.src;
        }
        await mp.close();
      }
    }
    await context.close();
  } finally {
    await browser.close();
  }

  // réutilisation : même src sur plusieurs slots = un asset réutilisé
  const reuse = {};
  for (const p of pagesOut) for (const s of (p.slots || [])) {
    const k = s.src || s.poster || '';
    if (!k) continue;
    (reuse[k] = reuse[k] || []).push(s.id);
  }
  const reuseMap = Object.fromEntries(Object.entries(reuse).filter(([k, v]) => v.length > 1).map(([k, v]) => [k, v]));


const out = {
    schema: 'mrb-media-slots-v1', url: args.url, crawledAt: new Date().toISOString(),
    robots: robots || 'aucune interdiction trouvée',
    pages: pagesOut, totalSlots: pagesOut.reduce((n, p) => n + (p.slots || []).length, 0),
    reuseMap, note: 'emplacements réels détectés — les quantités dérivent de ce fichier, jamais de nombres arbitraires',
  };
  const outFile = path.join(dir, 'media-slots.json');
  fs.writeFileSync(outFile, JSON.stringify(out, null, 2));
  log(`analyse terminée : ${out.totalSlots} emplacements sur ${pagesOut.length} pages → ${outFile}`);
  return out;
}

// CLI
import { pathToFileURL } from 'node:url';
const isMain = import.meta.url === pathToFileURL(process.argv[1] || '').href;
if (isMain) {
  const args = parseArgs(process.argv.slice(2));
  const [cmd] = args._ || [];
  if (cmd !== 'analyze' || !args.url || !args.project) {
    console.log('Usage: node scripts/media-crawl.mjs analyze --url <url> --project <dir> [--max-pages 6] [--max-slots 80]');
    process.exit(0);
  }
  crawl(args).then(() => process.exit(0)).catch((e) => { console.error(`media-crawl: ${e.message}`); process.exit(1); });
}
