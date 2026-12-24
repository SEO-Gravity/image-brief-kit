# Проверка выпуска · Release checks

### Перед выпуском

1. Из чистого проекта на Node.js 22.12+ выполните `node scripts/build.mjs --check` и `npm run verify`. Нужен локальный порт. Внешние вызовы заменены тестовыми ответами.
2. Проверьте автономный HTML и `npm start` на русском и английском. Попробуйте PNG, JPEG, WebP, старый JSON, свои размеры и узкое окно.
3. Проверьте историю Git и архивы на секреты, личные данные и лишние файлы. Убедитесь, что реальный вызов API явно отделен от демо.
4. Из чистого Git checkout с Python 3.9+ выполните `python3 scripts/package.py`. В Windows можно использовать `py -3 scripts/package.py`. Архивы и SHA-256 появятся в `dist/`. Для запуска редактора Python не нужен.
5. Скачайте выпущенные архивы, проверьте контрольные суммы и повторите тесты из распакованных папок.

### Before release

1. In a clean checkout with Node.js 22.12+ run `node scripts/build.mjs --check` and `npm run verify`. Tests use a loopback port and mock the provider.
2. Check both languages in the portable file and with `npm start`. Try PNG, JPEG, WebP, a legacy JSON file, custom sizes and a narrow window.
3. Review Git history and archives for private data and unrelated files. Keep live requests separate from demo checks.
4. Run `python3 scripts/package.py` or `py -3 scripts/package.py` in a clean checkout with Python 3.9+. Find the archives and SHA-256 manifest in `dist/`. The editor itself does not need Python.
5. Download the release, check the hashes and run tests in both extracted archives.

### GitHub Actions

[Шаблон / Template](github-actions.yml) · Node.js 22, 24 · macOS, Windows, Linux

Шаблон не запускается из docs. Для включения в собственном репозитории проверьте настройки доступа и скопируйте его в `.github/workflows/test.yml`. Ключи API не нужны.

This template is inactive in docs. To enable it in your repository review its permissions and copy it to `.github/workflows/test.yml`. No API secrets are needed.
