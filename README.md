[![LotBridge — One plant’s surplus. Another’s supply.](docs/lotbridge-landing.jpg)](https://lotbridge-alpha.vercel.app/)

# LotBridge

**[Open the live prototype](https://lotbridge-alpha.vercel.app/) · [Launch Buyer Studio](https://lotbridge-alpha.vercel.app/studio.html?role=Buyer) · [Watch the demo on YouTube · 12:25](https://youtu.be/F-nlU_Lib5g)**

LotBridge helps industrial buyers decide **which lots to buy, what to test and when to switch suppliers**. It combines laboratory reports, delivered costs and supply constraints in a single purchase plan.

**Build to Lead Challenge 2026–27 · Top 75 · Round 2**  
Team WattIfWeWin · Harsh Takalkar and Anuja Naik · PICT Pune

> **First visit?** The backend may take about a minute to start after inactivity. Leave the workspace open. It will load automatically once connected. You can explore the [project overview](https://lotbridge-alpha.vercel.app/overview.html) in the meantime.

[Try the demo](#try-it-in-two-minutes) · [Workflow](#end-to-end-workflow) · [AI pipeline](#how-ask-lotbridge-works) · [Architecture](#system-architecture) · [API](#urls-and-api) · [Setup](#run-locally) · [Tests](#verification) · [Team](#team-and-contributions)

## Test Before Commit

**Would you pay ₹2,000 for a lab test that could save ₹17,000 on one order?**

A processor in Chakan needs **10 tonnes of PP with at most 4% impurity**. The cheaper A + B combination looks acceptable at nominal values. Using the upper bounds from the reports gives **(6 × 2% + 4 × 8%) / 10 = 4.4%**. The buyer cannot rely on that combination yet.

The buyer can order a blend that meets the limit today or wait one day for a test on lot B. LotBridge recalculates the allocation, arrival day and delivered cost for each outcome.

| Decision | Allocation | Upper blend | Arrival | Total cost |
| --- | --- | ---: | ---: | ---: |
| Buy now | 6 t A + 4 t C | 3.2% | Day 3 | ₹1,36,000 |
| Test passes | 6 t A + 4 t B | 3.6% | Day 3 | **₹1,19,000** |
| Test inconclusive | 6 t A + 4 t C | 3.2% | Day 4 | ₹1,38,000 |
| Test fails | 6 t A + 4 t C | 3.2% | Day 4 | ₹1,38,000 |

All tested outcomes include the ₹2,000 fee. An inconclusive result preserves the original bounds. Failure quarantines B. The ₹17,000 saving is conditional on a favorable result in this synthetic example.

The scenarios show the upside and downside without assuming a pass probability. The classic sensitivity calculator accepts a probability supplied by the user.

### Try it in two minutes

1. Open [Buyer Studio](https://lotbridge-alpha.vercel.app/studio.html?role=Buyer) in a fresh tab. Check the A + C plan and ask **“Explain why lot I is rejected.”**
2. Open **Marketplace**, inspect B and select it. Check why the original order stays in place. Open **3D supply map** to inspect the selected suppliers.
3. Choose **Compare outcomes → Switch to Quality → Simulate pass**. Review the proposed allocation before choosing **Apply change**.
4. Switch back to Buyer in the same tab. Verify ₹1,19,000 including the fee. Ask **“What if lot A is unavailable?”** to explore a disruption.

<details>
<summary>Watch by chapter · 12-minute prototype walkthrough</summary>

| Jump to | What to look for |
| --- | --- |
| [00:00 · The purchase decision](https://youtu.be/F-nlU_Lib5g?t=0) | Compare buying now with paying for new evidence. |
| [01:49 · Buyer dashboard](https://youtu.be/F-nlU_Lib5g?t=109) | Inspect requirements, marketplace offers and a rejected blend. |
| [02:53 · 3D supply map](https://youtu.be/F-nlU_Lib5g?t=173) | Follow allocations to Chakan and inspect delivered cost. |
| [03:38 · Ask LotBridge](https://youtu.be/F-nlU_Lib5g?t=218) | Compare suppliers, check invalid inputs and explore disruptions. |
| [05:02 · Multilingual requests](https://youtu.be/F-nlU_Lib5g?t=302) | Marathi and Hindi text, then [English voice transcription](https://youtu.be/F-nlU_Lib5g?t=357) with a synthetic sample. |
| [06:41 · Seller listing](https://youtu.be/F-nlU_Lib5g?t=401) | Attach a photo and report, then explore alternative buyers. |
| [07:43 · Quality review](https://youtu.be/F-nlU_Lib5g?t=463) | Replace evidence after a retest without duplicating stock. |
| [08:40 · Test Before Commit](https://youtu.be/F-nlU_Lib5g?t=520) | Simulate a pass, then check the effect of losing a supplier. |
| [09:51 · Approvals and RFQs](https://youtu.be/F-nlU_Lib5g?t=591) | Review the plan, approve it by role and download mock requests for quotation. |
| [10:43 · Operations](https://youtu.be/F-nlU_Lib5g?t=643) | Track each lot through reuse, inspect the event history and reset the demo. |

</details>

## End-to-end workflow

**Demo role shortcuts** · [Buyer](https://lotbridge-alpha.vercel.app/studio.html?role=Buyer) · [Seller](https://lotbridge-alpha.vercel.app/studio.html?role=Seller) · [Quality](https://lotbridge-alpha.vercel.app/studio.html?role=Quality) · [Operations](https://lotbridge-alpha.vercel.app/studio.html?role=Operations) · [Admin](https://lotbridge-alpha.vercel.app/studio.html?role=Admin)

Use the role switcher in the same tab to continue an order. Fresh sessions can start separate scenarios, as shown in the video. All roles are open to judges. Use synthetic data only.

| Role | Actions and safeguards |
| --- | --- |
| Seller | Enter quantity, price, origin, freight and delivery terms. Attach a material photo and [sample PDF](https://lotbridge-alpha.vercel.app/sample.pdf) for lot K in a fresh session. Explore Material Rescue matches for surplus stock. |
| Quality | Compare extracted values against the original. Accept evidence or request a retest. A new report for the same lot replaces evidence while preserving stock and history. |
| Buyer | Set requirements, compare allocations, inspect the cost breakdown and approve the reviewed revision. Issue a separate non-binding request for quotation (RFQ) for each selected lot. |
| Operations | Record dispatch, receipt, acceptance and reuse separately. Only confirmed reuse counts as reuse. |
| Admin | Inspect inventory and activity, manage the sandbox and reset the sample order. Reset clears changes in that sandbox. |

## How Ask LotBridge works

A buyer can type **“I need 10 tonnes of PP with at most 4% impurity”** or speak a request and review the transcript. A seller can attach a laboratory report. The assistant routes these inputs to different parts of the application.

```mermaid
flowchart TD
    Voice["Voice recording"] --> Draft["Transcribe and review"]
    Draft -->|Send| Request["Text request"]
    Request --> Interpret["Extract intent and fields"]
    Report["Report upload"] --> Parse["PDF text or OCR"]
    Parse --> Review["Check fields against the original"]
    Interpret --> Check{"Enough information?"}
    Check -->|No| Ask["Ask for missing details"]
    Ask --> Request
    Check -->|Yes| API["Check role, revision and inputs"]
    Review --> API
    API -->|Allocation request| Solve["Screen lots and solve MILP"]
    API -->|Lookup| Data["Read order records"]
    Solve --> Result["Show plan, cost or blocking constraint"]
    Data --> Result
```

**If a model is unavailable**, the server can try a secondary provider. When the server returns local mode, the browser can use an available on-device model or fall back to local rules. The rules cover a narrower set of commands. [Request routing](web/workflow.js) and [server validation](studio.py) are separate so a model response alone cannot authorize a purchase.

### Input and review controls

- **Ask LotBridge** interprets natural language using configured language models and local rules. The provider label identifies the active path. The solver computes quantities, costs and feasibility. Quality and commercial approvals remain human decisions.
- **Voice** starts in Auto. English, Hindi, Marathi and mixed-language options are available. Stop to review the transcript before sending, or discard the recording. Browser support and provider availability vary. Use typed input if transcription fails.
- **Report Reader** checks labeled fields on up to three PDF pages, with OCR for scans. Review missing fields manually. A SHA-256 fingerprint helps compare files but cannot certify a laboratory or prove the material's quality.

## Classic workspace

The [classic simulation](https://lotbridge-alpha.vercel.app/workspace.html) and [guided case](https://lotbridge-alpha.vercel.app/workspace.html#case) use independent state. These additional tools are separate from the Studio video.

| Starting point | What to try |
| --- | --- |
| [Supplier inventory](https://lotbridge-alpha.vercel.app/workspace.html#supplier) | Inspect the expired report on D and the mismatched lot reference on F. |
| [Report reader](https://lotbridge-alpha.vercel.app/workspace.html#quality) | Select **Scan example** to extract QC-421 for lot K. Check the fields before registration and review. |
| [Plan builder](https://lotbridge-alpha.vercel.app/workspace.html#buyer) | Switch to split lots and compare cost, supplier concentration and tonne-kilometres. |
| [Stress lab](https://lotbridge-alpha.vercel.app/workspace.html#stress) | Combine a delay, supplier withdrawals and freight changes. Try 100 t to expose a supply shortfall. |
| [Material rescue](https://lotbridge-alpha.vercel.app/workspace.html#rescue) | Follow unallocated stock to two potential buyers and enter commercial terms to estimate margin. |
| [Operations](https://lotbridge-alpha.vercel.app/workspace.html#operations) | Review the plan, download non-binding RFQs and compare accepted tonnes with confirmed reuse. |

## System architecture

```mermaid
flowchart TD
  S["Studio · five demo roles"] --> A["FastAPI on Render"]
  C["Classic workspace"] --> A
  A --> I["Intent parser and local rules"]
  I --> L["Optional primary and fallback models"]
  A --> E["PDF text extraction and OCR"]
  E --> Q["Evidence review"]
  Q --> M["Screening and SciPy MILP"]
  I --> M
  M --> P["Plan and test scenarios"]
  P --> H["Quality and buyer approval"]
  H --> R["Mock RFQs and shipment events"]
  A --> D[("SQLite or PostgreSQL")]
```

The frontend uses HTML, CSS and JavaScript on Vercel. Python 3.12 and FastAPI serve the decision engine. SciPy solves a mixed integer linear program with quantity, eligibility, quality and commercial constraints. ReportLab generates PDFs. See the [mathematical model](docs/MODEL.md) and [Studio implementation guide](docs/STUDIO.md).

### 3D supply map

The homepage can demonstrate the reference order without a server call. The workspace submits its inputs to FastAPI for calculation. Open **3D supply map** in Buyer or **Route overview** in Operations. Drag to rotate, focus on the plan or inspect a supplier. The terrain uses exaggerated elevation and approximate demo sites. Allocation arcs are not driving directions. Vercel builds a local snapshot from [Mapzen terrain](https://www.mapzen.com/blog/elevation/), [OpenFreeMap](https://openfreemap.org), [OpenMapTiles](https://openmaptiles.org/) and [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL). For local terrain, follow the optional build step below. Without these assets only the location overlay is available. Run `node tests/network.cjs` to check the renderer.

## URLs and API

[Studio guide](docs/STUDIO.md) · [Voice check](https://lotbridge-alpha.vercel.app/voice-check.html) · [Reference case](https://lotbridge-alpha.vercel.app/case) · [Liveness](https://lotbridge-api.onrender.com/health) · [Readiness](https://lotbridge-api.onrender.com/ready) · [API documentation](https://lotbridge-api.onrender.com/docs)

Studio starts with `POST /api/studio/login` and a demo role. Send the returned token in `X-Demo` for subsequent Studio actions, voice notes and uploads. Use the refreshed token after switching roles. The server checks role and revision. Readiness checks Studio storage after initialization.

<details>
<summary>Endpoints and classic workspace request examples</summary>

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | Application status and version on FastAPI |
| GET | `/case` | Independent reference plan and test comparison |
| GET | `/sample.pdf` | Synthetic laboratory report |
| POST | `/api/studio/{action}` | Studio session, planning, review, approvals and operations |
| POST | `/api/voice-note` | Transcribe a voice recording |
| POST | `/api/studio-image` | Read image evidence |
| POST | `/extract` | X-Demo required. Raw PDF bytes, maximum 4,000,000 bytes. Returns labeled fields, extraction source and fingerprint |
| GET | `/code?url=…` | Encode a supplied HTTP or HTTPS URL as an SVG QR code |
| POST | `/api/order/{action}` | Read, preview or update one demo workspace |

Classic order requests use JSON and a private UUID in the `X-Workspace` header plus a separate UUID in `X-Classic`. Include the latest returned `version` for writes. For a conflict, read the current order again and review the changes before resubmitting.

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

<details>
<summary>Optional local terrain build · Node.js and npm</summary>

From the repository root, run this in a separate terminal and reload the map.

```sh
cd web
npm install --prefix /tmp/lb-atlas --ignore-scripts @mapbox/vector-tile@1.3.1 pbf@3.2.1
NODE_PATH=/tmp/lb-atlas/node_modules node atlas.cjs
```

</details>

### Deployment and troubleshooting

- **Frontend** — deploy [web/](web/) as a static Vercel project. Update the rewrite destinations in [web/vercel.json](web/vercel.json) when using your own backend.
- **Backend** — build the root [Dockerfile](Dockerfile) with a writable data directory. The container reads `PORT` and defaults to 8000. See [render.yaml](render.yaml) for the service blueprint.
- **Workspace slow to open** — check the backend health link and retry after startup. The homepage calculator remains available independently.
- **Sample report flagged** — QC-421 targets lot K. Use a fresh browser profile if K is occupied and you want to keep your current order.
- **Scan missing fields** — check the first three pages, labels and OCR installation. Review the source before accepting extracted values.

### Optional AI configuration

The core solver and local rules run without provider credentials. Set `PRIMARY_CHAT_URL`, `PRIMARY_MODEL` and `PRIMARY_KEY` on the backend for an OpenAI-compatible provider. Configure `SECONDARY_CHAT_URL`, `SECONDARY_MODEL` and `SECONDARY_KEY` for fallback. Automatic transcription requires the Gemini configuration described in [Studio setup](docs/STUDIO.md). Never commit credentials or expose them in frontend code.

## Verification

In a second terminal with the virtual environment active, the server running on port 8000 and Node 22 installed, run

```sh
python -m pip install playwright httpx
python -m unittest discover -s tests -v
node tests/network.cjs
node tests/voice.cjs
node tests/ui.cjs
node tests/studio.cjs
python -m playwright install chromium
python tests/browser.py
```

[GitHub Actions](.github/workflows/check.yml) also runs layout checks across Firefox, WebKit, Chrome and Edge. Check physical microphone quality and provider responses separately. Run `python benchmark.py` to repeat the solver measurements.

### Recorded solver benchmark

| Synthetic lots | Recorded solve time |
| ---: | ---: |
| 10 | 0.0078 s |
| 100 | 0.0199 s |
| 500 | 0.1683 s |
| 1,000 | 0.539 s |

Source: [recorded benchmark JSON](docs/benchmark.json), Python 3.12.16 and SciPy 1.17.0. These are individual local synthetic optimization measurements, not production throughput or end-to-end latency. The interactive workspace remains capped at 15 lots.

## Security and privacy

Studio uses two-hour demo tokens and per-sandbox limits. Anyone can choose a role for evaluation. Classic uses a separate identifier and secret. Keep both private. Neither workflow provides production identity management. Prompts, selected order data and voice samples may reach configured providers. Seller photos stay in the tab. Ephemeral storage can be cleared on redeployment.

## Limitations and next steps

The demo uses synthetic PP inventory, simulated tests and illustrative reuse matches. No real purchase, supplier communication or verified environmental saving occurs. A [pilot](docs/RESEARCH.md) should validate supplier evidence, decision time and delivered costs. Production use would require authenticated organizations, independent approval permissions, shared inventory controls, isolated document processing and durable storage.

## Project structure and repository map

| Path | Responsibility |
| --- | --- |
| [studio.py](studio.py) · [web/studio.html](web/studio.html) | Studio API and role-specific interface |
| [web/workflow.js](web/workflow.js) · [web/voice.js](web/voice.js) · [web/network.js](web/network.js) | Assistant actions, speech and supply map |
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
- [Classic walkthrough and original submission notes](docs/DEMO.md)
- [Structured evidence import](examples/report.json)
- [Lucide icon license](docs/LUCIDE-LICENSE)

## Team and contributions

**WattIfWeWin · PICT Pune · Build to Lead Challenge 2026–27**

| Member | Role |
| --- | --- |
| Harsh Takalkar | Team leader — frontend and backend development |
| [Anuja Naik](https://github.com/anuja-naik) | ML and intelligent decision-engine development — mathematical optimization and evidence-driven analytics |

The allocation engine uses mathematical optimization. The team integrates existing language models and OCR for input processing.

## Acknowledgements and license

Built using [FastAPI](https://fastapi.tiangolo.com/), [SciPy](https://scipy.org/), [PDFium](https://pdfium.googlesource.com/pdfium/), [Tesseract](https://github.com/tesseract-ocr/tesseract), ReportLab and [Lucide](docs/LUCIDE-LICENSE). Hosting uses Vercel and Render. All demonstration inventory and laboratory reports are synthetic. Third-party components retain their respective licenses; no project-wide open-source license is asserted here.
