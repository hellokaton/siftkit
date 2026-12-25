# Twelve bilingual recipes for SiftKit

[简体中文](README.zh-CN.md) · [Browser lab](https://siftkit.hellokaton.me/?demo=triage&lang=en&case=2#lab) · [A wrong cancellation](https://siftkit.hellokaton.me/?demo=support&lang=en&case=2#lab)

A customer asks about a cancellation deadline and explicitly keeps their place. The model votes to cancel. What would your application do next?

Use Node 24 or 22.18+ at the repository root. These commands need no install, model download, GPU, API key or network connection.

```sh
node examples/offline/run.ts triage --lang en --show-input
node examples/decisions/run.mjs --scenario support --lang en
node examples/decisions/compare.mjs --details
node examples/decisions/challenge.mjs
```

| What you want to build | Where to start | What runs |
| --- | --- | --- |
| A feed card, Markdown export, reading queue or deduplicated knowledge base | [Four HTML recipes](offline/README.md) | Real CPU extraction on 16 original pages. Try your own file with `--input path/to/page.html`. |
| A booking assistant, meeting tracker, ticket router or sales filter | [Decision examples](decisions/README.md) | Recorded SiftJev-4B answers. Use `--live` with a local gateway for new text. |
| A research digest, upgrade check, grounded answer check or tutoring assistant | [Task definitions](decisions/scenarios.mjs) | The same replay and live modes. Edit the question and compare near misses. |

## How we test a change

1. **Specify the action and its cost.** A question about a cancellation deadline must leave the reservation intact. A model can suggest intent. Require explicit confirmation before changing a booking.
2. **Record the baseline first.** We wrote synthetic inputs with expected labels, then recorded all 34 local decisions. Four disagreed. We kept every one, including a wrong answer about book returns inferred from printing hours.
3. **Change one thing.** Keep the same model, threshold and input. Replace terse options with [explicit descriptions](decisions/criteria.mjs) of what would justify each answer. On the 14 development items from the three affected tasks the original got 10 right and the revision got 14.
4. **Check on unseen examples.** Another AI session wrote [72 separate cases](decisions/holdout.json) from the original task definitions, 12 per task and language. We froze the revised descriptions before evaluating. The baseline got **69/72** right. The revision got **68/72**. It fixed a withdrawn cancellation request but broke two correct decisions, including a request to disable reminders. The original remains the default.
5. **Test the cost of asking for review.** On a second [stress test](decisions/challenge.json), two prompts on the same model each cast one vote. [The router](decisions/review.mjs) returns no label on disagreement. That doubles the number of inferences. Count both the work sent to review and the errors that remain.

On 72 challenge items the baseline made 9 errors. Two items went to review, catching one error. Eight errors remained among 70 suggestions. Six involved checking an answer against a passage. This is too weak to serve as the only safeguard.

The two sets share similar wording about volunteer orientation and hotel refunds. Challenge items 45 and 63 resemble held-out items 10 and 53. We kept the full recording. A post hoc check excluding these two challenge items leaves 8 original errors in 70 cases. Two went to review, catching one error and leaving 7 incorrect suggestions. Other paraphrases may remain.

These are teaching examples with AI-authored labels, not independently verified production data. Agreement between two prompts on the same weights can still be wrong. In [held-out item 21](decisions/holdout.json#L122), both accepted an answer claiming that eight of ten bicycles lacked baskets when three had baskets. Never combine the development and held-out results into a single accuracy claim.

**One change held up on fresh examples.** After using the earlier QA items for development, we fixed a stricter threshold for positive answers. Correct answers rose from 40 to 44 on 48 fresh cases. Five fewer false positives came at the cost of one more false negative. [Try strict mode](decisions/README.md#strict-evidence-check).

## Adapt the experiment

Write examples in each language with people who understand the workflow. Keep related sources and near duplicates in one split. Have two reviewers label independently, allow “unclear”, and resolve disagreements before evaluation. Keep a separate validation split for choosing thresholds. Lock rules before opening the test set. Track false positives, missed cases, review volume, and errors among suggestions by language. Recheck on new data after each change. Share synthetic reproductions and aggregate counts under the [data policy](../docs/DATA_POLICY.md).

Use `npm run build:lab` and open [website/index.html](../website/index.html) locally. The build checks every HTML example against the CLI and packages the saved decisions. The browser treats pasted HTML as text. It never executes page scripts or sends input to a model server. Share links include only the example, language and case number. Run `npm test` to verify the offline examples.
