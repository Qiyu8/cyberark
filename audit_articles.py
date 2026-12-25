"""Find short exhibits. Run python -X utf8 audit_articles.py [--list] [--min-chars 100]."""
import argparse
from collections import Counter
import json
from pathlib import Path
import re

DATA = Path(__file__).resolve().parent / 'data'


def body_length(text):
    """Approximate Chinese prose length, excluding metadata, tables and references."""
    text = re.sub(r'\A\ufeff?---[ \t]*\n.*?\n---[ \t]*\n', '', text, flags=re.S)
    text = re.split(r'(?m)^#{1,6}\s*(?:参考|资料来源|外部链接|延伸阅读)', text)[0]
    text = re.sub(r'!\[.*?\]\(.*?\)|\[([^\]]+)\]\([^)]+\)', r'\1', text)
    lines = (line.strip() for line in text.splitlines())
    prose = ''.join(line for line in lines if not re.match(r'#|\||(?:[-*] )?\*\*[^*]+\*\*\s*[:：]', line))
    return len(re.findall(r'[一-龥]', prose))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--min-chars', type=int, default=100)
    parser.add_argument('--list', action='store_true', help='列出每篇待复核原文的路径')
    parser.add_argument('--sub', help='仅检查一个子分类，例如 nobel-physicsTop50')
    args = parser.parse_args()
    counts = Counter()
    total = 0
    for cat, _, sub, label, items in json.loads((DATA / 'world-catalog.json').read_text('utf8')):
        if args.sub and sub != args.sub:
            continue
        for name, filename, *_ in items:
            path = DATA / 'md' / cat / sub / filename
            size = body_length(path.read_text('utf8'))
            total += 1
            if size < args.min_chars:
                counts[(cat, sub, label)] += 1
                if args.list:
                    print(size, name, path.relative_to(DATA.parent), sep='\t')
    if not total:
        parser.error('找不到对应的展位')
    print(f'共检查 {total} 个展位，正文不足 {args.min_chars} 个汉字的有 {sum(counts.values())} 个，需人工复核')
    for (cat, sub, label), count in counts.most_common():
        print(count, label, f'{cat}/{sub}', sep='\t')


if __name__ == '__main__':
    main()
