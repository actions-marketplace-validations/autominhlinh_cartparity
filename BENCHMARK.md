# What a total check misses

The 14 scenarios in [cases.mjs](cases.mjs) are synthetic. Three families were inspired by public reports. No production data, live transactions or plugin reproductions were used.

| Family | Difference | Equal control | Inconclusive |
| --- | --- | --- | --- |
| [Dropped fee](https://github.com/woocommerce/woocommerce-paypal-payments/issues/4445) | BRL 45.16 missing | Fee included | Missing fee field |
| [Small credit](https://github.com/medusajs/medusa/issues/18202) | JPY 1 missing | Credit retained | Unknown discount |
| [Zero decimals](https://github.com/mollie/WooCommerce/issues/1262) | Included tax changed | Same tax | Tax counted twice |

Five further cases cover a new service fee, offsetting discount, different shipping service, missing tax and equal USD quotes. The set contains five differences, four matches and five situations requiring review.

### Results on the fixed examples

| Check | Observed behavior |
| --- | --- |
| Compare rendered totals | Misses two of five differences and calls three incomplete cases equal |
| Compare all six rendered amounts | Spots all five differences but also flags every review case as a difference |
| Handwritten Playwright rules | Correctly classifies all 14 normalized pairs |
| CartParity | Correctly classifies all 14 plus a separate mixed WooCommerce/UCP example and a malformed locator |

A small custom suite is sufficient for one stable normalized format. The reusable part here is a shared decision, explicit error handling, adapters and a field-level explanation. No time saving or external accuracy is established. The fit of the three families is illustrative. The input fixtures and expected labels were written by the same team.

### Reproduce

1. Run `node test.mjs` for CLI, projections, malformed inputs and symmetry checks. The generated offset tests reuse one pattern.
2. Run `python browser.py` using the [setup instructions](README.md). It reads the cells for the two equality baselines separately from the decision. It also exercises local import and export, keyboard operation, failed input and recovery.
3. In a disposable checkout install `playwright-core@1.56.1` locally with scripts disabled. Set CHROME_BIN. Run `node locator-trial.mjs`. Both paths read the same two test elements. The handwritten baseline checks integer fields, reconciliation, matching context, matching lines and amount equality. It assumes a fixed field order and normalized inputs. The additional projection trial only exercises the adapter.

The original local run used Node 24.18.0, Chrome 159.0.8154.113 and Python Playwright 1.51.0 on Windows. Each browser used an isolated profile offline. Tool authoring times were not independently measured. Treat the next real integration as an experiment and compare setup time, missing data and maintenance cost against a hand-written test.
