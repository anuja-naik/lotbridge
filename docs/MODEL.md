# Procurement model

## Decision boundary

By default a lot is an indivisible parcel of a single synthetic PP regrind stream. Each supplier offers one parcel. A buyer approves a hypothetical mass-additive property and a cap of 10% per lot. Both are demo assumptions. A weighted average is inappropriate for unknown contamination, safety limits, hazardous characteristics and most performance properties.

The engine excludes unavailable stock, late arrival, mismatched report IDs, incompatible method or unit, old reports, missing review and individual cap violations. It checks age at decision time, including elapsed testing days. The screen reports the first blocking reason. An eligible lot may still fail in a blend.

## Mixed-integer allocation

Each supplier offers q available tonnes at r rupees per tonne with a minimum m, a fixed dispatch quote f and d modeled kilometres to the buyer. Let x denote integer tonnes taken, y a binary dispatch flag, and L the largest allocation. A multiplier scales each freight quote. Previously incurred test fees are sunk but still consume budget.

    m y ≤ x ≤ q y
    x ≤ L
    sum(x) = demand
    sum(upper × x) ≤ demand × buyer limit
    cost = paid tests + sum((r + 300) × x + round(f × multiplier) × y)
    cost ≤ budget

Whole mode sets m equal to q. Split mode uses the entered minimum. Each sample supplier has a single lot. Resilience measures largest lot share, so multiple lots belonging to one owner would need aggregation in a pilot.

The Economic objective minimizes cost. Resilient first minimizes L, then fixes that optimum and minimizes cost. Transport first minimizes sum(d × x) then uses the same cost tie-break. SciPy calls HiGHS with zero requested relative MILP gap. The whole-mode audit independently enumerates combinations for up to 12 lots. For larger or split cases the UI returns the selected plan and three objective comparisons.

The stress lab reruns independent shocks against a common baseline. It omits the second withdrawal for one-source plans and skips testing when no uncertain eligible lot exists. The display is a count of modeled recoveries, with no probability attached.

The secondary matching program subtracts the primary plan first. It allocates remaining integer tonnes to two buyers with their own quality caps, capacities and deadlines. It enforces per-dispatch minimums and never assigns the same unit twice. Total matched tonnes take priority, then lots above the primary standalone blend limit, then fewer dispatches. This secondary exercise assumes divisible residual stock, including when the original buyer prefers whole lots. A proposed match requires separate commercial and quality review. Rejected deliveries do not automatically return to circulation.

## Audit the example

| Component | A + C | A + B after favorable test | A + C after unfavorable test |
| --- | ---: | ---: | ---: |
| Material | 128000 | 108000 | 128000 |
| Freight | 5000 | 6000 | 5000 |
| Handling | 3000 | 3000 | 3000 |
| Test | 0 | 2000 | 2000 |
| Total INR | 136000 | 119000 | 138000 |
| Upper blend | 3.2% | 3.6% | 3.2% |
| Arrival day | 3 | 3 | 4 |

A contributes 6 × 2. B contributes 4 × 6 nominal or 4 × 8 at the upper bound. Divide by 10 to get 3.6% or 4.4%. Holding the allocation fixed, B must satisfy (40 − 12) / 4 = 7% or less. The possible benefit is ₹17,000. The downside is ₹2,000 if the fallback remains feasible.

For favorable probability p, testing breaks even at 119000p + 138000(1 − p) = 136000, giving p = 2/19. This is a threshold, not a forecast. The application never estimates p. It omits the threshold when a comparable branch is unavailable or there is no favorable saving.

A simulated pass narrows the bound to the nominal value. Failure withdraws the lot. Both consume the same fee and time. Testing candidates are ranked by favorable savings, not expected value. Supplier withdrawals rerun the whole unissued order. Issued orders stay locked.

## Verification strategy

The unit tests check reference prices, boundary equality, report issues, time exhaustion, budget, unavailable quantities, approval invalidation and shipment gates. A separate bit-mask calculation checks the ranked costs for 24 demand values. A structured report import adds a new supplier and verifies that human review is required. No trained model or fabricated training set is used.


## Scale check

Run python benchmark.py to reproduce the seeded economic optimization in docs/benchmark.json. Each size is a single run on synthetic, pre-screened records with one objective. Timings exclude UI, PDF processing, scenario sweeps, comparison modes and storage. They do not measure user capacity. The interactive demonstration uses ten seed lots and supports five additional registrations.
