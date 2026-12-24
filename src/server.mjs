import { createServer } from 'node:http';
import { readFile, mkdir, open, unlink, lstat } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { validate, ownKeys } from '../web/core.mjs';
import { ProviderError } from './providers/openai.mjs';

const assets = new Map([
  ['/', ['index.html', 'text/html']], ['/style.css', ['style.css', 'text/css']],
  ...['app','core','sample','locale','image-info'].map(name => ['/'+name+'.mjs', [name+'.mjs','text/javascript']])
]);
const csp = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' blob: data:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

// The destination is configured by the operator. Nothing in the browser's
// request, including the prompt, is used as a path or a filename.
async function saveOriginal(root, png) {
  const now = new Date();
  const pad = n => String(n).padStart(2, '0');
  const date = [now.getFullYear(), pad(now.getMonth()+1), pad(now.getDate())].join('-');
  const time = [now.getHours(), now.getMinutes(), now.getSeconds()].map(pad).join('-');
  const dir = join(root, date);
  await mkdir(dir, {recursive:true, mode:0o700});
  if (!(await lstat(dir)).isDirectory()) throw Error('Invalid output directory');
  const file = join(dir, time + '-' + randomUUID() + '.png');
  const handle = await open(file, 'wx', 0o600);
  try {
    try { await handle.writeFile(png, {encoding:'base64'}); }
    finally { await handle.close(); }
  } catch (error) {
    await unlink(file).catch(()=>{});
    throw error;
  }
  return file;
}

export function makeServer(generate = null, limit = 5, outputDir = null) {
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 1000) {
    throw Error('IMAGE_BRIEF_LIMIT должен быть целым числом от 1 до 1000.');
  }
  const session = randomUUID();
  let active = 0;
  const seen = new Set();
  return createServer(async (req, res) => {
    const { method, url, headers } = req;
    const host = '127.0.0.1:' + req.socket.localPort;
    const send = (status, obj) => {
      if (res.destroyed) return;
      res.writeHead(status, {'Content-Type':'application/json; charset=utf-8'});
      res.end(JSON.stringify(obj));
    };
    const fail = (status, error) => send(status,{error});
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Security-Policy', csp);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    if (headers.host !== host || (headers.origin && headers.origin !== 'http://'+host) ||
        (headers['sec-fetch-site'] === 'cross-site' && url !== '/'))
      return fail(403,'Нужен локальный адрес из терминала.');
    if (method === 'GET' && url === '/session') return send(200,{ enabled:!!generate, session, remaining: generate ? limit - seen.size : 0 });
    if (method === 'GET' && assets.has(url)) {
      const [file,mime] = assets.get(url);
      try {
        const content = await readFile(new URL('../web/'+file,import.meta.url));
        res.writeHead(200,{'Content-Type':mime+'; charset=utf-8'});res.end(content);
      } catch { fail(500,'Файл интерфейса не найден.'); }
      return;
    }
    if (method !== 'POST' || url !== '/generate') return fail(404,'Нет такого маршрута.');
    if (!generate) return fail(403,'В деморежиме API выключен.');
    if (headers.origin !== 'http://'+host || headers['x-session'] !== session ||
        headers['content-type'] !== 'application/json') return fail(403,'Обновите страницу.');
    if (Number(headers['content-length']) > 16384) return fail(413,'Слишком большой запрос.');
    let brief, id;
    try {
      let raw = '';
      req.setEncoding('utf8');
      for await (const chunk of req) {
        raw += chunk;
        if (Buffer.byteLength(raw)>16384) return fail(413,'Слишком большой запрос.');
      }
      const data = JSON.parse(raw);
      if (!ownKeys(data,['brief','id','confirm']) || data.confirm !== true ||
          typeof data.id !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(data.id)) throw Error();
      brief = validate(data.brief);
      id = data.id;
    } catch { return fail(400,'Проверьте задание и подтверждение.'); }
    if (active >= 4 || seen.has(id)) return fail(409,'Запрос уже отправлен или сервер занят.');
    if (seen.size >= limit) return fail(429,'Лимит сеанса исчерпан. Проверьте Usage до перезапуска.');
    if (res.destroyed || req.aborted) return;
    // Reserve capacity synchronously across all tabs. An accepted request
    // consumes its attempt even when stopped, since the API may bill it.
    seen.add(id);
    active++;
    const controller = new AbortController();
    res.once('close', () => {
      if (!res.writableEnded) controller.abort();
    });
    try {
      const result = await generate(brief, controller.signal);
      if (controller.signal.aborted) return;
      if (outputDir) {
        // Never retry generation if the local disk is full or read-only.
        const saved = await saveOriginal(outputDir, result.png).catch(()=>null);
        send(200, {...result, saved});
      } else send(200, result);
    } catch (e) {
      if (e instanceof ProviderError) fail(e.status,e.message);
      else fail(502,'Нет ответа. Запрос мог выполниться. Перед повтором проверьте Usage.');
    } finally { active--; }
  });
}
