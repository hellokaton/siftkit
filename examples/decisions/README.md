# Does “how late can I cancel?” mean “cancel now”?

[简体中文](README.zh-CN.md)

Try both requests side by side. The local model treated a question about a deadline as a cancellation request in **both languages**. This is a good reason to ask for confirmation before changing a booking.

Run from the repository root with Node.js 22.18+ or 24. Replay needs no packages, network or model.

```sh
node examples/decisions/run.mjs --scenario support --lang en
node examples/decisions/run.mjs
node examples/decisions/test.mjs
```

Each row shows the rule, synthetic input, expected label, observed label and confidence. The default **REPLAY** reads [snapshot.json](snapshot.json). Compare the results with the labels in [scenarios.mjs](scenarios.mjs), set before inference. Omit either filter to see all scenarios or both languages.

| `--scenario` | Decision | English matches | Chinese matches |
| --- | --- | ---: | ---: |
| `support` | Cancel now or ask about the policy? | 1/2 | 1/2 |
| `meeting` | Has someone agreed to a task with a deadline? | 2/2 | 2/2 |
| `ticket` | Route to `bug`, `feature` or `help` | 2/3 | 3/3 |
| `community` | Is the writer soliciting buyers? | 2/2 | 2/2 |
| `research` | Measured outcome or prediction? | 2/2 | 2/2 |
| `release` | Does this upgrade require a config change? | 2/2 | 2/2 |
| `qa` | Does the passage support the entire answer? | 2/2 | 1/2 |
| `education` | Does the tutor offer a `hint` or reveal the `solution`? | 2/2 | 2/2 |

## What went wrong

The recorded run used SiftJev-4B Q4_K_M (see [weight checksum](../../MODELS_SHA256.txt)). It matched **30 of 34** original teaching examples. This small set cannot estimate real-world accuracy. All four mismatches are included.

| Case | Expected → observed | Confidence | Why the distinction matters |
| --- | --- | ---: | --- |
| `support.en.no` | no → yes | 0.0406 | The customer explicitly keeps their place. |
| `support.zh.no` | no → yes | 0.3735 | The customer asks to keep the reservation while changing shifts. |
| `ticket.en.bug` | bug → help | 0.3885 | The user already chose landscape. Printing in portrait is a fault. |
| `qa.zh.no` | no → yes | 0.0001 | Printing hours tell us nothing about book returns. |

For binary `noul` questions, a true probability of at least 0.5 maps to `yes`. For `choice` we use the returned category. The gateway's [confidence](../../packages/sift-serve/gateway/prompt-format.ts) measures how concentrated the option probabilities are, using normalized entropy. A value near zero indicates a close call. It does **not** give the probability of being right. The script rounds confidence to four decimals.

## Run the model or try your own text

**LIVE** needs a running [sift-serve](../../packages/sift-serve/README.md) gateway with the intended local model. Set `GATEWAY_PORT=8088` when starting that gateway for these examples. This client sends one request at a time to `http://127.0.0.1:8088/v1/decisions` with a 30-second timeout. It does not start a server, download weights or follow redirects.

```sh
node examples/decisions/run.mjs --live --scenario support --lang en
printf '%s\n' 'Please cancel my Thursday class.' | node examples/decisions/run.mjs --live --scenario support --lang en --input -
node examples/decisions/run.mjs --live --scenario ticket --lang en --input 'Can I export several pages at once?'
```

Custom input needs both filters and appears as `UNSCORED`. The client neither echoes nor saves your text. Use synthetic or redacted text and check your own server's logging policy. No result triggers a business action.

Run `node examples/decisions/run.mjs --live` for a fresh comparison. Add `--save` **only** to replace the snapshot after a complete run of all built-in cases. Review any changes and update both tables before publishing. The snapshot retains just the label and confidence per case. A disagreement prints `FAIL` and the run continues. Invalid arguments, gateway errors or invalid answers stop the command with a nonzero exit code. The offline test checks the replay and client behavior, including the display of disagreements.

[See the experiment and its regressions](../README.md). Replay the original and revised prompts side by side, then count how many disagreements go to review.

```sh
node examples/decisions/compare.mjs --details
node examples/decisions/challenge.mjs --details
```

Both scripts accept `--live` to repeat inference. With `--live --save` each replaces its own recording after a full run. Try `run.mjs` with `--live --scenario support --lang en --criteria` to run the alternative prompt. This also works for `ticket` and `qa`.

## Strict evidence check

[Inspect a changed decision](https://siftkit.hellokaton.me/?demo=qa&lang=en&case=17#lab) · [Inspect a new false negative in Chinese](https://siftkit.hellokaton.me/?demo=qa&lang=zh&case=37#lab)

Does a warehouse pausing shipments mean customers cannot place orders? The original model accepted that inference. Strict mode rejects it, but also rejects a correct conversion of 1.2 km plus 850 m to 2,050 m.

```sh
node examples/decisions/calibrate.mjs --details
node examples/decisions/run.mjs --scenario qa --lang en --strict-qa
node examples/decisions/run.mjs --live --scenario qa --lang en --strict-qa --input 'Passage: Shipping stops on Wednesday. Question: Can I place an order that day? Answer: No.'
```

The first two commands replay local records. The last needs the local gateway. Strict mode adds a numeric comparison to a single inference. It keeps a yes only when gateway confidence, rounded to four decimals, is at least 0.20. Otherwise the answer fails the evidence check. Confidence measures concentration over choices. A cutoff of 0.20 does not imply a 20% chance of being right.

We reused the 48 QA cases from the two previous rounds as development data. We maximized correct answers across 0, 0.05, 0.10, 0.20, 0.30, 0.40 and 0.50, preferring a smaller cutoff on ties. We fixed 0.20 before evaluating [48 fresh cases](qa-final.json) with 12 positive and 12 negative examples in each language. A separate comparison asked the reverse question about missing evidence and inverted the label.

| Final test | Original correct | Strict correct | Reverse correct | False yes, original → strict | False no, original → strict |
| --- | ---: | ---: | ---: | ---: | ---: |
| Chinese | 21/24 | 22/24 | 21/24 | 2 → 0 | 1 → 2 |
| English | 19/24 | 22/24 | 21/24 | 4 → 1 | 1 → 1 |
| Total | 40/48 | 44/48 | 42/48 | 6 → 1 | 2 → 3 |

[Development](calibration.json) and [final](qa-results.json) records store the original label, confidence and inverted reverse label in input order. Development uses the QA subset of holdout followed by challenge. Run `calibrate.mjs --fit --live` to repeat development or `calibrate.mjs --live` to evaluate the frozen cutoff and reverse prompt on the final set. Add `--live --save` only to replace the final recording. Each full comparison makes 96 local requests. These small, AI-authored samples warrant fresh evaluation on your own domain and model.

The shorter custom example above returned no in strict mode in our English run. Its Chinese counterpart still returned an incorrect yes with confidence 0.3404. The longer Chinese test case included extra details about inventory and the order form and scored 0.0474. A threshold cannot guarantee consistent treatment of paraphrases.
