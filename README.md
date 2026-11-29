# MASTER REPLICA v1.5.0

Moteur de reconstruction fidèle d'interfaces, basé sur des preuves — sites web,
applications Android/iOS — orchestré par un skill unique de 11 moteurs
spécialisés, sous règles strictes : préservation absolue des assets,
anti-hallucination, portes d'approbation humaines obligatoires.

## Structure

```
SKILL.md                  Spécification principale (11 moteurs, 4 modes d'activation, 6 gates)
MANIFEST.json             Inventaire SHA-1 de tous les fichiers (v1.5.0, 75 fichiers)
core/                     Lois fondamentales (asset-preservation, human-approval, security...)
engines/                  Les moteurs spécialisés (11) :
├── replicate-ui/         Moteur web principal (Playwright, capture→build→verify)
├── clone-ui/             Clonage UI fidèle
├── replica-recon/        Reconnaissance
├── replica-design/       Design
├── replica-architect/    Architecture
├── replica-build/        Build
├── replica-diff/         Diff visuel
├── replica-test/         Tests
├── replica-functional-audit/  Audit fonctionnel (boutons morts, persistance, 5 verdicts)
├── replica-motion-engine/     Motion (WAAPI, multi-frames)
├── brand-integration/    Intégration d'assets de marque
└── asset-briefing/       ⭐ v1.5.0 — Briefing intelligent photo/vidéo avant reconstruction
mobile/                   Pipeline mobile (Android) : orchestrateur 9 étapes avec approval gate
workflows/                Workflows par plateforme (web, android, ios, desktop, mobile-pipeline)
templates/                Livrables types
scripts/                  Outils (contraste, imgdiff, parity)
```

## Asset Briefing (v1.5.0)

Avant toute reconstruction, analyse le site de référence et produit un **plan de
production photographique et vidéo ultra-précis** : chaque emplacement média du
site devient une prise de vue individuelle (sujet réel de l'entreprise, cadrage,
dimensions, destination), avec storyboards vidéo, quantités exactes dérivées des
emplacements réels, contrôle automatique des imports (dimensions, luminosité,
netteté, correspondance de sujet par palette) et statuts de production.

```
node engines/asset-briefing/scripts/asset-brief.mjs init    --project <dir> --url <u> --project-type business --sector hotel --name "Hôtel X"
node engines/asset-briefing/scripts/media-crawl.mjs analyze --url <u> --project <dir>
node engines/asset-briefing/scripts/asset-brief.mjs brief   --project <dir>
node engines/asset-briefing/scripts/asset-brief.mjs validate --project <dir> --asset M-003 --file photo.jpg
node engines/asset-briefing/scripts/asset-brief.mjs report  --project <dir>
```

7 secteurs couverts (hôtel, restaurant, immobilier, clinique, gym, automobile,
mode) — granularité exemplaire : chambre d'hôtel = 8 prises de vue individuelles.

## Mobile Pipeline (v1.4.0)

Pipeline Android en 9 étapes : connexion device → reconnaissance (whitelist-first,
Appium/UiAutomator2) → validation des preuves → spécifications → analyse visuelle &
motion → QA automatisée → brief de reconstruction → **revue utilisateur** → handoff.
Identité d'écran structurelle V2, contenu dynamique séparé, régression par rejeu
comparé. Aucune action destructive automatisée.

## Tests

```
engines/asset-briefing/tests/offline.test.cjs   (23/23)
mobile/integration.test.mjs                     (14/14)
```

## Licence / usage

Usage interne. Les modules mobiles compagnons (recon-bridge, re-engine,
qa-engine, visual-motion) vivent séparément et sont appelés par le pipeline
mobile via leurs CLI.
