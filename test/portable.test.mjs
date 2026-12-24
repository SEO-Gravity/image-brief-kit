import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { checkPixels, imageInfo } from '../web/image-info.mjs';
import { compose, validate, defaults, styles, englishStyles, readProject } from '../web/core.mjs';

test('standalone page blocks connections and pins the exact embedded script', async () => {
  const page = await readFile(new URL('../Image-Brief-Kit.html', import.meta.url), 'utf8');
  const code = page.split('<script type="module">')[1].split('</script>')[0];
  const hash = createHash('sha256').update(code).digest('base64');
  assert.ok(page.includes("script-src 'sha256-" + hash + "'"));
  assert.match(page, /connect-src 'none'/);
  assert.doesNotMatch(page, /innerHTML|eval\(|XMLHttpRequest|sendBeacon|localStorage|document\.cookie/);
  const ids = [...page.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length);
  for (const [, id] of code.matchAll(/(?:\$|bind)\('([\w-]+)'/g)) assert.ok(ids.includes(id), id);
});

test('both languages use the same style keys and preserve user text', () => {
  assert.deepEqual([...styles.keys()], [...englishStyles.keys()]);
  for (const style of styles.keys()) {
    const brief = { ...defaults, style, subject: 'Paper boat', details: '', language: 'en' };
    assert.match(compose(brief), /^Create one square image\.\nPaper boat/);
    assert.doesNotMatch(compose(brief), /[а-яА-Я]|undefined/);
  }
  assert.throws(() => validate({...defaults, language:'unsupported'}));
});

test('projects reject extra fields, private key patterns and unexpected URLs', async () => {
  const project = JSON.parse(await readFile(new URL('../examples/night.json', import.meta.url)));
  for (const field of ['__proto__', 'constructor', 'endpoint', 'key', 'confirm']) {
    assert.throws(() => readProject({ ...project, [field]: 'extra' }));
    assert.throws(() => readProject({ ...project, brief: { ...project.brief, [field]: 'extra' } }));
  }
  const fake = ['sk', 'x'.repeat(30)].join('-');
  assert.throws(() => compose({ ...defaults, subject: fake }));
  assert.throws(() => validate({ ...defaults, details: fake }));
});

test('bounded PNG, JPEG and WebP headers identify dimensions before decoding', async () => {
  const jpeg = await readFile(new URL('../docs/preview.jpg', import.meta.url));
  assert.deepEqual(imageInfo(jpeg, 'image/jpeg'), {width:1280, height:720});
  const header = Buffer.from('89504e470d0a1a0a0000000d494844520000040000000400','hex');
  assert.deepEqual(imageInfo(header, 'image/png'), {width:1024, height:1024});
  const webp = Buffer.from('524946460000000057454250565038580a00000000000000ff0300ff0100','hex');
  assert.deepEqual(imageInfo(webp, 'image/webp'), {width:1024, height:512});
  const lossless = Buffer.from('5249464600000000574542505650384c050000002f00000000','hex');
  assert.deepEqual(imageInfo(lossless, 'image/webp'), {width:1, height:1});
  const lossy = Buffer.from('524946460000000057454250565038200a0000000000009d012a20003000','hex');
  assert.deepEqual(imageInfo(lossy, 'image/webp'), {width:32, height:48});
  header.writeUInt32BE(50000,16);
  assert.throws(() => imageInfo(header, 'image/png'), /dimensions/);
  assert.throws(() => imageInfo(jpeg, 'image/webp'));
  assert.throws(() => imageInfo(new Uint8Array(1), 'image/jpeg'));
  for (const [w,h] of [[0,5],[5000,3500],[8193,1]]) assert.throws(() => checkPixels(w,h));
});
