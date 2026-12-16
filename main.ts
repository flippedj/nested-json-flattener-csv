import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const file = readdirSync(inDir).find((f) => f.endsWith('.in'));
const rows = JSON.parse(readFileSync(inDir + '/' + file, 'utf8'));

const quoteRe = /[",\r\n]/;
function quote(s) {
  return quoteRe.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;
}

// Provisional column indices in first-seen order; remapped after sorting.
const colIndex = Object.create(null);
const colNames = [];
const rowPairs = new Array(rows.length);

function walk(obj, prefix, pairs) {
  for (const key in obj) {
    const v = obj[key];
    const name = prefix === '' ? key : prefix + '.' + key;
    if (typeof v === 'string') {
      let idx = colIndex[name];
      if (idx === undefined) { idx = colNames.length; colIndex[name] = idx; colNames.push(name); }
      pairs.push(idx, quote(v));
    } else if (v !== null && typeof v === 'object') {
      if (Array.isArray(v)) {
        let idx = colIndex[name];
        if (idx === undefined) { idx = colNames.length; colIndex[name] = idx; colNames.push(name); }
        pairs.push(idx, quote(JSON.stringify(v)));
      } else {
        walk(v, name, pairs);
      }
    } else {
      let idx = colIndex[name];
      if (idx === undefined) { idx = colNames.length; colIndex[name] = idx; colNames.push(name); }
      pairs.push(idx, v === null ? '' : '' + v);
    }
  }
}

for (let r = 0; r < rows.length; r++) {
  const pairs = [];
  walk(rows[r], '', pairs);
  rowPairs[r] = pairs;
}

const sorted = colNames.slice().sort();
const n = sorted.length;
const remap = new Int32Array(n);
for (let i = 0; i < n; i++) remap[colIndex[sorted[i]]] = i;

const out = new Array(rows.length + 1);
out[0] = sorted.map(quote).join(',');
for (let r = 0; r < rows.length; r++) {
  const cells = new Array(n).fill('');
  const pairs = rowPairs[r];
  for (let i = 0; i < pairs.length; i += 2) cells[remap[pairs[i]]] = pairs[i + 1];
  out[r + 1] = cells.join(',');
}

writeFileSync(outDir + '/' + file.slice(0, -3) + '.out', out.join('\n') + '\n');
