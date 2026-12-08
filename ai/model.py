"""Small, genuinely trainable Vietnamese intent classifier (multinomial NB)."""
import json, math, re, collections, pathlib, datetime
from ai.training_data import load_examples, split_examples
ROOT = pathlib.Path(__file__).parent

def tokens(s):
    w = re.findall('\\w+', s.lower())
    return w + [a + '_' + b for a, b in zip(w, w[1:])]

def fit(rows):
    counts = {}
    docs = collections.Counter()
    vocab = set()
    for r in rows:
        label = r['label']
        docs[label] += 1
        t = tokens(r['text'])
        vocab.update(t)
        counts.setdefault(label, collections.Counter()).update(t)
    return {'counts': counts, 'docs': docs, 'vocab': sorted(vocab)}

def predict(s, m):
    v = set(m['vocab'])
    scores = {}
    n = sum(m['docs'].values())
    for label, c in m['counts'].items():
        scores[label] = math.log(m['docs'][label] / n) + sum((math.log((c.get(t, 0) + 1) / (sum(c.values()) + len(v))) for t in tokens(s) if t in v))
    best = max(scores, key=scores.get)
    e = {k: math.exp(x - scores[best]) for k, x in scores.items()}
    return (best, e[best] / sum(e.values()))

def train():
    rows, raw_count = load_examples()
    a, b = split_examples(rows)
    groups = {row['label'] for row in rows}
    # Evaluate on held-out examples before training the deployment model.
    m = fit(a)
    pairs = [(r['label'], predict(r['text'], m)[0]) for r in b]
    labels = sorted(groups)
    metrics = {}
    for l in labels:
        tp = sum((x == y == l for x, y in pairs))
        fp = sum((x != l and y == l for x, y in pairs))
        fn = sum((x == l and y != l for x, y in pairs))
        p = tp / max(1, tp + fp)
        r = tp / max(1, tp + fn)
        metrics[l] = {'precision': p, 'recall': r, 'f1': 2 * p * r / max(1e-12, p + r)}
    report = {'samples': len(rows), 'train': len(a), 'test': len(b), 'accuracy': sum((x == y for x, y in pairs)) / len(b), 'macro_f1': sum((x['f1'] for x in metrics.values())) / len(labels), 'per_label': metrics, 'trained_at': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'model': 'Multinomial Naive Bayes'}
    report['raw_samples'] = raw_count
    report['duplicates_removed'] = raw_count - len(rows)
    report['labels'] = labels
    report['confusion_matrix'] = [[sum(x == actual and y == predicted for x, y in pairs) for predicted in labels] for actual in labels]
    report['evaluation_note'] = 'Held-out unique examples; synthetic templates may remain similar. Not a real-world accuracy guarantee.'
    (ROOT / 'models/evaluation.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    (ROOT / 'models/test_predictions.json').write_text(json.dumps([{'text': row['text'], 'actual': x, 'predicted': y} for row, (x, y) in zip(b, pairs)], ensure_ascii=False, indent=2), encoding='utf-8')
    m = fit(rows)
    m['report'] = report
    tmp = ROOT / 'models/model.tmp'
    tmp.write_text(json.dumps(m, ensure_ascii=False), encoding='utf-8')
    tmp.replace(ROOT / 'models/model.json')
    return report

def load():
    if not (ROOT / 'models/model.json').exists():
        train()
    return json.loads((ROOT / 'models/model.json').read_text(encoding='utf-8'))
if __name__ == '__main__':
    print(json.dumps(train(), ensure_ascii=False, indent=2))
