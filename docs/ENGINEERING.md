# Engineering guide

The HTML shell loads local CSS, an original factory SVG and a Lucide icon sprite. Browser JavaScript renders the workspace and submits actions. FastAPI validates records, calls the pure solver in engine.py and persists a JSON document per UUID in SQLite. ReportLab creates the RFQ PDF and sample QR on demand. All core calculations run on the server.

## State and API

POST /api/{workspace}/{action} accepts a UUID and a JSON body such as

```json
{"version":0,"data":{"key":"B"}}
```

| Action | Payload and behavior |
| --- | --- |
| read | Empty data returns the workspace, screening, ranked plans and scenarios |
| preview, policy | Order fields from Policy in engine.py. Preview leaves storage unchanged |
| add | Structured lot from examples/report.json, maximum 15 total |
| review, toggle | Lot key for evidence sign-off or availability |
| pass, fail | Lot key for a modeled test outcome |
| quality, buyer, issue | Ordered approvals and simulated RFQ issue |
| rfq | Lot key returns a PDF for an issued allocation |
| advance | Lot key and target stage |
| reset | Restore the sample order for this workspace |

Mutations compare the version in an immediate SQLite transaction. Stale writes return 409. Reload before retrying. Approval is invalidated on pre-issue changes. The most recent 80 events keep the policy and winning plan at that moment. This is a demo history, not an immutable audit ledger. The sample QR contains a lot letter and app URL only.

## Structured evidence

Register a lot after reset and import examples/report.json. The browser parses the local JSON into editable fields. Review the linked lot K, unique report ID, method M1 and mass% unit. Confirm evidence from the inventory record. Try changing the report link to A on a fresh import to demonstrate a mismatch. This workflow accepts structured values only. The separate PDF reader supports the example report layout.

## Boundaries

Each workspace is one simulated buyer order. Role changes are represented by explicit actions. Anyone with a workspace ID can act in that workspace. The identifier is in local storage and can appear in request logs. Use synthetic data exclusively. No actual offers, funds, notifications or shipments leave the application.

Before any external pilot, add authenticated organization membership and role enforcement, request limits, retention controls, restricted report storage, independent review of input policies, a transactional inventory ledger and tested backup recovery. The current data model does not coordinate inventory between buyers. Review hosting limits before a public demonstration.

## V2 changes

The browser stores a V2 workspace key and SQLite defaults to lotbridge2.db for native runs. Start with a fresh volume for V2. The split flag allows integer tonne allocations with per-order minima. Each issued snapshot includes the exact tonnes and is used in the RFQ and logistics workflow.

GET /case computes the isolated replay. GET /sample.pdf generates a dated training example. POST /extract accepts raw PDF bytes up to 4 MB. The reader uses PDFium for the first page and optionally Tesseract English OCR when the text layer has fewer than 30 characters. Only labeled fields in the sample format are supported. Uploaded bytes are discarded after parsing. The review form records structured values. It cannot prove authorship, detect all OCR mistakes, or replace an accredited laboratory. Keep this demo to trusted synthetic files. A production upload handler needs isolation, resource limits and document vetting.

The default schematic is self-contained. The optional geographic view accesses OpenStreetMap standard tiles only after a user click. Choosing a pin sends sample coordinates to the OSRM demo server. Estimates are for comparison. The optimizer uses the scenario distances and freight quotes even when a routing service is offline. Replace public demonstration services with suitable contracted or self-hosted infrastructure before volume use.

- [OpenStreetMap tile policy](https://operations.osmfoundation.org/policies/tiles/)
- [OSRM route API](https://project-osrm.org/docs/v26.5.0/http)
- [SciPy MILP reference](https://docs.scipy.org/doc/scipy/reference/generated/scipy.optimize.milp.html)
