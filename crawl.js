// Pede ao servidor local (modo mirror) todos os assets referenciados nos arquivos já salvos.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, 'site');
const BASE = 'http://localhost:4321';

function walk(d, out = []) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) walk(p, out);
    else if (!f.endsWith('.__meta.json')) out.push(p);
  }
  return out;
}

(async () => {
  for (let round = 0; round < 3; round++) {
    const urls = new Set();
    for (const f of walk(ROOT)) {
      if (!/\.(html|css|js)$|__(login|privacidade|termos)$|index\.html$/.test(f) && !/[\\/](login|privacidade|termos)$/.test(f)) continue;
      const s = fs.readFileSync(f, 'utf8').replace(/&amp;/g, '&').replace(/\\u0026/g, '&');
      for (const m of s.matchAll(/(?:src|href)="(\/[^"#]+)"/g)) urls.add(m[1]);
      for (const m of s.matchAll(/srcset="([^"]+)"/gi))
        for (const part of m[1].split(',')) urls.add(part.trim().split(/\s+/)[0]);
      for (const m of s.matchAll(/url\(["']?(\/[^)"']+)["']?\)/g)) urls.add(m[1]);
      for (const m of s.matchAll(/["'](\/(?:landing|_next\/static\/media|_next\/static\/chunks|_next\/static\/css)\/[^"'\\\s)]+)/g)) urls.add(m[1]);
    }
    let fetched = 0, bad = [];
    for (const u of urls) {
      if (!u.startsWith('/') || u.startsWith('//')) continue;
      const r = await fetch(BASE + u);
      await r.arrayBuffer();
      fetched++;
      if (!r.ok) bad.push(r.status + ' ' + u);
    }
    console.log(`round ${round}: ${fetched} urls, ${bad.length} falhas`);
    if (bad.length) console.log(bad.slice(0, 20).join('\n'));
  }
})();
