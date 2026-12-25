"""Deterministically prune the tokenizer and tied embedding, never consulting train/test examples."""

import json, tempfile
from pathlib import Path
from transformers import AutoTokenizer
import torch
from torch import nn

KEEP = 160000


def tokenizer(src):
    root = Path(src)
    raw = json.loads((root / "tokenizer.json").read_text())
    cfg = json.loads((root / "tokenizer_config.json").read_text())
    model = raw["model"]
    vocab = model["vocab"]
    n = len(vocab)
    assert n == 248044 and all(i < KEEP for k, i in vocab.items() if len(k) == 1)
    v = {k: i for k, i in vocab.items() if i < KEEP}
    model["vocab"] = v

    def ok(m):
        a, b = m.split(" ") if isinstance(m, str) else m
        return a in v and b in v and a + b in v

    model["merges"] = [m for m in model["merges"] if ok(m)]
    assert all(a["id"] == n + j for j, a in enumerate(raw["added_tokens"]))
    for a in raw["added_tokens"]:
        a["id"] -= n - KEEP
    cfg["added_tokens_decoder"] = {
        str(int(k) - n + KEEP): v for k, v in cfg["added_tokens_decoder"].items()
    }
    with tempfile.TemporaryDirectory() as tmp:
        out = Path(tmp)
        for k, value in [("tokenizer.json", raw), ("tokenizer_config.json", cfg)]:
            (out / k).write_text(json.dumps(value, ensure_ascii=False))
        tok = AutoTokenizer.from_pretrained(out, local_files_only=True)
    assert tok.eos_token_id == KEEP + 2 and tok.pad_token_id == KEEP
    old = AutoTokenizer.from_pretrained(root, local_files_only=True)
    tok.kept_ids = [
        old.convert_tokens_to_ids(tok.convert_ids_to_tokens(i))
        for i in range(KEEP, len(tok))
    ]
    assert None not in tok.kept_ids and len(set(tok.kept_ids)) == len(tok.kept_ids)
    return tok


@torch.no_grad()
def shrink(net, tok):
    old = net.get_input_embeddings().weight
    assert old.data_ptr() == net.lm_head.weight.data_ptr()
    new = torch.cat((old[:KEEP], old[tok.kept_ids])).contiguous()
    assert new.size(0) == len(tok)
    embedding = nn.Embedding.from_pretrained(new, freeze=True)
    net.set_input_embeddings(embedding)
    net.lm_head.weight = embedding.weight
    net.lm_head.out_features = len(tok)
    for obj in (net, net.model, net.model.config, net.config):
        obj.vocab_size = len(tok)
    for obj in (net.config, net.generation_config, net.model.config):
        obj.eos_token_id = tok.eos_token_id
        obj.pad_token_id = tok.pad_token_id
        obj.bos_token_id = tok.bos_token_id
    n = sum(x.numel() for x in net.parameters())
    assert n + 3000000 <= 4000000000, n
    return n
