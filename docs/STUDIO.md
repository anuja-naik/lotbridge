# Procurement Studio

Start the FastAPI app with one worker. Open /studio.html?role=Buyer. Studio and the classic workspace use independent synthetic orders. The public role selector deliberately lets a judge play all five roles. Studio checks the current role and revision on the server. The two-hour bearer token rotates on role change. Photos stay in the tab. Restarting ephemeral SQLite may clear data. LOTBRIDGE_POSTGRES_URL selects PostgreSQL.

## Rehearsal

1. Ask for 10 tonnes of PP at 4% maximum impurity for Chakan. The baseline A+C costs ₹136,000. Click B to see why A+B at 4.4% fails.
2. Compare test scenarios. In Quality, simulate B passing. The conditional cost is ₹119,000 including the fee. Simulate loss of Aditya Plant to inspect the ₹138,000 fallback.
3. Quality approves evidence, Buyer approves and issues mock RFQs, Operations advances individual shipments. Only simulated events are stored. Seller matches are illustrative. Admin resets the sandbox.
4. In a fresh Seller session attach a sample report and enter commercial terms. Quality can request a retest. Upload a new uniquely numbered PP regrind report with the same lot ID in Quality and choose Replace evidence. Check the original and approve separately. The previous evidence remains in lot history. A manual listing has no independent laboratory verification.

## Boundaries and hosting

Set PRIMARY_CHAT_URL, PRIMARY_MODEL and PRIMARY_KEY for a trusted OpenAI-compatible server. SECONDARY_CHAT_URL, SECONDARY_MODEL and SECONDARY_KEY configure fallback. Without endpoints the rule parser remains available. Text prompts, text uploads and selected synthetic order fields may reach the providers. The secondary Gemini model and key also enable automatic voice transcription. Speech stops on Stop or the two-minute safety limit. Review the draft and press Send. Explicit language dictation depends on browser services. Keep credentials exclusively in backend environment settings.

POST /api/studio/login with a role. Send the returned token in X-Demo on subsequent /api/studio/{action}, /api/voice-note, /extract and /api/studio-image requests. Refresh the token after each role switch. Per sandbox per minute limits are 24 interpretations, ten scans across formats and ten voice requests. These limits cannot prevent a determined user creating new sandboxes. Readiness at /ready checks the studio table after the first session. /health is liveness only.

Vercel builds the terrain atlas with atlas.cjs. Lines represent allocations between approximate sites. A standalone frontend preview points to the deployed backend unless rewrites are changed. Test changes together on localhost. Classic order requests require X-Workspace and a separate X-Classic browser secret. Previous classic demo records remain in their original namespace. Both secrets together permit full classic simulation. No production accounts, signed lab certificates, cross-company inventory or actual trades.
