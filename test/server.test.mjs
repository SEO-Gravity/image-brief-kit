import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, rm, readdir, readFile, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, relative} from 'node:path';
import {randomUUID} from 'node:crypto';
import {once} from 'node:events';
import {makeServer} from '../src/server.mjs';
import {defaults} from '../web/core.mjs';

async function fixture(t,generate,limit,outputDir){
  const server=makeServer(generate,limit,outputDir);
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>{server.closeAllConnections();server.close();});
  const base='http://127.0.0.1:'+server.address().port;
  const get=path=>fetch(base+path);
  const state=await(await get('/session')).json();
  const post=(body={},headers={},signal)=>fetch(base+'/generate',{
    signal,method:'POST',headers:{Origin:base,'X-Session':state.session,'Content-Type':'application/json',...headers},
    body:JSON.stringify({id:randomUUID(),brief:defaults,confirm:true,...body})
  });
  return {state,post,get};
}
test('demo starts offline and has no API path that can spend',async t=>{
  const {state,post,get}=await fixture(t,null);
  assert.equal(state.enabled,false);
  assert.equal((await post()).status,403);
  const page=await get('/');
  assert.match(page.headers.get('content-security-policy'),/connect-src 'self'/);
  assert.match(await page.text(),/SEO-gravity.ru/);
  for (const path of ['/style.css','/app.mjs','/core.mjs','/sample.mjs','/locale.mjs','/image-info.mjs']) assert.equal((await get(path)).status,200);
  assert.equal((await get('/package.json')).status,404);
});
test('unconfirmed and malformed jobs fail before a provider is contacted',async t=>{
  let calls=0;
  const {post}=await fixture(t,async()=>{++calls;return {};});
  for(const entry of [{confirm:false},{id:null},{brief:{...defaults,extra:1}},{brief:{...defaults,model:'other'}}])
    assert.equal((await post(entry)).status,400);
  assert.equal((await post({brief:'x'.repeat(17000)})).status,413);
  for(const extra of [{Origin:'null'},{'X-Session':'missing'},{'Content-Type':'text/plain'}])
    assert.equal((await post({},extra)).status,403);
  assert.equal(calls,0);
});
test('a submitted request id cannot be replayed',async t=>{
  const id=randomUUID();let calls=0;
  const {post}=await fixture(t,async b=>{++calls;assert.equal(b.subject,defaults.subject);return {png:'ok'};});
  assert.deepEqual(await(await post({id})).json(),{png:'ok'});
  assert.equal((await post({id})).status,409);assert.equal(calls,1);
});
test('four generations may overlap, a fifth does not spend and slots are released', {timeout:5000}, async t=>{
  const ready=Promise.withResolvers(),release=Promise.withResolvers();
  let calls=0;
  const {post,get}=await fixture(t,async()=>{
    if (++calls===4) ready.resolve();
    await release.promise;
    return {};
  });
  const first=Array.from({length:4},()=>post());
  await ready.promise;
  try {
    assert.equal((await post()).status,409);
    assert.equal(calls,4);
    assert.equal((await (await get('/session')).json()).remaining,1);
  } finally { release.resolve(); }
  for(const response of await Promise.all(first)) assert.equal(response.status,200);
  assert.equal((await post()).status,200);
  assert.equal((await post()).status,429);
  assert.equal(calls,5);
});

test('session limit remains atomic when four are sent together', async t=>{
  let calls=0;
  const {post}=await fixture(t,async()=>{calls++;return {};},2);
  const responses=await Promise.all(Array.from({length:4},()=>post()));
  assert.deepEqual(responses.map(r=>r.status).sort(),[200,200,429,429]);
  assert.equal(calls,2);
});

test('stopping one request reaches only that provider, stopping all releases capacity', {timeout:5000}, async t=>{
  const start=Promise.withResolvers(), firstStop=Promise.withResolvers(), allStopped=Promise.withResolvers();
  let calls=0,stopped=0;
  const {post,get}=await fixture(t,async(brief,signal)=>{
    if (++calls === 5) return {};
    if (calls === 4) start.resolve();
    await once(signal,'abort');
    if (++stopped===1) firstStop.resolve();
    if (stopped===4) allStopped.resolve();
    signal.throwIfAborted();
  });
  const controllers=Array.from({length:4},()=>new AbortController());
  const requests=controllers.map(c=>assert.rejects(post({},{},c.signal),{name:'AbortError'}));
  await start.promise;
  controllers[0].abort();
  await firstStop.promise;
  assert.equal(stopped,1);
  controllers.slice(1).forEach(c=>c.abort());
  await Promise.all([...requests,allStopped.promise]);
  assert.equal((await (await get('/session')).json()).remaining,1);
  assert.equal((await post()).status,200);
  assert.equal(stopped,4);
  assert.equal(calls,5);
});

const png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=';
async function tempOutput(t) {
  const dir=await mkdtemp(join(tmpdir(),'ibk-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  return dir;
}

test('autosave keeps original bytes, distinct files and successful siblings after a failure', async t=>{
  const root=await tempOutput(t);
  const {post,get}=await fixture(t,async b=>{
    if (b.subject==='failed') throw Error();
    return {png};
  },4,root);
  const variants=['../unsafe-name','failed','a','a'];
  const results=await Promise.all(variants.map(subject=>post({brief:{...defaults,subject}})));
  const files=new Set();
  for(const [index,response] of results.entries()) {
    if(index===1) {assert.equal(response.status,502);continue;}
    const file=(await response.json()).saved;
    assert.match(relative(root,file),/^\d{4}-\d{2}-\d{2}[\\/]\d{2}-\d{2}-\d{2}-[0-9a-f-]{36}\.png$/);
    assert.equal((await readFile(file)).toString('base64'),png);
    assert.equal((await get('/'+relative(root,file))).status,404);
    files.add(file);
  }
  assert.equal(files.size,3);
  assert.equal((await readdir(root,{recursive:true})).filter(n=>n.endsWith('.png')).length,3);
});

test('disk errors return the original image, never retry or expose paths', async t=>{
  const root=await tempOutput(t);
  const file=join(root,'read-only');
  await writeFile(file,'sentinel');
  let calls=0;
  const {post}=await fixture(t,async()=>{calls++;return {png};},2,file);
  assert.deepEqual(await (await post()).json(),{png,saved:null});
  assert.equal(await readFile(file,'utf8'),'sentinel');
  assert.equal(calls,1);
});
test('internal failures never echo a request, session or key',async t=>{
  const {post}=await fixture(t,async()=>{throw Error('test-only-sensitive-message');});
  const result=await post();assert.equal(result.status,502);
  assert.doesNotMatch(await result.text(),/test-only-sensitive-message/);
});

test('only submitted requests count and failures cannot trigger an automatic retry', async t => {
  let calls = 0;
  const {post, get} = await fixture(t, async () => { calls++; throw Error('timeout'); }, 1);
  const remaining = async () => (await (await get('/session')).json()).remaining;
  assert.equal(1, await remaining());
  assert.equal((await post({confirm:false})).status, 400);
  assert.equal((await post({}, {'Sec-Fetch-Site': 'cross-site'})).status, 403);
  assert.equal((await post({id:'-'.repeat(36)})).status, 400);
  assert.equal(1, await remaining());
  assert.equal((await post()).status, 502);
  assert.equal(0, await remaining());
  assert.equal((await post()).status, 429);
  assert.equal(calls, 1);
});

test('server exposes only public assets and a local session, never project or source files', async t => {
  const {get} = await fixture(t, null);
  for (const path of ['/.env', '/.git/config', '/src/server.mjs', '/docs/API.ru.md', '/web/index.html']) {
    assert.equal((await get(path)).status, 404);
  }
  const session = await get('/session');
  assert.equal(session.headers.get('cache-control'), 'no-store');
  assert.equal(session.headers.get('access-control-allow-origin'), null);
  assert.deepEqual(Object.keys(await session.json()).sort(), ['enabled','remaining','session']);
  for (const n of [0, -1, 1001, 0.1, '1']) assert.throws(() => makeServer(null,n));
});
