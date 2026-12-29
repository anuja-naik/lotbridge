# LotBridge Studio • judge sandbox

Serve the existing FastAPI app with one worker and open / and select Open studio. Deploy the branch to both frontend and backend together. Vercel rewrites point at the existing Render backend, so a frontend preview alone cannot run the studio. The classic workspace stays separate.

## Rehearsal

1. Choose Buyer. Enter “10 tonnes PP, ₹140000, 4%, 4 days”. Check the extracted values, then apply.
2. Compare outcomes → Switch to Quality → Simulate pass → Apply change. The total changes from ₹1,36,000 to ₹1,19,000. The demo names B Aditya Plant.
3. Switch to Buyer. Try “Aditya cha plant maal pathavnar nahi”. Confirm the ₹1,38,000 fallback. On the map, lines show allocations, not road routes. Select a marker to inspect the lot.
4. Switch to Quality for approval, Buyer for commercial approval and mock RFQs, Operations to advance each shipment. Admin can reset the order.
5. In a fresh sandbox use Seller → Sample report → Draft listing. Enter commercial fields. For a photograph, attach a small JPEG before creating the listing. Review K as Quality. Photos are browser tab previews and stay in session storage. A buyer reference photo opens the catalogue without visual similarity matching.

## Cost and limits

No paid API is enabled. With no model configured, commands use a limited rule parser with English, Hindi, Marathi and Romanized patterns. Responses are English. Microphone input depends on browser speech recognition and may use the browser vendor's servers. Use synthetic data only. Typed input remains available. Restrict the demo to Chakan PP and verify every parsed field before applying. No real transactions. Text and CSV attachments are treated as a short command. PDF and report scans use the existing English labeled format. The map plots coordinates directly and layers OpenStreetMap tiles underneath with fictional approximate sites. A network connection is required for tiles.

Optional model routing accepts OpenAI-compatible chat completions. Set PRIMARY_CHAT_URL (full endpoint), PRIMARY_MODEL and optionally PRIMARY_KEY in the backend environment. Repeat with SECONDARY_ for failover. Use trusted endpoints only. A local server on the same machine can run without any API key. Hosted Render cannot reach a laptop through localhost. Both endpoints can receive command text including text uploads. Do not expose paid endpoints on the public demo. Add access limits before enabling external providers. The default deployment has no generative model.

Role selection is deliberately open for judges. Tokens rotate on role change. Two-hour sandbox state uses SQLite by default. Ephemeral disks can be cleared on restart or redeploy. Configure LOTBRIDGE_POSTGRES_URL for a managed database. This is not organization authentication. Do not upload real customer information. Keep the service single-process. Use real authentication, persistent storage, quotas, file isolation and independent authorization before any industrial pilot.

## Verification

Run python -m unittest discover -s tests and, with uvicorn on port 8000, node tests/studio.cjs. The controller test uses DOM stubs. Check mobile layout, microphone permissions, map tiles and provider failover separately in a real browser before filming.

The landing scene is a locally rendered logistics illustration. The assistant opens with Cmd/Ctrl + K. Operations displays synthetic allocations and optional public OSRM drive estimates. Estimated routes do not modify quotes. Use trusted sample documents only.
