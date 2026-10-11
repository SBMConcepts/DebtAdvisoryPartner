# Debt Engine Financial QA Audit

**Audit date:** 2026-10-11  
**System under test:** `client/lib/debt.ts`  
**Scope:** exported debt-engine functions and the direct `DebtInputTable` input surface. All test fixtures are synthetic.

## Executive Summary

**Release recommendation: FAIL.** The engine has confirmed P0 financial-integrity failures: it can report incorrect principal portions in both repayment schedules, accepts invalid numeric inputs that can yield negative or non-finite financial outputs, and the direct UI allows negative debt balances to reach the model. These defects can misstate principal reduction, cumulative financial progress, balances, and repayment duration.

The new executable suite contains independent present-value and IRR oracles. It reports known defects using Jest `test.failing`; those tests pass only while their assertions fail, making remediation visible when an implementation correction turns them into unexpected passes. That convention is temporary and must be removed when each defect is fixed.

## Independent Mathematical Specification

This is a QA test specification, not an approved product policy. Product, finance, and legal approval is needed for the unresolved choices below.

### Input Contract And Precision

- Each debt must have a unique stable identifier, a finite non-negative opening balance, a finite non-negative annual nominal rate, and a finite non-negative minimum payment.
- Extra payment must be finite and non-negative. A term must be a positive whole number of monthly periods.
- Compute using unrounded internal values; present ZAR monetary values rounded to two decimals using one approved half-even policy. Do not use a display formatter as input validation.
- A monthly row must satisfy $B_t = B_{t-1} + I_t - P_t$ and $Q_t = P_t - I_t$, where $Q_t$ may be negative. `P` is payment and `Q` is principal reduction.

### Avalanche And Snowball Simulation

For each active debt $i$ in month $t$, accrue interest before payment:

$$
I_{i,t} = B_{i,t-1} \times \frac{r_i}{1200}
$$

Apply the scheduled minimum payment, capped at the post-interest balance. The monthly payment capacity is the valid extra payment plus all scheduled minimums available that month. Under the engine's stated "freed-up minimums cascade" rule, a minimum amount not required to settle a debt is immediately available to the allocation pool. This exact same-month convention requires product confirmation because real creditor due dates can differ.

Apply the pool in deterministic order: avalanche targets highest annual rate first; snowball targets lowest active balance first. Ties need an explicit stable unique-ID rule. Cap a final payment at the outstanding balance, record a payoff milestone in the settlement month, and do not accrue more interest after settlement. A plan that settles in month 600 is complete; only a positive balance after the limit is incomplete.

### Annuity Payment

For principal $L$, monthly rate $r = R/1200$, and positive integer term $n$:

$$
A = \begin{cases}
L / n & r = 0 \\
\frac{Lr}{1-(1+r)^{-n}} & r \ne 0
\end{cases}
$$

The test oracle derives $A$ independently as principal divided by the sum of monthly discount factors. The final scheduled payment is capped at the balance plus that month's interest.

### Consolidation

Let $S$ be the sum of positive balances and $F$ the initiation fee. If capitalised, financed principal is $S+F$ and the upfront fee is zero. If paid upfront, financed principal is $S$ and upfront fee is $F$. Total paid equals all loan instalments plus the upfront fee; total interest equals accrued loan interest only and must be labelled separately from fees.

The effective-rate cash advance is $S$ for a capitalised fee and $S-F$ for an upfront fee. This represents an annualised mathematical IRR, not a legally defined APR or a compliance determination.

### Effective Annual IRR

Solve monthly rate $r_m$ from:

$$
A_0 = \sum_{t=1}^{n}\frac{C_t}{(1+r_m)^t}
$$

Then annualise as:

$$
\left((1+r_m)^{12}-1\right) \times 100
$$

The root finder must first bracket a root by expanding its upper bound; a fixed 100% monthly cap is not mathematically sufficient.

## Export Inventory

| Export                                      | Audit result                                                                                                                                                   |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DEBT_TYPES`, `rateCapFor`, `debtTypeLabel` | Configuration mapping is internally consistent. The legal basis, date, and debt-category mapping of the displayed "typical NCR cap" values were not verified.  |
| `simulate`                                  | Core arithmetic works for valid simple zero-rate and targeting vectors. It has confirmed reconciliation, completion-flag, identifier, and validation failures. |
| `annuityPayment`                            | Valid zero-rate and 12%/12-month values reconcile to the independent present-value calculation. Non-positive term and negative rate are accepted.              |
| `simulateConsolidation`                     | Valid fee-free and upfront-fee cash-flow examples reconcile. The row-level principal field is wrong and invalid terms are accepted.                            |
| `solveApr`                                  | Works for normally bracketed rates. It materially underreports roots above 100% monthly.                                                                       |
| `validateDebts`                             | Flags minimum payments at or below interest and configured caps, but does not reject duplicates, negative payments/rates, or non-finite values.                |
| `formatZAR`, `formatZAR2`                   | Convert non-finite display inputs to zero and are therefore not validation. `formatZAR2` diverges from the repository's half-even money policy.                |
| `formatMonths`, `monthLabel`                | Valid integer-month formatting and a fixed-date label were tested. Fractional/negative-month and timezone policy are unspecified.                              |

## Confirmed Findings

| ID          | Severity | Reproducible synthetic input                                               | Independent expectation                                                                 | Observed result and impact                                                                                                                            |
| ----------- | -------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| QA-DEBT-001 | P0       | `balance=1000`, `rate=12`, `minPayment=1`                                  | Month 1 interest `10.00`, payment `1.00`, principal `-9.00`, closing `1009.00`          | Principal is reported as `0.00`. The displayed schedule cannot reconcile negative amortisation, overstating principal progress.                       |
| QA-DEBT-003 | P1       | Two zero-rate debts with the same ID, each `balance=100`, `minPayment=100` | Two rows and two payoff milestones, or input rejection                                  | A `Map` and `Set` collapse the result to one row and one milestone. Results are not traceable to the two accounts.                                    |
| QA-DEBT-004 | P1       | One zero-rate debt: `balance=600`, `minPayment=1`                          | `months=600`, balance `0.00`, `incomplete=false`                                        | Returns `incomplete=true`. A completed plan is presented as unfinished.                                                                               |
| QA-DEBT-005 | P0       | Consolidation: `settled=1000`, `rate=12`, `term=12`, fee `0`               | Month 1 payment `88.85` less interest `10.00` gives principal `78.85`                   | Reports principal `88.85`. Every positive-interest consolidation row misstates principal reduction.                                                   |
| QA-DEBT-006 | P1       | `annuityPayment(1000, 12, 0)`                                              | Reject a non-positive term                                                              | Returns `1000`; a consolidation simulation then creates a schedule despite no stated term.                                                            |
| QA-DEBT-007 | P1       | `solveApr(1, [100])`                                                       | One-payment monthly rate is 9900%; effective annual IRR is about $1.0 \times 10^{26}\%$ | Fixed bracketing converges to a 100% monthly rate, returning about `409500%`. This materially understates extreme effective cost.                     |
| QA-DEBT-008 | P0       | `balance=NaN`                                                              | Validation error and no calculation                                                     | `validateDebts` returns no error; `simulate` silently filters the account. A debt can disappear from output.                                          |
| QA-DEBT-009 | P1       | Enter `-100` in direct balance input                                       | Reject or preserve the last valid state                                                 | `DebtInputTable` calls `onChange` with `balance=-100`; `simulate` ignores it as non-positive. UI totals and projections can omit debt.                |
| QA-DEBT-010 | P2       | `formatZAR2(2.685)`                                                        | Repository half-even policy: `2.68`                                                     | The `Intl` formatter rounds as `2.69` in this environment. A displayed monetary amount can differ by a cent from the financial-domain representation. |
| QA-DEBT-011 | P1       | Zero-rate `balance=100`, `minPayment=0`, `extraPayment=-10`                | Reject invalid payment input                                                            | Negative extra is accepted and produces an incomplete plan rather than an input error.                                                                |
| QA-DEBT-012 | P0       | Zero-rate `balance=100`, `minPayment=-1`                                   | Reject invalid payment input                                                            | Negative minimum is accepted; after 600 months the model has a `700.00` balance and `-600.00` total paid.                                             |
| QA-DEBT-013 | P0       | `balance=100`, `rate=-12`, `minPayment=0`                                  | Reject invalid rate                                                                     | Negative interest is accrued and decreases the balance, creating an invalid debt-free projection.                                                     |
| QA-DEBT-014 | P0       | `balance=100`, `rate=NaN`, `minPayment=0`                                  | Reject invalid rate                                                                     | Month-one calculation contains `NaN` values and then terminates without a validation error.                                                           |
| QA-DEBT-015 | P1       | `annuityPayment(1000, -12, 12)`                                            | Reject invalid rate                                                                     | Returns an apparently valid payment for an invalid negative-rate loan.                                                                                |

## Conditional Finding And Specification Gaps

- **QA-DEBT-002, P1 conditional:** with debts `(50, min 100)` and `(1000, min 0)`, both zero-rate, month-one capacity is `100.00` under the documented cascade rule: `50.00` settles the first debt and `50.00` reduces the second. The implementation pays only `50.00`, then waits until month two. Confirm payment timing with product/finance; if the intended budget is a fixed monthly cash capacity, this is a confirmed one-month interest and debt-free-date defect.
- **Rounding policy:** the engine carries binary floating-point values and does not document whether monthly interest or payments are rounded at each period, only at display. Finance must approve the calculation precision and residual-balance policy.
- **Legal and regulatory claims:** no authoritative National Credit Act, regulation, National Credit Regulator source, effective date, or category mapping was verified in this local audit. The configured caps and warning text must remain indicative educational content until independently reviewed. This audit makes no legal conclusion.
- **APR naming:** `effectiveApr` is a mathematical effective annual IRR. Its terminology, fee scope, and disclosures must be reviewed before representing it as a legal APR, effective cost of credit, or compliance measure.
- **Format and date contract:** month values are not constrained to integers, and locale/timezone treatment for `monthLabel` is unspecified.

## Executable Evidence

| Test asset                                        | Coverage                                                                                                                                                                                                                     |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `client/test/debt-engine.financial.spec.ts`       | 8 valid-path tests; 14 independently specified expected-failure regressions. Monetary assertions normalize to Decimal.js half-even strings; annuity and IRR use independent present-value and dynamically bracketed solvers. |
| `client/test/debt-input-table.financial.spec.tsx` | Direct UI regression for negative-balance propagation.                                                                                                                                                                       |

Focused commands executed during this audit:

```powershell
npm run test --workspace client -- --runInBand test/financial-domain.spec.ts
npm run test --workspace client -- --runInBand test/debt-engine.financial.spec.ts
npm run test --workspace client -- --runInBand test/debt-input-table.financial.spec.tsx
```

The existing financial-domain test passed. The debt-engine suite passed with 22 tests, and the direct UI suite passed with one expected-failure regression. `pretest` successfully built `@dawn/financial-domain` before each run.

## Prioritised Remediation Plan

1. Add a single boundary validator for every engine entry point and UI input transition: finite, non-negative amounts/rates/payments; unique IDs; positive whole terms; reject rather than coerce.
2. Correct row accounting so principal is `payment - interest`, including negative amortisation, and add schedule-level reconciliation assertions.
3. Correct consolidation principal rows and add a settlement invariant: opening plus interest minus payment equals closing for every month.
4. Fix completion detection to check remaining balance after the month-600 iteration. Define and implement same-month handling of unused/freed minimums after product approval.
5. Replace the fixed APR upper bound with a validated expanding bracket and return a defined validation outcome for no-root cash flows.
6. Consolidate money rounding around the financial-domain Decimal policy and add tests for every tie value displayed to users.
7. Obtain finance/legal approval for the rate-cap register, rounding, payment timing, fee treatment, and user-facing effective-IRR disclosure before release.
