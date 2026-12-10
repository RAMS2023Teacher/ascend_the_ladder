// Packs the app into the only kinds of file Apps Script accepts (.gs and .html), in dist/.
// Run: npm run build. Then paste each file in dist/ into the Apps Script project (see README).
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const at = (p) => fileURLToPath(new URL('../' + p, import.meta.url));
const read = (p) => readFileSync(at(p), 'utf8');
rmSync(at('dist'), { recursive: true, force: true });
mkdirSync(at('dist'));

// The shared files become plain Apps Script: the same text, without import and export.
const asGs = (p, note) => `// Built from ${p} by tools/build.mjs. Change that file, not this one.\n` + note +
  read(p).replace(/^import [^;]+;\n/gm, '').replace(/^export /gm, '');
writeFileSync(at('dist/Content.gs'), asGs('src/shared/content.js', ''));
writeFileSync(at('dist/Logic.gs'), asGs('src/shared/logic.js', ''));
copyFileSync(at('gas/Code.gs'), at('dist/Code.gs'));
copyFileSync(at('gas/appsscript.json'), at('dist/appsscript.json'));
copyFileSync(at('gas/Index.html'), at('dist/Index.html'));

const app = await build({ entryPoints: [at('src/main.js')], bundle: true, minify: true, format: 'iife', write: false, target: 'es2020', legalComments: 'none', define: { DEMO: 'false' } });
const js = app.outputFiles[0].text;
if (js.includes('ascend.demo.v1')) throw new Error('The demo store (src/data/local.js) got into the Apps Script bundle. Check the DEMO test in src/main.js.');
const css = (await build({ stdin: { contents: read('css/app.css'), loader: 'css' }, minify: true, write: false })).outputFiles[0].text;
writeFileSync(at('dist/Styles.html'), `<style>\n${css}</style>\n`);

// Apps Script rewrites inline JavaScript on its way to the browser, which has broken bundles
// before. So the code travels as base64 text, which nothing rewrites, and a few plain lines
// decode and run it. The text is wrapped into short lines because a paste into the Apps Script
// editor has arrived cut short before; the check says so on screen instead of a blank page.
const b64 = Buffer.from(js, 'utf8').toString('base64');
const wrapped = b64.replace(/(.{4000})/g, '$1\n');
writeFileSync(at('dist/App.html'), `<script type="text/plain" id="atl-app">\n${wrapped}\n</script>
<script>
(function () {
  var text = document.getElementById('atl-app').textContent.replace(/\\s+/g, '');
  if (text.length !== ${b64.length}) {
    document.getElementById('app').innerHTML = '<div class="card join"><h1>The App file was not pasted completely.</h1><p>It has ' + text.length + ' of ${b64.length} characters. In the Apps Script editor, open App, delete everything, and paste the whole App.html file again. Then publish a new version.</p><p>Students: this is not your fault. Tell your teacher.</p></div>';
    return;
  }
  var bin = atob(text), bytes = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  var s = document.createElement('script');
  s.textContent = new TextDecoder('utf-8').decode(bytes);
  document.body.appendChild(s);
})();
</script>
`);
console.log('dist/ is ready: App.html ' + Math.round(b64.length / 1024) + ' KB');
