import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {compose,validate,defaults,frames,crop,readProject,customSize,previewSize,generationSizes,validGenerationSize} from '../web/core.mjs';
test('example is portable across saves',async()=>{
  const ex=JSON.parse(await readFile(new URL('../examples/night.json',import.meta.url)));
  const migrated = readProject(ex);
  assert.equal(migrated.version, 2);
  assert.deepEqual(migrated.custom, { w: 780, h: 440 });
  assert.deepEqual(migrated.positions, { ...ex.positions, custom: 50 });
  assert.deepEqual(migrated.brief, {...ex.brief, size: defaults.size});
  const updated = { ...migrated, custom: { w: 1200, h: 630 } };
  assert.deepEqual(readProject(JSON.parse(JSON.stringify(updated))), updated);
  assert.throws(() => readProject({ ...updated, version: 3 }));
  assert.throws(() => readProject({ ...updated, custom: { w: 0, h: 600 } }));
  for(const bad of [{version:2},{positions:{}},{positions:{...ex.positions,square:101}},{url:'extra'},{brief:null}])
    assert.throws(()=>readProject({...ex,...bad}));
});
test('only recognized brief fields and levels are accepted',()=>{
  for(const bad of [{subject:' '},{model:'???'},{quality:'ultra'},{credential:'extra'},{subject:'x'.repeat(2001)},{style:'missing'},{details:9}])
    assert.throws(()=>validate({...defaults,...bad}));
});
test('prompt preview has no undefined fields and supports custom styles',()=>{
  assert.match(compose(defaults),/Шелкография/);
  const a=compose({...defaults,style:'custom',details:'Свет сверху.'});
  assert.match(a,/Свет сверху/);
  assert.doesNotMatch(a,/Шелкография|undefined/);
});
test('square source fits three output ratios without stretching',()=>{
  const [wide,square,story]=frames.map(f=>crop(1600,1600,f));
  assert.deepEqual([wide.w,wide.h,wide.y],[1600,900,350]);
  assert.equal(square.retained,100);assert.equal(square.axis,null);
  assert.deepEqual([story.x,story.w,story.h],[350,900,1600]);
  assert.ok(story.enlarged);assert.ok(!wide.enlarged);
});
test('crop never crosses the source boundary',()=>{
  for(const f of frames) for(const [w,h] of [[1200,630],[9,16],[1024,1024],[7,1],[1,8],[3961,3501]]){
    for(const n of [0,.175,.5,1]){
      const q=crop(w,h,f,n);
      assert.ok(q.x>=0&&q.y>=0&&q.w+q.x<=w+1e-8&&q.h+q.y<=h+1e-8);
      assert.ok(Math.abs(q.w/q.h-f.w/f.h)<1e-9);
    }
  }
  for(const v of [-1,1.1,NaN])assert.throws(()=>crop(12,13,frames[0],v));
});

test('custom frame accepts bounded integer dimensions only', () => {
  for (const pair of [[64, 64], [4096, 3906], [4000, 4000], [1200, 630]]) {
    const [w, h] = pair;
    assert.deepEqual(customSize({ w, h }), { w, h });
  }
  for (const w of [63, 4097, 100.5, '780', null, NaN]) {
    assert.throws(() => customSize({ w, h: 200 }));
  }
  for (const value of [null, {}, { w: 4096, h: 4096 }, { w: 100, h: 200, extra: true }]) {
    assert.throws(() => customSize(value));
  }
});

test('preview size is capped independently of full PNG dimensions', () => {
  assert.deepEqual(previewSize(frames[2], 1280), { w: 720, h: 1280 });
  for (const { w, h } of [...frames, { w: 4096, h: 64 }]) {
    assert.deepEqual(previewSize({w,h}, Infinity), {w,h});
    const thumb = previewSize({w,h}, 128);
    assert.ok(thumb.w >= 1 && thumb.h >= 1 && Math.max(thumb.w,thumb.h) <= 128);
  }
});

test('all 33 presets have exact aspect ratios and valid API dimensions', () => {
  assert.equal(Object.keys(generationSizes).length, 10);
  const sizes = new Set();
  for (const [ratio, choices] of Object.entries(generationSizes)) {
    const [a,b] = ratio.split(':').map(Number);
    for (const size of choices) {
      const [w,h] = size.split('x').map(Number);
      assert.equal(w*b,h*a, size);
      assert.ok(validGenerationSize(size),size);
      assert.equal(validate({...defaults,size}).size,size);
      sizes.add(size);
    }
  }
  assert.equal(sizes.size,33);
  for (const required of ['3840x2160','2160x3840','2880x2880']) assert.ok(sizes.has(required));
});

test('server and portable checks distinguish API dimensions from crop dimensions', () => {
  for (const size of ['1024x640','1536x512','512x1536','3200x2560']) assert.ok(validGenerationSize(size));
  for (const size of ['4096x4096','3840x2176','3856x1408','2880x2896','1600x512','512x1600',
    '1024x624','1000x1000','01024x1024','1024X1024','1024x1024 ','1024x1024\n', null, [], {}, 1024]) {
    assert.equal(validGenerationSize(size),false);
    assert.throws(()=>validate({...defaults,size}));
  }
  assert.match(compose({...defaults,size:'3840x2160'}),/^Создай одно горизонтальное изображение/);
  assert.match(compose({...defaults,size:'2160x3840', language:'en'}),/^Create one portrait image/);
});

test('v2 projects keep the API size and independent crop, old examples default to square',async()=>{
  for (const name of ['cassette','escape','ramen']) {
    const old = JSON.parse(await readFile(new URL('../examples/gallery/'+name+'.json',import.meta.url)));
    const data = readProject(old);
    assert.equal(data.brief.size,'1024x1024');
    data.brief.size = '3840x2160';
    assert.deepEqual(readProject(JSON.parse(JSON.stringify(data))),data);
    assert.throws(()=>readProject({...data,brief:{...data.brief,size:'4096x4096'}}));
  }
});
