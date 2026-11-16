import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(import.meta.dirname, '..');

test('Typecraft index.html matches src/build.py assembly and passes syntax checks', () => {
  const buildFiles = ['00_core','10_audio','20_glyphs','30_shaders','40_scene','50_letters','60_physics','70_particles','80_input','85_motion','90_timeline','95_export','97_storage','98_ui','99_main','99_end'];
  const head = fs.readFileSync(path.join(root, 'src', 'head.html'), 'utf8').replaceAll('\r\n', '\n');
  const js = buildFiles.map((f) => fs.readFileSync(path.join(root, 'src', 'js', `${f}.js`), 'utf8').replaceAll('\r\n', '\n')).join('\n');
  const expected = head + js + '\n</script>\n</body>\n</html>\n';
  const actual = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replaceAll('\r\n', '\n');

  assert.equal(actual, expected, 'index.html must stay in sync with python src/build.py');
  assert.doesNotThrow(() => new vm.Script(js), 'Concatenated bundle JS must parse cleanly');

  assert.doesNotMatch(js, /window\.claude\.use/, 'Dead window.claude.use references must be removed');
  assert.match(js, /revokeExportPreviewUrl/, 'Export preview URL revocation present');
  assert.match(js, /titleSpan\.append\(document\.createTextNode/, 'Project modal escapes project names safely');
  assert.match(actual, /onerror=/, 'Three.js CDN load error handler present');

  const jsonLdScripts = [...actual.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)];
  assert.ok(jsonLdScripts.length >= 1, 'JSON-LD structured data expected');
  for (const m of jsonLdScripts) {
    assert.doesNotThrow(() => JSON.parse(m[1].trim()), 'JSON-LD must parse');
  }
});

test('Typecraft multi-page assets and config files exist', () => {
  for (const f of ['about.html', 'contact.html', 'privacy.html', 'terms.html', 'guides/index.html', 'robots.txt', 'sitemap.xml']) {
    assert.ok(fs.existsSync(path.join(root, f)), `${f} must exist`);
  }
});
