import pathlib, json, threading
from ai.training_data import load_examples, split_examples
ROOT = pathlib.Path(__file__).parent
MODEL = ROOT / 'models/phobert-model'
lock = threading.Lock()
cache = None

def segment(text):
    from underthesea import word_tokenize
    return word_tokenize(text, format='text')

def train():
    import torch
    from transformers import AutoTokenizer, AutoModelForSequenceClassification, Trainer, TrainingArguments
    from sklearn.metrics import accuracy_score, f1_score
    rows, raw_count = load_examples()
    training, testing = split_examples(rows)
    labels = sorted(set((r['label'] for r in rows)))
    a = [segment(r['text']) for r in training]
    b = [segment(r['text']) for r in testing]
    y = [labels.index(r['label']) for r in training]
    z = [labels.index(r['label']) for r in testing]
    name = 'vinai/phobert-base-v2'
    tok = AutoTokenizer.from_pretrained(name)
    model = AutoModelForSequenceClassification.from_pretrained(name, num_labels=len(labels), id2label=dict(enumerate(labels)), label2id={v: i for i, v in enumerate(labels)})

    class Data(torch.utils.data.Dataset):

        def __init__(self, t, y):
            self.enc = tok(t, truncation=True, padding='max_length', max_length=128)
            self.y = y

        def __len__(self):
            return len(self.y)

        def __getitem__(self, i):
            return {**{k: torch.tensor(v[i]) for k, v in self.enc.items()}, 'labels': torch.tensor(self.y[i])}
    trainer = Trainer(model=model, args=TrainingArguments(output_dir=str(ROOT / 'models/checkpoints'), num_train_epochs=3, per_device_train_batch_size=8, per_device_eval_batch_size=8, report_to='none', save_strategy='no', seed=42), train_dataset=Data(a, y), eval_dataset=Data(b, z), compute_metrics=lambda p: {'accuracy': accuracy_score(p.label_ids, p.predictions.argmax(-1)), 'macro_f1': f1_score(p.label_ids, p.predictions.argmax(-1), average='macro')})
    trainer.train()
    metrics = trainer.evaluate()
    metrics.update(samples=len(rows), raw_samples=raw_count, train=len(training), test=len(testing))
    trainer.save_model(str(MODEL))
    tok.save_pretrained(str(MODEL))
    (MODEL / 'metrics.json').write_text(json.dumps(metrics, indent=2), encoding='utf-8')
    print(metrics)

def predict(text):
    global cache
    import torch
    from transformers import AutoTokenizer, AutoModelForSequenceClassification
    with lock:
        stamp = (MODEL / 'metrics.json').stat().st_mtime
        if cache is None or cache[0] != stamp:
            m = AutoModelForSequenceClassification.from_pretrained(str(MODEL))
            m.eval()
            cache = (stamp, AutoTokenizer.from_pretrained(str(MODEL)), m)
        _, tok, m = cache
        with torch.no_grad():
            p = m(**tok(segment(text), return_tensors='pt', truncation=True, max_length=128)).logits.softmax(-1)[0]
            i = int(p.argmax())
            return (m.config.id2label[i], float(p[i]))
if __name__ == '__main__':
    train()
