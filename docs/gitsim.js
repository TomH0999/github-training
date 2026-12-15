/* Simulateur Git pédagogique : un modèle simplifié mais fidèle (index, commits, branches, fusion à trois voies, distant). */
(function () {
  let seq = 0;
  const hex = () => Math.random().toString(16).slice(2, 9).padEnd(7, '0');
  const clone = o => JSON.parse(JSON.stringify(o));
  const eq = (a, b) => JSON.stringify(sortObj(a)) === JSON.stringify(sortObj(b));
  function sortObj(o) { const r = {}; Object.keys(o || {}).sort().forEach(k => r[k] = o[k]); return r; }

  function Repo() {
    this.init = false; this.work = {}; this.index = {}; this.commits = {}; this.heads = {}; this.HEAD = 'main';
    this.merging = null; this.conflicts = []; this.remote = null; this.rheads = {}; this.upstream = {}; this.tags = {}; this.stash = [];
    this.R = { heads: {} }; // dépôt distant simulé (partage le pool de commits)
  }
  const P = Repo.prototype;
  P.head = function () { return this.heads[this.HEAD] || null; };
  P.tree = function (sha) { return sha && this.commits[sha] ? this.commits[sha].tree : {}; };
  P.mk = function (tree, msg, parents) { const id = hex(); this.commits[id] = { tree: clone(tree), msg, parents: parents.filter(Boolean), t: ++seq }; return id; };
  P.anc = function (sha) { const s = new Set(); const q = sha ? [sha] : []; while (q.length) { const c = q.shift(); if (s.has(c)) continue; s.add(c); (this.commits[c]?.parents || []).forEach(p => q.push(p)); } return s; };
  P.base = function (a, b) { const A = this.anc(a); const q = [b]; const seen = new Set(); while (q.length) { const c = q.shift(); if (A.has(c)) return c; if (seen.has(c)) continue; seen.add(c); (this.commits[c]?.parents || []).forEach(p => q.push(p)); } return null; };
  P.ignored = function (f) {
    const gi = (this.work['.gitignore'] || '').split('\n').map(s => s.trim()).filter(Boolean);
    return gi.some(p => p === f || (p.startsWith('*.') && f.endsWith(p.slice(1))) || (p.endsWith('/') && f.startsWith(p)));
  };
  P.resolve = function (ref) {
    if (!ref) return null;
    let m = ref.match(/^(.*)~(\d+)$/), n = 0; if (m) { ref = m[1]; n = +m[2]; } else if (ref.endsWith('^')) { ref = ref.slice(0, -1); n = 1; }
    let sha = ref === 'HEAD' ? this.head() : this.heads[ref] || this.rheads[ref] || this.tags[ref] || Object.keys(this.commits).find(k => k.startsWith(ref) && ref.length >= 4) || null;
    while (sha && n-- > 0) sha = this.commits[sha].parents[0] || null;
    return sha;
  };
  P.dirty = function () {
    const ht = this.tree(this.head()); const st = [], un = [], ut = [];
    new Set([...Object.keys(this.index), ...Object.keys(ht)]).forEach(f => { if (this.index[f] !== ht[f]) st.push(f); });
    Object.keys(this.index).forEach(f => { if (this.work[f] !== this.index[f]) un.push(f); });
    Object.keys(this.work).forEach(f => { if (!(f in this.index) && !this.ignored(f)) ut.push(f); });
    return { st, un, ut };
  };

  function tok(line) { const out = []; let m; const re = /"([^"]*)"|'([^']*)'|(\S+)/g; while ((m = re.exec(line))) out.push(m[1] ?? m[2] ?? m[3]); return out; }

  /* Exécute une ligne. Retourne [{t:'out'|'err'|'ok'|'hint', s}] et éventuellement un code d'erreur pédagogique. */
  P.run = function (line) {
    const o = []; const out = s => o.push({ t: 'out', s }), err = (s, code, hint) => { o.push({ t: 'err', s }); if (hint) o.push({ t: 'hint', s: 'Astuce : ' + hint }); o.code = code; }, ok = s => o.push({ t: 'ok', s });
    line = line.trim(); if (!line) return o;
    const red = line.match(/^echo\s+(?:"([^"]*)"|'([^']*)'|(.*?))\s*(>>?)\s*(\S+)$/);
    if (red) { const txt = red[1] ?? red[2] ?? red[3]; const f = red[5]; this.work[f] = red[4] === '>>' && this.work[f] != null ? this.work[f] + '\n' + txt : txt; return o; }
    const a = tok(line); const cmd = a[0];
    if (cmd === 'ls') { const fs = Object.keys(this.work).sort(); out((a[1] === '-a' && this.init ? '.git  ' : '') + (fs.join('  ') || '(dossier vide)')); return o; }
    if (cmd === 'cat') { if (!(a[1] in this.work)) err('cat: ' + a[1] + ': Aucun fichier ou dossier de ce type'); else out(this.work[a[1]]); return o; }
    if (cmd === 'touch') { a.slice(1).forEach(f => { if (!(f in this.work)) this.work[f] = ''; }); return o; }
    if (cmd === 'rm') { a.slice(1).forEach(f => delete this.work[f]); return o; }
    if (cmd === 'pwd') { out('/home/toi/projet'); return o; }
    if (cmd !== 'git') { err(cmd + ': commande introuvable', 'cmd', 'commandes disponibles : help'); return o; }
    const sub = a[1]; const args = a.slice(2);
    if (!sub) { out('usage: git <commande> [<args>]'); return o; }
    if (sub === 'init') { if (this.init) { out('Dépôt Git existant réinitialisé dans /home/toi/projet/.git/'); return o; } this.init = true; this.heads = {}; this.HEAD = 'main'; out('Dépôt Git vide initialisé dans /home/toi/projet/.git/'); return o; }
    if (sub === 'config' || sub === '--version' || sub === 'help') { out(sub === '--version' ? 'git version 2.47.0 (simulé)' : ''); return o; }
    if (!this.init) { err('fatal: not a git repository (or any of the parent directories): .git', 'norepo', 'lance d\'abord git init (ou clone un dépôt).'); return o; }
    const cur = this.HEAD;
    switch (sub) {
      case 'status': {
        const { st, un, ut } = this.dirty();
        out('Sur la branche ' + cur + (this.merging ? '\nVous avez des chemins non fusionnés. (corrigez les conflits puis lancez "git commit")' : ''));
        if (!this.head()) out('\nAucun commit pour le moment');
        if (this.upstream[cur] && this.rheads['origin/' + cur]) {
          const l = this.anc(this.head()), r = this.anc(this.rheads['origin/' + cur]);
          const ahead = [...l].filter(x => !r.has(x)).length, behind = [...r].filter(x => !l.has(x)).length;
          if (ahead || behind) out('Votre branche ' + (ahead && behind ? 'et \'origin/' + cur + '\' ont divergé (' + ahead + ' et ' + behind + ' commits).' : ahead ? 'est en avance sur \'origin/' + cur + '\' de ' + ahead + ' commit(s).' : 'est en retard sur \'origin/' + cur + '\' de ' + behind + ' commit(s).'));
          else out('Votre branche est à jour avec \'origin/' + cur + '\'.');
        }
        if (this.conflicts.length) out('\nChemins non fusionnés :\n' + this.conflicts.map(f => '\tmodifié des deux côtés : ' + f).join('\n'));
        const stx = st.filter(f => !this.conflicts.includes(f));
        if (stx.length) ok('\nModifications qui seront validées :\n' + stx.map(f => '\t' + (f in this.index ? (f in this.tree(this.head()) ? 'modifié :      ' : 'nouveau fichier : ') : 'supprimé :     ') + f).join('\n'));
        const unx = un.filter(f => !this.conflicts.includes(f));
        if (unx.length) err('\nModifications qui ne seront pas validées :\n' + unx.map(f => '\t' + (f in this.work ? 'modifié :      ' : 'supprimé :     ') + f).join('\n'));
        if (ut.length) err('\nFichiers non suivis :\n' + ut.map(f => '\t' + f).join('\n'));
        if (!st.length && !un.length && !ut.length && !this.conflicts.length) out('rien à valider, la copie de travail est propre');
        return o;
      }
      case 'add': {
        if (!args.length) { err('Rien de spécifié, rien n\'a été ajouté.', 'addnone', 'précise un fichier, ou « . » pour tout.'); return o; }
        for (const f of args) {
          if (f === '.' || f === '-A' || f === '--all') {
            Object.keys(this.work).forEach(w => { if (!this.ignored(w) || w in this.index) this.index[w] = this.work[w]; });
            Object.keys(this.index).forEach(i => { if (!(i in this.work)) delete this.index[i]; });
            this.conflicts = this.conflicts.filter(c => this.work[c] && this.work[c].includes('<<<<<<<'));
          } else if (f in this.work) {
            if (this.ignored(f) && !(f in this.index)) { err('Les chemins suivants sont ignorés par un de vos fichiers .gitignore :\n' + f, 'ignored', 'c\'est voulu : ce fichier ne doit pas être versionné.'); continue; }
            this.index[f] = this.work[f]; this.conflicts = this.conflicts.filter(c => c !== f);
            if (this.work[f].includes('<<<<<<<')) o.push({ t: 'hint', s: 'Attention : ' + f + ' contient encore des marqueurs de conflit.' });
          } else if (f in this.index) delete this.index[f];
          else err("fatal: le chemin '" + f + "' ne correspond à aucun fichier", 'pathspec', 'vérifie le nom avec ls.');
        }
        return o;
      }
      case 'commit': {
        if (this.conflicts.length) { err('error: Committing is not possible because you have unmerged files.\nfatal: Exiting because of an unresolved conflict.', 'unmerged', 'édite les fichiers en conflit, retire les marqueurs, puis git add.'); return o; }
        if (args.includes('-a') || args.includes('-am')) Object.keys(this.index).forEach(f => { if (f in this.work) this.index[f] = this.work[f]; else delete this.index[f]; });
        const mi = args.findIndex(x => x === '-m' || x === '-am'); let msg = mi >= 0 ? args[mi + 1] : null;
        if (args.includes('--amend')) { const h = this.head(); if (!h) { err('fatal: rien à corriger'); return o; } const c = this.commits[h]; const id = this.mk(this.index, msg || c.msg, c.parents); this.heads[cur] = id; out('[' + cur + ' ' + id + '] ' + (msg || c.msg) + ' (amend)'); return o; }
        if (!msg && this.merging) msg = "Merge branch '" + this.mergingName + "'";
        if (!msg) { err('Abandon de la validation dû à un message de validation vide.', 'nomsg', 'utilise git commit -m "ton message".'); return o; }
        if (eq(this.index, this.tree(this.head())) && !this.merging) { const d = this.dirty(); err(d.un.length || d.ut.length ? 'aucune modification n\'a été ajoutée à la validation (utilisez "git add")' : 'rien à valider, la copie de travail est propre', 'nothing', d.un.length || d.ut.length ? 'il faut d\'abord indexer avec git add.' : null); return o; }
        const id = this.mk(this.index, msg, [this.head(), this.merging]); const root = !this.head();
        this.heads[cur] = id; this.merging = null; this.mergingName = null;
        out('[' + cur + (root ? ' (racine-commit)' : '') + ' ' + id + '] ' + msg); return o;
      }
      case 'log': {
        let sha = this.head(); if (!sha) { err("fatal: votre branche actuelle '" + cur + "' ne contient encore aucun commit", 'nolog'); return o; }
        const list = [...this.anc(sha)].sort((x, y) => this.commits[y].t - this.commits[x].t);
        const deco = id => { const r = []; Object.entries(this.heads).forEach(([b, s]) => s === id && r.push(b === cur ? 'HEAD -> ' + b : b)); Object.entries(this.rheads).forEach(([b, s]) => s === id && r.push(b)); Object.entries(this.tags).forEach(([b, s]) => s === id && r.push('tag: ' + b)); return r.length ? ' (' + r.join(', ') + ')' : ''; };
        out(list.map(id => (args.includes('--oneline') ? id : 'commit ' + id) + deco(id) + (args.includes('--oneline') ? ' ' : '\n    ') + this.commits[id].msg + (this.commits[id].parents.length > 1 ? (args.includes('--oneline') ? '' : '\n    (commit de fusion)') : '')).join(args.includes('--oneline') ? '\n' : '\n\n'));
        return o;
      }
      case 'branch': {
        if (!args.length || args[0] === '-a' || args[0] === '-v') { const bs = Object.keys(this.heads); if (!bs.includes(cur)) bs.push(cur); out(bs.sort().map(b => (b === cur ? '* ' : '  ') + b).join('\n') + (args[0] === '-a' ? '\n' + Object.keys(this.rheads).map(r => '  remotes/' + r).join('\n') : '')); return o; }
        if (args[0] === '-d' || args[0] === '-D') {
          const b = args[1]; if (!(b in this.heads)) { err("error: branche '" + b + "' non trouvée."); return o; }
          if (b === cur) { err("error: impossible de supprimer la branche '" + b + "' extraite", 'delcur', 'bascule d\'abord sur une autre branche.'); return o; }
          if (args[0] === '-d' && !this.anc(this.head()).has(this.heads[b])) { err("error: la branche '" + b + "' n'est pas totalement fusionnée.", 'unmergedbranch', 'fusionne-la, ou force avec -D si tu acceptes de perdre ses commits.'); return o; }
          out('Branche ' + b + ' supprimée (précédemment ' + this.heads[b] + ').'); delete this.heads[b]; return o;
        }
        if (!this.head()) { err("fatal: nom d'objet invalide : '" + cur + "'.", 'nocommit', 'fais un premier commit avant de créer une branche.'); return o; }
        if (args[0] in this.heads) { err("fatal: une branche nommée '" + args[0] + "' existe déjà."); return o; }
        this.heads[args[0]] = this.head(); return o;
      }
      case 'switch': case 'checkout': {
        let create = false, name = args[0];
        if (args[0] === '-c' || args[0] === '-b') { create = true; name = args[1]; }
        if (sub === 'checkout' && (args[0] === '--' || (args.length === 1 && name in this.work && !(name in this.heads)))) { const f = args[0] === '--' ? args[1] : name; if (f in this.index) this.work[f] = this.index[f]; return o; }
        if (!name) { err('fatal: nom de branche manquant'); return o; }
        if (create) { if (name in this.heads) { err("fatal: une branche nommée '" + name + "' existe déjà."); return o; } if (!this.head()) { this.HEAD = name; out("Basculement sur la nouvelle branche '" + name + "'"); return o; } this.heads[name] = this.head(); this.HEAD = name; out("Basculement sur la nouvelle branche '" + name + "'"); return o; }
        if (!(name in this.heads)) {
          if (this.rheads['origin/' + name]) { this.heads[name] = this.rheads['origin/' + name]; this.upstream[name] = true; } else { err("fatal: référence invalide : " + name, 'noref', 'pour créer la branche : git switch -c ' + name); return o; }
        }
        if (name === cur) { out("Déjà sur '" + name + "'"); return o; }
        if (this.merging) { err('error: vous devez d\'abord résoudre votre index actuel (fusion en cours)', 'merging', 'termine la fusion ou git merge --abort.'); return o; }
        const ht = this.tree(this.head()), nt = this.tree(this.heads[name]); const d = this.dirty(); const dirty = [...new Set([...d.st, ...d.un])];
        const clash = dirty.filter(f => ht[f] !== nt[f]);
        if (clash.length) { err('error: Vos modifications locales aux fichiers suivants seraient écrasées par l\'extraction :\n\t' + clash.join('\n\t') + '\nVeuillez valider ou remiser vos modifications avant de basculer de branche.', 'dirtyswitch', 'git commit ou git stash, puis réessaie.'); return o; }
        const w = {}, i = clone(nt); Object.assign(w, nt);
        dirty.forEach(f => { if (f in this.work) w[f] = this.work[f]; else delete w[f]; if (f in this.index) i[f] = this.index[f]; else delete i[f]; });
        Object.keys(this.work).forEach(f => { if (!(f in this.index) && !(f in ht)) w[f] = this.work[f]; });
        this.work = w; this.index = i; this.HEAD = name; out("Basculement sur la branche '" + name + "'"); return o;
      }
      case 'merge': {
        if (args[0] === '--abort') { if (!this.merging) { err('fatal: pas de fusion en cours'); return o; } this.merging = null; this.conflicts = []; this.index = clone(this.tree(this.head())); Object.assign(this.work, this.index); ok('Fusion annulée.'); return o; }
        const name = args[0]; const t = this.resolve(name); const h = this.head();
        if (!t) { err('merge: ' + name + ' - rien de tel à fusionner', 'noref'); return o; }
        if (this.merging) { err('fatal: Vous n\'avez pas terminé votre fusion (MERGE_HEAD existe).', 'merging', 'termine (git add + git commit) ou git merge --abort.'); return o; }
        const d = this.dirty(); if (d.st.length || d.un.length) { err('error: Vos modifications locales seraient écrasées par la fusion. Validez ou remisez-les.', 'dirtymerge', 'git commit ou git stash avant de fusionner.'); return o; }
        return this._merge(o, h, t, name, out, ok);
      }
      case 'remote': {
        if (!args.length || args[0] === '-v') { if (this.remote) out('origin\t' + this.remote + ' (fetch)\norigin\t' + this.remote + ' (push)'); return o; }
        if (args[0] === 'add') { if (this.remote) { err('error: le distant origin existe déjà.'); return o; } this.remote = args[2]; return o; }
        err('sous-commande non simulée'); return o;
      }
      case 'push': {
        if (!this.remote) { err("fatal: 'origin' does not appear to be a git repository", 'noremote', 'ajoute un distant : git remote add origin <url>'); return o; }
        const force = args.includes('--force') || args.includes('-f'); const u = args.includes('-u') || args.includes('--set-upstream');
        const pos = args.filter(x => !x.startsWith('-')); const b = pos[1] || cur;
        if (!pos.length && !this.upstream[cur]) { err("fatal: La branche courante " + cur + " n'a pas de branche amont.\nPour pousser la branche courante et définir le distant comme amont, utilisez\n\n    git push --set-upstream origin " + cur, 'noupstream', 'la première fois : git push -u origin ' + cur); return o; }
        const l = this.heads[b]; if (!l) { err("error: src refspec " + b + " ne correspond à aucun"); return o; }
        const r = this.R.heads[b];
        if (r && !this.anc(l).has(r) && !force) { err(" ! [rejected]        " + b + " -> " + b + " (fetch first)\nerror: impossible de pousser des références vers '" + this.remote + "'\nastuce : Les mises à jour ont été rejetées car le distant contient du travail que\nastuce : vous n'avez pas en local. Intégrez d'abord les changements distants\nastuce : (par exemple 'git pull ...') avant de pousser à nouveau.", 'rejected', 'git pull, résous les conflits éventuels, puis git push. Jamais --force sur une branche partagée.'); return o; }
        if (force && r && !this.anc(l).has(r)) o.push({ t: 'hint', s: 'Attention : push forcé — les commits distants absents en local sont perdus pour tout le monde.' });
        this.R.heads[b] = l; this.rheads['origin/' + b] = l; if (u) this.upstream[b] = true;
        out('To ' + this.remote + '\n   ' + (r ? r + '..' + l : ' * [new branch]') + '  ' + b + ' -> ' + b + (u ? "\nla branche '" + b + "' est paramétrée pour suivre 'origin/" + b + "'." : '')); return o;
      }
      case 'fetch': {
        if (!this.remote) { err("fatal: 'origin' does not appear to be a git repository", 'noremote'); return o; }
        const lines = []; Object.entries(this.R.heads).forEach(([b, s]) => { if (this.rheads['origin/' + b] !== s) lines.push('   ' + b + ' -> origin/' + b); this.rheads['origin/' + b] = s; });
        out(lines.length ? 'Depuis ' + this.remote + '\n' + lines.join('\n') : ''); return o;
      }
      case 'pull': {
        if (!this.remote) { err("fatal: 'origin' does not appear to be a git repository", 'noremote'); return o; }
        if (!this.upstream[cur] && !args.length) { err("Il n'y a pas d'information de suivi pour la branche courante.", 'noupstream', 'git pull origin ' + cur + ' ou configure l\'amont avec git push -u.'); return o; }
        const d = this.dirty(); if (d.st.length || d.un.length) { err('error: Vos modifications locales seraient écrasées par la fusion.', 'dirtymerge', 'committe ou remise (stash) d\'abord.'); return o; }
        this.run('git fetch'); const t = this.rheads['origin/' + cur]; if (!t) { err('fatal: pas de branche distante ' + cur); return o; }
        out('Depuis ' + this.remote + '\n * branch  ' + cur + ' -> FETCH_HEAD');
        return this._merge(o, this.head(), t, 'origin/' + cur, out, ok);
      }
      case 'restore': {
        const staged = args.includes('--staged'); const fs = args.filter(x => !x.startsWith('--'));
        fs.forEach(f => { if (staged) { const ht = this.tree(this.head()); if (f in ht) this.index[f] = ht[f]; else delete this.index[f]; } else if (f in this.index) this.work[f] = this.index[f]; else err("error: le chemin '" + f + "' ne correspond à aucun fichier connu de git", 'pathspec'); });
        return o;
      }
      case 'rm': {
        const cached = args.includes('--cached'); args.filter(x => !x.startsWith('-')).forEach(f => { if (!(f in this.index)) { err("fatal: le chemin '" + f + "' ne correspond à aucun fichier", 'pathspec'); return; } delete this.index[f]; if (!cached) delete this.work[f]; out("rm '" + f + "'"); }); return o;
      }
      case 'diff': {
        const staged = args.includes('--staged') || args.includes('--cached');
        const A = staged ? this.tree(this.head()) : this.index, B = staged ? this.index : this.work; const res = [];
        new Set([...Object.keys(A), ...Object.keys(B)]).forEach(f => { if (!staged && !(f in this.index)) return; if (A[f] === B[f]) return; const ol = (A[f] ?? '').split('\n'), nl = (B[f] ?? '').split('\n'); res.push('diff --git a/' + f + ' b/' + f + '\n--- a/' + f + '\n+++ b/' + f + '\n' + ol.filter(x => !nl.includes(x) && x !== '').map(x => '-' + x).concat(nl.filter(x => !ol.includes(x) && x !== '').map(x => '+' + x)).join('\n')); });
        out(res.join('\n')); return o;
      }
      case 'revert': {
        const sha = this.resolve(args[0]); if (!sha) { err('fatal: révision invalide', 'noref'); return o; }
        const d = this.dirty(); if (d.st.length || d.un.length) { err('error: vos modifications locales seraient écrasées par revert.', 'dirtymerge'); return o; }
        const c = this.commits[sha]; const pt = this.tree(c.parents[0]); const nt = clone(this.tree(this.head()));
        new Set([...Object.keys(pt), ...Object.keys(c.tree)]).forEach(f => { if (pt[f] === c.tree[f]) return; if (pt[f] === undefined) delete nt[f]; else nt[f] = pt[f]; });
        const id = this.mk(nt, 'Revert "' + c.msg + '"', [this.head()]); this.heads[cur] = id; this.index = clone(nt); Object.keys(this.work).forEach(f => { if (!(f in nt) && f in this.tree(sha)) delete this.work[f]; }); Object.assign(this.work, nt);
        out('[' + cur + ' ' + id + '] Revert "' + c.msg + '"'); return o;
      }
      case 'reset': {
        const mode = args.find(x => x.startsWith('--')) || '--mixed'; const target = this.resolve(args.find(x => !x.startsWith('--')) || 'HEAD');
        if (!target) { err('fatal: argument ambigu', 'noref'); return o; }
        if (args.length === 1 && !args[0].startsWith('-') && args[0] in this.index) { const ht = this.tree(this.head()); this.index[args[0]] = ht[args[0]]; return o; }
        if (this.upstream[cur] && this.rheads['origin/' + cur] && this.anc(this.head()).has(this.rheads['origin/' + cur]) && !this.anc(target).has(this.rheads['origin/' + cur])) o.push({ t: 'hint', s: 'Attention : tu réécris un historique déjà poussé. Sur une branche partagée, préfère git revert.' });
        this.heads[cur] = target; const t = this.tree(target);
        if (mode === '--hard') { Object.keys(this.index).forEach(f => delete this.work[f]); this.index = clone(t); Object.assign(this.work, t); out('HEAD est maintenant à ' + target + ' ' + this.commits[target].msg); }
        else if (mode === '--mixed') this.index = clone(t);
        return o;
      }
      case 'stash': {
        if (args[0] === 'pop' || args[0] === 'apply') { const s = args[0] === 'pop' ? this.stash.pop() : this.stash[this.stash.length - 1]; if (!s) { err('Aucune entrée de remisage trouvée.'); return o; } Object.entries(s.w).forEach(([f, v]) => v === null ? delete this.work[f] : this.work[f] = v); Object.entries(s.i).forEach(([f, v]) => v === null ? delete this.index[f] : this.index[f] = v); ok('Modifications réappliquées.' + (args[0] === 'pop' ? ' Entrée supprimée de la pile.' : '')); return o; }
        if (args[0] === 'list') { out(this.stash.map((s, i) => 'stash@{' + i + '}: WIP sur ' + s.b).reverse().join('\n')); return o; }
        const d = this.dirty(); const fs = [...new Set([...d.st, ...d.un])]; if (!fs.length) { out('Pas de modifications locales à sauver'); return o; }
        const ht = this.tree(this.head()); const s = { w: {}, i: {}, b: cur };
        fs.forEach(f => { s.w[f] = f in this.work ? this.work[f] : null; s.i[f] = f in this.index ? this.index[f] : null; if (f in ht) { this.work[f] = ht[f]; this.index[f] = ht[f]; } else { delete this.work[f]; delete this.index[f]; } });
        this.stash.push(s); out('Copie de travail et état de l\'index sauvegardés dans WIP sur ' + cur); return o;
      }
      case 'tag': { if (!args.length) { out(Object.keys(this.tags).sort().join('\n')); return o; } const n = args.filter(x => !x.startsWith('-'))[0]; if (!this.head()) { err('fatal: pas de commit'); return o; } this.tags[n] = this.head(); return o; }
      case 'show': { const sha = this.resolve(args[0] || 'HEAD'); if (!sha) { err('fatal: révision invalide'); return o; } const c = this.commits[sha]; out('commit ' + sha + '\n    ' + c.msg + '\n\nFichiers : ' + Object.keys(c.tree).join(', ')); return o; }
      case 'clone': err('Dans ce simulateur, le dépôt est déjà cloné. Utilise git remote -v.', 'clone'); return o;
    }
    err("git: '" + sub + "' n'est pas une commande git (dans ce simulateur).", 'unknown', 'tape help pour la liste.'); return o;
  };

  P._merge = function (o, h, t, name, out, ok) {
    const cur = this.HEAD;
    if (!h) { this.heads[cur] = t; this.index = clone(this.tree(t)); Object.assign(this.work, this.index); out('Avance rapide'); return o; }
    if (this.anc(h).has(t)) { out('Déjà à jour.'); return o; }
    if (this.anc(t).has(h)) { const nt = this.tree(t); Object.keys(this.index).forEach(f => { if (!(f in nt)) delete this.work[f]; }); this.heads[cur] = t; this.index = clone(nt); Object.assign(this.work, nt); out('Mise à jour ' + h + '..' + t + '\nAvance rapide (fast-forward)'); return o; }
    const B = this.tree(this.base(h, t)), A = this.tree(h), T = this.tree(t); const res = {}; const conf = [];
    new Set([...Object.keys(B), ...Object.keys(A), ...Object.keys(T)]).forEach(f => {
      const b = B[f], x = A[f], y = T[f]; let v;
      if (x === y) v = x; else if (x === b) v = y; else if (y === b) v = x;
      else { conf.push(f); v = '<<<<<<< HEAD\n' + (x ?? '') + '\n=======\n' + (y ?? '') + '\n>>>>>>> ' + name; }
      if (v !== undefined) res[f] = v;
    });
    Object.keys(A).forEach(f => { if (!(f in res)) delete this.work[f]; });
    Object.assign(this.work, res);
    if (conf.length) {
      this.index = clone(res); conf.forEach(f => this.index[f] = A[f]); this.conflicts = conf; this.merging = t; this.mergingName = name;
      conf.forEach(f => o.push({ t: 'err', s: 'CONFLIT (contenu) : Conflit de fusion dans ' + f }));
      o.push({ t: 'err', s: 'La fusion automatique a échoué ; réglez les conflits et validez le résultat.' }); o.push({ t: 'hint', s: 'Astuce : cat ' + conf[0] + ', puis echo "contenu final" > ' + conf[0] + ', git add, git commit.' }); o.code = 'conflict';
      return o;
    }
    this.index = clone(res); const id = this.mk(res, "Merge branch '" + name + "' into " + cur, [h, t]); this.heads[cur] = id;
    out('Fusion réalisée par la stratégie \'ort\'.\n[' + cur + ' ' + id + "] Merge branch '" + name + "'"); return o;
  };

  /* Missions */
  function base(r, files, msg) { r.init = true; r.work = clone(files); r.index = clone(files); const id = r.mk(files, msg || 'Commit initial', []); r.heads.main = id; r.HEAD = 'main'; return id; }
  function withRemote(r) { r.remote = 'https://github.com/toi/projet.git'; r.R.heads.main = r.heads.main; r.rheads['origin/main'] = r.heads.main; r.upstream.main = true; }
  const M = [
    { id: 'm1', min: 6, t: 'Premier dépôt, premier commit', intro: 'Le dossier contient README.md mais ce n\'est pas encore un dépôt Git. Crée le dépôt et fais un premier commit contenant README.md.',
      setup: r => { r.work = { 'README.md': '# Mon projet' }; }, goal: r => !!r.heads.main && 'README.md' in r.tree(r.heads.main),
      hint: 'git init → git add README.md → git commit -m "..."', sol: ['git init', 'git status', 'git add README.md', 'git commit -m "Premier commit"'] },
    { id: 'm2', min: 6, t: 'Indexer seulement ce qu\'il faut', intro: 'a.txt et b.txt sont modifiés. Fais un commit qui contient SEULEMENT la modification de a.txt ; b.txt doit rester modifié, hors commit.',
      setup: r => { base(r, { 'a.txt': 'Bonjour', 'b.txt': 'Brouillon' }); r.work['a.txt'] = 'Bonjour le monde'; r.work['b.txt'] = 'Brouillon v2 (pas fini)'; },
      goal: r => { const t = r.tree(r.head()); return t['a.txt'] === 'Bonjour le monde' && t['b.txt'] === 'Brouillon' && r.work['b.txt'] === 'Brouillon v2 (pas fini)'; },
      hint: 'git add a.txt (pas « git add . »), puis git commit. Vérifie avec git status.', sol: ['git status', 'git add a.txt', 'git commit -m "Met à jour a.txt"', 'git status'] },
    { id: 'm3', min: 8, t: 'Branche de fonctionnalité et fusion', intro: 'Crée la branche feature/login, ajoute un fichier login.txt dans un commit, reviens sur main et fusionne la branche.',
      setup: r => base(r, { 'index.html': '<h1>Accueil</h1>' }), goal: r => r.HEAD === 'main' && 'feature/login' in r.heads && 'login.txt' in r.tree(r.heads.main),
      hint: 'git switch -c feature/login, echo "..." > login.txt, add, commit, git switch main, git merge feature/login', sol: ['git switch -c feature/login', 'echo "formulaire" > login.txt', 'git add login.txt', 'git commit -m "Ajoute le login"', 'git switch main', 'git merge feature/login', 'git log --oneline'] },
    { id: 'm4', min: 10, t: 'Résoudre un conflit de fusion', intro: 'main et feature ont modifié la même ligne de config.txt. Fusionne feature dans main et résous le conflit en gardant port=3000.',
      setup: r => { base(r, { 'config.txt': 'port=8080' }); r.run('git switch -c feature'); r.run('echo "port=3000" > config.txt'); r.run('git commit -am "Port 3000"'); r.run('git switch main'); r.run('echo "port=9090" > config.txt'); r.run('git commit -am "Port 9090"'); },
      goal: r => { const c = r.commits[r.head()]; return c.parents.length === 2 && !r.conflicts.length && !r.tree(r.head())['config.txt'].includes('<<<') && r.tree(r.head())['config.txt'].includes('3000'); },
      hint: 'git merge feature → cat config.txt → echo "port=3000" > config.txt → git add config.txt → git commit', sol: ['git merge feature', 'cat config.txt', 'echo "port=3000" > config.txt', 'git add config.txt', 'git commit -m "Fusionne feature"'] },
    { id: 'm5', min: 8, t: 'Push refusé : le distant a avancé', intro: 'Tu as un commit local à pousser, mais une collègue a poussé avant toi. Pousse ton travail sans écraser le sien.',
      setup: r => { base(r, { 'app.js': 'v1' }); withRemote(r); const c2 = r.mk({ 'app.js': 'v1', 'collegue.txt': 'son travail' }, 'Travail de la collègue', [r.heads.main]); r.R.heads.main = c2; r.run('echo "ma fonction" > moi.txt'); r.run('git add moi.txt'); r.run('git commit -m "Mon travail"'); r._c2 = c2; },
      goal: r => { const rh = r.R.heads.main; const s = r.anc(rh); return s.has(r._c2) && [...s].some(x => r.commits[x].msg === 'Mon travail'); },
      hint: 'git push (refusé) → git pull → git push', sol: ['git push', 'git pull', 'git log --oneline', 'git push'] },
    { id: 'm6', min: 8, t: 'Ne jamais committer un secret', intro: 'Tu as indexé app.js ET secret.env (qui contient une clé). Désindexe secret.env, ajoute-le à .gitignore, puis committe app.js et .gitignore.',
      setup: r => { base(r, { 'app.js': 'console.log(1)' }); r.work['app.js'] = 'console.log(2)'; r.work['secret.env'] = 'API_KEY=sk_live_123'; r.run('git add .'); },
      goal: r => { const t = r.tree(r.head()); return t['app.js'] === 'console.log(2)' && !('secret.env' in t) && (t['.gitignore'] || '').includes('secret.env') && !('secret.env' in r.index); },
      hint: 'git restore --staged secret.env, echo "secret.env" > .gitignore, git add .gitignore app.js, git commit', sol: ['git status', 'git restore --staged secret.env', 'echo "secret.env" > .gitignore', 'git add .', 'git status', 'git commit -m "Met à jour app.js et ignore secret.env"'] },
    { id: 'm7', min: 8, t: 'Annuler proprement un commit poussé', intro: 'Le dernier commit « Supprime la config », déjà poussé, a cassé l\'app. Annule-le SANS réécrire l\'historique partagé, puis pousse.',
      setup: r => { base(r, { 'config.txt': 'mode=prod', 'app.js': 'v1' }); r.run('echo "v2" > app.js'); r.run('git commit -am "Améliore app"'); r.run('git rm config.txt'); r.run('git commit -m "Supprime la config"'); withRemote(r); r._bad = r.head(); },
      goal: r => r.tree(r.head())['config.txt'] === 'mode=prod' && r.anc(r.head()).has(r._bad) && r.R.heads.main === r.heads.main,
      hint: 'git revert HEAD puis git push (pas git reset, l\'historique est partagé)', sol: ['git log --oneline', 'git revert HEAD', 'git push'] },
    { id: 'm8', min: 8, t: 'Mettre de côté avec stash', intro: 'Tu as des modifications en cours sur main. Urgence : crée la branche hotfix depuis main, committe fix.txt dessus, reviens sur main et récupère tes modifications en cours.',
      setup: r => { base(r, { 'page.html': '<p>v1</p>' }); r.work['page.html'] = '<p>v2 en cours</p>'; },
      goal: r => r.HEAD === 'main' && 'hotfix' in r.heads && 'fix.txt' in r.tree(r.heads.hotfix) && r.tree(r.heads.hotfix)['page.html'] === '<p>v1</p>' && r.work['page.html'] === '<p>v2 en cours</p>',
      hint: 'git stash → git switch -c hotfix → commit → git switch main → git stash pop', sol: ['git stash', 'git switch -c hotfix', 'echo "correctif" > fix.txt', 'git add fix.txt', 'git commit -m "Correctif"', 'git switch main', 'git stash pop'] }
  ];
  window.GitSim = { Repo, missions: M };
})();
