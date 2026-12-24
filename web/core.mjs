// The same checks run before browser preview and again before a live request.
export const styles = new Map([
  ['print', ['Печатный плакат', 'Шелкография, крупные плоские силуэты, ограниченная палитра и фактура бумаги.']],
  ['photo', ['Фотография', 'Естественный рассеянный свет, правдоподобные материалы, выразительные детали.']],
  ['paper', ['Бумажная сцена', 'Макет из цветной бумаги с мягкими тенями между слоями.']],
  ['custom', ['Свой стиль', '']]
]);
export const englishStyles = new Map([
  ['print', ['Screen print', 'Screen print with bold silhouettes, a limited palette and paper texture.']],
  ['photo', ['Photograph', 'Soft natural light, realistic materials and expressive details.']],
  ['paper', ['Paper scene', 'Cut paper diorama with soft shadows between layers.']],
  ['custom', ['Custom style', '']]
]);
export const englishSample = {
  subject: 'A lighthouse on a rocky northern coast. The setting sun leaves a long reflection on the water.',
  details: 'Dark pines, turquoise sea and warm orange light.'
};
export const frames = [
  { id: 'cover', name: 'Обложка', en: 'Cover', w: 1280, h: 720 },
  { id: 'square', name: 'Квадрат', en: 'Square', w: 1024, h: 1024 },
  { id: 'story', name: 'История', en: 'Story', w: 1080, h: 1920 },
  { id: 'custom', name: 'Свой размер', en: 'Custom size', w: 780, h: 440 }
];
export const models = ['gpt-image-2.6-flare', 'gpt-image-2.6-sunburst'];
export const levels = ['low', 'medium', 'high'];
// The selected size is sent to the model. Export crops have independent limits.
export const generationSizes = {
  '1:1': ['1024x1024', '2048x2048', '2880x2880'],
  '16:9': ['1536x864', '2560x1440', '3072x1728', '3840x2160'],
  '9:16': ['864x1536', '1440x2560', '1728x3072', '2160x3840'],
  '4:3': ['1024x768', '2048x1536', '3072x2304'],
  '3:4': ['768x1024', '1536x2048', '2304x3072'],
  '3:2': ['1536x1024', '2304x1536', '3072x2048'],
  '2:3': ['1024x1536', '1536x2304', '2048x3072'],
  '4:5': ['1024x1280', '2048x2560', '2560x3200'],
  '5:4': ['1280x1024', '2560x2048', '3200x2560'],
  '21:9': ['1680x720', '2688x1152', '3136x1344', '3808x1632']
};
export function validGenerationSize(value) {
  if (typeof value !== 'string' || !/^[1-9]\d{2,3}x[1-9]\d{2,3}$/.test(value)) return false;
  const [w, h] = value.split('x').map(Number);
  return w % 16 === 0 && h % 16 === 0 && Math.max(w, h) <= 3840 &&
    Math.max(w, h) <= 3 * Math.min(w, h) && w * h >= 655360 && w * h <= 8294400;
}

export const defaults = {
  subject: 'Одинокий маяк на скале в северной бухте. За ним заходит солнце, на воде длинное отражение.',
  style: 'print', details: 'Темная хвоя, бирюзовое море и теплый оранжевый свет.',
  model: models[0], quality: levels[0], size: '1024x1024'
};
export const ownKeys = (obj, allowed) => obj && typeof obj === 'object' &&
  !Array.isArray(obj) && Object.keys(obj).every(k => allowed.includes(k));

export function validate(data) {
  if (!ownKeys(data, [...Object.keys(defaults), 'language']) ||
      (Object.hasOwn(data, 'language') && !['ru', 'en'].includes(data.language)) ||
      (Object.hasOwn(data, 'size') && !validGenerationSize(data.size)) ||
      typeof data.subject !== 'string' ||
      !data.subject.trim() || data.subject.length > 2000 ||
      typeof data.details !== 'string' || data.details.length > 1000 ||
      !styles.has(data.style) || !models.includes(data.model) || !levels.includes(data.quality)) {
    throw Error('Проверьте сюжет, стиль, модель, размер и качество.');
  }
  const text = data.subject + '\n' + data.details;
  if (/sk-[a-zA-Z0-9_-]{20,}|gh[pousr]_[a-zA-Z0-9]{28,}|github_pat_[a-zA-Z0-9_]{25,}|-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(text)) {
    throw Error('В тексте возможен ключ доступа. Уберите его из задания.');
  }
  return { size: defaults.size, ...data, subject: data.subject.trim(), details: data.details.trim() };
}

export function compose(data) {
  const b = validate(data);
  const [w,h] = b.size.split('x').map(Number);
  const square = w === h;
  if (b.language === 'en') {
    return [square ? 'Create one square image.' : `Create one ${w > h ? 'landscape' : 'portrait'} image (${b.size}).`, b.subject, englishStyles.get(b.style)?.[1] ?? styles.get(b.style)[1], b.details,
      square ? 'Allow both 16:9 and 9:16 crops. Keep the subject inside the central half on each axis. Extend the background to the edges.'
        : 'Compose for the full frame. Keep important details away from the edges. Extend the background to the edges.',
      'No borders, lettering, titles or collages.'].filter(Boolean).join('\n');
  }
  return [square ? 'Создай одно квадратное изображение.' : `Создай одно ${w > h ? 'горизонтальное' : 'вертикальное'} изображение (${b.size}).`, b.subject, styles.get(b.style)[1], b.details,
    square ? 'Картинку будут кадрировать под 16:9 и 9:16. Держи ключевые детали в центральной половине кадра по обеим осям. Продолжи фон до края.'
      : 'Используй весь кадр. Оставь отступы вокруг важных деталей. Продолжи фон до края.',
    'Без коллажей, рамок, титров и надписей.'].filter(Boolean).join('\n');
}

// Largest crop of the requested aspect. Position is a fraction of unused space.
export function crop(width, height, frame, pos = 0.5) {
  if (![width, height, frame.w, frame.h].every(n => Number.isFinite(n) && n > 0) ||
      !Number.isFinite(pos) || pos < 0 || pos > 1) throw Error('Некорректный кадр.');
  const scale = Math.min(width / frame.w, height / frame.h);
  const w = Math.min(width, frame.w * scale);
  const h = Math.min(height, frame.h * scale);
  return { x: (width - w) * pos, y: (height - h) * pos, w, h,
    axis: width - w > 0.001 ? 'x' : height - h > 0.001 ? 'y' : null,
    retained: Math.round(w * h / (width * height) * 1000) / 10,
    enlarged: scale < 1 - 1e-8 };
}

// Position is per source. Only plain dimensions are accepted from portable projects.
export function customSize(data) {
  if (!ownKeys(data, ['w', 'h']) ||
      ![data.w, data.h].every(n => Number.isInteger(n) && n >= 64 && n <= 4096) ||
      data.w * data.h > 16000000) {
    throw Error('Укажите целые размеры от 64 до 4096 пикселей. Максимум 16 Мп.');
  }
  return { w: data.w, h: data.h };
}

export function previewSize(format, limit) {
  const scale = Math.min(1, limit / Math.max(format.w, format.h));
  return { w: Math.max(1, Math.round(format.w * scale)), h: Math.max(1, Math.round(format.h * scale)) };
}

export function readProject(value) {
  const old = value?.version === 1;
  const keys = old ? ['version','brief','positions'] : ['version','brief','positions','custom'];
  if (!ownKeys(value, keys) || (!old && value.version !== 2) ||
      !ownKeys(value.positions, frames.filter(f => !old || f.id !== 'custom').map(f => f.id))) {
    throw Error('Нужен проект Image Brief Kit версии 1 или 2.');
  }
  const brief = validate(value.brief);
  const custom = old ? { w: 780, h: 440 } : customSize(value.custom);
  const positions = {};
  for (const { id } of frames) {
    const n = old && id === 'custom' ? 50 : value.positions[id];
    if (!Number.isInteger(n) || n < 0 || n > 100) throw Error('Проверьте положение кадра.');
    positions[id] = n;
  }
  return { version: 2, brief, positions, custom };
}
