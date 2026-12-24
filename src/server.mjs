import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { validate, ownKeys } from '../web/core.mjs';
import { ProviderError } from './providers/openai.mjs';

const assets = new Map([
  ['/', ['index.html', 'text/html']], ['/style.css', ['style.css', 'text/css']],
  ...['app','core','sample','locale','image-info'].map(name => ['/'+name+'.mjs', [name+'.mjs','text/javascript']])
]);
const csp = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' blob: data:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

export function makeServer(generate = null, limit = 5) {
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 1000) {
    throw Error('IMAGE_BRIEF_LIMIT должен быть целым числом от 1 до 1000.');
  }
  const session = randomUUID();
  let active = false;
  const seen = new Set();
  return createServer(async (req, res) => {
    const { method, url, headers } = req;
    const host = '127.0.0.1:' + req.socket.localPort;
    const send = (status, obj) => {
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
    if (active || seen.has(id)) return fail(409,'Запрос уже отправлен или сервер занят.');
    if (seen.size >= limit) return fail(429,'Лимит сеанса исчерпан. Проверьте Usage до перезапуска.');
    seen.add(id);
    active = true;
    if (res.destroyed || req.aborted) {
      active = false;
      return;
    }
    try { send(200, await generate(brief)); }
    catch (e) {
      if (e instanceof ProviderError) fail(e.status,e.message);
      else fail(502,'Нет ответа. Запрос мог выполниться. Перед повтором проверьте Usage.');
    } finally { active = false; }
  });
}
