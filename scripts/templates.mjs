#!/usr/bin/env node
/*
 * Template library helper.
 *   node scripts/templates.mjs list [category|ratio|search words]   table of templates
 *   node scripts/templates.mjs show <id>                            details and scene order
 *   node scripts/templates.mjs use <id> [folder]                    copy the spec to folder/spec.json (default video/<id>)
 *   node scripts/templates.mjs markdown                             print the catalog as a markdown table
 * <id> can also be part of the name ("ghost ship", "ice").
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const idx = JSON.parse(fs.readFileSync(path.join(ROOT, 'templates/index.json'), 'utf8'));
const [cmd = 'list', ...rest] = process.argv.slice(2);
const q = rest.join(' ').toLowerCase().trim();

function find(query) {
  const t = idx.templates;
  return t.find((x) => x.id === query) || t.find((x) => x.name.toLowerCase() === query)
    || t.find((x) => x.id.includes(query.replace(/\s+/g, '-'))) || t.find((x) => x.name.toLowerCase().includes(query));
}

if (cmd === 'list') {
  const rows = idx.templates.filter((t) => !q || [t.id, t.name, t.category, t.format, t.style, t.type].join(' ').toLowerCase().includes(q));
  let cat = '';
  for (const t of rows) {
    if (t.category !== cat) { cat = t.category; console.log(`\n${cat}`); }
    console.log(`  ${t.id.padEnd(22)} ${t.format.padEnd(5)} ${String(t.seconds).padStart(3)} s  ${t.style.padEnd(17)} ${t.name}${t.fillIn ? '  [fill in]' : ''}`);
  }
  console.log(`\n${rows.length} of ${idx.templates.length} templates. "show <id>" for details, "use <id>" to start from one.`);
} else if (cmd === 'show') {
  const t = find(q);
  if (!t) { console.error(`No template matches "${q}". Run: node scripts/templates.mjs list`); process.exit(1); }
  console.log(`${t.name}  (${t.id})\n${t.summary}\nCategory: ${t.category} · ${t.format} · about ${t.seconds} s · style ${t.style}${t.fillIn ? ' · has [brackets] to fill in' : ''}`);
  console.log(`Scenes: ${t.scenes.join(' → ')}\nSpec: ${t.path}`);
} else if (cmd === 'use') {
  const [query, folder] = [rest[0] || '', rest[1]];
  const t = find(query.toLowerCase());
  if (!t) { console.error(`No template matches "${query}". Run: node scripts/templates.mjs list`); process.exit(1); }
  const dir = path.resolve(folder || path.join('video', t.id));
  fs.mkdirSync(dir, { recursive: true });
  const dest = path.join(dir, 'spec.json');
  if (fs.existsSync(dest)) { console.error(`${dest} already exists; pick another folder.`); process.exit(1); }
  fs.copyFileSync(path.join(ROOT, t.path), dest);
  console.log(`Copied "${t.name}" to ${dest}`);
} else if (cmd === 'markdown') {
  let cat = '';
  const out = [];
  for (const t of idx.templates) {
    if (t.category !== cat) { cat = t.category; out.push(`\n### ${cat}\n\n| id | Name | Ratio | Length | Style | Scenes |\n|---|---|---|---|---|---|`); }
    out.push(`| \`${t.id}\` | ${t.name}${t.fillIn ? ' ✎' : ''} | ${t.format} | ~${t.seconds} s | \`${t.style}\` | ${t.scenes.join(' → ')} |`);
  }
  console.log(out.join('\n').trim());
} else {
  console.error('Usage: node scripts/templates.mjs list|show|use|markdown ...');
  process.exit(1);
}
