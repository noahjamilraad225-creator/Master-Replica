# Mobile Pipeline (MASTER-REPLICA — intégration contrôlée)

Orchestration **minimal-diff** des quatre modules mobiles indépendants vers un
brief de reconstruction approuvé par l'utilisateur. Aucun moteur protégé n'est
modifié : le pipeline est un consommateur de CLI documentées.

```
1 sélection/device → 2 Mobile Recon Bridge → 3 validation preuves
→ 4 Mobile RE Engine → 5 Mobile Visual & Motion → 6 Mobile QA
→ 7 brief de reconstruction → 8 REVUE UTILISATEUR → 9 handoff
```

- `pipeline.config.json` : chemins machine des modules (machine-specific).
- `pipeline.mjs` : `status | run [--resume] | brief | verify`.
- `reconstruction-brief.mjs` : agrégation → brief JSON + handoff MD.
- `integration.test.mjs` : tests d'intégration et d'intégrité.

**Étape 8 = arrêt obligatoire** : le handoff (étape 9) reste bloqué tant que
l'utilisateur n'a pas déposé un `approval.json` explicite dans le dossier du
brief. Voir `workflows/mobile-pipeline.md`.
