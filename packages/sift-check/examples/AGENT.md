# Read-only organizer routing

This English-only benchmark routes requests for calendar, shopping-list, and to-do-list lookup to a read-only local organizer. The other requests fall through. Nearby requests to add or change entries remain in the fallback class. No commands run and no organizer records or tools are needed to evaluate the routing decision.

The target is frozen as the three CLINC150 labels `calendar`, `shopping_list`, and `todo_list`. The negative pool is the official home and utility domains plus `meeting_schedule` and `schedule_meeting`. The source labels determine both the positive and negative classes. The text is supplied verbatim, and the upstream fold assignment is preserved. Duplicate normalized texts stay in only one fold, with test taking priority over validation and train. A uniform filter omits email-like text and phone-like strings before writing any fold.

CLINC150 is a public English dataset of crowdsourced single-intent utterances. Its upstream authors prompted workers to paraphrase seed phrases or to respond to scenarios. This benchmark covers the selected task domains and their source class mix. It cannot establish deployment prevalence, generalization to other corpora or languages, safety for multi-intent requests, authorization, or the accuracy of a downstream organizer. The classifier filters requests only. Production organizer access would still need its own validation and authorization.

Sources accessed 2026-12-26 (Asia/Shanghai).

- [Larson et al., CLINC150 paper](https://aclanthology.org/D19-1131/)
- [CLINC150 dataset and collection details](https://github.com/clinc/oos-eval)
- [CLINC150 domain labels](https://github.com/clinc/oos-eval/blob/master/data/domains.json)
- [Upstream license](https://github.com/clinc/oos-eval/blob/master/LICENSE)

The source is distributed under [CC BY 3.0 Unported](https://creativecommons.org/licenses/by/3.0/). The CSVs are a filtered and binary-relabelled adaptation of *An Evaluation Dataset for Intent Classification and Out-of-Scope Prediction* by Larson et al. (2019). Each `source` cell gives the upstream JSON key and zero-based row. The `id` cell is the corresponding stable local identifier. Attribution and the source license accompany the data when redistributed.

Rebuild into a fresh directory.

```sh
curl -fL --limit-rate 100K --max-filesize 2500000 \
  https://raw.githubusercontent.com/clinc/oos-eval/master/data/data_full.json \
  -o source.json
python3 prepare_agent.py source.json --out new-data
```

The builder checks SHA-256 `36923c3705a59e08fe9c3883d8bc2dd966ef93e22cb78ac41171782a698d56e0`. It uses only the local JSON. The benchmark has no literal-prefix policy. Fit the optional classifier on train, choose its operating threshold on validation, and evaluate that fixed threshold on test.
