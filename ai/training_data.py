"""Load labeled Vietnamese examples and construct a reproducible split."""
import collections
import csv
import pathlib
import random
import unicodedata

DATASET = pathlib.Path(__file__).parent / 'datasets' / 'dataset.csv'


def load_examples():
    with DATASET.open(encoding='utf-8-sig', newline='') as stream:
        raw = list(csv.DictReader(stream))
    examples = {}
    for row in raw:
        text = ' '.join(unicodedata.normalize('NFC', row['text']).strip().split())
        label = row['label'].strip()
        if not text or not label:
            raise ValueError('Empty training text or label')
        key = text.casefold()
        if key in examples and examples[key]['label'] != label:
            raise ValueError('Conflicting labels: ' + text)
        examples[key] = {'text': text, 'label': label}
    return list(examples.values()), len(raw)


def split_examples(rows):
    groups = collections.defaultdict(list)
    for row in rows:
        groups[row['label']].append(row)
    if len(groups) < 2 or any(len(group) < 4 for group in groups.values()):
        raise ValueError('Mỗi nhãn cần ít nhất 4 câu khác nhau')
    rng = random.Random(42)
    train, test = [], []
    for label in sorted(groups):
        group = groups[label][:]
        rng.shuffle(group)
        n = max(1, len(group) // 4)
        test.extend(group[:n])
        train.extend(group[n:])
    return train, test
