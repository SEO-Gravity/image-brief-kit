# Архитектура · Architecture

```mermaid
flowchart LR
  A[Brief] --> B[Prompt]
  B --> C[Manual copy]
  C --> D[Local image]
  B --> E{Live + confirmation}
  E --> F[Local Node server]
  F --> G[OpenAI Images API]
  G --> D
  D --> H[Canvas]
  H --> I[PNG]
  A --> J[Project JSON]
  H -->|Crop settings| J
```

| Файл / File | Назначение | Purpose |
| --- | --- | --- |
| `web/core.mjs` | Стили, размеры, шаблон промпта, импорт JSON | Pure prompt, crop and project functions |
| `web/app.mjs`, `web/index.html`, `web/locale.mjs` | Интерфейс и два языка | UI state, events and translations |
| `web/sample.mjs`, `web/image-info.mjs` | Демо и проверка заголовков файлов | Canvas demo and header checks before decoding |
| `src/start.mjs`, `src/server.mjs` | Локальный сервер, лимит и защита от повторов | Loopback server, attempt cap and replay checks |
| `src/providers/openai.mjs` | Запрос PNG, расчет стоимости, фильтр ошибок | PNG request, cost estimate and safe errors |
| `scripts/build.mjs` | Сборка автономного HTML | Combines modules and pins the inline script hash |

The server limits active requests to four across all tabs. Each request reserves its own session attempt before contacting the provider. Disconnecting aborts that request. A completed response is saved under a unique filename when the server has an output directory. Manual download stays available if the disk write fails.

`brief.size` is the requested source size. Older projects without this property load at 1024 × 1024. The independent `custom` field still controls the export crop. The number of requests is deliberately excluded from the project file.

### Как расширить

- **Стиль.** Добавьте одинаковый ключ в `styles` и `englishStyles`. [Пример задания](../AI.md).
- **Формат.** Для разового размера достаточно интерфейса. Для нового пресета добавьте запись в `frames` и миграцию в `readProject`. В версии 2 старые проекты получают кадр 780 × 440 со сдвигом 50%.
- **Кадр.** Из демо 1600 × 1600 для обложки берется 1600 × 900. Видимая площадь составляет 56,25%. По центру верхний край лежит на отметке 350 пикселей. Предпросмотр ограничен 1280 пикселями, экспорт использует исходник.
- **Провайдер.** Подключите функцию через `makeServer(generate, limit, outputDir)`. Адаптер принимает проверенное задание и AbortSignal, выходом служит `{png, tokens, micros?}`. Задайте фиксированный адрес на сервере. Не принимайте адрес и ключ из JSON. Тестируйте без сети.
- **Сборка.** Если добавили модуль, включите его в список сборщика и маршруты сервера. Поддерживаются именованные импорты без псевдонимов. Проверьте `npm run verify`.

### Extending the editor

- **Styles.** Add matching keys to `styles` and `englishStyles`. [Example task](AI.en.md).
- **Frames.** Use Custom size for one-off crops. For a permanent preset update `frames` and migrate older projects in `readProject`. Version 2 gives older files a centered 780 × 440 custom frame.
- **Geometry.** The 1600 × 1600 demo yields a 1600 × 900 cover crop. It retains 56.25% of the source area, starting 350 pixels down at the center position. Preview is capped at 1280 px. Export draws from the original.
- **Providers.** Inject a function into `makeServer(generate, limit, outputDir)`. It receives a validated brief and an AbortSignal and returns `{png, tokens, micros?}`. Pin the endpoint server-side. Reject credentials and URLs in project settings. Mock all requests in tests.
- **Build.** Register new modules in the bundler and server asset list. The minimal bundler supports named imports without aliases. Run `npm run verify`.
