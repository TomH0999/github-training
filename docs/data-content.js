/* Contenu de cours — GitHub Foundations (GH-900). Plan des domaines : version de janvier 2026. */
window.DOMAINS = [
  { id: 'd1', name: 'Bases de Git et GitHub', weight: '25–30 %', w: 27.5 },
  { id: 'd2', name: 'Dépôts GitHub', weight: '10–15 %', w: 12.5 },
  { id: 'd3', name: 'Collaboration', weight: '10–15 %', w: 12.5 },
  { id: 'd4', name: 'Développement moderne', weight: '10–15 %', w: 12.5 },
  { id: 'd5', name: 'Gestion de projet', weight: '5–10 %', w: 7.5 },
  { id: 'd6', name: 'Confidentialité, sécurité, administration', weight: '10–15 %', w: 12.5 },
  { id: 'd7', name: 'Communauté GitHub', weight: '5–10 %', w: 7.5 }
];

window.LESSONS = [
/* ───────────── D1 ───────────── */
{ id: 'l1-1', d: 'd1', min: 12, t: 'Le contrôle de version et Git',
html: `
<p>Un <b>système de contrôle de version</b> (VCS) enregistre l'historique des modifications d'un ensemble de fichiers : qui a changé quoi, quand et pourquoi. On peut revenir en arrière, comparer et travailler à plusieurs sans s'écraser.</p>
<h4>Centralisé ou distribué</h4>
<ul>
<li><b>Centralisé</b> (SVN, CVS) : un seul serveur détient l'historique ; sans lui, pas de commit.</li>
<li><b>Distribué</b> (Git, Mercurial) : chaque clone contient <b>tout l'historique</b>. On peut committer hors ligne ; chaque copie est une sauvegarde complète.</li>
</ul>
<h4>Git</h4>
<p>Git a été créé en <b>2005 par Linus Torvalds</b> pour le noyau Linux. C'est un logiciel <b>libre, gratuit, local</b>, utilisable sans GitHub.</p>
<h4>Les trois zones</h4>
<div class="flow"><span>Répertoire de travail</span><i>git add →</i><span>Zone de staging (index)</span><i>git commit →</i><span>Dépôt local (.git)</span><i>git push →</i><span>Dépôt distant</span></div>
<ul>
<li><b>Commit</b> : un instantané (snapshot) de l'ensemble du projet, identifié par un hash SHA, avec un auteur, une date, un message et un ou plusieurs parents.</li>
<li><b>HEAD</b> : pointeur vers le commit (en général via la branche) sur lequel tu travailles.</li>
<li><b>Branche</b> : simple pointeur mobile vers un commit. Créer une branche ne copie aucun fichier.</li>
<li><b>.gitignore</b> : liste des fichiers que Git ne doit pas suivre (build, secrets, node_modules…).</li>
</ul>
<div class="trap"><b>Piège d'examen</b> — Git stocke des <b>instantanés</b>, pas une suite de différences. Et le dossier <code>.git</code> <b>est</b> le dépôt : le supprimer efface tout l'historique local.</div>`},
{ id: 'l1-2', d: 'd1', min: 12, t: 'Commandes Git essentielles',
html: `
<table class="stack"><thead><tr><th>Commande</th><th>Rôle</th></tr></thead><tbody>
<tr><td><code>git init</code></td><td>Crée un dépôt vide (dossier <code>.git</code>) dans le dossier courant.</td></tr>
<tr><td><code>git clone &lt;url&gt;</code></td><td>Copie un dépôt distant complet (historique inclus) et configure le remote <code>origin</code>.</td></tr>
<tr><td><code>git status</code></td><td>Montre les fichiers modifiés, indexés, non suivis.</td></tr>
<tr><td><code>git add &lt;fichier&gt;</code></td><td>Place les changements dans la zone de staging.</td></tr>
<tr><td><code>git commit -m "msg"</code></td><td>Enregistre le contenu indexé dans l'historique.</td></tr>
<tr><td><code>git log --oneline</code></td><td>Affiche l'historique de manière compacte.</td></tr>
<tr><td><code>git branch</code> / <code>git switch -c x</code></td><td>Liste les branches / crée la branche x et bascule dessus (<code>git checkout -b x</code> est l'ancienne forme).</td></tr>
<tr><td><code>git merge x</code></td><td>Intègre la branche x dans la branche courante.</td></tr>
<tr><td><code>git fetch</code></td><td>Télécharge les nouveautés du distant <b>sans</b> modifier ta branche.</td></tr>
<tr><td><code>git pull</code></td><td>= <code>git fetch</code> + <code>git merge</code> (ou rebase) dans la branche courante.</td></tr>
<tr><td><code>git push</code></td><td>Envoie tes commits locaux vers le distant.</td></tr>
<tr><td><code>git remote -v</code></td><td>Liste les dépôts distants configurés.</td></tr>
<tr><td><code>git restore</code> / <code>git restore --staged</code></td><td>Annule une modification du répertoire de travail / retire un fichier du staging.</td></tr>
<tr><td><code>git revert &lt;sha&gt;</code></td><td>Crée un <b>nouveau</b> commit qui annule un commit (sûr sur une branche partagée).</td></tr>
<tr><td><code>git reset</code></td><td>Déplace la branche vers un autre commit (réécrit l'historique local ; dangereux si déjà poussé).</td></tr>
<tr><td><code>git stash</code></td><td>Met de côté des modifications non committées.</td></tr>
</tbody></table>
<div class="trap"><b>Piège</b> — <code>fetch</code> ne touche pas à ton travail ; <code>pull</code> fusionne. Un <code>push</code> refusé (« rejected, fetch first ») signifie que le distant a des commits que tu n'as pas : fais un <code>pull</code>, puis repousse.</div>`},
{ id: 'l1-3', d: 'd1', min: 10, t: 'GitHub et le GitHub Flow',
html: `
<p><b>GitHub</b> est une plateforme cloud (propriété de Microsoft depuis 2018) qui héberge des dépôts Git et ajoute la collaboration : issues, pull requests, Actions, Projects, sécurité, Copilot…</p>
<p><b>Git ≠ GitHub</b> : Git est l'outil de versionnement ; GitHub est un service d'hébergement et de collaboration construit autour de Git.</p>
<h4>Le GitHub Flow (léger, basé sur les branches)</h4>
<ol class="steps">
<li>Créer une <b>branche</b> depuis la branche par défaut (<code>main</code>).</li>
<li>Faire des <b>commits</b> sur cette branche.</li>
<li>Ouvrir une <b>pull request</b>.</li>
<li>Discuter, faire relire (<b>review</b>), corriger ; les vérifications CI tournent.</li>
<li>(Optionnel) déployer depuis la branche pour tester.</li>
<li><b>Fusionner</b> (merge) dans <code>main</code>.</li>
<li><b>Supprimer</b> la branche.</li>
</ol>
<p>Principe : <code>main</code> est toujours déployable. Rien ne va dans <code>main</code> sans pull request.</p>
<div class="trap"><b>Piège</b> — Le GitHub Flow n'est pas Git Flow (modèle plus lourd avec <code>develop</code>, <code>release/*</code>, <code>hotfix/*</code>). À l'examen, « GitHub Flow » = branche → commits → PR → review → merge → suppression.</div>`},
{ id: 'l1-4', d: 'd1', min: 10, t: 'Comptes, offres et interfaces GitHub',
html: `
<h4>Types de comptes</h4>
<ul>
<li><b>Compte personnel</b> : ton identité ; possède des dépôts, a des contributions.</li>
<li><b>Organisation</b> : compte partagé, géré par des <i>owners</i>, avec des <b>équipes</b> et des permissions fines. On ne se connecte pas à une organisation : on y est membre.</li>
<li><b>Compte entreprise</b> (GitHub Enterprise Cloud) : regroupe plusieurs organisations, avec politiques centralisées, SAML SSO, facturation unifiée. Option <b>Enterprise Managed Users (EMU)</b> : les comptes sont créés et gérés par le fournisseur d'identité (IdP) de l'entreprise.</li>
</ul>
<h4>Offres</h4>
<table class="stack"><thead><tr><th>Offre</th><th>Pour qui</th><th>À retenir</th></tr></thead><tbody>
<tr><td>Free</td><td>Personnes et organisations</td><td>Dépôts publics et privés illimités, fonctions de base, minutes Actions limitées.</td></tr>
<tr><td>Pro</td><td>Personnes</td><td>Outils avancés sur dépôts privés (Pages, wikis, branches protégées, reviewers requis…).</td></tr>
<tr><td>Team</td><td>Organisations</td><td>Fonctions Pro pour une organisation, plus de minutes et de stockage.</td></tr>
<tr><td>Enterprise</td><td>Grandes structures</td><td>Cloud ou <b>Server</b> (auto-hébergé), SAML SSO, audit, politiques, support.</td></tr>
</tbody></table>
<h4>Interfaces</h4>
<ul>
<li><b>github.com</b> (navigateur), <b>GitHub Desktop</b> (client graphique Windows/macOS), <b>GitHub Mobile</b> (iOS/Android : notifications, review, merge), <b>GitHub CLI</b> <code>gh</code> (issues, PR, repos depuis le terminal).</li>
<li><b>github.dev</b> : éditeur VS Code dans le navigateur, sans calcul ni terminal (touche <kbd>.</kbd>).</li>
</ul>
<h4>Markdown (GitHub Flavored Markdown)</h4>
<p>Titres <code>#</code>, gras <code>**x**</code>, listes, liens <code>[texte](url)</code>, blocs de code avec 3 backticks + langage, listes de tâches <code>- [ ]</code>, tableaux, mentions <code>@user</code>, références <code>#12</code>, emojis <code>:tada:</code>, alertes <code>&gt; [!NOTE]</code>, diagrammes Mermaid.</p>`},
{ id: 'l1-5', d: 'd1', min: 8, t: 'Fusion, conflits et méthodes de merge',
html: `
<ul>
<li><b>Fast-forward</b> : la branche cible n'a pas bougé ; Git avance simplement le pointeur, sans commit de fusion.</li>
<li><b>Fusion à trois voies</b> : les deux branches ont divergé ; Git crée un <b>commit de fusion</b> à deux parents.</li>
<li><b>Conflit</b> : la même zone d'un fichier a été modifiée des deux côtés. Git insère des marqueurs :</li>
</ul>
<pre>&lt;&lt;&lt;&lt;&lt;&lt;&lt; HEAD
ta version
=======
la version de l'autre branche
&gt;&gt;&gt;&gt;&gt;&gt;&gt; feature</pre>
<p>Résolution : éditer le fichier, supprimer les marqueurs, <code>git add</code>, puis <code>git commit</code>. Sur GitHub, l'éditeur de conflits web traite les conflits simples.</p>
<h4>Boutons de merge d'une pull request</h4>
<table class="stack"><thead><tr><th>Méthode</th><th>Effet</th></tr></thead><tbody>
<tr><td>Create a merge commit</td><td>Garde tous les commits + un commit de fusion.</td></tr>
<tr><td>Squash and merge</td><td>Combine tous les commits de la PR en <b>un seul</b> commit sur la base.</td></tr>
<tr><td>Rebase and merge</td><td>Rejoue chaque commit sur la base, historique linéaire, sans commit de fusion.</td></tr>
</tbody></table>`},

/* ───────────── D2 ───────────── */
{ id: 'l2-1', d: 'd2', min: 10, t: 'Créer et configurer un dépôt',
html: `
<p>Un <b>dépôt</b> (repository) contient le code, les fichiers, l'historique Git et les fonctions associées (issues, PR, wiki…).</p>
<h4>Visibilité</h4>
<ul>
<li><b>Public</b> : visible par tout le monde sur Internet.</li>
<li><b>Privé</b> : visible seulement par toi et les personnes invitées (ou les membres autorisés de l'organisation).</li>
<li><b>Interne</b> : visible par tous les membres de l'<b>entreprise</b> (Enterprise uniquement) — base de l'<b>InnerSource</b>.</li>
</ul>
<h4>À la création</h4>
<p>Nom, description, visibilité, initialisation avec <b>README</b>, <b>.gitignore</b> (modèle par langage) et <b>licence</b>. Un dépôt peut aussi être créé depuis un <b>template repository</b> : on copie la structure sans l'historique (contrairement à un fork).</p>
<h4>Fichiers spéciaux</h4>
<ul>
<li><code>README.md</code> : page d'accueil du dépôt. Un dépôt nommé comme ton utilisateur (<code>pseudo/pseudo</code>) affiche son README sur ton <b>profil</b>.</li>
<li><code>LICENSE</code> : conditions de réutilisation. Sans licence, le droit d'auteur par défaut s'applique : personne n'a le droit de réutiliser le code.</li>
<li><code>CODEOWNERS</code> (racine, <code>docs/</code> ou <code>.github/</code>) : responsables automatiquement demandés en review sur les fichiers qu'ils possèdent.</li>
<li><code>CONTRIBUTING.md</code>, <code>CODE_OF_CONDUCT.md</code>, <code>SECURITY.md</code>, <code>SUPPORT.md</code>, modèles d'issues et de PR : les <b>fichiers de santé communautaire</b> (community health files), souvent dans <code>.github/</code>. Un dépôt <code>.github</code> au niveau d'une organisation fournit des valeurs par défaut à tous ses dépôts.</li>
</ul>`},
{ id: 'l2-2', d: 'd2', min: 10, t: 'Naviguer, éditer et suivre un dépôt',
html: `
<ul>
<li><b>Ajouter / éditer</b> des fichiers dans le navigateur (crayon), en upload, ou via github.dev (touche <kbd>.</kbd>).</li>
<li><b>History</b> : liste des commits d'un fichier. <b>Blame</b> : qui a modifié chaque ligne et dans quel commit.</li>
<li><b>Permalien</b> : touche <kbd>y</kbd> sur une page de fichier pour figer l'URL au SHA du commit (le lien ne change plus si le fichier évolue).</li>
<li>Recherche de fichier : touche <kbd>t</kbd>. Palette de commandes : <kbd>Ctrl</kbd>+<kbd>K</kbd>. Liste des raccourcis : <kbd>?</kbd>.</li>
<li><b>Branches</b> : création depuis le sélecteur de branche ; <b>branche par défaut</b> configurable (souvent <code>main</code>).</li>
<li><b>Tags</b> : marquent un commit précis (ex. <code>v1.0.0</code>). <b>Releases</b> : basées sur un tag, avec notes de version (générables automatiquement) et fichiers binaires attachés.</li>
<li><b>Insights</b> : Pulse, Contributors, Traffic, Commits, Code frequency, <b>Dependency graph</b>, <b>Network</b>, Forks.</li>
<li><b>Star</b> (marque-page et signe d'appréciation), <b>Watch</b> (choisir les notifications reçues), <b>Fork</b> (copie dans ton compte).</li>
<li><b>Topics</b> : mots-clés qui rendent le dépôt découvrable.</li>
</ul>
<h4>Actions sensibles (Settings → Danger Zone)</h4>
<p>Changer la visibilité, <b>transférer</b> (vers un autre compte ou une organisation, avec redirections), <b>archiver</b> (lecture seule, réversible), <b>supprimer</b>.</p>`},
{ id: 'l2-3', d: 'd2', min: 8, t: 'Wikis, Gists et GitHub Pages',
html: `
<ul>
<li><b>Wiki</b> : documentation longue attachée au dépôt, éditable dans le navigateur, versionnée dans un dépôt Git séparé (<code>repo.wiki.git</code>). Sur dépôt privé, nécessite une offre payante.</li>
<li><b>Gist</b> : partage rapide d'extraits de code ou de notes. Chaque gist est un dépôt Git (clonable, forkable, versionné). <b>Public</b> ou <b>secret</b> — un gist secret n'est <b>pas privé</b> : quiconque a l'URL peut le voir.</li>
<li><b>GitHub Pages</b> : hébergement de sites <b>statiques</b> (HTML/CSS/JS) depuis un dépôt, soit depuis une branche (racine ou <code>/docs</code>), soit via un workflow GitHub Actions. Supporte Jekyll et les domaines personnalisés avec HTTPS. Pas de code serveur (PHP, base de données…).</li>
</ul>
<div class="trap"><b>Piège</b> — Gist secret ≠ privé. Et Pages ne sert que du statique.</div>`},

/* ───────────── D3 ───────────── */
{ id: 'l3-1', d: 'd3', min: 12, t: 'Issues : suivre le travail',
html: `
<p>Une <b>issue</b> sert à suivre un bug, une idée, une tâche ou une question. Elle a un titre, une description Markdown, des commentaires et des métadonnées :</p>
<ul>
<li><b>Assignees</b> : responsables (jusqu'à 10).</li>
<li><b>Labels</b> : catégories (bug, enhancement, documentation, good first issue…).</li>
<li><b>Milestone</b> : regroupe issues et PR autour d'un objectif daté, avec % d'avancement.</li>
<li><b>Type d'issue</b> (Bug, Feature, Task) défini au niveau de l'organisation, et <b>sous-issues</b> pour découper le travail.</li>
<li><b>Development</b> : branches et PR liées.</li>
</ul>
<h4>Fonctions de collaboration</h4>
<ul>
<li><b>@mention</b> d'une personne ou d'une équipe (<code>@org/team</code>) : notification.</li>
<li><b>#numéro</b> : lien vers une issue/PR ; référence croisée automatique.</li>
<li>Listes de tâches <code>- [ ]</code>, réactions, <b>saved replies</b> (réponses enregistrées), épingler une issue, verrouiller une conversation, transférer une issue vers un autre dépôt, <b>convertir une issue en discussion</b>.</li>
<li><b>Modèles d'issues</b> : <code>.github/ISSUE_TEMPLATE/</code>, en Markdown ou en <b>formulaires YAML</b> (issue forms) ; <code>config.yml</code> pour désactiver les issues vierges.</li>
</ul>
<h4>Fermer automatiquement</h4>
<p>Dans la description d'une PR : <code>Closes #12</code>, <code>Fixes #12</code>, <code>Resolves #12</code> (et variantes close/closed, fix/fixed, resolve/resolved). L'issue se ferme quand la PR est fusionnée <b>dans la branche par défaut</b>.</p>`},
{ id: 'l3-2', d: 'd3', min: 14, t: 'Pull requests et code review',
html: `
<p>Une <b>pull request</b> propose de fusionner les commits d'une branche (<i>compare/head</i>) dans une autre (<i>base</i>). Elle regroupe discussion, diff, vérifications et review.</p>
<ul>
<li><b>Draft PR</b> : travail en cours, ne peut pas être fusionnée ; « Ready for review » quand c'est prêt.</li>
<li>Onglets : Conversation, Commits, Checks, <b>Files changed</b>.</li>
<li><b>Review</b> : commenter des lignes, proposer une <b>suggestion</b> applicable en un clic, puis soumettre : <b>Comment</b>, <b>Approve</b> ou <b>Request changes</b>.</li>
<li><b>Reviewers requis</b> et <b>CODEOWNERS</b> via les règles de protection de branche / rulesets.</li>
<li><b>Status checks</b> : résultats de CI (Actions) qui peuvent être obligatoires avant la fusion.</li>
<li>Fusion : merge commit, squash and merge, rebase and merge ; <b>auto-merge</b> quand toutes les conditions sont remplies ; <b>merge queue</b> pour les dépôts très actifs.</li>
<li>Depuis un fork : la PR va du fork vers le dépôt amont (upstream).</li>
</ul>
<h4>Bonnes pratiques</h4>
<p>PR petites et ciblées, description claire (quoi/pourquoi/comment tester), lien vers l'issue, review rapide et bienveillante.</p>`},
{ id: 'l3-3', d: 'd3', min: 10, t: 'Discussions et notifications',
html: `
<h4>GitHub Discussions</h4>
<p>Forum de la communauté d'un dépôt ou d'une organisation, à activer dans les paramètres. Pour les questions, idées, annonces, sondages — ce qui n'est pas un travail à suivre.</p>
<ul>
<li><b>Catégories</b> : Announcements (seuls les mainteneurs publient), Q&amp;A (on peut <b>marquer une réponse</b>), Ideas, Polls, General, Show and tell.</li>
<li>Épingler, verrouiller, convertir une issue en discussion (et une discussion en issue).</li>
</ul>
<table class="stack"><thead><tr><th>Issue</th><th>Discussion</th></tr></thead><tbody>
<tr><td>Travail concret à faire, avec responsable et état (ouvert/fermé)</td><td>Conversation ouverte, Q&amp;A, idées non encore planifiées</td></tr></tbody></table>
<h4>Notifications</h4>
<ul>
<li><b>Watch</b> d'un dépôt : Participating and @mentions, All Activity, Ignore, ou Custom (issues, PR, releases, discussions, alertes de sécurité).</li>
<li>Tu es abonné automatiquement à un fil quand tu y participes, es mentionné, assigné ou demandé en review.</li>
<li>Boîte de réception : filtres, <b>Done</b>, <b>Save</b>, <b>Unsubscribe</b>, raisons (mention, review requested, assign…). Livraison sur le web, par e-mail et sur GitHub Mobile.</li>
</ul>`},

/* ───────────── D4 ───────────── */
{ id: 'l4-1', d: 'd4', min: 14, t: 'GitHub Actions : CI/CD',
html: `
<p><b>GitHub Actions</b> automatise les workflows : tests, build, déploiement, tri des issues…</p>
<ul>
<li><b>Workflow</b> : fichier YAML dans <code>.github/workflows/</code>.</li>
<li><b>Event</b> (<code>on:</code>) : <code>push</code>, <code>pull_request</code>, <code>schedule</code> (cron), <code>workflow_dispatch</code> (manuel), <code>issues</code>, <code>release</code>…</li>
<li><b>Job</b> : ensemble d'étapes sur un même <b>runner</b> ; les jobs s'exécutent en parallèle par défaut (<code>needs:</code> pour les enchaîner).</li>
<li><b>Step</b> : une commande (<code>run:</code>) ou une <b>action</b> réutilisable (<code>uses: actions/checkout@v4</code>).</li>
<li><b>Runner</b> : machine qui exécute le job — hébergée par GitHub (Ubuntu, Windows, macOS) ou <b>auto-hébergée</b>.</li>
<li><b>Marketplace</b> : actions réutilisables publiées par la communauté.</li>
<li><b>Secrets</b> chiffrés et variables, accessibles via <code>secrets.NOM</code>. <code>GITHUB_TOKEN</code> est créé automatiquement pour chaque exécution.</li>
<li><b>Artifacts</b> (fichiers produits), <b>cache</b>, <b>matrix</b> (plusieurs versions/OS), <b>environments</b> avec règles de protection.</li>
</ul>
<pre>name: CI
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: npm test</pre>
<p><b>CI</b> (intégration continue) : construire et tester à chaque changement. <b>CD</b> : livrer/déployer automatiquement.</p>`},
{ id: 'l4-2', d: 'd4', min: 10, t: 'Codespaces et github.dev',
html: `
<table class="stack"><thead><tr><th></th><th>github.dev</th><th>Codespaces</th></tr></thead><tbody>
<tr><td>Lancement</td><td>Touche <kbd>.</kbd> ou remplacer .com par .dev</td><td>Bouton Code → Codespaces</td></tr>
<tr><td>Calcul</td><td>Aucun (navigateur uniquement)</td><td>VM cloud dédiée (conteneur)</td></tr>
<tr><td>Terminal / exécution</td><td>Non</td><td>Oui</td></tr>
<tr><td>Extensions</td><td>Seulement celles qui tournent dans le web</td><td>La plupart</td></tr>
<tr><td>Coût</td><td>Gratuit</td><td>Quota gratuit mensuel pour les comptes personnels, puis facturé à l'usage</td></tr>
</tbody></table>
<ul>
<li>Un codespace se configure via un <b>dev container</b> : <code>.devcontainer/devcontainer.json</code> (image, extensions, ports, commandes post-création).</li>
<li>Utilisable dans le navigateur, VS Code, JetBrains ou via <code>gh codespace</code>.</li>
<li>Un codespace s'arrête après une période d'inactivité (30 min par défaut) et est supprimé après une période de rétention.</li>
<li><b>Prebuilds</b> : préparent les codespaces à l'avance pour un démarrage rapide.</li>
</ul>`},
{ id: 'l4-3', d: 'd4', min: 10, t: 'GitHub Copilot et DevOps',
html: `
<h4>GitHub Copilot</h4>
<p>Assistant de programmation par IA : complétions dans l'éditeur, <b>Copilot Chat</b>, mode agent, revue de code, résumés de PR, Copilot dans le CLI et sur github.com.</p>
<ul>
<li>Offres : <b>Copilot Free</b>, <b>Pro</b>, <b>Pro+</b> (personnes), <b>Business</b> (organisations : gestion des licences et des politiques), <b>Enterprise</b> (fonctions avancées, contexte de l'entreprise).</li>
<li>Bonne pratique : le développeur reste responsable — relire, tester, vérifier la sécurité et les licences du code suggéré.</li>
<li>Filtre de code public : peut bloquer les suggestions identiques à du code public.</li>
</ul>
<h4>DevOps et InnerSource</h4>
<ul>
<li><b>DevOps</b> : culture et pratiques qui unissent développement et exploitation — automatisation, CI/CD, retour rapide, collaboration.</li>
<li><b>InnerSource</b> : appliquer les pratiques open source <b>à l'intérieur</b> d'une entreprise (dépôts internes visibles, contributions entre équipes, documentation, CONTRIBUTING).</li>
</ul>`},

/* ───────────── D5 ───────────── */
{ id: 'l5-1', d: 'd5', min: 12, t: 'GitHub Projects',
html: `
<p><b>Projects</b> est un outil de planification flexible, intégré aux issues et PR, au niveau d'un <b>utilisateur</b> ou d'une <b>organisation</b> (il peut regrouper des éléments de plusieurs dépôts).</p>
<ul>
<li><b>Vues</b> : <b>Table</b> (tableur), <b>Board</b> (kanban par colonnes), <b>Roadmap</b> (chronologie). Chaque vue a filtres, tri, regroupement (group by), découpage (slice by).</li>
<li><b>Champs personnalisés</b> : texte, nombre, date, <b>single select</b>, <b>iteration</b> (sprints).</li>
<li><b>Draft issues</b> : brouillons dans le projet, convertibles en vraies issues.</li>
<li><b>Automatisations intégrées</b> (workflows) : définir le statut à l'ajout, passer à Done à la fermeture/fusion, <b>auto-add</b> depuis un dépôt selon un filtre, auto-archive. Plus GitHub Actions et l'API GraphQL.</li>
<li><b>Insights</b> : graphiques (burn-up, répartition) à partir des champs.</li>
<li>Modèles de projets (templates) pour réutiliser une configuration.</li>
</ul>
<h4>Autres outils de planification</h4>
<p>Labels, milestones, types d'issues, sous-issues, assignees. Les <b>Projects (classic)</b> sont l'ancienne version, remplacée par les Projects actuels.</p>`},

/* ───────────── D6 ───────────── */
{ id: 'l6-1', d: 'd6', min: 12, t: 'Authentification et accès',
html: `
<ul>
<li><b>2FA</b> (authentification à deux facteurs) : application TOTP, clé de sécurité / <b>passkey</b>, GitHub Mobile, SMS (moins sûr). Garde tes <b>codes de récupération</b>. Une organisation peut <b>exiger</b> la 2FA de ses membres.</li>
<li>Pour Git en HTTPS : pas de mot de passe de compte, mais un <b>personal access token (PAT)</b> — <i>classic</i> (portées larges) ou <b>fine-grained</b> (limité à des dépôts précis, permissions fines, expiration). Ou <b>SSH</b> avec une paire de clés. Ou le gestionnaire d'identifiants (Git Credential Manager).</li>
<li><b>SAML SSO</b> : les membres d'une organisation/entreprise s'authentifient via l'IdP de l'entreprise (Entra ID, Okta…). <b>SCIM</b> : provisioning automatique des comptes.</li>
<li><b>GitHub Apps</b> (permissions fines, jetons courts, recommandées) vs <b>OAuth Apps</b> (agissent au nom de l'utilisateur).</li>
<li><b>Deploy keys</b> : clé SSH donnant accès à <b>un seul</b> dépôt.</li>
</ul>`},
{ id: 'l6-2', d: 'd6', min: 12, t: 'Rôles et permissions',
html: `
<h4>Rôles sur un dépôt d'organisation (du plus faible au plus fort)</h4>
<ol class="steps">
<li><b>Read</b> : voir, cloner, ouvrir des issues et commenter.</li>
<li><b>Triage</b> : gérer issues et PR (labels, assignation, fermeture) <b>sans</b> droit d'écriture.</li>
<li><b>Write</b> : pousser du code, fusionner des PR.</li>
<li><b>Maintain</b> : gérer le dépôt sans accès aux actions sensibles/destructrices.</li>
<li><b>Admin</b> : accès complet, y compris paramètres, sécurité, suppression.</li>
</ol>
<p>Sur un dépôt <b>personnel</b>, il n'y a que le <b>propriétaire</b> et des <b>collaborateurs</b> (accès en écriture).</p>
<h4>Rôles d'organisation</h4>
<p><b>Owner</b> (contrôle total), <b>Member</b>, <b>Billing manager</b> (facturation seulement), <b>Security manager</b> (alertes de sécurité de tous les dépôts), <b>Moderators</b>, <b>Outside collaborators</b> (accès à certains dépôts sans être membres). Les <b>équipes</b> (teams, imbriquables) attribuent des accès à des groupes. Rôles personnalisés en Enterprise.</p>
<h4>Protéger les branches</h4>
<p><b>Branch protection rules</b> ou <b>rulesets</b> (plus récents : plusieurs règles cumulables, mode <i>evaluate</i>, ciblage par motif, niveau organisation) : exiger une PR, N approbations, review des CODEOWNERS, status checks verts, historique linéaire, commits signés, interdire le force push et la suppression.</p>
<h4>Administration</h4>
<p><b>Audit log</b> de l'organisation/entreprise, politiques d'entreprise, exigence de 2FA, gestion de la base de dépôts.</p>`},
{ id: 'l6-3', d: 'd6', min: 12, t: 'Sécurité du code et de la chaîne logistique',
html: `
<ul>
<li><b>Dependency graph</b> : liste les dépendances déclarées dans les manifestes.</li>
<li><b>Dependabot alerts</b> : avertissent d'une dépendance vulnérable (base GitHub Advisory Database).</li>
<li><b>Dependabot security updates</b> : ouvrent des PR qui mettent à jour la dépendance vulnérable.</li>
<li><b>Dependabot version updates</b> : PR régulières pour garder les dépendances à jour — configuré par <code>.github/dependabot.yml</code>.</li>
<li><b>Secret scanning</b> : détecte des jetons/clés poussés ; <b>push protection</b> bloque le push <b>avant</b> qu'un secret n'arrive dans le dépôt.</li>
<li><b>Code scanning</b> : analyse statique (moteur <b>CodeQL</b> ou outils tiers au format SARIF), souvent via Actions ; alertes dans l'onglet Security.</li>
<li><b>Security policy</b> : <code>SECURITY.md</code> explique comment signaler une vulnérabilité. <b>Repository security advisories</b> : discuter en privé et publier un avis (avec CVE).</li>
<li><b>GitHub Advanced Security</b> : désormais proposé en deux produits, <b>GitHub Secret Protection</b> et <b>GitHub Code Security</b>, pour les dépôts privés/internes d'organisations ; plusieurs fonctions sont gratuites sur les dépôts publics.</li>
</ul>
<div class="trap"><b>Piège</b> — Si un secret a fuité, le supprimer dans un nouveau commit ne suffit pas : il reste dans l'historique. Il faut <b>révoquer/renouveler</b> le secret en priorité.</div>`},

/* ───────────── D7 ───────────── */
{ id: 'l7-1', d: 'd7', min: 10, t: 'Open source et communauté',
html: `
<ul>
<li><b>Open source</b> : code public sous licence permettant usage, modification et redistribution (MIT, Apache-2.0, GPL…).</li>
<li><b>Fork</b> → branche → commits → <b>PR vers l'upstream</b> : le parcours de contribution standard quand on n'a pas l'accès en écriture. Garder son fork à jour : bouton <b>Sync fork</b> ou remote <code>upstream</code>.</li>
<li><b>good first issue</b> / <b>help wanted</b> : labels qui guident les nouveaux contributeurs.</li>
<li><b>Community profile</b> (Insights → Community Standards) : vérifie README, licence, CONTRIBUTING, code de conduite, modèles, SECURITY.</li>
<li><b>Explore</b>, <b>Trending</b>, <b>Topics</b>, <b>Collections</b> pour découvrir des projets ; <b>Stars</b> et <b>Follow</b> pour suivre.</li>
<li><b>GitHub Sponsors</b> : financer des développeurs et des projets open source (mensuel ou ponctuel), sans frais prélevés par GitHub sur les comptes personnels.</li>
<li><b>GitHub Marketplace</b> : Apps et Actions publiées par des tiers.</li>
<li><b>GitHub Skills</b> : cours interactifs dans des dépôts ; <b>GitHub Community</b> (forum), <b>GitHub Docs</b>, <b>GitHub Blog</b>, <b>Changelog</b>, <b>GitHub Universe</b> (conférence annuelle), <b>GitHub Education</b> / Student Developer Pack.</li>
</ul>
<h4>Être un bon membre de la communauté</h4>
<p>Lire CONTRIBUTING et le code de conduite, chercher les doublons avant d'ouvrir une issue, fournir une reproduction minimale, rester courtois, respecter les décisions des mainteneurs.</p>`}
];

/* Méthode d'apprentissage : sources */
window.METHOD = [
 { t: 'Pratique de récupération (testing effect)', s: 'Roediger & Karpicke, 2006, Psychological Science', p: 'Se tester retient bien mieux que relire. Après chaque leçon : questions de vérification, flashcards, QCM.' },
 { t: 'Répétition espacée', s: 'Cepeda et al., 2006, Psychological Bulletin', p: 'Revoir juste avant d\'oublier. Les flashcards suivent un algorithme proche de SM-2 : intervalles 1 → 3 → 7 → 16 jours…' },
 { t: 'Les deux techniques les plus utiles', s: 'Dunlosky et al., 2013, Psychological Science in the Public Interest', p: 'Sur 10 techniques étudiées, seules la pratique de tests et la pratique distribuée obtiennent une utilité « élevée ». Relire et surligner : « faible ».' },
 { t: 'Entrelacement (interleaving)', s: 'Rohrer & Taylor, 2007, Instructional Science', p: 'Mélanger les domaines dans une même session force à choisir la bonne notion. Le mode « Mixte » des QCM et l\'examen blanc l\'appliquent.' },
 { t: 'Difficultés désirables et feedback immédiat', s: 'Bjork & Bjork, 2011 ; Hattie & Timperley, 2007', p: 'Un effort de rappel, puis une explication tout de suite : chaque réponse fausse est expliquée et revient plus tard.' },
 { t: 'Apprendre en faisant', s: 'Ericsson et al., 1993 (pratique délibérée) ; Kolb, 1984', p: 'Les labs dans ton dépôt et le simulateur Git transforment les commandes et les écrans en gestes. On retient une action qu\'on a faite et ratée une fois.' },
 { t: 'Métacognition', s: 'Kornell & Bjork, 2008 ; Dunning & Kruger, 1999', p: 'Les sensations de maîtrise trompent. Le tableau de bord mesure ta maîtrise réelle par domaine, pondérée comme l\'examen.' }
];
