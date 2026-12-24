# Image Brief Kit by SEO-gravity.ru

**[English](docs/README.en.md)** · [Инструкция для ИИ](AI.md) · [Расходы и бонусы](docs/API.ru.md) · [Участие](CONTRIBUTING.md) · [MIT](LICENSE)

Одна иллюстрация для обложки, поста и сторис. Подвиньте каждый кадр отдельно и скачайте PNG. Если картинки еще нет, соберите промпт в редакторе и передайте его в генератор изображений.

**Скачать бесплатно** · [macOS ZIP](https://github.com/SEO-Gravity/image-brief-kit/releases/latest/download/Image-Brief-Kit-macOS.zip) · [Windows ZIP](https://github.com/SEO-Gravity/image-brief-kit/releases/latest/download/Image-Brief-Kit-Windows.zip) · [HTML](https://github.com/SEO-Gravity/image-brief-kit/releases/latest/download/Image-Brief-Kit.html)

<p>
  <a href="examples/gallery/escape.jpg"><img src="examples/gallery/escape.jpg" width="32%" alt="Маяк на клавише Esc"></a>
  <a href="examples/gallery/cassette.jpg"><img src="examples/gallery/cassette.jpg" width="32%" alt="Водопад внутри аудиокассеты"></a>
  <a href="examples/gallery/ramen.jpg"><img src="examples/gallery/ramen.jpg" width="32%" alt="Лапшичная внутри старого монитора"></a>
</p>

[Три готовых примера с настройками кадра](examples/gallery/) · [Три формата одного рисунка](examples/gallery/#demo)

Скачайте [маяк](examples/gallery/escape.jpg) и [его настройки](examples/gallery/escape.json). Откройте картинку, затем проект и выберите **Свой размер**. Получится кадр 1200 × 900. Ключ и генерация не нужны.

## Первый PNG

1. Распакуйте ZIP и откройте `Image-Brief-Kit.html` в браузере. Если скачали один HTML, откройте его сразу. Установка, аккаунт и ключ не нужны.
2. Нажмите **Открыть картинку** или оставьте маяк. Выберите обложку 1280 × 720, квадрат 1024 × 1024, историю 1080 × 1920 или свой размер.
3. Подвиньте кадр и нажмите **Скачать PNG**. Чтобы продолжить позже, сохраните исходник и JSON отдельно. Сначала откройте картинку, затем ее проект.

Поддерживаются PNG, JPEG и WebP до 16 МиБ и 16 Мп. Вкладка хранит до семи ваших изображений и демо. Экспорт увеличенного фрагмента не добавит детализации.

## Сколько стоит

| Действие | Расход |
| --- | --- |
| Собрать промпт, кадрировать, скачать PNG | Бесплатно, работает офлайн. Фото остается в браузере |
| Вставить текст в чат | Действуют лимиты выбранного сервиса |
| Создать картинку через OpenAI Images API | Баланс API. Требуются отдельный запуск и подтверждение каждого запроса |

Например, при цене **$0,02572 за попытку** три варианта обойдутся примерно в **$0,077**. Можно сделать сколько угодно кадрирований выбранной картинки. [Расчет на $20, $100, $200 и $500, активация API-кредитов и запуск](docs/API.ru.md).

## Как доработать

Оба архива включают исходники. Для локального сервера нужен [Node.js](https://nodejs.org/) 22.12+. Устанавливать пакеты не нужно.

```sh
npm start
npm run verify
```

Первая команда покажет локальный адрес. Остановите сервер через Ctrl+C перед проверками. В Windows PowerShell можно использовать `npm.cmd`. Проверки собирают HTML и имитируют ответы провайдера без платных вызовов.

[Задания для Codex, Claude, Gemini и небольших моделей](AI.md) · [Архитектура](docs/ARCHITECTURE.md) · [Сообщить об ошибке или предложить решение](https://github.com/SEO-Gravity/image-brief-kit/issues/new/choose) · [Безопасность](SECURITY.md)

[SEO-gravity.ru](https://seo-gravity.ru/) · [Изменения](CHANGELOG.md) · [Выпуски](https://github.com/SEO-Gravity/image-brief-kit/releases)
