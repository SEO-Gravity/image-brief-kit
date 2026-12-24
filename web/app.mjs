import { tr, localize, translatedError } from './locale.mjs';
import { imageInfo, checkPixels } from './image-info.mjs';
import { englishStyles, englishSample, frames, styles, models, levels, defaults, compose, crop, readProject, validate, customSize, previewSize } from './core.mjs';
import { sample } from './sample.mjs';

const $ = id => document.getElementById(id);
const bind = (id,fn) => $(id).addEventListener('click',fn);
const canvas = $('output');
const sources = [];
const portable = location.protocol === 'file:' || document.documentElement.hasAttribute('data-offline');
let offlineError = false;
const thumbs = [];
let timer, current, frame = frames[0], session, pending, busy = false;

function notify(message) {
  clearTimeout(timer);
  $('status').textContent = message;
  timer = setTimeout(()=> { $('status').textContent = ''; }, 7500);
}
function download(blob,name) {
  if(!blob) return notify(tr('Не удалось создать файл.', 'Could not save this file.'));
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(()=> URL.revokeObjectURL(link.href),30000);
}
function read() {
  const values = Object.fromEntries(Object.keys(defaults).map(k => [k, $(k).value]));
  return { ...values, language: document.documentElement.lang };
}
function fill(brief) {
  if (current && (brief.language ?? 'ru') !== document.documentElement.lang) {
    switchLanguage(brief.language ?? 'ru');
  }
  for(const k of Object.keys(defaults)) $(k).value = brief[k];
  update();
}
function update() {
  let ok = true;
  try { $('prompt').textContent = compose(read()); }
  catch(e) { ok=false; $('prompt').textContent = translatedError(e.message); }
  $('copy').disabled = !ok;
  $('save').disabled = !ok || $('download').disabled;
  $('generate').disabled = !ok || !session?.enabled || !session.remaining || busy || sources.length>=8;
}
for(const [id,[label]] of styles) $('style').add(new Option(label,id));
for(const id of models) $('model').add(new Option(id.split('-').at(-1).replace(/^./, c=>c.toUpperCase()),id));
for(const level of levels) $('quality').add(new Option(level,level));
for(const id of Object.keys(defaults)) $(id).addEventListener('input',update);
fill(defaults);

function draw(target, img, format, pos, limit) {
  const a = crop(img.width,img.height,format,pos);
  const size = previewSize(format, limit);
  if (target.width !== size.w) target.width = size.w;
  if (target.height !== size.h) target.height = size.h;
  const g = target.getContext('2d');
  g.clearRect(0,0,size.w,size.h);
  g.imageSmoothingQuality='high';
  g.drawImage(img,a.x,a.y,a.w,a.h,0,0,target.width,target.height);
  return a;
}
function dimensions(f) {
  return f.id === 'custom' ? { ...f, ...current.custom } : f;
}
function render(onlyActive = false) {
  const {image,positions,caption} = current;
  $('restore').hidden = !current.brief;
  $('full').hidden = sources.length < 8;
  const custom = frame.id === 'custom';
  $('sizePanel').hidden = !custom;
  if (!onlyActive) {
    $('width').value = current.custom.w;
    $('height').value = current.custom.h;
    $('sizeError').textContent = '';
    $('download').disabled = false;
    update();
  }
  const a = draw(canvas,image,dimensions(frame),positions[frame.id]/100,1280);
  $('source').textContent = sourceLabel(caption)+' · '+image.width+' × '+image.height;
  $('extent').textContent = tr('В кадре ', 'Keeping ')+a.retained.toLocaleString(document.documentElement.lang)+tr('% площади', '% of area');
  $('direction').textContent = a.axis === 'x' ? tr('По горизонтали', 'Horizontal') : a.axis === 'y' ? tr('По вертикали', 'Vertical') : tr('Кадр целиком', 'Full frame');
  $('offset').disabled = !a.axis;
  $('percent').textContent = a.axis ? positions[frame.id]+'%' : '';
  $('offset').value = positions[frame.id];
  $('resample').textContent = a.enlarged ?
    tr('Для этого размера браузер увеличит фрагмент. Новых деталей при этом не появится.', 'This crop will be enlarged. Upscaling adds no detail.') :
    tr('Экспорт выполняется в браузере без обращения к API.', 'Export runs in this browser without an API call.');
  for(const t of thumbs) {
    if (onlyActive && t.f.id !== frame.id) continue;
    const target = dimensions(t.f);
    t.label.firstChild.nodeValue = tr(t.f.name, t.f.en ?? t.f.name);
    t.small.textContent = target.w+' × '+target.h;
    draw(t.c,image,target,positions[t.f.id]/100,128);
    t.b.setAttribute('aria-pressed',String(t.f.id===frame.id));
  }
  for (const s of sources) {
    s.b.lastChild.nodeValue = sourceLabel(s.caption);
    s.b.setAttribute('aria-pressed', String(s === current));
  }
}
for(const f of frames) {
  const b=document.createElement('button'), mini=document.createElement('span');
  const label=document.createElement('span'), small=document.createElement('small');
  const c=document.createElement('canvas');
  mini.className='mini';mini.append(c);
  label.textContent=f.name;
  small.textContent=f.w+' × '+f.h;
  label.append(small); b.append(mini,label);
  b.onclick=()=>{frame=f;render();};
  $('formats').append(b);thumbs.push({f,c,b,small,label});
}
function sourceLabel(caption) {
  return caption.replace('Демо', tr('Демо','Demo')).replace('Файл', tr('Файл','File'));
}
function addSource(image,caption,brief=null) {
  if(sources.length>=8) throw Error(tr('В сеансе уже 8 изображений. Сохраните нужные файлы и обновите вкладку.', 'Eight images open. Save your files and reload.'));
  const b=document.createElement('button');
  const thumb=document.createElement('canvas');
  const item={image,caption,b,brief,custom:{w:780,h:440},positions:Object.fromEntries(frames.map(f=>[f.id,50]))};
  draw(thumb,image,{w:1,h:1},.5,72);
  b.append(thumb,caption);
  b.onclick=()=>{current=item;render();};
  $('history').append(b);
  sources.push(item);current=item;render();update();
}
addSource(sample(),'Демо');
let scheduled = false;
function scheduleRender() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(() => { scheduled = false; render(true); });
}
$('offset').oninput = () => {
  current.positions[frame.id] = Number($('offset').value);
  scheduleRender();
};
function changeSize() {
  try {
    current.custom = customSize({w: $('width').valueAsNumber, h: $('height').valueAsNumber});
    $('sizeError').textContent = '';
    $('download').disabled = false;
    scheduleRender();
  } catch (error) {
    $('sizeError').textContent = tr(error.message, 'Use whole numbers from 64 to 4096 px, up to 16 MP.');
    $('download').disabled = true;
  }
  update();
}
for (const id of ['width','height']) $(id).oninput = changeSize;
bind('swap', () => {
  const width = $('width').value;
  $('width').value = $('height').value;
  $('height').value = width;
  changeSize();
});
bind('download',()=>{
  const target = dimensions(frame);
  const file = document.createElement('canvas');
  draw(file, current.image, target, current.positions[frame.id]/100, Infinity);
  const name=target.id+'-'+target.w+'x'+target.h+'.png';
  file.toBlob(b=>download(b,name),'image/png');
});
bind('original',()=>{
  const image=current.image;
  const c=document.createElement('canvas');
  c.width=image.width;c.height=image.height;
  c.getContext('2d').drawImage(image,0,0);
  c.toBlob(b=>download(b,'source.png'),'image/png');
});
bind('copy',async()=>{
  try {await navigator.clipboard.writeText(compose(read()));notify(tr('Задание скопировано.', 'Prompt copied.'));}
  catch { $('promptPanel').open=true;window.getSelection().selectAllChildren($('prompt'));notify(tr('Скопируйте выделенный текст вручную.', 'Copy the selected text manually.')); }
});
bind('restore',()=>{if(current.brief){fill(current.brief);notify(tr('Возвращены настройки генерации выбранной картинки.', 'Prompt and model settings restored.'));}});
bind('save',()=>{
  const data = readProject({version:2,brief:read(),positions:current.positions,custom:current.custom});
  download(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),'brief.json');
});
bind('open',()=>$('projectFile').click());
bind('load',()=>$('imageFile').click());
$('projectFile').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  try {
    if(file.size>32768) throw Error();
    const data=readProject(JSON.parse(await file.text()));
    fill(data.brief);current.positions=data.positions;current.custom=data.custom;render();
    notify(tr('Задание и кадры загружены для текущего исходника.', 'Prompt and crops applied to the current image.'));
  } catch { notify(tr('Нужен JSON проекта версии 1 или 2 до 32 КБ.', 'Choose a valid v1 or v2 project JSON up to 32 KB.')); }
};
$('imageFile').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  if (busy || sources.length>=8) return notify(tr('Дождитесь ответа или сохраните файлы и начните новый сеанс.', 'Wait for the result or save your files and reload.'));
  if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>16*1024*1024)
    return notify(tr('Выберите PNG, JPEG или WebP до 16 МБ.', 'Choose a PNG, JPEG or WebP up to 16 MB.'));
  try {
    const bytes = new Uint8Array(await f.slice(0, 1024*1024).arrayBuffer());
    imageInfo(bytes, f.type);
    const img=await createImageBitmap(f);
    if(img.width*img.height>16000000 || img.width>8192 || img.height>8192) {
      img.close();return notify(tr('Слишком большое изображение. Максимум 16 Мп и 8192 пикселя по стороне.', 'Image too large. Maximum 16 MP and 8192 px per side.'));
    }
    if(busy){img.close();return notify(tr('Дождитесь завершения генерации.', 'Wait for generation to finish.'));}
    addSource(img,'Файл '+sources.length);
  } catch (error) {
    if (error.message === 'dimensions') {
      notify(tr('Максимум 16 Мп и 8192 пикселя по стороне.', 'Maximum 16 MP and 8192 px per side.'));
    } else {
      notify(tr('Не удалось прочитать файл. Пересохраните его как PNG или JPEG.', 'Could not read the file. Try resaving as PNG or JPEG.'));
    }
  }
};
for(const id of ['guide','credits']) bind(id,()=>$('help').showModal());
bind('cancel',()=>$('review').close());
bind('generate',()=>{
  if (!session?.enabled || !session.remaining || busy) return;
  const brief=validate(read());
  pending={brief,id:crypto.randomUUID(),confirm:true};
  $('requestInfo').textContent=brief.model+' · '+brief.quality+' · 1024 × 1024 PNG';
  $('reviewText').textContent=compose(brief);
  $('review').showModal();
});
bind('send',async()=>{
  if (!pending || busy || !session?.enabled) return;
  const job=pending;
  pending=null;busy=true;$('review').close();
  $('generate').textContent=tr('Создаем изображение…', 'Generating…');
  $('load').disabled = $('language').disabled = $('open').disabled = true;
  update();
  let note=tr('Ответ не получен. Перед повтором проверьте Usage.', 'No response. Check Usage before retrying.');
  try {
    const r=await fetch('/generate',{method:'POST',
      headers:{'Content-Type':'application/json','X-Session':session.session},
      body:JSON.stringify(job),redirect:'error'});
    const result=await r.json();
    if(!r.ok){note=translatedError(result.error);return;}
    const binary=Uint8Array.from(atob(result.png),x=>x.charCodeAt(0));
    const image=await createImageBitmap(new Blob([binary],{type:'image/png'}));
    checkPixels(image.width, image.height);
    addSource(image,'API '+sources.length,job.brief);
    note = tr('PNG готов.', 'PNG ready.');
    if (result.tokens != null) note += tr(' Токены: ', ' Tokens: ') + result.tokens + '.';
    if (result.micros != null) note += tr(' Оценка по тарифу: ', ' Estimated cost: ') +
      '$' + (result.micros / 1000000).toFixed(6) + '.';
    note += tr(' Сохраните исходник.', ' Save the full image.');
  }catch{note=tr('Не удалось получить PNG. Проверьте Usage перед повтором.', 'Could not open a PNG. Check Usage before retrying.');}
  finally{
    try {
      const after = await readSession();
      if (after.session !== session.session) throw Error();
      session = after;
    } catch { session = null; offlineError = true; }
    busy = false;
    $('load').disabled = $('language').disabled = $('open').disabled = false;
    displayMode();
    $('apiHelp').textContent=note;update();notify(note);
  }
});
$('review').onclose=()=>{pending=null;};

function displayMode() {
  const live = !!session?.enabled;
  $('mode').textContent = live ? tr('API включен', 'API on') :
    portable || offlineError ? tr('Локально','Offline') : tr('Демо','Demo');
  $('mode').classList.toggle('live', live);
  $('model').disabled = $('quality').disabled = !live;
  $('generate').textContent = live ? tr('Проверить запрос','Review request') : tr('API отключен', 'API off');
  $('remaining').hidden = !live;
  if (live) {
    $('remaining').textContent = session.remaining ?
      tr('Осталось запросов за запуск: ', 'Requests left this run: ') + session.remaining :
      tr('Лимит сеанса исчерпан. Проверьте Usage.', 'Session limit reached. Check Usage.');
  }
  $('apiHelp').textContent = live ?
    tr('Один PNG за запрос. Платный баланс может расходоваться.', 'One PNG per request. Charges may apply.') :
    offlineError ? tr('Сервер недоступен. Кадрирование работает.', 'Server offline. You can still crop images.') :
    tr('Для прямой генерации нужен локальный сервер в режиме API.', 'Direct generation requires the local server in API mode.');
  update();
}

function switchLanguage(next) {
  const previous = tr(defaults, englishSample);
  const preset = $('subject').value === previous.subject && $('details').value === previous.details;
  localize(next);
  $('language').textContent = tr('EN', 'RU');
  if (preset) {
    const sampleText = tr(defaults, englishSample);
    $('subject').value = sampleText.subject;
    $('details').value = sampleText.details;
  }
  for (const option of $('style').options) {
    const label = styles.get(option.value)[0];
    option.text = tr(label, englishStyles.get(option.value)?.[0] ?? label);
  }
  $('status').textContent = '';
  displayMode();
  render();
}
bind('language', () => switchLanguage(tr('en','ru')));

async function readSession() {
  const response = await fetch('/session', { cache: 'no-store', redirect: 'error' });
  if (!response.ok) throw Error('session');
  return response.json();
}
async function init() {
  if (!portable) {
    try { session = await readSession(); }
    catch { offlineError = true; }
  }
  displayMode();
}
init();
