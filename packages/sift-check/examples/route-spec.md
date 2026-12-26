# ATM and cash withdrawal route

Freeze recorded on 2026-12-26 before fetching the official test CSV. Map these eight BANKING77 source annotations to `target` and the other 69 to `other`.

- `atm_support`
- `card_swallowed`
- `cash_withdrawal_charge`
- `cash_withdrawal_not_recognised`
- `declined_cash_withdrawal`
- `pending_cash_withdrawal`
- `wrong_amount_of_cash_received`
- `wrong_exchange_rate_for_cash_withdrawal`

Use the official test CSV for test only. Hold out 20% of each original intent from the official training CSV, with SHA-256 ordering of the source row IDs and floor rounding. Use the remaining rows for train. Remove normalized empty utterances, then skip rows whose language and normalized utterance already occur in an earlier retained split in train, validation, test order. Keep repeats within the same split. Normalize with NFKC, case folding, and Unicode word extraction joined by spaces, matching the English rule for the bilingual MASSIVE demo. Preserve original utterance text in output.
