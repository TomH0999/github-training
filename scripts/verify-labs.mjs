// Vérifie les labs avec GITHUB_TOKEN et écrit un rapport Markdown dans le résumé du workflow.
import { readFileSync, appendFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';

const require = createRequire(import.meta.url);
const { verifyLab } = require('../docs/checks.js');
const ctx = { window: {} };
vm.runInNewContext(readFileSync(new URL('../docs/data-labs.js', import.meta.url), 'utf8'), ctx);
const labs = ctx.window.LABS;

const repo = process.env.GITHUB_REPOSITORY;
const token = process.env.GITHUB_TOKEN;
let md = `# Avancement des labs — ${repo}\n\n| Lab | Vérification | Résultat |\n|---|---|---|\n`;
let done = 0, auto = 0;
for (const [n, lab] of labs.entries()) {
  const name = `${String(n + 1).padStart(2, '0')} ${lab.t}`;
  if (!lab.checks.length) { md += `| ${name} | à vérifier toi-même sur le site | — |\n`; continue; }
  auto++;
  const res = await verifyLab(repo, token, lab);
  const ok = res.every(r => r.ok);
  if (ok) done++;
  res.forEach((r, i) => { md += `| ${i ? '' : name} | ${r.label} | ${r.ok ? '✅' : '❌'}${r.err ? ' ' + r.err : ''} |\n`; });
  console.log(`${ok ? 'OK ' : '...'} ${name}`);
}
md += `\n**${done} / ${auto} labs vérifiables terminés.** Coche-les aussi sur le site pour mettre à jour ton tableau de bord.\n`;
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, md); else console.log(md);
