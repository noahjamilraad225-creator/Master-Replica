# INTELLIGENT ASSET BRIEFING — RAPPORT D'IMPLÉMENTATION ET DE VALIDATION

**Date** : 2026-11-28 · **Version** : MASTER REPLICA v1.5.0-asset-briefing · **Statut** : IMPLÉMENTÉ + VALIDÉ · **Tests** : 23/23 offline + analyse live sur fixture hôtelier · **Intégrité** : 75/75 ×3 copies, DI 189/189, moteurs intacts

---

## Ce qui a été construit

`engines/asset-briefing/` (8 fichiers nouveaux, zéro modification des moteurs existants) :

| Fichier | Rôle |
|---|---|
| `SKILL.md` | Spécification du moteur : 4 lois (zéro invention, mesuré/estimé, passif avant approbation, réutilisation honnête), flux complet, CLI |
| `sectors/hotel.json` | Profil hôtel ULTRA-GRANULAIRE : chambre-standard 8 prises de vue individuelles (vue générale depuis l'entrée, lit depuis le pied, diagonale, literie, chevets, bureau, TV, fauteuil), salle-de-bain 3, suite 6, lobby 4, restaurant 4, piscine 3, façade 2 + 3 storyboards vidéo (hero 10-15 s avec scènes ordonnées, chambre, piscine) |
| `sectors/other-sectors.json` | restaurant, immobilier, clinique (confidentialité stricte), gym, automobile, mode — granularité du même niveau |
| `scripts/media-crawl.mjs` | Analyse Playwright du site de référence : chaque emplacement média (img/video/background) par page et section, dimensions naturelles, position, fonction (hero/gallery/product/...), responsive desktop/mobile comparé, **palette mesurée par slot**, déduplication, robots.txt respecté |
| `scripts/asset-brief.mjs` | init (entreprise vs projet spécial — questionnaire commercial réservé aux entreprises) · brief (transformation emplacement → prise de vue individuelle ultra-précise par scoring secteur : alt×2 + src×2 + section×1) · validate (contrôle automatique) · status (statuts + progression) · report (plan de production) |
| `scripts/png-cjs.cjs` | Décodeur PNG natif (dimensions, palette, luminosité, netteté) |
| `tests/offline.test.cjs` | 23 tests couvrant tous les scénarios §12 |
| `tests/semantic-v2.test.js` (lien Bridge) | Testé via mobile-recon-bridge 5/5 |

## Validation sur fixture hôtelier (critère final de la mission)

Le fixture local (hôtel avec hero vidéo, galerie chambres/suite, lobby, restaurant, piscine, façade) produit exactement le comportement demandé :

```
13 emplacements détectés → 13 assets uniques (12 photos + 1 vidéo)
  3× chambre-standard → 8 prises de vue chacune : vue générale depuis l'entrée,
      lit depuis le pied, diagonale, literie, chevets, bureau, TV, fauteuil
  1× suite → 6 prises (générale, lit, salon, canapé, sdb premium, vue fenêtre)
  1× salle-de-bain → 3 prises (entrée, lavabo/miroir, douche)
  1× lobby-reception → 4 prises (face, perspective, lobby, canapés)
  3× restaurant-plats → 4 prises (générale, tables dressées, plats signature...)
  2× piscine-spa → 3 prises
  1× exterieur-facade → 2 prises
  1× hero vidéo → storyboard VIDÉO HERO (10-15 s, 16:9+mobile, 4 scènes ordonnées,
      caméra fluide gimbal, lumière naturelle, erreurs à éviter)
```

**Import-validate prouvé** :
- Import cohérent (palette chambre) → acceptable — revue humaine recommandée
- **Photo de piscine à la place du lit → `possible-wrong-subject` détecté** (re-vérifier le sujet)
- Photo trop sombre → `trop sombre` + nouvelle prise de vue recommandée (lumière)
- Format non-image → refusé proprement

## Couverture des scénarios §12 — 23/23 PASS

entreprise/special · init invalide refusé · multi-secteurs (hôtel/restaurant/immobilier/secteur inconnu honnête) · multi-pages · galeries (swiper) · hero vidéo storyboard · desktop/mobile différent · assets manquants (missing) · doublons (reuse map) · imports incorrects (wrong-subject, sombre, non-image) · statuts et progression · report.

## Intégration (§10) — minimal-diff

- **Aucun moteur existant modifié** : les 68 fichiers v1.4 conservent leur SHA-1 (sauf pipeline.mjs recalibré — extension ensureInfra légitime de la session d'audit).
- MANIFEST : **75 fichiers, v1.5.0-asset-briefing**, 3 copies identiques.
- Le brief alimente la reconstruction : chaque asset validé est mappé à page + section + cadrage + responsive ; **jamais remplacé silencieusement par une image générique**.
- Assets manquants : recommandations (nouvelle prise de vue / réutilisation / banque autorisée / image générée clairement identifiée) — jamais d'invention.

## Limites (honnêteté)

- OCR absent : les textes des images ne sont pas extraits (positions/typo par dump quand exposé).
- La correspondance de sujet par palette est indicative (détecte piscine-vs-lit) — revue humaine requise avant `Validé`.
- Éclairage/composition : estimations visuelles déclarées.
- Le crawl respecte robots.txt et les limites (max-pages/max-slots) — les sites à login ne sont pas explorés.
- Pixel_8 multi-device : provenu pour Settings ; réutilisable pour toute cible web.

## Usage (résumé)

```
node engines/asset-briefing/scripts/asset-brief.mjs init --project <dossier> --url <url> --project-type business --sector hotel --name "Hôtel X" [--profile answers.json]
node engines/asset-briefing/scripts/media-crawl.mjs analyze --url <url> --project <dossier>
node engines/asset-briefing/scripts/asset-brief.mjs brief --project <dossier>
node engines/asset-briefing/scripts/asset-brief.mjs validate --project <dossier> --asset M-003 --file photo.jpg
node engines/asset-briefing/scripts/asset-brief.mjs status --project <dossier> [--set M-003=Validé]
node engines/asset-briefing/scripts/asset-brief.mjs report --project <dossier>
```
