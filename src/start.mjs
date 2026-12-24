import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { makeServer } from './server.mjs';
import { openAI } from './providers/openai.mjs';

const args = process.argv.slice(2);
if (args.length > 1 || (args.length && args[0] !== '--live')) {
  console.error('Запустите npm start или npm run live.');
  process.exit(1);
}
const live = args.includes('--live');
if (live && !process.env.OPENAI_API_KEY?.trim()) {
  console.error('Задайте OPENAI_API_KEY для этого сеанса. Для демо выполните npm start.');
  process.exit(1);
}
const limit = live ? Number(process.env.IMAGE_BRIEF_LIMIT ?? 5) : 5;
if (!Number.isInteger(limit) || limit < 1 || limit > 1000) {
  console.error('IMAGE_BRIEF_LIMIT must be an integer from 1 to 1000.');
  process.exit(1);
}
const outputDir = live ? resolve(process.env.IMAGE_BRIEF_OUTPUT?.trim() ||
  join(homedir(), 'Pictures', 'Image Brief Kit')) : null;
const server = makeServer(live ? openAI(process.env.OPENAI_API_KEY) : null, limit, outputDir);
server.listen(0, '127.0.0.1', () => {
  console.log(live ? 'API · возможна оплата / charges may apply · max requests: ' + limit : 'Демо / Demo · API off');
  if (outputDir) console.log('Исходники PNG / Original PNGs · ' + outputDir);
  console.log('http://127.0.0.1:' + server.address().port + '/');
});
