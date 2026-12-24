"""Package the reviewed Git snapshot, never untracked local files. Python 3.9+."""
from hashlib import sha256
from pathlib import Path
from subprocess import check_output
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'dist'
HTML = 'Image-Brief-Kit.html'


def git(*args):
    return check_output(['git', *args], cwd=ROOT)


def start_guide(system):
    if system == 'macOS':
        unpack = 'Откройте ZIP в Finder. / Double-click the ZIP in Finder.'
        check = 'npm run verify'
    else:
        unpack = 'В Проводнике выберите «Извлечь все». / Choose Extract All in File Explorer.'
        check = 'npm.cmd run verify'
    return f"""Image Brief Kit 0.3.0 by SEO-gravity.ru · {system}

{unpack}

РУССКИЙ
1. Откройте Image-Brief-Kit.html в браузере. Ключ и установка не нужны.
2. Нажмите «Открыть картинку» или попробуйте демо. Выберите кадр и скачайте PNG.
3. Сохраните исходник отдельно от JSON. Вкладка не хранит данные после перезагрузки.

AI.md — короткие задания для текстового чата и помощника по коду.
Для генерации распакуйте весь архив. Нужны Node.js 22.12+ и ключ OpenAI.
Следуйте docs/API.ru.md. До четырех запросов за запуск серии. Возможны списания.
Готовые PNG автоматически попадают в Pictures/Image Brief Kit по датам.
Разработка — откройте терминал в этой папке. Node.js 22.12+, {check}

ENGLISH
1. Open Image-Brief-Kit.html in a browser and click EN. No install or key required.
2. Click Open image or try the demo. Choose a crop and save a PNG.
3. Keep the original file and JSON separately. Reloading clears the session.

docs/AI.en.md — prompts for a chat or coding assistant.
For generation, extract the entire ZIP. You need Node.js 22.12+ and an OpenAI key.
Follow docs/API.en.md. Up to four requests per batch. Charges may apply.
Completed PNGs are saved under Pictures/Image Brief Kit by date.
Development — in this folder with Node.js 22.12+, run {check}
"""


def main():
    if git('status', '--porcelain', '--untracked-files=no'):
        raise SystemExit('Commit and review the changes before packaging.')
    names = git('ls-tree', '-r', '--name-only', 'HEAD').decode().splitlines()
    files = {}
    for name in sorted(names):
        path = Path(name)
        if path.is_absolute() or '..' in path.parts or (ROOT / path).is_symlink():
            raise SystemExit('Unsupported path: ' + name)
        if name.startswith('.github/'):
            continue
        if name not in {HTML, 'LICENSE', '.gitignore', '.gitattributes', 'package.json'}:
            if path.suffix not in {'.md', '.mjs', '.py', '.css', '.html'} and name not in {
                'examples/night.json', 'docs/preview.jpg', 'docs/square.jpg', 'docs/story.jpg',
                'examples/gallery/escape.jpg', 'examples/gallery/escape.json',
                'examples/gallery/cassette.jpg', 'examples/gallery/cassette.json',
                'examples/gallery/ramen.jpg', 'examples/gallery/ramen.json',
                'docs/github-actions.yml'
            }:
                raise SystemExit('Review unexpected file: ' + name)
        files[name] = git('show', 'HEAD:' + name)

    OUT.mkdir(exist_ok=True)
    (OUT / HTML).write_bytes(files[HTML])
    artifacts = [HTML]
    for system in ['macOS', 'Windows']:
        filename = 'Image-Brief-Kit-' + system + '.zip'
        guide = start_guide(system)
        if system == 'Windows':
            guide = guide.replace('\n', '\r\n')
        bundle = {'START-HERE.txt': guide.encode('utf-8-sig'), **files}
        with ZipFile(OUT / filename, 'w') as archive:
            for name, data in bundle.items():
                entry = ZipInfo('Image-Brief-Kit/' + name)
                entry.create_system = 3
                entry.external_attr = 0o100644 << 16
                archive.writestr(entry, data, compress_type=ZIP_DEFLATED, compresslevel=9)
        artifacts.append(filename)
    lines = [sha256((OUT / name).read_bytes()).hexdigest() + '  ' + name for name in artifacts]
    (OUT / 'SHA256SUMS.txt').write_bytes(('\n'.join(lines) + '\n').encode())
    print('Packaged', len(files), 'files per platform plus START-HERE.txt')


if __name__ == '__main__':
    main()
