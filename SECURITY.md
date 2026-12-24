# Безопасность · Security

**[Закрытое сообщение об уязвимости / Report privately](https://github.com/SEO-Gravity/image-brief-kit/security/advisories/new)**

### Русский

В режиме API сервер записывает полученные PNG на диск. Выбирайте личный каталог и проверьте, включена ли его облачная синхронизация. Закрытие страницы не удаляет файлы. Каждая отправленная попытка может оплачиваться, включая остановленные запросы.

- Для одного пользователя на доверенном компьютере. Сервер слушает только `127.0.0.1`. Не открывайте его через туннель, прокси или общий хостинг. Процессы на том же компьютере могут обращаться к серверу.
- Для работы с изображениями достаточно HTML. В нем сетевые подключения скрипта заблокированы. Внешние ссылки в справке открываются по вашему нажатию.
- Ключ нужен только серверу в режиме `live`. Не вставляйте его в чат, файлы, скриншоты или задачи. Если ключ раскрыт, [отзовите его](https://platform.openai.com/api-keys) и проверьте [расход](https://platform.openai.com/usage).
- JSON содержит текст задания. Чужой проект открывайте как данные. Проверьте текст перед отправкой. Внешние запросы не повторяются автоматически. Ошибка соединения не отменяет возможный расход.
- Проверяйте изменения перед запуском чужого кода. Не передавайте ключ сборкам из сторонних веток. Публичный пример должен воспроизводиться на демоданных.

### English

Live mode saves generated PNGs to disk. Choose a private folder and review its cloud sync settings. Closing the tab leaves files on disk. A stopped request may still be billed.

- Single-user tool for a trusted computer. The server binds to `127.0.0.1`. Avoid public hosting, tunnels or shared proxies. Other local processes can reach the server.
- For local image work use the standalone HTML. Its content security policy blocks script connections. Help links open external sites only when clicked.
- Only the live server needs a key. Never paste secrets into chat, files, screenshots or issues. [Revoke exposed keys](https://platform.openai.com/api-keys) and check [Usage](https://platform.openai.com/usage).
- Project JSON includes prompt text. Treat imported files as data. Review the prompt before sending. The app does not retry automatically. A timeout may still incur charges.
- Review outside changes before running code. Never use keys with untrusted builds. Reproduce issues on the demo.

[OpenAI API key safety](https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety)
