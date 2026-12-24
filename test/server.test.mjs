import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {once} from 'node:events';
import {makeServer} from '../src/server.mjs';
import {defaults} from '../web/core.mjs';

async function fixture(t,generate,limit){
  const server=makeServer(generate,limit);
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>{server.closeAllConnections();server.close();});
  const base='http://127.0.0.1:'+server.address().port;
  const get=path=>fetch(base+path);
  const state=await(await get('/session')).json();
  const post=(body={},headers={})=>fetch(base+'/generate',{
    method:'POST',headers:{Origin:base,'X-Session':state.session,'Content-Type':'application/json',...headers},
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
test('a parallel request is refused until the first is done',async t=>{
  const ready=Promise.withResolvers(),release=Promise.withResolvers();
  const {post}=await fixture(t,async()=>{ready.resolve();await release.promise;return {};});
  const first=post();await ready.promise;
  try {assert.equal((await post()).status,409);}
  finally{release.resolve();}
  assert.equal((await first).status,200);
  assert.equal((await post()).status,200);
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
