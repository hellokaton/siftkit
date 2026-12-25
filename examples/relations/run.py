"""Offline CPU replay. Read one JSON request per line from stdin."""

import os, sys, json, argparse, hashlib
from pathlib import Path

os.environ.update(HF_HUB_OFFLINE="1", USE_HUB_KERNELS="0")
import compact, engine, torch
from safetensors.torch import load_file
from transformers import Qwen3_5ForCausalLM

HERE = Path(__file__).resolve().parent
SHA = "12f769d3bd0acb29d52c3087fdac6e88bbcb77c40d6ff216f54d5c7d8fbe8a6e"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--model",
        type=Path,
        required=True,
        help="Local Qwen3.5-4B snapshot (see README)",
    )
    parser.add_argument("--adapter", type=Path, default=HERE / "steps901.safetensors")
    a = parser.parse_args()
    f = a.adapter
    if hashlib.sha256(f.read_bytes()).hexdigest() != SHA:
        parser.error("Wrong adapter checksum")
    instructions = json.loads((HERE / "instructions.json").read_text())
    items = [json.loads(line) for line in sys.stdin if line.strip()]
    for item in items:
        if (
            not isinstance(item, dict)
            or set(item) != {"input", "task", "lang"}
            or item["lang"] not in ("zh", "en")
            or item["task"] not in instructions
            or not isinstance(item["input"], str)
        ):
            parser.error(
                "Expected task from instructions.json, lang zh/en and input string"
            )
        if item["task"] == "qa":
            engine.split(item)
    if not items:
        return
    torch.set_num_threads(7)
    tok = compact.tokenizer(a.model)
    net = Qwen3_5ForCausalLM.from_pretrained(
        a.model,
        local_files_only=True,
        dtype=torch.bfloat16,
        use_kernels=False,
        attn_implementation="sdpa",
    )
    compact.shrink(net, tok)
    params = engine.attach(net)
    weights = load_file(str(f))
    assert (
        set(weights) == set(params)
        and sum(p.numel() for p in net.parameters()) == 3982734848
    )
    with torch.no_grad():
        for k, p in params.items():
            assert p.shape == weights[k].shape and torch.isfinite(weights[k]).all()
            p.copy_(weights[k])
    net.eval()
    net.config.use_cache = False
    choices = torch.stack(
        [net.lm_head.weight[tok.convert_tokens_to_ids(c)] for c in "AB"]
    ).detach()
    for i in range(0, len(items), 8):
        z = engine.evaluate(net, tok, choices, instructions, items[i : i + 8])
        for k, (m, n) in enumerate(zip(z["combined"], z["notes"]), start=i):
            print(
                json.dumps(
                    dict(
                        id=k,
                        decision=int(m > 0),
                        margin=m,
                        draft=n,
                        batch_s=z["batch_s"],
                    ),
                    ensure_ascii=False,
                ),
                flush=True,
            )


if __name__ == "__main__":
    main()
