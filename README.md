# LotBridge

**Would a ₹2,000 lab test change your ₹136,000 purchase?**

**Evidence-led industrial by-product exchange**  
Build to Lead Challenge 2026–27 · Round 2 · Team WattIfWeWin  
Harsh Takalkar and Anuja Naik · PICT Pune

[**Open LotBridge**](https://lotbridge-alpha.vercel.app/) · [Play the five-scene case study](https://lotbridge-alpha.vercel.app/workspace.html#case) · [Try the optimizer](https://lotbridge-alpha.vercel.app/workspace.html) · [**Watch prototype demo**](https://youtu.be/YWZL3Csw5BY) · [CI checks](https://github.com/anuja-naik/lotbridge/actions/workflows/check.yml)

[Workflow](#end-to-end-workflow) · [Architecture](#system-architecture) · [URLs and API](#urls-and-api) · [Setup](#run-locally) · [Tests](#verification) · [Documentation](#project-guide)

## Start with the current prototype

[Open Buyer Studio](https://lotbridge-alpha.vercel.app/studio.html?role=Buyer) · [Studio guide and API](docs/STUDIO.md) · [Project overview](https://lotbridge-alpha.vercel.app/overview.html)

Try “Explain why lot I is rejected.” Compare A+C against the pass and fail scenarios for B. The ₹17,000 saving depends on a passing result. The solver computes the allocation. The assistant interprets requests and explains evidence. Role switching is open for judges. Use synthetic data only.

The older walkthrough and workspace links below describe the separate classic simulation. The two experiences have independent state. Production links show the deployed revision until this branch is released.

## Project overview

LotBridge is a functional procurement decision-support prototype for industrial processors and aggregators. It connects surplus material inventory, laboratory evidence, mathematical allocation, commercial risk analysis and human approvals in one workflow. Built for Build to Lead Challenge 2026–27, Round 2, it demonstrates a synthetic recycled polypropylene (PP) supply chain.

## Problem statement

Industrial surplus can remain unused when buyers cannot confidently establish material compatibility, delivered cost or availability. A low-priced lot may become expensive if its quality is uncertain, a shipment is delayed or a supplier withdraws. Comparing offers manually also makes it difficult to trace why a decision was made.

Target users include procurement teams, quality officers, industrial aggregators and operations teams. The prototype addresses material selection, evidence review, contingency planning and alternative destinations for unused stock.

**Would you spend ₹2,000 on a lab test if it could save ₹17,000 on a single order?**

A processor in Chakan needs 10 tonnes of recycled polypropylene. The cheapest offer looks acceptable at a nominal blend of 3.6%. Using the upper bound in one supplier’s report brings it to **4.4%**, above the buyer’s **4% limit**.

LotBridge helps processors and aggregators decide which lots to combine, whether more evidence is worth requesting and how to recover if a supplier drops out.

![Illustration of the Chakan receiving plant](web/plant.svg)

## Proposed solution and innovation

Rather than matching buyers and sellers on price alone, LotBridge screens evidence before optimizing a purchase, evaluates the economic value of additional testing, and preserves a fallback plan. Human quality and buyer approvals precede simulated RFQ issuance. Its distinguishing design is the combination of conservative quality bounds, test economics, disruption recovery and remaining-stock rescue in a single traceable workflow.

## Key features

| Capability | What it does |
| --- | --- |
| Lot Exchange | Register stock, commercial terms and report references; inspect eligibility and quarantine reasons. |
| Report Reader | Extract labeled fields from PDF text or OCR and review them before acceptance. |
| Plan Builder | Compare whole-lot and split-lot allocations, cost, diversification and transport objectives. |
| Test Before Commit | Compare pass, fail and inconclusive scenarios, test fees and sensitivity to success probability. |
| Stress Lab | Preview supplier withdrawals, delays, freight changes and demand shortfalls. |
| Material Rescue | Match unallocated stock to alternate buyers and estimate commercial margin. |
| Approval & RFQs | Require sequential demo approvals and generate non-binding PDF requests. |
| Shipments and passports | Track simulated milestones and open sample lot records via QR. |
| Impact and Activity | Compare environmental assumptions, confirmed reuse and export decision history. |

## Screenshots and demo

[![Watch the LotBridge prototype walkthrough on YouTube](https://i.ytimg.com/vi/YWZL3Csw5BY/hqdefault.jpg)](https://youtu.be/YWZL3Csw5BY)

[**Watch the full prototype walkthrough on YouTube**](https://youtu.be/YWZL3Csw5BY) — Round 2 submission video. The walkthrough is the visual reference for the working interface; the plant artwork above is an illustration, not an application screenshot.

[Open the interactive workspace](https://lotbridge-alpha.vercel.app/workspace.html) to explore the actual interface.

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

## End-to-end workflow

```mermaid
flowchart TD
    A[Supplier registers stock and commercial terms] --> B[Attach report details or scan PDF]
    B --> C{Evidence reviewed and eligible?}
    C -->|No| D[Hold lot and show screening reason]
    C -->|Yes| E[Eligible stock]
    F[Buyer sets demand, quality, budget and deadline] --> G[Optimize delivered cost or selected objective]
    E --> G
    G -->|No feasible plan| H[Inspect shortfall and revise requirements]
    H --> F
    G -->|Feasible| I{Would a test change the order?}
    I -->|Compare outcomes| J[Preview fee, delay and fallback]
    J -->|Record result| K[Update bounds, retain uncertainty or quarantine]
    K --> C
    I -->|Proceed| L[Quality approval then buyer approval]
    L --> M[Issue mock RFQs and lock order]
    M --> N[Quoted to dispatched to received]
    N -->|Accepted| O[Confirm reuse separately]
    N -->|Rejected| P[Record rejection]
    O --> Q[Impact and activity export]
    P --> Q
    G -.-> S[Stress lab previews alternative supply]
    G -.-> R[Material rescue matches remaining stock]
```

**What changes the order?** A preview leaves the saved order untouched. Recording an assay spends the fee and advances the clock. Changing supply, requirements or evidence clears earlier approvals. After issuance, the allocation is locked. Shipment updates keep the original RFQ reference.

**What counts as impact?** Material rescue reserves the primary order and allocates only remaining tonnes. Matches are exploratory. Dispatch, receipt, acceptance and reuse are separate milestones. The Impact view uses user-entered assumptions for environmental comparisons.

## Technical implementation and technology stack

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

## System architecture

```mermaid
flowchart LR
    subgraph Client["Browser"]
        Home["Homepage and sample calculator"]
        UI["Interactive procurement workspace"]
        Home --> UI
    end
    subgraph Edge["Vercel"]
        Files["Static HTML, CSS, JS and artwork"]
        Proxy["API rewrites"]
    end
    Files --> Home
    Files --> UI
    UI -->|HTTPS| Proxy
    subgraph Server["Render · Python container"]
        API["FastAPI · validation and order transitions"]
        Solver["SciPy MILP · plans, stress and rescue"]
        Reader["PDFium and Tesseract · evidence extraction"]
        Writer["ReportLab · RFQ, sample PDF and QR"]
        API <--> Solver
        API <--> Reader
        API <--> Writer
    end
    Proxy <--> API
    API <-->|Default| DB[(SQLite)]
    API <-->|Optional| PG[(PostgreSQL)]
    UI --> Scene["Local 3D supply network · SVG"]
```

The homepage can demonstrate the reference order without a server call. The workspace submits its inputs to FastAPI for calculation. Open **3D supply map** in Buyer or **Route overview** in Operations. Drag to rotate, focus on the plan or inspect a supplier. The terrain uses exaggerated elevation and approximate demo sites. Allocation arcs are not driving directions. Vercel builds a local snapshot from [Mapzen terrain](https://www.mapzen.com/blog/elevation/), [OpenFreeMap](https://openfreemap.org), [OpenMapTiles](https://openmaptiles.org/) and [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL). For local terrain, run `cd web && npm install --prefix /tmp/lb-atlas --ignore-scripts @mapbox/vector-tile@1.3.1 pbf@3.2.1 && NODE_PATH=/tmp/lb-atlas/node_modules node atlas.cjs` before serving. Without these assets only the location overlay is available. Run `node tests/network.cjs` to check the renderer.

### State and traceability

The browser stores a workspace UUID locally and sends it in the `X-Workspace` header plus a separate UUID in `X-Classic`. The backend stores one JSON record per workspace in the `spaces` table. SQLite and PostgreSQL are alternative stores. A version check prevents an older browser tab from overwriting newer changes.

| Record | What it captures |
| --- | --- |
| Inventory and evidence | Quantity, minimum order, quote, location, report linkage, measurements, review and availability |
| Policy and assays | Constraints, objective, elapsed days, fees and recorded test results |
| Approvals and RFQs | Review sequence, issued allocation and fixed issue version |
| Shipments and activity | Per-lot stage and up to 80 recent changes with plan and policy snapshots |

Export the workspace JSON from **Activity** before resetting. The demo QR opens a sample lot in the scanning browser’s own workspace. It does not share the original buyer’s history.

## URLs and API

| Destination | Link |
| --- | --- |
| Public prototype | [Homepage](https://lotbridge-alpha.vercel.app/) · [Workspace](https://lotbridge-alpha.vercel.app/workspace.html) · [Guided case](https://lotbridge-alpha.vercel.app/workspace.html#case) |
| Demo video | [YouTube walkthrough](https://youtu.be/YWZL3Csw5BY) |
| Decision tools | [Test Before Commit](https://lotbridge-alpha.vercel.app/workspace.html#test) · [Stress lab](https://lotbridge-alpha.vercel.app/workspace.html#stress) · [Material rescue](https://lotbridge-alpha.vercel.app/workspace.html#rescue) |
| Role entry points | [Supplier](https://lotbridge-alpha.vercel.app/workspace.html#supplier) · [Quality](https://lotbridge-alpha.vercel.app/workspace.html#quality) · [Buyer](https://lotbridge-alpha.vercel.app/workspace.html#buyer) · [Operations](https://lotbridge-alpha.vercel.app/workspace.html#operations) |
| Sample data | [Lot B passport](https://lotbridge-alpha.vercel.app/workspace.html#lot-B) · [Generated report](https://lotbridge-alpha.vercel.app/sample.pdf) · [Reference case JSON](https://lotbridge-alpha.vercel.app/case) |
| Backend | [Render service](https://lotbridge-api.onrender.com/) · [Health](https://lotbridge-api.onrender.com/health) · [Swagger UI](https://lotbridge-api.onrender.com/docs) · [ReDoc](https://lotbridge-api.onrender.com/redoc) · [OpenAPI JSON](https://lotbridge-api.onrender.com/openapi.json) |
| Engineering | [Source](https://github.com/anuja-naik/lotbridge) · [Checks](https://github.com/anuja-naik/lotbridge/actions) · [Issues](https://github.com/anuja-naik/lotbridge/issues) |

Use the sidebar for **Shipments**, **Impact** and **Activity**. The [Vercel configuration](web/vercel.json) proxies the application routes below. Use the Render links above for API documentation and health checks.

<details>
<summary>Endpoint reference and local request examples</summary>

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | Application status and version on FastAPI |
| GET | `/case` | Independent reference plan and test comparison |
| GET | `/sample.pdf` | Synthetic laboratory report |
| POST | `/extract` | X-Demo required. Raw PDF bytes, maximum 4,000,000 bytes. Returns labeled fields, extraction source and fingerprint |
| GET | `/code?url=…` | Encode a supplied HTTP or HTTPS URL as an SVG QR code |
| POST | `/api/order/{action}` | Read, preview or update one demo workspace |

Order requests use JSON and a private UUID in the `X-Workspace` header plus a separate UUID in `X-Classic`. Include the latest returned `version` for writes. For a conflict, read the current order again and review the changes before resubmitting.

| Actions | Behavior |
| --- | --- |
| `read`, `preview`, `scenario` | Load the order, preview a policy or simulate disruptions |
| `add`, `review`, `toggle`, `policy` | Register stock, confirm evidence, change supply or apply requirements |
| `pass`, `fail`, `inconclusive`, `measured` | Record a simulated test outcome |
| `quality`, `buyer`, `issue`, `rfq` | Approve in sequence, issue mock quotes and retrieve a lot’s PDF |
| `advance`, `reset` | Advance a shipment or replace the current demo with the seed order |

With the local server running, these two requests create a temporary identifier and compare a disruption without changing the order.

```sh
BASE=http://localhost:8000
SECRET=$(python -c 'import uuid; print(uuid.uuid4())')
SPACE=$(python -c 'import uuid; print(uuid.uuid4())')
curl -fsS "$BASE/api/order/read" -H "X-Classic: $SECRET" -H "X-Workspace: $SPACE" \
  -H 'Content-Type: application/json' -d '{}' | python -m json.tool
curl -fsS "$BASE/api/order/scenario" -H "X-Classic: $SECRET" -H "X-Workspace: $SPACE" \
  -H 'Content-Type: application/json' \
  -d '{"data":{"tonnes":10,"unavailable":["A","C"]}}' | python -m json.tool
```

The reference order costs ₹1,36,000. With A and C withdrawn, the default whole-lot recovery uses E and J at ₹1,48,400.

</details>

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

### Deployment and troubleshooting

- **Frontend** — deploy [web/](web/) as a static Vercel project. Update the rewrite destinations in [web/vercel.json](web/vercel.json) when using your own backend.
- **Backend** — build the root [Dockerfile](Dockerfile) with a writable data directory. The container reads `PORT` and defaults to 8000. See [render.yaml](render.yaml) for the service blueprint.
- **Workspace slow to open** — check the backend health link and retry after startup. The homepage calculator remains available independently.
- **Sample report flagged** — QC-421 targets lot K. Use a fresh browser profile if K is occupied and you want to keep your current order.
- **Scan missing fields** — check the first three pages, labels and OCR installation. Review the source before accepting extracted values.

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

### Recorded solver benchmark

| Synthetic lots | Recorded solve time |
| ---: | ---: |
| 10 | 0.0078 s |
| 100 | 0.0199 s |
| 500 | 0.1683 s |
| 1,000 | 0.539 s |

Source: [recorded benchmark JSON](docs/benchmark.json), Python 3.12.16 and SciPy 1.17.0. These are individual local synthetic optimization measurements, not production throughput or end-to-end latency. The interactive workspace remains capped at 15 lots.

## Innovation and expected impact

- **Economic:** compare delivered procurement cost and the value of additional evidence; the worked example demonstrates a conditional ₹17,000 saving.
- **Operational:** expose quality-bound violations and supply disruptions before committing an order.
- **Environmental:** explore alternate destinations for surplus and distinguish potential reuse from confirmed reuse.

These are modeled benefits, not measured industrial outcomes. [Field validation](docs/VALIDATION.md) is proposed; no buyer interviews are recorded.

## Security and privacy

Workspace identifiers are sent in a request header and stored locally in the browser. Version checks protect against stale writes. The identifier is not a substitute for authentication; anyone who obtains it can act in that workspace. PDF bytes are discarded after extraction, while reviewed structured fields are retained. Use only synthetic data. Keep database credentials in private environment variables, not in source control. Production role enforcement, retention controls and upload isolation remain future work.

## Challenges, learnings and prototype boundaries

The demo covers one synthetic PP regrind stream. Each processor must validate its own compatibility rules and measurement methods. The reader extracts labeled fields from the first three pages of PDFs up to 4 MB. A SHA-256 fingerprint helps compare source files but cannot establish laboratory authenticity.

Role shortcuts share a browser workspace. Keep its identifier private. Production use requires authenticated roles, operational validation and durable storage. The [pilot plan](docs/RESEARCH.md) describes how to measure decision time, quality errors, delivered cost and actual reuse.

### Engineering decisions and future scope

The prototype separates preview from mutation to avoid accidental order changes, uses conservative bounds instead of nominal-only acceptance, and keeps route estimates separate from quoted commercial inputs. The homepage works independently of backend startup.

Future work includes authenticated organization accounts, independently enforced approvals, shared transactional inventory, durable hosted storage, document isolation, broader material compatibility rules and industrial pilot validation. No trained ML model is claimed: optimization is mathematical and document extraction uses PDF parsing and OCR.

## Project structure and repository map

| Path | Responsibility |
| --- | --- |
| [app.py](app.py) | FastAPI routes, persistence, approvals, shipments and PDF generation |
| [engine.py](engine.py) | Screening, allocation, test scenarios, recovery and alternate destinations |
| [evidence.py](evidence.py) | Sample reports, text extraction, OCR and fingerprints |
| [web/index.html](web/index.html) · [web/workspace.html](web/workspace.html) | Public homepage and procurement application |
| [web/app.js](web/app.js) · [web/experience.js](web/experience.js) | Workspace actions, maps, case study and interactive calculations |
| [tests/](tests/) · [CI workflow](.github/workflows/check.yml) | Regression, API integration and browser checks |
| [examples/](examples/) · [docs/](docs/) | Synthetic inputs, validation worksheet and design notes |

## Project guide

- [Model and worked example](docs/MODEL.md)
- [Field validation kit](docs/VALIDATION.md)
- [Benchmark data](docs/benchmark.json)
- [Research and pilot design](docs/RESEARCH.md)
- [Technical notes and limits](docs/ENGINEERING.md)
- [Two-minute walkthrough and submission copy](docs/DEMO.md)
- [Structured evidence import](examples/report.json)
- [Lucide icon license](docs/LUCIDE-LICENSE)

## Team and contributions

**WattIfWeWin · PICT Pune · Build to Lead Challenge 2026–27**

| Member | Role |
| --- | --- |
| Harsh Takalkar | Team leader — frontend and backend development |
| [Anuja Naik](https://github.com/anuja-naik) | ML and intelligent decision-engine development — mathematical optimization and evidence-driven analytics |

The decision engine uses mathematical optimization and OCR rather than a trained ML model.

## Acknowledgements and license

Built using [FastAPI](https://fastapi.tiangolo.com/), [SciPy](https://scipy.org/), [PDFium](https://pdfium.googlesource.com/pdfium/), [Tesseract](https://github.com/tesseract-ocr/tesseract), ReportLab and [Lucide](docs/LUCIDE-LICENSE). Hosting uses Vercel and Render. All demonstration inventory and laboratory reports are synthetic. Third-party components retain their respective licenses; no project-wide open-source license is asserted here.

