# github-training — préparation à GitHub Foundations (GH-900)

Ce dépôt sert à deux choses :

1. **Le site de révision** (`docs/`) : cours, flashcards à répétition espacée, QCM corrigés, examen blanc chronométré, simulateur de terminal Git, pièges d'examen et tableau de bord de progression.
2. **Ton terrain d'entraînement** : les labs du site se font *ici*, dans ce dépôt (issues, PR, Actions, releases, sécurité…).

## Ouvrir le site

- **En local** : ouvre `docs/index.html` dans ton navigateur (ou `python3 -m http.server -d docs` puis http://localhost:8000).
- **GitHub Pages** : Settings → Pages → Source « GitHub Actions », puis le workflow *Publier le site de révision* publie `docs/` à chaque push sur `main` touchant `docs/`.
  GitHub Pages sur un dépôt **privé** demande un compte GitHub Pro (ou de rendre le dépôt public).

La progression est enregistrée dans le navigateur. Réglages → « Copier l'export » permet de la transférer d'un appareil ou d'une version à l'autre.

## Les labs

| Dossier / fichier | Usage |
|---|---|
| `exercises/README.md` | Liste des 16 labs et solutions des exercices piégés |
| `exercises/lab06-conflict.sh` | Fabrique un conflit de fusion à résoudre |
| `exercises/broken-workflow.yml` | Workflow avec 5 erreurs à corriger |
| `exercises/templates/` | Modèles à copier (issue form, dependabot) |
| `.github/workflows/hello-actions.yml` | Premier workflow, lancement manuel |
| `.github/workflows/verify-labs.yml` | **Vérifier mes labs** : rapport automatique dans l'onglet Actions |

## Ma progression

- [x] Créer le dépôt
- [ ] Lab 01 : personnaliser ce README (tableau, alerte, tâches…)
