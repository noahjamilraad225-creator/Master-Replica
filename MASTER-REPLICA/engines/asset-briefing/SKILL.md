---
name: asset-briefing
description: Intelligent Asset Briefing — analyse les besoins photographiques et vidéo EXACTS d'une reconstruction, avant celle-ci. Analyse le site de référence (tous les emplacements médias, toutes pages), les transforme en prises de vue individuelles ultra-précises avec le sujet réel de l'entreprise cliente, calcule les quantités exactes, génère les références visuelles et storyboards, valide chaque import. Ne remplace pas les moteurs existants : s'intègre AVANT la phase de reconstruction et l'alimente.
---

# ASSET BRIEFING — Ultra-precise intelligent asset briefing

Système professionnel d'analyse des besoins médias. Comporte comme un
directeur artistique + photographe professionnel + directeur de production vidéo.

## Les quatre lois (héritées de MASTER REPLICA)

1. **Zéro invention** — jamais d'installation, produit ou service que l'entreprise
   ne possède réellement. Les quantités dérivent des emplacements réels du site.
2. **Distinction mesuré / estimé** — couleurs, dimensions, ratios : mesurés.
   Éclairage, composition : estimés et déclarés comme tels.
3. **Passif avant l'approbation** — aucune reconstruction tant que le brief
   n'est pas approuvé ; les captures analytiques ne modifient jamais la cible.
4. **Réutilisation honnête** — une même image réutilisée sur plusieurs sections
   est signalée, pas dupliquée artificiellement.

## Flux

```
init (type de projet : ENTREPRISE ou SPÉCIAL — le questionnaire commercial
      n'est imposé qu'aux entreprises)
→ analyze-media (crawl du site de référence : tous les emplacements médias,
      toutes pages, desktop + mobile, galeries, héros, vidéos, backgrounds)
→ brief (transformation de chaque emplacement en prise de vue individuelle
      ultra-précise selon le secteur ET l'emplacement réel détecté)
→ quantités exactes (obligatoires/optionnelles/mobile/déduplication)
→ production (interface de statuts : À produire → À importer → Importé
      → À vérifier → Validé / Non disponible)
→ import-validate (contrôle automatique de chaque fichier importé :
      dimensions, ratio, résolution, luminosité, netteté, correspondance
      de sujet par palette — jamais prétendu si non analysé)
→ handoff vers la reconstruction (chaque fichier importé associé à un
      emplacement précis du site)
```

## CLI

```
node engines/asset-briefing/scripts/asset-brief.mjs init      --url <u> --project-type business|special --sector hotel --name "Nom" [--profile profile.json]
node engines/asset-briefing/scripts/media-crawl.mjs analyze   --url <u> --project <p>
node engines/asset-briefing/scripts/asset-brief.mjs brief     --project <p>     (slots → besoins + quantités + storyboards)
node engines/asset-briefing/scripts/asset-brief.mjs validate  --project <p> --asset A-003 --file photo.jpg
node engines/asset-briefing/scripts/asset-brief.mjs status    --project <p> [--set A-003=validated]
node engines/asset-briefing/scripts/asset-brief.mjs report    --project <p>
```

## Intégration

- Consomme : l'URL de référence, les captures du moteur existant si disponibles.
- Produit : `asset-brief.json`, `media-slots.json`, `production-plan.md`,
  `storyboards/`, imports validés indexés.
- Alimente : la reconstruction — chaque asset validé est mappé à
  page + section + cadrage + comportement responsive.
- **Ne remplace jamais silencieusement un asset validé par une image générique.**
