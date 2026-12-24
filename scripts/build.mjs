import { createHash } from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
const load = name => readFile(new URL('../web/'+name,import.meta.url),'utf8');
const [page,css,core,sample,info,locale,app]=await Promise.all(['index.html','style.css','core.mjs','sample.mjs','image-info.mjs','locale.mjs','app.mjs'].map(load));
// The offline page has no imports and does not make any network requests.
const js = [core,sample,info,locale,app].map(s=>s.replace(/^import\s+\{[^}]+\}\s+from\s+['"][^'"]+['"];?\s*/gm,'')
  .replace(/^export (?=(const|function) )/gm,'')).join('\n');
if (/^\s*(import |export )/m.test(js) || /<\/script/i.test(js)) throw Error('Unsupported script structure');
const hash = createHash('sha256').update('\n'+js+'\n').digest('base64');
const policy = "default-src 'none'; script-src 'sha256-"+hash+"'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
const final = page.replace('<head>', () => '<head>\n  <meta http-equiv="Content-Security-Policy" content="'+policy+'">')
  .replace('<html lang="ru">','<html lang="ru" data-offline>')
  .replace(/<link rel="stylesheet" href="\/style.css"\s*\/?>/,()=>'<style>'+css+'</style>')
  .replace(/^[ \t]*<script type="module" src="\/app.mjs"><\/script>/m,'')
  .replace('</body>',()=>'<script type="module">\n'+js+'\n</script>\n</body>');
if(!final.includes('data-offline')||!final.includes('<style>')||!final.includes('const sources')) throw Error('Unexpected page layout');
const filename='Image-Brief-Kit.html';
if(process.argv.includes('--check')) {
  if(await readFile(filename,'utf8')!==final)throw Error('Run npm run build and commit the portable file.');
} else await writeFile(filename,final);
