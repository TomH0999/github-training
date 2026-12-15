# Labs pratiques GH-900

Les instructions détaillées, les erreurs fréquentes et la vérification sont dans la page **Labs GitHub** du site.
Après chaque lab, lance **Actions → Vérifier mes labs → Run workflow** pour obtenir un rapport.

| # | Lab | Domaine | Vérif. auto |
|---|---|---|---|
| 01 | Écrire un README en Markdown | Bases Git/GitHub | oui |
| 02 | Créer et organiser des issues | Collaboration | oui |
| 03 | Milestone et sous-issues | Gestion de projet | oui |
| 04 | Git en local : cloner, brancher, committer, pousser | Bases Git/GitHub | oui |
| 05 | Pull request, review et fermeture automatique | Collaboration | oui |
| 06 | Provoquer et résoudre un conflit de fusion | Bases Git/GitHub | oui |
| 07 | Modèles d'issues et de PR | Collaboration | oui |
| 08 | CODEOWNERS et règles de branche | Sécurité/admin | oui |
| 09 | Premiers workflows GitHub Actions | Développement moderne | oui |
| 10 | Tag et release | Dépôts | oui |
| 11 | GitHub Projects | Gestion de projet | non |
| 12 | Discussions | Collaboration | oui |
| 13 | github.dev et Codespaces | Développement moderne | non |
| 14 | Sécurité : Dependabot, SECURITY.md, 2FA | Sécurité/admin | oui |
| 15 | Gist, permaliens, blame et historique | Dépôts | non |
| 16 | Contribuer à l'open source (fork + PR) | Communauté | non |

## Solution du lab 09 (à lire seulement après avoir essayé)

<details>
<summary>Les 5 erreurs de broken-workflow.yml</summary>

1. `trigger:` → `on:`
2. `runs_on:` → `runs-on:`
3. `run: actions/checkout@v4` → `uses: actions/checkout@v4`
4. Le second `run: ls -la` est mal indenté : il doit être aligné sous `- name: Lister les fichiers`
5. `${{ secret.LAB_SECRET }}` → `${{ secrets.LAB_SECRET }}`

</details>
