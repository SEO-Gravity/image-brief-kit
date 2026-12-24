import { readFile, readdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
for(const folder of ['web','scripts','src','test']) {
  for(const entry of await readdir(folder,{recursive:true})) {
    if(entry.endsWith('.mjs')) execFileSync(process.execPath,['--check',folder+'/'+entry]);
  }
}
const standalone=await readFile('Image-Brief-Kit.html','utf8');
const code=standalone.split('<script type="module">').at(-1).split('</script>')[0];
execFileSync(process.execPath,['--input-type=module','--check'],{input:code});
if(/<script[^>]+src=|<link[^>]+stylesheet/i.test(standalone))throw Error('External dependency in portable file');
if(standalone.includes('OPENAI_API_KEY'))throw Error('Unexpected credentials UI');
console.log('Modules and portable HTML checked.');
