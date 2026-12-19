#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""赛博方舟数据构建与校验脚本（仅标准库）。

输入
====
data/taxonomy.json      分类/榜单的中文名、图标、颜色与顺序（唯一展示名来源）
data/entities/**.json   榜单条目与排名顺序（人工维护的榜单成员）
data/md/**.md           Markdown 正文（内容源，H1 用作展示名）
data/featured.json      首页精选（人工维护）

输出
====
data/entities/**.json   规范化后的榜单（剔除索引页/重复项，补全展示名与文件路径）
data/nav-tree.json      导航树（数量、子榜单、hasSubDirs 全部按实际数据计算）
data/search-index.json  搜索索引（按名称去重，alts 表示收录处数）
sitemap.xml             站点地图
build-report.json       校验报告

用法
====
python build.py           写入生成结果；有错误则退出码 1
python build.py --check   不写入，校验数据一致且生成物为最新；不通过则退出码 1
"""
import argparse
import collections
import hashlib
import json
import os
import re
import sys
import urllib.parse
import xml.sax.saxutils

BASE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(BASE, 'data')
MD = os.path.join(DATA, 'md')
ENT = os.path.join(DATA, 'entities')
TAXONOMY = os.path.join(DATA, 'taxonomy.json')
FEATURED = os.path.join(DATA, 'featured.json')
NAV = os.path.join(DATA, 'nav-tree.json')
SEARCH = os.path.join(DATA, 'search-index.json')
WORLD = os.path.join(DATA, 'world-catalog.json')
REPORT = os.path.join(BASE, 'build-report.json')
SITEMAP = os.path.join(BASE, 'sitemap.xml')

NUMBER_PREFIX = re.compile(r'^\d+\s*[.、)]\s*')
TOPN = re.compile(r'Top\s*\d+', re.I)
MARKDOWN_NOISE = re.compile(r'[*`]')
TABLE_ROW = re.compile(r'^\|([^|]+)\|([^|]+)\|')
OVERVIEW_STEMS = {'00-index', '00_index', 'zonglan', 'zonglanjianjie'}
# 用于判断"同名是否同一实体"的身份字段
IDENTITY_KEYS = {'中文名', '英文名', '原名', '艺术家', '作者', '导演', '编剧', '主演',
                 '创作年份', '上映年份', '发行年份', '年份', '年代', '成立年份',
                 '出生年份', '逝世年份', '国籍', '出生地', '流派', '类型', '类别', '时期', '朝代'}


class Build:
    def __init__(self, check=False):
        self.check = check
        self.errors = []
        self.warnings = []
        self.stats = collections.Counter()
        self.stale = []
        self.removed = collections.defaultdict(list)
        self._cache = {}
        self._facts = {}
        self.taxonomy = self._load(TAXONOMY)
        self.categories = self.taxonomy['categories']

    # ---------- io ----------
    @staticmethod
    def _load(path):
        with open(path, encoding='utf-8') as f:
            return json.load(f)

    @staticmethod
    def _dump(obj, indent=None):
        if indent:
            return json.dumps(obj, ensure_ascii=False, indent=indent)
        return json.dumps(obj, ensure_ascii=False, separators=(',', ':'))

    def _write(self, path, text, crlf=False):
        data = text.replace('\n', '\r\n') if crlf else text
        if self.check:
            try:
                with open(path, encoding='utf-8', newline='') as f:
                    current = f.read()
            except FileNotFoundError:
                current = None
            # 忽略行尾差异，保证 Windows（CRLF 检出）与 Linux CI（LF 检出）结果一致
            same = current is not None and current.replace('\r\n', '\n') == data.replace('\r\n', '\n')
            if not same:
                self.stale.append(os.path.relpath(path, BASE))
            return
        with open(path, 'w', encoding='utf-8', newline='') as f:
            f.write(data)

    def error(self, msg):
        self.errors.append(msg)

    def warn(self, msg):
        self.warnings.append(msg)

    # ---------- md paths ----------
    @staticmethod
    def _md_path(cat, sub, filename):
        """与 pathUtils.js 的 buildMdPath 保持同一规则。"""
        if '/' in sub:
            parent, child = sub.split('/', 1)
            if '/' in filename:
                return os.path.join(MD, cat, parent, *filename.split('/'))
            return os.path.join(MD, cat, parent, child, *filename.split('/'))
        return os.path.join(MD, cat, sub, *filename.split('/'))

    def resolve_md(self, cat, sub, filename):
        """定位 md 文件；返回可用于 buildMdPath 的规范相对文件名。"""
        if os.path.exists(self._md_path(cat, sub, filename)):
            return filename
        basename = filename.rsplit('/', 1)[-1]
        matches = []
        for root, _dirs, files in os.walk(os.path.join(MD, cat)):
            if basename in files:
                matches.append(os.path.join(root, basename))
        if len(matches) == 1:
            found = matches[0]
            if '/' in sub:
                parent, child = sub.split('/', 1)
                bases = [os.path.join(MD, cat, parent, child), os.path.join(MD, cat, parent)]
            else:
                bases = [os.path.join(MD, cat, sub)]
            for base in bases:
                rel = os.path.relpath(found, base)
                if not rel.startswith('..') and not os.path.isabs(rel):
                    rel = rel.replace('\\', '/')
                    self.stats['rewritten_paths'] += 1
                    return rel
        if len(matches) > 1:
            self.error(f'{cat}/{sub}/{filename}: 找到多个同名 md，无法确定（{len(matches)} 个）')
        else:
            self.error(f'{cat}/{sub}/{filename}: 找不到 md 文件')
        return None

    # ---------- names ----------
    @staticmethod
    def clean_name(filename):
        name = filename.rsplit('/', 1)[-1]
        name = re.sub(r'\.md$', '', name, flags=re.I)
        name = re.sub(r'^\d+[_-]', '', name)
        return name.replace('-', ' ').replace('_', ' ').strip()

    @staticmethod
    def read_page_info(path):
        """读取首个 H1、身份字段签名与全文 hash（同一 md 只读一次）。"""
        h1 = ''
        pairs = {}
        parts = []
        try:
            with open(path, encoding='utf-8', errors='replace') as f:
                for line in f:
                    parts.append(line)
                    if not h1 and line.startswith('# '):
                        h1 = line[2:].strip()
                        continue
                    m = TABLE_ROW.match(line.strip())
                    if m:
                        key, value = m.group(1).strip(), m.group(2).strip()
                        if key and not set(key) <= set('-: '):
                            pairs[key] = value
        except OSError:
            return '', (), '', []
        identity = tuple(sorted((k, v) for k, v in pairs.items() if k in IDENTITY_KEYS))
        digest = hashlib.md5(''.join(parts).encode('utf-8')).hexdigest()
        facts = []
        for key, value in pairs.items():
            label = key.strip('* ')
            value = value.strip('* ')
            if (re.fullmatch(r'国家(?:/地区)?|国籍|地点|地区|所在地|作者|艺术家|画家|导演|作曲家|作家|诗人|歌手|演唱者|创始人|创立时间|发行年份|发行时间|出版年份|年份|年代|朝代|出生年份|出生地|出生日期|成立时间|建造年代|类型|体裁|风格|所属国家|所属领域|主要领域|总部|开发商|品牌|英文名|英文名称', label)
                    and re.fullmatch(r'[^<>\[\]*|]{1,35}', value)
                    and value not in ('未知', '不详', '无', '暂无', 'N/A', '-', '—')):
                facts.append((label, value))
        return h1, identity, digest, facts

    def display_name(self, h1, filename, ranking_name):
        fallback = self.clean_name(filename)
        if not h1:
            return fallback
        title = NUMBER_PREFIX.sub('', MARKDOWN_NOISE.sub('', h1)).strip()
        if not title:
            return fallback
        if '索引' in title or '总览' in title:
            return fallback
        if TOPN.search(title) or len(title) > 80:
            return fallback
        if title == ranking_name:
            return fallback
        return title

    @staticmethod
    def _is_overview(filename, h1):
        stem = os.path.basename(filename).rsplit('.', 1)[0].lower()
        if stem in OVERVIEW_STEMS or stem.endswith('_index'):
            return True
        return bool(h1 and ('索引' in h1 or '总览' in h1))

    # ---------- entity normalization ----------
    def normalize_ranking(self, cat, sub, ranking_name):
        key = f'{cat}/{sub}'
        if key in self._cache:
            return self._cache[key]
        path = os.path.join(ENT, cat, *sub.split('/')) + '.json'
        if not os.path.exists(path):
            self.error(f'{key}: 榜单 JSON 不存在')
            self._cache[key] = []
            return []
        raw = self._load(path)
        kept = []
        seen = set()
        seen_identity = {}
        for entry in raw:
            filename = entry.get('file', '')
            if not filename:
                self.error(f'{key}: 条目缺少 file 字段：{entry!r}')
                continue
            base = filename.rsplit('/', 1)[-1].lower()
            if base == 'index.md':
                self.removed['index'].append(f'{key}/{filename}')
                continue
            if filename in seen:
                self.removed['duplicate'].append(f'{key}/{filename}')
                continue
            resolved = self.resolve_md(cat, sub, filename)
            if resolved is None:
                continue
            md_path = self._md_path(cat, sub, resolved)
            h1, identity, digest, facts = self.read_page_info(md_path)
            self._facts[cat, sub, resolved] = facts
            if self._is_overview(resolved, h1):
                self.removed['overview'].append(f'{key}/{resolved}')
                continue
            name = self.display_name(h1, resolved, ranking_name)
            # 同名且身份字段一致（或内容完全相同）才视为重复；同名不同作品保留
            dedupe = (name, identity if identity else ('md5', digest))
            if dedupe in seen_identity:
                self.removed['duplicate_name'].append(f'{key}/{name}')
                continue
            seen.add(filename)
            seen.add(resolved)
            seen_identity[dedupe] = resolved
            kept.append({'name': name, 'file': resolved})
        self.stats['entities'] += len(kept)
        self._write(path, self._dump(kept, indent=2))
        self._cache[key] = kept
        return kept

    # ---------- taxonomy / dirs ----------
    def _check_layout(self):
        declared_cats = [c['slug'] for c in self.categories]
        on_disk = sorted(d for d in os.listdir(ENT) if os.path.isdir(os.path.join(ENT, d)))
        if sorted(declared_cats) != on_disk:
            self.error(f'data/entities 顶层目录与 taxonomy 不一致：多 {sorted(set(on_disk) - set(declared_cats))}，'
                       f'少 {sorted(set(declared_cats) - set(on_disk))}')
        for cat in self.categories:
            cat_dir = os.path.join(ENT, cat['slug'])
            disk = set()
            for name in os.listdir(cat_dir):
                full = os.path.join(cat_dir, name)
                if os.path.isdir(full):
                    for f in os.listdir(full):
                        if f.endswith('.json'):
                            disk.add(f'{name}/{f[:-5]}')
                elif name.endswith('.json'):
                    disk.add(name[:-5])
            declared = set()
            for sub in cat.get('subcategories', []):
                declared.add(sub['slug'])
                for child in sub.get('subcategories', []):
                    declared.add(f'{sub["slug"]}/{child["slug"]}')
            if disk != declared:
                self.error(f'{cat["slug"]}: 榜单目录与 taxonomy 不一致：多 {sorted(disk - declared)}，'
                           f'少 {sorted(declared - disk)}')

    def build_nav(self):
        nav = []
        for cat in self.categories:
            cat_dir = os.path.join(ENT, cat['slug'])
            subs = []
            cat_total = 0
            ranking_total = 0
            for sub in cat.get('subcategories', []):
                own = self.normalize_ranking(cat['slug'], sub['slug'], sub['name'])
                node = {
                    'slug': sub['slug'],
                    'name': sub['name'],
                    'entityCount': len(own),
                    'hasSubDirs': len({e['file'].split('/')[0] for e in own if '/' in e['file']}) > 1,
                }
                cat_total += len(own)
                ranking_total += 1
                children = []
                subdir = os.path.join(cat_dir, sub['slug'])
                declared_children = sub.get('subcategories', [])
                if declared_children:
                    if not os.path.isdir(subdir):
                        self.error(f'{cat["slug"]}/{sub["slug"]}: 声明了子榜单目录但目录不存在')
                    for child in declared_children:
                        child_own = self.normalize_ranking(
                            cat['slug'], f'{sub["slug"]}/{child["slug"]}', child['name'])
                        children.append({
                            'slug': child['slug'],
                            'name': child['name'],
                            'entityCount': len(child_own),
                            'hasSubDirs': len({e['file'].split('/')[0] for e in child_own if '/' in e['file']}) > 1,
                        })
                        cat_total += len(child_own)
                        ranking_total += 1
                if children:
                    node['subcategories'] = children
                if node['entityCount'] == 0 and not children:
                    self.error(f'{cat["slug"]}/{sub["slug"]}: 榜单为空')
                subs.append(node)
            nav.append({
                'slug': cat['slug'],
                'name': cat['name'],
                'icon': cat['icon'],
                'color': cat['color'],
                'subcategoryCount': len(subs),
                'rankingCount': ranking_total,
                'entityCount': cat_total,
                'subcategories': subs,
            })
        self._write(NAV, self._dump(nav, indent=2))
        self.stats['categories'] = len(nav)
        self.stats['rankings'] = sum(c['rankingCount'] for c in nav)
        return nav

    # ---------- search ----------
    def build_search(self, nav):
        groups = collections.OrderedDict()
        catalog = []
        for cat in nav:
            def add(sub_slug, sub_name, entries):
                # One row per ranking membership, including homonyms and repeat appearances.
                rows = []
                catalog.append([cat['slug'], cat['name'], sub_slug, sub_name, rows])
                for entry in entries:
                    path = f"{cat['slug']}/{sub_slug}/{entry['file']}"
                    key = hashlib.sha256(path.encode('utf-8')).hexdigest()[:16]
                    facts = self._facts[cat['slug'], sub_slug, entry['file']]
                    # Prefer a fact not already printed in the title.
                    options = [pair for pair in facts if pair[1] not in entry['name']]
                    fact = min(options, key=lambda pair: pair[0].startswith('英文'), default=None)
                    rows.append([entry['name'], entry['file'], key, fact])
                    groups.setdefault(entry['name'], []).append({
                        'name': entry['name'],
                        'en': self.clean_name(entry['file']),
                        'cat': cat['slug'],
                        'sub': sub_slug,
                        'file': entry['file'],
                        'catName': cat['name'],
                        'subName': sub_name,
                    })
            for sub in cat['subcategories']:
                add(sub['slug'], sub['name'], self.normalize_ranking(cat['slug'], sub['slug'], sub['name']))
                for child in sub.get('subcategories', []):
                    child_sub = f'{sub["slug"]}/{child["slug"]}'
                    add(child_sub, child['name'],
                        self.normalize_ranking(cat['slug'], child_sub, child['name']))
        self._write(WORLD, self._dump(catalog))
        index = []
        for name, rows in groups.items():
            row = rows[0]
            if len(rows) > 1:
                row = dict(row, alts=len(rows))
            index.append(row)
        self._write(SEARCH, self._dump(index))
        self.stats['search_entries'] = len(index)
        self.stats['search_duplicates_merged'] = sum(len(v) - 1 for v in groups.values())
        return index

    # ---------- featured ----------
    def check_featured(self):
        try:
            items = self._load(FEATURED)
        except FileNotFoundError:
            self.error('缺少 data/featured.json')
            return
        cat_by_slug = {c['slug']: c for c in self.categories}
        for item in items:
            cat = item.get('categorySlug')
            sub = item.get('subSlug')
            filename = item.get('file')
            if cat not in cat_by_slug:
                self.error(f'featured: 未知分类 {cat}')
                continue
            sub_slugs = {s['slug'] for s in cat_by_slug[cat]['subcategories']}
            if sub not in sub_slugs:
                self.error(f'featured: {cat} 下未知榜单 {sub}')
                continue
            if not filename or self.resolve_md(cat, sub, filename) is None:
                self.error(f'featured: 找不到 {cat}/{sub}/{filename}')
        self.stats['featured'] = len(items)

    # ---------- sitemap ----------
    def build_sitemap(self, nav):
        base = self.taxonomy.get('site', {}).get('baseUrl', 'https://example.com/')
        if not base.endswith('/'):
            base += '/'
        urls = [base]
        q = urllib.parse.quote
        for cat in nav:
            urls.append(f'{base}rankings.html?cat={q(cat["slug"])}')
            for sub in cat['subcategories']:
                urls.append(f'{base}entity-list.html?cat={q(cat["slug"])}&sub={q(sub["slug"], safe="")}')
                for child in sub.get('subcategories', []):
                    urls.append(f'{base}entity-list.html?cat={q(cat["slug"])}&sub={q(sub["slug"] + "/" + child["slug"], safe="")}')
        lines = ['<?xml version="1.0" encoding="UTF-8"?>',
                 '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
        for url in urls:
            lines.append(f'  <url><loc>{xml.sax.saxutils.escape(url)}</loc></url>')
        lines.append('</urlset>')
        self._write(SITEMAP, '\n'.join(lines) + '\n')
        self.stats['sitemap_urls'] = len(urls)

    # ---------- md hygiene ----------
    def check_unreferenced_md(self, nav):
        referenced = set()
        for cat in nav:
            for sub in cat['subcategories']:
                for slug in [sub['slug']] + [f'{sub["slug"]}/{c["slug"]}' for c in sub.get('subcategories', [])]:
                    for entry in self.normalize_ranking(cat['slug'], slug, sub['name']):
                        referenced.add(os.path.normpath(self._md_path(cat['slug'], slug, entry['file'])))
        total = 0
        orphans = 0
        for root, _dirs, files in os.walk(MD):
            for name in files:
                if not name.lower().endswith('.md'):
                    continue
                total += 1
                if os.path.normpath(os.path.join(root, name)) not in referenced:
                    orphans += 1
        self.stats['md_files'] = total
        self.stats['md_unreferenced'] = orphans
        if orphans:
            self.warn(f'{orphans} 个 md 未被任何榜单引用（多为 INDEX.md 或素材页）')

    # ---------- run ----------
    def run(self):
        self._check_layout()
        nav = self.build_nav()
        self.build_search(nav)
        self.check_featured()
        self.build_sitemap(nav)
        self.check_unreferenced_md(nav)

        for kind, items in self.removed.items():
            self.stats[f'removed_{kind}'] = len(items)
        report = {
            'stats': dict(self.stats),
            'errors': self.errors,
            'warnings': self.warnings,
            'removed': {k: v[:50] for k, v in self.removed.items()},
            'stale': self.stale,
        }
        if self.check:
            print(self._dump(report, indent=2))
        else:
            with open(REPORT, 'w', encoding='utf-8', newline='\n') as f:
                json.dump(report, f, ensure_ascii=False, indent=2)
                f.write('\n')
            print(self._dump(report['stats'], indent=2))
            for warning in self.warnings:
                print('WARN', warning)
            for error in self.errors:
                print('ERROR', error)
            print(f"report: {os.path.relpath(REPORT, BASE)}")
        return 1 if (self.errors or self.stale) else 0


def main():
    parser = argparse.ArgumentParser(description='构建并校验赛博方舟数据')
    parser.add_argument('--check', action='store_true', help='只校验，不写入')
    args = parser.parse_args()
    return Build(check=args.check).run()


if __name__ == '__main__':
    sys.exit(main())
