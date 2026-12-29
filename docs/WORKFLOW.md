# Procurement workflow audit

The public landing page opens a role in the shared demo studio. The overview explains the synthetic case. The older workspace.html is a separate case study with its own data and is not a step in the new workflow.

| Task | Previous friction | Current path |
| --- | --- | --- |
| Start an order | Open chat, dismiss examples, fill a form, preview, apply | Type or speak in the dashboard. A feasible change applies once. Undo reverses the most recent plan edit before another change. |
| Choose stock | Select, open a second selection dialog, preview, apply | Ask for one or more lots or select from a card. The solver checks the whole blend. |
| Report a disruption | A shortcut always excluded the same supplier | Name any registered supplier. If missing, the assistant asks which one. |
| Publish inventory | Attach a report, create a draft, re-enter data | Seller sends logistics and a structured report. A pending lot is created when complete. Photos are optional and stay in this browser tab. |
| Review and issue | Locate each workflow tab separately | Ask for an RFQ to assemble drafts. Explicit quality approval, buyer approval and mock issue remain separate. |
| Inspect without changing | Preview required even for ordinary edits | “What if” keeps existing state. Infeasible changes and unconfirmed replacements of approved plans do not overwrite the order. |
| Switch roles | Prior conversations and hints repeated | Role-specific input hints, cleared draft and fresh conversation. Order persists within the active session. |

## Demo checks

1. Buyer — “Include lot J and deliver in four days”. Expect C + J at ₹1,41,400. Say “undo”.
2. Buyer — “Select lot B”. Expect the 4% limit to block the base combination. Ask “compare test outcomes”.
3. Buyer — “Prepare RFQs”. Check the plan and follow the authorized approval prompts.
4. In a fresh sandbox, Seller — “List 5 tonnes from River Plastics in Pune, price 9000, haul 1500, 20 km, 2 days”. Then send “sample report”. Expect lot K pending review. For your own report use a matching lot ID, method M1, mass%, and the labels shown in sample.pdf. Extraction reads page one. Each file is limited to 4 MB.
5. Operations — “Mark lot A dispatched” after issue. The backend enforces the shipment sequence.

## Boundaries

Only synthetic PP to Chakan is supported. The studio uses configured primary and secondary chat endpoints for intent extraction, then the browser LanguageModel API if available, then local parsing. The model cannot grant approvals. No server API key is bundled. When cloud models are configured, the text request, role and supplier names can be sent to the model provider. Use sample data only. No uploaded document is executed as a command. Drafts and conversational references are tab-local. The solver and session permissions remain authoritative.
