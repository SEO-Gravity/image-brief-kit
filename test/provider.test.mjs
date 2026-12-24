import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defaults,compose,generationSizes,models,levels} from '../web/core.mjs';
import {openAI,buildRequest,estimatedMicros} from '../src/providers/openai.mjs';
const png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=';
test('missing key fails before any request',()=>assert.throws(()=>openAI('')));
test('single request uses the preview text and explicit image parameters',async()=>{
  let calls=0;
  const provider=openAI('mock',async(url,init)=>{
    ++calls;assert.equal(url,'https://api.openai.com/v1/images/generations');
    assert.equal(init.redirect,'error');assert.equal(init.method,'POST');
    assert.deepEqual(JSON.parse(init.body),{model:'gpt-image-2.6-flare',quality:'low',n:1,size:'1024x1024',output_format:'png',prompt:compose(defaults)});
    return Response.json({data:[{b64_json:png}],usage:{total_tokens:12},other:'secret'});
  });
  assert.deepEqual(await provider(defaults),{png,tokens:12});assert.equal(calls,1);
  assert.throws(()=>buildRequest({...defaults,n:10}));
});
for(const [status,code,re] of [[401,'invalid_api_key',/ключ/],[403,'forbidden',/модели/],[429,'credit_balance_exhausted',/остаток/],[429,'rate_limit_exceeded',/Limits/],[500,'unknown',/Usage/]]){
  test('handles '+code+' without retry or copying provider text',async()=>{
    let calls=0;
    const provider=openAI('mock',async()=>{
      ++calls;return Response.json({error:{code,message:'private'}},{status});
    });
    await assert.rejects(provider(defaults),e=>e.status===status&&re.test(e.message)&&!e.message.includes('private'));
    assert.equal(calls,1);
  });
}
test('missing and non-PNG results do not reach the canvas',async()=>{
  for (const data of [null,{}, {data:[{b64_json:'Zm9v'}]}]){
    await assert.rejects(openAI('mock',async()=>Response.json(data))(defaults),/PNG/);
  }
});

test('estimates are in microdollars and require a consistent text-to-PNG breakdown', async () => {
  const usage = { input_tokens: 200, output_tokens: 824, total_tokens: 1024,
    input_tokens_details: {text_tokens:200, image_tokens:0},
    output_tokens_details: {text_tokens:0, image_tokens:824} };
  assert.equal(estimatedMicros(usage), 25720);
  assert.equal(Math.floor(100000000 / estimatedMicros(usage)), 3888);
  assert.equal(estimatedMicros({total_tokens:1024}), null);
  assert.equal(estimatedMicros({...usage, input_tokens_details:{image_tokens:200,text_tokens:0}}), null);
  assert.equal(estimatedMicros({...usage, output_tokens_details:{image_tokens:800,text_tokens:24}}), null);
  assert.equal(estimatedMicros({...usage, total_tokens:1025}), null);
  const call = openAI('mock',async () => Response.json({data:[{b64_json:png}],usage}));
  assert.deepEqual(await call(defaults), { png, tokens:1024, micros:25720 });
});

test('reject unbounded responses, malformed types and invalid PNG dimensions', async () => {
  const header = Buffer.from(png, 'base64');
  header.writeUInt32BE(99999,16);
  for (const response of [
    Response.json({data:[{b64_json:header.toString('base64')}]}),
    Response.json({data:[{b64_json:png}]},{headers:{'content-length':51*1024*1024}}),
    new Response('not json')
  ]) {
    await assert.rejects(openAI('mock',async () => response)(defaults), /PNG/);
  }
});

test('every preset reaches each model at each quality as one native PNG request',()=>{
  for (const model of models) for (const quality of levels) {
    for (const size of [...Object.values(generationSizes).flat(),'1280x720']) {
      const brief={...defaults,model,quality,size};
      assert.deepEqual(buildRequest(brief),{model,quality,size,n:1,output_format:'png',prompt:compose(brief)});
    }
  }
  assert.throws(()=>buildRequest({...defaults,size:'4096x4096'}));
});

test('the external fetch observes the same abort, including before dispatch',async()=>{
  let calls = 0;
  const controller = new AbortController();
  const provider = openAI('mock',async(url,{signal})=>{
    calls++;
    return new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(signal.reason),{once:true}));
  });
  const attempt = provider(defaults,controller.signal);
  controller.abort();
  await assert.rejects(attempt,{name:'AbortError'});
  await assert.rejects(provider(defaults,controller.signal),{name:'AbortError'});
  assert.equal(calls,1);
});
