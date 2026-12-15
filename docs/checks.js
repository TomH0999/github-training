/* Vérification des labs via l'API REST GitHub. Utilisé par le site (navigateur) et par scripts/verify-labs.mjs (Node). */
(function (root) {
  function b64utf8(s) {
    const bin = atob(s.replace(/\n/g, ''));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  function make(repo, token) {
    const base = 'https://api.github.com/repos/' + repo;
    return async function api(path) {
      const h = { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
      if (token) h.Authorization = 'Bearer ' + token;
      const r = await fetch(base + path, { headers: h });
      if (r.status === 404) return null;
      if (!r.ok) throw new Error('HTTP ' + r.status + ' sur ' + path);
      return r.json();
    };
  }
  async function runCheck(api, c) {
    switch (c.k) {
      case 'file': {
        const j = await api('/contents/' + c.path.split('/').map(encodeURIComponent).join('/') + (c.ref ? '?ref=' + encodeURIComponent(c.ref) : ''));
        if (!j || !j.content) return false;
        const txt = b64utf8(j.content);
        if (c.has && !txt.toLowerCase().includes(c.has.toLowerCase())) return false;
        if (c.notHas && txt.includes(c.notHas)) return false;
        return true;
      }
      case 'label': return !!(await api('/labels/' + encodeURIComponent(c.name)));
      case 'issue': {
        const j = await api('/issues?state=all&per_page=50&labels=' + encodeURIComponent(c.labelName));
        return !!j && j.some(i => !i.pull_request);
      }
      case 'milestone': { const j = await api('/milestones?state=all'); return !!j && j.length > 0; }
      case 'branch': return !!(await api('/branches/' + c.name));
      case 'pr': {
        const j = await api('/pulls?state=closed&per_page=100');
        const re = c.bodyRe ? new RegExp(c.bodyRe, 'i') : null;
        return !!j && j.some(p => p.merged_at && (!re || re.test(p.body || '')));
      }
      case 'runs': { const j = await api('/actions/runs?per_page=1'); return !!j && j.total_count >= (c.min || 1); }
      case 'release': { const j = await api('/releases?per_page=5'); return !!j && j.length > 0; }
      case 'repo': { const j = await api(''); return !!j && !!j[c.field]; }
    }
    return false;
  }
  async function verifyLab(repo, token, lab) {
    const api = make(repo, token);
    const out = [];
    for (const c of lab.checks) {
      try { out.push({ label: c.label, ok: await runCheck(api, c) }); }
      catch (e) { out.push({ label: c.label, ok: false, err: e.message }); }
    }
    return out;
  }
  const exp = { verifyLab, b64utf8 };
  if (typeof module !== 'undefined' && module.exports) module.exports = exp; else root.LabChecks = exp;
})(typeof window !== 'undefined' ? window : globalThis);
