import { imageInfo } from '../../web/image-info.mjs';
import { compose, validate } from '../../web/core.mjs';

export const endpoint = 'https://api.openai.com/v1/images/generations';
export class ProviderError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export function buildRequest(brief) {
  const { model, quality, size } = validate(brief);
  return { model, prompt: compose(brief), n: 1, size, quality, output_format: 'png' };
}

function rejection(status, code) {
  if (code === 'credit_balance_exhausted' || code === 'insufficient_quota')
    return 'Проверьте остаток и платежные настройки организации в Billing. Автоповтора нет.';
  if (status === 429) return 'Лимит запросов или квота. Проверьте Limits и Billing перед повтором.';
  if (status === 401 || status === 403) return 'Проверьте ключ проекта и доступ к модели.';
  if (status === 400) return 'Запрос отклонен. Проверьте описание и поддержку параметров модели.';
  return 'Сервис не выдал изображение. Перед повтором проверьте Usage.';
}

// Standard prices in microdollars per token for the two listed models.
// See docs/API.ru.md. Do not infer the split from total_tokens.
export function estimatedMicros(usage) {
  const input = usage?.input_tokens;
  const output = usage?.output_tokens;
  if (![input,output].every(n => Number.isSafeInteger(n) && n >= 0 && n < 100000000) ||
      !output || usage.total_tokens !== input + output || usage.svg_usage != null) return null;
  const a = usage.input_tokens_details;
  const b = usage.output_tokens_details;
  if ((a && (a.image_tokens !== 0 || a.text_tokens !== input)) ||
      (b && (b.text_tokens !== 0 || b.image_tokens !== output))) return null;
  return 5 * input + 30 * output;
}

async function boundedJSON(response) {
  // A 3840 × 2160 RGBA PNG can exceed 42 MiB once base64 encoded.
  const max = 50 * 1024 * 1024;
  if (!response.body || Number(response.headers.get('content-length')) > max) {
    await response.body?.cancel();
    return null;
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.length;
    if (size > max) return null;
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

// Only the operator can turn on this adapter. No retries, redirects or user URLs.
export function openAI(key, request = fetch) {
  if (!key?.trim()) throw Error('Для запуска с API нужен OPENAI_API_KEY.');
  return async (brief, stop) => {
    const timeout = AbortSignal.timeout(240000);
    const signal = stop ? AbortSignal.any([stop, timeout]) : timeout;
    signal.throwIfAborted();
    const body = buildRequest(brief);
    const response = await request(endpoint, {
      method: 'POST', redirect: 'error', signal,
      headers: { Authorization: 'Bearer ' + key.trim(), 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const data = await boundedJSON(response).catch(() => null);
    signal.throwIfAborted();
    if (!response.ok) throw new ProviderError(response.status, rejection(response.status, data?.error?.code));
    const b64 = data?.data?.[0]?.b64_json;
    try {
      if (typeof b64 !== 'string' || b64.length > 48*1024*1024 || b64.length % 4 ||
          /[^a-zA-Z0-9+/=]/.test(b64) || /=/.test(b64.slice(0,-2))) throw Error();
      imageInfo(Buffer.from(b64.slice(0,32), 'base64'), 'image/png');
      if (Buffer.from(b64.slice(-20), 'base64').subarray(-12).toString('hex') !== '0000000049454e44ae426082') throw Error();
    } catch {
      throw new ProviderError(502, 'Нет корректного PNG. Перед повтором проверьте Usage.');
    }
    const micros = estimatedMicros(data.usage);
    const usage = data.usage?.total_tokens;
    return { png: b64, ...(micros == null ? {} : { micros }), tokens: Number.isSafeInteger(usage) && usage >= 0 ? usage : null };
  };
}
