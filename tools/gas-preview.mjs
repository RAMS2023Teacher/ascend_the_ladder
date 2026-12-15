// Runs the packed app (dist/) with the real server code on a pretend Sheet, to check a build
// before it is pasted into Apps Script. npm run preview, then http://localhost:8081/?as=ari@school.test
// With no ?as= you are the deploying teacher. Data lasts until this stops.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { loadServer, OWNER } from '../tests/fake-gas.mjs';

const dist = new URL('../dist/', import.meta.url);
const file = (n) => readFileSync(new URL(n, dist), 'utf8');
const server = loadServer(dist);
server.api(OWNER, 'addSection', { name: 'Period 1', text: 'Ari, ari@school.test, 45\nBea, bea@school.test, 110\nCruz, cruz@school.test' });

const STUB = `<script>
window.google = { script: { run: (function make(ok, bad) { return {
  withSuccessHandler: function (f) { return make(f, bad); }, withFailureHandler: function (f) { return make(ok, f); },
  api: function (method, args) { fetch('/api' + location.search, { method: 'POST', body: JSON.stringify({ method: method, args: args }) }).then(function (r) { return r.text(); }).then(ok, bad); }
}; })() } };
</script>`;

createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  const as = url.searchParams.get('as') || OWNER;
  if (url.pathname === '/api') {
    let body = '';
    req.on('data', (c) => { body += c; }).on('end', () => {
      const { method, args } = JSON.parse(body);
      let out;
      try { out = { ok: true, data: server.api(as, method, JSON.parse(args)) }; } catch (e) { out = { ok: false, error: e.message }; }
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(out));
    });
    return;
  }
  const clean = (v) => String(v || '').replace(/[^\w .-]/g, '').slice(0, 40);
  const params = JSON.stringify({ view: clean(url.searchParams.get('view')), section: clean(url.searchParams.get('section')), link: 'http://localhost:8081/', land: clean(url.searchParams.get('land')) });
  const html = file('Index.html').replace(/<\?!= include_\('(\w+)'\) \?>/g, (_, n) => file(n + '.html')).replace('<?!= params ?>', params).replace('<head>', '<head>' + STUB);
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(html);
}).listen(Number(process.env.PORT) || 8081, () => console.log('Packed app: http://localhost:' + (Number(process.env.PORT) || 8081)));
