# LotBridge

**Evidence-led industrial by-product exchange**  
Build to Lead Challenge 2026–27 · Round 2 · Team WattIfWeWin  
Harsh Takalkar and Anuja Naik · PICT Pune

[**Open LotBridge**](https://lotbridge-alpha.vercel.app/) · [Play the five-scene case study](https://lotbridge-alpha.vercel.app/workspace.html#case) · [Try the optimizer](https://lotbridge-alpha.vercel.app/workspace.html) · [CI checks](https://github.com/anuja-naik/lotbridge/actions/workflows/check.yml)

**Would you spend ₹2,000 on a lab test if it could save ₹17,000 on a single order?**

A processor in Chakan needs 10 tonnes of recycled polypropylene. The cheapest offer looks acceptable at a nominal blend of 3.6%. Using the upper bound in one supplier’s report brings it to **4.4%**, above the buyer’s **4% limit**.

LotBridge helps processors and aggregators decide which lots to combine, whether more evidence is worth requesting and how to recover if a supplier drops out.

![Illustration of the Chakan receiving plant](web/plant.svg)

## Test Before Commit

The buyer can order a blend that meets the limit today or wait one day for a test on lot B. LotBridge recalculates the allocation, arrival day and delivered cost for each outcome.

| Decision | Allocation | Upper blend | Arrival | Total cost |
| --- | --- | ---: | ---: | ---: |
| Buy now | 6 t A + 4 t C | 3.2% | Day 3 | ₹1,36,000 |
| Test passes | 6 t A + 4 t B | 3.6% | Day 3 | **₹1,19,000** |
| Test inconclusive | 6 t A + 4 t C | 3.2% | Day 4 | ₹1,38,000 |
| Test fails | 6 t A + 4 t C | 3.2% | Day 4 | ₹1,38,000 |

All tested outcomes include the ₹2,000 fee. An inconclusive result preserves the original bounds. Failure quarantines B. The ₹17,000 saving is conditional on a favorable result in this synthetic example.

### Try it in two minutes

1. Open [Test Before Commit](https://lotbridge-alpha.vercel.app/workspace.html#test). For a previously edited order, select **Reset** and reopen **Test before commit**.
2. Move B’s upper bound from 8% to **7%**. The blend reaches exactly 4% because `(6 × 2 + 4 × 7) ÷ 10 = 4`. Previewing the slider leaves the order unchanged.
3. Choose **Apply simulated pass**. Watch the selected supply change from A + C to A + B. Check the ₹1,19,000 total.
4. Open **Stress lab**, withdraw B in the preview and select **Find recovery plan**. The fallback retains the test fee.
5. Return to **Approval & RFQs**. Approve as quality officer and buyer, issue the mock requests and track a lot through receipt, acceptance and reuse. Export the decision record from **Activity**.

> No sign-up required. Use synthetic documents only. Suppliers, prices, test results, approvals and shipments are simulated. No purchase or dispatch is sent.

## Explore the workflow

| Starting point | What to try |
| --- | --- |
| [Supplier inventory](https://lotbridge-alpha.vercel.app/workspace.html#supplier) | Inspect the expired report on D and the mismatched lot reference on F. |
| [Report reader](https://lotbridge-alpha.vercel.app/workspace.html#quality) | Select **Scan example** to extract QC-421 for lot K. Check the fields before registration and review. |
| [Plan builder](https://lotbridge-alpha.vercel.app/workspace.html#buyer) | Switch to split lots and compare cost, supplier concentration and tonne-kilometres. |
| [Stress lab](https://lotbridge-alpha.vercel.app/workspace.html#stress) | Combine a delay, supplier withdrawals and freight changes. Try 100 t to expose a supply shortfall. |
| [Material rescue](https://lotbridge-alpha.vercel.app/workspace.html#rescue) | Follow unallocated stock to two potential buyers and enter commercial terms to estimate margin. |
| [Operations](https://lotbridge-alpha.vercel.app/workspace.html#operations) | Review the plan, download non-binding RFQs and compare accepted tonnes with confirmed reuse. |

## How the decision engine works

- **Evidence screening** checks lot identity, review status, report age, method, units, availability, transit time and the individual quality cap.
- **Mixed-integer linear programming** selects whole lots or integer tonnes while enforcing exact demand, minimum orders, budget and the weighted upper blend limit. Delivered cost includes material, fixed freight, handling and accrued test fees.
- **Strategy comparison** minimizes cost, largest supplier allocation or tonne-kilometres. Supplier grouping uses normalized names.
- **Sensitivity analysis** uses a buyer-entered probability for a two-outcome calculation. The default example breaks even at 10.53% if the fallback remains available. The calculator excludes inconclusive outcomes and makes no prediction about test success.
- **Material rescue** reserves the primary allocation before matching remaining tonnes. Only operator-confirmed reuse counts toward reuse totals.

| Layer | Implementation |
| --- | --- |
| Interface | HTML, CSS and JavaScript with animated SVG routes |
| API and optimization | Python 3.12, FastAPI, Pydantic, SciPy MILP |
| Documents | PDFium, Tesseract OCR and ReportLab |
| Storage | SQLite by default, optional PostgreSQL |
| Hosting | Vercel frontend with API requests routed to Render |

## Run locally

```sh
git clone https://github.com/anuja-naik/lotbridge.git
cd lotbridge
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m uvicorn app:app --port 8000 --no-access-log
```

Open [localhost:8000](http://localhost:8000). The homepage uses a fixed illustration of the order. The workspace runs the optimizer through FastAPI. For scanned PDFs, install Tesseract with English language data. Docker includes it.

<details>
<summary>Docker and database configuration</summary>

```sh
docker build -t lotbridge .
docker run --rm -p 8000:8000 -v lotbridge-data:/data lotbridge
```

SQLite uses `LOT_DB` or a local `lotbridge2.db`. Docker defaults to `/data/lotbridge.db`. Use one SQLite instance and a persistent volume for retention. A redeploy can clear temporary demo data.

For PostgreSQL, set `LOTBRIDGE_POSTGRES_URL` privately to a TLS-enabled connection string. The service creates its workspace table. Existing SQLite records require separate migration.

</details>

## Verification

```sh
python -m unittest discover -s tests -v
# With the app running on port 8000 and Node 22 installed
node tests/ui.cjs
# Optional real-browser check
python -m pip install playwright
python -m playwright install chromium
python tests/browser.py
```

GitHub Actions runs these checks on push and pull request. The Node test uses a minimal DOM stub with the real API. The Playwright test uses Chromium.

Run `python benchmark.py` to reproduce the [synthetic solver benchmark](docs/benchmark.json). It measures a single optimization locally. The interactive demo accepts up to 15 lots per workspace.

## Prototype boundaries

The demo covers one synthetic PP regrind stream. Each processor must validate its own compatibility rules and measurement methods. The reader extracts labeled fields from the first page of PDFs up to 4 MB. A SHA-256 fingerprint helps compare source files but cannot establish laboratory authenticity.

Role shortcuts share a browser workspace. Keep its identifier private. Production use requires authenticated roles, operational validation and durable storage. The [pilot plan](docs/RESEARCH.md) describes how to measure decision time, quality errors, delivered cost and actual reuse.

## Project guide

- [Model and worked example](docs/MODEL.md)
- [Field validation kit](docs/VALIDATION.md)
- [Benchmark data](docs/benchmark.json)
- [Research and pilot design](docs/RESEARCH.md)
- [Technical notes and limits](docs/ENGINEERING.md)
- [Two-minute walkthrough and submission copy](docs/DEMO.md)
- [Structured evidence import](examples/report.json)
- [Lucide icon license](docs/LUCIDE-LICENSE)
