# LotBridge 4.0

[Homepage](https://lotbridge-alpha.vercel.app/) · [Procurement workspace](https://lotbridge-alpha.vercel.app/workspace.html) · [Interactive case](https://lotbridge-alpha.vercel.app/workspace.html#case)

The homepage runs locally in the browser using the original illustrative order. Workspace calculations run through FastAPI. Use Test before commit to record a simulated revised bound and inspect the exported assays in Activity. The workspace UUID is now transmitted in the X-Workspace header. It grants access to the demo and must stay private. Role entries are navigation shortcuts only.

For an isolated PostgreSQL deployment, set LOTBRIDGE_POSTGRES_URL to a private TLS-enabled connection string before starting the backend. The service creates its spaces table and serializes writes per workspace. Default SQLite records are not migrated automatically. Never use customer documents in this public demo.

Use Stress lab to combine lot withdrawals, delays and freight changes. Material rescue estimates the margin of each match using manual offers. Activity exports the current synthetic workspace as JSON. Role shortcuts only change the view. The sensitivity calculator assumes two outcomes and excludes inconclusive results. Supplier concentration groups normalized supplier names. Use only synthetic data on this single-instance SQLite demonstration.

[Open the live workspace](https://lotbridge-alpha.vercel.app/) · [Demo guide](docs/DEMO.md)

Try **Compare test outcomes** and move the lot B upper bound to see where the 10 t blend crosses 4%. This preview leaves the order unchanged. Failed assays quarantine stock for the remainder of the demo. Reset starts a fresh case. Imported PDF records retain source metadata and a SHA-256 fingerprint for comparison. This does not authenticate the lab or certify editable fields. Roles, transactions and materials are simulated.

**Evidence-led industrial by-product exchange**
WattIfWeWin · Harsh Takalkar and Anuja Naik · PICT Pune

![Illustration of the Chakan receiving plant](web/plant.svg)

A buyer needs ten tonnes of recycled polypropylene. Two suppliers offer the right quantity for ₹1,17,000. The reported blend is 3.6%, just below a 4% limit. Using the upper bound on one supplier’s report brings the blend to 4.4%. Would a ₹2,000 test change the order?

LotBridge compares the best currently feasible order with both test outcomes. It shows the fee, delay, fallback and evidence behind the choice. The buyer can withdraw a supplier, change the specification, review a replacement plan and follow individual lots through receipt.

## Start with the map

Choose **Play case study** for a five-scene walkthrough. Select **Split lots** and switch among Lowest cost, Diversified and Low transport to redraw routes. The map is a schematic by default. Road map offers an optional geographic layer with live routing requests for fictional locations. Quotes remain explicit scenario inputs.

Open **Report reader → Scan example** to inspect a PDF next to its extracted fields. Continue to registration, supply commercial terms and confirm the evidence in Lot exchange. The built-in PDF targets the first new lot, K. Reset if K is already occupied. Sample forms and the interview worksheet are in examples.

**Stress lab** reruns supply disruptions. **Material rescue** allocates residual tonnes to two alternative buyers. **Impact** separates confirmed reuse from scenario estimates. Enter your own comparison factors for optional environmental calculations.

## Run on macOS or Linux

Use Python 3.12. From this directory run

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m uvicorn app:app --port 8000 --no-access-log
```

Open [localhost:8000](http://localhost:8000). The first visit loads ten synthetic lots automatically. No account, external API, Node build or model download is needed. Use localhost or HTTPS for browser workspace IDs. Start the server from the project root, rather than opening index.html directly.

PDF text extraction works with the listed packages. For scanned reports, install Tesseract with English language data (on macOS, brew install tesseract). The Docker image includes it. Use only synthetic training files.

## Quick tour

| Action | Expected observation |
| --- | --- |
| Open Overview | A + C at ₹1,36,000 |
| Explore outcomes | A + B requires B at or below 7% for this allocation |
| Apply simulated pass | A + B at ₹1,19,000 including the test |
| Open B and withdraw | A + C at ₹1,38,000 with the test fee retained |
| Review plan | Quality, then buyer approval, then one mock RFQ per lot |
| Track shipments | Record receipt, acceptance and reuse separately |
| Reset and request 100 t | The planner shows a shortage |

Reset replaces only this demo workspace. Each browser profile receives an independent order. A QR opens the sample lot in the receiving browser. It does not transfer a private order.

## Publish your repository

Create an empty GitHub repository, then run these commands from the extracted LotBridge folder. Replace YOUR_USERNAME.

```sh
git init -b main
git add .
git commit -m "Build LotBridge procurement and evidence workflow"
git remote add origin https://github.com/YOUR_USERNAME/LotBridge.git
git push -u origin main
```

## Deploy

Run the Dockerfile as a single web service. A Render blueprint is included. Review any hosting charges before creating the service. Use the HTTPS service URL for the prototype field. GitHub Pages alone cannot run the Python service.

```sh
docker build -t lotbridge .
docker run --rm -p 8000:8000 -v lotbridge-data:/data lotbridge
```

SQLite uses LOT_DB or a local lotbridge2.db. The Docker image defaults to /data/lotbridge.db. Use a writable persistent volume for retention. Without one, a restart or redeployment may clear demo workspaces. Keep a single instance. Verify the hosted URL in an incognito window before recording.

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

## Project guide

- [Model and worked example](docs/MODEL.md)
- [Field validation kit](docs/VALIDATION.md)
- [Benchmark data](docs/benchmark.json)
- [Research and pilot design](docs/RESEARCH.md)
- [Technical notes and limits](docs/ENGINEERING.md)
- [Two-minute walkthrough and submission copy](docs/DEMO.md)
- [Structured evidence import](examples/report.json)
- [Lucide icon license](docs/LUCIDE-LICENSE)

This is an interactive hackathon prototype. All suppliers, reports, prices and operational events are fictional. Use synthetic data only.
