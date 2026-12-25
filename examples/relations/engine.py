"""Local answer verification with a single model and a candidate-blind draft."""

import math
import time
import torch
from torch import nn
import torch.nn.functional as F


def prompt(q, a):
    return (
        "<|im_start|>user\n"
        + q
        + "\nProposed answer: "
        + a
        + "\nIs the proposed answer fully correct from the supplied information?\nA. No\nB. Yes\nReply with one letter.<|im_end|>\n<|im_start|>assistant\n<think>\n\n</think>\n\n"
    )


class LowRank(nn.Module):
    def __init__(self, layer, r=4):
        super().__init__()
        self.base = layer
        self.A = nn.Parameter(
            torch.empty(r, layer.in_features, device=layer.weight.device)
        )
        self.B = nn.Parameter(
            torch.zeros(layer.out_features, r, device=layer.weight.device)
        )
        nn.init.kaiming_uniform_(self.A, a=math.sqrt(5))

    def forward(self, x):
        return (
            self.base(x)
            + F.linear(F.linear(x, self.A.to(x.dtype)), self.B.to(x.dtype)) * 2
        )


def attach(model):
    model.requires_grad_(False)
    for block in model.model.layers:
        for name, layer in list(block.named_modules()):
            if name.split(".")[-1] in (
                "down_proj",
                "q_proj",
                "v_proj",
                "in_proj_qkv",
            ) and isinstance(layer, nn.Linear):
                prefix, attr = name.rsplit(".", 1)
                setattr(block.get_submodule(prefix), attr, LowRank(layer))
        assert any(isinstance(m, LowRank) for m in block.modules())
    return {n: v for n, v in model.named_parameters() if v.requires_grad}


def chat(s):
    return (
        "<|im_start|>user\n"
        + s
        + "<|im_end|>\n<|im_start|>assistant\n<think>\n\n</think>\n\n"
    )


def split(r):
    q, m, a = r["input"].rpartition("答：" if r["lang"] == "zh" else "Answer:")
    if not (m and q.strip() and a.strip()):
        raise ValueError(
            "Expected a question and 答： or Answer: followed by a candidate"
        )
    return q.strip(), a.strip()


def solve(r):
    q, a = split(r)
    return chat(
        q
        + (
            "\n在三行内独立作答。指出关键条件、单位和方向，给出算式或证据，写出最终答案。"
            if r["lang"] == "zh"
            else "\nSolve independently in up to three short lines. Identify key conditions, units and direction, give the calculation or evidence, then the final answer."
        )
    )


def verdict(r, ins, note=None):
    zh = r["lang"] == "zh"
    if r["task"] != "qa":
        return chat(
            (
                "根据原文判断，注意区分已经确定的事实和假设。\n原文："
                if zh
                else "Use only the text. Distinguish actual commitments or facts from possibilities.\nText: "
            )
            + r["input"]
            + "\n\n"
            + ins[r["task"]][r["lang"]]
            + (
                "\nA. 否\nB. 是\n请只回答 A 或 B。"
                if zh
                else "\nA. No\nB. Yes\nReply with A or B alone."
            )
        )
    q, a = split(r)
    if note is None:
        return prompt(q, a)
    guide = (
        "独立解答可能有错。核对原文、单位、数字和主体。候选回答中的每项断言是否都有依据且正确？允许等义改写。\nA. 否\nB. 是\n仅输出字母。"
        if zh
        else "The independent solution may be wrong. Check the source, units, numbers and entities. Is every proposed claim supported and correct? Allow paraphrases.\nA. No\nB. Yes\nReply with one letter."
    )
    return chat(
        q
        + ("\n独立解答：" if zh else "\nIndependent solution: ")
        + note
        + ("\n候选回答：" if zh else "\nProposed answer: ")
        + a
        + "\n"
        + guide
    )


@torch.inference_mode()
def evaluate(net, tok, choices, ins, rows, device="cpu"):
    assert all(set(r) == {"lang", "task", "input"} for r in rows)

    def tick():
        return time.monotonic()

    def score(texts):
        tok.padding_side = "right"
        x = tok(texts, padding=True, return_tensors="pt").to(device)
        if x.input_ids.shape[1] >= 12288:
            raise ValueError("Prompt too long")
        h = net.model(**x, use_cache=False).last_hidden_state
        z = F.linear(
            h[torch.arange(len(texts), device=device), x.attention_mask.sum(1) - 1],
            choices,
        ).float()
        assert torch.isfinite(z).all()
        return (z[:, 1] - z[:, 0]).tolist()

    texts = [verdict(r, ins) for r in rows]
    lens = [len(tok.encode(t)) for t in texts]
    short = sorted([i for i, n in enumerate(lens) if n < 2048], key=lens.__getitem__)
    long = [i for i, n in enumerate(lens) if n >= 2048]
    qa = [i for i in short if rows[i]["task"] == "qa"]
    bs = 8
    direct = [None] * len(rows)
    t = tick()
    for j in range(0, len(short), bs):
        ix = short[j : j + bs]
        for i, v in zip(ix, score([texts[i] for i in ix])):
            direct[i] = v
    direct_s = tick() - t
    t = tick()
    for i in long:
        direct[i] = score([texts[i]])[0]
    long_s = tick() - t
    notes = [None] * len(rows)
    eos = tok.convert_tokens_to_ids("<|im_end|>")
    combined = direct.copy()
    t = tick()
    for j in range(0, len(qa), bs):
        ix = qa[j : j + bs]
        tok.padding_side = "left"
        x = tok([solve(rows[i]) for i in ix], padding=True, return_tensors="pt").to(
            device
        )
        seq = net.generate(
            input_ids=x.input_ids,
            attention_mask=x.attention_mask,
            do_sample=False,
            max_new_tokens=64,
            use_cache=True,
            pad_token_id=tok.pad_token_id,
            eos_token_id=eos,
        )[:, x.input_ids.shape[1] :]
        for i, v in zip(ix, seq.tolist()):
            notes[i] = tok.decode(v, skip_special_tokens=True)
        z = score([verdict(rows[i], ins, notes[i]) for i in ix])
        for i, v in zip(ix, z):
            combined[i] = (direct[i] + v) / 2
    return dict(combined=combined, notes=notes, batch_s=direct_s + long_s + tick() - t)
