# Workflow: Mobile pipeline (Android recon → QA → reconstruction handoff)

Connecte les quatre modules mobiles indépendants en un pipeline contrôlé,
resumable et à preuves. **Aucun module n'est intégré aux moteurs protégés** :
le pipeline est un orchestrateur qui les appelle par leurs CLI documentées.

## Les neuf étapes

1. **Sélection & connexion** — cible = APK ou package installé ; device =
   émulateur ou appareil physique via `adb devices`. Vérification : serveur
   Appium `ready`, device présent, package installé.
2. **Mobile Recon Bridge** (`mobile-recon-bridge/bin/mrb.js`) — exploration
   whitelist-first : écrans, hiérarchies XML, captures, vidéos de transition,
   graphe de navigation. Resumable (`state.json`).
3. **Validation des preuves** (`mobile-recon-bridge/tests/validate-evidence.js`)
   — PNG/XML/ids/coordonnées/manifest SHA-256. Une evidence non validée n'entre
   jamais dans la suite.
4. **Mobile Reverse Engineering Engine** (`mobile-re-engine/bin/mre.js analyze`)
   — spécifications par écran, composants récurrents, traçabilité. Distinction
   mesuré / inféré / non-observable.
5. **Mobile Design & Motion Analysis** (`mobile-visual-motion/bin/mvm.js states |
   motion | analyze`) — états visuels sûrs, transitions estimées depuis frames,
   palette mesurée par pixels.
6. **Mobile Automated QA** (`mobile-qa-engine/bin/mqa.js generate | run`) —
   scénarios whitelist-first, assertions, régression par rejeu comparé.
7. **Brief de reconstruction** (`mobile/reconstruction-brief.mjs`) — agrège
   toutes les sorties en un brief structuré : inventaires, carte de navigation,
   composants, observations design/motion/responsive, références de preuves,
   **unknowns et niveaux de confiance**, findings QA.
8. **Revue utilisateur** — le pipeline S'ARRÊTE ici. Le brief attend une
   approbation explicite (fichier `approval.json` signé par l'utilisateur).
9. **Handoff** — le brief approuvé devient l'entrée de la reconstruction
   mobile. Le moteur de reconstruction ne doit **jamais inventer** ce que les
   preuves ne couvrent pas.

## Exécution

```
node mobile/pipeline.mjs status --app com.android.settings
node mobile/pipeline.mjs run    --app com.android.settings [--resume] [--skip states,motion]
node mobile/pipeline.mjs brief  --app com.android.settings
node mobile/pipeline.mjs verify --app com.android.settings
```

État persistant : `mobile/pipeline-state-<app>.json` (étapes complétées,
échecs, horodatages). Reprise par `--resume`.

## Sécurité

- Politique whitelist-first du Bridge (copie `safety.js`) — aucun élément
  ambigu ou risqué n'est actionné.
- Jamais : achat, suppression, compte, permissions, publication, messages,
  actions irréversibles.
- Les états non observés (loading/empty/error) sont NOT TESTED / unknown —
  jamais simulés ni prétendus.

## Honnêteté

Durée/direction/easing de motion = **estimations de rendu observable** depuis
frames (jamais les animations internes). Des captures + hiérarchies ne prouvent
**pas** un reverse engineering complet. Couverture = limitée aux budgets
d'exploration réellement exécutés.
