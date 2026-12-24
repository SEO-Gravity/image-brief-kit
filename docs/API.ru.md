# Расходы, бонусы и запуск Images API

[English](API.en.md) · [На главную](../README.md) · Условия проверены 24 декабря 2026 года

Редактор работает бесплатно без ключа. В чате действуют [лимиты выбранного продукта](https://learn.chatgpt.com/docs/image-generation). Отдельный баланс API расходуется только при прямом вызове из режима `live`.

## На сколько хватит баланса

Для GPT-Image-2.6 [Flare](https://developers.openai.com/api/docs/models/gpt-image-2.6-flare) / [Sunburst](https://developers.openai.com/api/docs/models/gpt-image-2.6-sunburst) в стандартном режиме миллион входных текстовых токенов стоит $5. Миллион выходных токенов изображения стоит $30.

**Пример расчета.** Возьмем 200 токенов текста и 824 токена изображения из примера калькулятора [OpenAI](https://developers.openai.com/api/docs/guides/image-generation#calculating-costs). Число текстовых токенов здесь условное. Один запрос обойдется в `(200 × 5 + 824 × 30) / 1 000 000 = $0,02572`.

| Доступно | Попыток при $0,02572 | Работ по 3 попытки |
| ---: | ---: | ---: |
| $20 | 777 | 259 |
| $100 | 3 888 | 1 296 |
| $200 | 7 776 | 2 592 |
| $500 | 19 440 | 6 480 |

Бюджет меняется вместе с расходом токенов. Например, при 3 000 выходных токенов и тех же 200 входных получится $0,091 за запрос и 1 098 попыток на $100. Если один исходник подходит для трех форматов, повторная генерация не нужна.

Панель показывает оценку, когда API вернул согласованную разбивку токенов. Точная стоимость доступна в [Usage](https://platform.openai.com/usage). Чтобы оценить собственный расход, разделите затраты проекта на число отобранных изображений с учетом отбракованных попыток. Оставшийся баланс разделите на полученную цену одной готовой работы. Кредиты имеют срок действия, [лимиты частоты](https://platform.openai.com/settings/organization/limits) сохраняются.

## Где взять API-кредиты

По [условиям OpenAI](https://help.openai.com/en/articles/20001626-api-credits-benefit-for-eligible-chatgpt-subscriptions) полный месячный период Pro 100, 200 или 500 дает соответственно $100, $200 или $500. Для подходящих мест Business Standard и Premium начисляют $20 и $100 с общим пределом $500 в месяц. При годовой предоплате Business предел $6 000 за год. Plus и пробные подписки не участвуют.

1. Через семь дней оплаченной подписки откройте [ChatGPT → Settings → Billing](https://chatgpt.com/settings/billing). Для Business нужны права владельца пространства. В API нужны права владельца организации с доступом к оплате и та же почта.
2. Выберите [API credits](https://developers.openai.com/api/docs/guides/chatgpt-api-credits) и сверьте название и ID организации. Бонус привязывается к одной организации. При отвязке неиспользованный остаток теряется. Первое начисление зависит от оставшейся части периода.
3. Проверьте сумму и дату окончания в [Credit grants](https://platform.openai.com/settings/organization/billing/credit-grants). Сначала тратятся промокредиты, затем могут списываться купленные. Отключение Auto Recharge не защищает ранее купленный баланс. У студии нет доступа к биллингу.

Бонус покрывает Images API. Он не увеличивает лимиты чата или Codex и не покрывает работу самого Codex по API-ключу.

## Как отправить один запрос

Откройте терминал в распакованной папке с `package.json`. Нужен [Node.js](https://nodejs.org/) 22.12+. Для демо выполните `npm start` (в PowerShell можно `npm.cmd start`). Откройте выведенный адрес и остановите сервер через Ctrl+C.

На странице [API keys](https://platform.openai.com/api-keys) создайте отдельный ключ проекта той же организации. Введите его только по запросу в терминале. Ниже запуск с ограничением в одну попытку.

### macOS · zsh или Bash

```sh
(
  printf 'OpenAI API key: '
  IFS= read -rs OPENAI_API_KEY || exit 1
  printf '\n'
  export OPENAI_API_KEY
  IMAGE_BRIEF_LIMIT=1 npm run live
)
```

### Windows · PowerShell

```powershell
$oldLimit = $env:IMAGE_BRIEF_LIMIT
$oldKey = $env:OPENAI_API_KEY
$secret = Read-Host "OpenAI API key" -AsSecureString
try {
    $env:OPENAI_API_KEY = [System.Net.NetworkCredential]::new("", $secret).Password
    $env:IMAGE_BRIEF_LIMIT = "1"
    npm.cmd run live
} finally {
    $env:IMAGE_BRIEF_LIMIT = $oldLimit
    $env:OPENAI_API_KEY = $oldKey
    $secret.Dispose()
    Remove-Variable oldLimit, oldKey, secret
}
```

1. Откройте новый адрес из терминала. Выберите Flare и low. Нажмите **Проверить запрос**. Проверьте текст и параметры. Фото в запрос не входит.
2. **Отправить один запрос** запускает генерацию одного PNG 1024 × 1024. Сохраните исходник отдельно. Проверьте [Usage](https://platform.openai.com/usage) и [Credit grants](https://platform.openai.com/settings/organization/billing/credit-grants). Остановите сервер через Ctrl+C.
3. При тайм-ауте проверьте расход до повтора. Для 401/403 проверьте права ключа, для 429 проверьте баланс и лимиты.

По умолчанию сервер разрешает пять попыток за запуск. Переменная `IMAGE_BRIEF_LIMIT` принимает целые числа от 1 до 1000. Отправленная попытка учитывается и при ошибке. Это счетчик запросов. Лимит в долларах он не задает. [Безопасность](../SECURITY.md).
