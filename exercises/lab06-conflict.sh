#!/usr/bin/env bash
# Lab 06 — prépare un conflit de fusion volontaire.
# À lancer depuis la racine du dépôt, sur main à jour, sans modification en cours.
set -euo pipefail

if [ -n "$(git status --porcelain)" ]; then
  echo "Ta copie de travail n'est pas propre : committe ou remise (git stash) d'abord." >&2
  exit 1
fi

git switch main
git pull --ff-only || true

git switch -c conflict-a
echo "Ligne modifiée par la branche A" > exercises/conflict.txt
git commit -am "Lab 06 : modification A"

git switch main
git switch -c conflict-b
echo "Ligne modifiée par la branche B" > exercises/conflict.txt
git commit -am "Lab 06 : modification B"

git switch conflict-a
cat <<'MSG'

Prêt. Tu es sur conflict-a. À toi :
  1. git merge conflict-b          -> CONFLIT attendu
  2. ouvre exercises/conflict.txt, remplace tout par une ligne contenant le mot « resolu »,
     par exemple : Conflit resolu : je garde A et B
  3. git add exercises/conflict.txt
  4. git commit
  5. git push -u origin conflict-a, puis ouvre une PR vers main et fusionne-la
Pour annuler à tout moment : git merge --abort
MSG
