// Only static UI labels are translated. Never modify a user's prompt or HTML.
let language = 'ru';
export const tr = (ru, en) => language === 'en' ? en : ru;
export function localize(next) {
  language = next;
  document.documentElement.lang = next;
  for (const el of document.querySelectorAll('[data-en]')) {
    if (!el.dataset.ru) el.dataset.ru = el.textContent;
    el.textContent = el.dataset[next];
  }
  for (const el of document.querySelectorAll('[data-label]')) {
    const title = el.dataset.label.split('|')[next === 'en' ? 1 : 0];
    el.setAttribute('aria-label', title);
    if (el.hasAttribute('title')) el.title = title;
  }
}

export function translatedError(message) {
  if (language === 'ru') return message;
  if (message.includes('В тексте')) return 'Possible access key detected. Remove it from the brief.';
  if (message.includes('Проверьте сюжет')) return 'Check the subject, style, model, size and quality.';
  if (message.includes('Лимит сеанса')) return 'Session limit reached. Check Usage before restarting.';
  if (message.includes('ключ')) return 'Check your project key, permissions and model access.';
  if (message.includes('Billing')) return 'Check your balance and rate limits in Billing and Limits.';
  if (message.includes('занят')) return 'Duplicate request or busy server.';
  if (message.includes('отклонен')) return 'Request rejected. Check prompt and model settings.';
  return 'Unable to complete this request. Check Usage before trying again.';
}
