"""Synthetic v2 fixtures following export_comic.dart and pack_folder_zip.

No source-app export was captured. Regenerate with Python 3; image contents
are tiny valid PNGs and the ZIP entries are Stored with Unix mode 0644.
"""
import copy
import json
import struct
import zlib
import zipfile
from pathlib import Path

ROOT = Path(__file__).parent
JM = 'bf99008d-010b-4f17-ac7c-61a9b57dc3d9'


def png(rgb):
    def chunk(kind, data):
        return struct.pack('>I', len(data)) + kind + data + struct.pack('>I', zlib.crc32(kind + data))
    return (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', 1, 1, 8, 2, 0, 0, 0))
            + chunk(b'IDAT', zlib.compress(b'\0' + bytes(rgb))) + chunk(b'IEND', b''))


def make(name, source, original, processed, pages):
    info = {'comicInfo': {'id': name, 'title': '测试漫画', 'description': '简介',
                          'cover': {'url': 'https://example.invalid/cover', 'extern': {'path': 'covers/book.png'}},
                          'creator': {'name': '作者'}, 'titleMeta': [], 'metadata': []},
            'eps': [{'id': c['logicalKey'], 'name': c['name'], 'order': c['order'],
                     'logicalKey': c['logicalKey'], 'requestId': c['taskChapterId'],
                     'storageChapterId': c['storageChapterId']} for c in original],
            'extern': {'version': 'v2', 'source': source, 'downloadChapters': original}}
    result = copy.deepcopy(info)
    result['eps'] = []
    result['extern']['downloadChapters'] = []
    for index, (chapter, folder) in enumerate(processed):
        base = copy.deepcopy(chapter)
        result['eps'].append({'id': chapter['logicalKey'], 'name': folder, 'order': index + 1,
                              'logicalKey': chapter['logicalKey'], 'requestId': chapter['taskChapterId'],
                              'storageChapterId': chapter['storageChapterId']})
        base['name'], base['order'] = folder, index + 1
        # _resolveChapterFiles 跳过已确认的 404；_buildProcessedDetail
        # 再按导出文件数量取原始 images 的前 N 项并覆盖文件名。
        count = sum(not image['extern'].get('downloadSkipped', False) for image in base['images'])
        base['images'] = base['images'][:count]
        for i, image in enumerate(base['images']):
            image['name'] = image['path'] = f'{i + 1}.png'
        result['extern']['downloadChapters'].append(base)
    entries = [('comic_info.json', json.dumps(info, ensure_ascii=False).encode()),
               ('processed_comic_info.json', json.dumps(result, ensure_ascii=False).encode()),
               ('cover.png', png((0, 255, 0)))] + [(path, png(color)) for path, color in pages]
    with zipfile.ZipFile(ROOT / f'{name}.zip', 'w') as archive:
        for path, data in entries:
            entry = zipfile.ZipInfo(path, (2026, 1, 1, 0, 0, 0))
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            entry.compress_type = zipfile.ZIP_STORED
            archive.writestr(entry, data)


def chapter(logical, request, storage, title, order, paths):
    return {'id': storage, 'logicalKey': logical, 'taskChapterId': request, 'storageChapterId': storage,
            'name': title, 'order': order, 'groupTitle': '', 'images': [
                {'id': str(i + 1), 'name': f'page{i + 1}', 'path': path, 'url': '', 'extern': {}}
                for i, path in enumerate(paths)]}


a = chapter('logical-a', 'request-a', 'disk-a', '第一话', 1, ['remote/missing.png', 'remote/a1.png', 'remote/a2.png'])
a['images'][0]['extern']['downloadSkipped'] = True
b = chapter('logical-b', 'request-b', 'disk-b', '第二话', 2, ['remote/b.png'])
make('multi', 'source', [a, b], [(b, '1.第二话'), (a, '2.第一话')], [
    ('1.第二话/1.png', (255, 0, 0)), ('2.第一话/1.png', (0, 0, 255)), ('2.第一话/2.png', (255, 255, 0))])
jm = chapter('123456', '123456', 'jm-storage', 'JM 第一话', 1, ['media/123456/00001.jpg'])
make('jm', JM, [jm], [(jm, 'JM 第一话')], [('JM 第一话/1.png', (128, 0, 128))])
